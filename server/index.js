/**
 * SE Event Management backend.
 * File-based storage: events.json, registrations.json, users.json.
 */

import express from 'express'
import cors from 'cors'
import crypto from 'crypto'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataDir = join(__dirname, 'data')
const eventsPath = join(dataDir, 'events.json')
const registrationsPath = join(dataDir, 'registrations.json')
const usersPath = join(dataDir, 'users.json')

function hashPassword(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex')
}

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
// Allow larger JSON payloads (e.g. base64 banner images)
app.use(express.json({ limit: '10mb' }))

function ensureDataDir() {
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true })
}

function loadEvents() {
  ensureDataDir()
  try {
    if (!existsSync(eventsPath)) return []
    const raw = readFileSync(eventsPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveEvents(events) {
  ensureDataDir()
  writeFileSync(eventsPath, JSON.stringify(events, null, 2), 'utf-8')
}

function loadRegistrations() {
  ensureDataDir()
  try {
    if (!existsSync(registrationsPath)) return []
    const raw = readFileSync(registrationsPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveRegistrations(registrations) {
  ensureDataDir()
  writeFileSync(registrationsPath, JSON.stringify(registrations, null, 2), 'utf-8')
}

function loadUsers() {
  ensureDataDir()
  try {
    if (!existsSync(usersPath)) return []
    const raw = readFileSync(usersPath, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveUsers(users) {
  ensureDataDir()
  writeFileSync(usersPath, JSON.stringify(users, null, 2), 'utf-8')
}

function ensureAdminExists() {
  const users = loadUsers()
  if (users.length === 0) {
    const admin = {
      id: '1',
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: hashPassword('admin123'),
      role: 'admin',
      createdAt: new Date().toISOString(),
    }
    saveUsers([admin])
    console.log('Created default admin: admin@example.com / admin123')
  }
}
ensureAdminExists()

// Require admin role for write operations (client sends X-User-Role when logged in)
function requireAdmin(req, res, next) {
  const role = req.get('X-User-Role') || ''
  if (role !== 'admin') return res.status(403).json({ error: 'Admin access required' })
  next()
}

// ——— Health ———
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'SE Event Management API' })
})

// ——— Auth (members database) ———
app.post('/api/auth/signup', (req, res) => {
  const body = req.body || {}
  const name = (body.name || '').trim()
  const email = (body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' })
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
  const users = loadUsers()
  if (users.some((u) => u.email.toLowerCase() === email)) return res.status(400).json({ error: 'Email already registered' })
  const maxId = users.reduce((acc, u) => Math.max(acc, Number(u.id) || 0), 0)
  const newUser = {
    id: String(maxId + 1),
    name,
    email,
    passwordHash: hashPassword(password),
    role: 'member',
    createdAt: new Date().toISOString(),
  }
  users.push(newUser)
  saveUsers(users)
  const { passwordHash, ...user } = newUser
  res.status(201).json({ user: { ...user, passwordHash: undefined } })
})

app.post('/api/auth/login', (req, res) => {
  const body = req.body || {}
  const email = (body.email || '').trim().toLowerCase()
  const password = String(body.password || '')
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })
  const users = loadUsers()
  const found = users.find((u) => u.email.toLowerCase() === email)
  if (!found || found.passwordHash !== hashPassword(password)) return res.status(401).json({ error: 'Invalid email or password' })
  const { passwordHash, ...user } = found
  res.json({ user: { ...user, passwordHash: undefined } })
})

// ——— Events CRUD ———
app.get('/api/events', (req, res) => {
  const events = loadEvents()
  res.json({ events })
})

app.get('/api/events/:id', (req, res) => {
  const events = loadEvents()
  const event = events.find((e) => String(e.id) === String(req.params.id))
  if (!event) return res.status(404).json({ error: 'Event not found' })
  res.json(event)
})

app.post('/api/events', requireAdmin, (req, res) => {
  const events = loadEvents()
  const body = req.body || {}
  const maxId = events.reduce((acc, e) => Math.max(acc, Number(e.id) || 0), 0)
  const newEvent = {
    id: String(maxId + 1),
    title: body.title || 'Untitled Event',
    type: body.type || 'Tech Talk',
    description: body.description || '',
    date: body.date || '',
    time: body.time || '',
    venue: body.venue || '',
    mode: body.mode || 'In-person',
    banner: body.banner || '',
  }
  events.push(newEvent)
  saveEvents(events)
  res.status(201).json(newEvent)
})

app.put('/api/events/:id', requireAdmin, (req, res) => {
  const events = loadEvents()
  const idx = events.findIndex((e) => String(e.id) === String(req.params.id))
  if (idx === -1) return res.status(404).json({ error: 'Event not found' })
  const body = req.body || {}
  const updated = {
    ...events[idx],
    title: body.title ?? events[idx].title,
    type: body.type ?? events[idx].type,
    description: body.description ?? events[idx].description,
    date: body.date ?? events[idx].date,
    time: body.time ?? events[idx].time,
    venue: body.venue ?? events[idx].venue,
    mode: body.mode ?? events[idx].mode,
    banner: body.banner ?? events[idx].banner,
  }
  events[idx] = updated
  saveEvents(events)
  res.json(updated)
})

app.delete('/api/events/:id', requireAdmin, (req, res) => {
  const events = loadEvents()
  const filtered = events.filter((e) => String(e.id) !== String(req.params.id))
  if (filtered.length === events.length) return res.status(404).json({ error: 'Event not found' })
  saveEvents(filtered)
  const regs = loadRegistrations().filter((r) => String(r.eventId) !== String(req.params.id))
  saveRegistrations(regs)
  res.status(204).send()
})

// ——— Registrations ———
app.get('/api/registrations', (req, res) => {
  const eventId = req.query.eventId
  let list = loadRegistrations()
  if (eventId) list = list.filter((r) => String(r.eventId) === String(eventId))
  res.json({ registrations: list })
})

app.post('/api/events/:id/registrations', (req, res) => {
  const events = loadEvents()
  const event = events.find((e) => String(e.id) === String(req.params.id))
  if (!event) return res.status(404).json({ error: 'Event not found' })
  const body = req.body || {}
  const name = (body.name || '').trim()
  const email = (body.email || '').trim()
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' })
  const regs = loadRegistrations()
  const maxId = regs.reduce((acc, r) => Math.max(acc, Number(r.id) || 0), 0)
  const newReg = {
    id: String(maxId + 1),
    eventId: String(req.params.id),
    eventTitle: event.title,
    name,
    email,
    phone: (body.phone || '').trim() || undefined,
    createdAt: new Date().toISOString(),
  }
  regs.push(newReg)
  saveRegistrations(regs)
  res.status(201).json(newReg)
})

app.delete('/api/registrations/:id', (req, res) => {
  const regs = loadRegistrations()
  const filtered = regs.filter((r) => String(r.id) !== String(req.params.id))
  if (filtered.length === regs.length) return res.status(404).json({ error: 'Registration not found' })
  saveRegistrations(filtered)
  res.status(204).send()
})

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
  console.log('API: events CRUD, /api/events/:id/registrations, /api/registrations')
})
