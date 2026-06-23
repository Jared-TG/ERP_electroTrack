const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error en la petición');
  return data;
}

export const api = {
  // Auth
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  // Proveedores
  getProveedores: () => request('/proveedores'),
  createProveedor: (body) => request('/proveedores', { method: 'POST', body: JSON.stringify(body) }),
  updateProveedor: (id, body) => request(`/proveedores/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Componentes
  getComponentes: () => request('/componentes'),
  createComponente: (body) => request('/componentes', { method: 'POST', body: JSON.stringify(body) }),
  updateComponente: (id, body) => request(`/componentes/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Clientes
  getClientes: (tipo) => request(`/clientes${tipo ? `?tipo=${tipo}` : ''}`),
  createCliente: (body) => request('/clientes', { method: 'POST', body: JSON.stringify(body) }),
  updateCliente: (id, body) => request(`/clientes/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Compras
  getCompras: () => request('/compras'),
  getCompra: (id) => request(`/compras/${id}`),
  createCompra: (body) => request('/compras', { method: 'POST', body: JSON.stringify(body) }),
  confirmarCompra: (id) => request(`/compras/${id}/confirmar`, { method: 'PUT' }),
  recibirCompra: (id) => request(`/compras/${id}/recibir`, { method: 'PUT' }),

  // Inventario
  getMovimientos: () => request('/inventario/movimientos'),
  getAlertas: () => request('/inventario/alertas'),
  getBom: () => request('/inventario/bom'),
  producir: (body) => request('/inventario/producir', { method: 'POST', body: JSON.stringify(body) }),
  ajusteInventario: (body) => request('/inventario/ajuste', { method: 'POST', body: JSON.stringify(body) }),

  // Productos
  getProductos: (estado) => request(`/productos${estado ? `?estado=${estado}` : ''}`),
  createProducto: (body) => request('/productos', { method: 'POST', body: JSON.stringify(body) }),
  updateProducto: (id, body) => request(`/productos/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Ventas
  getVentas: () => request('/ventas'),
  getVenta: (id) => request(`/ventas/${id}`),
  createVenta: (body) => request('/ventas', { method: 'POST', body: JSON.stringify(body) }),
  confirmarVenta: (id) => request(`/ventas/${id}/confirmar`, { method: 'PUT' }),
  facturarVenta: (id) => request(`/ventas/${id}/facturar`, { method: 'PUT' }),

  // Contabilidad
  getCuentas: () => request('/contabilidad/cuentas'),
  getAsientos: () => request('/contabilidad/asientos'),
  getAsiento: (id) => request(`/contabilidad/asientos/${id}`),
  getCxC: () => request('/contabilidad/cxc'),
  getCxP: () => request('/contabilidad/cxp'),
  pagarCxC: (id) => request(`/contabilidad/cxc/${id}/pagar`, { method: 'PUT' }),
  pagarCxP: (id) => request(`/contabilidad/cxp/${id}/pagar`, { method: 'PUT' }),

  // Reportes
  getDashboard: () => request('/reportes/dashboard'),
  getPowerBIData: () => request('/reportes/powerbi-export'),
  getOdooData: () => request('/reportes/odoo-export'),
  getRotacionInventario: () => request('/reportes/rotacion-inventario'),
  getTasaDesecho: () => request('/reportes/tasa-desecho'),
  getMargenUtilidad: () => request('/reportes/margen-utilidad'),
  getVentasMensuales: () => request('/reportes/ventas-mensuales'),
  getCxCReport: () => request('/reportes/cuentas-por-cobrar'),
  getVinculacion: () => request('/reportes/vinculacion-hardware'),
  getFlujoEfectivo: () => request('/reportes/flujo-efectivo'),
};
