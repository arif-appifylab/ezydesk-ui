// Task rules for Home (the store itself is src/data/tasks.js):
//   bucketOf(t)        Today / Upcoming / Later / Overdue follow the due date on their own (Asana My tasks)
//   completeTask(t)    ticks a task; a repeating task creates its next occurrence (Asana, Todoist)
//   parseQuick(text)   natural-language quick capture: "Call Yuki tomorrow 3pm p1 every week @Lena" (Todoist Quick Add)
//   pickRoundRobin()   the next teammate on shift who can take work (skips Away, In a meeting, Do not disturb)
import { setTaskDone, addTask, removeTask, claimTask, isTeam } from '../../data/tasks'
import { ME, TEAM } from '../../data/mock'
import { DEMO } from '../../data/clock'
import { getShifts } from '../../data/workspace'
import { isAssignable, statusOf } from '../../designs/d4/status'
import { toastUndo } from '../settings/toast'
import { dueParts, dueFromDate, REPEATS } from './TaskForm'
import { shiftsOn } from '../team/store'

const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const at = (key) => new Date(`${key}T00:00:00`)
const plus = (key, n) => { const d = at(key); d.setDate(d.getDate() + n); return iso(d) }

/* ---------- buckets follow the due date ---------- */
/** The list a task belongs in today. Tasks with a date move on their own; "Next week" and other loose dates keep their bucket. */
export function bucketOf(t) {
  if (t.done) return t.bucket
  const { date } = dueParts(t)
  if (!date) return t.bucket
  return dueFromDate(date).bucket
}

/* ---------- repeating tasks ---------- */
/** Next date after `key` for a repeat rule (REPEATS in TaskForm). */
export function nextDate(key, rule) {
  switch (rule) {
    case 'Every day': return plus(key, 1)
    case 'Every weekday': { let k = plus(key, 1); while ([0, 6].includes(at(k).getDay())) k = plus(k, 1); return k }
    case 'Every week': return plus(key, 7)
    case 'Every 2 weeks': return plus(key, 14)
    case 'Every month': { const d = at(key); d.setMonth(d.getMonth() + 1); return iso(d) }
    default: return null
  }
}
export const repeats = (t) => !!t.repeat && t.repeat !== REPEATS[0]

/** Tick a task. Claims a team task first; a repeating task gets its next occurrence. Shows one toast with Undo. */
export function completeTask(t) {
  if (isTeam(t.assignee)) claimTask(t.id)
  setTaskDone(t.id, true)
  let next = null
  if (repeats(t)) {
    const { date, time } = dueParts(t)
    const nd = nextDate(date || DEMO.dateKey, t.repeat)
    const { bucket, due } = dueFromDate(nd, time)
    const keep = ['title', 'type', 'source', 'href', 'linkLabel', 'priority', 'flag', 'est', 'note', 'remind', 'repeat', 'assignee', 'assignedBy', 'mode']
    next = addTask({ ...Object.fromEntries(keep.filter((k) => t[k] !== undefined).map((k) => [k, t[k]])), assignee: isTeam(t.assignee) ? ME.name : t.assignee, mode: undefined, dueDate: nd, dueTime: time || undefined, bucket, due, repeatOf: t.repeatOf ?? t.id })
  }
  toastUndo(next ? `Done · next one ${next.due}` : 'Moved to Done', () => { setTaskDone(t.id, false); if (next) removeTask(next.id) })
  return next
}


/* ---------- natural-language quick capture ---------- */
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const PRIO = { p1: 'Urgent', p2: 'High', p3: 'Normal', p4: 'Low' }
const REPEAT_WORDS = [
  [/\bevery ?day\b|\bdaily\b/i, 'Every day'], [/\bevery weekday\b|\bweekdays\b/i, 'Every weekday'],
  [/\bevery other week\b|\bevery 2 weeks\b|\bfortnightly\b/i, 'Every 2 weeks'], [/\bevery week\b|\bweekly\b/i, 'Every week'],
  [/\bevery month\b|\bmonthly\b/i, 'Every month'],
]

