// Mock requests for the Requests (Tickets) section. Today: Tue 17 Nov 2026.
import { CUSTOMERS } from '../../data/mock'

const c = (name) => CUSTOMERS.find((x) => x.name === name)

// sla: { label, tone, kind } — kind: first reply | next reply | resolution
// thread: inbox thread id (opens /inbox/...?t=<id>) · card: linked project card (ids follow src/pages/projects/data.js)
export const REQUESTS = [
  { id: 1052, subject: 'Export stops at 1,000 rows', contact: c('Priya Mehta'), product: 'Acme CRM', priority: 'Normal', status: 'In progress', assignee: 'Rafi Hasan',
    sla: { label: '1d 6h', kind: 'Resolution' }, source: 'Chat', category: 'Bug', tags: ['export', 'trial'], created: '10:39', updated: 'Just now' },
  { id: 1047, subject: 'Webhook retries for deal updates', contact: c('Marco Rossi'), product: 'Acme CRM', priority: 'Normal', status: 'Pending customer', assignee: 'Rafi Hasan',
    sla: { label: 'Paused', kind: 'Resolution' }, source: 'Portal', category: 'Integrations', tags: ['webhooks', 'phase-2'], card: { id: 'WEB-251', column: 'In progress', board: 'Web App' }, created: 'Thu 12 Nov', updated: 'Yesterday' },
  { id: 1044, subject: 'Payment webhooks delayed since this morning', contact: { name: 'Ivan Petrov', email: 'ivan@tallinnpay.ee', company: 'Tallinn Pay', country: 'Estonia', product: 'Acme Pay', tag: 'client' }, product: 'Acme Pay', priority: 'High', status: 'In progress', assignee: 'Lena Kraus',
    sla: { label: '5h 10m', kind: 'Resolution' }, source: 'Chat', category: 'Developers', tags: ['webhooks', 'INC-263'], card: { id: 'WEB-232', column: 'In progress', board: 'Web App' }, created: '09:20', updated: '30m ago' },
  { id: 1042, subject: 'November invoice $40 too high after plan change', contact: c('John Carter'), product: 'Acme Pay', priority: 'Urgent', status: 'Open', assignee: 'Rafi Hasan',
    sla: { label: '25m', tone: 'warn', kind: 'Next reply' }, source: 'Chat', category: 'Billing', tags: ['refund', 'proration'], card: { id: 'PAY-262', column: 'New', board: 'Billing board' }, created: '10:35', updated: '4m ago', thread: 't2' },
  { id: 1041, subject: 'Login fails on Safari 17', contact: c('Marco Rossi'), product: 'Acme CRM', priority: 'High', status: 'In progress', assignee: 'Lena Kraus',
    sla: { label: '6h', kind: 'Resolution' }, source: 'Chat', category: 'Bug', tags: ['safari', 'login'], card: { id: 'WEB-247', column: 'Code review', board: 'Web App' }, created: 'Fri 13 Nov', updated: '40m ago' },
  { id: 1040, subject: 'Refund not received after 10 days', contact: c('Yuki Tanaka'), product: 'Acme Pay', priority: 'High', status: 'Open', assignee: 'Rafi Hasan',
    sla: { label: '1h 12m over', tone: 'bad', kind: 'Next reply', breached: true }, source: 'Email', category: 'Billing', tags: ['refund'], card: { id: 'PAY-251', column: 'Waiting on customer', board: 'Billing board' }, created: 'Mon 16 Nov', updated: '1h ago' },
  { id: 1039, subject: 'CSV export missing custom field columns', contact: c('Marco Rossi'), product: 'Acme CRM', priority: 'Normal', status: 'In progress', assignee: 'Tanvir Ahmed',
    sla: { label: '2d', kind: 'Resolution' }, source: 'Chat', category: 'Bug', tags: ['export'], card: { id: 'WEB-239', column: 'QA', board: 'Web App' }, created: 'Fri 13 Nov', updated: '3h ago', thread: 't4' },
  { id: 1038, subject: "Can't invite teammates to workspace", contact: c('Priya Mehta'), product: 'Acme CRM', priority: 'Normal', status: 'Open', assignee: null,
    sla: { label: '3h 40m', kind: 'First reply' }, source: 'Chat', category: 'Account', tags: ['trial'], created: '10:05', updated: '35m ago' },
  { id: 1037, subject: 'Partner portal access for sub-accounts', contact: c('Ana Lopez'), product: 'Acme CRM', priority: 'Normal', status: 'Pending customer', assignee: 'Tanvir Ahmed',
    sla: { label: 'Paused', kind: 'Resolution' }, source: 'Chat', category: 'Account', tags: ['partner', 'portal'], created: 'Mon 16 Nov', updated: 'Yesterday', thread: 't5' },
  { id: 1036, subject: 'Webhook retries returning 502', contact: c('Yuki Tanaka'), product: 'Acme Pay', priority: 'Urgent', status: 'In progress', assignee: 'Rafi Hasan',
    sla: { label: '3h 35m', kind: 'Resolution' }, source: 'Chat', category: 'Developers', tags: ['webhooks', 'INC-263'], card: { id: 'WEB-232', column: 'In progress', board: 'Web App' }, created: '10:15', updated: '8m ago', thread: 't7' },
  { id: 1035, subject: 'Invoice PDF shows wrong VAT', contact: c('John Carter'), product: 'Acme Pay', priority: 'Normal', status: 'Open', assignee: 'Omar Faruk',
    sla: { label: '1d 2h', kind: 'Resolution' }, source: 'Email', category: 'Billing', tags: ['invoice'], card: { id: 'PAY-264', column: 'New', board: 'Billing board' }, created: 'Mon 16 Nov', updated: '2h ago' },
  { id: 1034, subject: 'Custom field not saving on deals', contact: c('Marco Rossi'), product: 'Acme CRM', priority: 'Normal', status: 'In progress', assignee: 'Rafi Hasan',
    sla: { label: '2d', kind: 'Resolution' }, source: 'Portal', category: 'Bug', tags: ['deals'], created: 'Thu 12 Nov', updated: 'Yesterday' },
  { id: 1032, subject: 'Set up SSO for 40 users', contact: c('Marco Rossi'), product: 'Acme CRM', priority: 'Normal', status: 'Pending customer', assignee: 'Rafi Hasan',
    sla: { label: 'Paused', kind: 'Resolution' }, source: 'Portal', category: 'Account', tags: ['sso'], created: 'Mon 9 Nov', updated: 'Yesterday' },
  { id: 1031, subject: 'Two-factor codes arriving late', contact: c('Ana Lopez'), product: 'Acme CRM', priority: 'High', status: 'Open', assignee: 'Rafi Hasan',
    sla: { label: '4h 10m', kind: 'Next reply' }, source: 'Chat', category: 'Account', tags: ['2fa'], card: { id: 'PAY-248', column: 'Investigating', board: 'Billing board' }, created: 'Mon 16 Nov', updated: '3h ago' },
  { id: 1030, subject: 'Bulk import stuck at 80%', contact: c('Priya Mehta'), product: 'Acme CRM', priority: 'Normal', status: 'Open', assignee: null,
    sla: { label: '7h', kind: 'First reply' }, source: 'Form', category: 'Data', tags: ['import'], created: '09:20', updated: '30m ago' },
  { id: 1029, subject: 'Payout schedule for Japan accounts', contact: c('Yuki Tanaka'), product: 'Acme Pay', priority: 'Low', status: 'Pending customer', assignee: 'Tanvir Ahmed',
    sla: { label: 'Paused', kind: 'Resolution' }, source: 'Chat', category: 'Billing', tags: ['payouts'], created: 'Sat 14 Nov', updated: 'Mon' },
  { id: 1028, subject: 'API rate limit errors on /payments', contact: c('Sam Patel'), product: 'Acme Pay', priority: 'High', status: 'Open', assignee: null,
    sla: { label: '22m over', tone: 'bad', kind: 'First reply', breached: true }, source: 'Form', category: 'Developers', tags: ['api'], created: '08:40', updated: '22m ago' },
  { id: 1027, subject: 'Zapier trigger for new deals not listed', contact: c('Priya Mehta'), product: 'Acme CRM', priority: 'Low', status: 'Open', assignee: null,
    sla: { label: '1d 4h', kind: 'First reply' }, source: 'Email', category: 'Integrations', tags: ['zapier'], created: '07:55', updated: '2h ago' },
  { id: 1033, subject: 'Dark mode in the chat widget', contact: c('Sam Patel'), product: 'Acme CRM', priority: 'Low', status: 'Closed', assignee: 'Rafi Hasan',
    sla: { label: 'Met', tone: 'ok', kind: 'Resolution' }, source: 'Chat', category: 'Feature request', tags: ['widget'], card: { id: 'WEB-221', column: 'Deployed v2.4.1', board: 'Web App' }, created: 'Tue 3 Nov', updated: 'Mon', csat: 'Good' },
  { id: 1026, subject: 'Password reset email lands in spam', contact: c('Ana Lopez'), product: 'Acme CRM', priority: 'Normal', status: 'Resolved', assignee: 'Tanvir Ahmed',
    sla: { label: 'Met', tone: 'ok', kind: 'Resolution' }, source: 'Email', category: 'Account', tags: ['email'], created: 'Thu 12 Nov', updated: 'Yesterday', csat: 'Good' },
  { id: 1025, subject: 'Reports show wrong timezone', contact: c('John Carter'), product: 'Acme Pay', priority: 'Normal', status: 'Resolved', assignee: 'Omar Faruk',
    sla: { label: '2h over', tone: 'bad', kind: 'Resolution' }, source: 'Chat', category: 'Bug', tags: ['reports'], created: 'Tue 10 Nov', updated: 'Sat', csat: 'Bad' },
  { id: 1024, subject: 'Refund not visible to buyer', contact: { name: 'David Kim', email: 'david@kimfoods.kr', company: 'Kim Foods', country: 'South Korea', product: 'Acme Pay', tag: 'client' },
    product: 'Acme Pay', priority: 'Normal', status: 'Resolved', assignee: 'Rafi Hasan',
    sla: { label: 'Met', tone: 'ok', kind: 'Resolution' }, source: 'Chat', category: 'Billing', tags: ['refund'], created: 'Mon 16 Nov', updated: 'Mon', csat: 'Good', thread: 't12' },
  { id: 1009, subject: 'Change invoice address', contact: c('Marco Rossi'), product: 'Acme CRM', priority: 'Low', status: 'Resolved', assignee: 'Tanvir Ahmed',
    sla: { label: 'Met', tone: 'ok', kind: 'Resolution' }, source: 'Portal', category: 'Billing', tags: ['invoice'], created: 'Tue 27 Oct', updated: '28 Oct', csat: 'Good' },
  { id: 1019, subject: 'Return for order #4610', contact: { name: 'Emma Clarke', email: 'emma.clarke@gmail.com', company: '—', country: 'United Kingdom', product: 'Acme Store', tag: 'client' }, product: 'Acme Store', priority: 'Normal', status: 'Resolved', assignee: 'Rafi Hasan',
    sla: { label: 'Met', tone: 'ok', kind: 'Resolution' }, source: 'Chat', category: 'Returns', tags: ['return', 'refund'], created: 'Thu 29 Oct', updated: '29 Oct', csat: 'Good' },
]

