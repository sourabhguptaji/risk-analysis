const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  user: 'postgres',
  password: 'postgres',
  database: 'risk',
});

// async function test() {
//   try {
//     const res = await pool.query('SELECT NOW()');
//     console.log('✅ DB Connected:', res.rows[0]);
//   } catch (err) {
//     console.error('❌ DB FAILED:', err.message);
//   }
// }

// test();

module.exports = pool;