/** "Call Yuki tomorrow 3pm p1" → { title: 'Call Yuki', date: '2026-11-18', time: '15:00', priority: 'Urgent', repeat, assignee, chips } */
export function parseQuick(text) {
  let s = ` ${text} `
  const out = { date: null, time: null, priority: null, repeat: null, assignee: null, chips: [] }
  const take = (re, fn) => { const m = s.match(re); if (m) { fn(m); s = s.replace(m[0], ' ') } }
  REPEAT_WORDS.some(([re, r]) => { if (re.test(s)) { take(re, () => { out.repeat = r }); return true } return false })
  take(/\s(p[1-4])(?=\s)/i, (m) => { out.priority = PRIO[m[1].toLowerCase()] })
  take(/\s@([a-z]+)(?=\s)/i, (m) => {
    const p = TEAM.find((x) => x.name.split(' ')[0].toLowerCase() === m[1].toLowerCase())
    if (p) out.assignee = p.name
  })
  take(/\s(?:at\s)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)(?=\s)/i, (m) => {
    let h = Number(m[1]) % 12; if (m[3].toLowerCase() === 'pm') h += 12
    out.time = `${pad(h)}:${m[2] ?? '00'}`
  })
  if (!out.time) take(/\s(?:at\s)?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/, (m) => { out.time = `${pad(Number(m[1]))}:${m[2]}` })
  take(/\s(today|tonight)(?=\s)/i, () => { out.date = DEMO.dateKey })
  take(/\s(tomorrow|tmr)(?=\s)/i, () => { out.date = plus(DEMO.dateKey, 1) })
  take(/\snext week(?=\s)/i, () => { const k = plus(DEMO.dateKey, 7); out.date = plus(k, -((at(k).getDay() + 6) % 7)) })
  take(/\sin (\d{1,2}) days?(?=\s)/i, (m) => { out.date = plus(DEMO.dateKey, Number(m[1])) })
  take(/\s(?:on\s)?(?:next\s)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues?|wed|thu(?:rs?)?|fri|sat)(?=\s)/i, (m) => {
    const want = DAYS.findIndex((d) => d.startsWith(m[1].toLowerCase()))
    let k = plus(DEMO.dateKey, 1); while (at(k).getDay() !== want) k = plus(k, 1)
    out.date = k
  })
  take(/\s(\d{1,2})\s(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?=\s)/i, (m) => {
    out.date = `2026-${pad(MONTHS.indexOf(m[2].toLowerCase()) + 1)}-${pad(Number(m[1]))}`
    if (out.date < DEMO.dateKey) out.date = `2027${out.date.slice(4)}`
  })
  if (out.time && !out.date) out.date = DEMO.dateKey
  out.title = s.replace(/\s+/g, ' ').trim()
  if (out.date) { const d = dueFromDate(out.date, out.time ?? ''); out.bucket = d.bucket; out.due = d.due; out.chips.push(d.due) }
  if (out.priority) out.chips.push(out.priority)
  if (out.repeat) out.chips.push(out.repeat)
  if (out.assignee) out.chips.push(out.assignee === ME.name ? 'Me' : out.assignee)
  return out
}

/* ---------- round robin by shift and status ---------- */
const rr = {}
const shiftWindow = (code) => getShifts().find((s) => s.code === code && !s.rotating)
/**
 * The next teammate (not me) who works today and can take new work: people on shift now come first and must be
 * Online (Away, In a meeting and Do not disturb are skipped); people whose shift starts later today follow.
 * Returns { name, when } or null when nobody qualifies.
 */
export function pickRoundRobin(team) {
  const now = DEMO.minutes
  const rows = TEAM.filter((p) => p.team === team && p.name !== ME.name).map((p) => {
    const w = shiftsOn(p.name, DEMO.dateKey).map(shiftWindow).filter(Boolean)[0]
    if (!w) return null
    const start = w.start * 60, end = (w.end <= w.start ? w.end + 24 : w.end) * 60
    if (now >= start && now < end) return isAssignable(p.name) ? { name: p.name, when: 'on shift now', order: 0 } : null
    if (start > now) return { name: p.name, when: `on shift from ${pad(w.start)}:00`, order: 1, start }
    return null
  }).filter(Boolean).sort((a, b) => a.order - b.order || (a.start ?? 0) - (b.start ?? 0))
  if (!rows.length) return null
  rr[team] = ((rr[team] ?? -1) + 1) % rows.length
  return rows[rr[team]]
}
export { statusOf }
