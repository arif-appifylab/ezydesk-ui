// Calendar & Meetings mock data. Week of Mon 16 – Sun 22 Nov 2026; today is Tue 17 (index 1).

export const DAYS = ['Mon 16', 'Tue 17', 'Wed 18', 'Thu 19', 'Fri 20', 'Sat 21', 'Sun 22']
export const TODAY = 1
export const NOW = 10.67 // 10:40

// cal: which calendar the event belongs to (filters the sidebar)
// kind: booked | internal | external (synced from Google/Outlook) | focus
// where: native | meet | none
export const EVENTS = [
  { id: 'e1', day: 0, start: 9, dur: 1, title: 'Onboarding · Kite HQ', cal: 'me', kind: 'booked', type: 'Onboarding', where: 'native', with: ['Priya Mehta', 'Hana Kim'], host: 'Rafi Hasan', contact: 'Priya Mehta', done: true, rec: 'm3' },
  { id: 'e2', day: 0, start: 13, dur: 0.5, title: 'Support lead sync', cal: 'me', kind: 'internal', where: 'meet', with: ['Arif Sarkar'], host: 'Rafi Hasan' },
  { id: 'e3', day: 0, start: 15, dur: 1, title: 'Release review · Web App', cal: 'team', kind: 'internal', where: 'meet', with: ['Lena Kraus', 'Kai Chen', 'Arif Sarkar'], host: 'Lena Kraus' },
  { id: 'e4', day: 1, start: 9, dur: 0.25, title: 'Shift handover', cal: 'me', kind: 'internal', where: 'native', with: ['Mina Roy'], host: 'Rafi Hasan' },
  { id: 'e5', day: 1, start: 10, dur: 0.5, title: 'Support call · John Carter', cal: 'me', kind: 'booked', type: 'Support call', where: 'meet', with: ['John Carter'], host: 'Rafi Hasan', contact: 'John Carter', done: true, rec: 'm2' },
  { id: 'e6', day: 1, start: 11.5, dur: 0.5, title: 'Support call · Daniel Weiss', cal: 'me', kind: 'booked', type: 'Support call', where: 'native', with: ['Daniel Weiss'], host: 'Rafi Hasan', contact: 'Daniel Weiss' },
  { id: 'e7', day: 1, start: 13, dur: 1, title: 'Lunch', cal: 'google', kind: 'external', where: 'none', with: [], host: 'Rafi Hasan' },
  { id: 'e8', day: 1, start: 15, dur: 0.75, title: 'Product demo · Northwind', cal: 'team', kind: 'booked', type: 'Product demo', where: 'native', with: ['Sam Patel'], host: 'Sara Ali', contact: 'Sam Patel' },
  { id: 'e9', day: 1, start: 16, dur: 1, title: 'Focus: KB gap review', cal: 'me', kind: 'focus', where: 'none', with: [], host: 'Rafi Hasan' },
  { id: 'e10', day: 2, start: 10, dur: 0.5, title: 'Consultation · Ana Lopez', cal: 'me', kind: 'booked', type: 'Consultation', where: 'meet', with: ['Ana Lopez'], host: 'Rafi Hasan', contact: 'Ana Lopez' },
  { id: 'e11', day: 2, start: 14, dur: 1, title: 'Quarterly planning', cal: 'outlook', kind: 'external', where: 'meet', with: ['Arif Sarkar', 'Sara Ali'], host: 'Arif Sarkar' },
  { id: 'e12', day: 3, start: 11, dur: 0.75, title: 'Product demo · Priya Mehta', cal: 'team', kind: 'booked', type: 'Product demo', where: 'native', with: ['Priya Mehta'], host: 'Sara Ali', contact: 'Priya Mehta' },
  { id: 'e13', day: 3, start: 16, dur: 0.75, title: 'Phase 2 check-in · Rossi Labs', cal: 'me', kind: 'booked', type: 'Consultation', where: 'native', with: ['Marco Rossi'], host: 'Rafi Hasan', contact: 'Marco Rossi', room: 'checkin' },
  { id: 'e14', day: 3, start: 14, dur: 1, title: 'Onboarding workshop (group)', cal: 'team', kind: 'booked', type: 'Onboarding workshop', where: 'native', with: ['Leo Brandt', 'Hana Kim', '+4'], host: 'Omar Faruk' },
  { id: 'e15', day: 4, start: 9.5, dur: 0.5, title: 'Support call · Yuki Tanaka', cal: 'me', kind: 'booked', type: 'Support call', where: 'meet', with: ['Yuki Tanaka'], host: 'Rafi Hasan', contact: 'Yuki Tanaka' },
  { id: 'e16', day: 4, start: 12, dur: 1, title: 'Team retro', cal: 'team', kind: 'internal', where: 'native', with: ['Lena Kraus', 'Tanvir Ahmed', 'Kai Chen'], host: 'Arif Sarkar' },
  { id: 'e17', day: 4, start: 16, dur: 0.5, title: 'Dentist', cal: 'google', kind: 'external', where: 'none', with: [], host: 'Rafi Hasan' },
  // Live right now (10:30–11:15): the meeting the room opens when it gets no context.
  { id: 'e18', day: 1, start: 10.5, dur: 0.75, title: 'Acme CRM Q&A · Kite HQ', cal: 'team', kind: 'booked', type: 'Consultation', where: 'native', with: ['Priya Mehta', 'Rafi Hasan'], host: 'Sara Ali', contact: 'Priya Mehta', room: 'demo' },
  { id: 'e19', day: 0, start: 11, dur: 0.5, title: 'Export walkthrough · Rossi Labs', cal: 'me', kind: 'internal', where: 'native', with: ['Marco Rossi'], host: 'Rafi Hasan', contact: 'Marco Rossi', done: true, rec: 'm5' },
]

