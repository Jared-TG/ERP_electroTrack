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

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Ventas</h1>
        <p className="page-subtitle">Pedidos, facturación y seguimiento de clientes</p>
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
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
