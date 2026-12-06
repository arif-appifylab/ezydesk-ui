// Module-level state for Team and shifts, so decisions and edits survive leaving a page and show on the
// other pages that depend on them (Schedule, Who's on now, Directory, Attendance, Home › My work).
//   leaveStore      leave requests (ISO dates)            → Leave, Schedule flags, Balances, Directory, Who's on now
//   swapStore       shift swap requests                   → Shift swaps, Schedule
//   scheduleStore   unpublished edits per week            → Schedule
//   handoverStore   the draft handover (notes, sent)      → Handover notes, task w8
//   announceStore   announcements + who acknowledged      → Announcements, Home › My work
//   onboardStore    onboardings and checklist templates   → Onboarding, Directory › Invite, My work tasks
//   goalsStore      objectives and key results            → Goals
import { createStore, useStore } from '../settings/toast'
import { ME, TEAM } from '../../data/mock'
import { DEMO } from '../../data/clock'
import { addTask, getTasks, setTaskDone, removeTask, updateTask } from '../../data/tasks'
import { PEOPLE, SCHEDULE, COVERAGE_MIN, WEEK_START, isoOf, addDays, weekStart, dayLabel, rangeLabel, SHIFT_TYPES } from './data'

export { useStore }
const first = (name) => name.split(' ')[0]
const dateOf = (iso) => new Date(`${iso}T00:00:00`)
const dow = (iso) => (dateOf(iso).getDay() + 6) % 7 // 0 = Mon
/** Every ISO day from `from` to `to`. */
export function daysBetween(from, to) {
  const out = []
  for (let d = dateOf(from); isoOf(d) <= to && out.length < 370; d = addDays(d, 1)) out.push(isoOf(d))
  return out
}
/** The usual rota repeats every week, so any date maps to a column of SCHEDULE. */
export const shiftsOn = (name, iso) => SCHEDULE[name]?.[dow(iso)] ?? []
/** Company holidays (same list as Settings › General › Holidays). They never use leave. */
// Company holidays come from Settings › General (data/workspace.js holidaysStore).
export { getHolidays, useHolidays, holidayOn } from '../../data/workspace'
import { holidayOn } from '../../data/workspace'
/** Days in the range on which the person is scheduled to work (weekends, days off and company holidays do not use leave). */
export const workDays = (name, from, to) => daysBetween(from, to).filter((d) => shiftsOn(name, d).length > 0 && !holidayOn(d))

/* ---------------- Leave ---------------- */
// [annual used, annual total, sick used, sick total]. Already includes leave marked `counted`.
const BAL = {
  'Rafi Hasan': [8, 18, 2, 8], 'Lena Kraus': [11, 24, 1, 8], 'Tanvir Ahmed': [6, 18, 2, 8], 'Mina Roy': [4, 18, 2, 8],
  'Arif Sarkar': [14, 20, 0, 8], 'Kai Chen': [9, 18, 2, 8], 'Sara Ali': [12, 18, 0, 8], 'Omar Faruk': [4, 18, 1, 8],
  'Jay Das': [5, 18, 3, 8], 'Nadia Islam': [0, 3, 0, 1],
  'Leila Noor': [7, 20, 1, 8], 'Joel Martin': [10, 18, 0, 8], 'Ines Duarte': [3, 18, 2, 8],
}
export const leaveStore = createStore([
  { id: 'l1', name: 'Tanvir Ahmed', type: 'Annual', from: '2026-11-19', to: '2026-11-19', days: 1, status: 'pending', note: 'Sister’s wedding.' },
  { id: 'l2', name: 'Mina Roy', type: 'Sick', from: '2026-11-20', to: '2026-11-20', days: 1, status: 'pending', note: 'Doctor’s appointment, may need the day.' },
  { id: 'l3', name: 'Sara Ali', type: 'Annual', from: '2026-11-24', to: '2026-11-26', days: 3, status: 'approved', note: 'Trip home.', decidedBy: 'Arif Sarkar', counted: true },
])
export const useLeave = () => useStore(leaveStore)[0]
export const leaveLabel = (l) => rangeLabel(l.from, l.to)

/** Days left per person, from the base balance and everything approved since. */
export function balanceOf(name, items = leaveStore.get()) {
  const [au, at, su, st] = BAL[name] ?? [0, 18, 0, 8]
  const extra = (type) => items.filter((l) => l.name === name && l.type === type && l.status === 'approved' && !l.counted).reduce((s, l) => s + l.days, 0)
  return { annualUsed: au + extra('Annual'), annualTotal: at, sickUsed: su + extra('Sick'), sickTotal: st,
    annualLeft: at - au - extra('Annual'), sickLeft: st - su - extra('Sick') }
}
/** "12 → 11 days" for a request that is not yet counted. */
export function balanceChange(l, items = leaveStore.get()) {
  if (l.type === 'Unpaid') return 'Unpaid · not deducted'
  const b = balanceOf(l.name, items)
  const left = l.type === 'Annual' ? b.annualLeft : b.sickLeft
  return l.status === 'approved' ? `${left + l.days} → ${left} days` : `${left} → ${left - l.days} days`
}
const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
/** What the leave does to shift coverage, from the rota and other approved leave. */
export function leaveImpact(l, items = leaveStore.get()) {
  const lines = []
  for (const day of workDays(l.name, l.from, l.to).slice(0, 3)) {
    for (const code of shiftsOn(l.name, day)) {
      if (!COVERAGE_MIN[code]) { lines.push(`${SHIFT_TYPES[code]?.name ?? code} on ${SHORT[dow(day)]} needs a new owner`); continue }
      const others = Object.keys(SCHEDULE).filter((n) => n !== l.name && shiftsOn(n, day).includes(code) && !onLeave(n, day, items))
      const min = COVERAGE_MIN[code][dow(day)]
      const who = others.length && others.length <= 3 ? ` (${others.join(', ')})` : ''
      lines.push(`${SHIFT_TYPES[code]?.name ?? code} on ${SHORT[dow(day)]} ${others.length >= min ? 'stays at' : 'drops to'} ${others.length} of ${min}${others.length < min ? ', below minimum' : ''}${who}`)
    }
  }
  return lines.length ? `${lines.join('. ')}.` : 'No scheduled shifts on these days.'
}
/** The approved leave covering that day, if any. */
export const onLeave = (name, iso = DEMO.dateKey, items = leaveStore.get()) => items.find((l) => l.name === name && l.status === 'approved' && l.from <= iso && iso <= l.to)
/** Approved or pending leave from today on, soonest first. */
export const upcomingLeave = (name, items = leaveStore.get()) => items.filter((l) => l.name === name && l.status !== 'declined' && l.to >= DEMO.dateKey).sort((a, b) => a.from.localeCompare(b.from))

