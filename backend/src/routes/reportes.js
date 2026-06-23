const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth } = require('../middleware/auth');

// GET /reportes/dashboard — KPIs resumidos para el dashboard principal (Protegido para el UI)
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const [disponibles] = await pool.query(`SELECT COUNT(*) AS count FROM productos_terminados WHERE estado = 'disponible'`);
    const [vendidos] = await pool.query(`SELECT COUNT(*) AS count FROM productos_terminados WHERE estado = 'vendido'`);
    const [ingresos] = await pool.query(`SELECT COALESCE(SUM(total_mxn), 0) AS total FROM facturas`);
    const [costoVentas] = await pool.query(`SELECT COALESCE(SUM(pt.costo_produccion), 0) AS total FROM productos_terminados pt WHERE pt.estado = 'vendido'`);
    const [cxcPendiente] = await pool.query(`SELECT COALESCE(SUM(monto), 0) AS total FROM cuentas_por_cobrar WHERE estado IN ('pendiente', 'vencida')`);
    const [cxpPendiente] = await pool.query(`SELECT COALESCE(SUM(monto), 0) AS total FROM cuentas_por_pagar WHERE estado IN ('pendiente', 'vencida')`);
    const [alertas] = await pool.query(`SELECT COUNT(*) AS count FROM alertas_reorden WHERE estado = 'activa'`);
    const [caja] = await pool.query(`SELECT saldo FROM cuentas_contables WHERE codigo = '1100'`);

    const ingresosTotal = parseFloat(ingresos[0].total);
    const costoTotal = parseFloat(costoVentas[0].total);
    const margenBruto = ingresosTotal > 0 ? (((ingresosTotal - costoTotal) / ingresosTotal) * 100).toFixed(2) : 0;

    res.json({
      productos_disponibles: disponibles[0].count,
      productos_vendidos: vendidos[0].count,
      ingresos_totales: ingresosTotal,
      costo_ventas_total: costoTotal,
      margen_bruto_pct: parseFloat(margenBruto),
      cxc_pendiente: parseFloat(cxcPendiente[0].total),
      cxp_pendiente: parseFloat(cxpPendiente[0].total),
      alertas_reorden: alertas[0].count,
      saldo_caja: parseFloat(caja[0]?.saldo || 0),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// RUTAS PARA POWER BI (Sin autenticación)
// ============================================================

router.get('/powerbi-export', async (req, res) => {
  try {
    const [rotacion] = await pool.query('SELECT * FROM v_rotacion_inventario');
    const [desecho] = await pool.query('SELECT * FROM v_tasa_desecho');
    const [margen] = await pool.query('SELECT * FROM v_margen_utilidad');
    const [ventas] = await pool.query('SELECT * FROM v_ventas_mensuales');
    const [cxc] = await pool.query('SELECT * FROM v_cuentas_por_cobrar');
    const [vinculacion] = await pool.query('SELECT * FROM v_vinculacion_hardware');
    const [flujo] = await pool.query('SELECT * FROM v_flujo_efectivo');

    res.json({
      rotacion_inventario: rotacion,
      tasa_desecho: desecho,
      margen_utilidad: margen,
      ventas_mensuales: ventas,
      cuentas_por_cobrar: cxc,
      vinculacion_hardware: vinculacion,
      flujo_efectivo: flujo
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
// RUTAS PARA ODOO (Exportación de datos de integración)
// ============================================================

router.get('/odoo-export', async (req, res) => {
  try {
    // Para fines de integración replicamos las vistas analíticas.
    // Se pueden ajustar posteriormente según los módulos activos en Odoo.
    const [rotacion] = await pool.query('SELECT * FROM v_rotacion_inventario');
    const [desecho] = await pool.query('SELECT * FROM v_tasa_desecho');
    const [margen] = await pool.query('SELECT * FROM v_margen_utilidad');
    const [ventas] = await pool.query('SELECT * FROM v_ventas_mensuales');
    const [cxc] = await pool.query('SELECT * FROM v_cuentas_por_cobrar');
    const [vinculacion] = await pool.query('SELECT * FROM v_vinculacion_hardware');
    const [flujo] = await pool.query('SELECT * FROM v_flujo_efectivo');

    res.json({
      rotacion_inventario: rotacion,
      tasa_desecho: desecho,
      margen_utilidad: margen,
      ventas_mensuales: ventas,
      cuentas_por_cobrar: cxc,
      vinculacion_hardware: vinculacion,
      flujo_efectivo: flujo
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/rotacion-inventario', async (req, res) => {
  try { const [rows] = await pool.query('SELECT * FROM v_rotacion_inventario'); res.json(rows); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/tasa-desecho', async (req, res) => {
  try { const [rows] = await pool.query('SELECT * FROM v_tasa_desecho'); res.json(rows); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/margen-utilidad', async (req, res) => {
  try { const [rows] = await pool.query('SELECT * FROM v_margen_utilidad'); res.json(rows); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/ventas-mensuales', async (req, res) => {
  try { const [rows] = await pool.query('SELECT * FROM v_ventas_mensuales'); res.json(rows); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/cuentas-por-cobrar', async (req, res) => {
  try { const [rows] = await pool.query('SELECT * FROM v_cuentas_por_cobrar'); res.json(rows); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/vinculacion-hardware', async (req, res) => {
  try { const [rows] = await pool.query('SELECT * FROM v_vinculacion_hardware'); res.json(rows); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/flujo-efectivo', async (req, res) => {
  try { const [rows] = await pool.query('SELECT * FROM v_flujo_efectivo'); res.json(rows); } 
  catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
