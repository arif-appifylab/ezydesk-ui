// Team & Shifts mock data. Builds on src/data/mock.js (TEAM, SHIFTS).
// "Now" is Tue 17 Nov 2026, 11:40 (GMT+6, viewer's timezone).
import { TEAM } from '../../data/mock'

export const NOW = { day: 1, time: '11:40', minutes: 11 * 60 + 40 }
export const WEEK = [
  { id: 0, short: 'Mon', date: '16' }, { id: 1, short: 'Tue', date: '17' }, { id: 2, short: 'Wed', date: '18' },
  { id: 3, short: 'Thu', date: '19' }, { id: 4, short: 'Fri', date: '20' }, { id: 5, short: 'Sat', date: '21' },
  { id: 6, short: 'Sun', date: '22' },
]

// Shift types used on the schedule. Times are in the viewer's timezone (GMT+6).
export const SHIFT_TYPES = {
  M: { id: 'M', name: 'Morning', start: 9, end: 17, hours: '09:00–17:00', tone: 'ok' },
  E: { id: 'E', name: 'Evening', start: 14, end: 22, hours: '14:00–22:00', tone: 'warn' },
  N: { id: 'N', name: 'Night', start: 22, end: 6, hours: '22:00–06:00', tone: 'info' },
  O: { id: 'O', name: 'On-call', start: 9, end: 9, hours: '09:00–09:00', tone: 'acc' },
}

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

export const PEOPLE = [
  ...TEAM,
  { name: 'Jay Das', role: 'Support agent', team: 'Support', shift: 'Evening', status: 'offline' },
  { name: 'Nadia Islam', role: 'Support agent', team: 'Support', shift: 'Night', status: 'offline' },
].map((p) => ({ ...p, ...EXTRA[p.name] }))

export const person = (name) => PEOPLE.find((p) => p.name === name)

// Week of 16 Nov. Each cell: list of shift ids ([] = off). flags: leave, pending leave, swap.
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
// Leave and swap requests live here (module state) so Leave / Shift swaps decisions show up on the Schedule.
// from / to are days in Nov 2026.
export const LEAVE_STORE = {
  items: [
    { id: 'l1', name: 'Tanvir Ahmed', type: 'Annual', from: 19, to: 19, label: 'Thu 19 Nov', days: 1, status: 'pending', note: 'Sister’s wedding.', impact: 'Evening on Thu stays at 3 of 2 (Lena Kraus, Jay Das, Omar Faruk).', balance: '12 → 11 days' },
    { id: 'l2', name: 'Mina Roy', type: 'Sick', from: 20, to: 20, label: 'Fri 20 Nov', days: 1, status: 'pending', note: 'Doctor’s appointment, may need the day.', impact: 'Night on Fri stays at 1 of 1 (Nadia Islam, in onboarding).', balance: '6 → 5 days' },
    { id: 'l3', name: 'Sara Ali', type: 'Annual', from: 24, to: 26, label: 'Tue 24 – Thu 26 Nov', days: 3, status: 'approved', note: 'Trip home.', balance: '9 → 6 days' },
    { id: 'l4', name: 'Omar Faruk', type: 'Annual', from: 2, to: 3, label: 'Mon 2 – Tue 3 Nov', days: 2, status: 'approved', note: '', balance: '14 → 12 days' },
    { id: 'l5', name: 'Kai Chen', type: 'Sick', from: 10, to: 10, label: 'Tue 10 Nov', days: 1, status: 'approved', note: '', balance: '7 → 6 days' },
  ],
}
export const SWAP_STORE = { decided: {} } // swap id -> 'approved' | 'declined'

/** Flags for the week of 16 Nov (day index 0 = Mon 16), from current leave and swap state. */
export function cellFlags() {
  const f = {}
  for (const l of LEAVE_STORE.items) {
    if (l.status === 'declined') continue
    for (let d = l.from; d <= l.to; d++) {
      if (d >= 16 && d <= 22) f[`${l.name}-${d - 16}`] = l.status === 'approved' ? { tone: 'info', label: 'On leave', leave: true } : { tone: 'warn', label: 'Leave requested' }
    }
  }
  const s1 = SWAP_STORE.decided.s1
  if (!s1) { f['Tanvir Ahmed-4'] = { tone: 'info', label: 'Swap pending' }; f['Jay Das-5'] = { tone: 'info', label: 'Swap pending' } }
  if (s1 === 'approved') { f['Jay Das-4'] = { tone: 'info', label: 'Swapped with Tanvir' }; f['Tanvir Ahmed-5'] = { tone: 'info', label: 'Swapped with Jay' } }
  return f
}
/** Schedule with approved swaps applied (s1: Tanvir Fri Evening ↔ Jay Sat Evening). */
export function scheduleNow() {
  const g = Object.fromEntries(Object.entries(SCHEDULE).map(([k, v]) => [k, v.map((c) => [...c])]))
  if (SWAP_STORE.decided.s1 === 'approved') {
    g['Tanvir Ahmed'][4] = []; g['Tanvir Ahmed'][5] = ['E']
    g['Jay Das'][4] = ['E']; g['Jay Das'][5] = []
  }
  return g
}
export const CELL_FLAGS = cellFlags()
export const COVERAGE_MIN = { M: [3, 3, 3, 3, 3, 0, 0], E: [2, 2, 2, 2, 2, 1, 1], N: [1, 1, 1, 1, 1, 1, 1] }

// Today's shifts and who has clocked in. Used by Team › On now and by the inbox's available operators popup.
export const SHIFTS_TODAY = [
  {
    id: 'M', lead: 'Rafi Hasan', min: 3, state: 'active', products: ['Acme CRM', 'Acme Pay'], backlog: '09:00 · 14:00',
    members: [
      { name: 'Rafi Hasan', clock: '08:56' }, { name: 'Arif Sarkar', clock: '08:50' }, { name: 'Lena Kraus', clock: '09:02' },
      { name: 'Kai Chen', clock: '09:14', late: 14 }, { name: 'Sara Ali', clock: null },
    ],
  },
  {
    id: 'E', lead: 'Tanvir Ahmed', min: 2, state: 'next', starts: 'Starts in 2h 20m', products: ['Acme CRM', 'Acme Pay'], backlog: '18:30',
    members: [{ name: 'Tanvir Ahmed' }, { name: 'Jay Das' }],
  },
  {
    id: 'N', lead: 'Mina Roy', min: 1, state: 'later', starts: 'Starts in 10h 20m', products: ['Acme CRM'], backlog: '02:00',
    members: [{ name: 'Mina Roy' }, { name: 'Nadia Islam' }], note: 'Acme Pay has no night cover. The widget shows the off-hours message.',
  },
]

