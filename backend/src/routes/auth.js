const express = require('express');
const router = express.Router();
const pool = require('../db/config');

// POST /auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, contrasena } = req.body;
    if (!email || !contrasena) {
      return res.status(400).json({ error: 'Email y contraseña son requeridos' });
    }

    const [rows] = await pool.query(
      `SELECT u.id, u.nombre, u.email, u.activo, r.nombre AS rol
       FROM usuarios_erp u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.email = ? AND u.contrasena = ?`,
      [email, contrasena]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const user = rows[0];
    if (!user.activo) {
      return res.status(403).json({ error: 'Usuario desactivado' });
    }

    req.session.user = {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
    };

    res.json({ message: 'Login exitoso', user: req.session.user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Sesión cerrada' });
});

// GET /auth/me — Obtener usuario actual
router.get('/me', (req, res) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'No autenticado' });
  }
  res.json({ user: req.session.user });
});

module.exports = router;
