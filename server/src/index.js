import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { PrismaClient } from '@prisma/client'

const { JWT_SECRET, CLIENT_URL, PORT = 4000 } = process.env
if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters')
if (!CLIENT_URL) throw new Error('CLIENT_URL is required')
const db = new PrismaClient()
const app = express()
app.set('trust proxy', 1)
app.use(cors({ origin: CLIENT_URL.replace(/\/$/, '') }), express.json({ limit: '50kb' }))
app.get('/health', (req, res) => res.json({ ok: true }))

const text = (max) => z.string().max(max).default('')
const account = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(8).max(72), name: z.string().trim().max(60).optional() })
const schemas = {
  projects: z.object({ name: text(200), description: text(2000), deadline: text(10) }),
  tasks: z.object({
    title: z.string().trim().min(1).max(200), description: text(5000),
    status: z.enum(['To Do', 'In Progress', 'In Review', 'Completed']),
    priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
    due: text(10), assignee: text(60), projectId: text(40),
  }),
}
const models = { projects: db.project, tasks: db.task }
const session = (u) => ({ name: u.name, token: jwt.sign({ sub: u.id }, JWT_SECRET, { expiresIn: '7d' }) })
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 })

app.post('/api/register', limit, async (req, res) => {
  const { email, password, name } = account.parse(req.body)
  if (await db.user.findUnique({ where: { email } })) return res.status(409).json({ error: 'That email is already registered' })
  const user = await db.user.create({ data: { email, name: name || email.split('@')[0], password: await bcrypt.hash(password, 12) } })
  res.status(201).json(session(user))
})
app.post('/api/login', limit, async (req, res) => {
  const { email, password } = account.parse(req.body)
  const user = await db.user.findUnique({ where: { email } })
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: 'Wrong email or password' })
  res.json(session(user))
})

app.use('/api', (req, res, next) => {
  try {
    req.userId = jwt.verify(req.headers.authorization?.slice(7), JWT_SECRET).sub
    next()
  } catch {
    res.status(401).json({ error: 'Please log in again' })
  }
})
app.get('/api/data', async (req, res) => {
  const where = { userId: req.userId }
  const [projects, tasks] = await Promise.all([db.project.findMany({ where }), db.task.findMany({ where })])
  res.json({ projects, tasks })
})
app.put('/api/:kind/:id', async (req, res) => {
  const { kind, id } = req.params
  if (!Object.hasOwn(models, kind) || id.length > 40) return res.sendStatus(404)
  const data = schemas[kind].parse(req.body)
  const found = await models[kind].findUnique({ where: { id } })
  if (found && found.userId !== req.userId) return res.sendStatus(404)
  if (found) await models[kind].update({ where: { id }, data })
  else await models[kind].create({ data: { ...data, id, userId: req.userId } })
  res.sendStatus(204)
})
app.delete('/api/:kind/:id', async (req, res) => {
  const { kind, id } = req.params
  if (!Object.hasOwn(models, kind)) return res.sendStatus(404)
  await models[kind].deleteMany({ where: { id, userId: req.userId } })
  res.sendStatus(204)
})
app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: `Check the ${err.issues[0].path.join('.')} field` })
  console.error(err)
  res.status(err.status || 500).json({ error: 'Something went wrong' })
})
app.listen(PORT, () => console.log(`API on ${PORT}`))
