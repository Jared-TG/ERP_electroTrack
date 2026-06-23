import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts';

export default function OdooDashboardCharts({ data }) {
  if (!data) return <p className="text-muted">Cargando métricas de Odoo...</p>;

  // Formateador de moneda
  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);

  // 1. Datos para Ventas Mensuales (AreaChart - estilo Odoo)
  const ventasData = data.ventas_mensuales?.map(v => ({
    name: `${v.mes_nombre.slice(0, 3)} ${v.anio}`,
    Ventas: parseFloat(v.total_facturado_mxn)
  })) || [];

  // 2. Datos para Flujo de Efectivo (PieChart - colores corporativos)
  const COLORS = ['#714B67', '#017E84', '#8F8F8F', '#465261']; // Colores estilo Odoo clásico
  const flujoData = data.flujo_efectivo?.filter(f => parseFloat(f.monto) > 0).map((f, index) => ({
    name: f.concepto,
    value: parseFloat(f.monto),
    color: COLORS[index % COLORS.length]
  })) || [];

  // 3. Datos para Rotación de Inventario (BarChart Horizontal / Vertical)
  const rotacionData = data.rotacion_inventario?.map(r => ({
    name: r.sku,
    Dias: parseFloat(r.dias_rotacion)
  })).slice(0, 8) || []; // Top 8 componentes

  return (
    <div style={{ padding: '20px', backgroundColor: '#f9fafb' }}>
      
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '20px' }}>
        {/* GRÁFICA 1: VENTAS MENSUALES */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '16px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h3 style={{ color: '#374151', fontSize: '15px', marginBottom: '16px', fontWeight: 600, borderBottom: '1px solid #f3f4f6', paddingBottom: '8px' }}>
            Facturación Mensual (Integración Ventas Odoo)
          </h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ventasData} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#714B67" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#714B67" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(val) => `$${val/1000}k`} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '4px', color: '#374151', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}
                  formatter={(value) => [fmt(value), 'Facturado']}
                />
                <Area type="monotone" dataKey="Ventas" stroke="#714B67" fillOpacity={1} fill="url(#colorVentas)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRÁFICA 2: FLUJO DE EFECTIVO (DONUT) */}
        <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '16px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h3 style={{ color: '#374151', fontSize: '15px', marginBottom: '16px', fontWeight: 600, borderBottom: '1px solid #f3f4f6', paddingBottom: '8px' }}>
            Distribución de Capital (Odoo Accounting)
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
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {flujoData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '4px', color: '#374151' }}
                  formatter={(value) => fmt(value)}
                />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px', color: '#4b5563' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* GRÁFICA 3: ROTACIÓN DE INVENTARIO */}
      <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '16px', border: '1px solid #e5e7eb', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h3 style={{ color: '#374151', fontSize: '15px', marginBottom: '16px', fontWeight: 600, borderBottom: '1px solid #f3f4f6', paddingBottom: '8px' }}>
          Rotación de Inventario (Odoo Inventory - Días)
        </h3>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rotacionData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="name" stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                cursor={{ fill: '#f3f4f6' }}
                contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '4px', color: '#374151' }}
                formatter={(value) => [`${value} días`, 'Rotación']}
              />
              <Bar dataKey="Dias" fill="#017E84" radius={[4, 4, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
