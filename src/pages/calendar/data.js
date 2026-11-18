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
  { id: 'e3', day: 0, start: 15, dur: 1, title: 'Sprint review · Web App', cal: 'team', kind: 'internal', where: 'meet', with: ['Lena Kraus', 'Kai Chen', 'Arif Sarkar'], host: 'Lena Kraus' },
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
  { id: 'e14', day: 3, start: 14, dur: 1, title: 'Onboarding workshop (group)', cal: 'team', kind: 'booked', type: 'Onboarding workshop', where: 'native', with: ['Leo Brandt', 'Hana Kim', '+4'], host: 'Tanvir Ahmed' },
  { id: 'e15', day: 4, start: 9.5, dur: 0.5, title: 'Support call · Yuki Tanaka', cal: 'me', kind: 'booked', type: 'Support call', where: 'meet', with: ['Yuki Tanaka'], host: 'Rafi Hasan', contact: 'Yuki Tanaka' },
  { id: 'e16', day: 4, start: 12, dur: 1, title: 'Team retro', cal: 'team', kind: 'internal', where: 'native', with: ['Lena Kraus', 'Tanvir Ahmed', 'Kai Chen'], host: 'Arif Sarkar' },
  { id: 'e17', day: 4, start: 16, dur: 0.5, title: 'Dentist', cal: 'google', kind: 'external', where: 'none', with: [], host: 'Rafi Hasan' },
]

export const CALENDARS = [
  { id: 'me', label: 'Rafi Hasan', group: 'My calendars', tone: 'accent' },
  { id: 'google', label: 'rafi.hasan@gmail.com', group: 'My calendars', tone: 'ok', sync: 'Google' },
  { id: 'outlook', label: 'rafi@acme.com', group: 'My calendars', tone: 'info', sync: 'Outlook' },
  { id: 'tasks', label: 'My task blocks', group: 'My calendars', tone: 'task', blocks: true },
  { id: 'team', label: 'Support & Sales team', group: 'Team', tone: 'warn' },
]

// Team availability for today (hours busy), shift from mock SHIFTS
export const TEAM_DAY = [
  { name: 'Rafi Hasan', shift: [9, 17], busy: [[9, 9.25], [10, 10.5], [11.5, 12], [13, 14], [16, 17]] },
  { name: 'Sara Ali', shift: [9, 17], busy: [[9.5, 10], [15, 15.75]] },
  { name: 'Tanvir Ahmed', shift: [14, 22], busy: [[14, 14.5], [17, 18]] },
  { name: 'Omar Faruk', shift: [14, 22], busy: [[15, 15.5]] },
  { name: 'Lena Kraus', shift: [9, 17], busy: [[10, 12], [15, 16]] },
  { name: 'Arif Sarkar', shift: [9, 17], busy: [[9, 9.5], [13, 13.5], [14, 16]] },
  { name: 'Mina Roy', shift: [22, 24], busy: [] },
]

