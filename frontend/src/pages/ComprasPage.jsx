import { useState, useEffect } from 'react';
import { api } from '../api/client';

const estadoMap = {
  borrador: { label: 'Borrador', cls: 'gray' },
  confirmada: { label: 'Confirmada', cls: 'blue' },
  recibida: { label: 'Recibida', cls: 'green' },
  cancelada: { label: 'Cancelada', cls: 'red' },
};

export default function ComprasPage() {
  const [compras, setCompras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [proveedores, setProveedores] = useState([]);
  const [componentes, setComponentes] = useState([]);
  const [formData, setFormData] = useState({
    proveedor_id: '',
    fecha: new Date().toISOString().split('T')[0],
    tipo_cambio: 1.0,
    notas: '',
  });
  const [detalle, setDetalle] = useState([]);

  const load = () => {
    setLoading(true);
    api.getCompras().then(setCompras).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  const handleAction = async (id, action) => {
    try {
      const res = action === 'confirmar'
        ? await api.confirmarCompra(id)
        : await api.recibirCompra(id);
      setMsg(res.message);
      load();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const openNewOrder = async () => {
    try {
      const provs = await api.getProveedores();
      const comps = await api.getComponentes();
      setProveedores(provs.filter(p => p.activo));
      setComponentes(comps.filter(c => c.activo));
      setFormData({
        proveedor_id: provs.length > 0 ? provs[0].id : '',
        fecha: new Date().toISOString().split('T')[0],
        tipo_cambio: 1.0,
        notas: '',
      });
      setDetalle([]);
      setShowModal(true);
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleAddDetalle = () => {
    if (componentes.length === 0) return;
    setDetalle([...detalle, { componente_id: componentes[0].id, cantidad: 1, precio_unitario: componentes[0].costo_promedio }]);
  };

  const handleDetalleChange = (index, field, value) => {
    const newDetalle = [...detalle];
    newDetalle[index][field] = value;
    
    // Auto-update price when component changes
    if (field === 'componente_id') {
      const comp = componentes.find(c => c.id.toString() === value.toString());
      if (comp) {
        newDetalle[index].precio_unitario = comp.costo_promedio;
      }
    }
    
    setDetalle(newDetalle);
  };

  const handleRemoveDetalle = (index) => {
    const newDetalle = [...detalle];
    newDetalle.splice(index, 1);
    setDetalle(newDetalle);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.proveedor_id || detalle.length === 0) {
      alert('Debes seleccionar un proveedor y agregar al menos un componente a la orden.');
      return;
    }
    
    try {
      const payload = { ...formData, detalle };
      const res = await api.createCompra(payload);
      setMsg(res.message);
      setShowModal(false);
      load();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      alert(err.message);
    }
  };

  // Calcular total temporal del modal
  const totalModal = detalle.reduce((acc, curr) => {
    return acc + (curr.cantidad * curr.precio_unitario * formData.tipo_cambio);
  }, 0);

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Órdenes de Compra</h1>
          <p className="page-subtitle">Gestión de compras a proveedores</p>
        </div>
        <button className="btn btn-primary" onClick={openNewOrder}>
          + Nueva Orden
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
                  <th>Proveedor</th>
                  <th>Fecha</th>
                  <th>T/C</th>
                  <th>Total MXN</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {compras.map((c) => {
                  const st = estadoMap[c.estado] || { label: c.estado, cls: 'gray' };
                  return (
                    <tr key={c.id}>
                      <td className="font-mono">PO-{c.id}</td>
                      <td>{c.proveedor_nombre}</td>
                      <td>{c.fecha?.slice(0, 10)}</td>
                      <td className="font-mono">{parseFloat(c.tipo_cambio).toFixed(2)}</td>
                      <td className="text-right">{fmt(c.total_mxn)}</td>
                      <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                      <td>
                        {c.estado === 'borrador' && (
                          <button className="btn btn-primary btn-sm" onClick={() => handleAction(c.id, 'confirmar')}>
                            Confirmar
                          </button>
                        )}
                        {c.estado === 'confirmada' && (
                          <button className="btn btn-success btn-sm" onClick={() => handleAction(c.id, 'recibir')}>
                            Recibir
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {compras.length === 0 && (
                  <tr>
                    <td colSpan="7" className="text-center text-muted">No hay órdenes registradas.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '800px' }}>
            <h2 className="modal-title">Crear Nueva Orden de Compra</h2>
            <form onSubmit={handleSubmit}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Proveedor</label>
                  <select 
                    className="form-control" 
                    value={formData.proveedor_id} 
                    onChange={e => setFormData({...formData, proveedor_id: e.target.value})}
                    required
                  >
                    <option value="">-- Seleccionar --</option>
                    {proveedores.map(p => (
                      <option key={p.id} value={p.id}>{p.nombre} ({p.moneda})</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Fecha de Pedido</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    value={formData.fecha} 
                    onChange={e => setFormData({...formData, fecha: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Componentes a Pedir</label>
                <table className="data-table" style={{ marginBottom: '1rem' }}>
                  <thead>
                    <tr>
                      <th>Componente</th>
                      <th style={{ width: '100px' }}>Cantidad</th>
                      <th style={{ width: '150px' }}>Precio Unitario</th>
                      <th style={{ width: '150px' }}>Subtotal</th>
                      <th style={{ width: '50px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {detalle.map((item, index) => (
                      <tr key={index}>
                        <td>
                          <select 
                            className="form-control"
                            value={item.componente_id}
                            onChange={(e) => handleDetalleChange(index, 'componente_id', e.target.value)}
                          >
                            {componentes.map(c => (
                              <option key={c.id} value={c.id}>{c.nombre} (SKU: {c.sku})</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input 
                            type="number" 
                            className="form-control" 
                            min="1" 
                            value={item.cantidad} 
                            onChange={(e) => handleDetalleChange(index, 'cantidad', parseFloat(e.target.value) || 1)}
                          />
                        </td>
                        <td>
                          <input 
                            type="number" 
                            className="form-control" 
                            step="0.01"
                            min="0"
                            value={item.precio_unitario} 
                            onChange={(e) => handleDetalleChange(index, 'precio_unitario', parseFloat(e.target.value) || 0)}
                          />
                        </td>
                        <td className="text-right">
                          {fmt(item.cantidad * item.precio_unitario)}
                        </td>
                        <td>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleRemoveDetalle(index)}>
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddDetalle}>
                  + Agregar Componente
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                <div className="form-group" style={{ width: '50%' }}>
                  <label>Notas Adicionales</label>
                  <textarea 
                    className="form-control" 
                    rows="2" 
                    value={formData.notas} 
                    onChange={e => setFormData({...formData, notas: e.target.value})}
                  />
                </div>
                
                <div style={{ textAlign: 'right' }}>
                  <h3 style={{ margin: 0, color: 'var(--text)' }}>Total (MXN)</h3>
                  <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                    {fmt(totalModal)}
                  </p>
                </div>
              </div>

              <div className="modal-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" disabled={detalle.length === 0 || !formData.proveedor_id}>
                  Guardar Orden
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
