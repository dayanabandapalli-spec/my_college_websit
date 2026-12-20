const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function initDatabase() {
  const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  console.log('Initializing My College PostgreSQL schema...');
  await pool.query(sql);
  console.log('Schema initialized successfully.');
}

initDatabase()
  .catch((err) => {
    console.error('Failed to initialize database:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