export const BOOKINGS = [
  { id: 'b1', when: 'Today', time: '11:30 – 12:00', type: 'Support call', who: 'Daniel Weiss', email: 'daniel@weissdigital.de', host: 'Rafi Hasan', where: 'native', source: 'Chat · /book-call', status: 'upcoming', tag: 'inactive', reminders: 'Email sent · 1h chat reminder at 10:30' },
  { id: 'b2', when: 'Today', time: '15:00 – 15:45', type: 'Product demo', who: 'Sam Patel', email: 'sam@northwind.io', host: 'Sara Ali', where: 'native', source: 'Routing form', status: 'upcoming', tag: 'visitor', reminders: 'Email + SMS scheduled' },
  { id: 'b3', when: 'Wed 18 Nov', time: '10:00 – 10:30', type: 'Consultation', who: 'Ana Lopez', email: 'ana@lopezpartners.mx', host: 'Rafi Hasan', where: 'meet', source: 'Personal link', status: 'upcoming', tag: 'partner', reminders: 'Email scheduled' },
  { id: 'b4', when: 'Thu 19 Nov', time: '11:00 – 11:45', type: 'Product demo', who: 'Priya Mehta', email: 'priya@kitehq.com', host: 'Sara Ali', where: 'native', source: 'Chat · /book-call', status: 'upcoming', tag: 'trial', reminders: 'Email + chat thread' },
  { id: 'b5', when: 'Thu 19 Nov', time: '14:00 – 15:00', type: 'Onboarding workshop', who: 'Group · 6 of 10 seats', email: '', host: 'Tanvir Ahmed', where: 'native', source: 'Booking page', status: 'upcoming', tag: 'trial', reminders: 'Email scheduled' },
  { id: 'b6', when: 'Fri 20 Nov', time: '09:30 – 10:00', type: 'Support call', who: 'Yuki Tanaka', email: 'yuki@hoshi.jp', host: 'Rafi Hasan', where: 'meet', source: 'Client portal', status: 'upcoming', tag: 'vip', reminders: 'Email + SMS scheduled' },
  { id: 'b7', when: 'Mon 23 Nov', time: '16:00 – 16:30', type: 'Consultation', who: 'Ivo Novak', email: 'ivo@novak.hr', host: 'Sara Ali', where: 'meet', source: 'Booking page', status: 'unconfirmed', tag: 'visitor', reminders: 'Awaiting host confirmation' },
  { id: 'b8', when: 'Today', time: '10:00 – 10:30', type: 'Support call', who: 'John Carter', email: 'john@carterco.us', host: 'Rafi Hasan', where: 'meet', source: 'Client portal', status: 'past', tag: 'client', reminders: 'Notes ready · follow-up email sent', rec: 'm2' },
  { id: 'b9', when: 'Mon 16 Nov', time: '09:00 – 10:00', type: 'Onboarding', who: 'Priya Mehta', email: 'priya@kitehq.com', host: 'Rafi Hasan', where: 'native', source: 'Sequence email', status: 'past', tag: 'trial', reminders: 'Notes ready', rec: 'm3' },
  { id: 'b10', when: 'Fri 13 Nov', time: '15:00 – 15:30', type: 'Support call', who: 'Grace Okafor', email: 'grace@lagosmade.ng', host: 'Tanvir Ahmed', where: 'meet', source: 'Booking page', status: 'past', tag: 'churned', reminders: 'No-show · follow-up sent', noShow: true },
  { id: 'b11', when: 'Wed 18 Nov', time: '13:00 – 13:30', type: 'Support call', who: 'Mei Lin', email: 'mei@lin.studio', host: 'Omar Faruk', where: 'native', source: 'Booking page', status: 'cancelled', tag: 'visitor', reminders: 'Cancelled by invitee · "Found the answer in the help center"' },
]

export const EVENT_TYPES = [
  { id: 'et1', name: 'Support call', slug: 'support', dur: 30, where: 'native', assign: 'Round-robin · Support (on shift)', members: ['Rafi Hasan', 'Tanvir Ahmed', 'Omar Faruk', 'Mina Roy'], on: true, bookings: 42, desc: 'Get help from the Acme support team.' },
  { id: 'et2', name: 'Product demo', slug: 'demo', dur: 45, where: 'native', assign: 'Routing form → Sales', members: ['Sara Ali', 'Arif Sarkar'], on: true, bookings: 18, desc: 'A walkthrough of Acme CRM or Acme Pay for your team.' },
  { id: 'et3', name: 'Onboarding', slug: 'onboarding', dur: 60, where: 'meet', assign: 'Account owner', members: ['Rafi Hasan', 'Sara Ali', 'Tanvir Ahmed'], on: true, bookings: 11, desc: 'Set up your workspace with an Acme specialist.' },
  { id: 'et4', name: 'Consultation', slug: 'consultation', dur: 30, where: 'meet', assign: 'Priority · senior first', members: ['Rafi Hasan', 'Arif Sarkar', 'Sara Ali'], on: true, bookings: 7, desc: 'Talk through a specific workflow or integration.' },
  { id: 'et5', name: 'Onboarding workshop', slug: 'workshop', dur: 60, where: 'native', assign: 'Group · up to 10 invitees', members: ['Tanvir Ahmed'], on: true, bookings: 6, desc: 'Weekly group session for new trial teams.', group: 10 },
  { id: 'et6', name: 'Enterprise security review', slug: 'security', dur: 60, where: 'native', assign: 'Skill: Security', members: ['Rafi Hasan', 'Lena Kraus'], on: false, bookings: 2, desc: 'Hidden. Shared by link with enterprise prospects.' },
]

export const POLLS = [
  { id: 'p1', title: 'Rossi Labs · rollout kickoff', options: 4, votes: '3 of 5 voted', best: 'Mon 23 Nov · 14:00', status: 'Open' },
  { id: 'p2', title: 'Hoshi · Japan entity sign-off', options: 3, votes: '4 of 4 voted', best: 'Wed 25 Nov · 09:00', status: 'Booked' },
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
  { id: 'o1', date: 'Fri 27 Nov', note: 'Unavailable (leave approved)' },
  { id: 'o2', date: 'Thu 3 Dec', note: '13:00 – 17:00 only' },
]

