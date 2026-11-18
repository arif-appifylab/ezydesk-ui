// Projects mock data. Today: Tue 17 Nov 2026. Viewer: Rafi Hasan.

export const TYPES = {
  Bug: 'bad',
  Feature: 'acc',
  'Support issue': 'warn',
  'System issue': 'bad',
  'Tech debt': undefined,
  Deployment: 'info',
  Milestone: 'ok',
}

export const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low']
export const PRIORITY_TONE = { Urgent: 'bad', High: 'warn', Medium: undefined, Low: undefined }

export const SPACES = {
  'web-app': {
    key: 'WEB',
    name: 'Web App',
    path: ['Engineering', 'Acme CRM'],
    product: 'Acme CRM',
    sprint: { name: 'Sprint 24', dates: '10 Nov – 23 Nov', start: '2026-11-10', done: 34, total: 52, daysLeft: 6 },
    statuses: ['Backlog', 'To do', 'In progress', 'Code review', 'QA', 'Done', 'Deployed'],
    members: ['Lena Kraus', 'Kai Chen', 'Tanvir Ahmed', 'Rafi Hasan'],
  },
  'mobile-app': {
    key: 'MOB',
    name: 'Mobile App',
    path: ['Engineering', 'Acme CRM'],
    product: 'Acme CRM',
    sprint: { name: 'Mobile sprint 11', dates: '11 Nov – 24 Nov', start: '2026-11-11', done: 19, total: 30, daysLeft: 7 },
    statuses: ['To do', 'In progress', 'In review', 'Ready for release', 'Released'],
    members: ['Kai Chen', 'Lena Kraus', 'Arif Sarkar'],
  },
  'billing-board': {
    key: 'PAY',
    name: 'Billing board',
    path: ['Support', 'Acme Pay'],
    product: 'Acme Pay',
    sprint: null,
    statuses: ['New', 'Investigating', 'Fix in progress', 'Waiting on customer', 'Resolved'],
    members: ['Tanvir Ahmed', 'Lena Kraus', 'Rafi Hasan', 'Omar Faruk'],
  },
}

// start/due are day-of-month in Nov 2026 unless a full ISO string is given
const c = (o) => ({ priority: 'Medium', tags: [], subtasks: [], comments: [], ...o })