let leaveSeq = 10
/** Leave days for a request: scheduled work days only; a half day (part 'am' | 'pm', one day) counts 0.5. */
export const leaveDays = (name, from, to, part = 'full') => {
  const n = workDays(name, from, to).length
  return part !== 'full' && from === to ? n * 0.5 : n
}
export const partLabel = (part) => (part === 'am' ? 'First half' : part === 'pm' ? 'Second half' : '')
export function requestLeave({ type, from, to, note, part = 'full' }) {
  const half = part !== 'full' && from === to
  const l = { id: `l${++leaveSeq}`, name: ME.name, type, from, to, part: half ? part : 'full', days: leaveDays(ME.name, from, to, part), status: 'pending', note: note.trim(), mine: true }
  leaveStore.set((xs) => [l, ...xs])
  return l
}
/** status: 'approved' | 'declined' | 'pending' (undo). */
export const decideLeave = (id, status, reason = '') => leaveStore.set((xs) => xs.map((x) => (x.id === id
  ? { ...x, status, decidedNow: status !== 'pending', decidedBy: status === 'pending' ? undefined : ME.name, declineReason: status === 'declined' ? reason : undefined } : x)))
export function withdrawLeave(id) {
  const before = leaveStore.get()
  leaveStore.set((xs) => xs.filter((x) => x.id !== id))
  return () => leaveStore.set(before)
}

/* ---------------- Shift swaps ---------------- */
// from / to: { name, date (ISO), shift (code) }. `baked`: already part of SCHEDULE (decided before this week).
export const swapStore = createStore([
  { id: 's1', status: 'pending', from: { name: 'Tanvir Ahmed', date: '2026-11-20', shift: 'E' }, to: { name: 'Jay Das', date: '2026-11-21', shift: 'E' },
    reason: 'Family event Friday evening.', requested: 'Sun 15 Nov', accepted: 'Mon 16 Nov' },
  { id: 's2', status: 'approved', baked: true, from: { name: 'Kai Chen', date: '2026-11-12', shift: 'O' }, to: { name: 'Lena Kraus', date: '2026-11-16', shift: 'O' },
    reason: 'Dentist appointment.', requested: 'Tue 10 Nov', accepted: 'Tue 10 Nov', decidedBy: 'Arif Sarkar', decided: 'Wed 11 Nov' },
  { id: 's3', status: 'approved', baked: true, from: { name: 'Omar Faruk', date: '2026-11-09', shift: 'E' }, to: { name: 'Tanvir Ahmed', date: '2026-11-14', shift: 'E' },
    reason: 'University exam.', requested: 'Thu 5 Nov', accepted: 'Thu 5 Nov', decidedBy: 'Rafi Hasan', decided: 'Fri 6 Nov' },
  { id: 's4', status: 'declined', from: { name: 'Jay Das', date: '2026-11-08', shift: 'E' }, to: { name: 'Omar Faruk', date: '2026-11-07', shift: 'E' },
    reason: 'Swap weekend days.', requested: 'Mon 2 Nov', accepted: 'Mon 2 Nov', decidedBy: 'Rafi Hasan', decided: 'Tue 3 Nov', declineReason: 'Sunday Evening would drop below minimum.' },
])
export const useSwaps = () => useStore(swapStore)[0]
export const decideSwap = (id, status, reason = '') => swapStore.set((xs) => xs.map((x) => (x.id === id
  ? { ...x, status, decidedBy: status === 'pending' ? undefined : ME.name, decided: status === 'pending' ? undefined : 'Today', declineReason: status === 'declined' ? reason : undefined } : x)))
let swapSeq = 10
export function requestSwap({ mine, theirs, reason }) {
  const s = { id: `s${++swapSeq}`, status: 'pending', mine: true, from: { name: ME.name, ...mine }, to: theirs, reason: reason.trim() || 'No reason given.', requested: 'Today', accepted: null }
  swapStore.set((xs) => [s, ...xs])
  return s
}
export function withdrawSwap(id) {
  const before = swapStore.get()
  swapStore.set((xs) => xs.filter((x) => x.id !== id))
  return () => swapStore.set(before)
}
/** What an approved swap does to coverage on both days. */
export function swapImpact(s) {
  const check = (side, other) => {
    const d = dow(side.date), min = COVERAGE_MIN[side.shift]?.[d]
    if (min == null) return null
    const n = Object.keys(SCHEDULE).filter((x) => x !== side.name && shiftsOn(x, side.date).includes(side.shift)).length + (other.shift === side.shift ? 1 : 0)
    return n >= min
  }
  const ok = [check(s.from, s.to), check(s.to, s.from)].every((x) => x !== false)
  return ok ? 'Coverage stays at or above minimum on both days.' : 'Coverage drops below minimum on one of the days.'
}
/** Swap options for the viewer: for each of my coming shifts, teammates who are free that day and work a day I am free. */
export function swapOptions() {
  const myTeam = TEAM.find((p) => p.name === ME.name)?.team
  const mates = TEAM.filter((p) => p.team === myTeam && p.name !== ME.name).map((p) => p.name)
  const days = Array.from({ length: 13 }, (_, i) => isoOf(addDays(DEMO.date, i + 1)))
  return days.filter((d) => shiftsOn(ME.name, d).length).map((d) => ({
    date: d, shift: shiftsOn(ME.name, d)[0],
    with: mates.filter((n) => !shiftsOn(n, d).length).flatMap((n) => days
      .filter((x) => !shiftsOn(ME.name, x).length && shiftsOn(n, x).length && Math.abs(dateOf(x) - dateOf(d)) <= 6 * 864e5)
      .map((x) => ({ name: n, date: x, shift: shiftsOn(n, x)[0] }))),
  })).filter((o) => o.with.length)
}

/* ---------------- Schedule ---------------- */
// weeks[offset] = { edits: { 'Name-day': [codes] }, changes, published, copied }. Week 0 is the week of 16 Nov.
export const scheduleStore = createStore({ weeks: {}, aiNote: null })
export const weekState = (s, offset) => s.weeks[offset] ?? { edits: {}, changes: 0, published: offset <= 0, copied: offset <= 0 }
export const setWeek = (offset, patch) => scheduleStore.set((s) => {
  const cur = weekState(s, offset)
  return { ...s, weeks: { ...s.weeks, [offset]: { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch) } } }
})
/** The rota for a week: base rota, approved swaps in that week, then unpublished and published edits. */
export function gridFor(offset = 0, swaps = swapStore.get(), sched = scheduleStore.get(), offers = offerStore.get()) {
  const g = Object.fromEntries(Object.entries(SCHEDULE).map(([k, v]) => [k, v.map((c) => [...c])]))
  const start = weekStart(offset), end = addDays(start, 6)
  const col = (iso) => { const d = dateOf(iso); return d >= start && d <= end ? Math.round((d - start) / 864e5) : -1 }
  for (const s of swaps) {
    if (s.status !== 'approved' || s.baked) continue
    const a = col(s.from.date), b = col(s.to.date)
    if (a >= 0) { g[s.from.name][a] = g[s.from.name][a].filter((x) => x !== s.from.shift); if (!g[s.to.name][a].includes(s.from.shift)) g[s.to.name][a].push(s.from.shift) }
    if (b >= 0) { g[s.to.name][b] = g[s.to.name][b].filter((x) => x !== s.to.shift); if (!g[s.from.name][b].includes(s.to.shift)) g[s.from.name][b].push(s.to.shift) }
  }
  // Approved offers and open shifts: the shift moves to the person who took it.
  for (const o of offers) {
    if (o.status !== 'approved' || !o.claimedBy) continue
    const c = col(o.date)
    if (c < 0) continue
    if (o.from && g[o.from]) g[o.from][c] = g[o.from][c].filter((x) => x !== o.shift)
    if (g[o.claimedBy] && !g[o.claimedBy][c].includes(o.shift)) g[o.claimedBy][c] = [...g[o.claimedBy][c], o.shift]
  }
  for (const [key, shifts] of Object.entries(weekState(sched, offset).edits)) {
    const i = key.lastIndexOf('-'); const name = key.slice(0, i), day = Number(key.slice(i + 1))
    if (g[name]) g[name][day] = shifts
  }
  return g
}
/** Flags per cell ('Name-day') for a week, from leave and swap requests. */
export function cellFlags(offset = 0, leave = leaveStore.get(), swaps = swapStore.get(), offers = offerStore.get()) {
  const f = {}
  const start = weekStart(offset)
  for (let i = 0; i < 7; i++) {
    const iso = isoOf(addDays(start, i))
    for (const l of leave) {
      if (l.status === 'declined' || iso < l.from || iso > l.to) continue
      f[`${l.name}-${i}`] = l.status === 'approved' ? { tone: 'info', label: 'On leave', leave: true, to: 'leave' } : { tone: 'warn', label: 'Leave requested', to: 'leave' }
    }
    for (const s of swaps) {
      if (s.baked || s.status === 'declined') continue
      for (const [side, other] of [[s.from, s.to], [s.to, s.from]]) {
        if (side.date !== iso) continue
        if (s.status === 'pending') f[`${side.name}-${i}`] = { tone: 'info', label: 'Swap pending', to: 'swaps' }
        else f[`${other.name}-${i}`] = { tone: 'info', label: `Swapped with ${first(side.name)}`, to: 'swaps' }
      }
    }
    for (const o of offers) {
      if (o.date !== iso || o.kind !== 'offer' || !['open', 'claimed'].includes(o.status)) continue
      f[`${o.from}-${i}`] = { tone: 'warn', label: o.status === 'open' ? 'Offered' : `Taken by ${first(o.claimedBy)}`, to: 'swaps?tab=open' }
    }
  }
  return f
}

