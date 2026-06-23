import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ContabilidadPage() {
  const { user } = useAuth();
  const [cuentas, setCuentas] = useState([]);
  const [asientos, setAsientos] = useState([]);
  const [cxc, setCxc] = useState([]);
  const [cxp, setCxp] = useState([]);
  const [tab, setTab] = useState('cuentas');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([
      api.getCuentas(),
      api.getAsientos(),
      api.getCxC(),
      api.getCxP(),
    ]).then(([cu, as, cc, cp]) => {
      setCuentas(cu);
      setAsientos(as);
      setCxc(cc);
      setCxp(cp);
    }).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  const handlePagarCxC = async (id) => {
    try {
      const res = await api.pagarCxC(id);
      setMsg(res.message);
      load();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) { setMsg(err.message); }
  };

  const handlePagarCxP = async (id) => {
    try {
      const res = await api.pagarCxP(id);
      setMsg(res.message);
      load();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) { setMsg(err.message); }
  };

  const tipoColors = { activo: 'blue', pasivo: 'red', ingreso: 'green', gasto: 'yellow', capital: 'purple' };

  if (loading) return <p className="text-muted">Cargando contabilidad...</p>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Contabilidad</h1>
        <p className="page-subtitle">Plan de cuentas, asientos, CxC y CxP</p>
      </div>

      {msg && <div className="alert-banner info">✅ {msg}</div>}

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {['cuentas', 'asientos', 'cxc', 'cxp'].map(t => (
          <button key={t} className={`btn ${tab === t ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab(t)}>
            {{ cuentas: '📒 Cuentas', asientos: '📝 Asientos', cxc: '📥 CxC', cxp: '📤 CxP' }[t]}
          </button>
        ))}
      </div>

      {tab === 'cuentas' && (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead><tr><th>Código</th><th>Cuenta</th><th>Tipo</th><th>Saldo</th></tr></thead>
              <tbody>
                {cuentas.map(c => (
                  <tr key={c.id}>
                    <td className="font-mono">{c.codigo}</td>
                    <td>{c.nombre}</td>
                    <td><span className={`badge ${tipoColors[c.tipo]}`}>{c.tipo}</span></td>
                    <td className="text-right" style={{ fontWeight: 600 }}>{fmt(c.saldo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'asientos' && (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Fecha</th><th>Descripción</th><th>Referencia</th></tr></thead>
              <tbody>
                {asientos.map(a => (
                  <tr key={a.id}>
                    <td className="font-mono">{a.id}</td>
                    <td>{a.fecha?.slice(0, 10)}</td>
                    <td>{a.descripcion}</td>
                    <td className="font-mono">{a.referencia_origen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'cxc' && (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead><tr><th>Factura</th><th>Cliente</th><th>Monto</th><th>Emisión</th><th>Vencimiento</th><th>Estado</th><th>Acción</th></tr></thead>
              <tbody>
                {cxc.map(c => (
                  <tr key={c.id}>
                    <td className="font-mono">F-{c.factura_id}</td>
                    <td>{c.cliente_nombre}</td>
                    <td className="text-right">{fmt(c.monto)}</td>
                    <td>{c.fecha_emision?.slice(0, 10)}</td>
                    <td>{c.fecha_vencimiento?.slice(0, 10)}</td>
                    <td><span className={`badge ${c.estado === 'pagada' ? 'green' : c.estado === 'vencida' ? 'red' : 'yellow'}`}>{c.estado}</span></td>
                    <td>
                      {c.estado !== 'pagada' && user?.rol === 'admin' && (
                        <button className="btn btn-success btn-sm" onClick={() => handlePagarCxC(c.id)}>Cobrar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'cxp' && (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead><tr><th>PO</th><th>Proveedor</th><th>Monto</th><th>Emisión</th><th>Vencimiento</th><th>Estado</th><th>Acción</th></tr></thead>
              <tbody>
                {cxp.map(c => (
                  <tr key={c.id}>
                    <td className="font-mono">PO-{c.orden_compra_id}</td>
                    <td>{c.proveedor_nombre}</td>
                    <td className="text-right">{fmt(c.monto)}</td>
                    <td>{c.fecha_emision?.slice(0, 10)}</td>
                    <td>{c.fecha_vencimiento?.slice(0, 10)}</td>
                    <td><span className={`badge ${c.estado === 'pagada' ? 'green' : c.estado === 'vencida' ? 'red' : 'yellow'}`}>{c.estado}</span></td>
                    <td>
                      {c.estado !== 'pagada' && user?.rol === 'admin' && (
                        <button className="btn btn-danger btn-sm" onClick={() => handlePagarCxP(c.id)}>Pagar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