export const CALENDARS = [
  { id: 'me', label: 'Rafi Hasan', group: 'My calendars', tone: 'accent' },
  { id: 'google', label: 'rafi.hasan@gmail.com', group: 'My calendars', tone: 'ok', sync: 'Google' },
  { id: 'outlook', label: 'rafi@acme.com', group: 'My calendars', tone: 'info', sync: 'Outlook' },
  { id: 'tasks', label: 'My task blocks', group: 'My calendars', tone: 'task', blocks: true },
  { id: 'team', label: 'Support & Sales team', group: 'Team', tone: 'warn' },
]

// Team availability for today (Tue 17 Nov): who is on which shift (Team › Schedule). Busy time comes from
// the calendar events; `busy` only holds blocks that are not calendar meetings (private calendar, deep work).
export const TEAM_DAY = [
  { name: 'Rafi Hasan', shift: [9, 17], busy: [] },
  { name: 'Arif Sarkar', shift: [9, 17], busy: [[9, 9.5], [14, 16]] },
  { name: 'Sara Ali', shift: [9, 17], busy: [] },
  { name: 'Lena Kraus', shift: [9, 17], busy: [[11, 12]] },
  { name: 'Kai Chen', shift: [9, 17], busy: [[9, 10.5]] },
  { name: 'Leila Noor', shift: [9, 17], busy: [] },
  { name: 'Joel Martin', shift: [9, 17], busy: [] },
  { name: 'Tanvir Ahmed', shift: [14, 22], busy: [[17, 18]] },
  { name: 'Jay Das', shift: [14, 22], busy: [] },
  { name: 'Ines Duarte', shift: [14, 22], busy: [] },
  { name: 'Mina Roy', shift: [22, 24], busy: [] },
]

// Approved leave (Team › Leave). The calendar shows it; booking slots close for that person.
export const LEAVE_DAYS = {
  'Tanvir Ahmed': ['2026-11-19'],
  'Mina Roy': ['2026-11-20'],
  'Sara Ali': ['2026-11-24', '2026-11-25', '2026-11-26'],
}
// Hours a host can be booked (their shift); everyone else works the Morning shift, 09:00–17:00.
export const HOST_SHIFT = { 'Tanvir Ahmed': [14, 22], 'Omar Faruk': [14, 22], 'Jay Das': [14, 22], 'Ines Duarte': [14, 22], 'Mina Roy': [22, 30] }

