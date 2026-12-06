// Mock data for the Acme client portal (customer: Marco Rossi, Rossi Labs). Today is Tue 17 Nov 2026.
// Requests are not copied here: the portal reads the shared request store (src/pages/tickets/store.js),
// so it shows the same ids, subjects, status and conversation as the desk, and changes go both ways.
import { threadFor } from '../../pages/tickets/data'

export const STATUS = {
  approval: { label: 'Waiting for approval', tone: 'warn' },
  open: { label: 'Open', tone: 'info' },
  progress: { label: 'In progress', tone: 'acc' },
  waiting: { label: 'Awaiting your reply', tone: 'warn' },
  resolved: { label: 'Resolved', tone: 'ok' },
}

// Dashboard status → what the client sees
const PORTAL_STATUS = { Open: 'open', 'In progress': 'progress', 'Pending customer': 'waiting', Resolved: 'resolved', Closed: 'resolved' }
// Dashboard card column → step on the client's "Linked work" tracker (Planned · In progress · In review · Done)
const PORTAL_STEP = { New: 'Planned', Backlog: 'Planned', 'To do': 'Planned', Investigating: 'In progress', 'In progress': 'In progress', 'Code review': 'In review', QA: 'In review', Done: 'Done', Deployed: 'Done' }
// Work tracked on the Rossi Labs project board (Phase 2 board below) rather than on an internal card.
const PROJECT_STEP = { 1047: 'In progress', 1032: 'Done' }
const ENGINEERS = ['Lena Kraus', 'Kai Chen']

/** A desk request as the client sees it. */
export function toPortal(r) {
  const last = [...threadFor(r)].reverse().find((m) => m.kind === 'customer' || m.kind === 'agent')
  return {
    id: r.id, subject: r.subject, product: r.product, agent: r.assignee,
    status: r.approval?.state === 'Waiting' && r.status !== 'Closed' ? 'approval' : PORTAL_STATUS[r.status] ?? 'open',
    requester: r.contact.name, participants: r.participants ?? [], updated: r.updated, opened: r.created,
    csat: r.csat, csatComment: r.csatComment, closed: r.status === 'Closed', approval: r.approval,
    by: last ? (last.kind === 'customer' ? last.who : last.who) : r.assignee || 'Acme Support',
    card: PROJECT_STEP[r.id] ?? (r.card ? PORTAL_STEP[r.card.column] ?? 'In progress' : undefined),
  }
}
/** The requests of one company, newest first (the store keeps new requests on top). Internal child requests and trackers never show. */
export const portalRequests = (rows, company) => rows.filter((r) => r.contact?.company === company && !r.tracker && r.contact?.tag !== 'internal').map(toPortal)
/** The requests one person can see in the chat widget's Requests space. */
export const requestsOf = (rows, email) => rows.filter((r) => r.contact?.email === email && !r.tracker).map(toPortal)
/** The conversation the client sees: no internal notes, only customer-visible events. */
export const portalThread = (r, me) => threadFor(r)
  .filter((m) => m.kind === 'customer' || m.kind === 'agent' || (m.kind === 'event' && m.pub))
  .map((m, i) => (m.kind === 'event'
    ? { id: i, sys: true, time: m.at, text: m.text }
    : { id: i, who: m.who, you: m.kind === 'customer' && m.who === me, role: m.kind === 'agent' ? (ENGINEERS.includes(m.who) ? 'Acme Engineering' : 'Acme Support') : undefined, time: m.at, text: m.text, files: m.files }))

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

// Help center articles come from the one article list (src/data/articles.js), filtered to what is shown in the portal.

export const CHANGELOG = [
  { v: '2.4.2', date: 'Thu 19 Nov', upcoming: true, items: [['Fixed', 'Login loop on Safari 17'], ['Fixed', 'CSV export now includes custom field columns']] },
  { v: '2.4.1', date: '12 Nov', items: [['Improved', 'The chat widget follows your visitors’ dark mode setting']] },
  { v: '2.4', date: '9 Nov', items: [['New', 'Saved views for Contacts, shareable with your team'], ['Improved', 'CSV export is up to 3× faster on large lists'], ['Fixed', 'Deal amounts rounding in reports']] },
  { v: '2.3.2', date: '5 Nov', items: [['Improved', 'Webhook delivery history shows response bodies'], ['Fixed', 'Duplicate contacts created by some form submissions']] },
  { v: '2.3', date: '22 Oct', items: [['New', 'SAML single sign-on on the Business plan'], ['New', 'Audit log export']] },
]
export const CL_TONE = { New: 'acc', Improved: 'info', Fixed: 'ok' }




export const NOTIFS = [
  { id: 'n1', text: 'Lena Kraus replied on #1041', time: '2h ago', unread: true, to: '/requests/1041' },
  { id: 'n2', text: '#1047 is waiting for your reply', time: 'Yesterday', unread: true, to: '/requests/1047' },
  { id: 'n3', text: 'Recording of "SSO setup session" is ready', time: '10 Nov', to: '/meetings' },
]

export const ME = { name: 'Marco Rossi', email: 'marco@rossilabs.it', company: 'Rossi Labs', role: 'Head of operations', zone: 'Europe/Rome (GMT+1)' }

// People with access come from the portal settings store (src/pages/portal-admin/store.js): same list and roles as the admin page.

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
