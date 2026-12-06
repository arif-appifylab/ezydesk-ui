// "Plan my day" and "Focus on these 3" (Motion / Reclaim style). Runs on EzyDesk's built-in AI, paid with workspace
// AI credits (or the workspace's own API key): callers spend a credit with spendCredits() before calling planDay().
// The planner orders open tasks by deadline (SLA and due times first, then overdue, then priority) and fits them into
// the free time of my shift around meetings and existing blocks. A task with a due time is placed to end before it.
// Because it reads the live meetings, running it again after a meeting moves gives a new plan.
import { createStore, useStore } from '../settings/toast'
import { getTasks } from '../../data/tasks'
import { getAllEvents } from '../../data/calendarStore'
import { ME } from '../../data/mock'
import { DEMO } from '../../data/clock'
import { eventsOn, getBlocks } from './calData'
import { dueParts } from './TaskForm'
import { bucketOf } from './taskLogic'
import { PLAN } from './data'

const pad = (n) => String(n).padStart(2, '0')
const fmt = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
const ceil15 = (m) => Math.max(15, Math.ceil(m / 15) * 15)
const RANK = { Urgent: 0, High: 1, Normal: 2, Low: 3 }
const shortDate = (key) => new Date(`${key}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')

/** Why a task is in the plan, in a few words. */
function reasons(t, deadline, meetingAfter, late) {
  const r = []
  const what = /SLA/.test(t.due ?? '') ? 'SLA' : 'Due'
  if (deadline != null && late) return `${what} ${fmt(deadline)} · first free time you have`
  if (deadline != null) r.push(what === 'SLA' ? `SLA at ${fmt(deadline)}` : `Due ${fmt(deadline)}`)
  const b = bucketOf(t)
  if (b === 'overdue') { const { date } = dueParts(t); r.push(date ? `Overdue since ${shortDate(date)}` : 'Overdue') }
  if (t.priority === 'Urgent' || t.priority === 'High') r.push(t.priority)
  if (meetingAfter) r.push(`Before your ${fmt(meetingAfter.start)} meeting`)
  if (!r.length) r.push(b === 'today' ? 'Due today' : 'Fits your free time')
  return r.slice(0, 2).join(' · ')
}

/**
 * Suggested blocks for a day: [{ task, start, len, why }].
 * opts: { date (YYYY-MM-DD, default today), from (minutes, default now), end (shift end, minutes), max, events, blocks, tasks }
 */
export function planDay(opts = {}) {
  const date = opts.date ?? DEMO.dateKey
  const end = opts.end ?? 17 * 60
  const from = Math.ceil((opts.from ?? DEMO.minutes) / 15) * 15
  const blocks = (opts.blocks ?? getBlocks()).filter((b) => b.date === date)
  const meetings = eventsOn(date, opts.events ?? getAllEvents())
  const busy = [...meetings, ...blocks].map((e) => ({ start: e.start, len: e.len }))
  const scheduled = new Set((opts.blocks ?? getBlocks()).map((b) => b.task))
  const tasks = (opts.tasks ?? getTasks()).filter((t) => t.assignee === ME.name && !t.done && !scheduled.has(t.id) && ['overdue', 'today'].includes(bucketOf(t)))

  const withDeadline = tasks.map((t) => {
    const { time } = dueParts(t)
    return { t, deadline: time && bucketOf(t) === 'today' ? toMin(time) : null }
  }).sort((a, b) => (a.deadline ?? 1e9) - (b.deadline ?? 1e9)
    || (bucketOf(a.t) === 'overdue' ? 0 : 1) - (bucketOf(b.t) === 'overdue' ? 0 : 1)
    || (a.t.flag === 'bad' ? 0 : 1) - (b.t.flag === 'bad' ? 0 : 1)
    || (RANK[a.t.priority] ?? 2) - (RANK[b.t.priority] ?? 2)
    || (a.t.est ?? 30) - (b.t.est ?? 30))

  const free = (s, len) => s + len <= end && !busy.some((e) => s < e.start + e.len && e.start < s + len)
  const out = []
  for (const { t, deadline } of withDeadline) {
    if (out.length >= (opts.max ?? 5)) break
    const len = Math.min(90, ceil15(t.est ?? 30))
    let start = null
    for (let s = from; s + len <= end; s += 15) if (free(s, len)) { start = s; break }
    if (start == null) continue
    busy.push({ start, len })
    const meetingAfter = meetings.find((m) => m.kind === 'meeting' && m.start >= start + len && m.start - (start + len) <= 30)
    out.push({ task: t.id, start, len, why: reasons(t, deadline, meetingAfter, deadline != null && start + len > deadline) })
  }
  return out
}

/** "Focus on these 3" on My work: the morning plan, replaced when you regenerate it. */
export const focusStore = createStore({ items: PLAN, madeAt: '09:00' })
export const useFocus = () => useStore(focusStore)[0]
/** Build a new top-3 from the live tasks and meetings. Returns the number of items. */
export function regenerateFocus() {
  const items = planDay({ max: 3, blocks: getBlocks().filter((b) => !b.uid.startsWith('focus-')) })
    .sort((a, b) => a.start - b.start)
    .map((p) => ({ id: p.task, when: fmt(p.start), why: p.why }))
  focusStore.set({ items, madeAt: DEMO.time })
  return items.length
}