export const BOOKINGS = [
  { id: 'b1', when: 'Today', time: '11:30 – 12:00', type: 'Support call', who: 'Daniel Weiss', email: 'daniel@weissdigital.de', host: 'Rafi Hasan', where: 'native', source: 'Chat · /book-call', status: 'upcoming', tag: 'inactive', reminders: 'Email and chat reminder sent' },
  { id: 'b2', when: 'Today', time: '15:00 – 15:45', type: 'Product demo', who: 'Sam Patel', email: 'sam@northwind.io', host: 'Sara Ali', where: 'native', source: 'Routing form', status: 'upcoming', tag: 'visitor', reminders: 'Email + SMS scheduled', note: 'Payments rollout for three entities. Wants to see payouts and reconciliation.' },
  { id: 'b3', when: 'Wed 18 Nov', time: '10:00 – 10:30', type: 'Consultation', who: 'Ana Lopez', email: 'ana@lopezpartners.mx', host: 'Rafi Hasan', where: 'meet', source: 'Personal link', status: 'upcoming', tag: 'partner', reminders: 'Email scheduled' },
  { id: 'b4', when: 'Thu 19 Nov', time: '11:00 – 11:45', type: 'Product demo', who: 'Priya Mehta', email: 'priya@kitehq.com', host: 'Sara Ali', where: 'native', source: 'Chat · /book-call', status: 'upcoming', tag: 'trial', reminders: 'Email + chat thread' },
  { id: 'b5', when: 'Thu 19 Nov', time: '14:00 – 15:00', type: 'Onboarding workshop', who: 'Group · 6 of 10 seats', email: '', group: true, host: 'Omar Faruk', where: 'native', source: 'Booking page', status: 'upcoming', tag: 'trial', reminders: 'Email scheduled' },
  { id: 'b6', when: 'Fri 20 Nov', time: '09:30 – 10:00', type: 'Support call', who: 'Yuki Tanaka', email: 'yuki@hoshi.jp', host: 'Rafi Hasan', where: 'meet', source: 'Client portal', status: 'upcoming', tag: 'vip', reminders: 'Email + SMS scheduled' },
  { id: 'b7', when: 'Mon 23 Nov', time: '16:00 – 16:30', type: 'Consultation', who: 'Ivo Novak', email: 'ivo@novak.hr', host: 'Sara Ali', where: 'meet', source: 'Booking page', status: 'unconfirmed', tag: 'visitor', reminders: 'Awaiting host confirmation' },
  { id: 'b8', when: 'Today', time: '10:00 – 10:30', type: 'Support call', who: 'John Carter', email: 'john@carterco.us', host: 'Rafi Hasan', where: 'meet', source: 'Client portal', status: 'past', tag: 'client', reminders: 'Notes ready · follow-up email sent', rec: 'm2' },
  { id: 'b9', when: 'Mon 16 Nov', time: '09:00 – 10:00', type: 'Onboarding', who: 'Priya Mehta', email: 'priya@kitehq.com', host: 'Rafi Hasan', where: 'native', source: 'Sequence email', status: 'past', tag: 'trial', reminders: 'Notes ready', rec: 'm3' },
  { id: 'b10', when: 'Fri 13 Nov', time: '15:00 – 15:30', type: 'Support call', who: 'Grace Okafor', email: 'grace@lagosmade.ng', host: 'Tanvir Ahmed', where: 'meet', source: 'Booking page', status: 'past', tag: 'churned', reminders: 'No-show · rebooking email sent', noShow: true },
  { id: 'b12', when: 'Today', time: '10:30 – 11:15', type: 'Consultation', who: 'Priya Mehta', email: 'priya@kitehq.com', host: 'Sara Ali', where: 'native', source: 'Chat · /book-call', status: 'upcoming', tag: 'trial', reminders: 'In progress', note: 'Questions on SSO and field permissions before the team demo.' },
  { id: 'b11', when: 'Wed 18 Nov', time: '13:00 – 13:30', type: 'Support call', who: 'Mei Lin', email: 'mei@lin.studio', host: 'Omar Faruk', where: 'native', source: 'Booking page', status: 'cancelled', tag: 'visitor', reminders: 'Cancelled by invitee · "Found the answer in the help center"' },
]

export const EVENT_TYPES = [
  { id: 'et1', name: 'Support call', slug: 'support', dur: 30, where: 'native', assign: 'Round-robin · Support (on shift)', members: ['Rafi Hasan', 'Tanvir Ahmed', 'Omar Faruk', 'Mina Roy'], on: true, bookings: 42, desc: 'Get help from the Acme support team.' },
  { id: 'et2', name: 'Product demo', slug: 'demo', dur: 45, where: 'native', assign: 'Round-robin · Sales', members: ['Sara Ali', 'Arif Sarkar'], on: true, bookings: 18, desc: 'A walkthrough of Acme CRM or Acme Pay for your team.' },
  { id: 'et3', name: 'Onboarding', slug: 'onboarding', dur: 60, where: 'meet', assign: 'Account owner', members: ['Rafi Hasan', 'Sara Ali', 'Tanvir Ahmed'], on: true, bookings: 11, desc: 'Set up your workspace with an Acme specialist.' },
  { id: 'et4', name: 'Consultation', slug: 'consultation', dur: 30, where: 'meet', assign: 'Priority · senior first', members: ['Rafi Hasan', 'Arif Sarkar', 'Sara Ali'], on: true, confirm: true, bookings: 7, desc: 'Talk through a specific workflow or integration.' },
  { id: 'et5', name: 'Onboarding workshop', slug: 'workshop', dur: 60, where: 'native', assign: 'Collective (all hosts)', members: ['Tanvir Ahmed', 'Omar Faruk'], on: true, bookings: 6, desc: 'Weekly group session for new trial teams. Thursdays at 14:00.', group: 10 },
  { id: 'et6', name: 'Enterprise security review', slug: 'security', dur: 60, where: 'native', assign: 'Skill: Security', members: ['Rafi Hasan', 'Lena Kraus'], on: false, bookings: 2, desc: 'Hidden. Shared by link with enterprise prospects.' },
]