/* ---------------- Handover ---------------- */
// threadNotes: write an AI summary as an internal note on each thread that changes owner. written: notes were written on send.
export const handoverStore = createStore({ sent: false, notes: '', warm: true, warmTo: '', regen: false, threadNotes: true, written: false, preview: false })

/* ---------------- Attendance ---------------- */
export const attendanceStore = createStore({ synced: '2 min ago' })

/* ---------------- Announcements ---------------- */
const names = (fn) => PEOPLE.filter(fn).map((p) => p.name)
const ROLE = { Agent: /agent|lead/i, Developer: /developer/i, Manager: /manager/i }
export const AUDIENCE_VALUES = {
  Organization: ['Everyone'], Department: [...new Set(PEOPLE.map((p) => p.dept))], Team: ['Web App', 'Mobile App'],
  Role: Object.keys(ROLE), Shift: ['Morning', 'Evening', 'Night'],
}
/** Who an audience reaches. "Whole organization" is everyone in the directory. */
export const pickAudience = (target, value) => names((p) => (
  target === 'Organization' ? true
    : target === 'Department' ? p.dept === value
      : target === 'Team' ? p.teams.includes(value)
        : target === 'Role' ? ROLE[value]?.test(p.role)
          : String(value).split(', ').includes(p.shift)))
export const audienceLabel = (target, value) => (target === 'Organization' ? 'Whole organization' : `${target}: ${value}`)
const ann = (a) => ({ pinned: false, urgent: false, ack: true, seen: [], acked: [], expires: '', ...a, audience: audienceLabel(a.target, a.value), audienceList: pickAudience(a.target, a.value) })
const SUPPORT = pickAudience('Department', 'Customer Support')

