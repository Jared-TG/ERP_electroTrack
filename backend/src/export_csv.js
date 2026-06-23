const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const vistas = [
  'v_rotacion_inventario',
  'v_tasa_desecho',
  'v_margen_utilidad',
  'v_ventas_mensuales',
  'v_cuentas_por_cobrar',
  'v_vinculacion_hardware',
  'v_flujo_efectivo'
];

const exportDir = path.join(__dirname, 'powerbi_exports');

if (!fs.existsSync(exportDir)) {
  fs.mkdirSync(exportDir);
}

function jsonToCsv(items) {
  if (items.length === 0) return '';
  const header = Object.keys(items[0]);
  const csv = [
    header.join(','),
    ...items.map(row => 
      header.map(fieldName => {
        let val = row[fieldName];
        if (val === null || val === undefined) val = '';
        val = val.toString().replace(/"/g, '""');
        if (val.search(/("|,|\n)/g) >= 0) val = `"${val}"`;
        return val;
      }).join(',')
    )
  ];
  return csv.join('\r\n');
}

async function exportViews() {
  console.log('⏳ Iniciando exportación a CSV para Power BI...');
  
  const pool = mysql.createPool({
    host: 'localhost',
    port: 3307,
    user: 'erp_admin',
    password: 'erp_password_2026',
    database: 'erp_tiline_db',
    waitForConnections: true,
    connectionLimit: 5
  });

  for (const vista of vistas) {
    try {
      const [rows] = await pool.query(`SELECT * FROM ${vista}`);
      const csvData = jsonToCsv(rows);
      const filePath = path.join(exportDir, `${vista}.csv`);
      fs.writeFileSync(filePath, csvData, 'utf8');
      console.log(`✅ Creado: ${vista}.csv (${rows.length} registros)`);
    } catch (err) {
      console.error(`❌ Error exportando ${vista}:`, err.message);
    }
  }
  
  console.log(`\n🎉 ¡Exportación completada!`);
  console.log(`Tus archivos CSV están en la carpeta: backend/src/powerbi_exports/`);
  process.exit(0);
}

exportViews();
