import { useNavigate, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { createEvent, updateEvent, getEventById } from '../api/events'
import { useNotifications } from '../context/NotificationContext'
import { useAuth } from '../context/AuthContext'

const TYPES = ['Hackathon', 'Workshop', 'Tech Talk']
const MODES = ['In-person', 'Online']

const defaultForm = {
  title: '',
  type: 'Tech Talk',
  description: '',
  date: '',
  time: '',
  venue: '',
  mode: 'In-person',
  banner: '',
}

export default function EventForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addNotification } = useNotifications()
  const { user } = useAuth()
  const isEdit = Boolean(id)
  const [form, setForm] = useState(defaultForm)
  const [loading, setLoading] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    getEventById(id)
      .then((ev) => setForm({
        title: ev.title || '',
        type: ev.type || 'Tech Talk',
        description: ev.description || '',
        date: ev.date || '',
        time: ev.time || '',
        venue: ev.venue || '',
        mode: ev.mode || 'In-person',
        banner: ev.banner || '',
      }))
      .catch(() => addNotification('Event not found', 'error'))
      .finally(() => setLoading(false))
  }, [id, isEdit, addNotification])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      addNotification('Title is required', 'error')
      return
    }
    setSubmitting(true)
    const opts = { role: user?.role }
    try {
      if (isEdit) {
        await updateEvent(id, form, opts)
        addNotification('Event updated successfully')
        navigate(`/events/${id}`)
      } else {
        const created = await createEvent(form, opts)
        addNotification('Event created successfully')
        navigate(`/events/${created.id}`)
      }
    } catch (err) {
      addNotification(err.message || 'Something went wrong', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-[60vh]">
        <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-4">
            <div className="h-10 w-32 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-12 w-full rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-12 w-full rounded bg-gray-200 dark:bg-gray-700" />
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[60vh]">
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
          {isEdit ? 'Edit Event' : 'Create Event'}
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          {isEdit ? 'Update event details below.' : 'Add a new event.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-8 card p-6 space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Title</label>
            <input
              id="title"
              name="title"
              type="text"
              required
              value={form.title}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
              <select
                id="type"
                name="type"
                value={form.type}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mode" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Mode</label>
              <select
                id="mode"
                name="mode"
                value={form.mode}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              >
                {MODES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
            <textarea
              id="description"
              name="description"
              rows={4}
              value={form.description}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 shadow-sm focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date</label>
              <input
                id="date"
                name="date"
                type="text"
                placeholder="e.g. Mar 2, 2025"
                value={form.date}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="time" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Time</label>
              <input
                id="time"
                name="time"
                type="text"
                placeholder="e.g. 2:00 PM – 6:00 PM"
                value={form.time}
                onChange={handleChange}
                className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="venue" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Venue</label>
            <input
              id="venue"
              name="venue"
              type="text"
              placeholder="e.g. Online or Building A"
              value={form.venue}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="banner" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Banner URL (optional)</label>
            <input
              id="banner"
              name="banner"
              type="url"
              placeholder="https://example.com/image.jpg"
              value={form.banner}
              onChange={handleChange}
              className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Use an image link (https://...). Avoid pasting very long base64 images.</p>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
              {submitting ? 'Saving...' : isEdit ? 'Update Event' : 'Create Event'}
            </button>
            <button
              type="button"
              onClick={() => navigate(isEdit ? `/events/${id}` : '/events')}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}