// Linked card id → project space route (WEB-247 → /projects/web-app?card=WEB-247)
const SPACE_OF = { WEB: 'web-app', MOB: 'mobile-app', PAY: 'billing-board' }
export const cardHref = (id) => `/projects/${SPACE_OF[String(id).split('-')[0]] ?? 'everything'}?card=${id}`

const isOpen = (r) => r.status !== 'Resolved' && r.status !== 'Closed'

export const VIEWS = {
  'all-open': { filter: isOpen, total: 42, sub: 'Every open request across Acme CRM, Acme Pay and Acme Store' },
  mine: { filter: (r) => isOpen(r) && r.assignee === 'Rafi Hasan', total: 8, sub: 'Open requests assigned to you' },
  unassigned: { filter: (r) => isOpen(r) && !r.assignee, total: 9, sub: 'Waiting for an owner. New ones route to agents on the current shift.' },
  'sla-breached': { filter: (r) => isOpen(r) && r.sla.breached, total: 2, sub: 'Past an SLA target and escalated to the Support lead' },
  pending: { filter: (r) => r.status === 'Pending customer', total: 7, sub: 'Waiting on the customer. SLA timers are paused.' },
  resolved: { filter: (r) => !isOpen(r), total: 318, sub: 'Resolved and closed in the last 30 days' },
}

