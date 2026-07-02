// 2 - src/app.ts
// objetivo: apenas montar a aplicação HTTP

import express from 'express'
import leadsRouter from './http/routes/leads.js'
import { errorHandlerMiddleware } from './http/middlewares/error-handler.js'

const app = express()

app.use(express.json()) // registra um middleware que lê o body JSON da request (req.body)

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        database: 'ok'
    })
})

app.use('/leads', leadsRouter)

app.use(errorHandlerMiddleware)

export default app