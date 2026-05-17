import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getEvents } from '../api/events'
import { getRegistrations } from '../api/registrations'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { isAdmin } = useAuth()
  const [events, setEvents] = useState([])
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getEvents(), getRegistrations()])
      .then(([eventsRes, regs]) => {
        setEvents(eventsRes.events || eventsRes || [])
        setRegistrations(Array.isArray(regs) ? regs : (regs.registrations || []))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const recentRegs = [...registrations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
  const recentEvents = [...events].slice(0, 5)

  if (loading) {
    return (
      <main className="min-h-[60vh]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-6">
            <div className="h-10 w-48 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="grid gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-gray-200 dark:bg-gray-700" />
              ))}
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-[60vh]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
          Dashboard
        </h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Overview of events and registrations.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="card p-6">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Events</p>
            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{events.length}</p>
            <Link to="/events" className="mt-3 inline-block text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400">
              View all →
            </Link>
          </div>
          <div className="card p-6">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Registrations</p>
            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{registrations.length}</p>
          </div>
          {isAdmin && (
            <div className="card p-6 flex flex-col justify-center">
              <Link to="/events/new" className="btn-primary inline-flex items-center gap-2">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create Event
              </Link>
            </div>
          )}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <div className="card overflow-hidden">
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-700 dark:bg-gray-800/50">
              <h2 className="font-semibold text-gray-900 dark:text-white">Recent Events</h2>
            </div>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {recentEvents.length === 0 ? (
                <li className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">No events yet.</li>
              ) : (
                recentEvents.map((ev) => (
                  <li key={ev.id}>
                    <Link
                      to={`/events/${ev.id}`}
                      className="flex items-center justify-between px-6 py-4 text-sm hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    >
                      <span className="font-medium text-gray-900 dark:text-white truncate pr-2">{ev.title}</span>
                      <span className="shrink-0 text-gray-500 dark:text-gray-400">{ev.date}</span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>
          <div className="card overflow-hidden">
            <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-700 dark:bg-gray-800/50">
              <h2 className="font-semibold text-gray-900 dark:text-white">Recent Registrations</h2>
            </div>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {recentRegs.length === 0 ? (
                <li className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">No registrations yet.</li>
              ) : (
                recentRegs.map((r) => (
                  <li key={r.id} className="flex items-center justify-between px-6 py-4 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 dark:text-white truncate">{r.name}</p>
                      <p className="text-gray-500 dark:text-gray-400 truncate">{r.eventTitle}</p>
                    </div>
                    <span className="shrink-0 text-xs text-gray-400 dark:text-gray-500">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </div>
    </main>
  )
}