export const PRIORITY_TONE = { Urgent: 'bad', High: 'warn', Normal: undefined, Low: undefined }
export const STATUS_TONE = { Open: 'acc', 'In progress': 'info', 'Pending customer': 'warn', Resolved: 'ok', Closed: undefined }
export const STATUSES = ['Open', 'In progress', 'Pending customer', 'Resolved', 'Closed']
export const PRIORITIES = ['Urgent', 'High', 'Normal', 'Low']
export const AGENTS = ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Omar Faruk', 'Lena Kraus']

export const MACROS = [
  { id: 'm1', name: 'Refund issued', owner: 'Shared', used: 214, updated: '3d ago', category: 'Billing',
    actions: ['Status → Pending customer', 'Add tag: refund', 'Reply: refund confirmation'],
    body: 'Hi {{contact.first_name}}, we have issued a refund of {{amount}} to your original payment method. It usually shows up within 5–7 business days.' },
  { id: 'm2', name: 'Ask for browser and steps', owner: 'Shared', used: 168, updated: '2w ago', category: 'Bug',
    actions: ['Status → Pending customer', 'Reply: ask for details'],
    body: 'Thanks for reporting this. Could you tell us your browser version and the steps that lead to the problem? A screenshot helps a lot.' },
  { id: 'm3', name: 'Escalate to engineering', owner: 'Shared', used: 97, updated: '5d ago', category: 'Bug',
    actions: ['Create linked card on Web App board', 'Priority → High', 'Internal note: escalation template'],
    body: 'Escalated to engineering. Card created with the steps and logs from this request.' },
  { id: 'm4', name: 'Trial extension (7 days)', owner: 'Shared', used: 61, updated: '1mo ago', category: 'Account',
    actions: ['Add tag: trial-extended', 'Status → Resolved', 'Reply: extension confirmation'],
    body: 'Good news: your Acme CRM trial now runs for 7 more days. Let us know if you want a quick walkthrough.' },
  { id: 'm5', name: 'Duplicate charge check', owner: 'Rafi Hasan', used: 23, updated: 'Yesterday', category: 'Billing',
    actions: ['Add tag: duplicate-charge', 'Assign to: Billing team', 'Internal note: check payout log'],
    body: 'Checking the payout log for a duplicate capture on this account.' },
  { id: 'm6', name: 'Close – no response', owner: 'Shared', used: 340, updated: '2mo ago', category: 'General',
    actions: ['Status → Resolved', 'Reply: closing notice'],
    body: "We haven't heard back, so we're closing this request for now. Just reply to reopen it." },
]
