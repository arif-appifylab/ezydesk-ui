// Shared, in-memory task store (My work, My calendar, top bar › Create › Task). Lives for the session.
// Task: { id, title, bucket, due, type, source, note, href, est, flag, assignee, assignedBy, mode, priority, done, doneAt,
//         createdAt, createdBy, linkLabel }
//   source: the meta line (where it came from). note: free text, shown in the task panel (rows show a note icon).
//   assignee: a person's name, or `team:<Team>` for a whole-team task (first to claim gets it).
//   remind: when to remind the assignee ('Today 15:00', '15 minutes before'…). A reminder is a task with this set.
//   mode: 'claim' (whole team) | 'rr' (round robin, already given to one person) | undefined.
//   repeat: a REPEATS rule from home/TaskForm ('Every weekday'…) or undefined. Completing it creates the next one
//           (home/taskLogic completeTask); repeatOf: the id of the task it repeats.
//   doneAt: 'YYYY-MM-DDTHH:MM' (demo clock: today is Tue 17 Nov 2026, now 10:40).
import { useSyncExternalStore } from 'react'
import { WORK } from '../pages/home/data'
import { ME, TEAM } from './mock'

export const TODAY_KEY = '2026-11-17'
const LOADED = Date.now()
/** Demo clock: 10:40 on Tue 17 Nov plus however long the page has been open. */
export function nowStamp() {
  const m = Math.min(23 * 60 + 59, 10 * 60 + 40 + Math.floor((Date.now() - LOADED) / 60000))
  const p = (n) => String(n).padStart(2, '0')
  return `${TODAY_KEY}T${p(Math.floor(m / 60))}:${p(m % 60)}`
}

export const myTeam = () => TEAM.find((p) => p.name === ME.name)?.team ?? 'Support'
/** Team names, read from TEAM so new teams show up automatically. */
export const teamNames = () => [...new Set(TEAM.map((p) => p.team))]
export const isTeam = (a = '') => a.startsWith('team:')
export const teamOf = (a = '') => a.slice(5)
export const assigneeLabel = (a) => (isTeam(a) ? `${teamOf(a)} team` : a)

const PRIORITY = { w1: 'Urgent', w2: 'High' }
const DONE_TODAY = { w6: '09:20', w5: '09:40' } // done this morning (also ticked on My calendar)

// Notes on a few seeded tasks, so the task panel and the row note icon have something to show.
const NOTES = {
  w2: 'He was charged $40 twice for the Pro upgrade on 14 Nov. Refund the second charge only, then reply on the request.',
  w3: 'Test with a custom field that has a comma in its name. Lena saw the column drop in the Safari export.',
  w10: 'Arif wants the new wording for the refund and payout macros before Friday.',
  tm1: 'Yuki prefers a call after 14:00 JST. Tell her the retry fix is rolling out (incident INC-263).',
}
/** Seed tasks get a plausible "created" time: the morning they were done, otherwise this or last morning. */
function createdOf(t) {
  if (t.doneAt && t.doneAt < '2026-11-16') return `${t.doneAt.slice(0, 10)}T09:00`
  return t.bucket === 'today' ? `${TODAY_KEY}T08:55` : '2026-11-16T09:15'
}

