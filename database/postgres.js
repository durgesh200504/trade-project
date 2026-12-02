const { Pool } = require('pg')

if (!process.env.PGPASSWORD) {
  throw new Error('PGPASSWORD must be set before starting the backend')
}

const pool = new Pool({
  user: process.env.PGUSER || 'postgres',
  host: process.env.PGHOST || 'localhost',
  database: process.env.PGDATABASE || 'postgres',
  password: process.env.PGPASSWORD,
  port: Number(process.env.PGPORT) || 5432,
})

module.exports = pool
