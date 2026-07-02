import type { Request, Response, NextFunction } from 'express'

export function getPostgresErrorCode(error: unknown): string | undefined {

    if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') {
        return error.code
    }
    return undefined
}

export function errorHandlerMiddleware(error: unknown, _req: Request, res: Response, next: NextFunction) {

    if (res.headersSent) {
        return next(error)
    }

    const postgresErrorCode = getPostgresErrorCode(error)
    if (postgresErrorCode === '23505') {
        return res.status(409).json({ error: 'email already exists' })
    }

    if (postgresErrorCode === '22P02') {
        return res.status(400).json({ error: 'invalid id' })
    }

    console.error(error)

    return res.status(500).json({ error: 'Internal Server Error' })
}