export const announceStore = createStore([
  ann({ id: 'a6', status: 'published', title: 'Weekend cover for 28–29 Nov', target: 'Department', value: 'Customer Support', urgent: true,
    by: 'Arif Sarkar', when: 'Today 08:50', expires: '2026-11-20', body: 'Pick your weekend shifts in the schedule by Fri 20 Nov. Two people per shift on Saturday and Sunday.',
    seen: ['Tanvir Ahmed', 'Jay Das'], acked: ['Jay Das'] }),
  ann({ id: 'a1', status: 'published', title: 'New refund policy from 1 Dec', target: 'Department', value: 'Customer Support', pinned: true,
    by: 'Arif Sarkar', when: 'Mon 16 Nov', expires: '2026-12-31', body: 'Refunds over $500 now need a manager approval in the ticket. Use the updated "Refund policy" macro. Details in Team Docs › Support › Refund runbook.',
    seen: SUPPORT, acked: ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Omar Faruk'] }),
  ann({ id: 'a2', status: 'published', title: 'Acme Pay payout delay: use the "Payout ETA" macro', target: 'Shift', value: 'Evening, Night', urgent: true,
    by: 'Rafi Hasan', when: 'Today 10:15', expires: '2026-11-20', body: 'EUR payouts for 12–13 Nov are delayed by the bank. Don\'t promise a date. Tracked on card PAY-257. Shown at the start of each shift.',
    seen: ['Mina Roy', 'Nadia Islam'], acked: ['Mina Roy'] }),
  ann({ id: 'a3', status: 'published', title: 'Release 2.4.2 ships Thursday 19 Nov', target: 'Organization', value: 'Everyone', ack: false,
    by: 'Lena Kraus', when: 'Fri 13 Nov', expires: '2026-11-20', body: 'Safari 17 login fix, CSV export with custom fields and bulk assign for requests. Linked requests close when the cards move to Deployed. Release notes go to the portal changelog on Thursday.',
    seen: ['Rafi Hasan', 'Arif Sarkar', 'Kai Chen', 'Sara Ali', 'Tanvir Ahmed', 'Omar Faruk', 'Jay Das'] }),
  ann({ id: 'a4', status: 'scheduled', title: 'Holiday cover sign-up opens', target: 'Organization', value: 'Everyone',
    by: 'Arif Sarkar', when: 'Mon 23 Nov 09:00', publishAt: '2026-11-23T09:00', expires: '2026-12-04', body: 'Pick your December cover days in the schedule by 4 Dec.' }),
  ann({ id: 'a5', status: 'draft', title: 'Night shift: second backlog check at 04:30', target: 'Shift', value: 'Night',
    by: 'Rafi Hasan', when: 'Edited Mon 16 Nov', expires: '', body: 'From Mon 23 Nov the night shift adds a second backlog check at 04:30, on top of 02:00, so the Morning shift starts with fewer queued Acme Pay threads.' }),
])
export const useAnnouncements = () => useStore(announceStore)[0]
const patchAnn = (id, fn) => announceStore.set((xs) => xs.map((x) => (x.id === id ? { ...x, ...(typeof fn === 'function' ? fn(x) : fn) } : x)))
const add = (list, name) => (list.includes(name) ? list : [...list, name])
/** I acknowledged it (Home and Team › Announcements show the same state). */
export const acknowledge = (id, on = true) => patchAnn(id, (x) => ({ acked: on ? add(x.acked, ME.name) : x.acked.filter((n) => n !== ME.name), seen: add(x.seen, ME.name) }))
export const markSeen = (id) => { const a = announceStore.get().find((x) => x.id === id); if (a && a.status === 'published' && a.audienceList.includes(ME.name) && !a.seen.includes(ME.name)) patchAnn(id, { seen: add(a.seen, ME.name) }) }
/** "Fri 20 Nov" from an ISO date, "No expiry" when empty. */
export const expiresLabel = (iso) => (iso ? dayLabel(iso) : 'No expiry')
export const publishLabel = (at) => (at ? `${dayLabel(at.slice(0, 10))} ${at.slice(11, 16)}` : '')
let annSeq = 20
/** Create or update from the compose form. status: 'published' | 'scheduled' | 'draft'. Returns the id. */
export function saveAnnouncement(form, status, id) {
  const fields = {
    status, title: form.title.trim() || 'Untitled announcement', body: form.body, target: form.target, value: form.value,
    audience: audienceLabel(form.target, form.value), audienceList: pickAudience(form.target, form.value),
    pinned: form.pin, urgent: form.urgent, ack: form.ack, expires: form.expires, publishAt: status === 'scheduled' ? form.publishAt : undefined,
    when: status === 'published' ? `Today ${DEMO.time}` : status === 'scheduled' ? publishLabel(form.publishAt) : 'Edited today',
  }
  if (id) { patchAnn(id, (x) => ({ ...fields, when: status === 'published' && x.status === 'published' ? x.when : fields.when })); return id }
  const a = { id: `a${++annSeq}`, by: ME.name, seen: [], acked: [], ...fields }
  announceStore.set((xs) => [a, ...xs])
  return a.id
}
export const setAnnouncementStatus = (id, status) => patchAnn(id, { status, when: status === 'published' ? `Today ${DEMO.time}` : 'Edited today' })
/** Remove and return a function that puts everything back. */
export function removeAnnouncement(id) {
  const before = announceStore.get()
  announceStore.set((xs) => xs.filter((x) => x.id !== id))
  return () => announceStore.set(before)
}
export const restoreAnnouncements = (list) => announceStore.set(list)
/** Published announcements that reach me and need my acknowledgement, the ones still open first. */
export const myAnnouncements = (list) => list.filter((a) => a.status === 'published' && a.ack && a.audienceList.includes(ME.name))
  .sort((a, b) => Number(a.acked.includes(ME.name)) - Number(b.acked.includes(ME.name)))

/* ---------------- Onboarding ---------------- */
// A step: { id, label, who, done, due (ISO), taskId? }. `who` is a person, 'New member', 'Buddy' or 'IT' in templates.
// Template items are [label, who, day?]: `day` is days from the start date (negative = before day 1); without it the
// phase default applies. A template's `remind` is when assignees get reminded before a step is due (BambooHR).
export const PHASE_DAY = { 'Before day 1': -2, 'Week 1': 4, 'First month': 25 }
export const REMIND_BEFORE = ['No reminder', '1 day before', '2 days before', '1 week before']
export const stepDay = (phase, label, day) => (day ?? (/30-day check-in/i.test(label) ? 30 : PHASE_DAY[phase] ?? 0))
const isoPlus = (iso, n) => isoOf(addDays(dateOf(iso), n))
/** Bucket and label for a task due on an ISO date, from the demo clock. */
function dueFields(iso) {
  const days = Math.round((dateOf(iso) - dateOf(DEMO.dateKey)) / 864e5)
  return { dueDate: iso, due: days === 0 ? 'Today' : dayLabel(iso), bucket: days < 0 ? 'overdue' : days === 0 ? 'today' : days <= 7 ? 'upcoming' : 'later' }
}
export const templatesStore = createStore([
  { id: 't1', name: 'Support agent', used: 4, owner: 'Rafi Hasan', role: 'Support agent', remind: '1 day before', phases: [
    { name: 'Before day 1', items: [['Create EzyDesk account and role', 'Arif Sarkar'], ['Add to the shift and its chat room', 'Rafi Hasan'], ['Laptop and staff tracker installed', 'IT']] },
    { name: 'Week 1', items: [['Read the Support handbook (Team Docs)', 'New member'], ['Shadow your buddy on 3 shifts', 'Buddy'], ['Learn macros: Payout ETA, Refund policy', 'New member'], ['First 10 chats with review', 'Buddy']] },
    { name: 'First month', items: [['Acme CRM product training', 'Lena Kraus'], ['Handle chats solo', 'New member'], ['30-day check-in', 'Rafi Hasan']] },
  ] },
  { id: 't2', name: 'Developer', used: 3, owner: 'Arif Sarkar', role: 'Developer', remind: '1 day before', phases: [
    { name: 'Before day 1', items: [['Create EzyDesk account and role', 'Arif Sarkar'], ['GitHub access to the web-app repo', 'Kai Chen'], ['Laptop and staff tracker installed', 'IT']] },
    { name: 'Week 1', items: [['Local setup and first pull request', 'New member'], ['Read the Release checklist (Team Docs)', 'New member'], ['Join the on-call rotation as a shadow', 'Buddy']] },
    { name: 'First month', items: [['Fix one customer-linked bug end to end', 'New member'], ['30-day check-in', 'Arif Sarkar']] },
  ] },
  { id: 't3', name: 'Sales', used: 1, owner: 'Sara Ali', role: 'Sales', remind: '2 days before', phases: [
    { name: 'Before day 1', items: [['Create EzyDesk account and role', 'Arif Sarkar'], ['Laptop and staff tracker installed', 'IT']] },
    { name: 'Week 1', items: [['Watch two recorded product demos', 'New member'], ['Learn the deal stages in Customers › Deals', 'Buddy'], ['Sit in on three live demos', 'Buddy']] },
    { name: 'First month', items: [['Run a demo with your buddy listening', 'New member'], ['30-day check-in', 'Sara Ali']] },
  ] },
])
let stepSeq = 0
const step = (label, who, done = false) => ({ id: `st${++stepSeq}`, label, who, done })
/** Give every step a due date from the start date and its phase. */
const withDue = (o) => ({ ...o, phases: o.phases.map((ph) => ({ ...ph, items: ph.items.map((s) => (s.due ? s : { ...s, due: isoPlus(o.startIso, stepDay(ph.name, s.label)) })) })) })
export const onboardStore = createStore([
  { id: 'nadia', name: 'Nadia Islam', role: 'Support agent · Night shift', start: 'Started Mon 16 Nov', startIso: '2026-11-16', remind: '1 day before', buddy: 'Mina Roy', template: 'Support agent', status: 'active',
    phases: [
      { name: 'Before day 1', items: [step('Create EzyDesk account and role', 'Arif Sarkar', true), step('Add to Night shift and #night-shift', 'Rafi Hasan', true), step('Laptop and staff tracker installed', 'IT', true)] },
      { name: 'Week 1', items: [step('Read the Support handbook (Team Docs)', 'Nadia Islam', true), step('Shadow Mina on 3 night shifts', 'Mina Roy'), step('Learn macros: Payout ETA, Refund policy', 'Nadia Islam'), step('First 10 chats with review', 'Mina Roy')] },
      { name: 'First month', items: [step('Acme CRM product training', 'Lena Kraus'), step('Handle Acme CRM chats solo on Night', 'Nadia Islam'), { ...step('30-day check-in', 'Rafi Hasan'), taskId: 'ob-nadia-checkin' }] },
    ] },
  { id: 'leo', name: 'Leo Martin', role: 'Developer · Web App', start: 'Starts Tue 1 Dec', startIso: '2026-12-01', remind: '1 day before', buddy: 'Kai Chen', template: 'Developer', status: 'active',
    phases: [
      { name: 'Before day 1', items: [step('Create EzyDesk account and role', 'Arif Sarkar', true), step('GitHub access to the web-app repo', 'Kai Chen'), step('Laptop and staff tracker installed', 'IT')] },
      { name: 'Week 1', items: [step('Local setup and first pull request', 'Leo Martin'), step('Join the on-call rotation as a shadow', 'Kai Chen')] },
    ] },
].map(withDue))
export const onboardHref = (id) => `/team/onboarding?id=${id}`
const isMember = (name) => TEAM.some((p) => p.name === name)
const taskFor = (o, s) => addTask({
  id: `ob-${o.id}-${s.id}`, title: `${s.label} · ${o.name}`, type: 'shift', est: 20,
  ...(s.due ? dueFields(s.due) : { bucket: 'upcoming', due: o.start.replace(/^Starts? /, '') }),
  remind: o.remind && o.remind !== 'No reminder' ? o.remind : null,
  source: `Onboarding · ${o.name}`, href: onboardHref(o.id), linkLabel: `${o.name} · ${o.template} checklist`, assignee: s.who, assignedBy: ME.name,
}).id
// The viewer's own open step from the seed is already a task in My work.
if (!getTasks().some((t) => t.id === 'ob-nadia-checkin')) {
  addTask({ id: 'ob-nadia-checkin', title: '30-day check-in · Nadia Islam', type: 'shift', bucket: 'later', due: 'Wed 16 Dec', dueDate: '2026-12-16', remind: '1 day before', est: 30,
    source: 'Onboarding · Nadia Islam', href: onboardHref('nadia'), linkLabel: 'Nadia Islam · Support agent checklist', assignee: ME.name, assignedBy: ME.name, createdAt: '2026-11-16T09:15' })
}
/** Start an onboarding from a template. Every step with a teammate as assignee becomes a task in their My work. */
export function startOnboarding({ name, template, start, buddy, role }) {
  const tpl = templatesStore.get().find((t) => t.name === template) ?? templatesStore.get()[0]
  const d = dateOf(start)
  const o = {
    id: `o${Date.now()}`, name, role: role ?? tpl.role, buddy, template: tpl.name, status: 'active', startIso: start, remind: tpl.remind ?? '1 day before',
    start: `${d <= DEMO.date ? 'Started' : 'Starts'} ${dayLabel(start)}`,
  }
  o.phases = tpl.phases.map((ph) => ({ name: ph.name, items: ph.items.map(([label, who, day]) => {
    const s = { ...step(label, who === 'Buddy' ? buddy : who === 'New member' ? name : who), due: isoPlus(start, stepDay(ph.name, label, day)) }
    return isMember(s.who) ? { ...s, taskId: taskFor(o, s) } : s
  }) }))
  templatesStore.set((ts) => ts.map((t) => (t.id === tpl.id ? { ...t, used: t.used + 1 } : t)))
  onboardStore.set((xs) => [...xs, o])
  return o
}
const mapSteps = (o, fn) => ({ ...o, phases: o.phases.map((ph) => ({ ...ph, items: ph.items.map((s) => fn(s, ph)).filter(Boolean) })) })
const patchOnb = (id, fn) => onboardStore.set((xs) => xs.map((o) => (o.id === id ? fn(o) : o)))
export function setStepDone(oid, sid, done) {
  const s = onboardStore.get().find((o) => o.id === oid)?.phases.flatMap((p) => p.items).find((x) => x.id === sid)
  if (s?.taskId) setTaskDone(s.taskId, done)
  patchOnb(oid, (o) => mapSteps(o, (x) => (x.id === sid ? { ...x, done } : x)))
}
export function addStep(oid, phase, label, who, due) {
  patchOnb(oid, (o) => ({ ...o, phases: o.phases.map((ph) => {
    if (ph.name !== phase) return ph
    const s = { ...step(label, who), due: due || isoPlus(o.startIso ?? DEMO.dateKey, stepDay(phase, label)) }
    return { ...ph, items: [...ph.items, isMember(who) ? { ...s, taskId: taskFor(o, s) } : s] }
  }) }))
}
export const editStep = (oid, sid, label, who, due) => patchOnb(oid, (o) => mapSteps(o, (x) => {
  if (x.id !== sid) return x
  const d = due || x.due
  if (x.taskId && isMember(who)) updateTask(x.taskId, { title: `${label} · ${o.name}`, assignee: who, ...(d ? dueFields(d) : {}) })
  return { ...x, label, who, due: d }
}))
export function removeStep(oid, sid) {
  const before = onboardStore.get()
  const s = before.find((o) => o.id === oid)?.phases.flatMap((p) => p.items).find((x) => x.id === sid)
  const gone = s?.taskId ? removeTask(s.taskId) : null
  patchOnb(oid, (o) => mapSteps(o, (x) => (x.id === sid ? null : x)))
  return { before, gone }
}
/** status: 'active' | 'finished' | 'archived' */
export const setOnboardingStatus = (id, status) => patchOnb(id, (o) => ({ ...o, status }))

/* ---------------- Goals ---------------- */
export const goalsStore = createStore({
  'Q4 2026': [
    {
      id: 'g1', title: 'Fast answers on every shift', owner: 'Rafi Hasan', team: 'Customer Support', status: 'risk', progressFrom: 'krs', every: 'weekly',
      updates: [{ by: 'Rafi Hasan', date: '2026-11-13', status: 'risk', text: 'Night first reply is still above 4 min. Nadia starts shadowing Mina on Monday.' }],
      krs: [
        { t: 'First reply under 3 min on all shifts', cur: 'Morning 1m 55s · Evening 2m 40s · Night 4m 10s', p: 66, status: 'risk' },
        { t: 'CSAT at or above 94%', cur: '94.2%', p: 100, status: 'on' },
        { t: 'Backlog at shift end under 5 threads', cur: 'Avg 4.7', p: 90, status: 'on' },
      ],
      links: [['ticket', '#1040', 'Refund not received after 10 days · SLA breached', 'Open'], ['card', 'WEB-259', 'Customers report slow inbox load on large accounts', 'Backlog']],
    },
    {
      id: 'g5', title: 'Night shift first reply under 4 min', owner: 'Mina Roy', team: 'Customer Support', status: 'risk', parent: 'g1', progressFrom: 'krs', every: 'off', updates: [],
      krs: [{ t: 'Night first reply under 4 min', cur: '4m 10s', p: 60, status: 'risk' }, { t: 'Nadia handles chats solo on Night', cur: 'Shadowing, week 1', p: 25, status: 'on' }],
      links: [],
    },
    {
      id: 'g2', title: 'Ship Acme Pay payouts v2', owner: 'Lena Kraus', team: 'Engineering', status: 'on', progressFrom: 'krs', every: 'biweekly',
      updates: [{ by: 'Lena Kraus', date: '2026-11-06', status: 'on', text: 'Milestone 6 of 8 done. One P1 bug left before release.' }],
      krs: [
        { t: 'Payouts API v2 live for all clients', cur: '6 of 8 milestones', p: 75, status: 'on' },
        { t: 'Zero P1 bugs open at release', cur: '1 open', p: 50, status: 'risk' },
        { t: 'Payout questions in chat down 40%', cur: 'Down 18%', p: 45, status: 'on' },
      ],
      links: [['card', 'PAY-257', 'Payouts delayed for EUR accounts', 'Investigating'], ['card', 'WEB-232', 'Webhook retries returning 502', 'In progress'], ['ticket', '#1029', 'Payout schedule for Japan accounts · Yuki Tanaka', 'Pending customer']],
    },
    {
      id: 'g3', title: 'Turn more Acme CRM trials into clients', owner: 'Sara Ali', team: 'Sales', status: 'behind', progressFrom: 'krs', every: 'weekly',
      updates: [{ by: 'Sara Ali', date: '2026-11-13', status: 'behind', text: 'Trial to paid at 16%. Demo invites go out on day 2 of the trial from next week.' }],
      krs: [
        { t: 'Trial to paid at 22%', cur: '16%', p: 72, status: 'behind' },
        { t: 'Book a demo with 60% of trials', cur: '41%', p: 68, status: 'risk' },
      ],
      links: [['ticket', '#1038', "Can't invite teammates to workspace · Priya Mehta (trial)", 'Open']],
    },
  ],
  'Q3 2026': [
    {
      id: 'g4', title: 'Launch the Night shift', owner: 'Rafi Hasan', team: 'Customer Support', status: 'done',
      krs: [{ t: 'Night shift covers Acme CRM 22:00–06:00', cur: 'Live since 1 Aug', p: 100, status: 'done' }, { t: 'Night CSAT at or above 90%', cur: '91%', p: 100, status: 'done' }],
      links: [['doc', 'Docs', 'Shift handover guide', 'Done']],
    },
  ],
})
export const patchGoal = (id, fn) => goalsStore.set((all) => Object.fromEntries(Object.entries(all).map(([q, list]) => [q, list.map((g) => (g.id === id ? fn(g) : g))])))

/* Goal progress and status updates (Asana Goals).
 *   progressFrom: 'krs' (average of key results) | 'subgoals' (average of sub-goals) | 'links' (share of linked work done)
 *   parent: the goal this one rolls up into. every: how often the owner posts a status update; the next one is a
 *   task in the owner's My work, due on a Friday, with a reminder the day before. */
export const CADENCES = [['weekly', 'Weekly on Friday', 7], ['biweekly', 'Every 2 weeks', 14], ['monthly', 'Every 4 weeks', 28], ['off', 'No reminders', 0]]
const fridayOnOrAfter = (iso) => { const d = dateOf(iso); return isoOf(addDays(d, (5 - d.getDay() + 7) % 7)) }
export const nextUpdateDue = (g) => {
  const c = CADENCES.find(([id]) => id === (g.every ?? 'off'))
  if (!c || !c[2]) return null
  const last = g.updates?.[0]?.date ?? DEMO.dateKey
  return fridayOnOrAfter(isoPlus(last, c[2] - 3))
}
const updateTaskId = (g) => `goal-${g.id}-update`
function scheduleUpdateTask(g) {
  const id = updateTaskId(g)
  const due = nextUpdateDue(g)
  const existing = getTasks().find((t) => t.id === id)
  if (!due || !isMember(g.owner)) { if (existing && !existing.done) removeTask(id); return }
  const fields = { title: `Post a status update: ${g.title}`, ...dueFields(due), remind: '1 day before', assignee: g.owner }
  if (existing) updateTask(id, { ...fields, done: false, doneAt: null })
  else addTask({ id, type: 'task', est: 10, source: `Goals · ${CADENCES.find(([c]) => c === g.every)?.[1]}`, href: `/team/goals?goal=${g.id}`, linkLabel: g.title, assignedBy: null, createdBy: null, ...fields })
}
export function setGoalCadence(id, every) {
  patchGoal(id, (g) => ({ ...g, every }))
  const g = Object.values(goalsStore.get()).flat().find((x) => x.id === id)
  scheduleUpdateTask(g)
}
/** Post a status update: sets the goal's status, completes the reminder task and schedules the next one. */
export function postGoalUpdate(id, { status, text }) {
  const before = goalsStore.get()
  const doneTask = getTasks().find((t) => t.id === `goal-${id}-update`)
  patchGoal(id, (g) => ({ ...g, status, updates: [{ by: ME.name, date: DEMO.dateKey, status, text: text.trim() }, ...(g.updates ?? [])] }))
  const g = Object.values(goalsStore.get()).flat().find((x) => x.id === id)
  scheduleUpdateTask(g)
  return () => { goalsStore.set(before); if (doneTask) updateTask(doneTask.id, doneTask); scheduleUpdateTask(Object.values(before).flat().find((x) => x.id === id)) }
}
// Seeded goals with a cadence already have their next update in the owner's My work.
for (const g of Object.values(goalsStore.get()).flat()) if (g.every && g.every !== 'off' && g.status !== 'done') scheduleUpdateTask(g)

/* ---------------- Offers and open shifts (Deputy / When I Work / Teams Shifts) ----------------
 * kind 'offer': a member gives a shift away without taking one back. kind 'open': a manager posts a shift
 * nobody has yet. Qualified teammates take it; a manager approves unless swapSettings.requireApproval is off.
 * status: 'open' → 'claimed' (waiting for approval) → 'approved' | 'declined'. */
export const swapSettingsStore = createStore({ requireApproval: true })
export const useSwapSettings = () => useStore(swapSettingsStore)[0]
export const offerStore = createStore([
  { id: 'of1', kind: 'offer', from: 'Omar Faruk', team: 'Support', date: '2026-11-25', shift: 'E', reason: 'Evening class on Wednesday.', posted: 'Today 09:20', status: 'open' },
  { id: 'of2', kind: 'open', from: null, postedBy: 'Arif Sarkar', team: 'Support', date: '2026-11-28', shift: 'E', reason: 'Weekend cover: two people per shift.', posted: 'Today 08:50', status: 'claimed', claimedBy: 'Tanvir Ahmed', claimed: 'Today 09:05' },
  { id: 'of3', kind: 'open', from: null, postedBy: 'Arif Sarkar', team: 'Support', date: '2026-11-29', shift: 'E', reason: 'Weekend cover: two people per shift.', posted: 'Today 08:50', status: 'open' },
])
export const useOffers = () => useStore(offerStore)[0]
const SPAN = (code) => { const t = SHIFT_TYPES[code]; if (!t || t.rotating) return null; return [t.start, t.end < t.start ? t.end + 24 : t.end] }
const overlaps = (a, b) => { const x = SPAN(a), y = SPAN(b); return !!x && !!y && x[0] < y[1] && y[0] < x[1] }
/** Why this person cannot take the shift, or null when they can. */
export function cannotTake(name, o, grid = null) {
  const p = TEAM.find((x) => x.name === name)
  if (!p || p.team !== o.team) return `Only the ${o.team} team`
  if (o.from === name) return 'Your own offer'
  if (onLeave(name, o.date)) return 'On leave that day'
  const day = grid ? grid[name]?.[dow(o.date)] ?? [] : shiftsOn(name, o.date)
  if (day.includes(o.shift)) return 'Already on this shift'
  if (day.some((c) => overlaps(c, o.shift))) return 'Clashes with another shift'
  return null
}
/** Teammates who could take it. */
export const whoCanTake = (o) => TEAM.filter((p) => !cannotTake(p.name, o)).map((p) => p.name)
let offerSeq = 10
/** Give away one of my shifts, or (as a manager) post an open shift. */
export function postOffer({ kind, date, shift, reason }) {
  const o = { id: `of${++offerSeq}`, kind, from: kind === 'offer' ? ME.name : null, postedBy: ME.name, mine: true,
    team: TEAM.find((p) => p.name === ME.name)?.team ?? 'Support', date, shift, reason: reason.trim() || (kind === 'open' ? 'Coverage gap.' : 'No reason given.'), posted: `Today ${DEMO.time}`, status: 'open' }
  offerStore.set((xs) => [o, ...xs])
  return o
}
const patchOffer = (id, p) => offerStore.set((xs) => xs.map((x) => (x.id === id ? { ...x, ...(typeof p === 'function' ? p(x) : p) } : x)))
/** Take an offer or open shift. Without required approval it is final at once. Returns a function that undoes it. */
export function takeShift(id, name = ME.name) {
  const before = offerStore.get()
  const direct = !swapSettingsStore.get().requireApproval
  patchOffer(id, { claimedBy: name, claimed: `Today ${DEMO.time}`, status: direct ? 'approved' : 'claimed', decidedBy: direct ? 'No approval needed' : undefined, decided: direct ? 'Today' : undefined })
  return () => offerStore.set(before)
}
export const decideOffer = (id, status, reason = '') => patchOffer(id, (x) => ({
  status, decidedBy: status === 'claimed' ? undefined : ME.name, decided: status === 'claimed' ? undefined : 'Today', declineReason: status === 'declined' ? reason : undefined,
}))
export function withdrawOffer(id) {
  const before = offerStore.get()
  offerStore.set((xs) => xs.filter((x) => x.id !== id))
  return () => offerStore.set(before)
}

/* ---------------- Schedule templates ----------------
 * A template is a whole week: { [name]: [7 × [codes]] }. Applying one writes it as draft edits on a week. */
const cloneGrid = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.map((c) => [...c])]))
const skeleton = () => {
  const g = cloneGrid(SCHEDULE)
  const keep = { M: ['Rafi Hasan', 'Sara Ali', 'Leila Noor'], E: ['Tanvir Ahmed', 'Jay Das'], N: ['Mina Roy'] }
  for (const name of Object.keys(g)) g[name] = g[name].map((c) => c.filter((x) => x === 'O' || keep[x]?.includes(name)))
  return g
}
const engRotation = () => {
  const g = cloneGrid(SCHEDULE)
  const on = ['Kai Chen', 'Kai Chen', 'Kai Chen', 'Lena Kraus', 'Lena Kraus', 'Lena Kraus', 'Lena Kraus']
  for (const name of ['Kai Chen', 'Lena Kraus']) g[name] = g[name].map((c, i) => [...c.filter((x) => x !== 'O'), ...(on[i] === name ? ['O'] : [])])
  return g
}
export const rotaTemplatesStore = createStore([
  { id: 'rt1', name: 'Support 3-shift week', by: 'Arif Sarkar', grid: cloneGrid(SCHEDULE) },
  { id: 'rt2', name: 'Engineering + on-call rotation', by: 'Kai Chen', grid: engRotation() },
  { id: 'rt3', name: 'Holiday skeleton crew', by: 'Arif Sarkar', grid: skeleton() },
])
export const useRotaTemplates = () => useStore(rotaTemplatesStore)[0]
export function saveRotaTemplate(name, grid) {
  const t = { id: `rt${Date.now()}`, name: name.trim(), by: ME.name, grid: cloneGrid(grid) }
  rotaTemplatesStore.set((ts) => [...ts, t])
  return t
}
/** Write a template onto a week as draft edits. Returns the number of cells that changed. */
export function applyRotaTemplate(offset, tpl) {
  const cur = gridFor(offset)
  const edits = {}
  for (const [name, days] of Object.entries(tpl.grid)) days.forEach((codes, i) => {
    if (!cur[name]) return
    const same = codes.length === cur[name][i].length && codes.every((c) => cur[name][i].includes(c))
    if (!same) edits[`${name}-${i}`] = [...codes]
  })
  const n = Object.keys(edits).length
  setWeek(offset, (w) => ({ edits: { ...w.edits, ...edits }, changes: w.changes + n, copied: true, published: n === 0 && w.published }))
  return n
}
/** Move one shift from a cell to another (drag on the grid). */
export function moveShift(offset, from, to, code) {
  if (from.name === to.name && from.day === to.day) return false
  const g = gridFor(offset)
  if (g[to.name][to.day].includes(code)) return false
  setWeek(offset, (w) => ({
    edits: { ...w.edits, [`${from.name}-${from.day}`]: g[from.name][from.day].filter((c) => c !== code), [`${to.name}-${to.day}`]: [...g[to.name][to.day], code] },
    changes: w.changes + 1, published: false, copied: true,
  }))
  return true
}

