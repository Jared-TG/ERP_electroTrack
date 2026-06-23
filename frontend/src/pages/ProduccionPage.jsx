import { useState, useEffect } from 'react';
import { api } from '../api/client';

export default function ProduccionPage() {
  const [bom, setBom] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [mac, setMac] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getBom().then(setBom).catch(console.error).finally(() => setLoading(false));
  }, []);

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  const handleProducir = async () => {
    setError('');
    setMsg('');
    try {
      const body = { cantidad: parseInt(cantidad) };
      if (cantidad === 1 && mac.trim()) body.numero_serie = mac.trim();
      const res = await api.producir(body);
      setMsg(`${res.message}. MACs: ${res.numeros_serie.join(', ')}`);
      api.getBom().then(setBom);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p className="text-muted">Cargando BOM...</p>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Producción</h1>
        <p className="page-subtitle">Ensamblaje de Nodo Sensor ElectroTrack basado en BOM</p>
      </div>

      {msg && <div className="alert-banner info">✅ {msg}</div>}
      {error && <div className="alert-banner warning">❌ {error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-title">Lista de Materiales (BOM)</div>
          <p className="text-muted" style={{ fontSize: 'var(--font-xs)', marginBottom: 12 }}>Componentes requeridos por cada Nodo Sensor</p>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Componente</th>
                  <th>SKU</th>
                  <th>Req/Unidad</th>
                  <th>Stock Actual</th>
                  <th>Costo Unitario</th>
                  <th>Costo Línea</th>
                </tr>
              </thead>
              <tbody>
                {bom?.bom?.map((item) => (
                  <tr key={item.id}>
                    <td>{item.componente_nombre}</td>
                    <td className="font-mono">{item.sku}</td>
                    <td className="text-right">{item.cantidad_requerida}</td>
                    <td className={`text-right ${item.stock_actual <= 10 ? 'text-red' : ''}`}>{item.stock_actual}</td>
                    <td className="text-right">{fmt(item.costo_promedio)}</td>
                    <td className="text-right">{fmt(item.costo_linea)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="5" style={{ fontWeight: 700, textAlign: 'right' }}>Costo Total BOM:</td>
                  <td className="text-right" style={{ fontWeight: 700 }}>{fmt(bom?.costo_total_bom)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Producir Nodos</div>
          <div style={{ marginTop: 16 }}>
            <div className="form-group">
              <label className="form-label">Cantidad a producir</label>
              <input
                id="produccion-cantidad"
                type="number"
                className="form-input"
                min="1"
                max="50"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
              />
            </div>
            {parseInt(cantidad) === 1 && (
              <div className="form-group">
                <label className="form-label">MAC Address (opcional)</label>
                <input
                  id="produccion-mac"
                  className="form-input"
                  placeholder="A4:CF:12:E8:3B:XX"
                  value={mac}
                  onChange={(e) => setMac(e.target.value)}
                />
                <p className="text-muted" style={{ fontSize: 'var(--font-xs)', marginTop: 4 }}>
                  Si se deja vacío, se genera automáticamente
                </p>
              </div>
            )}
            <button
              id="produccion-ejecutar"
              className="btn btn-success"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={handleProducir}
            >
              🔧 Ensamblar {cantidad} Nodo(s)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
