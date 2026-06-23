import { useState, useEffect } from 'react';
import { api } from '../api/client';
import OdooDashboardCharts from '../components/OdooDashboardCharts';

export default function OdooDashboardPage() {
  const [odooData, setOdooData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getOdooData()
      .then(res => setOdooData(res))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-muted" style={{ padding: '20px' }}>Cargando dashboard de Odoo...</p>;
  if (!odooData) return <p className="text-red" style={{ padding: '20px' }}>Error al cargar datos de Odoo</p>;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ backgroundColor: '#714B67', color: 'white', padding: '8px 12px', borderRadius: '4px', fontWeight: 'bold' }}>
          Odoo
        </div>
        <div>
          <h1 className="page-title" style={{ margin: 0 }}>Dashboard Integrado</h1>
          <p className="page-subtitle" style={{ margin: 0 }}>Sincronización de Analíticas con Odoo</p>
        </div>
      </div>

      <div style={{ padding: '20px' }}>
        <p style={{ color: '#4b5563', marginBottom: '20px' }}>
          Esta vista simula los datos que se exportarían o visualizarían en el módulo de Dashboards de Odoo.
        </p>

        {/* Sección del Dashboard estilo Odoo */}
        <OdooDashboardCharts data={odooData} />
      </div>
    </div>
  );
}
