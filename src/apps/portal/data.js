// Mock data for the Acme client portal (customer: Marco Rossi, Rossi Labs). Today is Tue 17 Nov 2026.
// Requests are Marco's real requests from the dashboard (src/pages/tickets/data.js): same ids, subjects and status.
import { REQUESTS as DESK_REQUESTS } from '../../pages/tickets/data'

export const STATUS = {
  open: { label: 'Open', tone: 'info' },
  progress: { label: 'In progress', tone: 'acc' },
  waiting: { label: 'Awaiting your reply', tone: 'warn' },
  resolved: { label: 'Resolved', tone: 'ok' },
}

// Dashboard status → what the client sees
const PORTAL_STATUS = { Open: 'open', 'In progress': 'progress', 'Pending customer': 'waiting', Resolved: 'resolved', Closed: 'resolved' }
// Dashboard card column → step on the client's "Linked work" tracker (Planned · In progress · In review · Done)
const PORTAL_STEP = { Backlog: 'Planned', 'To do': 'Planned', 'In progress': 'In progress', 'Code review': 'In review', QA: 'In review', Done: 'Done' }
// Client-facing details the dashboard row doesn't carry: last update line, open date, and work tracked on the
// Rossi Labs project board (Phase 2 board below) rather than on an internal card.
const PORTAL_EXTRA = {
  1047: { updated: 'Yesterday', by: 'Rafi Hasan', opened: '12 Nov', card: 'In progress' },
  1041: { updated: '2h ago', by: 'Lena Kraus', opened: '13 Nov' },
  1039: { updated: '3h ago', by: 'Tanvir Ahmed', opened: '13 Nov' },
  1034: { updated: 'Yesterday', by: 'Rafi Hasan', opened: '12 Nov' },
  1032: { updated: 'Yesterday', by: 'Rafi Hasan', opened: '9 Nov', card: 'Done' },
  1009: { updated: '28 Oct', by: 'Tanvir Ahmed', opened: '27 Oct' },
}
export const REQUESTS = DESK_REQUESTS
  .filter((r) => r.contact?.email === 'marco@rossilabs.it')
  .map((r) => ({
    id: r.id, subject: r.subject, product: r.product, status: PORTAL_STATUS[r.status], agent: r.assignee,
    card: r.card ? PORTAL_STEP[r.card.column] : undefined, ...PORTAL_EXTRA[r.id],
  }))

export const THREAD_1041 = [
  { id: 1, who: 'Marco Rossi', you: true, time: '13 Nov, 10:04', text: 'Since this morning two of our users on Safari 17 get sent back to the login page after entering their password. Chrome works fine.' },
  { id: 2, who: 'Rafi Hasan', role: 'Acme Support', time: '13 Nov, 10:21', text: 'Thanks Marco. I can reproduce this on Safari 17.1. I have passed it to our engineers and linked it to their work item, so you will see updates here.' },
  { id: 3, sys: true, time: '14 Nov', text: 'Linked work moved to In progress' },
  { id: 4, who: 'Lena Kraus', role: 'Acme Engineering', time: 'Today, 08:40', text: 'Found it: a cookie setting Safari now blocks. The fix is in review and ships with Acme CRM 2.4.2 on Thursday 19 Nov.' },
  { id: 5, sys: true, time: 'Today, 08:42', text: 'Linked work moved to In review' },
]

export const CARDS = [
  { col: 'Planned', title: 'Data migration · 2019–2022 deals', meta: 'Starts 23 Nov' },
  { col: 'Planned', title: 'Team training session', meta: 'Thu 26 Nov' },
  { col: 'In progress', title: 'Webhooks for deal updates', meta: 'Linked to #1047', assignee: 'Kai Chen' },
  { col: 'In progress', title: 'Custom pipeline stages', meta: 'Due 20 Nov', assignee: 'Kai Chen' },
  { col: 'In review', title: 'Safari 17 login fix', meta: 'Linked to #1041', assignee: 'Lena Kraus' },
  { col: 'Done', title: 'SSO for 40 users', meta: 'Done 10 Nov' },
  { col: 'Done', title: 'Import 2023–2024 deals', meta: 'Done 6 Nov' },
  { col: 'Done', title: 'Workspace and roles set up', meta: 'Done 4 Nov' },
]

