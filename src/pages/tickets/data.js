// Mock requests for the Requests (Tickets) section. Today: Tue 17 Nov 2026.
import { CUSTOMERS } from '../../data/mock'

const c = (name) => CUSTOMERS.find((x) => x.name === name)

// sla: { label, tone, kind } — kind: first reply | next reply | resolution
// thread: inbox thread id (opens /inbox/...?t=<id>) · card: linked project card (ids follow src/pages/projects/data.js)
export const REQUESTS = [
  { id: 1052, subject: 'Export stops at 1,000 rows', contact: c('Priya Mehta'), product: 'Acme CRM', priority: 'Normal', status: 'In progress', assignee: 'Rafi Hasan',
    sla: { label: '1d 6h', kind: 'Resolution' }, source: 'Chat', category: 'Bug', tags: ['export', 'trial'], created: '10:39', updated: 'Just now', thread: 't1' },
  { id: 1047, subject: 'Webhook retries for deal updates', contact: c('Marco Rossi'), product: 'Acme CRM', priority: 'Normal', status: 'Pending customer', assignee: 'Rafi Hasan',
    sla: { label: 'Paused', kind: 'Resolution' }, source: 'Portal', category: 'Integrations', tags: ['webhooks', 'phase-2'], card: { id: 'WEB-251', column: 'In progress', board: 'Web App' }, created: 'Thu 12 Nov', updated: 'Yesterday' },
  { id: 1046, subject: 'Pipeline report counts some deals twice', contact: { name: 'Giulia Bianchi', email: 'giulia@rossilabs.it', company: 'Rossi Labs', country: 'Italy', product: 'Acme CRM', tag: 'client' }, product: 'Acme CRM', priority: 'Normal', status: 'Open', assignee: 'Tanvir Ahmed',
    sla: { label: '5h 20m', kind: 'First reply' }, source: 'Portal', category: 'Bug', tags: ['reports'], created: '09:52', updated: '48m ago', participants: ['Marco Rossi'],
    body: 'The pipeline report for Q4 shows four deals twice when I group by owner. Marco is copied because he owns the report.' },
  { id: 1044, subject: 'Payment webhooks delayed since this morning', contact: { name: 'Ivan Petrov', email: 'ivan@tallinnpay.ee', company: 'Tallinn Pay', country: 'Estonia', product: 'Acme Pay', tag: 'client' }, product: 'Acme Pay', priority: 'High', status: 'In progress', assignee: 'Lena Kraus',
    sla: { label: '5h 10m', kind: 'Resolution' }, source: 'Chat', category: 'Developers', tags: ['webhooks', 'INC-263'], card: { id: 'WEB-232', column: 'In progress', board: 'Web App' }, created: '09:20', updated: '30m ago' },
  { id: 1042, subject: 'November invoice $40 too high after plan change', contact: c('John Carter'), product: 'Acme Pay', priority: 'Urgent', status: 'Open', assignee: 'Rafi Hasan',
    sla: { label: '25m', tone: 'warn', kind: 'Next reply' }, source: 'Chat', category: 'Billing', tags: ['refund', 'proration'], card: { id: 'PAY-262', column: 'New', board: 'Billing board' }, created: '10:35', updated: '4m ago', thread: 't2', amount: '$40.00', facts: [['Plan', '$80 per month']] },
  { id: 1041, subject: 'Login fails on Safari 17', contact: c('Marco Rossi'), product: 'Acme CRM', priority: 'High', status: 'In progress', assignee: 'Lena Kraus',
    sla: { label: '6h', kind: 'Resolution' }, source: 'Chat', category: 'Bug', tags: ['safari', 'login'], card: { id: 'WEB-247', column: 'Code review', board: 'Web App' }, created: 'Fri 13 Nov', updated: '2h ago', facts: [['Browser', 'Safari 17.1 · macOS']] },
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

/** Teammates who have the same request open right now (Freshdesk agent collision). doing: 'viewing' | 'replying'. */
export const COLLISION = {
  1042: [{ who: 'Lena Kraus', doing: 'viewing' }],
  1036: [{ who: 'Kai Chen', doing: 'replying' }],
  1044: [{ who: 'Kai Chen', doing: 'viewing' }],
}

export const isOpenRequest = (r) => r.status !== 'Resolved' && r.status !== 'Closed'
const isOpen = isOpenRequest

// Counts are always taken from the list (no fixed totals), so the views, the KPI row and the footer agree.
export const VIEWS = {
  'all-open': { filter: isOpen, sub: 'Every open request across Acme CRM, Acme Pay and Acme Store' },
  mine: { filter: (r) => isOpen(r) && r.assignee === 'Rafi Hasan', sub: 'Open requests assigned to you' },
  unassigned: { filter: (r) => isOpen(r) && !r.assignee, sub: 'Waiting for an owner. New ones route to agents on the current shift.' },
  'sla-breached': { filter: (r) => isOpen(r) && r.sla.breached, sub: 'Past an SLA target. The Support lead on shift has been notified.' },
  pending: { filter: (r) => r.status === 'Pending customer', sub: 'Waiting on the customer. SLA timers are paused.' },
  resolved: { filter: (r) => !isOpen(r), sub: 'Resolved and closed requests' },
}

export const PRIORITY_TONE = { Urgent: 'bad', High: 'warn', Normal: undefined, Low: undefined }
export const STATUS_TONE = { Open: 'acc', 'In progress': 'info', 'Pending customer': 'warn', Resolved: 'ok', Closed: undefined }
export const STATUSES = ['Open', 'In progress', 'Pending customer', 'Resolved', 'Closed']
export const PRIORITIES = ['Urgent', 'High', 'Normal', 'Low']
export const CATEGORIES = ['General', 'Account', 'Billing', 'Bug', 'Data', 'Developers', 'Feature request', 'Integrations', 'Returns']
export const AGENTS = ['Rafi Hasan', 'Lena Kraus', 'Sara Ali', 'Tanvir Ahmed', 'Omar Faruk', 'Mina Roy']
/** Agents in AGENTS who are on the Morning shift now (Tue 17 Nov, 10:40). "Auto" assigns to the one with the fewest open requests. */
export const ON_SHIFT = ['Rafi Hasan', 'Lena Kraus', 'Sara Ali']
export const autoAssignee = (rows) => [...ON_SHIFT].sort((a, b) => rows.filter((r) => isOpen(r) && r.assignee === a).length - rows.filter((r) => isOpen(r) && r.assignee === b).length)[0]

/** The SLA policy (Requests › SLA policies) that applies to a request: first match wins. */
export const policyOf = (r) => (r.contact.tag === 'vip' || r.priority === 'Urgent' ? 'VIP & urgent'
  : ['trial', 'visitor'].includes(r.contact.tag) ? 'Trial & visitors' : `Client – ${r.product}`)
export const slaHref = (r) => `/tickets/sla?policy=${encodeURIComponent(policyOf(r))}`

/* ---------------- conversation of a request ----------------
 * Entry: { kind: 'customer' | 'agent' | 'note' | 'event', who, at, text, files?, pub? }.
 * `pub` on an event: the customer sees it in the client portal. Notes are never shown to customers.
 * A request's thread = its seed (below, or a short generated one) + request.log (what happened in this session,
 * kept in the shared store so the desk and the client portal show the same conversation). */
const SEED_THREADS = {
  1042: [
    { kind: 'customer', who: 'John Carter', at: '10:31', text: 'Hi, my invoice for November shows $120 but I am on the $80 plan. Can you check?', files: ['INV-20931.pdf'] },
    { kind: 'agent', who: 'Rafi Hasan', at: '10:34', text: 'Hi John, I can see the invoice. It looks like the plan change on 3 Nov was prorated twice. I am raising this with billing now.' },
    { kind: 'event', text: 'Created from chat by Rafi Hasan · /create-ticket', at: '10:35' },
    { kind: 'event', text: 'Linked card PAY-262 added to Billing board · New', at: '10:35' },
    { kind: 'note', who: 'Rafi Hasan', at: '10:36', text: 'Proration ran twice on the 3 Nov plan change. Refund $40 to the original card once Lena confirms the fix.' },
    { kind: 'customer', who: 'John Carter', at: '10:36', text: 'Thanks. Will the extra $40 come back to the same card?' },
  ],
  1041: [
    { kind: 'customer', who: 'Marco Rossi', at: '13 Nov, 10:04', text: 'Since this morning two of our users on Safari 17 get sent back to the login page after entering their password. Chrome works fine.' },
    { kind: 'agent', who: 'Rafi Hasan', at: '13 Nov, 10:21', text: 'Thanks Marco. I can reproduce this on Safari 17.1. I have passed it to our engineers and linked it to their work item, so you will see updates here.' },
    { kind: 'event', pub: true, text: 'Linked work moved to In progress', at: '14 Nov' },
    { kind: 'agent', who: 'Lena Kraus', at: 'Today, 08:40', text: 'Found it: a cookie setting Safari now blocks. The fix is in review and ships with Acme CRM 2.4.2 on Thursday 19 Nov.', visible: true },
    { kind: 'event', pub: true, text: 'Linked work moved to In review', at: 'Today, 08:42' },
  ],
  1047: [
    { kind: 'customer', who: 'Marco Rossi', at: '12 Nov, 14:20', text: 'When a deal changes stage our webhook endpoint sometimes times out, and we never get that event again. Can Acme retry failed deliveries?' },
    { kind: 'agent', who: 'Rafi Hasan', at: '12 Nov, 15:02', text: 'Retries exist for contact events today. Deal events are being added by our engineers as part of your Phase 2 work.' },
    { kind: 'event', pub: true, text: 'Linked work moved to In progress', at: '13 Nov' },
    { kind: 'agent', who: 'Rafi Hasan', at: 'Yesterday, 16:45', text: 'Quick question so we pick the right default: should a failed delivery be retried 5 times over 24 hours, or would you prefer a shorter window?' },
  ],
  1032: [
    { kind: 'customer', who: 'Marco Rossi', at: '9 Nov, 09:30', text: 'We need SSO for our 40 users before the Phase 2 rollout. Our identity provider is Okta.' },
    { kind: 'agent', who: 'Rafi Hasan', at: '9 Nov, 10:05', text: 'Happy to help. Let us set it up together on a short call tomorrow, I have sent you an invite.' },
    { kind: 'event', pub: true, text: 'SSO set up and tested on a call', at: '10 Nov' },
    { kind: 'agent', who: 'Rafi Hasan', at: 'Yesterday, 15:10', text: 'SAML is set up and tested with two users. Has everyone signed in once? Then you can turn on "Require SSO" in Settings, Security, and I will close this request.' },
  ],
}
const IN_REVIEW = ['Code review', 'QA', 'In review']

export function threadFor(r) {
  const log = r.log ?? []
  if (SEED_THREADS[r.id]) return [...SEED_THREADS[r.id], ...log]
  const who = r.contact.name
  const t = [
    { kind: 'event', text: `Created from ${String(r.source ?? 'chat').toLowerCase()} · ${r.created}`, at: r.created },
    { kind: 'customer', who, at: r.created, text: r.body || `${r.subject}. This started a few days ago and is affecting our team. Can you take a look?`, files: r.files },
  ]
  // A request made in this session has nothing else yet: nobody has replied.
  if (r.isNew) return [...t, ...log]
  const replied = r.assignee && r.sla?.kind !== 'First reply'
  if (replied) t.push({ kind: 'agent', who: r.assignee, at: r.created, text: `Hi ${who.split(' ')[0]}, thanks for the details. I'm looking into it now and will update you here.` })
  if (r.card) t.push({ kind: 'event', pub: true, text: `Linked card ${r.card.id} is in ${r.card.column} on ${r.card.board}`, at: r.updated })
  if (r.card && IN_REVIEW.includes(r.card.column)) t.push({ kind: 'agent', who: r.assignee || 'Lena Kraus', at: r.updated, text: 'The fix is ready and in review. We expect to ship it in the next release.', visible: true })
  if (r.status === 'Pending customer') t.push({ kind: 'agent', who: r.assignee || 'Rafi Hasan', at: r.updated, text: `Could you confirm this works on your side now? We'll keep the request open until we hear back.` })
  if (!isOpen(r)) {
    t.push({ kind: 'agent', who: r.assignee || 'Rafi Hasan', at: r.updated, text: 'This is done on our side. Let us know if anything else comes up.' })
    t.push({ kind: 'event', pub: true, text: `${r.status} · CSAT survey sent${r.csat ? ` · rated ${r.csat}` : ''}`, at: r.updated })
  }
  return [...t, ...log]
}

/* ---------------- macros ----------------
 * Seed for the macro store (./macros.js). Actions are plain lines; macroEffect() below reads them:
 * "Status → X", "Priority → X", "Assign to: X", "Add tag: x", "Remove tag: x", "Reply…" (sends the text below),
 * "Internal note…" (adds the text below as a note), "Create linked card…". */
export const MACROS = [
  { id: 'm1', name: 'Refund issued', owner: 'Shared', used: 214, updated: '3d ago', category: 'Billing',
    actions: ['Status → Pending customer', 'Add tag: refund', 'Reply: refund confirmation'],
    body: 'Hi {{contact.first_name}}, we have issued a refund of {{amount}} to your original payment method. It usually shows up within 5–7 business days.' },
  { id: 'm2', name: 'Ask for browser and steps', owner: 'Shared', used: 168, updated: '2w ago', category: 'Bug',
    actions: ['Status → Pending customer', 'Reply: ask for details'],
    body: 'Thanks for reporting this. Could you tell us your browser version and the steps that lead to the problem? A screenshot helps a lot.' },
  { id: 'm3', name: 'Escalate to engineering', owner: 'Shared', used: 97, updated: '5d ago', category: 'Bug',
    actions: ['Create linked card', 'Priority → High', 'Internal note: escalation template'],
    body: 'Escalated to engineering. Card created with the steps and logs from request #{{request.id}}.' },
  { id: 'm4', name: 'Trial extension (7 days)', owner: 'Shared', used: 61, updated: '1mo ago', category: 'Account',
    actions: ['Add tag: trial-extended', 'Status → Resolved', 'Reply: extension confirmation'],
    body: 'Good news: your Acme CRM trial now runs for 7 more days. Let us know if you want a quick walkthrough.' },
  { id: 'm5', name: 'Duplicate charge check', owner: 'Rafi Hasan', used: 23, updated: 'Yesterday', category: 'Billing',
    actions: ['Add tag: duplicate-charge', 'Assign to: Tanvir Ahmed', 'Internal note: check payout log'],
    body: 'Checking the payout log for a duplicate capture on this account.' },
  { id: 'm6', name: 'Close – no response', owner: 'Shared', used: 340, updated: '2mo ago', category: 'General',
    actions: ['Status → Resolved', 'Reply: closing notice'],
    body: "We haven't heard back, so we're closing this request for now. Just reply to reopen it." },
]

/** Fill the placeholders of a macro's text for one request. */
export const fillMacro = (text = '', r) => text
  .replaceAll('{{contact.first_name}}', r.contact.name.split(' ')[0])
  .replaceAll('{{request.id}}', String(r.id))
  .replaceAll('{{agent.name}}', 'Rafi Hasan')
  .replaceAll('{{amount}}', r.amount ?? 'the full amount')

/** What a macro does to a request: { patch, card, note, reply, text, summary }. */
export function macroEffect(m, r) {
  const patch = {}
  let tags = [...(r.tags ?? [])]
  let card = false; let note = false; let reply = false
  m.actions.forEach((a) => {
    let x
    if ((x = a.match(/^Status → (.+)$/)) && STATUSES.includes(x[1])) patch.status = x[1]
    else if ((x = a.match(/^Priority → (.+)$/)) && PRIORITIES.includes(x[1])) patch.priority = x[1]
    else if ((x = a.match(/^Assign to: (.+)$/))) patch.assignee = x[1]
    else if ((x = a.match(/^Add tag: (.+)$/))) { if (!tags.includes(x[1])) tags = [...tags, x[1]] }
    else if ((x = a.match(/^Remove tag: (.+)$/))) tags = tags.filter((t) => t !== x[1])
    else if (/^Create linked card/.test(a)) card = true
    else if (/^Internal note/.test(a)) note = true
    else if (/^Reply/.test(a)) reply = true
  })
  if (tags.join('|') !== (r.tags ?? []).join('|')) patch.tags = tags
  const summary = [patch.status && `status ${patch.status}`, patch.priority && `priority ${patch.priority}`, patch.assignee && `assigned to ${patch.assignee}`, patch.tags && 'tags updated'].filter(Boolean).join(', ')
  return { patch, card, note, reply, text: fillMacro(m.body, r), summary }
}

/* ---------------- AI reply draft ----------------
 * What "Draft with AI" writes for a request: built from its conversation, linked card and status.
 * The caller spends AI credits (src/data/aiCredits.js) before using it. */
export function aiReplyDraft(r) {
  const name = r.contact.name.split(' ')[0]
  if (r.amount) return `Hi ${name}, I have checked this: the plan change was prorated twice, so the November invoice was ${r.amount} too high. I am refunding ${r.amount} to your original card. It usually shows within 5–7 business days, and I will confirm here once it is sent.`
  if (r.status === 'Pending customer') return `Hi ${name}, just checking in on this. Did the last step work on your side? If anything is still off, reply here and I will pick it up straight away.`
  if (!isOpen(r)) return `Hi ${name}, glad this is sorted. If anything about "${r.subject}" comes back, reply here and the request reopens.`
  if (r.card && IN_REVIEW.includes(r.card.column)) return `Hi ${name}, good news: the fix for "${r.subject}" is ready and in review. We expect it in the next release, and I will confirm here when it is live.`
  if (r.card) return `Hi ${name}, our engineers are working on "${r.subject}" (it is in ${r.card.column} on their board). I will update you here as soon as it moves.`
  return `Hi ${name}, thanks for the details about "${r.subject}". I am looking into it now and will update you here within a few hours.`
}