export const CARDS = [
  // ---------- Web App (Sprint 24). Request links match src/pages/tickets/data.js.
  c({ id: 'WEB-259', space: 'web-app', status: 'Backlog', type: 'Support issue', title: 'Customers report slow inbox load on large accounts', assignee: null, priority: 'High', points: 3, due: '2026-11-24', source: 'Chat', contact: 'John Carter' }),
  c({ id: 'WEB-258', space: 'web-app', status: 'Backlog', type: 'Bug', title: 'Chat widget overlaps cookie banner on mobile Safari', assignee: null, points: 2, source: 'Chat', contact: 'Sam Patel' }),
  c({ id: 'WEB-261', space: 'web-app', status: 'To do', type: 'Feature', title: 'Saved filters on contact list', assignee: 'Kai Chen', points: 5, start: '2026-11-19', due: '2026-11-27', tags: ['crm'] }),
  c({ id: 'WEB-252', space: 'web-app', status: 'To do', type: 'Tech debt', title: 'Remove legacy session cookies', assignee: 'Lena Kraus', priority: 'Low', points: 2, due: '2026-11-30' }),
  c({ id: 'WEB-250', space: 'web-app', status: 'To do', type: 'Milestone', title: 'Release 2.4.2', assignee: 'Lena Kraus', due: '2026-11-19', points: 0 }),
  c({ id: 'WEB-232', space: 'web-app', status: 'In progress', type: 'Bug', title: 'Webhook retries returning 502', assignee: 'Lena Kraus', priority: 'Urgent', points: 3, start: '2026-11-13', due: '2026-11-18', ticket: '#1036', contact: 'Yuki Tanaka', source: 'Spike detection', pr: '#879', build: 'running', branch: 'fix/232-webhook-retries', tags: ['webhooks', 'INC-263'] }),
  c({ id: 'WEB-251', space: 'web-app', status: 'In progress', type: 'Feature', title: 'Retry webhooks for deal updates', assignee: 'Kai Chen', points: 3, start: '2026-11-13', due: '2026-11-24', ticket: '#1047', contact: 'Marco Rossi', source: 'Portal', branch: 'feat/251-deal-webhook-retries', tags: ['webhooks', 'phase-2'] }),
  c({ id: 'WEB-244', space: 'web-app', status: 'In progress', type: 'Feature', title: 'Per-product identity tags in contact sidebar', assignee: 'Kai Chen', priority: 'High', points: 8, start: '2026-11-10', due: '2026-11-25', tags: ['crm', 'chat'] }),
  c({ id: 'WEB-247', space: 'web-app', status: 'Code review', type: 'Bug', title: 'Login fails with null pointer on Safari 17', assignee: 'Lena Kraus', priority: 'Urgent', points: 3, start: '2026-11-12', due: '2026-11-18', ticket: '#1041', contact: 'Marco Rossi', source: 'Chat', pr: '#882', build: 'passed', branch: 'fix/247-login-null-pointer', detailed: true }),
  c({ id: 'WEB-239', space: 'web-app', status: 'QA', type: 'Bug', title: 'CSV export missing custom field columns', assignee: 'Tanvir Ahmed', points: 2, due: '2026-11-19', ticket: '#1039', contact: 'Marco Rossi', source: 'Form', pr: '#870', build: 'passed' }),
  c({ id: 'WEB-240', space: 'web-app', status: 'Done', type: 'Tech debt', title: 'Refactor auth service token refresh', assignee: 'Kai Chen', points: 5, start: '2026-11-09', due: '2026-11-20', pr: '#874', build: 'passed', branch: 'chore/240-auth-refresh' }),
  c({ id: 'WEB-236', space: 'web-app', status: 'Done', type: 'Feature', title: 'Bulk assign requests from list view', assignee: 'Kai Chen', points: 3, due: '2026-11-16' }),
  c({ id: 'WEB-221', space: 'web-app', status: 'Deployed', type: 'Feature', title: 'Dark mode in chat widget', assignee: 'Rafi Hasan', points: 5, due: '2026-11-12', version: 'v2.4.1', ticket: '#1033', contact: 'Sam Patel', source: 'Chat' }),
  c({ id: 'WEB-230', space: 'web-app', status: 'Deployed', type: 'Deployment', title: 'Release 2.4.1', assignee: 'Lena Kraus', points: 1, due: '2026-11-12', version: 'v2.4.1' }),

  // ---------- Mobile App
  c({ id: 'MOB-118', space: 'mobile-app', status: 'To do', type: 'Feature', title: 'Push notification for assigned requests', assignee: 'Kai Chen', priority: 'High', points: 5, start: '2026-11-18', due: '2026-11-24' }),
  c({ id: 'MOB-121', space: 'mobile-app', status: 'To do', type: 'Bug', title: 'Contact avatars blank on Android 15', assignee: null, points: 2, due: '2026-11-23', source: 'Chat', contact: 'Priya Mehta' }),
  c({ id: 'MOB-112', space: 'mobile-app', status: 'In progress', type: 'Feature', title: 'Offline drafts for chat replies', assignee: 'Kai Chen', points: 8, start: '2026-11-11', due: '2026-11-22', branch: 'feat/112-offline-drafts', pr: '#215', build: 'running' }),
  c({ id: 'MOB-115', space: 'mobile-app', status: 'In progress', type: 'Bug', title: 'App crashes when opening a merged thread', assignee: 'Lena Kraus', priority: 'Urgent', points: 3, start: '2026-11-15', due: '2026-11-18', source: 'Chat', contact: 'Marco Rossi' }),
  c({ id: 'MOB-109', space: 'mobile-app', status: 'In review', type: 'Feature', title: 'Shift status toggle in profile', assignee: 'Kai Chen', points: 3, due: '2026-11-19', pr: '#211', build: 'passed' }),
  c({ id: 'MOB-104', space: 'mobile-app', status: 'Ready for release', type: 'Bug', title: 'Keyboard covers composer on small iPhones', assignee: 'Lena Kraus', points: 2, due: '2026-11-17' }),
  c({ id: 'MOB-100', space: 'mobile-app', status: 'Released', type: 'Deployment', title: 'iOS 3.8.0 to App Store', assignee: 'Arif Sarkar', points: 1, due: '2026-11-10', version: '3.8.0' }),

  // ---------- Billing board (Acme Pay)
  c({ id: 'PAY-262', space: 'billing-board', status: 'New', type: 'Support issue', title: 'Proration applied twice on plan change', assignee: null, priority: 'Urgent', points: 2, due: '2026-11-18', ticket: '#1042', contact: 'John Carter', source: 'Chat' }),
  c({ id: 'PAY-264', space: 'billing-board', status: 'New', type: 'Support issue', title: 'Invoice PDF shows wrong VAT number', assignee: null, points: 1, ticket: '#1035', contact: 'John Carter', source: 'Email' }),
  c({ id: 'PAY-257', space: 'billing-board', status: 'Investigating', type: 'System issue', title: 'Payouts delayed for EUR accounts', assignee: 'Lena Kraus', priority: 'High', points: 5, start: '2026-11-16', due: '2026-11-19', source: 'Chat' }),
  c({ id: 'PAY-255', space: 'billing-board', status: 'Fix in progress', type: 'Feature', title: 'Refund confirmation email template', assignee: 'Tanvir Ahmed', points: 2, due: '2026-11-20' }),
  c({ id: 'PAY-251', space: 'billing-board', status: 'Waiting on customer', type: 'Support issue', title: 'Refund not received after 10 days', assignee: 'Omar Faruk', priority: 'High', points: 1, due: '2026-11-19', ticket: '#1040', contact: 'Yuki Tanaka', source: 'Email' }),
  c({ id: 'PAY-248', space: 'billing-board', status: 'Investigating', type: 'Bug', title: 'Two-factor codes arriving late', assignee: 'Lena Kraus', priority: 'High', points: 3, due: '2026-11-20', ticket: '#1031', contact: 'Ana Lopez', source: 'Chat' }),
]

