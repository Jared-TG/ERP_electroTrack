import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ComprasPage from './pages/ComprasPage';
import InventarioPage from './pages/InventarioPage';
import ProduccionPage from './pages/ProduccionPage';
import VentasPage from './pages/VentasPage';
import ProveedoresPage from './pages/ProveedoresPage';
import ComponentesPage from './pages/ComponentesPage';
import ClientesPage from './pages/ClientesPage';
import ProductosPage from './pages/ProductosPage';
import ContabilidadPage from './pages/ContabilidadPage';
import OdooDashboardPage from './pages/OdooDashboardPage';

function PrivateRoute({ children, allowedRoles }) {
  const { user } = useAuth();
  
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.rol)) {
    return <div style={{ padding: 40, color: '#ef4444' }}>Acceso denegado: No tienes el rol necesario.</div>;
  }
  
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="odoo" element={<OdooDashboardPage />} />
        
        <Route path="compras" element={
          <PrivateRoute allowedRoles={['admin', 'compras']}><ComprasPage /></PrivateRoute>
        } />
        
        <Route path="inventario" element={
          <PrivateRoute allowedRoles={['admin', 'almacen', 'compras', 'ventas']}><InventarioPage /></PrivateRoute>
        } />
        
        <Route path="produccion" element={
          <PrivateRoute allowedRoles={['admin', 'almacen']}><ProduccionPage /></PrivateRoute>
        } />
        
        <Route path="ventas" element={
          <PrivateRoute allowedRoles={['admin', 'ventas']}><VentasPage /></PrivateRoute>
        } />
        
        <Route path="proveedores" element={<ProveedoresPage />} />
        <Route path="componentes" element={<ComponentesPage />} />
        <Route path="clientes" element={<ClientesPage />} />
        <Route path="productos" element={<ProductosPage />} />
        
        <Route path="contabilidad" element={
          <PrivateRoute allowedRoles={['admin']}><ContabilidadPage /></PrivateRoute>
        } />
      </Route>
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