export const MILESTONES = [
  { name: 'Phase 1 · Setup', date: '4 Nov', state: 'done' },
  { name: 'Phase 2 · Integrations', date: '27 Nov', state: 'current', progress: true },
  { name: 'Phase 3 · Training & go-live', date: '11 Dec', state: 'next' },
]

// Times are Marco's (Europe/Rome, CET = GMT+1). The Phase 2 check-in is the team calendar's Thu 19 Nov
// Rossi Labs meeting: 16:00–16:45 in Dhaka (GMT+6) = 11:00–11:45 CET.
export const UPCOMING = [
  { id: 'u1', title: 'Phase 2 check-in', when: 'Thu 19 Nov · 11:00–11:45 CET', with: 'Rafi Hasan', type: 'Acme video meeting' },
  { id: 'u2', title: 'Team training session', when: 'Thu 26 Nov · 10:00–11:00 CET', with: 'Arif Sarkar', type: 'Acme video meeting' },
]
export const PAST = [
  { id: 'p1', title: 'SSO setup session', date: '10 Nov', len: '28:14', with: 'Rafi Hasan',
    summary: 'Configured SAML with Rossi Labs’ identity provider and tested sign-in with two users.',
    actions: ['Rossi Labs: enable "Require SSO" after Friday', 'Acme: send audit log export guide'] },
  { id: 'p2', title: 'Project kickoff', date: '3 Nov', len: '42:10', with: 'Arif Sarkar',
    summary: 'Agreed on three phases and a go-live date of 11 December. Data import starts with 2023–2024 deals.',
    actions: ['Rossi Labs: share deal export by 5 Nov', 'Acme: set up workspace and roles'] },
]

export const KB_CATS = [
  { name: 'Getting started', n: 8 }, { name: 'Contacts & data', n: 12 }, { name: 'Integrations', n: 9 },
  { name: 'Billing', n: 6 }, { name: 'Security & SSO', n: 5 }, { name: 'Pipelines & deals', n: 10 },
]
export const KB = [
  { id: 'k1', title: 'Set up SAML single sign-on', cat: 'Security & SSO', body: ['SSO is available on the Business plan.', 'In Settings → Security, choose SAML and paste your identity provider metadata URL.', 'Test with one user before turning on "Require SSO" for everyone.'] },
  { id: 'k2', title: 'Import deals from a CSV file', cat: 'Contacts & data', body: ['Go to Deals → Import and upload your file.', 'Match each column to a field. Custom fields must exist before the import.', 'You get an email when the import finishes.'] },
  { id: 'k3', title: 'Webhook events and retries', cat: 'Integrations', body: ['Webhooks are sent for contact, deal and pipeline changes.', 'Failed deliveries are retried 5 times over 24 hours.', 'See delivery history in Settings → Webhooks.'] },
  { id: 'k4', title: 'Export contacts as CSV', cat: 'Contacts & data', body: ['Open Contacts and pick a view.', 'Choose Export as CSV from the menu.', 'Large exports are emailed when ready.'] },
  { id: 'k5', title: 'Add and remove seats', cat: 'Billing', body: ['Admins can change seats in Settings → Billing.', 'New seats are charged pro rata.', 'Removed seats are credited at the end of the cycle.'] },
]

export const CHANGELOG = [
  { v: '2.4.2', date: 'Thu 19 Nov', upcoming: true, items: [['Fixed', 'Login loop on Safari 17'], ['Fixed', 'CSV export now includes custom field columns']] },
  { v: '2.4.1', date: '12 Nov', items: [['Improved', 'The chat widget follows your visitors’ dark mode setting']] },
  { v: '2.4', date: '9 Nov', items: [['New', 'Saved views for Contacts, shareable with your team'], ['Improved', 'CSV export is up to 3× faster on large lists'], ['Fixed', 'Deal amounts rounding in reports']] },
  { v: '2.3.2', date: '5 Nov', items: [['Improved', 'Webhook delivery history shows response bodies'], ['Fixed', 'Duplicate contacts created by some form submissions']] },
  { v: '2.3', date: '22 Oct', items: [['New', 'SAML single sign-on on the Business plan'], ['New', 'Audit log export']] },
]
export const CL_TONE = { New: 'acc', Improved: 'info', Fixed: 'ok' }


