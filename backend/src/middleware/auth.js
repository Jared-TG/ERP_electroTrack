// ============================================================
// Middleware de Autenticación y Autorización por Roles
// ============================================================

/**
 * Verifica que el usuario tenga una sesión activa.
 */
function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'No autenticado. Inicie sesión.' });
  }
  next();
}

/**
 * Verifica que el usuario tenga uno de los roles permitidos.
 * @param  {...string} roles - Roles permitidos (ej: 'admin', 'compras')
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: 'No autenticado.' });
    }
    if (!roles.includes(req.session.user.rol)) {
      return res.status(403).json({
        error: `Acceso denegado. Se requiere rol: ${roles.join(' o ')}`,
      });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
