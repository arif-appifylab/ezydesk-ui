// Home demo data. Today: Tue 17 Nov 2026, now 10:40. Rafi Hasan · Morning shift 09:00–17:00.

export const TYPES = {
  card: { label: 'Card', tone: 'acc' },
  request: { label: 'Request', tone: 'info' },
  crm: { label: 'CRM follow-up', tone: undefined },
  meeting: { label: 'Action item', tone: undefined },
  comment: { label: 'Comment', tone: undefined },
  shift: { label: 'Shift task', tone: 'ok' },
  task: { label: 'Task', tone: undefined },
}

// bucket: today | upcoming | later | overdue ; est in minutes (used for time-blocking) ; href = where "Open source" goes
export const WORK = [
  { id: 'w1', bucket: 'today', type: 'shift', title: 'Reply to Priya Mehta about SAML SSO', source: 'Backlog · 09:00 check · Acme CRM · waiting 21h', due: '11:00', est: 15, flag: 'bad', href: '/inbox/backlog?t=t1' },
  { id: 'w2', bucket: 'today', type: 'request', title: 'Refund the $40 overcharge for John Carter', source: 'Request #1042 · Acme Pay', due: 'SLA 11:05', est: 20, flag: 'warn', href: '/tickets/mine?id=1042' },
  { id: 'w3', bucket: 'today', type: 'card', title: 'Verify "CSV export missing custom field columns"', source: 'Card WEB-239 · Web App · QA', due: 'Today', est: 45, href: '/projects/web-app?card=WEB-239' },
  { id: 'w4', bucket: 'today', type: 'crm', title: 'Follow up with Sam Patel on FX pricing', source: 'Northwind · Deal $12,400 · Lead', due: 'Today', est: 15, href: '/crm/deals' },
  { id: 'w5', bucket: 'today', type: 'meeting', title: 'Share export docs with Marco Rossi', source: 'Action item · Export walkthrough, 16 Nov', due: 'Today', est: 10, href: '/calendar/recordings' },
  { id: 'w6', bucket: 'today', type: 'comment', title: 'Answer Lena on the identity tags rollout', source: 'Assigned comment · Card WEB-244 · Web App', due: 'Today', est: 10, href: '/projects/web-app?card=WEB-244' },
  { id: 'w7', bucket: 'today', type: 'shift', title: "Approve Tanvir's shift swap (Thu → Fri)", source: 'Team & Shifts · Evening shift', due: 'Today', est: 5, href: '/team/swaps' },
  { id: 'w8', bucket: 'today', type: 'shift', title: 'Write handover notes for Evening shift', source: 'Morning → Evening handover · 17:00', due: '16:30', est: 20, href: '/team/handover' },

  { id: 'w9', bucket: 'overdue', type: 'crm', title: 'Call Elena Petrova about the annual quote', source: 'Fjord Tech · Proposal $7,200', due: 'Mon 16 Nov', est: 15, href: '/crm/deals' },
  { id: 'w10', bucket: 'overdue', type: 'task', title: 'Send Q4 canned reply changes to Arif', source: 'Manual task', due: 'Fri 13 Nov', est: 20 },

  { id: 'w11', bucket: 'upcoming', type: 'meeting', title: 'Prepare demo notes for Kite HQ', source: 'Product demo · Thu 19 Nov 11:00', due: 'Thu 19 Nov', est: 30, href: '/calendar/week' },
  { id: 'w12', bucket: 'upcoming', type: 'card', title: 'Verify fix for webhook retries returning 502', source: 'Card WEB-232 · Web App · In progress', due: 'Wed 18 Nov', est: 30, href: '/projects/web-app?card=WEB-232' },
  { id: 'w13', bucket: 'upcoming', type: 'request', title: 'Set up SSO for Rossi Labs (40 users)', source: 'Request #1032 · Acme CRM · Pending customer', due: 'Wed 18 Nov', est: 15, href: '/tickets/mine?id=1032' },
  { id: 'w14', bucket: 'upcoming', type: 'crm', title: 'Trial ends: Kite HQ', source: 'Priya Mehta · Business trial · 3 days left', due: 'Fri 20 Nov', est: 10, href: '/crm/contacts?q=priya%40kitehq.com' },
  { id: 'w15', bucket: 'upcoming', type: 'task', title: 'Check Gmail sync with Nadia Hussain', source: 'Manual task', due: 'Thu 19 Nov', est: 10 },
  { id: 'w16', bucket: 'upcoming', type: 'shift', title: 'Review December shift schedule draft', source: 'Team & Shifts · Support', due: 'Fri 20 Nov', est: 30, href: '/team/schedule' },

  { id: 'w17', bucket: 'later', type: 'task', title: 'Turn chat gaps into KB articles', source: 'Knowledge Base · 6 gaps', due: 'Next week', est: 60, href: '/kb/gaps' },
  { id: 'w18', bucket: 'later', type: 'crm', title: 'Renewal check-in with Rossi Labs', source: 'Marco Rossi · Renewal Feb 2027', due: '2 Dec', est: 30, href: '/crm/companies' },
  { id: 'w19', bucket: 'later', type: 'task', title: 'Quarterly CSAT review', source: 'Manual task', due: '1 Dec', est: 45 },
]

