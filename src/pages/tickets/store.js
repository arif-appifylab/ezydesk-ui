// The one request list. A shared store (src/data/shared.js), so the desk (Requests, inbox, CRM) and the client
// portal, which is a separate document (portal.html), see the same requests: a request created, answered or
// resolved in one shows in the other. Requests hold plain data only (they are posted between tabs).
// What happens to a request in the session is kept on it as `log` (see threadFor in ./data.js).
import { sharedStore, useStore } from '../../data/shared'
import { REQUESTS } from './data'

export const requestsStore = sharedStore('requests', REQUESTS)

export const getRequests = () => requestsStore.get()
export const useRequests = () => useStore(requestsStore)[0]
export const findRequest = (id) => getRequests().find((r) => String(r.id) === String(id).replace('#', ''))
export const nextRequestId = () => Math.max(...getRequests().map((r) => r.id)) + 1

export const setRequests = (fn) => requestsStore.set(fn)

export const patchRequest = (id, patch) => setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))

/** Add a request at the top of the list and return it. */
export function addRequest(fields) {
  const r = {
    id: nextRequestId(), priority: 'Normal', status: 'Open', assignee: 'Rafi Hasan', category: 'General', tags: [],
    sla: { label: '4h', kind: 'First reply' }, created: 'Just now', updated: 'Just now', source: 'Manual', ...fields,
  }
  setRequests((rs) => [r, ...rs])
  return r
}

/** Append entries to a request's conversation (reply, note, event) and optionally change fields in the same step. */
export function logRequest(id, entries, patch = {}) {
  const list = (Array.isArray(entries) ? entries : [entries]).filter(Boolean).map((e) => ({ at: 'Just now', ...e }))
  setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch, updated: 'Just now', log: [...(r.log ?? []), ...list] } : r)))
}