// slots: [label, date 'YYYY-MM-DD', start hour, votes]. event: the calendar event a booked poll produced.
export const POLLS = [
  { id: 'p1', title: 'Rossi Labs · rollout kickoff', invited: ['Marco Rossi', 'Lena Kraus', 'Kai Chen', 'Arif Sarkar', 'Tanvir Ahmed'], voted: 3, status: 'Open',
    slots: [['Mon 23 Nov · 14:00', '2026-11-23', 14, 3], ['Tue 24 Nov · 10:00', '2026-11-24', 10, 1], ['Wed 25 Nov · 15:00', '2026-11-25', 15, 2], ['Fri 27 Nov · 11:00', '2026-11-27', 11, 1]] },
  { id: 'p2', title: 'Hoshi · Japan entity sign-off', invited: ['Yuki Tanaka', 'Arif Sarkar', 'Lena Kraus', 'Rafi Hasan'], voted: 4, status: 'Booked', event: 'mo12',
    slots: [['Wed 25 Nov · 09:00', '2026-11-25', 9, 4], ['Thu 26 Nov · 09:00', '2026-11-26', 9, 2], ['Fri 27 Nov · 10:00', '2026-11-27', 10, 1]] },
]

export const WEEKLY = [
  { d: 'Monday', on: true, ranges: [['09:00', '12:30'], ['13:30', '17:00']] },
  { d: 'Tuesday', on: true, ranges: [['09:00', '12:30'], ['13:30', '17:00']] },
  { d: 'Wednesday', on: true, ranges: [['09:00', '12:30'], ['13:30', '17:00']] },
  { d: 'Thursday', on: true, ranges: [['09:00', '12:30'], ['13:30', '17:00']] },
  { d: 'Friday', on: true, ranges: [['09:00', '13:00']] },
  { d: 'Saturday', on: false, ranges: [] },
  { d: 'Sunday', on: false, ranges: [] },
]

export const OVERRIDES = [
  { id: 'o1', date: 'Fri 27 Nov', note: 'Unavailable' },
  { id: 'o2', date: 'Thu 3 Dec', note: '13:30 – 17:00 only' },
]

// Route: { q: question or lookup id, v: the answer that matches, to: event type, assign }. A route without q is "Otherwise".
// lookups: values read from the CRM contact instead of asked. sources: booking sources this form feeds.
export const ROUTING_FORMS = [
  { id: 'rf1', name: 'Book a demo', used: 'acme.ezydesk.com/book/demo', submissions: 132, sources: ['Routing form'], questions: [
    { id: 'q1', label: 'Which product are you interested in?', options: ['Acme CRM', 'Acme Pay', 'Both'] },
    { id: 'q2', label: 'How big is your team?', options: ['1–10', '11–50', '51–200', '200+'] },
    { id: 'q3', label: 'Are you already an Acme customer?', options: ['Yes', 'No'] },
  ], lookups: [], routes: [
    { id: 'r1', q: 'q3', v: 'Yes', to: 'Consultation', assign: 'Account owner' },
    { id: 'r2', q: 'q2', v: '200+', to: 'Product demo', assign: 'Priority' },
    { id: 'r3', q: 'q1', v: 'Acme Pay', to: 'Product demo', assign: 'Skill' },
    { id: 'r4', q: null, v: null, to: 'Product demo', assign: 'Round-robin' },
  ] },
  { id: 'rf2', name: 'Get support', used: 'Chat widget and client portal', submissions: 311, sources: ['Chat · /book-call', 'Client portal'], questions: [
    { id: 'q1', label: 'Which product?', options: ['Acme CRM', 'Acme Pay'] },
    { id: 'q2', label: 'What do you need help with?', options: ['Setup', 'Integrations', 'Bug', 'Other'] },
  ], lookups: [{ id: 'crm-tag', label: 'Contact tag (from the CRM)', options: ['VIP', 'Client', 'Trial', 'Visitor'] }], routes: [
    { id: 'r1', q: 'crm-tag', v: 'VIP', to: 'Support call', assign: 'Priority' },
    { id: 'r2', q: 'q2', v: 'Setup', to: 'Onboarding', assign: 'Account owner' },
    { id: 'r3', q: null, v: null, to: 'Support call', assign: 'Round-robin' },
  ] },
]