export const ROUTING_FORMS = [
  { id: 'rf1', name: 'Book a demo', used: 'acme.ezydesk.com/demo', submissions: 132, questions: [
    { id: 'q1', label: 'Which product are you interested in?', type: 'Select', options: ['Acme CRM', 'Acme Pay', 'Both'] },
    { id: 'q2', label: 'How big is your team?', type: 'Select', options: ['1–10', '11–50', '51–200', '200+'] },
    { id: 'q3', label: 'Are you already an Acme customer?', type: 'Yes / No', options: ['Yes', 'No'] },
  ], routes: [
    { id: 'r1', when: 'Existing customer = Yes', to: 'Consultation', assign: 'Account owner (from CRM)' },
    { id: 'r2', when: 'Team size = 200+', to: 'Product demo', assign: 'Priority: Arif Sarkar, then Sara Ali' },
    { id: 'r3', when: 'Product = Acme Pay', to: 'Product demo', assign: 'Skill: Payments' },
    { id: 'r4', when: 'Otherwise', to: 'Product demo', assign: 'Round-robin: Sales' },
  ] },
  { id: 'rf2', name: 'Get support', used: 'Chat widget + client portal', submissions: 311, questions: [
    { id: 'q1', label: 'Which product?', type: 'Select', options: ['Acme CRM', 'Acme Pay'] },
    { id: 'q2', label: 'What do you need help with?', type: 'Select', options: ['Setup', 'Integrations', 'Bug', 'Other'] },
  ], routes: [
    { id: 'r1', when: 'Contact status = VIP', to: 'Support call', assign: 'Priority: senior agents' },
    { id: 'r2', when: 'Need = Setup', to: 'Onboarding', assign: 'Account owner (from CRM)' },
    { id: 'r3', when: 'Otherwise', to: 'Support call', assign: 'Round-robin: agents on shift' },
  ] },
]

export const RECORDINGS = [
  { id: 'm1', title: 'Discovery call · Kite HQ', date: '12 Nov · 14:00', dur: '32 min', where: 'native', host: 'Sara Ali', people: ['Sara Ali', 'Priya Mehta', 'Rafi Hasan'], contact: 'Priya Mehta', deal: 'Kite HQ · 20 seats', dealStage: 'Proposal', suggestStage: null, moved: 'Moved from Demo by Sara Ali on 12 Nov, as suggested',
    summary: 'Priya is evaluating three tools to replace spreadsheets for a 20-person ops and sales team. Main needs are SSO with Okta and audit logs. Budget is approved; decision expected by 30 Nov.',
    decisions: ['Run a full demo for the wider team on Thu 19 Nov', 'Trial extended to cover the demo date'],
    actions: [
      { id: 'a1', text: 'Send SSO setup docs', owner: 'Rafi Hasan', due: 'Today', task: true },
      { id: 'a2', text: 'Prepare pricing for 20 seats', owner: 'Sara Ali', due: 'Wed 18 Nov', task: true },
      { id: 'a3', text: 'Invite Hana to the demo', owner: 'Priya Mehta', due: 'Thu 19 Nov', task: false },
    ],
    transcript: [
      ['00:00', 'Sara Ali', 'Thanks for making time, Priya. Could you start with how the team works today?'],
      ['00:21', 'Priya Mehta', 'Sure. We track leads and support in two spreadsheets and it is falling apart at about twenty people.'],
      ['02:05', 'Priya Mehta', 'The two hard requirements are SSO with Okta and an audit log. Security will ask for both.'],
      ['02:31', 'Rafi Hasan', 'Both are on the Business plan. I can send the SSO setup guide after the call.'],
      ['14:48', 'Priya Mehta', 'We want to decide by the end of the month.'],
      ['15:10', 'Sara Ali', 'Then let us do a full demo with your team on Thursday.'],
    ] },
  { id: 'm2', title: 'Support call · John Carter', date: 'Today · 10:00', dur: '24 min', where: 'meet', host: 'Rafi Hasan', people: ['Rafi Hasan', 'John Carter'], contact: 'John Carter', deal: null,
    summary: 'John was charged twice for this month on the Acme Pay Business plan. Rafi confirmed the duplicate charge (request #1042) and the billing team is checking the renewal job before refunding.',
    decisions: ['Refund the duplicate charge once billing confirms the cause', 'Keep request #1042 open until the refund lands'],
    actions: [
      { id: 'a1', text: 'Confirm the refund to John and close request #1042', owner: 'Rafi Hasan', due: 'Wed 18 Nov', task: true },
    ],
    transcript: [
      ['00:00', 'Rafi Hasan', 'Hi John, I have request 1042 open here. Walk me through what you are seeing?'],
      ['00:30', 'John Carter', 'We were charged twice for November. Same amount, two minutes apart.'],
      ['03:12', 'Rafi Hasan', 'I can see both charges. Billing is checking the renewal job, and the duplicate will be refunded.'],
    ] },
  { id: 'm3', title: 'Onboarding · Kite HQ', date: '16 Nov · 09:00', dur: '58 min', where: 'native', host: 'Rafi Hasan', people: ['Rafi Hasan', 'Priya Mehta', 'Hana Kim'], contact: 'Priya Mehta', deal: 'Kite HQ · 20 seats', dealStage: 'Proposal', suggestStage: null,
    summary: 'Walked through contact import, mailbox connection and inbox setup. Their 5k-row CSV import stalls at 80%; Priya opened request #1030 for it.',
    decisions: ['Hana owns the workspace setup on their side'],
    actions: [{ id: 'a1', text: 'Share the inbox routing guide', owner: 'Rafi Hasan', due: 'Tue 17 Nov', task: true }],
    transcript: [['00:00', 'Rafi Hasan', 'Today we will get your contacts in and your mailbox connected.']] },
  { id: 'm4', title: 'Consultation · Ana Lopez', date: '15 Nov · 11:00', dur: '28 min', where: 'meet', host: 'Tanvir Ahmed', people: ['Tanvir Ahmed', 'Ana Lopez'], contact: 'Ana Lopez', deal: 'Brightway · pilot', dealStage: 'Qualified', suggestStage: 'Demo',
    summary: 'Ana wants to resell Acme CRM to two agency clients. Discussed partner pricing and a pilot with Brightway.',
    decisions: ['Start a pilot with Brightway in January'],
    actions: [{ id: 'a1', text: 'Send partner kit', owner: 'Tanvir Ahmed', due: 'Mon 16 Nov', task: true }],
    transcript: [['00:00', 'Tanvir Ahmed', 'Good to see you again, Ana.']] },
]