export const THREAD_1032 = [
  { id: 1, who: 'Marco Rossi', you: true, time: '9 Nov, 09:30', text: 'We need SSO for our 40 users before the Phase 2 rollout. Our identity provider is Okta.' },
  { id: 2, who: 'Rafi Hasan', role: 'Acme Support', time: '9 Nov, 10:05', text: 'Happy to help. Let us set it up together on a short call tomorrow, I have sent you an invite.' },
  { id: 3, sys: true, time: '10 Nov', text: 'Linked work moved to Done' },
  { id: 4, who: 'Rafi Hasan', role: 'Acme Support', time: 'Yesterday, 15:10', text: 'SAML is set up and tested with two users. Has everyone signed in once? Then you can turn on "Require SSO" in Settings, Security, and I will close this request.' },
]

export const THREAD_1047 = [
  { id: 1, who: 'Marco Rossi', you: true, time: '12 Nov, 14:20', text: 'When a deal changes stage our webhook endpoint sometimes times out, and we never get that event again. Can Acme retry failed deliveries?' },
  { id: 2, who: 'Rafi Hasan', role: 'Acme Support', time: '12 Nov, 15:02', text: 'Retries exist for contact events today. Deal events are being added by our engineers as part of your Phase 2 work.' },
  { id: 3, sys: true, time: '13 Nov', text: 'Linked work moved to In progress' },
  { id: 4, who: 'Rafi Hasan', role: 'Acme Support', time: 'Yesterday, 16:45', text: 'Quick question so we pick the right default: should a failed delivery be retried 5 times over 24 hours, or would you prefer a shorter window?' },
]

export const NOTIFS = [
  { id: 'n1', text: 'Lena Kraus replied on #1041', time: '2h ago', unread: true, to: '/requests/1041' },
  { id: 'n2', text: '#1047 is waiting for your reply', time: 'Yesterday', unread: true, to: '/requests/1047' },
  { id: 'n3', text: 'Recording of "SSO setup session" is ready', time: '10 Nov', to: '/meetings' },
]

export const ME = { name: 'Marco Rossi', email: 'marco@rossilabs.it', company: 'Rossi Labs', role: 'Head of operations', zone: 'Europe/Rome (GMT+1)' }

export const TEAM = [
  { name: 'Marco Rossi', email: 'marco@rossilabs.it', access: 'Admin' },
  { name: 'Giulia Bianchi', email: 'giulia@rossilabs.it', access: 'Can view and create requests' },
  { name: 'Luca Ferri', email: 'luca@rossilabs.it', access: 'View only' },
]

// Open slots in Rafi Hasan's Morning shift (09:00–17:00 GMT+6 = 04:00–12:00 CET), 45 minutes like the original
export const RESCHEDULE_SLOTS = [
  'Fri 20 Nov · 09:00–09:45 CET', 'Fri 20 Nov · 10:00–10:45 CET', 'Mon 23 Nov · 10:30–11:15 CET', 'Tue 24 Nov · 09:30–10:15 CET',
]

export const TRANSCRIPTS = {
  p1: [
    ['Rafi Hasan', '00:01:10', 'Let us start with the identity provider metadata. Can you paste the URL into Settings, Security?'],
    ['Marco Rossi', '00:02:02', 'Done. It says the certificate is valid until 2028.'],
    ['Rafi Hasan', '00:06:45', 'Good. Now sign in as Giulia in a private window to test.'],
    ['Marco Rossi', '00:08:30', 'That worked. When should we turn on Require SSO?'],
    ['Rafi Hasan', '00:09:05', 'After Friday, once everyone has signed in once. I will send the audit log guide too.'],
  ],
  p2: [
    ['Arif Sarkar', '00:00:40', 'Thanks for joining. The plan is three phases, with go-live on 11 December.'],
    ['Marco Rossi', '00:03:15', 'Our older deals go back to 2019. Can those come over too?'],
    ['Arif Sarkar', '00:04:02', 'Yes. We start with 2023 and 2024, then migrate 2019 to 2022 in Phase 2.'],
    ['Marco Rossi', '00:05:30', 'Great. I will share the deal export by the 5th.'],
  ],
}
