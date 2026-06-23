import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navSections = [
  {
    title: 'General',
    links: [
      { to: '/', icon: '📊', label: 'Dashboard' },
      { to: '/odoo', icon: '🟣', label: 'Dashboard Odoo' },
    ],
  },
  {
    title: 'Operaciones',
    links: [
      { to: '/compras', icon: '🛒', label: 'Compras' },
      { to: '/inventario', icon: '📦', label: 'Inventario' },
      { to: '/produccion', icon: '🔧', label: 'Producción' },
      { to: '/ventas', icon: '💰', label: 'Ventas' },
    ],
  },
  {
    title: 'Catálogos',
    links: [
      { to: '/proveedores', icon: '🏢', label: 'Proveedores' },
      { to: '/componentes', icon: '🔩', label: 'Componentes' },
      { to: '/clientes', icon: '👥', label: 'Clientes' },
      { to: '/productos', icon: '📟', label: 'Productos' },
    ],
  },
  {
    title: 'Finanzas',
    links: [
      { to: '/contabilidad', icon: '📒', label: 'Contabilidad' },
    ],
  },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            ⚡ ERP
            <span>TI Line</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navSections.map((section) => (
            <div className="sidebar-section" key={section.title}>
              <div className="sidebar-section-title">{section.title}</div>
              {section.links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                >
                  <span className="icon">{link.icon}</span>
                  {link.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {user?.nombre?.charAt(0) || 'U'}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.nombre}</div>
              <div className="sidebar-user-role">{user?.rol}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm mt-4" style={{ width: '100%' }} onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
