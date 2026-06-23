import { useState, useEffect } from 'react';
import { api } from '../api/client';

export default function InventarioPage() {
  const [componentes, setComponentes] = useState([]);
  const [alertas, setAlertas] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('stock');

  useEffect(() => {
    Promise.all([
      api.getComponentes(),
      api.getAlertas(),
      api.getMovimientos(),
    ]).then(([comp, al, mov]) => {
      setComponentes(comp);
      setAlertas(al);
      setMovimientos(mov);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  const tipoLabels = {
    entrada_compra: { label: 'Entrada Compra', cls: 'green' },
    salida_produccion: { label: 'Salida Producción', cls: 'yellow' },
    entrada_produccion: { label: 'Entrada Prod.', cls: 'blue' },
    salida_venta: { label: 'Salida Venta', cls: 'purple' },
    ajuste: { label: 'Ajuste', cls: 'gray' },
    desecho: { label: 'Desecho', cls: 'red' },
  };

  if (loading) return <p className="text-muted">Cargando inventario...</p>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Inventario</h1>
        <p className="page-subtitle">Control de existencias y movimientos</p>
      </div>

      {alertas.length > 0 && (
        <div className="alert-banner warning">
          ⚠️ {alertas.length} componente(s) por debajo del stock mínimo: {alertas.map(a => a.componente_nombre).join(', ')}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button className={`btn ${tab === 'stock' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('stock')}>Stock Actual</button>
        <button className={`btn ${tab === 'movimientos' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('movimientos')}>Movimientos</button>
      </div>

      {tab === 'stock' && (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Componente</th>
                  <th>SKU</th>
                  <th>Categoría</th>
                  <th>Stock</th>
                  <th>Mínimo</th>
                  <th>Costo Prom.</th>
                  <th>Valor</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {componentes.map((c) => {
                  const low = c.stock_actual <= c.stock_minimo;
                  return (
                    <tr key={c.id}>
                      <td>{c.nombre}</td>
                      <td className="font-mono">{c.sku}</td>
                      <td>{c.categoria}</td>
                      <td className={`text-right ${low ? 'text-red' : ''}`} style={{ fontWeight: low ? 700 : 400 }}>{c.stock_actual}</td>
                      <td className="text-right text-muted">{c.stock_minimo}</td>
                      <td className="text-right">{fmt(c.costo_promedio)}</td>
                      <td className="text-right">{fmt(c.stock_actual * c.costo_promedio)}</td>
                      <td>{low ? <span className="badge red">⚠ Bajo</span> : <span className="badge green">OK</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'movimientos' && (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Componente / Producto</th>
                  <th>Cantidad</th>
                  <th>Referencia</th>
                </tr>
              </thead>
              <tbody>
                {movimientos.slice(0, 50).map((m) => {
                  const t = tipoLabels[m.tipo] || { label: m.tipo, cls: 'gray' };
                  return (
                    <tr key={m.id}>
                      <td>{m.fecha?.slice(0, 10)}</td>
                      <td><span className={`badge ${t.cls}`}>{t.label}</span></td>
                      <td>{m.componente_nombre || m.producto_nombre || '—'}</td>
                      <td className="text-right">{m.cantidad}</td>
                      <td className="font-mono">{m.referencia}</td>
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
