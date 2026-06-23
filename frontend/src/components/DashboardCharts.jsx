import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts';

export default function DashboardCharts({ data }) {
  if (!data) return <p className="text-muted">Cargando gráficas analíticas...</p>;

  // Formateador de moneda
  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  // 1. Datos para Ventas Mensuales (BarChart)
  const ventasData = data.ventas_mensuales?.map(v => ({
    name: `${v.mes_nombre.slice(0, 3)} ${v.anio}`,
    Ventas: parseFloat(v.total_facturado_mxn)
  })) || [];

  // 2. Datos para Flujo de Efectivo (PieChart)
  const COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#3b82f6'];
  const flujoData = data.flujo_efectivo?.filter(f => parseFloat(f.monto) > 0).map((f, index) => ({
    name: f.concepto,
    value: parseFloat(f.monto),
    color: COLORS[index % COLORS.length]
  })) || [];

  // 3. Datos para Rotación de Inventario (LineChart o BarChart Horizontal)
  const rotacionData = data.rotacion_inventario?.map(r => ({
    name: r.sku,
    Dias: parseFloat(r.dias_rotacion)
  })).slice(0, 10) || []; // Top 10 componentes

  return (
    <div style={{ padding: '20px', backgroundColor: '#0f172a' }}>
      
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '20px' }}>
        {/* GRÁFICA 1: VENTAS MENSUALES */}
        <div style={{ backgroundColor: '#1e293b', borderRadius: '8px', padding: '16px', border: '1px solid #334155' }}>
          <h3 style={{ color: '#e2e8f0', fontSize: '14px', textTransform: 'uppercase', marginBottom: '16px', fontWeight: 600 }}>
            Tendencia de Facturación (MXN)
          </h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ventasData} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(val) => `$${val/1000}k`} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{ fill: '#334155', opacity: 0.4 }} 
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #3b82f6', borderRadius: '8px', color: '#fff' }}
                  formatter={(value) => [fmt(value), 'Facturación']}
                />
                <Bar dataKey="Ventas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRÁFICA 2: FLUJO DE EFECTIVO (DONUT) */}
        <div style={{ backgroundColor: '#1e293b', borderRadius: '8px', padding: '16px', border: '1px solid #334155' }}>
          <h3 style={{ color: '#e2e8f0', fontSize: '14px', textTransform: 'uppercase', marginBottom: '16px', fontWeight: 600 }}>
            Distribución de Capital
          </h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={flujoData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {flujoData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '8px', color: '#fff' }}
                  formatter={(value) => fmt(value)}
                />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* GRÁFICA 3: ROTACIÓN DE INVENTARIO */}
      <div style={{ backgroundColor: '#1e293b', borderRadius: '8px', padding: '16px', border: '1px solid #334155' }}>
        <h3 style={{ color: '#e2e8f0', fontSize: '14px', textTransform: 'uppercase', marginBottom: '16px', fontWeight: 600 }}>
          Días de Rotación por Componente (Top 10)
        </h3>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rotacionData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #f59e0b', borderRadius: '8px', color: '#fff' }}
                formatter={(value) => [`${value} días`, 'Rotación']}
              />
              <Line type="monotone" dataKey="Dias" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, fill: '#f59e0b', strokeWidth: 2, stroke: '#0f172a' }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