/* ---------------- Plan with AI: build a week from demand ----------------
 * Chats per shift from the last 4 weeks, turned into people needed (Mon … Sun). */
export const DEMAND = { M: [4, 4, 4, 3, 3, 0, 0], E: [3, 3, 2, 2, 2, 1, 1], N: [1, 1, 1, 1, 1, 0, 1] }
const DAY_WORDS = [/\bmon(day)?\b/, /\btue(s|sday)?\b/, /\bwed(nesday)?\b/, /\bthu(rs|rsday)?\b/, /\bfri(day)?\b/, /\bsat(urday)?\b/, /\bsun(day)?\b/]
const SHIFT_WORDS = { M: /morning/, E: /evening/, N: /night/ }
/**
 * Draft a week. opts: { prompt, workload, demand, fair, respect }.
 * workload: people with fewer open tasks are picked first. demand: people needed from chat volume (else the minimum).
 * fair: spread nights and weekends. respect: approved and pending leave keep people off.
 * Returns { edits, lines } — edits only for cells that change.
 */
export function planWeek(offset, opts) {
  const text = (opts.prompt ?? '').toLowerCase()
  const maxShifts = Number(text.match(/(\d+)\s*shifts?/)?.[1]) || 5
  const forced = {}
  for (const part of text.split(/[.,;\n]/)) {
    DAY_WORDS.forEach((re, d) => { if (re.test(part)) for (const [c, sw] of Object.entries(SHIFT_WORDS)) if (sw.test(part)) forced[`${c}${d}`] = 1 })
  }
  const start = weekStart(offset)
  const iso = (d) => isoOf(addDays(start, d))
  const base = gridFor(offset)
  const g = cloneGrid(base)
  const leave = leaveStore.get()
  const away = (n, d) => opts.respect && leave.some((l) => l.name === n && l.status !== 'declined' && l.from <= iso(d) && iso(d) <= l.to)
  const need = (c, d) => Math.max(opts.demand ? DEMAND[c][d] : COVERAGE_MIN[c][d], forced[`${c}${d}`] ?? 0)
  const staffed = (c, d) => Object.keys(g).filter((n) => g[n][d].includes(c) && !away(n, d))
  const count = (n) => g[n].filter((x) => x.some((s) => s !== 'O')).length
  const heavy = (n) => g[n].reduce((s, x, i) => s + (x.includes('N') ? 1 : 0) + (i >= 5 && x.length ? 1 : 0), 0)
  const tasks = getTasks()
  const load = (n) => tasks.filter((t) => t.assignee === n && !t.done).length
  const usual = (c) => PEOPLE.filter((p) => p.shift === SHIFT_TYPES[c]?.name).map((p) => p.name)
  const lbl = (d) => dayLabel(iso(d))
  const nm = (c) => SHIFT_TYPES[c]?.name ?? c
  const lines = []
  const removable = (n, c, d) => away(n, d) || staffed(c, d).length > need(c, d)
  const dropOne = (n) => {
    for (let d = 6; d >= 0; d--) for (const c of g[n][d]) if (c !== 'O' && removable(n, c, d)) { g[n][d] = g[n][d].filter((x) => x !== c); return { d, c } }
    return null
  }
  // 1. Nobody over the limit. People on leave lose those shifts first.
  for (const n of Object.keys(g)) {
    if (opts.respect) for (let d = 0; d < 7; d++) if (away(n, d) && g[n][d].some((c) => c !== 'O')) {
      const c = g[n][d].find((x) => x !== 'O'); g[n][d] = g[n][d].filter((x) => x !== c)
      lines.push(`${n} off ${lbl(d)} ${nm(c)}: leave requested`)
    }
    while (count(n) > maxShifts) {
      const r = dropOne(n); if (!r) break
      lines.push(`${n} off ${lbl(r.d)} ${nm(r.c)}: over ${maxShifts} shifts`)
    }
  }
  // 2. Fill every shift up to what it needs, moving a shift when the best person is already at the limit.
  for (let d = 0; d < 7; d++) for (const c of ['M', 'E', 'N']) {
    let guard = 0
    while (staffed(c, d).length < need(c, d) && guard++ < 6) {
      const pool = usual(c).filter((n) => !g[n][d].length && !away(n, d))
      const rank = (n) => [count(n) >= maxShifts ? 1 : 0, opts.fair ? heavy(n) : 0, opts.workload ? load(n) : 0, count(n)]
      pool.sort((a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0 })
      const pick = pool[0]
      if (!pick) { lines.push(`${lbl(d)} ${nm(c)} still needs ${need(c, d) - staffed(c, d).length} more: nobody free`); break }
      if (count(pick) >= maxShifts) {
        const r = dropOne(pick)
        if (!r) { lines.push(`${lbl(d)} ${nm(c)} still needs a person: everyone free is at ${maxShifts} shifts`); break }
        g[pick][d] = [...g[pick][d], c]
        lines.push(`${pick} moves from ${lbl(r.d)} ${nm(r.c)} to ${lbl(d)} ${nm(c)}`)
      } else {
        g[pick][d] = [...g[pick][d], c]
        lines.push(`${pick} added to ${lbl(d)} ${nm(c)}${opts.demand && DEMAND[c][d] > COVERAGE_MIN[c][d] ? ': busy day' : ''}`)
      }
    }
  }
  const edits = {}
  for (const n of Object.keys(g)) g[n].forEach((codes, i) => {
    const same = codes.length === base[n][i].length && codes.every((x) => base[n][i].includes(x))
    if (!same) edits[`${n}-${i}`] = codes
  })
  return { edits, lines }
}

