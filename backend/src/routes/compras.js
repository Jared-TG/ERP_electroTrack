const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth, requireRole } = require('../middleware/auth');
const odooService = require('../odoo/odooService');

// GET /compras — Listar órdenes de compra
router.get('/', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT oc.*, p.nombre AS proveedor_nombre, p.moneda AS proveedor_moneda
       FROM ordenes_compra oc
       JOIN proveedores p ON p.id = oc.proveedor_id
       ORDER BY oc.fecha DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /compras/:id — Detalle de orden con líneas
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const [orden] = await pool.query(
      `SELECT oc.*, p.nombre AS proveedor_nombre, p.moneda AS proveedor_moneda
       FROM ordenes_compra oc
       JOIN proveedores p ON p.id = oc.proveedor_id
       WHERE oc.id = ?`,
      [req.params.id]
    );
    if (orden.length === 0) return res.status(404).json({ error: 'Orden no encontrada' });

    const [detalle] = await pool.query(
      `SELECT d.*, c.nombre AS componente_nombre, c.sku
       FROM detalle_orden_compra d
       JOIN componentes c ON c.id = d.componente_id
       WHERE d.orden_id = ?`,
      [req.params.id]
    );

    res.json({ ...orden[0], detalle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /compras — Crear orden de compra
router.post('/', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { proveedor_id, fecha, tipo_cambio, notas, detalle } = req.body;
    if (!proveedor_id || !fecha || !detalle || detalle.length === 0) {
      return res.status(400).json({ error: 'Proveedor, fecha y al menos un componente son requeridos' });
    }

    // Calcular total
    let total = 0;
    for (const item of detalle) {
      const subtotal = item.cantidad * item.precio_unitario * (tipo_cambio || 1);
      total += subtotal;
    }

    const [result] = await conn.query(
      'INSERT INTO ordenes_compra (proveedor_id, fecha, estado, tipo_cambio, total_mxn, notas) VALUES (?, ?, ?, ?, ?, ?)',
      [proveedor_id, fecha, 'borrador', tipo_cambio || 1, total, notas]
    );

    const ordenId = result.insertId;

    for (const item of detalle) {
      const subtotal = item.cantidad * item.precio_unitario * (tipo_cambio || 1);
      await conn.query(
        'INSERT INTO detalle_orden_compra (orden_id, componente_id, cantidad, precio_unitario, subtotal_mxn) VALUES (?, ?, ?, ?, ?)',
        [ordenId, item.componente_id, item.cantidad, item.precio_unitario, subtotal]
      );
    }

    await conn.commit();

    // Sincronizar con Odoo
    try {
      // 1. Obtener el odoo_id del proveedor
      const [provResult] = await pool.query('SELECT odoo_id FROM proveedores WHERE id = ?', [proveedor_id]);
      const proveedorOdooId = provResult[0]?.odoo_id;

      if (proveedorOdooId) {
        // 2. Obtener los odoo_id de los componentes
        const detalleParaOdoo = [];
        for (const item of detalle) {
          const [compResult] = await pool.query('SELECT odoo_id FROM componentes WHERE id = ?', [item.componente_id]);
          const componenteOdooId = compResult[0]?.odoo_id;
          if (componenteOdooId) {
            detalleParaOdoo.push({
              componente_odoo_id: componenteOdooId,
              cantidad: item.cantidad,
              precio_unitario: item.precio_unitario
            });
          }
        }

        // 3. Crear orden en Odoo si hay detalle válido
        if (detalleParaOdoo.length > 0) {
          const odooOrderId = await odooService.createOrdenCompra(proveedorOdooId, detalleParaOdoo);
          // 4. Guardar el odoo_id en la tabla ordenes_compra
          await pool.query('UPDATE ordenes_compra SET odoo_id = ? WHERE id = ?', [odooOrderId, ordenId]);
        } else {
          console.warn(`No se pudo enviar PO a Odoo: Componentes sin odoo_id asociados a PO local ${ordenId}`);
        }
      } else {
        console.warn(`No se pudo enviar PO a Odoo: Proveedor ${proveedor_id} no tiene odoo_id`);
      }
    } catch (odooErr) {
      console.error('Error sincronizando orden de compra con Odoo:', odooErr);
    }

    res.status(201).json({ id: ordenId, total_mxn: total, message: 'Orden de compra creada y sincronizada' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PUT /compras/:id/confirmar — Cambiar estado a confirmada
router.put('/:id/confirmar', requireAuth, async (req, res) => {
  try {
    const [orden] = await pool.query('SELECT * FROM ordenes_compra WHERE id = ?', [req.params.id]);
    if (orden.length === 0) return res.status(404).json({ error: 'Orden no encontrada' });
    if (orden[0].estado !== 'borrador') {
      return res.status(400).json({ error: 'Solo se pueden confirmar órdenes en borrador' });
    }

    await pool.query('UPDATE ordenes_compra SET estado = ? WHERE id = ?', ['confirmada', req.params.id]);

    // Crear cuenta por pagar
    await pool.query(
      `INSERT INTO cuentas_por_pagar (orden_compra_id, proveedor_id, monto, fecha_emision, fecha_vencimiento, estado)
       VALUES (?, ?, ?, ?, DATE_ADD(?, INTERVAL 30 DAY), 'pendiente')`,
      [req.params.id, orden[0].proveedor_id, orden[0].total_mxn, orden[0].fecha, orden[0].fecha]
    );

    res.json({ message: 'Orden confirmada. Cuenta por pagar generada.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /compras/:id/recibir — Registrar recepción de mercancía
router.put('/:id/recibir', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orden] = await conn.query('SELECT * FROM ordenes_compra WHERE id = ?', [req.params.id]);
    if (orden.length === 0) return res.status(404).json({ error: 'Orden no encontrada' });
    if (orden[0].estado !== 'confirmada') {
      return res.status(400).json({ error: 'Solo se pueden recibir órdenes confirmadas' });
    }

    // Obtener detalle
    const [detalle] = await conn.query('SELECT * FROM detalle_orden_compra WHERE orden_id = ?', [req.params.id]);

    for (const item of detalle) {
      // Actualizar stock y recalcular costo promedio ponderado
      const [comp] = await conn.query('SELECT * FROM componentes WHERE id = ?', [item.componente_id]);
      const oldStock = comp[0].stock_actual;
      const oldCost = parseFloat(comp[0].costo_promedio);
      const newQty = item.cantidad;
      const newCost = parseFloat(item.subtotal_mxn) / item.cantidad;

      // Costo Promedio Ponderado = (stockViejo × costoViejo + cantidadNueva × costoNuevo) / (stockViejo + cantidadNueva)
      const newAvgCost = (oldStock * oldCost + newQty * newCost) / (oldStock + newQty);

      await conn.query(
        'UPDATE componentes SET stock_actual = stock_actual + ?, costo_promedio = ? WHERE id = ?',
        [newQty, newAvgCost.toFixed(2), item.componente_id]
      );

      // Registrar movimiento de inventario
      await conn.query(
        `INSERT INTO movimientos_inventario (tipo, componente_id, cantidad, referencia, fecha)
         VALUES ('entrada_compra', ?, ?, ?, CURDATE())`,
        [item.componente_id, newQty, `PO-${req.params.id}`]
      );

      // Verificar si se resuelve alguna alerta de reorden
      const [alertas] = await conn.query(
        `SELECT * FROM alertas_reorden WHERE componente_id = ? AND estado = 'activa'`,
        [item.componente_id]
      );
      for (const alerta of alertas) {
        const newStock = oldStock + newQty;
        if (newStock > comp[0].stock_minimo) {
          await conn.query('UPDATE alertas_reorden SET estado = ? WHERE id = ?', ['resuelta', alerta.id]);
        }
      }
    }

    // Generar asiento contable
    const [asiento] = await conn.query(
      `INSERT INTO asientos_contables (fecha, descripcion, referencia_origen)
       VALUES (CURDATE(), ?, ?)`,
      [`Recepción de mercancía — PO-${req.params.id}`, `PO-${req.params.id}`]
    );

    // Debe: Inventario Materia Prima (1300)
    await conn.query(
      'INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 3, ?, 0)',
      [asiento.insertId, orden[0].total_mxn]
    );
    // Haber: Cuentas por Pagar (2100)
    await conn.query(
      'INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 5, 0, ?)',
      [asiento.insertId, orden[0].total_mxn]
    );

    // Actualizar saldos contables
    await conn.query('UPDATE cuentas_contables SET saldo = saldo + ? WHERE id = 3', [orden[0].total_mxn]);
    await conn.query('UPDATE cuentas_contables SET saldo = saldo + ? WHERE id = 5', [orden[0].total_mxn]);

    // Cambiar estado de la orden
    await conn.query('UPDATE ordenes_compra SET estado = ? WHERE id = ?', ['recibida', req.params.id]);

    await conn.commit();
    res.json({ message: 'Mercancía recibida. Stock, contabilidad y cuentas por pagar actualizados.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