const seed = [
  ...WORK.map((w) => ({
    ...w, assignee: ME.name, assignedBy: w.type === 'task' ? ME.name : null, priority: PRIORITY[w.id] ?? 'Normal',
    done: !!DONE_TODAY[w.id], doneAt: DONE_TODAY[w.id] ? `${TODAY_KEY}T${DONE_TODAY[w.id]}` : null,
  })),
  // Reminders: tasks with a reminder time (the old Reminders page).
  { id: 'rm1', bucket: 'today', type: 'comment', title: 'Check if Priya sent her IdP metadata', source: 'Conversation · Priya Mehta · Acme CRM', due: '15:00', remind: 'Today 15:00', est: 10, href: '/inbox/mine?thread=t1', assignee: ME.name, assignedBy: ME.name, priority: 'Normal' },
  { id: 'rm2', bucket: 'upcoming', type: 'request', title: 'Confirm the refund landed for John Carter', source: 'Request #1042 · Acme Pay', due: 'Tomorrow 09:00', remind: 'Tomorrow 09:00', est: 10, href: '/tickets/all-open?id=1042', assignee: ME.name, assignedBy: ME.name, priority: 'Normal' },
  // Team tasks: anyone in the team can claim them.
  { id: 'tm1', bucket: 'today', type: 'request', title: 'Call Yuki Tanaka about the webhook 502 errors', source: 'Request #1036 · Acme Pay', due: '15:00', est: 15, href: '/tickets/all-open?id=1036', assignee: 'team:Support', mode: 'claim', assignedBy: 'Arif Sarkar', priority: 'High' },
  { id: 'tm2', bucket: 'upcoming', type: 'task', title: 'Update the "Payout ETA" macro once the bank confirms', source: 'Manual task', due: 'Thu 19 Nov', est: 15, assignee: 'team:Support', mode: 'claim', assignedBy: ME.name, priority: 'Normal' },
  // Waiting approvals from automations (rule r18 "Refund over $200 → lead approval", run run-9195).
  { id: 'ap1', bucket: 'today', type: 'task', title: 'Approve refund over $200 for Carlos Mendes', source: 'Automation · Refund over $200 → lead approval', due: '12:00', est: 5, href: '/automations/runs', linkLabel: 'Open run', assignee: 'Arif Sarkar', assignedBy: null, priority: 'High' },
  // Rafi assigned these to other people.
  { id: 'o1', bucket: 'today', type: 'request', title: 'Add the second partner account for Ana Lopez', source: 'Request #1037 · Acme CRM', due: '14:15', est: 15, href: '/tickets/all-open?id=1037', assignee: 'Tanvir Ahmed', assignedBy: ME.name, priority: 'Normal' },
  { id: 'o2', bucket: 'today', type: 'card', title: 'Watch webhook errors for Hoshi overnight', source: 'Card WEB-232 · Web App', due: '22:15', est: 30, href: '/projects/web-app?card=WEB-232', assignee: 'Mina Roy', assignedBy: ME.name, priority: 'High' },
  { id: 'o3', bucket: 'upcoming', type: 'task', title: 'Tidy the refund macros for the 1 Dec policy', source: 'Manual task · Support round robin', due: 'Fri 20 Nov', est: 30, assignee: 'Omar Faruk', mode: 'rr', assignedBy: ME.name, priority: 'Normal' },
  { id: 'o4', bucket: 'overdue', type: 'task', title: 'Send the Q4 SLA summary draft', source: 'Manual task', due: 'Mon 16 Nov', est: 20, assignee: 'Tanvir Ahmed', assignedBy: ME.name, priority: 'Low' },
  { id: 'o5', bucket: 'overdue', type: 'shift', title: 'Check the evening backlog after the Acme Pay outage', source: 'Backlog · Acme Pay', due: 'Mon 16 Nov', est: 20, href: '/inbox/backlog', assignee: 'Tanvir Ahmed', assignedBy: ME.name, priority: 'High', done: true, doneAt: '2026-11-16T18:25' },
  // Done in the last days
  { id: 'd3', bucket: 'today', type: 'shift', title: 'Clear overnight backlog', source: 'Backlog · Acme Pay · 4 chats', due: '09:30', est: 30, href: '/inbox/backlog', assignee: ME.name, assignedBy: null, priority: 'Normal', repeat: 'Every weekday', done: true, doneAt: `${TODAY_KEY}T09:10` },
  { id: 'd1', bucket: 'overdue', type: 'task', title: 'Send Q3 CSAT report to Arif', source: 'Manual task', due: 'Mon 16 Nov', est: 30, assignee: ME.name, assignedBy: ME.name, priority: 'Normal', done: true, doneAt: '2026-11-16T10:40' },
  { id: 'd2', bucket: 'overdue', type: 'shift', title: 'Clear chat backlog before handover', source: 'Backlog · Acme CRM · 6 chats', due: 'Mon 16 Nov', est: 30, assignee: ME.name, assignedBy: null, priority: 'Normal', done: true, doneAt: '2026-11-16T15:55' },
  { id: 'd4', bucket: 'overdue', type: 'request', title: 'Refund duplicate charge for Carter & Co', source: 'Request #1029 · Acme Pay', due: 'Fri 13 Nov', est: 15, assignee: ME.name, assignedBy: null, priority: 'High', done: true, doneAt: '2026-11-13T14:05' },
  { id: 'd5', bucket: 'later', type: 'task', title: 'Review October shift swaps', source: 'Manual task', due: '31 Oct', est: 20, assignee: ME.name, assignedBy: ME.name, priority: 'Normal', done: true, doneAt: '2026-10-30T11:00' },
].map((t) => ({ note: NOTES[t.id] ?? '', done: false, doneAt: null, createdBy: t.assignedBy ?? null, createdAt: createdOf(t), ...t }))

let rows = seed
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())
export const getTasks = () => rows
export function setTasks(fn) { rows = typeof fn === 'function' ? fn(rows) : fn; emit() }
const patch = (id, p) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)))

/** Add a task at the top and return it. */
export function addTask(fields) {
  const t = { id: `n${Date.now()}`, bucket: 'today', type: 'task', source: 'Manual task', note: '', due: 'Today', est: 15,
    assignee: ME.name, assignedBy: ME.name, priority: 'Normal', done: false, doneAt: null, createdBy: ME.name, createdAt: nowStamp(), ...fields }
  setTasks((ts) => [t, ...ts])
  return t
}
/** Change any fields of a task (title, note, priority…). */
export const updateTask = (id, fields) => patch(id, fields)
/** Delete a task. Returns { task, index } so Undo can put it back with restoreTask. */
export function removeTask(id) {
  const index = rows.findIndex((t) => t.id === id)
  if (index < 0) return null
  const task = rows[index]
  setTasks((ts) => ts.filter((t) => t.id !== id))
  return { task, index }
}
export function restoreTask(task, index = 0) {
  setTasks((ts) => (ts.some((t) => t.id === task.id) ? ts : [...ts.slice(0, index), task, ...ts.slice(index)]))
}
export const setTaskDone = (id, done) => patch(id, { done, doneAt: done ? nowStamp() : null })
export const toggleTask = (id) => { const t = rows.find((x) => x.id === id); if (t) setTaskDone(id, !t.done) }
/** Take a whole-team task: it becomes yours. */
export const claimTask = (id) => patch(id, { assignee: ME.name, mode: undefined, claimedFrom: rows.find((t) => t.id === id)?.assignee })
export const unclaimTask = (id) => { const t = rows.find((x) => x.id === id); if (t?.claimedFrom) patch(id, { assignee: t.claimedFrom, mode: 'claim', claimedFrom: undefined }) }

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useTasks = () => useSyncExternalStore(subscribe, getTasks)

/** Is this task on my list? Mine, or open to my whole team. */
export const isMine = (t) => t.assignee === ME.name || (t.mode === 'claim' && t.assignee === `team:${myTeam()}`)
