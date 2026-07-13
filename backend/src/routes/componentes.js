const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth } = require('../middleware/auth');
const odooService = require('../odoo/odooService');

// GET /componentes
router.get('/', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM componentes ORDER BY nombre');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /componentes/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM componentes WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Componente no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /componentes
router.post('/', requireAuth, async (req, res) => {
  try {
    const { nombre, sku, categoria, unidad_medida, stock_actual, stock_minimo, costo_promedio } = req.body;
    if (!nombre || !sku) {
      return res.status(400).json({ error: 'Nombre y SKU son requeridos' });
    }
    const [result] = await pool.query(
      `INSERT INTO componentes (nombre, sku, categoria, unidad_medida, stock_actual, stock_minimo, costo_promedio)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [nombre, sku, categoria || 'general', unidad_medida || 'pieza', stock_actual || 0, stock_minimo || 10, costo_promedio || 0]
    );

    const componenteId = result.insertId;

    // Sincronizar con Odoo
    try {
      const odooId = await odooService.createComponente({
        nombre,
        sku,
        costo_promedio
      });
      await pool.query('UPDATE componentes SET odoo_id = ? WHERE id = ?', [odooId, componenteId]);
    } catch (odooErr) {
      console.error('Error sincronizando componente con Odoo:', odooErr);
    }

    res.status(201).json({ id: componenteId, message: 'Componente creado y sincronizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /componentes/:id
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { nombre, sku, categoria, unidad_medida, stock_minimo, costo_promedio, activo } = req.body;
    await pool.query(
      `UPDATE componentes SET nombre=?, sku=?, categoria=?, unidad_medida=?, stock_minimo=?, costo_promedio=?, activo=?
       WHERE id=?`,
      [nombre, sku, categoria, unidad_medida, stock_minimo, costo_promedio, activo, req.params.id]
    );
    res.json({ message: 'Componente actualizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /componentes/alertas/reorden — Componentes con stock bajo
router.get('/alertas/reorden', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM componentes WHERE stock_actual <= stock_minimo AND activo = TRUE'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
