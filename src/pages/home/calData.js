// Data for Home › My calendar (time-blocking planner). Tasks come from the shared store in src/data/tasks.js.
import { useSyncExternalStore } from 'react'
import { EVENTS as CAL_EVENTS, MONTH_EVENTS, dateOf } from '../calendar/data'
import { ME } from '../../data/mock'
import { MessageCircle, Ticket, SquareKanban, Contact, ListChecks, AtSign, CalendarClock, PenLine } from 'lucide-react'

export const SOURCES = {
  chat: { label: 'Chat', icon: MessageCircle, open: 'Open chat', to: '/inbox/mine' },
  request: { label: 'Request', icon: Ticket, open: 'Open request', to: '/tickets/all-open' },
  card: { label: 'Card', icon: SquareKanban, open: 'Open card', to: '/projects/web-app' },
  crm: { label: 'CRM follow-up', icon: Contact, open: 'Open contact', to: '/crm/contacts' },
  action: { label: 'Meeting action item', icon: ListChecks, open: 'Open meeting notes', to: '/calendar/recordings' },
  comment: { label: 'Comment', icon: AtSign, open: 'Open comment', to: '/projects/web-app' },
  shift: { label: 'Shift task', icon: CalendarClock, open: 'Open Team & Shifts', to: '/team/handover' },
  manual: { label: 'Manual', icon: PenLine, open: 'Open in My Work', to: '/home/my-work' },
}

const SRC_BY_TYPE = { card: 'card', request: 'request', crm: 'crm', meeting: 'action', comment: 'comment', shift: 'shift', task: 'manual' }
const SRC_OVERRIDE = { w1: 'chat', d2: 'chat', d3: 'chat' }

/** A task from the shared store as the calendar shows it (adds its source and where "Open" goes). */
export const calTask = (t) => {
  const src = SRC_OVERRIDE[t.id] ?? SRC_BY_TYPE[t.type] ?? 'manual'
  return { ...t, src, to: t.href ?? SOURCES[src].to }
}

// minutes from 00:00
const h = (hh, mm = 0) => hh * 60 + mm

// Meetings come from the main calendar (Work → Calendar, src/pages/calendar/data.js): the logged-in user's own
// calendars (EzyDesk, Google, Outlook) plus team events they host or attend. One source, so both calendars match.
// Events without a place (lunch, focus time, personal) show as breaks. All-day items (leave, shifts) are skipped.
export const DAILY = []

const WHERE = { native: 'EzyDesk meeting', meet: 'Google Meet' }
const isMine = (e) => ['me', 'google', 'outlook'].includes(e.cal) || e.host === ME.name || (e.with ?? []).includes(ME.name)
const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const toMine = (e) => ({
  id: e.id, title: e.title, start: Math.round(e.start * 60), len: Math.round(e.dur * 60),
  kind: e.where === 'none' ? 'break' : 'meeting',
  who: [...(e.host && e.host !== ME.name ? [e.host] : []), ...(e.with ?? []).filter((n) => n !== ME.name && !n.startsWith('+'))],
  where: [WHERE[e.where], e.cal === 'google' ? 'Google Calendar' : e.cal === 'outlook' ? 'Outlook' : null].filter(Boolean).join(' · '),
  href: `/calendar/week?event=${e.id}`, join: e.where !== 'none' && !e.done, done: !!e.done,
})

export const DAY_EVENTS = [...CAL_EVENTS, ...MONTH_EVENTS]
  .filter((e) => e.kind !== 'allday' && isMine(e))
  .reduce((m, e) => { const k = keyOf(dateOf(e)); (m[k] ??= []).push(toMine(e)); m[k].sort((a, b) => a.start - b.start); return m }, {})

// Dates with overdue items (due date passed, not done)
export const OVERDUE_DATES = new Set(['2026-11-13', '2026-11-16'])

// A block is done when its task is done (tasks live in src/data/tasks.js).
export const INITIAL_BLOCKS = [
  { uid: 'b1', task: 'd1', date: '2026-11-16', start: h(10, 15), len: 30 },
  { uid: 'b2', task: 'd2', date: '2026-11-16', start: h(15, 30), len: 30 },
  { uid: 'b3', task: 'w6', date: '2026-11-17', start: h(9, 15), len: 15 },
  { uid: 'b4', task: 'w5', date: '2026-11-17', start: h(9, 30), len: 15 },
  { uid: 'b5', task: 'w7', date: '2026-11-17', start: h(9, 45), len: 15 },
  { uid: 'b6', task: 'w4', date: '2026-11-17', start: h(15, 15), len: 15 },
  { uid: 'b7', task: 'w8', date: '2026-11-17', start: h(15, 30), len: 30 },
  { uid: 'b8', task: 'w12', date: '2026-11-18', start: h(10), len: 30 },
  { uid: 'b9', task: 'w13', date: '2026-11-18', start: h(11), len: 15 },
  { uid: 'b10', task: 'w11', date: '2026-11-19', start: h(10), len: 30 },
  { uid: 'b11', task: 'w14', date: '2026-11-20', start: h(10), len: 15 },
  { uid: 'b12', task: 'w16', date: '2026-11-20', start: h(14), len: 30 },
]

// Shared block store, so My work › "Add to my calendar" shows up on My calendar.
let blocks = INITIAL_BLOCKS
const listeners = new Set()
export const getBlocks = () => blocks
export function setBlocks(fn) { blocks = typeof fn === 'function' ? fn(blocks) : fn; listeners.forEach((l) => l()) }
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
export const useBlocks = () => useSyncExternalStore(subscribe, getBlocks)
/** Put a task on the calendar. Returns the new block. */
export function addBlock({ task, date, start, len }) {
  const b = { uid: `b${task}-${Date.now()}`, task, date, start, len }
  setBlocks((bs) => [...bs, b])
  return b
}
export const blocksOfTask = (taskId) => blocks.filter((b) => b.task === taskId)

/** Meetings and breaks on a date (weekdays only). */
export const eventsOn = (dateKey) => {
  const d = new Date(`${dateKey}T00:00`)
  return d.getDay() % 6 === 0 ? [] : [...DAILY, ...(DAY_EVENTS[dateKey] ?? [])]
}
/** First start (15-min steps, from `after`) where `len` minutes fit between meetings, breaks and blocks. Ends by 19:00. */
export function nextFreeSlot(dateKey, len, after = h(9)) {
  const busy = [...eventsOn(dateKey), ...blocks.filter((b) => b.date === dateKey)]
  for (let s = Math.ceil(after / 15) * 15; s + len <= h(19); s += 15) {
    if (!busy.some((e) => s < e.start + e.len && e.start < s + len)) return s
  }
  return Math.ceil(after / 15) * 15
}

// What the connected Claude proposes for today when you click "Plan my day"
export const SUGGESTIONS = [
  { task: 'w2', start: h(10, 45), len: 30, why: 'SLA at risk · due 11:05' },
  { task: 'w1', start: h(11, 15), len: 15, why: 'Waiting 21h · before your 11:30 call' },
  { task: 'w9', start: h(14, 45), len: 15, why: 'Overdue since Mon' },
  { task: 'w3', start: h(14), len: 45, why: 'Due today · blocks release 2.4' },
]
