const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth } = require('../middleware/auth');

// GET /ventas — Listar pedidos de venta
router.get('/', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT pv.*, cl.nombre AS cliente_nombre, cl.tipo AS cliente_tipo
       FROM pedidos_venta pv
       JOIN clientes cl ON cl.id = pv.cliente_id
       ORDER BY pv.fecha DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /ventas/:id — Detalle de pedido
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const [pedido] = await pool.query(
      `SELECT pv.*, cl.nombre AS cliente_nombre, cl.tipo AS cliente_tipo
       FROM pedidos_venta pv
       JOIN clientes cl ON cl.id = pv.cliente_id
       WHERE pv.id = ?`,
      [req.params.id]
    );
    if (pedido.length === 0) return res.status(404).json({ error: 'Pedido no encontrado' });

    const [detalle] = await pool.query(
      `SELECT d.*, pt.nombre AS producto_nombre, pt.numero_serie
       FROM detalle_pedido_venta d
       JOIN productos_terminados pt ON pt.id = d.producto_id
       WHERE d.pedido_id = ?`,
      [req.params.id]
    );

    res.json({ ...pedido[0], detalle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /ventas — Crear pedido de venta
router.post('/', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { cliente_id, fecha, notas, productos_ids } = req.body;
    if (!cliente_id || !fecha || !productos_ids || productos_ids.length === 0) {
      return res.status(400).json({ error: 'Cliente, fecha y al menos un producto son requeridos' });
    }

    // Obtener datos del cliente
    const [cliente] = await conn.query('SELECT * FROM clientes WHERE id = ?', [cliente_id]);
    if (cliente.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });

    // Determinar forma de pago según tipo de cliente
    const formaPago = cliente[0].tipo === 'comercial' ? 'credito_30' : 'contado';

    // Verificar que los productos existen, están disponibles y tienen MAC registrada
    let total = 0;
    const productosValidados = [];
    for (const prodId of productos_ids) {
      const [prod] = await conn.query('SELECT * FROM productos_terminados WHERE id = ?', [prodId]);
      if (prod.length === 0) {
        await conn.rollback();
        return res.status(404).json({ error: `Producto ID ${prodId} no encontrado` });
      }
      if (prod[0].estado !== 'disponible') {
        await conn.rollback();
        return res.status(400).json({ error: `Producto ID ${prodId} no está disponible (estado: ${prod[0].estado})` });
      }
      // Regla de negocio: Trazabilidad MAC obligatoria
      if (!prod[0].numero_serie) {
        await conn.rollback();
        return res.status(400).json({
          error: `El dispositivo ID ${prodId} no tiene número de serie (MAC) registrado. No se puede vender.`,
        });
      }
      total += parseFloat(prod[0].precio_venta);
      productosValidados.push(prod[0]);
    }

    // Crear pedido
    const [result] = await conn.query(
      'INSERT INTO pedidos_venta (cliente_id, fecha, estado, forma_pago, total_mxn, notas) VALUES (?, ?, ?, ?, ?, ?)',
      [cliente_id, fecha, 'borrador', formaPago, total, notas]
    );
    const pedidoId = result.insertId;

    // Crear detalle
    for (const prod of productosValidados) {
      await conn.query(
        'INSERT INTO detalle_pedido_venta (pedido_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (?, ?, 1, ?, ?)',
        [pedidoId, prod.id, prod.precio_venta, prod.precio_venta]
      );
    }

    await conn.commit();
    res.status(201).json({ id: pedidoId, total_mxn: total, forma_pago: formaPago, message: 'Pedido creado' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PUT /ventas/:id/confirmar — Confirmar pedido y descontar inventario
router.put('/:id/confirmar', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [pedido] = await conn.query('SELECT * FROM pedidos_venta WHERE id = ?', [req.params.id]);
    if (pedido.length === 0) return res.status(404).json({ error: 'Pedido no encontrado' });
    if (pedido[0].estado !== 'borrador') {
      return res.status(400).json({ error: 'Solo se pueden confirmar pedidos en borrador' });
    }

    // Obtener detalle
    const [detalle] = await conn.query('SELECT * FROM detalle_pedido_venta WHERE pedido_id = ?', [req.params.id]);

    // Marcar productos como vendidos y registrar salida de inventario
    for (const item of detalle) {
      await conn.query('UPDATE productos_terminados SET estado = ? WHERE id = ?', ['vendido', item.producto_id]);
      await conn.query(
        `INSERT INTO movimientos_inventario (tipo, producto_id, cantidad, referencia, fecha)
         VALUES ('salida_venta', ?, 1, ?, CURDATE())`,
        [item.producto_id, `VENTA-${req.params.id}`]
      );
    }

    await conn.query('UPDATE pedidos_venta SET estado = ? WHERE id = ?', ['confirmado', req.params.id]);

    await conn.commit();
    res.json({ message: 'Pedido confirmado. Inventario actualizado.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PUT /ventas/:id/facturar — Generar factura + asientos contables
router.put('/:id/facturar', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [pedido] = await conn.query(
      `SELECT pv.*, cl.nombre AS cliente_nombre, cl.tipo AS cliente_tipo, cl.dias_credito
       FROM pedidos_venta pv
       JOIN clientes cl ON cl.id = pv.cliente_id
       WHERE pv.id = ?`,
      [req.params.id]
    );
    if (pedido.length === 0) return res.status(404).json({ error: 'Pedido no encontrado' });
    if (pedido[0].estado !== 'confirmado') {
      return res.status(400).json({ error: 'Solo se pueden facturar pedidos confirmados' });
    }

    const p = pedido[0];
    const fechaEmision = new Date().toISOString().split('T')[0];
    const fechaVencimiento = p.forma_pago === 'credito_30'
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      : fechaEmision;

    const estadoFactura = p.forma_pago === 'contado' ? 'pagada' : 'pendiente';

    // Crear factura
    const [factura] = await conn.query(
      `INSERT INTO facturas (pedido_id, fecha_emision, fecha_vencimiento, estado, total_mxn)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.id, fechaEmision, fechaVencimiento, estadoFactura, p.total_mxn]
    );

    // Si es crédito, crear cuenta por cobrar
    if (p.forma_pago === 'credito_30') {
      await conn.query(
        `INSERT INTO cuentas_por_cobrar (factura_id, cliente_id, monto, fecha_emision, fecha_vencimiento, estado)
         VALUES (?, ?, ?, ?, ?, 'pendiente')`,
        [factura.insertId, p.cliente_id, p.total_mxn, fechaEmision, fechaVencimiento]
      );
    }

    // Calcular costo de ventas
    const [detalle] = await conn.query(
      `SELECT dpv.*, pt.costo_produccion
       FROM detalle_pedido_venta dpv
       JOIN productos_terminados pt ON pt.id = dpv.producto_id
       WHERE dpv.pedido_id = ?`,
      [req.params.id]
    );
    const costoVentas = detalle.reduce((sum, d) => sum + parseFloat(d.costo_produccion), 0);

    // Asiento contable
    const [asiento] = await conn.query(
      `INSERT INTO asientos_contables (fecha, descripcion, referencia_origen)
       VALUES (CURDATE(), ?, ?)`,
      [`Factura de venta a ${p.cliente_nombre}`, `FACTURA-${factura.insertId}`]
    );

    // Cuenta a debitar: Caja (contado) o CxC (crédito)
    const cuentaDebito = p.forma_pago === 'contado' ? 1 : 2; // 1=Caja, 2=CxC

    // Debe: Caja/CxC
    await conn.query(
      'INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, ?, ?, 0)',
      [asiento.insertId, cuentaDebito, p.total_mxn]
    );
    // Haber: Ingresos por Venta (6)
    await conn.query(
      'INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 6, 0, ?)',
      [asiento.insertId, p.total_mxn]
    );
    // Debe: Costo de Ventas (7)
    await conn.query(
      'INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 7, ?, 0)',
      [asiento.insertId, costoVentas]
    );
    // Haber: Inventario Prod. Terminado (4)
    await conn.query(
      'INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 4, 0, ?)',
      [asiento.insertId, costoVentas]
    );

    // Actualizar saldos contables
    await conn.query('UPDATE cuentas_contables SET saldo = saldo + ? WHERE id = ?', [p.total_mxn, cuentaDebito]);
    await conn.query('UPDATE cuentas_contables SET saldo = saldo + ? WHERE id = 6', [p.total_mxn]);
    await conn.query('UPDATE cuentas_contables SET saldo = saldo + ? WHERE id = 7', [costoVentas]);
    await conn.query('UPDATE cuentas_contables SET saldo = saldo + ? WHERE id = 4', [costoVentas]);

    // Actualizar estado del pedido
    await conn.query('UPDATE pedidos_venta SET estado = ? WHERE id = ?', ['facturado', req.params.id]);

    await conn.commit();
    res.json({
      message: 'Factura generada. Asientos contables registrados.',
      factura_id: factura.insertId,
      estado: estadoFactura,
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