// Rich detail for the showcase card; other cards get sensible defaults in the drawer.
export const CARD_DETAIL = {
  'WEB-247': {
    description: 'Customers on Safari 17 get a blank screen after entering their password. The session object is read before the SSO redirect resolves, so the user profile is null on first render.',
    watchers: ['Rafi Hasan', 'Arif Sarkar'],
    estimate: '4h',
    tracked: '3h 10m',
    sprint: 'Sprint 24',
    subtasks: [
      { t: 'Reproduce on Safari 17.1', done: true, who: 'Lena Kraus' },
      { t: 'Guard profile read until redirect resolves', done: true, who: 'Lena Kraus' },
      { t: 'Add regression test for SSO login', done: false, who: 'Kai Chen' },
      { t: 'Confirm fix with Marco', done: false, who: 'Rafi Hasan' },
    ],
    related: [{ id: 'WEB-240', rel: 'Depended on (done today)', title: 'Refactor auth service token refresh' }],
    docs: ['Release checklist'],
    aiReview: 'Small, focused change. Null guard added in two places; test covers the redirect path. No security concerns found.',
    comments: [
      { who: 'Marco Rossi', when: 'Yesterday 16:40', text: 'Still happening for two of our users this morning. Is there a workaround?', customer: true },
      { who: 'Lena Kraus', when: '09:12', text: 'Fix is in review and ships with 2.4.2 on Thursday. Chrome works in the meantime.', visible: true },
      { who: 'Rafi Hasan', when: '09:14', text: '@Lena Kraus thanks. Marco is a VIP, please ping me when it is deployed.' },
    ],
    activity: [
      'Lena Kraus moved to Code review · 08:55',
      'PR #882 opened from fix/247-login-null-pointer · 08:50',
      'Request #1041 status changed to In progress · Yesterday',
      'Created from chat by Rafi Hasan via /create-ticket · 12 Nov',
    ],
  },
}

