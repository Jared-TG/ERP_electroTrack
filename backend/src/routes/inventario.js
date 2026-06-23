const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth } = require('../middleware/auth');

// GET /inventario/movimientos — Historial de movimientos
router.get('/movimientos', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT mi.*,
              c.nombre AS componente_nombre, c.sku AS componente_sku,
              pt.nombre AS producto_nombre, pt.numero_serie
       FROM movimientos_inventario mi
       LEFT JOIN componentes c ON c.id = mi.componente_id
       LEFT JOIN productos_terminados pt ON pt.id = mi.producto_id
       ORDER BY mi.fecha DESC, mi.id DESC
       LIMIT 200`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /inventario/alertas — Alertas de reorden activas
router.get('/alertas', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT ar.*, c.nombre AS componente_nombre, c.sku, c.stock_actual AS stock_actual_real
       FROM alertas_reorden ar
       JOIN componentes c ON c.id = ar.componente_id
       WHERE ar.estado = 'activa'
       ORDER BY ar.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /inventario/bom — Lista de materiales del Nodo Sensor
router.get('/bom', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, c.nombre AS componente_nombre, c.sku, c.costo_promedio, c.stock_actual,
              (b.cantidad_requerida * c.costo_promedio) AS costo_linea
       FROM bom b
       JOIN componentes c ON c.id = b.componente_id
       ORDER BY b.id`
    );

    const costoTotal = rows.reduce((sum, r) => sum + parseFloat(r.costo_linea), 0);
    res.json({ bom: rows, costo_total_bom: costoTotal.toFixed(2) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /inventario/producir — Ejecutar producción basada en BOM
router.post('/producir', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { cantidad, numero_serie } = req.body;
    if (!cantidad || cantidad < 1) {
      return res.status(400).json({ error: 'Cantidad debe ser al menos 1' });
    }

    // Si se produce 1 unidad, se puede pasar numero_serie directamente
    // Si se producen varias, se generan MACs automáticas
    const serials = [];
    if (numero_serie && cantidad === 1) {
      serials.push(numero_serie);
    } else {
      // Generar MACs automáticas
      const [lastProduct] = await conn.query(
        'SELECT numero_serie FROM productos_terminados ORDER BY id DESC LIMIT 1'
      );
      let lastHex = 0x0F;
      if (lastProduct.length > 0 && lastProduct[0].numero_serie) {
        const parts = lastProduct[0].numero_serie.split(':');
        lastHex = parseInt(parts[parts.length - 1], 16);
      }
      for (let i = 0; i < cantidad; i++) {
        lastHex++;
        const hexPart = lastHex.toString(16).toUpperCase().padStart(2, '0');
        serials.push(`A4:CF:12:E8:3B:${hexPart}`);
      }
    }

    // Obtener BOM
    const [bom] = await conn.query(
      'SELECT b.*, c.nombre AS comp_nombre, c.stock_actual, c.costo_promedio FROM bom b JOIN componentes c ON c.id = b.componente_id'
    );

    // Verificar stock suficiente para todas las unidades
    for (const item of bom) {
      const needed = item.cantidad_requerida * cantidad;
      if (item.stock_actual < needed) {
        await conn.rollback();
        return res.status(400).json({
          error: `Stock insuficiente de "${item.comp_nombre}". Necesitas ${needed}, tienes ${item.stock_actual}.`,
        });
      }
    }

    // Calcular costo de producción por unidad
    let costoUnitario = 0;
    for (const item of bom) {
      costoUnitario += item.cantidad_requerida * parseFloat(item.costo_promedio);
    }

    // Descontar componentes del stock
    for (const item of bom) {
      const totalUsed = item.cantidad_requerida * cantidad;
      await conn.query('UPDATE componentes SET stock_actual = stock_actual - ? WHERE id = ?', [totalUsed, item.componente_id]);

      // Movimiento de salida por producción
      await conn.query(
        `INSERT INTO movimientos_inventario (tipo, componente_id, cantidad, referencia, fecha)
         VALUES ('salida_produccion', ?, ?, ?, CURDATE())`,
        [item.componente_id, totalUsed, `PROD-${Date.now()}`]
      );

      // Verificar alerta de reorden
      const [updated] = await conn.query('SELECT stock_actual, stock_minimo FROM componentes WHERE id = ?', [item.componente_id]);
      if (updated[0].stock_actual <= updated[0].stock_minimo) {
        await conn.query(
          `INSERT INTO alertas_reorden (componente_id, stock_actual, stock_minimo) VALUES (?, ?, ?)`,
          [item.componente_id, updated[0].stock_actual, updated[0].stock_minimo]
        );
      }
    }

    // Crear productos terminados
    const productIds = [];
    for (const serial of serials) {
      const [prod] = await conn.query(
        `INSERT INTO productos_terminados (nombre, sku, numero_serie, costo_produccion, precio_venta, estado)
         VALUES ('Nodo Sensor ElectroTrack', 'NSE-001', ?, ?, 899.00, 'disponible')`,
        [serial, costoUnitario.toFixed(2)]
      );
      productIds.push(prod.insertId);

      // Movimiento de entrada de producto terminado
      await conn.query(
        `INSERT INTO movimientos_inventario (tipo, producto_id, cantidad, referencia, fecha)
         VALUES ('entrada_produccion', ?, 1, ?, CURDATE())`,
        [prod.insertId, `PROD-${Date.now()}`]
      );
    }

    await conn.commit();
    res.status(201).json({
      message: `${cantidad} nodo(s) producido(s) exitosamente`,
      productos: productIds,
      numeros_serie: serials,
      costo_unitario: costoUnitario.toFixed(2),
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// POST /inventario/ajuste — Registrar merma/desecho o ajuste manual
router.post('/ajuste', requireAuth, async (req, res) => {
  try {
    const { componente_id, cantidad, tipo, notas } = req.body;
    if (!componente_id || !cantidad || !tipo) {
      return res.status(400).json({ error: 'componente_id, cantidad y tipo son requeridos' });
    }

    const movTipo = tipo === 'desecho' ? 'desecho' : 'ajuste';

    await pool.query(
      `INSERT INTO movimientos_inventario (tipo, componente_id, cantidad, referencia, fecha, notas)
       VALUES (?, ?, ?, ?, CURDATE(), ?)`,
      [movTipo, componente_id, cantidad, `AJUSTE-${Date.now()}`, notas]
    );

    await pool.query('UPDATE componentes SET stock_actual = stock_actual - ? WHERE id = ?', [cantidad, componente_id]);

    res.json({ message: 'Ajuste de inventario registrado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
