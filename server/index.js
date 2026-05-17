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

function countRegsForEvent(regs, eventId) {
  return regs.filter((r) => String(r.eventId) === String(eventId)).length
}

function enrichEvent(event, regs) {
  const filled = countRegsForEvent(regs, event.id)
  const maxSlots = Number(event.maxSlots) || 0
  const slotsFull = maxSlots > 0 && filled >= maxSlots
  return {
    ...event,
    slotsFilled: filled,
    slotsTotal: maxSlots,
    slotsFull,
    registrationCount: filled,
  }
}

function checkVenueClash(events, venue, startAt, endAt, excludeId = null) {
  const v = (venue || '').trim().toLowerCase()
  if (!v || !startAt || !endAt) return null
  const start = new Date(startAt).getTime()
  const end = new Date(endAt).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return { error: 'End time must be after start time' }
  }
  for (const e of events) {
    if (excludeId && String(e.id) === String(excludeId)) continue
    if ((e.venue || '').trim().toLowerCase() !== v) continue
    if (!e.startAt || !e.endAt) continue
    const es = new Date(e.startAt).getTime()
    const ee = new Date(e.endAt).getTime()
    if (start < ee && end > es) {
      return {
        error: `This venue is already booked at that time for "${e.title}" (${e.date || ''} ${e.time || ''}).`,
        conflictingEvent: { id: e.id, title: e.title },
      }
    }
  }
  return null
}

function eventFieldsFromBody(body, existing = {}) {
  return {
    title: body.title ?? existing.title ?? 'Untitled Event',
    type: body.type ?? existing.type ?? 'Tech Talk',
    description: body.description ?? existing.description ?? '',
    date: body.date ?? existing.date ?? '',
    time: body.time ?? existing.time ?? '',
    venue: body.venue ?? existing.venue ?? '',
    mode: body.mode ?? existing.mode ?? 'In-person',
    banner: body.banner ?? existing.banner ?? '',
    requirements: body.requirements ?? existing.requirements ?? '',
    maxSlots: Math.max(0, Number(body.maxSlots ?? existing.maxSlots ?? 0) || 0),
    startAt: body.startAt ?? existing.startAt ?? '',
    endAt: body.endAt ?? existing.endAt ?? '',
    spocName: body.spocName ?? existing.spocName ?? '',
    spocContact: body.spocContact ?? existing.spocContact ?? '',
  }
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
  const regs = loadRegistrations()
  res.json({ events: events.map((e) => enrichEvent(e, regs)) })
})

app.get('/api/events/:id', (req, res) => {
  const events = loadEvents()
  const event = events.find((e) => String(e.id) === String(req.params.id))
  if (!event) return res.status(404).json({ error: 'Event not found' })
  const regs = loadRegistrations()
  res.json(enrichEvent(event, regs))
})

app.post('/api/events', requireAdmin, (req, res) => {
  const events = loadEvents()
  const body = req.body || {}
  const fields = eventFieldsFromBody(body)
  const clash = checkVenueClash(events, fields.venue, fields.startAt, fields.endAt)
  if (clash) return res.status(409).json(clash)
  const maxId = events.reduce((acc, e) => Math.max(acc, Number(e.id) || 0), 0)
  const newEvent = { id: String(maxId + 1), ...fields }
  events.push(newEvent)
  saveEvents(events)
  res.status(201).json(enrichEvent(newEvent, loadRegistrations()))
})

app.put('/api/events/:id', requireAdmin, (req, res) => {
  const events = loadEvents()
  const idx = events.findIndex((e) => String(e.id) === String(req.params.id))
  if (idx === -1) return res.status(404).json({ error: 'Event not found' })
  const body = req.body || {}
  const fields = eventFieldsFromBody(body, events[idx])
  const clash = checkVenueClash(events, fields.venue, fields.startAt, fields.endAt, req.params.id)
  if (clash) return res.status(409).json(clash)
  const updated = { ...events[idx], ...fields }
  events[idx] = updated
  saveEvents(events)
  res.json(enrichEvent(updated, loadRegistrations()))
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
  const email = (body.email || '').trim().toLowerCase()
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' })
  const regs = loadRegistrations()
  const filled = countRegsForEvent(regs, req.params.id)
  const maxSlots = Number(event.maxSlots) || 0
  if (maxSlots > 0 && filled >= maxSlots) {
    return res.status(400).json({ error: 'All slots are filled. Registration is closed for this event.' })
  }
  if (regs.some((r) => String(r.eventId) === String(req.params.id) && r.email.toLowerCase() === email)) {
    return res.status(400).json({ error: 'You are already registered for this event with this email.' })
  }
  const maxId = regs.reduce((acc, r) => Math.max(acc, Number(r.id) || 0), 0)
  const newReg = {
    id: String(maxId + 1),
    eventId: String(req.params.id),
    eventTitle: event.title,
    name,
    email,
    phone: (body.phone || '').trim() || undefined,
    attended: false,
    attendanceApproved: false,
    createdAt: new Date().toISOString(),
  }
  regs.push(newReg)
  saveRegistrations(regs)
  res.status(201).json(newReg)
})

app.get('/api/registrations/:id', (req, res) => {
  const regs = loadRegistrations()
  const reg = regs.find((r) => String(r.id) === String(req.params.id))
  if (!reg) return res.status(404).json({ error: 'Registration not found' })
  res.json(reg)
})

app.patch('/api/registrations/:id', requireAdmin, (req, res) => {
  const regs = loadRegistrations()
  const idx = regs.findIndex((r) => String(r.id) === String(req.params.id))
  if (idx === -1) return res.status(404).json({ error: 'Registration not found' })
  const body = req.body || {}
  if (body.attended !== undefined) regs[idx].attended = Boolean(body.attended)
  if (body.attendanceApproved !== undefined) {
    regs[idx].attendanceApproved = Boolean(body.attendanceApproved)
    if (regs[idx].attendanceApproved && !regs[idx].attended) regs[idx].attended = true
  }
  saveRegistrations(regs)
  res.json(regs[idx])
})

app.delete('/api/registrations/:id', (req, res) => {
  const regs = loadRegistrations()
  const filtered = regs.filter((r) => String(r.id) !== String(req.params.id))
  if (filtered.length === regs.length) return res.status(404).json({ error: 'Registration not found' })
  saveRegistrations(filtered)
  res.status(204).send()
})

// ——— Admin analytics & dashboard data ———
app.get('/api/admin/analytics', requireAdmin, (req, res) => {
  const events = loadEvents()
  const regs = loadRegistrations()
  const eventStats = events.map((e) => {
    const enriched = enrichEvent(e, regs)
    return {
      id: e.id,
      title: e.title,
      date: e.date,
      venue: e.venue,
      registrationCount: enriched.registrationCount,
      slotsFilled: enriched.slotsFilled,
      slotsTotal: enriched.slotsTotal,
      slotsFull: enriched.slotsFull,
      spocName: e.spocName || '',
      spocContact: e.spocContact || '',
    }
  })
  const fullSlotEvents = eventStats.filter((e) => e.slotsFull)
  res.json({
    totalEvents: events.length,
    totalRegistrations: regs.length,
    eventStats,
    fullSlotEvents,
    spocContacts: events
      .filter((e) => e.spocName || e.spocContact)
      .map((e) => ({
        eventId: e.id,
        eventTitle: e.title,
        spocName: e.spocName || '—',
        spocContact: e.spocContact || '—',
      })),
  })
})

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})
