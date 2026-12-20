const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = require('./app');
const { pool } = require('./config/db');

const PORT = Number(process.env.PORT || 3000);

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL connection verified.');
  } catch (err) {
    console.warn('Warning: PostgreSQL is not reachable yet:', err.message);
    console.warn('Server will start; configure .env and start PostgreSQL to enable DB features.');
  }

  app.listen(PORT, () => {
    console.log(`My College API running on http://localhost:${PORT}`);
  });
}

start();