export const fmtH = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`

// Month view: everything outside the week above. date: [monthIndex, day] in 2026 (10 = Nov, 11 = Dec).
// kind 'allday' = team leave (sub: 'leave') and shift changes (sub: 'shift'); shown only in the month view.
const NOV = 10, DEC = 11
const series = (id, dates, base) => dates.map(([m, d]) => ({ with: [], ...base, id: `${id}-${m}-${d}`, date: [m, d] }))
const leave = (id, who, dates, cal = 'team') => series(id, dates, { title: `${who.split(' ')[0]} · Leave`, cal, kind: 'allday', sub: 'leave', where: 'none', host: who, note: cal === 'me' ? 'Leave approved · your booking slots are closed for the day' : 'Leave approved · removed from booking round-robin' })
const shift = (id, title, dates, host, note) => series(id, dates, { title, cal: 'team', kind: 'allday', sub: 'shift', where: 'none', host, note })

export const MONTH_EVENTS = [
  ...series('sync', [[NOV, 2], [NOV, 9], [NOV, 23], [NOV, 30], [DEC, 7], [DEC, 14], [DEC, 21], [DEC, 28]], { start: 13, dur: 0.5, title: 'Support lead sync', cal: 'me', kind: 'internal', where: 'meet', with: ['Arif Sarkar'], host: 'Rafi Hasan' }),
  ...series('sprint', [[NOV, 2], [NOV, 30], [DEC, 14], [DEC, 28]], { start: 15, dur: 1, title: 'Sprint review · Web App', cal: 'team', kind: 'internal', where: 'meet', with: ['Lena Kraus', 'Kai Chen', 'Arif Sarkar'], host: 'Lena Kraus' }),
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
  { id: 'mo9', date: [NOV, 15], start: 11, dur: 0.5, title: 'Consultation · Ana Lopez', cal: 'team', kind: 'booked', type: 'Consultation', where: 'meet', with: ['Ana Lopez'], host: 'Tanvir Ahmed', contact: 'Ana Lopez', done: true, rec: 'm4' },

  ...leave('tanvir', 'Tanvir Ahmed', [[NOV, 23], [NOV, 24]]),
  ...shift('evecover', 'Evening shift · Omar covers', [[NOV, 23], [NOV, 24]], 'Omar Faruk', 'Omar Faruk takes the Evening shift (14:00–22:00) while Tanvir is on leave'),
  { id: 'mo10', date: [NOV, 23], start: 16, dur: 0.5, title: 'Consultation · Ivo Novak', cal: 'team', kind: 'booked', type: 'Consultation', where: 'meet', with: ['Ivo Novak'], host: 'Sara Ali' },
  { id: 'mo11', date: [NOV, 24], start: 10, dur: 1, title: 'Onboarding · Kite HQ (part 2)', cal: 'me', kind: 'booked', type: 'Onboarding', where: 'native', with: ['Priya Mehta', 'Hana Kim'], host: 'Rafi Hasan', contact: 'Priya Mehta' },
  { id: 'mo12', date: [NOV, 25], start: 9, dur: 1, title: 'Hoshi · Japan entity sign-off', cal: 'me', kind: 'booked', type: 'Meeting poll', where: 'meet', with: ['Yuki Tanaka'], host: 'Rafi Hasan', contact: 'Yuki Tanaka' },
  { id: 'mo13', date: [NOV, 25], start: 14, dur: 1, title: 'Budget review', cal: 'outlook', kind: 'external', where: 'meet', with: ['Sara Ali'], host: 'Arif Sarkar' },
  { id: 'mo14', date: [NOV, 26], start: 9, dur: 0.25, title: 'Shift handover', cal: 'me', kind: 'internal', where: 'native', with: ['Mina Roy'], host: 'Rafi Hasan' },
  { id: 'mo15', date: [NOV, 26], start: 10, dur: 0.5, title: 'Support call · John Carter', cal: 'me', kind: 'booked', type: 'Support call', where: 'meet', with: ['John Carter'], host: 'Rafi Hasan', contact: 'John Carter' },
  { id: 'mo16', date: [NOV, 26], start: 11.5, dur: 0.75, title: 'Product demo · Lopez Partners', cal: 'team', kind: 'booked', type: 'Product demo', where: 'native', with: ['Ana Lopez'], host: 'Sara Ali', contact: 'Ana Lopez' },
  { id: 'mo17', date: [NOV, 26], start: 16, dur: 1, title: 'Focus: KB gap review', cal: 'me', kind: 'focus', where: 'none', with: [], host: 'Rafi Hasan' },
  ...leave('rafi', 'Rafi Hasan', [[NOV, 27]], 'me'),
  ...shift('nightrota', 'Night shift rota changes', [[NOV, 30]], 'Mina Roy', 'From 30 Nov Mina Roy and Omar Faruk alternate Night shift weeks (22:00–06:00)'),

  { id: 'mo18', date: [DEC, 1], start: 10, dur: 0.5, title: 'Support call · Yuki Tanaka', cal: 'me', kind: 'booked', type: 'Support call', where: 'meet', with: ['Yuki Tanaka'], host: 'Rafi Hasan', contact: 'Yuki Tanaka' },
  { id: 'mo19', date: [DEC, 2], start: 14, dur: 0.75, title: 'Pricing follow-up · Northwind', cal: 'team', kind: 'booked', type: 'Product demo', where: 'native', with: ['Sam Patel'], host: 'Sara Ali', contact: 'Sam Patel' },
  ...leave('mina', 'Mina Roy', [[DEC, 7], [DEC, 8], [DEC, 9]]),
  ...shift('nightcover', 'Night shift · Omar covers', [[DEC, 7], [DEC, 8], [DEC, 9]], 'Omar Faruk', 'Omar Faruk takes the Night shift (22:00–06:00) while Mina is on leave'),
  { id: 'mo20', date: [DEC, 8], start: 11, dur: 0.5, title: 'Quarterly review · Carter & Co', cal: 'me', kind: 'booked', type: 'Consultation', where: 'meet', with: ['John Carter'], host: 'Rafi Hasan', contact: 'John Carter' },
  { id: 'mo21', date: [DEC, 10], start: 15, dur: 1, title: 'Quarterly planning follow-up', cal: 'outlook', kind: 'external', where: 'meet', with: ['Sara Ali'], host: 'Arif Sarkar' },
  { id: 'mo22', date: [DEC, 11], start: 17, dur: 1, title: 'School meeting', cal: 'google', kind: 'external', where: 'none', with: [], host: 'Rafi Hasan' },
  ...shift('holrota', 'Holiday shift rota', [[DEC, 14]], 'Arif Sarkar', 'Rota for 21 Dec – 3 Jan published in Team & Shifts'),
  { id: 'mo23', date: [DEC, 15], start: 10, dur: 0.5, title: 'Support call · Sam Patel', cal: 'me', kind: 'booked', type: 'Support call', where: 'native', with: ['Sam Patel'], host: 'Rafi Hasan', contact: 'Sam Patel' },
  ...leave('sara', 'Sara Ali', [[DEC, 22], [DEC, 23]]),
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
export const dateOf = (e) => (e.date ? new Date(2026, e.date[0], e.date[1]) : new Date(2026, 10, 16 + e.day))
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
