const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth, requireRole } = require('../middleware/auth');

// GET /contabilidad/cuentas — Plan de cuentas
router.get('/cuentas', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM cuentas_contables ORDER BY codigo');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /contabilidad/asientos — Historial de asientos contables
router.get('/asientos', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT ac.*, 
              GROUP_CONCAT(
                CONCAT(cc.codigo, ' ', cc.nombre, ': D=', mc.debe, ' H=', mc.haber)
                SEPARATOR ' | '
              ) AS movimientos_resumen
       FROM asientos_contables ac
       LEFT JOIN movimientos_contables mc ON mc.asiento_id = ac.id
       LEFT JOIN cuentas_contables cc ON cc.id = mc.cuenta_id
       GROUP BY ac.id
       ORDER BY ac.fecha DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /contabilidad/asientos/:id — Detalle de un asiento
router.get('/asientos/:id', requireAuth, async (req, res) => {
  try {
    const [asiento] = await pool.query('SELECT * FROM asientos_contables WHERE id = ?', [req.params.id]);
    if (asiento.length === 0) return res.status(404).json({ error: 'Asiento no encontrado' });

    const [movimientos] = await pool.query(
      `SELECT mc.*, cc.codigo, cc.nombre AS cuenta_nombre, cc.tipo AS cuenta_tipo
       FROM movimientos_contables mc
       JOIN cuentas_contables cc ON cc.id = mc.cuenta_id
       WHERE mc.asiento_id = ?`,
      [req.params.id]
    );

    res.json({ ...asiento[0], movimientos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /contabilidad/cxc — Cuentas por cobrar
router.get('/cxc', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT cxc.*, cl.nombre AS cliente_nombre, cl.tipo AS cliente_tipo
       FROM cuentas_por_cobrar cxc
       JOIN clientes cl ON cl.id = cxc.cliente_id
       ORDER BY cxc.fecha_vencimiento`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /contabilidad/cxp — Cuentas por pagar
router.get('/cxp', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT cxp.*, p.nombre AS proveedor_nombre
       FROM cuentas_por_pagar cxp
       JOIN proveedores p ON p.id = cxp.proveedor_id
       ORDER BY cxp.fecha_vencimiento`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /contabilidad/cxc/:id/pagar — Marcar CxC como pagada (solo admin)
router.put('/cxc/:id/pagar', requireAuth, requireRole('admin'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [cxc] = await conn.query('SELECT * FROM cuentas_por_cobrar WHERE id = ?', [req.params.id]);
    if (cxc.length === 0) return res.status(404).json({ error: 'CxC no encontrada' });

    await conn.query('UPDATE cuentas_por_cobrar SET estado = ? WHERE id = ?', ['pagada', req.params.id]);
    await conn.query('UPDATE facturas SET estado = ? WHERE id = ?', ['pagada', cxc[0].factura_id]);

    // Asiento: Debe Caja, Haber CxC
    const [asiento] = await conn.query(
      `INSERT INTO asientos_contables (fecha, descripcion, referencia_origen)
       VALUES (CURDATE(), ?, ?)`,
      [`Cobro de factura ${cxc[0].factura_id}`, `COBRO-CXC-${req.params.id}`]
    );
    await conn.query('INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 1, ?, 0)', [asiento.insertId, cxc[0].monto]);
    await conn.query('INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 2, 0, ?)', [asiento.insertId, cxc[0].monto]);

    await conn.query('UPDATE cuentas_contables SET saldo = saldo + ? WHERE id = 1', [cxc[0].monto]);
    await conn.query('UPDATE cuentas_contables SET saldo = saldo - ? WHERE id = 2', [cxc[0].monto]);

    await conn.commit();
    res.json({ message: 'Cuenta por cobrar marcada como pagada. Asiento contable registrado.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PUT /contabilidad/cxp/:id/pagar — Marcar CxP como pagada (solo admin)
router.put('/cxp/:id/pagar', requireAuth, requireRole('admin'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [cxp] = await conn.query('SELECT * FROM cuentas_por_pagar WHERE id = ?', [req.params.id]);
    if (cxp.length === 0) return res.status(404).json({ error: 'CxP no encontrada' });

    await conn.query('UPDATE cuentas_por_pagar SET estado = ? WHERE id = ?', ['pagada', req.params.id]);

    // Asiento: Debe CxP, Haber Caja
    const [asiento] = await conn.query(
      `INSERT INTO asientos_contables (fecha, descripcion, referencia_origen)
       VALUES (CURDATE(), ?, ?)`,
      [`Pago a proveedor — PO-${cxp[0].orden_compra_id}`, `PAGO-CXP-${req.params.id}`]
    );
    await conn.query('INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 5, ?, 0)', [asiento.insertId, cxp[0].monto]);
    await conn.query('INSERT INTO movimientos_contables (asiento_id, cuenta_id, debe, haber) VALUES (?, 1, 0, ?)', [asiento.insertId, cxp[0].monto]);

    await conn.query('UPDATE cuentas_contables SET saldo = saldo - ? WHERE id = 5', [cxp[0].monto]);
    await conn.query('UPDATE cuentas_contables SET saldo = saldo - ? WHERE id = 1', [cxp[0].monto]);

    await conn.commit();
    res.json({ message: 'Cuenta por pagar liquidada. Asiento contable registrado.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;
