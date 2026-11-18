// Shared, in-memory request store. Lives for the whole session (no reload), so a request
// created from a chat thread shows up in Requests, and changes made in one view show in the others.
import { useSyncExternalStore } from 'react'
import { REQUESTS } from './data'

let rows = REQUESTS
const listeners = new Set()

export const getRequests = () => rows
export const findRequest = (id) => rows.find((r) => String(r.id) === String(id).replace('#', ''))
export const nextRequestId = () => Math.max(...rows.map((r) => r.id)) + 1

export function setRequests(fn) {
  rows = typeof fn === 'function' ? fn(rows) : fn
  listeners.forEach((l) => l())
}

export const patchRequest = (id, patch) => setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))

/** Add a request at the top of the list and return it. */
export function addRequest(fields) {
  const r = {
    id: nextRequestId(), priority: 'Normal', status: 'Open', assignee: 'Rafi Hasan', category: 'General', tags: [],
    sla: { label: '4h', kind: 'First reply' }, created: 'Just now', updated: 'Just now', ...fields,
  }
  setRequests((rs) => [r, ...rs])
  return r
}

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useRequests = () => useSyncExternalStore(subscribe, getRequests)
