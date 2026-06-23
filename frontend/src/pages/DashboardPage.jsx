import { useState, useEffect } from 'react';
import { api } from '../api/client';
import DashboardCharts from '../components/DashboardCharts';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [powerBiData, setPowerBiData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getDashboard(),
      api.getPowerBIData()
    ])
    .then(([dashboardRes, powerBiRes]) => {
      setData(dashboardRes);
      setPowerBiData(powerBiRes);
    })
    .catch(console.error)
    .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-muted">Cargando dashboard...</p>;
  if (!data) return <p className="text-red">Error al cargar datos principales</p>;

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Resumen ejecutivo — TI Line Software</p>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card blue">
          <div className="kpi-label">Ingresos Totales</div>
          <div className="kpi-value">{fmt(data.ingresos_totales)}</div>
          <div className="kpi-detail">Facturación acumulada</div>
        </div>

        <div className="kpi-card green">
          <div className="kpi-label">Margen Bruto</div>
          <div className="kpi-value">{data.margen_bruto_pct}%</div>
          <div className="kpi-detail">Utilidad sobre ingresos</div>
        </div>

        <div className="kpi-card cyan">
          <div className="kpi-label">Saldo en Caja</div>
          <div className="kpi-value">{fmt(data.saldo_caja)}</div>
          <div className="kpi-detail">Efectivo disponible</div>
        </div>

        <div className="kpi-card purple">
          <div className="kpi-label">Nodos Vendidos</div>
          <div className="kpi-value">{data.productos_vendidos}</div>
          <div className="kpi-detail">{data.productos_disponibles} disponibles en stock</div>
        </div>

        <div className="kpi-card yellow">
          <div className="kpi-label">CxC Pendiente</div>
          <div className="kpi-value">{fmt(data.cxc_pendiente)}</div>
          <div className="kpi-detail">Cuentas por cobrar</div>
        </div>

        <div className="kpi-card red">
          <div className="kpi-label">CxP Pendiente</div>
          <div className="kpi-value">{fmt(data.cxp_pendiente)}</div>
          <div className="kpi-detail">Cuentas por pagar</div>
        </div>
      </div>

      {data.alertas_reorden > 0 && (
        <div className="alert-banner warning">
          ⚠️ Hay <strong>{data.alertas_reorden}</strong> alerta(s) de reorden activa(s). Revisa el módulo de Inventario.
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-title">Resumen Financiero</div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>Ingresos Totales</td><td className="text-right text-green">{fmt(data.ingresos_totales)}</td></tr>
              <tr><td>Costo de Ventas</td><td className="text-right text-red">{fmt(data.costo_ventas_total)}</td></tr>
              <tr><td>Utilidad Bruta</td><td className="text-right text-blue">{fmt(data.ingresos_totales - data.costo_ventas_total)}</td></tr>
              <tr><td>Cuentas por Cobrar</td><td className="text-right text-yellow">{fmt(data.cxc_pendiente)}</td></tr>
              <tr><td>Cuentas por Pagar</td><td className="text-right text-red">{fmt(data.cxp_pendiente)}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-title">Estado de Inventario</div>
          <table className="data-table" style={{ marginTop: 12 }}>
            <tbody>
              <tr><td>Nodos Producidos (total)</td><td className="text-right">{data.productos_vendidos + data.productos_disponibles}</td></tr>
              <tr><td>Vendidos</td><td className="text-right text-green">{data.productos_vendidos}</td></tr>
              <tr><td>Disponibles</td><td className="text-right text-blue">{data.productos_disponibles}</td></tr>
              <tr><td>Alertas de Reorden</td><td className="text-right text-yellow">{data.alertas_reorden}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* SECCIÓN ANALÍTICA (Recharts) */}
      <div className="card" style={{ marginTop: 24, padding: 0, overflow: 'hidden' }}>
        <div className="card-title" style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
          Dashboard Ejecutivo y Analítico (Gráficas Dinámicas)
        </div>
        
        {/* Aquí va nuestro nuevo componente de gráficas enviándole los datos */}
        <DashboardCharts data={powerBiData} />
        
      </div>

    </div>
  );
}
