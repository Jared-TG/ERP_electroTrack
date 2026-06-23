const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth } = require('../middleware/auth');

// GET /productos — Listar productos terminados
router.get('/', requireAuth, async (req, res) => {
  try {
    const { estado } = req.query;
    let query = 'SELECT * FROM productos_terminados';
    const params = [];
    if (estado) {
      query += ' WHERE estado = ?';
      params.push(estado);
    }
    query += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /productos/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM productos_terminados WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /productos/disponibles/count — Contar disponibles para venta
router.get('/disponibles/count', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS disponibles FROM productos_terminados WHERE estado = 'disponible'`
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /productos
router.post('/', requireAuth, async (req, res) => {
  try {
    const { sku, nombre, numero_serie, costo_produccion, precio_venta, estado, notas } = req.body;
    const [result] = await pool.query(
      `INSERT INTO productos_terminados (sku, nombre, numero_serie, costo_produccion, precio_venta, estado, notas)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [sku, nombre, numero_serie, costo_produccion || 0, precio_venta || 0, estado || 'disponible', notas]
    );
    res.status(201).json({ id: result.insertId, message: 'Producto creado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /productos/:id
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { sku, nombre, numero_serie, costo_produccion, precio_venta, estado, notas } = req.body;
    await pool.query(
      `UPDATE productos_terminados SET sku=?, nombre=?, numero_serie=?, costo_produccion=?, precio_venta=?, estado=?, notas=?
       WHERE id=?`,
      [sku, nombre, numero_serie, costo_produccion, precio_venta, estado, notas, req.params.id]
    );
    res.json({ message: 'Producto actualizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
