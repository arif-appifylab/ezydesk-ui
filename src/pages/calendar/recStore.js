// Recordings and notes, shared by Calendar › Recordings, the meeting room (which adds one when a recorded
// meeting ends) and every open tab. Plain data only.
// Recording: see RECORDINGS in ./data.js, plus { event (calendar event id), portal, followUp, done: { [actionId]: true } }.
// Action item: { id, text, owner, due, task (a task exists in My work), taskId (when it is a task that was already there) }.
import { sharedStore, useStore } from '../../data/shared'
import { addTask, getTasks, removeTask } from '../../data/tasks'
import { findContact, getDeals } from '../../data/crm'
import { RECORDINGS } from './data'

export const recordingsStore = sharedStore('calendar-recordings', RECORDINGS.map((r) => ({ portal: r.id === 'm1', followUp: true, done: {}, ...r })))
export const useRecordings = () => useStore(recordingsStore)[0]
export const getRecordings = () => recordingsStore.get()
export const findRecording = (id) => getRecordings().find((r) => r.id === id)
export const recordingHref = (id, tab, at) => `/calendar/recordings?id=${id}${tab ? `&tab=${tab}` : ''}${at ? `&t=${at}` : ''}`
export const patchRecording = (id, patch) => recordingsStore.set((list) => list.map((r) => (r.id === id ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r)))
export const patchAction = (id, actionId, patch) => patchRecording(id, (r) => ({ actions: r.actions.map((a) => (a.id === actionId ? { ...a, ...patch } : a)) }))

/** Suggested CRM updates for a recording's deal: { id, field: 'stage' | 'close' | 'next', to, status?: 'applied' | 'rejected' }. */
export const suggestionsOf = (r) => r.suggest ?? (r.suggestStage ? [{ id: 's1', field: 'stage', to: r.suggestStage }] : [])

/** The id of the My work task behind an action item. */
export const taskIdOf = (rec, a) => a.taskId ?? `rec-${rec.id}-${a.id}`

/** Add a recording (newest first) and return it. Action items with task: true become My work tasks. */
export function addRecording(fields) {
  const rec = { id: `m${Date.now()}`, title: 'Meeting', date: 'Today · 10:40', dur: '1 min', where: 'native', host: 'Rafi Hasan', people: ['Rafi Hasan'], contact: null, deal: null,
    summary: '', decisions: [], actions: [], transcript: [], portal: false, followUp: false, done: {}, ...fields }
  recordingsStore.set((list) => [rec, ...list.filter((r) => r.id !== rec.id)])
  return rec
}

// Every tab keeps its own My work list, so each tab turns "task: true" action items into tasks here.
// (The meeting room runs in its own tab: its tasks reach the dashboard through this store.)
function syncTasks() {
  const have = new Set(getTasks().map((t) => t.id))
  getRecordings().forEach((rec) => rec.actions.forEach((a) => {
    const id = taskIdOf(rec, a)
    if (a.task && !have.has(id)) {
      // The task also sits on the contact (and deal) the meeting was with, so it shows on their CRM record.
      const contact = rec.contact && findContact(rec.contact), deal = rec.deal && getDeals().find((d) => d.name === rec.deal)
      addTask({ id, title: a.text, type: 'meeting', bucket: a.due === 'Today' ? 'today' : 'upcoming', due: a.due || 'Today', est: 15,
        source: `Action item · ${rec.title}`, href: recordingHref(rec.id, 'actions'), assignee: a.owner, linkLabel: 'Open recording',
        ...(contact ? { contactId: contact.id } : {}), ...(deal ? { dealId: deal.id } : {}) })
    } else if (!a.task && !a.taskId && have.has(id)) removeTask(id)
  }))
}
recordingsStore.sub(syncTasks)
syncTasks()
