// 4 - src/db/pg.ts
// objetivo: importar e extrair o Pool do pg / criar o pool usando config.databaseUrl / declarar funções checkDatabaseConnection, query e exportá-las

import { config } from '../config/index.js'
import pg from 'pg'

const { Pool } = pg
const pool = new Pool({ connectionString: config.databaseUrl })

export async function checkDatabaseConnection() {
    await pool.query('SELECT 1')
    console.log('Database connection established')
}

export const query = async (text: string, params?: unknown[]) => {
    const start = Date.now()
    const res = await pool.query(text, params)
    const duration = Date.now() - start

    if (process.env.NODE_ENV !== 'test') {
    console.log('Query executada:', { text, duration, rows: res.rowCount })
    }
    return res
}

export async function closeDatabaseConnection() {
    await pool.end()
}