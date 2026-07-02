// 3 - src/config/index.ts
// objetivo: lê configuração. nesse caso, configuramos config para buscar port, com fallback para 3000 e databaseUrl, sem fallback. depois exportamos. 

import dotenv from 'dotenv'

dotenv.config({
    path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env'
})

if (!process.env.DATABASE_URL) {
    throw new Error('Falta configurar variáveis de ambiente essenciais no arquivo .env!')
}

export const config = {
    port: Number(process.env.PORT || 3000),
    databaseUrl: process.env.DATABASE_URL
}