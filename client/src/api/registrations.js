/**
 * API client for event registrations.
 */

const BASE = '/api'

export async function getRegistrations(eventId = null) {
  const url = eventId ? `${BASE}/registrations?eventId=${encodeURIComponent(eventId)}` : `${BASE}/registrations`
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch registrations')
  const data = await res.json()
  return data.registrations || []
}

export async function registerForEvent(eventId, { name, email, phone }) {
  const res = await fetch(`${BASE}/events/${eventId}/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, phone: phone || '' }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to register')
  }
  return res.json()
}

export async function cancelRegistration(id) {
  const res = await fetch(`${BASE}/registrations/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to cancel registration')
}
