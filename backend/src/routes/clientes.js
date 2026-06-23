const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth } = require('../middleware/auth');

// GET /clientes
router.get('/', requireAuth, async (req, res) => {
  try {
    const { tipo } = req.query;
    let query = 'SELECT * FROM clientes';
    const params = [];
    if (tipo) {
      query += ' WHERE tipo = ?';
      params.push(tipo);
    }
    query += ' ORDER BY nombre';
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /clientes/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM clientes WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /clientes
router.post('/', requireAuth, async (req, res) => {
  try {
    const { nombre, tipo, rfc, email, telefono, direccion, dias_credito, limite_credito } = req.body;
    if (!nombre) {
      return res.status(400).json({ error: 'Nombre es requerido' });
    }

    // Regla de negocio: residencial = 0 días crédito
    const creditDays = tipo === 'comercial' ? (dias_credito || 30) : 0;
    const creditLimit = tipo === 'comercial' ? (limite_credito || 0) : 0;

    const [result] = await pool.query(
      `INSERT INTO clientes (nombre, tipo, rfc, email, telefono, direccion, dias_credito, limite_credito)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [nombre, tipo || 'residencial', rfc, email, telefono, direccion, creditDays, creditLimit]
    );
    res.status(201).json({ id: result.insertId, message: 'Cliente creado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /clientes/:id
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { nombre, tipo, rfc, email, telefono, direccion, dias_credito, limite_credito, activo } = req.body;
    const creditDays = tipo === 'comercial' ? (dias_credito || 30) : 0;
    const creditLimit = tipo === 'comercial' ? (limite_credito || 0) : 0;

    await pool.query(
      `UPDATE clientes SET nombre=?, tipo=?, rfc=?, email=?, telefono=?, direccion=?, dias_credito=?, limite_credito=?, activo=?
       WHERE id=?`,
      [nombre, tipo, rfc, email, telefono, direccion, creditDays, creditLimit, activo, req.params.id]
    );
    res.json({ message: 'Cliente actualizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
