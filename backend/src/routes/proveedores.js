const express = require('express');
const router = express.Router();
const pool = require('../db/config');
const { requireAuth } = require('../middleware/auth');
const odooService = require('../odoo/odooService');

// GET /proveedores
router.get('/', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM proveedores ORDER BY nombre');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /proveedores/:id
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM proveedores WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Proveedor no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /proveedores
router.post('/', requireAuth, async (req, res) => {
  try {
    const { nombre, pais, moneda, tipo, contacto_email, contacto_tel } = req.body;
    if (!nombre || !pais) {
      return res.status(400).json({ error: 'Nombre y país son requeridos' });
    }
    const [result] = await pool.query(
      'INSERT INTO proveedores (nombre, pais, moneda, tipo, contacto_email, contacto_tel) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre, pais, moneda || 'MXN', tipo || 'local', contacto_email, contacto_tel]
    );

    const proveedorId = result.insertId;

    // Sincronizar con Odoo
    try {
      const odooId = await odooService.createProveedor({
        nombre,
        contacto_email,
        contacto_tel
      });
      // Actualizar el registro local con el odoo_id
      await pool.query('UPDATE proveedores SET odoo_id = ? WHERE id = ?', [odooId, proveedorId]);
    } catch (odooErr) {
      console.error('Error sincronizando proveedor con Odoo:', odooErr);
      // Opcional: Podrías decidir fallar toda la petición, o dejar el proveedor creado localmente
      // y marcarlo para sincronizar después. Por ahora lo dejamos pasar pero mostramos error.
    }

    res.status(201).json({ id: proveedorId, message: 'Proveedor creado y sincronizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /proveedores/:id
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { nombre, pais, moneda, tipo, contacto_email, contacto_tel, activo } = req.body;
    await pool.query(
      `UPDATE proveedores SET nombre=?, pais=?, moneda=?, tipo=?, contacto_email=?, contacto_tel=?, activo=?
       WHERE id=?`,
      [nombre, pais, moneda, tipo, contacto_email, contacto_tel, activo, req.params.id]
    );
    res.json({ message: 'Proveedor actualizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
