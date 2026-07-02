// 1 - src/server.ts
// objetivo: validar conexão com o banco de dados e liga o servidor HTTP

import app from './app.js'
import { config } from './config/index.js'
import { checkDatabaseConnection } from './db/pg.js'

async function start() {
    try {
        await checkDatabaseConnection()

        app.listen(config.port, () => {
            console.log(`Example app listening on port ${config.port}`)
        })
    } catch (error) {
        console.error('Failed to start server', error)
        process.exit(1)
    }
}

start()