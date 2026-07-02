import request from 'supertest'
import app from '../src/app.js'
import { query, closeDatabaseConnection } from '../src/db/pg.js'

beforeEach(async () => {
    await query('TRUNCATE TABLE leads')
})

afterAll(async () => {
    await closeDatabaseConnection()
})

describe('leads routes', () => {
    it('creates a lead', async () => {
        const response = await request(app)
        .post('/leads')
        .send({
            name: 'Lyam',
            email: 'lyam@example.com'
        })

        expect(response.status).toBe(201)
        expect(response.body).toMatchObject({
            name: 'Lyam',
            email: 'lyam@example.com',
            status: 'new'
        })
        expect(response.body.id).toBeDefined()
    })

    it('rejects invalid lead payload', async () => {
        const response = await request(app)
        .post('/leads')
        .send({
            name: '',
            email: 'lyam@example.com'
        })

        expect(response.status).toBe(400)
        expect(response.body).toEqual({
            error: 'name and email are required'
        })
    })

    it ('rejects duplicated email', async () => {
        await request(app)
        .post('/leads')
        .send({
            name: 'Lyam',
            email: 'lyam@example.com'
        })

        const response = await request(app)
        .post('/leads')
        .send({
            name: 'Other',
            email: 'lyam@example.com'
        })

        expect(response.status).toBe(409)
        expect(response.body).toEqual({
            error: 'email already exists'
        })
    })

    it('returns 404 when lead does not exist', async () => {
        const response = await request(app)
        .get('/leads/00000000-0000-0000-0000-000000000000')

        expect(response.status).toBe(404)
        expect(response.body).toEqual({
            error: 'Lead not found'
        })
    })

    it('returns 400 when id is malformed', async () => {
        const response = await request(app)
        .get('/leads/not-a-valid-uuid')

        expect(response.status).toBe(400)
        expect(response.body).toEqual({
            error: 'invalid id'
        })
    })

    it('updates lead status', async () => {
        const createResponse = await request(app)
        .post('/leads')
        .send({
            name: 'Lyam',
            email: 'lyam@example.com'
        })

        const response = await request(app)
        .patch(`/leads/${createResponse.body.id}/status`)
        .send({
            status: 'qualified'
        })

        expect (response.status).toBe(200)
        expect(response.body).toMatchObject({
            id: createResponse.body.id,
            status: 'qualified'
        })
    })
})