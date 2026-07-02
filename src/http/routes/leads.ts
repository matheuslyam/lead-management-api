import { Router } from "express"
import { query } from "../../db/pg.js"

const leadsRouter = Router()

// --------------------------------  POST /leads --------------------------------  

leadsRouter.post('/', async (req, res) => {

    const { name, email } = req.body

    if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        name.trim() === '' ||
        email.trim() === ''
    ) {
        return res.status(400).json({ error: 'name and email are required' })
    }
    const result = await query(
        'INSERT INTO leads (name, email) VALUES ($1, $2) RETURNING id, name, email, status, created_at, updated_at',
        [name.trim(), email.trim()]
    )
    return res.status(201).json(result.rows[0])
})

// --------------------------------  GET /leads --------------------------------  

// leadsRouter.get('/list', async (req, res) => {
// 
    // const 
// })


leadsRouter.get('/:id', async (req, res) => {
    
    const { id } = req.params

    if (!id) {
        return res.status(400).json({ error: 'id is required' })
    }
    const result = await query(
        'SELECT id, name, email, status, created_at, updated_at FROM leads WHERE id = $1',
        [id]
    )
    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Lead not found' })
    }
    return res.status(200).json(result.rows[0])
})

// --------------------------------  PATCH /leads/:id/status --------------------------------  

const allowedStatuses = ['new', 'contacted', 'qualified', 'lost']
leadsRouter.patch('/:id/status', async (req, res) => {

    const { id } = req.params
    const { status } = req.body


    if (!id) {
        return res.status(400).json({ error: 'id is required' })
    }

    if (typeof status !== 'string' || !allowedStatuses.includes(status)) {
        return res.status(400).json({ error: 'invalid status value' })
    }
    const result = await query(
        'UPDATE leads SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name, email, status, created_at, updated_at',
        [status, id]
    )
    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Lead not found' })
    }
    return res.status(200).json(result.rows[0])
})

export default leadsRouter