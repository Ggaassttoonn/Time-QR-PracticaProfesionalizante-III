// =============================================================================
// ARCHIVO: backend/scripts/migrate.mjs
// FUNCION: Ejecuta manualmente todas las migraciones y seeds SQL en PostgreSQL.
// USO: Se corre con "npm run db:migrate -w backend" o "npm run db:seed -w backend".
// Lee los archivos .sql de backend/db/migrations/ en orden alfabetico.
// =============================================================================
// Script para ejecutar migraciones SQL manualmente (sin depender de docker-entrypoint-initdb.d)
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { Pool } from 'pg'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('DATABASE_URL no esta definida')
  process.exit(1)
}

const pool = new Pool({ connectionString })

async function run() {
  const migrationsDir = path.join(__dirname, '..', 'db', 'migrations')
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
    console.log(`Ejecutando ${file}...`)
    await pool.query(sql)
  }

  console.log('Migraciones completadas.')
  await pool.end()
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
