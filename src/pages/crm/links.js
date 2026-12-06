// Cross-section links used by CRM, Calendar, KB, the portal admin and Incidents. Lookups read the live
// stores (contacts, inbox threads, requests), so records created in this session are found too.
import { THREADS } from '../inbox/data'
import { saved } from '../inbox/threadStore'
import { getRequests } from '../tickets/store'
import { findContact, getContacts, contactHref as storeContactHref, dealHref as storeDealHref } from '../../data/crm'

const norm = (s) => (s || '').trim().toLowerCase()
const threads = () => saved.threads ?? THREADS

export const contactByName = (name) => getContacts().find((c) => norm(c.name) === norm(name))
/** Opens the record for a contact id, name or email; otherwise the contact list searched for the text. */
export const contactHref = (nameOrId) => storeContactHref(findContact(nameOrId)?.id ?? nameOrId)

// Inbox thread for a person (by email first, then by name). The inbox view is picked so the
// thread is actually listed there: product view while open, otherwise Snoozed / Resolved.
export const threadFor = ({ email, name }) => {
  const all = threads()
  return all.find((t) => email && norm(t.contact?.email) === norm(email)) || all.find((t) => name && norm(t.name) === norm(name))
}
export const threadHref = (t) => {
  if (!t) return '/inbox/mine'
  const view = t.status === 'resolved' ? 'resolved' : t.status === 'snoozed' ? 'snoozed' : t.product
  return `/inbox/${view}?thread=${t.id}`
}
/** Are there inbox conversations that answer this campaign? */
export const campaignHasReplies = (id) => threads().some((t) => t.campaign === id)

export const requestsFor = ({ email, name }) =>
  getRequests().filter((r) => (email && norm(r.contact?.email) === norm(email)) || (name && norm(r.contact?.name) === norm(name)))
export const requestHref = (id) => `/tickets/all-open?request=${String(id).replace('#', '')}`

export const recordingHref = (id) => `/calendar/recordings?id=${id}`
export const dealHref = storeDealHref
