// Cross-section links used by CRM, Calendar, KB and Incidents. Read-only lookups into the
// inbox and requests mock data so every link points at a record that exists.
import { THREADS } from '../inbox/data'
import { REQUESTS } from '../tickets/data'
import { CONTACTS } from './data'

const norm = (s) => (s || '').toLowerCase()

export const contactByName = (name) => CONTACTS.find((c) => norm(c.name) === norm(name))
export const contactHref = (nameOrId) => {
  const c = CONTACTS.find((x) => x.id === nameOrId) || contactByName(nameOrId)
  return c ? `/crm/contacts?id=${c.id}` : `/crm/contacts?q=${encodeURIComponent(nameOrId || '')}`
}

// Inbox thread for a person (by email first, then by name). The inbox view is picked so the
// thread is actually listed there: product view while open, otherwise Snoozed / Resolved.
export const threadFor = ({ email, name }) =>
  THREADS.find((t) => email && norm(t.contact?.email) === norm(email)) || THREADS.find((t) => name && norm(t.name) === norm(name))
export const threadHref = (t) => {
  if (!t) return '/inbox/mine'
  const view = t.status === 'resolved' ? 'resolved' : t.status === 'snoozed' ? 'snoozed' : t.product
  return `/inbox/${view}?thread=${t.id}`
}

export const requestsFor = ({ email, name }) =>
  REQUESTS.filter((r) => (email && norm(r.contact?.email) === norm(email)) || (name && norm(r.contact?.name) === norm(name)))
export const requestHref = (id) => `/tickets/all-open?request=${String(id).replace('#', '')}`

export const recordingHref = (id) => `/calendar/recordings?id=${id}`
export const dealHref = (id) => `/crm/deals?id=${id}`
