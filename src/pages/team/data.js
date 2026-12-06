// Team and shifts mock data. Builds on src/data/mock.js (TEAM), src/data/clock.js (the one demo clock)
// and src/data/workspace.js (shift setup from Settings › Shifts).
// "Now" is Tue 17 Nov 2026, 10:40 (GMT+6, viewer's timezone).
import { TEAM } from '../../data/mock'
import { DEMO, span, minutesUntil } from '../../data/clock'
import { getShifts, shiftHours } from '../../data/workspace'

export const NOW = { day: DEMO.dayIndex, time: DEMO.time, minutes: DEMO.minutes }
export const WEEK = [
  { id: 0, short: 'Mon', date: '16' }, { id: 1, short: 'Tue', date: '17' }, { id: 2, short: 'Wed', date: '18' },
  { id: 3, short: 'Thu', date: '19' }, { id: 4, short: 'Fri', date: '20' }, { id: 5, short: 'Sat', date: '21' },
  { id: 6, short: 'Sun', date: '22' },
]
export const WEEK_START = new Date(2026, 10, 16) // Mon 16 Nov
const pad = (n) => String(n).padStart(2, '0')
export const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
export const weekStart = (offset = 0) => addDays(WEEK_START, offset * 7)
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** '2026-11-19' → 'Thu 19 Nov' */
export const dayLabel = (iso) => { const d = new Date(`${iso}T00:00:00`); return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}` }
/** 'Thu 19 Nov' or 'Tue 24 – Thu 26 Nov' */
export const rangeLabel = (from, to) => {
  if (from === to) return dayLabel(from)
  const a = new Date(`${from}T00:00:00`), b = new Date(`${to}T00:00:00`)
  return a.getMonth() === b.getMonth() ? `${DOW[a.getDay()]} ${a.getDate()} – ${dayLabel(to)}` : `${dayLabel(from)} – ${dayLabel(to)}`
}

/**
 * Shift types on the schedule, keyed by code (M, E, N, O). Built from Settings › Shifts (shiftsStore),
 * so a renamed shift or new hours show here too. Pass the live list from useShifts() in components.
 */
export function shiftTypes(shifts = getShifts()) {
  const out = {}
  for (const s of shifts) {
    if (!s.code) continue
    out[s.code] = {
      id: s.code, name: s.name, start: s.start, end: s.end, tone: s.tone, hours: s.rotating ? '24h' : shiftHours(s),
      lead: s.lead, min: s.min, products: s.products ?? [], backlog: s.backlog ?? [], rotating: !!s.rotating,
    }
  }
  return out
}
/** The types as they were when the app loaded. Components that should follow Settings use shiftTypes(useShifts()). */
export const SHIFT_TYPES = shiftTypes()

const EXTRA = {
  'Rafi Hasan': { dept: 'Customer Support', manager: 'Arif Sarkar', tz: 'Asia/Dhaka (GMT+6)', email: 'rafi@acme.com', skills: ['Acme CRM', 'Billing', 'Escalations'], teams: ['Support', 'Morning shift'], since: 'Mar 2023' },
  'Lena Kraus': { dept: 'Engineering', manager: 'Arif Sarkar', tz: 'Europe/Berlin (GMT+1)', email: 'lena@acme.com', skills: ['React', 'Payments API'], teams: ['Engineering', 'Web App'], since: 'Jan 2024' },
  'Tanvir Ahmed': { dept: 'Customer Support', manager: 'Rafi Hasan', tz: 'Asia/Dhaka (GMT+6)', email: 'tanvir@acme.com', skills: ['Acme Pay', 'Refunds'], teams: ['Support', 'Evening shift'], since: 'Aug 2024' },
  'Mina Roy': { dept: 'Customer Support', manager: 'Rafi Hasan', tz: 'Asia/Dhaka (GMT+6)', email: 'mina@acme.com', skills: ['Acme CRM', 'Onboarding calls'], teams: ['Support', 'Night shift'], since: 'Feb 2024' },
  'Arif Sarkar': { dept: 'Management', manager: '—', tz: 'Asia/Dhaka (GMT+6)', email: 'arif@acme.com', skills: ['Planning', 'Hiring'], teams: ['Management'], since: 'Jun 2021' },
  'Kai Chen': { dept: 'Engineering', manager: 'Arif Sarkar', tz: 'Asia/Dhaka (GMT+6)', email: 'kai@acme.com', skills: ['Node', 'Infra', 'On-call'], teams: ['Engineering', 'Mobile App'], since: 'Sep 2023' },
  'Sara Ali': { dept: 'Sales', manager: 'Arif Sarkar', tz: 'Asia/Dhaka (GMT+6)', email: 'sara@acme.com', skills: ['Demos', 'Acme Pay'], teams: ['Sales'], since: 'Apr 2024' },
  'Omar Faruk': { dept: 'Customer Support', manager: 'Rafi Hasan', tz: 'Asia/Dhaka (GMT+6)', email: 'omar@acme.com', skills: ['Acme Pay', 'Chargebacks'], teams: ['Support', 'Evening shift'], since: 'May 2025' },
  'Jay Das': { dept: 'Customer Support', manager: 'Rafi Hasan', tz: 'Asia/Dhaka (GMT+6)', email: 'jay@acme.com', skills: ['Acme CRM', 'Imports'], teams: ['Support', 'Evening shift'], since: 'Jul 2025' },
  'Leila Noor': { dept: 'Finance', manager: 'Arif Sarkar', tz: 'Asia/Dhaka (GMT+6)', email: 'leila@acme.com', skills: ['Invoices', 'Refund approvals', 'Stripe'], teams: ['Finance', 'Morning shift'], since: 'Feb 2023' },
  'Joel Martin': { dept: 'Finance', manager: 'Leila Noor', tz: 'Europe/London (GMT+0)', email: 'joel@acme.com', skills: ['Billing', 'Subscriptions', 'Chargebacks'], teams: ['Finance', 'Morning shift'], since: 'Oct 2024' },
  'Ines Duarte': { dept: 'Finance', manager: 'Leila Noor', tz: 'Europe/Lisbon (GMT+0)', email: 'ines@acme.com', skills: ['Payouts', 'Acme Pay', 'Reconciliation'], teams: ['Finance', 'Evening shift'], since: 'Mar 2025' },
  'Nadia Islam': { dept: 'Customer Support', manager: 'Rafi Hasan', tz: 'Asia/Dhaka (GMT+6)', email: 'nadia@acme.com', skills: ['Acme CRM'], teams: ['Support', 'Night shift'], since: 'Nov 2026' },
}
const FALLBACK = { dept: '—', manager: '—', tz: 'Asia/Dhaka (GMT+6)', email: '', skills: [], teams: [], since: '—' }

export const PEOPLE = TEAM.map((p) => ({ ...p, ...FALLBACK, ...EXTRA[p.name] }))

export const person = (name) => PEOPLE.find((p) => p.name === name)

// Week of 16 Nov. Each cell: list of shift codes ([] = off).
export const SCHEDULE = {
  'Rafi Hasan':   [['M'], ['M'], ['M'], ['M'], ['M'], [], []],
  'Arif Sarkar':  [['M'], ['M'], ['M'], ['M'], ['M'], [], []],
  'Sara Ali':     [['M'], ['M'], ['M'], ['M'], ['M'], [], []],
  'Lena Kraus':   [['M'], ['M'], ['E', 'O'], ['E'], ['M'], [], []],
  'Kai Chen':     [['M', 'O'], ['M', 'O'], ['M'], ['M'], ['M'], [], []],
  'Tanvir Ahmed': [['E'], ['E'], ['E'], ['E'], ['E'], [], []],
  'Jay Das':      [['E'], ['E'], ['E'], ['E'], [], ['E'], []],
  'Omar Faruk':   [[], [], ['E'], ['E'], ['E'], ['E'], ['E']],
  'Mina Roy':     [['N'], ['N'], ['N'], ['N'], ['N'], [], ['N']],
  'Nadia Islam':  [['N'], ['N'], ['N'], ['N'], ['N'], [], []],
  'Leila Noor':   [['M'], ['M'], ['M'], ['M'], ['M'], [], []],
  'Joel Martin':  [['M'], ['M'], ['M'], ['M'], ['M'], [], []],
  'Ines Duarte':  [['E'], ['E'], ['E'], ['E'], ['E'], [], []],
}
export const COVERAGE_MIN = { M: [3, 3, 3, 3, 3, 0, 0], E: [2, 2, 2, 2, 2, 1, 1], N: [1, 1, 1, 1, 1, 0, 1] } // Night does not run on Saturday

/** Who has the shift code on a day of the week of 16 Nov (0 = Mon). */
export const onShift = (code, day = DEMO.dayIndex, grid = SCHEDULE) => Object.keys(grid).filter((n) => grid[n][day]?.includes(code))
/** Who is on call on that day. */
export const onCall = (day = DEMO.dayIndex, grid = SCHEDULE) => onShift('O', day, grid)[0] ?? null

// Clock-ins from the staff tracker for today's Morning shift (Kai Chen 14 minutes late, with the reason he gave).
export const CLOCK_IN = {
  'Arif Sarkar': { clock: '08:50' }, 'Leila Noor': { clock: '08:52' }, 'Rafi Hasan': { clock: '08:56' }, 'Sara Ali': { clock: '08:58' },
  'Joel Martin': { clock: '08:59' }, 'Lena Kraus': { clock: '09:02' },
  // Asked at clock-in when more than the grace period late (Team › Attendance settings).
  'Kai Chen': { clock: '09:14', late: 14, reason: 'Traffic on the airport road.' },
}

/** "Starts in 3h 20m" from the demo clock. */
export const startsIn = (hour) => { const m = minutesUntil(`${pad(hour)}:00`); return m > 0 ? `Starts in ${span(m)}` : null }

/**
 * Today's shifts and who has clocked in. Used by Team › Who's on now and by the inbox's operators popup.
 * Members come from SCHEDULE, the setup (lead, minimum, products, backlog checks) from Settings › Shifts.
 */
export function shiftsToday(shifts = getShifts(), grid = SCHEDULE) {
  const types = shiftTypes(shifts)
  return ['M', 'E', 'N'].filter((c) => types[c]).map((c) => {
    const t = types[c]
    const active = t.start <= DEMO.hour && (t.end > DEMO.hour || t.end < t.start)
    return {
      id: c, lead: t.lead, min: t.min, products: t.products, backlog: t.backlog.join(' · ') || '—',
      state: active ? 'active' : 'next', starts: active ? null : startsIn(t.start),
      members: onShift(c, DEMO.dayIndex, grid).map((name) => ({ name, ...(active ? CLOCK_IN[name] ?? { clock: null } : {}) })),
    }
  })
}
export const SHIFTS_TODAY = shiftsToday()
