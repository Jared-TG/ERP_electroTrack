const pool = require('./src/db/config');
const fs = require('fs');
const path = require('path');

async function initDB() {
  try {
    console.log('Iniciando inyeccion de base de datos...');
    const files = ['schema.sql', 'views.sql', 'seed.sql'];
    
    for (const file of files) {
      console.log(`Ejecutando ${file}...`);
      const filePath = path.join(__dirname, 'src', 'db', file);
      const sql = fs.readFileSync(filePath, 'utf8');
      await pool.query(sql);
      console.log(`${file} ejecutado con exito.`);
    }
    
    console.log('¡Base de datos inicializada correctamente!');
  } catch (error) {
    console.error('Error inicializando la base de datos:', error);
  } finally {
    process.exit();
  }
}

initDB();
