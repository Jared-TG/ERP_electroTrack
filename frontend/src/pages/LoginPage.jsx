import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, contrasena);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (userEmail, pass) => {
    setEmail(userEmail);
    setContrasena(pass);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-title">⚡ ERP TI Line</div>
        <p className="login-subtitle">Sistema de Gestión Empresarial</p>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@tiline.mx"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button
            id="login-submit"
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
            disabled={loading}
          >
            {loading ? 'Ingresando...' : 'Iniciar Sesión'}
          </button>
        </form>

        <div style={{ marginTop: 24, borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
          <p className="text-muted" style={{ fontSize: 'var(--font-xs)', marginBottom: 8 }}>Acceso rápido (demo):</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => quickLogin('admin@tiline.mx', 'admin123')}>Admin</button>
            <button className="btn btn-ghost btn-sm" onClick={() => quickLogin('compras@tiline.mx', 'compras123')}>Compras</button>
            <button className="btn btn-ghost btn-sm" onClick={() => quickLogin('almacen@tiline.mx', 'almacen123')}>Almacén</button>
            <button className="btn btn-ghost btn-sm" onClick={() => quickLogin('ventas@tiline.mx', 'ventas123')}>Ventas</button>
          </div>
        </div>
      </div>
    </div>
  );
}
