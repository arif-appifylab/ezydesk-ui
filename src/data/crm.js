// Contacts and deals, shared by Customers (CRM), the inbox contact panel, the top bar Create › Contact,
// Recordings and the meeting room. Seeds live in pages/crm/data.js (CONTACTS, DEALS).
// Contact follow-up tasks are ordinary tasks in data/tasks.js with `contactId` set, so they also show in My work.
// A won deal has a real board (deal.boardId) in pages/projects/store.js.
import { createStore, useStore } from './shared'
import { CONTACTS, DEALS, TASKS } from '../pages/crm/data'
import { getTasks, setTasks, addTask } from './tasks'
import { addBoard, addCard, getBoard, patchBoard, boardHref } from '../pages/projects/store'

const norm = (s) => (s || '').trim().toLowerCase()
export const ME = 'Rafi Hasan'

export const contactsStore = createStore(CONTACTS)
export const dealsStore = createStore(DEALS)
export const getContacts = () => contactsStore.get()
export const getDeals = () => dealsStore.get()
export const useContacts = () => useStore(contactsStore)[0]
export const useDeals = () => useStore(dealsStore)[0]

/** By id, email or name. */
export const findContact = (key) => (key ? getContacts().find((c) => c.id === key || norm(c.email) === norm(key) || norm(c.name) === norm(key)) : undefined)
export const findDeal = (id) => getDeals().find((d) => d.id === id)
/** Opens the contact record when the person is in the CRM, otherwise the list filtered by the text. */
export const contactHref = (key) => { const c = findContact(key); return c ? `/crm/contacts?id=${c.id}` : `/crm/contacts?q=${encodeURIComponent(key || '')}` }
export const dealHref = (id) => `/crm/deals?id=${id}`

const nextId = (list, p) => `${p}${Math.max(0, ...list.map((x) => Number(String(x.id).slice(1)) || 0)) + 1}`

export function addContact(fields) {
  const c = {
    id: nextId(getContacts(), 'c'), name: '', email: '', company: '—', country: '—', owner: ME, score: null, products: {}, last: 'Created · just now',
    segment: [], phone: '—', role: '—', source: 'Added by hand', created: '17 Nov 2026', seats: '—', channels: [], ...fields,
  }
  contactsStore.set((list) => [c, ...list])
  return c
}
export const patchContact = (id, patch) => contactsStore.set((list) => list.map((c) => (c.id === id ? { ...c, ...(typeof patch === 'function' ? patch(c) : patch) } : c)))
export const removeContact = (id) => contactsStore.set((list) => list.filter((c) => c.id !== id))
/** Put a removed contact back where it was (Undo). */
export const restoreContact = (c, index = 0) => contactsStore.set((list) => (list.some((x) => x.id === c.id) ? list : [...list.slice(0, index), c, ...list.slice(index)]))

export function addDeal(fields) {
  const d = {
    id: nextId(getDeals(), 'd'), pipeline: 'new-business', stage: 'qualified', name: '', company: '', contact: '', product: 'Acme CRM', value: 0, owner: ME, close: '', next: '',
    activity: [['17 Nov', `Deal created by ${ME.split(' ')[0]}`]], ...fields,
  }
  dealsStore.set((list) => [...list, d])
  return d
}
export const patchDeal = (id, patch) => dealsStore.set((list) => list.map((d) => (d.id === id ? { ...d, ...(typeof patch === 'function' ? patch(d) : patch) } : d)))
export const removeDeal = (id) => dealsStore.set((list) => list.filter((d) => d.id !== id))
/** Add a line to the top of a deal's activity. */
export const logDeal = (id, text) => patchDeal(id, (d) => ({ activity: [['17 Nov', text], ...(d.activity || [])] }))

/* ---------------- won deal → delivery board ---------------- */
/** Create the delivery board of a won deal (once) and return its id. */
export function ensureDealBoard(dealId, { quiet, cards } = {}) {
  const d = findDeal(dealId)
  if (!d) return null
  if (d.boardId && getBoard(d.boardId)) return d.boardId
  const name = d.project || `${d.company || d.name} onboarding`
  const boardId = addBoard({ name, bg: 'green', template: 'kanban' })
  patchBoard(boardId, {
    about: `Delivery board for the won deal "${d.name}" (${d.contact}).`,
    ...(quiet ? { activity: [{ text: `Created when the deal "${d.name}" was won`, when: d.wonAt || '17 Nov' }] } : {}),
  })
  // cards: the delivery template from Deals › Pipeline settings ({contact} is filled in).
  if (!quiet) (cards?.length ? cards : ['Kick-off call with {contact}']).forEach((title) => addCard(boardId, null, title.replace(/{contact}/g, d.contact), { description: `Won deal: ${d.name}. Contact: ${d.contact}${d.company ? `, ${d.company}` : ''}.` }))
  patchDeal(dealId, { project: name, boardId })
  return boardId
}
export const dealBoardHref = (d) => (d?.boardId && getBoard(d.boardId) ? boardHref(d.boardId) : null)
// Deals that were already won in the seed data get their board at start, so "Open board" always has a target.
DEALS.filter((d) => d.stage === 'won' && d.project).forEach((d) => ensureDealBoard(d.id, { quiet: true }))

/* ---------------- contact tasks (in the shared task list) ---------------- */
const BUCKET = (due) => (due.startsWith('Overdue') ? 'overdue' : due === 'Today' ? 'today' : 'upcoming')
// Seed follow-ups. They carry the contact, an href back to it and their owner as assignee.
setTasks((ts) => [
  ...ts,
  ...TASKS.filter((k) => !ts.some((t) => t.id === `crm-${k.id}`)).map((k) => {
    const c = CONTACTS.find((x) => x.id === k.contact)
    return {
      id: `crm-${k.id}`, bucket: BUCKET(k.due), type: 'crm', title: k.title, source: `Contact · ${c.name} · ${k.from}`, note: '', due: k.due.replace('Overdue · ', ''), est: 15,
      href: `/crm/contacts?id=${c.id}`, contactId: c.id, assignee: k.owner, assignedBy: k.owner === ME ? ME : 'Sara Ali', priority: 'Normal', done: false, doneAt: null, createdBy: k.owner, createdAt: '2026-11-12T15:00',
    }
  }),
])
export const contactTasks = (tasks, contactId) => tasks.filter((t) => t.contactId === contactId)
/** A follow-up for a contact: a real task (My work), linked back to the contact. */
export function addContactTask(c, title, fields = {}) {
  return addTask({ type: 'crm', title, source: `Contact · ${c.name}`, due: 'Tomorrow', bucket: 'upcoming', href: `/crm/contacts?id=${c.id}`, contactId: c.id, linkLabel: 'Open contact', ...fields })
}
export { getTasks }