export const RECORDINGS = [
  { id: 'm1', event: 'mo7', title: 'Discovery call · Kite HQ', date: '12 Nov · 14:00', dur: '32 min', where: 'native', host: 'Sara Ali', people: ['Sara Ali', 'Priya Mehta', 'Rafi Hasan'], contact: 'Priya Mehta', deal: 'Kite HQ · 20 seats', dealStage: 'Proposal', suggestStage: null, moved: 'Moved from Demo by Sara Ali on 12 Nov, as suggested',
    summary: 'Priya is evaluating three tools to replace spreadsheets for a 20-person ops and sales team. Main needs are SSO with Okta and audit logs. Budget is approved; decision expected by 30 Nov.',
    decisions: ['Run a full demo for the wider team on Thu 19 Nov', 'Trial extended to cover the demo date'],
    actions: [
      { id: 'a1', text: 'Send SSO setup docs', owner: 'Rafi Hasan', due: 'Today', task: false, at: '02:31' },
      { id: 'a2', text: 'Prepare pricing for 20 seats', owner: 'Sara Ali', due: 'Wed 18 Nov', task: false, at: '15:10' },
      { id: 'a3', text: 'Ask Priya to invite Hana to the demo', owner: 'Sara Ali', due: 'Wed 18 Nov', task: false },
    ],
    transcript: [
      ['00:00', 'Sara Ali', 'Thanks for making time, Priya. Could you start with how the team works today?'],
      ['00:21', 'Priya Mehta', 'Sure. We track leads and support in two spreadsheets and it is falling apart at about twenty people.'],
      ['02:05', 'Priya Mehta', 'The two hard requirements are SSO with Okta and an audit log. Security will ask for both.'],
      ['02:31', 'Rafi Hasan', 'Both are on the Business plan. I can send the SSO setup guide after the call.'],
      ['14:48', 'Priya Mehta', 'We want to decide by the end of the month.'],
      ['15:10', 'Sara Ali', 'Then let us do a full demo with your team on Thursday.'],
    ] },
  { id: 'm2', event: 'e5', title: 'Support call · John Carter', date: 'Today · 10:00', dur: '24 min', where: 'meet', host: 'Rafi Hasan', people: ['Rafi Hasan', 'John Carter'], contact: 'John Carter', deal: null,
    summary: 'John\'s November invoice on Acme Pay was $40 too high after the plan change. Rafi confirmed the proration was applied twice (request #1042) and the billing team is checking the plan-change job before refunding the $40.',
    decisions: ['Refund the $40 once billing confirms the cause', 'Keep request #1042 open until the refund lands'],
    actions: [
      { id: 'a1', text: 'Confirm the refund to John and close request #1042', owner: 'Rafi Hasan', due: 'Wed 18 Nov', task: true, taskId: 'rm2', at: '03:12' },
    ],
    transcript: [
      ['00:00', 'Rafi Hasan', 'Hi John, I have request 1042 open here. Walk me through what you are seeing?'],
      ['00:30', 'John Carter', 'The November invoice is 40 dollars higher than it should be. We changed plan on the 14th.'],
      ['03:12', 'Rafi Hasan', 'I can see it. The proration was applied twice. Billing is checking the plan-change job, and the 40 dollars will be refunded.'],
    ] },
  { id: 'm3', event: 'e1', title: 'Onboarding · Kite HQ', date: '16 Nov · 09:00', dur: '58 min', where: 'native', host: 'Rafi Hasan', people: ['Rafi Hasan', 'Priya Mehta', 'Hana Kim'], contact: 'Priya Mehta', deal: 'Kite HQ · 20 seats', dealStage: 'Proposal', suggestStage: null,
    summary: 'Walked through contact import, mailbox connection and inbox setup. Their 5k-row CSV import stalls at 80%; Priya opened request #1030 for it.',
    decisions: ['Hana owns the workspace setup on their side'],
    actions: [{ id: 'a1', text: 'Share the inbox routing guide', owner: 'Rafi Hasan', due: 'Today', task: false }],
    transcript: [['00:00', 'Rafi Hasan', 'Today we will get your contacts in and your mailbox connected.']] },
  { id: 'm4', event: 'mo9', title: 'Consultation · Ana Lopez', date: '13 Nov · 16:00', dur: '28 min', where: 'meet', host: 'Tanvir Ahmed', people: ['Tanvir Ahmed', 'Ana Lopez'], contact: 'Ana Lopez', deal: 'Brightway · pilot', dealStage: 'Qualified', suggestStage: 'Demo', suggest: [{ id: 's1', field: 'stage', to: 'Demo' }, { id: 's2', field: 'close', to: '15 Jan' }, { id: 's3', field: 'next', to: 'Partner pricing call after the kit is sent' }],
    summary: 'Ana wants to resell Acme CRM to two agency clients. Discussed partner pricing and a pilot with Brightway.',
    decisions: ['Start a pilot with Brightway in January'],
    actions: [{ id: 'a1', text: 'Send partner kit', owner: 'Tanvir Ahmed', due: 'Wed 18 Nov', task: false }],
    transcript: [['00:00', 'Tanvir Ahmed', 'Good to see you again, Ana.']] },
  { id: 'm5', event: 'e19', title: 'Export walkthrough · Rossi Labs', date: '16 Nov · 11:00', dur: '26 min', where: 'native', host: 'Rafi Hasan', people: ['Rafi Hasan', 'Marco Rossi'], contact: 'Marco Rossi', deal: null,
    summary: 'Walked Marco through CSV and scheduled exports for the Rossi Labs ops team. He wants the export docs to share with two colleagues.',
    decisions: ['Rossi Labs will use scheduled exports instead of manual downloads'],
    actions: [{ id: 'a1', text: 'Share export docs with Marco Rossi', owner: 'Rafi Hasan', due: 'Today', task: true, taskId: 'w5' }],
    transcript: [['00:00', 'Rafi Hasan', 'Let me show you where exports live and how to schedule one.'], ['04:10', 'Marco Rossi', 'Can you send me the docs for this? Two people on my team need them.']] },
]