export const TRIAGE = [
  { id: 'T-1', title: 'Inbox search times out on accounts with 50k+ threads', source: 'Chat', from: 'Marco Rossi · Acme CRM chat', when: '20 min ago', ai: { type: 'Support issue', space: 'Web App', priority: 'High' }, dup: 'WEB-259 Customers report slow inbox load on large accounts' },
  { id: 'T-2', title: 'Export to Excel drops leading zeros', source: 'Slack', from: '#support · Tanvir Ahmed', when: '1h ago', ai: { type: 'Bug', space: 'Web App', priority: 'Medium' }, dup: 'WEB-239 CSV export missing custom field columns' },
  { id: 'T-3', title: 'Spike: 14 chats about failed card payments', source: 'Spike detection', from: 'Acme Pay · last 30 min', when: '2h ago', ai: { type: 'System issue', space: 'Billing board', priority: 'Urgent' }, dup: null },
  { id: 'T-4', title: 'Add Zapier trigger for new deals', source: 'Form', from: 'Feature request form · Priya Mehta · request #1027', when: 'Yesterday', ai: { type: 'Feature', space: 'Web App', priority: 'Low' }, dup: null },
]

export const ROADMAP = [
  { id: 'R1', title: 'Identity tags per product', space: 'Web App', start: 0, len: 6, progress: 60, status: 'On track', owner: 'Kai Chen' },
  { id: 'R2', title: 'Release 2.4.2', space: 'Web App', start: 1, len: 1, progress: 70, status: 'On track', owner: 'Lena Kraus', milestone: true },
  { id: 'R3', title: 'Offline mode for mobile', space: 'Mobile App', start: 0, len: 5, progress: 35, status: 'At risk', owner: 'Kai Chen' },
  { id: 'R4', title: 'EUR payouts on new rails', space: 'Billing board', start: 2, len: 6, progress: 10, status: 'Planned', owner: 'Lena Kraus' },
  { id: 'R5', title: 'Saved views and Me mode', space: 'Web App', start: 4, len: 4, progress: 0, status: 'Planned', owner: 'Kai Chen' },
  { id: 'R6', title: 'Android 4.0 redesign', space: 'Mobile App', start: 6, len: 6, progress: 0, status: 'Planned', owner: 'Arif Sarkar' },
  { id: 'R7', title: 'Self-serve refunds in portal', space: 'Billing board', start: 8, len: 4, progress: 0, status: 'Planned', owner: 'Tanvir Ahmed' },
]

export const GOALS = [
  {
    id: 'G1', title: 'Cut first response time for Acme CRM to under 2 minutes', owner: 'Rafi Hasan', due: '31 Dec', status: 'On track', progress: 64,
    krs: [
      { t: 'Median first response under 2 min', cur: '2m 40s', target: '2m', progress: 55 },
      { t: 'Ship per-product identity tags', cur: 'In progress', target: 'Done', progress: 60, card: 'WEB-244' },
      { t: 'Backlog under 10 at each shift handover', cur: '14', target: '10', progress: 70 },
    ],
  },
  {
    id: 'G2', title: 'Stable Acme Pay billing for Q4', owner: 'Arif Sarkar', due: '31 Dec', status: 'At risk', progress: 38,
    krs: [
      { t: 'Zero proration errors on plan changes', cur: '1 open', target: '0', progress: 30, card: 'PAY-262' },
      { t: 'EUR payouts within 24h', cur: '41h', target: '24h', progress: 20, card: 'PAY-257' },
      { t: 'Refund template live', cur: 'In progress', target: 'Done', progress: 65, card: 'PAY-255' },
    ],
  },
  {
    id: 'G3', title: 'Mobile app rating 4.6+', owner: 'Kai Chen', due: '15 Jan', status: 'On track', progress: 72,
    krs: [
      { t: 'Crash-free sessions 99.5%', cur: '99.3%', target: '99.5%', progress: 80, card: 'MOB-115' },
      { t: 'Offline drafts released', cur: 'In progress', target: 'Done', progress: 50, card: 'MOB-112' },
    ],
  },
]

export const WORKLOAD = [
  { name: 'Lena Kraus', capacity: 20, days: [6, 7, 6, 5, 4], cards: 7 },
  { name: 'Kai Chen', capacity: 20, days: [5, 5, 4, 4, 3], cards: 7 },
  { name: 'Tanvir Ahmed', capacity: 12, days: [2, 3, 2, 0, 2], cards: 2 },
  { name: 'Rafi Hasan', capacity: 10, days: [1, 1, 2, 1, 0], cards: 1 },
  { name: 'Omar Faruk', capacity: 12, days: [1, 1, 0, 1, 1], cards: 1 },
  { name: 'Arif Sarkar', capacity: 8, days: [0, 1, 0, 0, 1], cards: 1 },
]