/* ---------------- Attendance: timesheets, settings ----------------
 * Monday's timesheets from the staff tracker (Tuesday is still running). `missing`: no clock-in was recorded;
 * "Use scheduled times" fills in the shift's hours. Worked minutes come from in/out. */
export const attendanceSettingsStore = createStore({ grace: 5, askReason: true, earlyFlag: 10 })
export const useAttendanceSettings = () => useStore(attendanceSettingsStore)[0]
const MON_TIMES = {
  'Rafi Hasan': ['08:55', '17:06'], 'Arif Sarkar': ['08:49', '17:20'], 'Sara Ali': ['08:58', '17:02'], 'Lena Kraus': ['09:01', '17:00'],
  'Kai Chen': ['08:57', '17:04'], 'Leila Noor': ['08:50', '17:00'], 'Joel Martin': ['08:59', '16:35', null, 'Dentist appointment, told Leila.'],
  'Tanvir Ahmed': ['13:56', '22:03'], 'Jay Das': ['14:12', '22:10', 'Bus broke down on the way.'], 'Ines Duarte': [null, null],
  'Mina Roy': ['21:55', '06:02'], 'Nadia Islam': ['22:08', '06:00', 'Power cut at home, joined from the office.'],
}
export const timesheetStore = createStore(Object.entries(MON_TIMES).map(([name, [inT, outT, lateWhy, earlyWhy]]) => ({
  id: `ts-${name}`, name, date: '2026-11-16', shift: SCHEDULE[name][0].find((c) => c !== 'O'), in: inT, out: outT,
  lateReason: lateWhy ?? null, earlyReason: earlyWhy ?? null, missing: !inT, status: 'pending',
})))
export const useTimesheets = () => useStore(timesheetStore)[0]
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
/** { late, early, worked, scheduled } in minutes for a timesheet row (night shifts end the next morning). */
export function sheetFacts(r) {
  const t = SHIFT_TYPES[r.shift]
  const s = t.start * 60, e = (t.end < t.start ? t.end + 24 : t.end) * 60
  if (!r.in) return { late: 0, early: 0, worked: 0, scheduled: e - s }
  const i = toMin(r.in), o0 = toMin(r.out)
  const o = o0 < i ? o0 + 1440 : o0
  return { late: Math.max(0, i - s), early: Math.max(0, e - o), worked: o - i, scheduled: e - s }
}
export const patchSheet = (id, p) => timesheetStore.set((xs) => xs.map((x) => (x.id === id ? { ...x, ...p } : x)))
/** Fill a missed clock-in with the scheduled hours. */
export function fillScheduledTimes(id) {
  const r = timesheetStore.get().find((x) => x.id === id)
  const t = SHIFT_TYPES[r.shift]
  const p = (h) => `${String(h % 24).padStart(2, '0')}:00`
  patchSheet(id, { in: p(t.start), out: p(t.end), imported: true, missing: false })
}

/* ---------------- Announcement settings ----------------
 * Who may require acknowledgement (Deputy: limit "require confirmation" by access level). */
export const ACK_LEVELS = ['Owners and admins', 'Managers and leads', 'Everyone who can post']
export const announceSettingsStore = createStore({ ackBy: 'Managers and leads' })
export const useAnnounceSettings = () => useStore(announceSettingsStore)[0]
const ADMINS = ['Arif Sarkar', 'Rafi Hasan', 'Lena Kraus'] // Acme: Arif owner; Rafi and Lena admins
/** Can this person require acknowledgement under the current setting? */
export function canRequireAck(name = ME.name, level = announceSettingsStore.get().ackBy) {
  if (level === 'Everyone who can post') return true
  if (ADMINS.includes(name)) return true
  return level === 'Managers and leads' && /manager|lead|head/i.test(TEAM.find((p) => p.name === name)?.role ?? '')
}
