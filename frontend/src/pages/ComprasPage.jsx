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

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Órdenes de Compra</h1>
        <p className="page-subtitle">Gestión de compras a proveedores</p>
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
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