export const fmtH = (h) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }

// Month view: everything outside the week above. date: [monthIndex, day] in 2026 (10 = Nov, 11 = Dec).
// kind 'allday' = team leave (sub: 'leave') and shift changes (sub: 'shift'); shown only in the month view.
const NOV = 10, DEC = 11
const series = (id, dates, base) => dates.map(([m, d]) => ({ with: [], ...base, id: `${id}-${m}-${d}`, date: [m, d] }))
const leave = (id, who, dates, cal = 'team') => series(id, dates, { title: `${who.split(' ')[0]} · Leave`, cal, kind: 'allday', sub: 'leave', where: 'none', host: who, note: cal === 'me' ? 'Leave approved · your booking slots are closed for the day' : 'Leave approved · removed from booking round-robin' })
const shift = (id, title, dates, host, note) => series(id, dates, { title, cal: 'team', kind: 'allday', sub: 'shift', where: 'none', host, note })

export const MONTH_EVENTS = [
  ...series('sync', [[NOV, 2], [NOV, 9], [NOV, 23], [NOV, 30], [DEC, 7], [DEC, 14], [DEC, 21], [DEC, 28]], { start: 13, dur: 0.5, title: 'Support lead sync', cal: 'me', kind: 'internal', where: 'meet', with: ['Arif Sarkar'], host: 'Rafi Hasan' }),
  ...series('release', [[NOV, 2], [NOV, 30], [DEC, 14], [DEC, 28]], { start: 15, dur: 1, title: 'Release review · Web App', cal: 'team', kind: 'internal', where: 'meet', with: ['Lena Kraus', 'Kai Chen', 'Arif Sarkar'], host: 'Lena Kraus' }),
  ...series('workshop', [[NOV, 5], [NOV, 12], [NOV, 26], [DEC, 3], [DEC, 10], [DEC, 17]], { start: 14, dur: 1, title: 'Onboarding workshop (group)', cal: 'team', kind: 'booked', type: 'Onboarding workshop', where: 'native', host: 'Tanvir Ahmed' }),
  ...series('retro', [[NOV, 6], [DEC, 4], [DEC, 18]], { start: 12, dur: 1, title: 'Team retro', cal: 'team', kind: 'internal', where: 'native', with: ['Lena Kraus', 'Tanvir Ahmed', 'Kai Chen'], host: 'Arif Sarkar' }),

  { id: 'mo1', date: [NOV, 3], start: 11, dur: 0.5, title: 'Consultation · Marco Rossi', cal: 'me', kind: 'booked', type: 'Consultation', where: 'meet', with: ['Marco Rossi'], host: 'Rafi Hasan', contact: 'Marco Rossi' },
  { id: 'mo2', date: [NOV, 4], start: 15, dur: 0.5, title: 'Support call · Sam Patel', cal: 'team', kind: 'booked', type: 'Support call', where: 'native', with: ['Sam Patel'], host: 'Omar Faruk', contact: 'Sam Patel' },
  { id: 'mo3', date: [NOV, 9], start: 16, dur: 1, title: 'Incident review · EU payouts', cal: 'me', kind: 'internal', where: 'native', with: ['Lena Kraus', 'Arif Sarkar'], host: 'Rafi Hasan' },
  { id: 'mo4', date: [NOV, 10], start: 8, dur: 1, title: 'Car service', cal: 'google', kind: 'external', where: 'none', with: [], host: 'Rafi Hasan' },
  { id: 'mo5', date: [NOV, 10], start: 10, dur: 0.5, title: 'Support call · Yuki Tanaka', cal: 'me', kind: 'booked', type: 'Support call', where: 'meet', with: ['Yuki Tanaka'], host: 'Rafi Hasan', contact: 'Yuki Tanaka' },
  { id: 'mo6', date: [NOV, 11], start: 15, dur: 1, title: 'Leadership sync', cal: 'outlook', kind: 'external', where: 'meet', with: ['Sara Ali'], host: 'Arif Sarkar' },
  { id: 'mo7', date: [NOV, 12], start: 14, dur: 0.5, title: 'Discovery call · Kite HQ', cal: 'team', kind: 'booked', type: 'Product demo', where: 'native', with: ['Priya Mehta', 'Rafi Hasan'], host: 'Sara Ali', contact: 'Priya Mehta', done: true, rec: 'm1' },
  { id: 'mo8', date: [NOV, 13], start: 15, dur: 0.5, title: 'Support call · Grace Okafor', cal: 'team', kind: 'booked', type: 'Support call', where: 'meet', with: ['Grace Okafor'], host: 'Tanvir Ahmed', contact: 'Grace Okafor' },
  { id: 'mo9', date: [NOV, 13], start: 16, dur: 0.5, title: 'Consultation · Ana Lopez', cal: 'team', kind: 'booked', type: 'Consultation', where: 'meet', with: ['Ana Lopez'], host: 'Tanvir Ahmed', contact: 'Ana Lopez', done: true, rec: 'm4' },

  // Approved leave, same dates as Team › Leave: Tanvir Thu 19 Nov, Mina Fri 20 Nov, Sara 24–26 Nov.
  ...leave('tanvir', 'Tanvir Ahmed', [[NOV, 19]]),
  ...shift('evecover', 'Evening shift · Jay leads', [[NOV, 19]], 'Jay Das', 'Jay Das leads the Evening shift (14:00–22:00) while Tanvir is on leave'),
  ...leave('mina', 'Mina Roy', [[NOV, 20]]),
  ...shift('nightcover', 'Night shift · Omar covers', [[NOV, 20]], 'Omar Faruk', 'Omar Faruk takes the Night shift (22:00–06:00) while Mina is on leave'),
  ...leave('sara', 'Sara Ali', [[NOV, 24], [NOV, 25], [NOV, 26]]),
  { id: 'mo10', date: [NOV, 23], start: 16, dur: 0.5, title: 'Consultation · Ivo Novak', cal: 'team', kind: 'booked', type: 'Consultation', where: 'meet', with: ['Ivo Novak'], host: 'Sara Ali' },
  { id: 'mo11', date: [NOV, 24], start: 10, dur: 1, title: 'Onboarding · Kite HQ (part 2)', cal: 'me', kind: 'booked', type: 'Onboarding', where: 'native', with: ['Priya Mehta', 'Hana Kim'], host: 'Rafi Hasan', contact: 'Priya Mehta' },
  { id: 'mo12', date: [NOV, 25], start: 9, dur: 1, title: 'Hoshi · Japan entity sign-off', cal: 'me', kind: 'booked', type: 'Meeting poll', where: 'meet', with: ['Yuki Tanaka'], host: 'Rafi Hasan', contact: 'Yuki Tanaka' },
  { id: 'mo13', date: [NOV, 25], start: 14, dur: 1, title: 'Budget review', cal: 'outlook', kind: 'external', where: 'meet', with: ['Lena Kraus'], host: 'Arif Sarkar' },
  { id: 'mo14', date: [NOV, 26], start: 9, dur: 0.25, title: 'Shift handover', cal: 'me', kind: 'internal', where: 'native', with: ['Mina Roy'], host: 'Rafi Hasan' },
  { id: 'mo15', date: [NOV, 26], start: 10, dur: 0.5, title: 'Support call · John Carter', cal: 'me', kind: 'booked', type: 'Support call', where: 'meet', with: ['John Carter'], host: 'Rafi Hasan', contact: 'John Carter' },
  { id: 'mo16', date: [NOV, 26], start: 11.5, dur: 0.75, title: 'Product demo · Lopez Partners', cal: 'team', kind: 'booked', type: 'Product demo', where: 'native', with: ['Ana Lopez'], host: 'Arif Sarkar', contact: 'Ana Lopez' },
  { id: 'mo17', date: [NOV, 26], start: 16, dur: 1, title: 'Focus: KB gap review', cal: 'me', kind: 'focus', where: 'none', with: [], host: 'Rafi Hasan' },
  ...shift('nightrota', 'Night shift rota changes', [[NOV, 30]], 'Mina Roy', 'From 30 Nov Mina Roy and Omar Faruk alternate Night shift weeks (22:00–06:00)'),

  { id: 'mo18', date: [DEC, 1], start: 10, dur: 0.5, title: 'Support call · Yuki Tanaka', cal: 'me', kind: 'booked', type: 'Support call', where: 'meet', with: ['Yuki Tanaka'], host: 'Rafi Hasan', contact: 'Yuki Tanaka' },
  { id: 'mo19', date: [DEC, 2], start: 14, dur: 0.75, title: 'Pricing follow-up · Northwind', cal: 'team', kind: 'booked', type: 'Product demo', where: 'native', with: ['Sam Patel'], host: 'Sara Ali', contact: 'Sam Patel' },
  { id: 'mo20', date: [DEC, 8], start: 11, dur: 0.5, title: 'Quarterly review · Carter & Co', cal: 'me', kind: 'booked', type: 'Consultation', where: 'meet', with: ['John Carter'], host: 'Rafi Hasan', contact: 'John Carter' },
  { id: 'mo21', date: [DEC, 10], start: 15, dur: 1, title: 'Quarterly planning follow-up', cal: 'outlook', kind: 'external', where: 'meet', with: ['Sara Ali'], host: 'Arif Sarkar' },
  { id: 'mo22', date: [DEC, 11], start: 17, dur: 1, title: 'School meeting', cal: 'google', kind: 'external', where: 'none', with: [], host: 'Rafi Hasan' },
  ...shift('holrota', 'Holiday shift rota', [[DEC, 14]], 'Arif Sarkar', 'Rota for 21 Dec – 3 Jan published in Team › Schedule'),
  { id: 'mo23', date: [DEC, 15], start: 10, dur: 0.5, title: 'Support call · Sam Patel', cal: 'me', kind: 'booked', type: 'Support call', where: 'native', with: ['Sam Patel'], host: 'Rafi Hasan', contact: 'Sam Patel' },
  ...shift('everota', 'Evening shift rota changes', [[DEC, 24]], 'Omar Faruk', 'Omar Faruk moves to the Morning shift until 3 Jan'),
]

