// ============================================================
// ElectroTrack ERP — Servidor Express
// TI Line Software
// ============================================================

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const pool = require('./db/config');

const app = express();
const PORT = process.env.PORT || 4000;

// ========================
// MIDDLEWARE GLOBAL
// ========================
app.set('trust proxy', 1);
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? [process.env.FRONTEND_URL] 
    : ['http://localhost:5173', 'http://localhost:5174'],
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'tiline_erp_secret_2026',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 8, // 8 horas
  },
}));

// ========================
// HEALTH CHECK
// ========================
app.get('/', (req, res) => {
  res.json({
    message: 'ERP TI Line Software — API',
    status: 'running',
    version: '1.0.0',
  });
});

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', database: 'disconnected', error: err.message });
  }
});

app.get('/force-init', async (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    let results = [];
    
    const files = ['schema.sql', 'views.sql', 'seed.sql'];
    for (const file of files) {
      const filePath = path.join(__dirname, 'db', file);
      const sql = fs.readFileSync(filePath, 'utf8');
      await pool.query(sql);
      results.push(`${file} ejecutado con éxito.`);
    }
    
    res.json({ status: 'success', message: 'Base de datos inicializada correctamente', details: results });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message, code: err.code, stack: err.stack });
  }
});

// ========================
// RUTAS
// ========================
const authRoutes          = require('./routes/auth');
const proveedoresRoutes   = require('./routes/proveedores');
const componentesRoutes   = require('./routes/componentes');
const clientesRoutes      = require('./routes/clientes');
const comprasRoutes       = require('./routes/compras');
const inventarioRoutes    = require('./routes/inventario');
const productosRoutes     = require('./routes/productos');
const ventasRoutes        = require('./routes/ventas');
const contabilidadRoutes  = require('./routes/contabilidad');
const reportesRoutes      = require('./routes/reportes');

app.use('/auth',          authRoutes);
app.use('/proveedores',   proveedoresRoutes);
app.use('/componentes',   componentesRoutes);
app.use('/clientes',      clientesRoutes);
app.use('/compras',       comprasRoutes);
app.use('/inventario',    inventarioRoutes);
app.use('/productos',     productosRoutes);
app.use('/ventas',        ventasRoutes);
app.use('/contabilidad',  contabilidadRoutes);
app.use('/reportes',      reportesRoutes);

// ========================
// MANEJO DE ERRORES
// ========================
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Error interno del servidor', details: err.message });
});

// ========================
// INICIAR SERVIDOR
// ========================
app.listen(PORT, '0.0.0.0', () => {
  console.log(`⚡ ERP TI Line Software — API corriendo en http://localhost:${PORT}`);
});
