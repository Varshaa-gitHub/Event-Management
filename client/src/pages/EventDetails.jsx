import { useParams, Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { getEventById, deleteEvent } from '../api/events'
import { registerForEvent } from '../api/registrations'
import { useNotifications } from '../context/NotificationContext'
import { useAuth } from '../context/AuthContext'

export default function EventDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addNotification } = useNotifications()
  const { isAdmin, user } = useAuth()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showRegisterForm, setShowRegisterForm] = useState(false)
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', phone: '' })
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }
    setLoading(true)
    getEventById(id)
      .then(setEvent)
      .catch(() => setEvent(null))
      .finally(() => setLoading(false))
  }, [id])

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    if (!registerForm.name.trim() || !registerForm.email.trim()) {
      addNotification('Name and email are required', 'error')
      return
    }
    setSubmitting(true)
    try {
      await registerForEvent(id, registerForm)
      addNotification('You are registered for this event!')
      setShowRegisterForm(false)
      setRegisterForm({ name: '', email: '', phone: '' })
    } catch (err) {
      addNotification(err.message || 'Registration failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this event? This cannot be undone.')) return
    setDeleting(true)
    try {
      await deleteEvent(id, { role: user?.role })
      addNotification('Event deleted')
      navigate('/events')
    } catch (err) {
      addNotification(err.message || 'Failed to delete event', 'error')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <main className="min-h-[60vh]">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-6">
            <div className="aspect-[21/9] rounded-xl bg-gray-200 dark:bg-gray-700" />
            <div className="h-8 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-4 w-full rounded bg-gray-200 dark:bg-gray-700" />
            <div className="h-4 w-4/5 rounded bg-gray-200 dark:bg-gray-700" />
          </div>
        </div>
      </main>
    )
  }

  if (!event) {
    return (
      <main className="min-h-[60vh]">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Event not found
          </h2>
          <Link to="/events" className="btn-primary mt-4 inline-block">
            Back to Events
          </Link>
        </div>
      </main>
    )
  }

  const type = (event.type || 'Tech Talk').toLowerCase()
  const typeBg =
    type === 'hackathon'
      ? 'bg-accent-violet/10 text-accent-violet dark:bg-accent-violet/20'
      : type === 'workshop'
        ? 'bg-accent-emerald/10 text-accent-emerald dark:bg-accent-emerald/20'
        : 'bg-accent-amber/10 text-accent-amber dark:bg-accent-amber/20'

  return (
    <main className="min-h-[60vh]">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/events"
          className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400"
        >
          ← Back to Events
        </Link>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
          <div className="aspect-[21/9] overflow-hidden bg-gray-100 dark:bg-gray-700">
            <img
              src={
                event.banner ||
                `https://placehold.co/1200x400/0ea5e9/fff?text=${encodeURIComponent(event.title || 'Event')}`
              }
              alt={event.title}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8">
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${typeBg}`}
            >
              {event.type || 'Tech Talk'}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              {event.title}
            </h1>
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
              <span className="flex items-center gap-1.5">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {event.date}
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {event.time || 'TBD'}
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
                {event.venue || event.mode || 'Online'}
              </span>
            </div>
            <div className="mt-6 border-t border-gray-200 pt-6 dark:border-gray-700">
              <p className="whitespace-pre-wrap text-gray-600 dark:text-gray-300">
                {event.description}
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              {!showRegisterForm ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setShowRegisterForm(true)}
                >
                  Register for this event
                </button>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="w-full max-w-md rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50 space-y-3">
                  <h3 className="font-semibold text-gray-900 dark:text-white">Registration form</h3>
                  <input
                    type="text"
                    placeholder="Full name *"
                    required
                    value={registerForm.name}
                    onChange={(e) => setRegisterForm((f) => ({ ...f, name: e.target.value }))}
                    className="block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  />
                  <input
                    type="email"
                    placeholder="Email *"
                    required
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm((f) => ({ ...f, email: e.target.value }))}
                    className="block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  />
                  <input
                    type="tel"
                    placeholder="Phone (optional)"
                    value={registerForm.phone}
                    onChange={(e) => setRegisterForm((f) => ({ ...f, phone: e.target.value }))}
                    className="block w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  />
                  <div className="flex gap-2">
                    <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
                      {submitting ? 'Submitting...' : 'Submit registration'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowRegisterForm(false); setRegisterForm({ name: '', email: '', phone: '' }); }}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              {isAdmin && (
                <>
                  <Link to={`/events/${id}/edit`} className="btn-secondary">
                    Edit event
                  </Link>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="rounded-lg border border-red-300 bg-white px-5 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50 dark:border-red-700 dark:bg-gray-800 dark:text-red-300 dark:hover:bg-red-900/20 disabled:opacity-60"
                  >
                    {deleting ? 'Deleting...' : 'Delete event'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
