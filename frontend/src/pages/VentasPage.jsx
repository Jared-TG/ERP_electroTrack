import { useState, useEffect } from 'react';
import { api } from '../api/client';

const estadoMap = {
  borrador: { label: 'Borrador', cls: 'gray' },
  confirmado: { label: 'Confirmado', cls: 'blue' },
  facturado: { label: 'Facturado', cls: 'green' },
  cancelado: { label: 'Cancelado', cls: 'red' },
};

export default function VentasPage() {
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [clientes, setClientes] = useState([]);
  const [productosDisponibles, setProductosDisponibles] = useState([]);
  const [quantities, setQuantities] = useState({}); // { 'Nombre Producto': cantidad }
  
  const [formData, setFormData] = useState({
    cliente_id: '',
    fecha: new Date().toISOString().split('T')[0],
    notas: '',
    productos_ids: []
  });

  const load = () => {
    setLoading(true);
    api.getVentas().then(setVentas).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  const handleAction = async (id, action) => {
    try {
      const res = action === 'confirmar'
        ? await api.confirmarVenta(id)
        : await api.facturarVenta(id);
      setMsg(res.message);
      load();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const openNewSale = async () => {
    try {
      const cls = await api.getClientes();
      const prods = await api.getProductos('disponible');
      // Filtramos solo los que realmente tienen número de serie y están disponibles
      setClientes(cls);
      setProductosDisponibles(prods.filter(p => p.numero_serie && p.estado === 'disponible'));
      setQuantities({});
      setFormData({
        cliente_id: cls.length > 0 ? cls[0].id : '',
        fecha: new Date().toISOString().split('T')[0],
        notas: '',
        productos_ids: []
      });
      setShowModal(true);
    } catch (err) {
      setMsg(err.message);
    }
  };

  // Agrupamos los productos por nombre para mostrar cantidad
  const groupedProducts = productosDisponibles.reduce((acc, p) => {
    if (!acc[p.nombre]) {
      acc[p.nombre] = { nombre: p.nombre, precio: p.precio_venta, ids: [] };
    }
    acc[p.nombre].ids.push(p.id);
    return acc;
  }, {});

  const handleQuantityChange = (nombre, qty, max) => {
    let val = parseInt(qty) || 0;
    if (val < 0) val = 0;
    if (val > max) val = max;
    setQuantities(prev => ({ ...prev, [nombre]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Recopilar los IDs basados en las cantidades seleccionadas
    const selectedIds = [];
    Object.entries(quantities).forEach(([nombre, qty]) => {
      if (qty > 0) {
        const group = groupedProducts[nombre];
        // Tomamos los primeros 'qty' IDs de este producto
        selectedIds.push(...group.ids.slice(0, qty));
      }
    });

    if (!formData.cliente_id || selectedIds.length === 0) {
      alert('Debes seleccionar un cliente y agregar al menos 1 unidad de producto.');
      return;
    }

    try {
      const payload = { ...formData, productos_ids: selectedIds };
      const res = await api.createVenta(payload);
      setMsg(res.message);
      setShowModal(false);
      load();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Ventas</h1>
          <p className="page-subtitle">Pedidos, facturación y seguimiento de clientes</p>
        </div>
        <button className="btn btn-primary" onClick={openNewSale}>
          + Nueva Venta
        </button>
      </div>

      {msg && <div className="alert-banner info">✅ {msg}</div>}

      {loading ? <p className="text-muted">Cargando...</p> : (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Cliente</th>
                  <th>Tipo</th>
                  <th>Fecha</th>
                  <th>Forma Pago</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {ventas.map((v) => {
                  const st = estadoMap[v.estado] || { label: v.estado, cls: 'gray' };
                  return (
                    <tr key={v.id}>
                      <td className="font-mono">V-{v.id}</td>
                      <td>{v.cliente_nombre}</td>
                      <td><span className={`badge ${v.cliente_tipo === 'comercial' ? 'purple' : 'blue'}`}>{v.cliente_tipo}</span></td>
                      <td>{v.fecha?.slice(0, 10)}</td>
                      <td>{v.forma_pago === 'contado' ? '💵 Contado' : '📅 Crédito 30d'}</td>
                      <td className="text-right">{fmt(v.total_mxn)}</td>
                      <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                      <td>
                        {v.estado === 'borrador' && (
                          <button className="btn btn-primary btn-sm" onClick={() => handleAction(v.id, 'confirmar')}>
                            Confirmar
                          </button>
                        )}
                        {v.estado === 'confirmado' && (
                          <button className="btn btn-success btn-sm" onClick={() => handleAction(v.id, 'facturar')}>
                            Facturar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {ventas.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center text-muted">No hay ventas registradas.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <h2 className="modal-title">Crear Nuevo Pedido de Venta</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Cliente</label>
                <select 
                  className="form-control" 
                  value={formData.cliente_id} 
                  onChange={e => setFormData({...formData, cliente_id: e.target.value})}
                  required
                >
                  <option value="">-- Seleccionar Cliente --</option>
                  {clientes.map(c => (
                    <option key={c.id} value={c.id}>{c.nombre} ({c.tipo})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Fecha del Pedido</label>
                <input 
                  type="date" 
                  className="form-control" 
                  value={formData.fecha} 
                  onChange={e => setFormData({...formData, fecha: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Selección de Productos</label>
                <div style={{ border: '1px solid var(--border)', padding: '1rem', borderRadius: '4px' }}>
                  {Object.keys(groupedProducts).length === 0 ? (
                    <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>No hay productos terminados disponibles en almacén.</p>
                  ) : (
                    Object.values(groupedProducts).map(group => (
                      <div key={group.nombre} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border)' }}>
                        <div>
                          <strong>{group.nombre}</strong>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            Precio: {fmt(group.precio)} | Disp: {group.ids.length}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.85rem' }}>Cantidad:</span>
                          <input 
                            type="number" 
                            className="form-control" 
                            style={{ width: '80px', textAlign: 'center' }}
                            min="0"
                            max={group.ids.length}
                            value={quantities[group.nombre] || ''}
                            onChange={(e) => handleQuantityChange(group.nombre, e.target.value, group.ids.length)}
                            placeholder="0"
                          />
                        </div>
                      </div>
                    ))
                  )}
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem', marginBottom: 0 }}>
                    * El sistema asignará automáticamente las direcciones MAC en segundo plano.
                  </p>
                </div>
              </div>

              <div className="form-group">
                <label>Notas Adicionales</label>
                <textarea 
                  className="form-control" 
                  rows="2" 
                  value={formData.notas} 
                  onChange={e => setFormData({...formData, notas: e.target.value})}
                />
              </div>

              <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={!formData.cliente_id || Object.values(quantities).reduce((a,b)=>a+b, 0) === 0}>
                  Guardar Pedido
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
// Forzar recarga de Vite