export const PLAN = [
  { id: 'w1', why: 'Backlog item waiting 21h. Lena already confirmed the answer.', when: '10:45' },
  { id: 'w2', why: 'SLA breaches at 11:05.', when: '11:00' },
  { id: 'w3', why: 'Blocks release 2.4.2. You are free 14:00–16:00.', when: '14:00' },
]


// Same ids and text as Team › Announcements (src/pages/team/Announcements.jsx), which opens them with ?id=.
export const ANNOUNCEMENTS = [
  { id: 'a6', title: 'Weekend cover for 28–29 Nov', body: 'Pick your weekend shifts in the schedule by Fri 20 Nov.', to: 'Customer Support', from: 'Arif Sarkar', urgent: true },
  { id: 'a1', title: 'New refund policy from 1 Dec', body: 'Refunds over $500 now need a manager approval in the ticket.', to: 'Customer Support', from: 'Arif Sarkar', acked: true },
]

// Existing calendar events for the time-blocking day view (minutes from 00:00)
export const EVENTS = [
  { id: 'e1', title: 'Billing escalation review', start: 11 * 60 + 30, len: 30, kind: 'meeting' },
  { id: 'e2', title: 'Onboarding call · Rossi Labs', start: 13 * 60, len: 30, kind: 'meeting' },
  { id: 'e3', title: 'Lunch', start: 12 * 60 + 15, len: 45, kind: 'busy' },
  { id: 'e4', title: 'Shift handover', start: 16 * 60 + 30, len: 15, kind: 'meeting' },
]

export const REMINDERS = [
  { id: 'r1', text: 'Check if Priya sent her IdP metadata', when: 'Today 15:00', forWho: 'Rafi Hasan', link: 'Thread · Priya Mehta', repeat: null, done: false },
  { id: 'r2', text: 'Confirm the refund landed for John Carter', when: 'Tomorrow 09:00', forWho: 'Rafi Hasan', link: 'Request #1042', repeat: null, done: false },
  { id: 'r3', text: 'Prepare demo notes for Kite HQ', when: 'Thu 19 Nov 10:00', forWho: 'Rafi Hasan', link: 'Meeting · Product demo', repeat: null, done: false },
  { id: 'r4', text: 'Clear backlog before handover', when: 'Daily 16:15', forWho: 'Rafi Hasan', link: null, repeat: 'Every shift day', done: false },
  { id: 'r5', text: 'Add the second partner account for Ana Lopez', when: 'Today 14:15', forWho: 'Tanvir Ahmed', link: 'Request #1037', repeat: null, done: false },
  { id: 'r6', text: 'Reply on card WEB-244 about the identity tags rollout', when: 'Today 13:00', forWho: 'Lena Kraus', link: 'Card WEB-244', repeat: null, done: false },
  { id: 'r7', text: 'Watch webhook errors for Hoshi overnight', when: 'Today 22:15', forWho: 'Mina Roy', link: 'Card WEB-232', repeat: null, done: false },
  { id: 'r8', text: 'Send Q3 CSAT report to Arif', when: 'Mon 16 Nov 10:00', forWho: 'Rafi Hasan', link: null, repeat: null, done: true },
  { id: 'r9', text: 'Renew the support macros review', when: 'Fri 13 Nov 16:00', forWho: 'Omar Faruk', link: null, repeat: 'Monthly', done: true },
]