// Task blocks from Home › My calendar (block: { uid, task, date 'YYYY-MM-DD', start/len in minutes })
// as calendar events: date [monthIndex, day], start/dur in hours. Only tasks assigned to `me`.
export function taskBlockEvents(blocks, tasks, me) {
  const byId = new Map(tasks.map((t) => [t.id, t]))
  return blocks.flatMap((b) => {
    const t = byId.get(b.task)
    if (!t || t.assignee !== me) return []
    const [, m, d] = b.date.split('-').map(Number)
    return [{ id: `tb-${b.uid}`, date: [m - 1, d], start: b.start / 60, dur: b.len / 60, title: t.title, cal: 'tasks', kind: 'task', where: 'none', with: [], host: me, done: !!t.done, task: t, block: b }]
  })
}

// date helpers shared by the week and month views
const WEEK0 = new Date(2026, 10, 16) // Monday of the current week
export const TODAY_DATE = new Date(2026, 10, 17)
export const dateOf = (e) => (e.date ? new Date(e.year ?? 2026, e.date[0], e.date[1]) : new Date(2026, 10, 16 + (e.day ?? 1)))
export const weekPos = (d) => {
  const diff = Math.round((d - WEEK0) / 864e5)
  return { offset: Math.floor(diff / 7), day: ((diff % 7) + 7) % 7 }
}
export const monthOff = (d) => (d.getFullYear() - 2026) * 12 + d.getMonth() - 10 // 0 = November 2026
export const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
export const fmtDay = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
// Monday-first weeks covering month `off` (0 = November 2026), leading/trailing days included
export function monthCells(off) {
  const first = new Date(2026, 10 + off, 1)
  const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7))
  const last = new Date(2026, 11 + off, 0)
  const end = new Date(last); end.setDate(last.getDate() + (6 - ((last.getDay() + 6) % 7)))
  const cells = []
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) cells.push(new Date(d))
  return { first, cells }
}
