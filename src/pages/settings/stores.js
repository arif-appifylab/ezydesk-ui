// Module-level stores for the Settings pages (state survives switching tab or page).
// Other sections read some of them: Reports reads channelsStore and messagesStore, Integrations reads apiStore.
import { TEAM } from '../../data/mock'
import { RENAMABLE } from '../../menu'
import { createStore, useStore } from './toast'

/* ---------------- Members, roles, invites, guests ---------------- */
const ROLE_OF = { 'Rafi Hasan': 'Admin', 'Arif Sarkar': 'Admin', 'Lena Kraus': 'Developer', 'Kai Chen': 'Developer', 'Leila Noor': 'Manager' }
const LAST = { 'Rafi Hasan': 'Active now', 'Lena Kraus': 'Active now', 'Tanvir Ahmed': 'Yesterday', 'Mina Roy': 'Today 06:02', 'Arif Sarkar': 'Active now', 'Kai Chen': '5 min ago', 'Sara Ali': 'Active now',
  'Omar Faruk': '2 days ago', 'Leila Noor': 'Active now', 'Joel Martin': '3 min ago', 'Ines Duarte': 'Yesterday', 'Jay Das': 'Yesterday', 'Nadia Islam': 'Today 06:00' }
const NO_2FA = ['Omar Faruk', 'Sara Ali']

/** Sections a role can be given rights on: the sidebar items (by their id in menu.js) plus Settings. */
export const PERM_ITEMS = [...RENAMABLE, { id: 'settings', label: 'Settings', group: 'Settings' }]
const AGENT_EDIT = ['my-work', 'my-calendar', 'inbox', 'visitors', 'chat', 'comments', 'requests', 'contacts', 'deals', 'kb', 'docs', 'calendar', 'bookings', 'meetings', 'handover']
const DEV_EDIT = ['my-work', 'my-calendar', 'boards', 'requests', 'status', 'docs', 'chat', 'calendar']
const DEFAULT_PERMS = {
  Admin: () => [true, true, true],
  Manager: (id) => [true, true, id !== 'settings'],
  Agent: (id) => [!['settings', 'automations'].includes(id), AGENT_EDIT.includes(id), false],
  Developer: (id) => [!['contacts', 'deals', 'campaigns', 'settings'].includes(id), DEV_EDIT.includes(id), id === 'boards'],
  Viewer: (id) => [id !== 'settings', false, false],
}
const permsFor = (role) => Object.fromEntries(PERM_ITEMS.map((s) => [s.id, (DEFAULT_PERMS[role] ?? DEFAULT_PERMS.Viewer)(s.id)]))
/** Rights that are not a section (Intercom splits report access, export and drill-in; Zendesk has "view audit log"). */
export const EXTRA_RIGHTS = [
  { id: 'reports', group: 'Reports', label: 'Open reports', desc: 'See Reports and dashboards shared with them.' },
  { id: 'export', group: 'Reports', label: 'Export CSV and schedule reports', desc: 'Download CSV or PDF and set up scheduled deliveries.', needs: 'reports' },
  { id: 'drill', group: 'Reports', label: 'Drill in to conversations', desc: 'Open the conversations and requests behind a chart.', needs: 'reports' },
  { id: 'audit', group: 'Security', label: 'View the audit log', desc: 'See every change by members, API keys and AI agents.' },
]
const EXTRA_DEFAULT = {
  Admin: ['reports', 'export', 'drill', 'audit'], Manager: ['reports', 'export', 'drill'], Agent: ['reports'], Developer: ['reports', 'drill'], Viewer: [],
}
const extraFor = (id) => Object.fromEntries(EXTRA_RIGHTS.map((r) => [r.id, (EXTRA_DEFAULT[id] ?? []).includes(r.id)]))
// ai.mcp: members can connect their own AI app (Claude, Codex, Cursor) through the EzyDesk MCP server.
// ai.use: members can use EzyDesk's built-in AI (drafts, summaries, Ask AI), which spends workspace AI credits.
const role = (id, desc) => ({ id, name: id, desc, perms: permsFor(id), extra: extraFor(id), ai: { use: id !== 'Viewer', mcp: id !== 'Viewer', assign: ['Admin', 'Manager', 'Developer'].includes(id), approve: ['Admin', 'Manager'].includes(id) } })
export const newCustomRole = (name) => ({ id: `role-${Date.now()}`, name, custom: true, desc: 'Starts with Viewer access. Tick what this role can do.', perms: permsFor('Viewer'), extra: extraFor('Viewer'), ai: { use: false, mcp: false, assign: false, approve: false } })

export const accessStore = createStore({
  members: TEAM.map((m) => ({ name: m.name, role: ROLE_OF[m.name] ?? 'Agent', twofa: !NO_2FA.includes(m.name), off: false, last: LAST[m.name] ?? '—' })),
  roles: [
    role('Admin', 'Full access, including settings.'),
    role('Manager', 'Manage teams, schedules, reports and all work.'),
    role('Agent', 'Conversations, requests, contacts and their own tasks.'),
    role('Developer', 'Boards, requests and incidents.'),
    role('Viewer', 'Read-only access to the sections they are added to.'),
  ],
  invites: [
    { id: 1, email: 'leo@acme.com', role: 'Developer', team: 'Engineering', shift: 'Morning', sent: '5 hours ago', by: 'Arif Sarkar' },
    { id: 2, email: 'farah@acme.com', role: 'Agent', team: 'Support', shift: 'Evening', sent: '2 days ago', by: 'Rafi Hasan' },
  ],
  guests: [
    { id: 1, name: 'Priya Mehta', email: 'priya@kitehq.com', company: 'Kite HQ', access: 'Board: Web App (view)', expires: '31 Dec 2026' },
    { id: 2, name: 'Jonas Weber', email: 'jonas@pixelforge.dev', company: 'Pixelforge', access: 'Board: Mobile App (edit)', expires: '15 Jan 2027' },
    { id: 3, name: 'Ana Lopez', email: 'ana@lopezpartners.mx', company: 'Lopez Partners', access: 'Doc space: Support (view)', expires: 'No expiry' },
  ],
})
export const useAccess = () => useStore(accessStore)[0]
export const roleName = (roles, id) => roles.find((r) => r.id === id)?.name ?? id

/* ---------------- Channels ---------------- */
/** Channel types that are also an Integrations app: the app's connected state is the channel's. */
export const CHANNEL_APP = { facebook: 'facebook', instagram: 'instagram', whatsapp: 'whatsapp', telegram: 'telegram', viber: 'viber', sms: 'twilio' }
export const channelsStore = createStore([
  { id: 'w1', type: 'web', name: 'Acme CRM widget', addr: 'app.acmecrm.com', product: 'acme-crm', team: 'Support', tag: 'Lead', status: 'ok', meta: '7 open conversations' },
  { id: 'w2', type: 'web', name: 'Acme Pay widget', addr: 'acmepay.io', product: 'acme-pay', team: 'Payments support', tag: 'Lead', status: 'ok', meta: '5 open conversations' },
  { id: 'w3', type: 'web', name: 'Acme Store widget', addr: 'shop.acme.com', product: 'acme-store', team: 'Store support', tag: 'Lead', status: 'ok', meta: '6 open conversations' },
  { id: 'e1', type: 'email', name: 'support@acmecrm.com', addr: 'Forwarding to crm-7f2k@in.ezydesk.app', fwd: 'crm-7f2k@in.ezydesk.app', product: 'acme-crm', team: 'Support', tag: 'Known lead', status: 'ok', meta: 'Send-as verified' },
  { id: 'e2', type: 'email', name: 'help@acmepay.io', addr: 'Forwarding to pay-31cx@in.ezydesk.app', fwd: 'pay-31cx@in.ezydesk.app', product: 'acme-pay', team: 'Payments support', tag: 'Known lead', status: 'ok', meta: 'Send-as verified' },
  { id: 'e3', type: 'email', name: 'orders@shop.acme.com', addr: 'Forwarding to store-9a0c@in.ezydesk.app', fwd: 'store-9a0c@in.ezydesk.app', product: 'acme-store', team: 'Store support', tag: 'Known lead', status: 'warn', issue: 'Send-as not verified. Replies go out from store-9a0c@in.ezydesk.app until the DNS records are added.', meta: 'DNS records missing' },
  { id: 'f1', type: 'facebook', name: 'Acme Store', addr: 'facebook.com/acmestore · 24.1k followers', product: 'acme-store', team: 'Store support', tag: 'Lead', status: 'ok', meta: 'Messenger + comments', comments: true },
  { id: 'f2', type: 'facebook', name: 'Acme CRM', addr: 'facebook.com/acmecrm · 8.3k followers', product: 'acme-crm', team: 'Sales', tag: 'Lead', status: 'ok', meta: 'Messenger only', comments: false },
  { id: 'i1', type: 'instagram', name: '@acme.store', addr: 'Business account · 41.6k followers', product: 'acme-store', team: 'Store support', tag: 'Lead', status: 'ok', meta: 'DMs, stories, comments', comments: true },
  // appIssue: the problem is the app's (Integrations shows the same warning); fixing it in either place clears both.
  { id: 'i2', type: 'instagram', name: '@acmepay', addr: 'Business account · 5.2k followers', product: 'acme-pay', team: 'Payments support', tag: 'Lead', status: 'warn', appIssue: true, issue: 'Access token expires in 3 days. Reconnect to keep receiving DMs.', meta: 'Token expiring', comments: true },
  { id: 'a1', type: 'whatsapp', route: 'twilio', name: '+1 415 555 0142', addr: 'Acme Store · via Twilio · Quality: High', display: 'Acme Store', product: 'acme-store', team: 'Store support', tag: 'Client', status: 'ok', meta: '8 templates' },
  { id: 'a3', type: 'whatsapp', route: 'meta', name: '+1 415 555 0178', addr: 'Acme CRM · Meta Cloud API · Quality: High', display: 'Acme CRM', product: 'acme-crm', team: 'Support', tag: 'Client', status: 'ok', meta: '2 templates' },
  { id: 'a2', type: 'whatsapp', route: 'meta', name: '+44 20 7946 0958', addr: 'Acme Pay · Meta Cloud API · Quality: Medium', display: 'Acme Pay', product: 'acme-pay', team: 'Payments support', tag: 'Client', status: 'ok', meta: '3 templates' },
  { id: 't1', type: 'telegram', name: '@AcmePayBot', addr: 't.me/AcmePayBot', product: 'acme-pay', team: 'Payments support', tag: 'Lead', status: 'ok', meta: 'Private chats' },
  { id: 'v1', type: 'viber', name: 'Acme Store', addr: 'Viber bot · viber://pa?chatURI=acmestore', product: 'acme-store', team: 'Store support', tag: 'Lead', status: 'ok', meta: 'Webhook active' },
  { id: 'd1', type: 'discord', name: 'Acme Dev server', addr: 'Forum #help · ticket emoji in #general and #api', forum: '#help', product: 'acme-pay', team: 'Payments support', tag: 'Lead', status: 'ok', meta: 'Forum + ticket emoji' },
  { id: 's1', type: 'sms', name: '+1 415 555 0199', addr: 'Twilio · US local number', product: 'acme-store', team: 'Store support', tag: 'Client', status: 'ok', meta: 'Opt-out: STOP' },
])
export const useChannels = () => useStore(channelsStore)[0]

export const templatesStore = createStore([
  { id: 1, num: 'a1', name: 'order_shipped', cat: 'Utility', lang: 'English (US)', body: 'Hi {{1}}, your order {{2}} has shipped with {{3}}. Track it here: {{4}}', status: 'Approved', updated: '2 Nov' },
  { id: 2, num: 'a1', name: 'order_confirmation', cat: 'Utility', lang: 'English (US)', body: 'Thanks for your order {{1}}. We will message you when it ships.', status: 'Approved', updated: '2 Nov' },
  { id: 3, num: 'a1', name: 'follow_up_after_chat', cat: 'Utility', lang: 'English (US)', body: 'Hi {{1}}, following up on your question about {{2}}. Reply here any time.', status: 'Approved', updated: '28 Oct' },
  { id: 4, num: 'a1', name: 'abandoned_cart_reminder', cat: 'Marketing', lang: 'English (US)', body: 'You left {{1}} in your cart. Complete your order with code {{2}} for 10% off.', status: 'Pending', updated: 'Today' },
  { id: 5, num: 'a1', name: 'return_label', cat: 'Utility', lang: 'English (US)', body: 'Your return for order {{1}} is approved. Download your label: {{2}}', status: 'Approved', updated: '19 Oct' },
  { id: 6, num: 'a1', name: 'black_friday_early', cat: 'Marketing', lang: 'English (US)', body: 'Black Friday starts early for you. Shop now.', status: 'Rejected', reason: 'Missing opt-out text', updated: '14 Nov' },
  { id: 7, num: 'a2', name: 'payout_delayed', cat: 'Utility', lang: 'English (UK)', body: 'Hi {{1}}, your payout {{2}} is delayed. Our team is on it and will update you.', status: 'Approved', updated: '10 Oct' },
  { id: 8, num: 'a2', name: 'verify_login', cat: 'Authentication', lang: 'English (UK)', body: '{{1}} is your Acme Pay verification code.', status: 'Approved', updated: '10 Oct' },
  { id: 9, num: 'a2', name: 'reply_to_request', cat: 'Utility', lang: 'English (UK)', body: 'Hi {{1}}, we replied to your request {{2}}. Reply here to continue.', status: 'Approved', updated: '22 Oct' },
  { id: 10, num: 'a3', name: 'reply_to_request', cat: 'Utility', lang: 'English (US)', body: 'Hi {{1}}, we replied to your request {{2}}. Reply here to continue.', status: 'Approved', updated: '5 Nov' },
  { id: 11, num: 'a3', name: 'trial_ending', cat: 'Marketing', lang: 'English (US)', body: 'Hi {{1}}, your Acme CRM trial ends on {{2}}. Reply here if you want help choosing a plan.', status: 'Approved', updated: '5 Nov' },
  // Used by the seeded CRM campaigns (Black Friday early access, review request).
  { id: 12, num: 'a1', name: 'bf_early_access', cat: 'Marketing', lang: 'English (US)', body: 'Hi {{1}}, Black Friday starts early for you. Get {{2}} off everything until Sunday with code {{3}}. Reply STOP to opt out.', status: 'Approved', updated: '15 Nov', button: 'Shop now' },
  { id: 13, num: 'a1', name: 'review_request', cat: 'Marketing', lang: 'English (US)', body: 'Hi {{1}}, your order {{2}} was delivered. How did we do? It takes 30 seconds.', status: 'Approved', updated: '4 Nov', button: 'Leave a review' },
])

/* ---------------- API keys and webhooks ---------------- */
// A failed delivery is retried with backoff for up to 3 days (8 attempts, as Stripe does); `attempt` / `next` show where it is.
const log = (events, bad) => events.slice(0, 4).map((ev, i) => ({ id: i + 1, ev, code: bad && i % 2 === 0 ? 503 : 200, ms: bad && i % 2 === 0 ? 2012 : 96 + i * 43, when: `10:${38 - i * 9}:0${4 + i}`, ...(bad && i % 2 === 0 ? { attempt: 3 - i / 2, next: i ? '11:10' : '10:52' } : {}) }))
// owner: emailed when the endpoint keeps failing and is turned off. failingSince: first failure of the current run.
const hook = (id, url, events, status, rate, last, owner, failingSince) => ({ id, url, events, status, rate, last, owner, failingSince, on: true, log: log(events, status === 'bad') })
export const apiStore = createStore({
  keys: [
    { id: 1, name: 'Website signup sync', key: 'ezy_live_…4f2a', scopes: 'CRM: write', expires: 'Never', by: 'Sara Ali', created: '2 Sep 2026', used: '3 min ago' },
    { id: 2, name: 'Billing service', key: 'ezy_live_…9c1d', scopes: 'Requests, CRM: write', expires: 'Never', by: 'Lena Kraus', created: '18 Jul 2026', used: '1 hour ago' },
    { id: 3, name: 'Data warehouse export', key: 'ezy_live_…02be', scopes: 'All: read', expires: 'Never', by: 'Arif Sarkar', created: '4 May 2026', used: 'Yesterday' },
    { id: 4, name: 'Old Zapier key', key: 'ezy_live_…7a90', scopes: 'All: write', expires: 'Never', by: 'Rafi Hasan', created: '9 Jan 2026', used: '64 days ago' },
  ],
  hooks: [
    hook(1, 'https://api.acme.com/hooks/ezydesk', ['request.created', 'request.status_changed', 'card.moved', 'contact.tag_changed'], 'ok', '99.8%', '200 · 2 min ago', 'Lena Kraus'),
    hook(2, 'https://hooks.slack.com/services/T04…/B07…', ['incident.created'], 'ok', '100%', '200 · today 09:01', 'Kai Chen'),
    hook(3, 'https://warehouse.acme.com/ingest', ['thread.resolved', 'meeting.completed'], 'bad', '72.4%', '503 · 14 min ago', 'Lena Kraus', 'Today 10:26'),
  ],
  sandbox: { on: true, reset: '2 Nov 2026' },
})
export const useApi = () => useStore(apiStore)[0]

/* ---------------- Imports ---------------- */
export const importsStore = createStore([
  { id: 1, source: 'Trello', what: 'Board “Web App roadmap” → Web App', items: '412 cards', status: 'done', by: 'Lena Kraus', when: '12 Nov 2026', to: '/projects/web-app' },
  { id: 2, source: 'CSV', what: 'contacts-export.csv → Contacts', items: '2,318 contacts', status: 'warn', note: '14 rows skipped', skipped: 14, by: 'Sara Ali', when: '3 Nov 2026', to: '/crm/contacts' },
  { id: 3, source: 'Jira', what: 'Project MOB → Mobile App', items: '1,096 issues', status: 'done', by: 'Kai Chen', when: '28 Oct 2026', to: '/projects/mobile-app' },
  { id: 4, source: 'Asana', what: 'Billing ops → Billing board', items: '183 tasks', status: 'done', by: 'Arif Sarkar', when: '21 Oct 2026', to: '/projects/billing-board' },
])

/* ---------------- Audit log ---------------- */
// age: days before today (Tue 17 Nov 2026). to: where the changed thing lives.
export const auditStore = createStore([
  { id: 1, t: 'Today 10:38', age: 0, actor: 'Rafi Hasan', kind: 'member', cat: 'Settings', action: 'Renamed section', target: 'Tickets → Requests', ip: '103.92.84.17', before: 'Tickets', after: 'Requests', to: '/settings/section-names' },
  { id: 2, t: 'Today 10:32', age: 0, actor: 'Triage agent', kind: 'ai', cat: 'AI agents', action: 'Updated card', target: 'WEB-258 · priority → High', ip: '—', before: 'Priority: none', after: 'Priority: High', to: '/projects/web-app?card=WEB-258' },
  { id: 3, t: 'Today 10:15', age: 0, actor: 'Arif Sarkar', kind: 'member', cat: 'Members', action: 'Changed role', target: 'Kai Chen · Agent → Developer', ip: '103.92.84.22', before: 'Agent', after: 'Developer', to: '/settings/members' },
  { id: 4, t: 'Today 09:40', age: 0, actor: 'Rafi Hasan', kind: 'member', cat: 'Products', action: 'Added URL rule', target: 'Acme CRM · docs.acmecrm.com', ip: '103.92.84.17', before: '—', after: 'Domain is docs.acmecrm.com', to: '/settings/products?product=acme-crm&tab=rules' },
  { id: 5, t: 'Today 08:40', age: 0, actor: 'Billing service', kind: 'key', cat: 'API', action: 'Created request', target: '#1028 · API rate limit errors on /payments', ip: '34.118.2.90', before: '—', after: 'Request #1028', to: '/tickets/all-open?id=1028' },
  { id: 6, t: 'Yesterday 18:31', age: 1, actor: 'Rafi Hasan', kind: 'member', cat: 'Identity tags', action: 'Created tag', target: 'Beta tester', ip: '103.92.84.17', before: '—', after: 'Beta tester (Plan contains “Beta”)', to: '/settings/identity-tags' },
  { id: 7, t: 'Yesterday 17:05', age: 1, actor: 'Arif Sarkar', kind: 'member', cat: 'Shifts', action: 'Changed shift hours', target: 'Evening · 14:00–22:00', ip: '103.92.84.22', before: '15:00–23:00', after: '14:00–22:00', to: '/settings/shifts' },
  // EzyDesk staff in this workspace: access granted by an admin, then a support session (impersonation). kind 'support'.
  { id: 16, t: 'Yesterday 15:21', age: 1, actor: 'Tom Becker (EzyDesk support)', kind: 'support', cat: 'Support access', action: 'Ended support session', target: 'S-2280 · 19 min, read-only', ip: '—', before: 'Session active', after: 'Ended', to: '/settings/security' },
  { id: 17, t: 'Yesterday 15:02', age: 1, actor: 'Tom Becker (EzyDesk support)', kind: 'support', cat: 'Support access', action: 'Started support session', target: 'S-2280 · Help configuring SLA rules for Acme Store', ip: '—', before: '—', after: 'Read-only, up to 60 min', to: '/settings/security' },
  { id: 18, t: 'Yesterday 14:50', age: 1, actor: 'Arif Sarkar', kind: 'member', cat: 'Support access', action: 'Allowed EzyDesk support access', target: 'Until Fri 20 Nov 18:00', ip: '103.92.84.22', before: 'Off', after: 'On until Fri 20 Nov 18:00', to: '/settings/security' },
  { id: 8, t: 'Yesterday 14:48', age: 1, actor: 'Lena Kraus', kind: 'member', cat: 'API', action: 'Added webhook', target: 'warehouse.acme.com/ingest', ip: '103.92.84.31', before: '—', after: '2 events', to: '/settings/api?tab=hooks' },
  { id: 9, t: 'Yesterday 09:12', age: 1, actor: 'Arif Sarkar', kind: 'member', cat: 'Security', action: 'Required 2FA', target: 'Admins', ip: '103.92.84.22', before: 'Nobody', after: 'Admins', to: '/settings/security' },
  { id: 10, t: '15 Nov 22:40', age: 2, actor: 'Mina Roy', kind: 'member', cat: 'Security', action: 'Signed in from new device', target: 'Chrome on Android', ip: '45.251.231.8', before: '—', after: '—', to: '/team/directory?member=Mina%20Roy' },
  { id: 11, t: '15 Nov 16:03', age: 2, actor: 'Rafi Hasan', kind: 'member', cat: 'Members', action: 'Invited member', target: 'farah@acme.com · Agent', ip: '103.92.84.17', before: '—', after: 'Invite sent', to: '/settings/members?tab=invites' },
  { id: 12, t: '14 Nov 11:20', age: 3, actor: 'CRM updater', kind: 'ai', cat: 'AI agents', action: 'Changed identity tag', target: 'Marco Rossi · Acme CRM → Client', ip: '—', before: 'Trial user', after: 'Client', to: '/crm/contacts?q=Marco%20Rossi' },
  { id: 13, t: '3 Nov 15:22', age: 14, actor: 'Sara Ali', kind: 'member', cat: 'Settings', action: 'Imported contacts', target: 'contacts-export.csv · 2,318 contacts', ip: '103.92.84.40', before: '—', after: '2,318 contacts, 14 rows skipped', to: '/settings/imports' },
  { id: 14, t: '28 Oct 09:05', age: 20, actor: 'Arif Sarkar', kind: 'member', cat: 'Members', action: 'Added team', target: 'Senior agents', ip: '103.92.84.22', before: '—', after: 'Rafi Hasan, Arif Sarkar', to: '/settings/members?tab=teams' },
  { id: 15, t: '2 Sep 11:47', age: 76, actor: 'Sara Ali', kind: 'member', cat: 'API', action: 'Created API key', target: 'Website signup sync', ip: '103.92.84.40', before: '—', after: 'CRM: write', to: '/settings/api' },
])
/** Add a row for something the viewer just did in Settings. */
export const logAudit = (cat, action, target, { before = '—', after = '—', to } = {}) =>
  auditStore.set((rows) => [{ id: Date.now(), t: 'Today 10:40', age: 0, actor: 'Rafi Hasan', kind: 'member', cat, action, target, ip: '103.92.84.17', before, after, to }, ...rows])

/* ---------------- Messages and triggers ---------------- */
// sent / opened / replied / converted are totals for the last 30 days. Reports › Visitors and proactive reads these.
const CAPS = ['Once per person', 'Once per person every 7 days', 'Once per person every 30 days', 'Up to 3 times, 1 day apart', 'Every time it matches']
export const MESSAGE_CAPS = CAPS
export const messagesStore = createStore([
  { id: 1, type: 'chat', name: 'Help on the pricing page', product: 'acme-crm', status: 'Live', goal: 'Trial started',
    audience: [['Page URL', 'contains', '/pricing'], ['Visitor', 'is', 'Anonymous']], trigger: ['Time on page', '60 s'], cap: CAPS[1], schedule: 'Always', online: true,
    title: '', body: 'Comparing plans? I can help you pick the right one for your team.', sender: 'Sara Ali', sent: 1842, opened: 1210, replied: 164, converted: 166 },
  { id: 2, type: 'cart', name: 'Cart over $100, idle 2 min', product: 'acme-store', status: 'Live', goal: 'Order placed',
    audience: [['Cart value', 'greater than', '$100'], ['Page URL', 'contains', '/cart']], trigger: ['Idle with items in cart', '2 min'], cap: CAPS[2], schedule: 'Always', showCart: true,
    title: '', body: 'Still deciding? Use code CART10 for 10% off your order today.', sender: 'Acme Store team', sent: 638, opened: 471, replied: 92, converted: 153 },
  { id: 3, type: 'popup', name: 'Exit intent: 10% off first order', product: 'acme-store', status: 'Live', goal: 'Order placed',
    audience: [['Returning visitor', 'is', 'No'], ['Identity tag', 'is', 'Lead']], trigger: ['Exit intent', ''], cap: CAPS[2], schedule: 'Always',
    title: 'Before you go', body: 'Get 10% off your first order. Enter your email and we will send the code.', cta: 'Send my code', sender: 'Acme Store team', sent: 4120, opened: 3955, replied: 611, converted: 453 },
  { id: 4, type: 'post', name: 'Delivered: how is your order?', product: 'acme-store', status: 'Live', goal: 'Reply received',
    audience: [['Event', 'happened', 'order.delivered 3 days ago']], trigger: ['Event happens', 'order.delivered + 3 days'], cap: CAPS[0], schedule: 'Always', via: 'WhatsApp template: follow_up_after_chat',
    title: '', body: 'Hi {{first_name}}, your order {{order_number}} arrived 3 days ago. Is everything as expected? Reply here if you need anything.', sender: 'Acme Store team', sent: 2210, opened: 1980, replied: 248, converted: 248 },
  { id: 5, type: 'banner', name: 'Google Ads visitors: free migration', product: 'acme-pay', status: 'Live', goal: 'Demo booked',
    audience: [['UTM source', 'is', 'google'], ['Visitor', 'is', 'Anonymous']], trigger: ['Came from UTM source', 'google / cpc'], cap: CAPS[0], schedule: 'Always',
    title: '', body: 'Switching from another processor? We migrate your customers for free.', cta: 'Talk to sales', sender: 'Acme Pay', sent: 9312, opened: 9312, replied: 203, converted: 112 },
  { id: 6, type: 'chat', name: 'Trial ending, returning user', product: 'acme-crm', status: 'Live', goal: 'Plan upgraded',
    audience: [['Identity tag', 'is', 'Trial user'], ['Returning visitor', 'is', 'Yes'], ['Plan', 'is', 'Trial (3 days left or less)']], trigger: ['Returning visit', ''], cap: CAPS[0], schedule: 'Weekdays 09:00–17:00', online: true,
    title: '', body: 'Your trial ends soon. Want a quick walkthrough of what Growth adds? I can set it up.', sender: 'Rafi Hasan', sent: 186, opened: 160, replied: 41, converted: 22 },
  { id: 7, type: 'tour', name: 'First pipeline tour', product: 'acme-crm', status: 'Live', goal: 'Pipeline created',
    audience: [['Signup date', 'less than', '1 day ago'], ['Event', 'not happened', 'pipeline_created']], trigger: ['Page load', '/dashboard'], cap: CAPS[0], schedule: 'Always',
    steps: ['Create your first pipeline here', 'Add stages that match your sales process', 'Drag deals between stages'], targets: ['#new-pipeline', '.pipeline-stages', '.deal-card'],
    title: '', body: '', sender: 'Acme CRM', sent: 512, opened: 488, replied: 301, converted: 301 },
  { id: 8, type: 'nps', name: 'NPS: 30 days after signup', product: 'acme-crm', status: 'Live', goal: 'Survey answered',
    audience: [['Signup date', 'more than … days ago', '30'], ['Identity tag', 'is', 'Client']], trigger: ['Page load', 'Any app page'], cap: 'Once per person every 90 days', schedule: 'Always',
    title: 'How likely are you to recommend Acme CRM to a colleague?', body: '', sender: 'Acme CRM', sent: 940, opened: 902, replied: 377, converted: 377 },
  { id: 9, type: 'csat', name: 'CSAT after first payout', product: 'acme-pay', status: 'Paused', goal: 'Survey answered',
    audience: [['Event', 'happened', 'payout.completed (first)']], trigger: ['Event happens', 'payout.completed'], cap: CAPS[0], schedule: 'Always',
    title: 'How was your first payout?', body: '', sender: 'Acme Pay', sent: 322, opened: 290, replied: 118, converted: 118 },
  { id: 10, type: 'banner', name: 'SEPA payout delay notice', product: 'acme-pay', status: 'Scheduled', goal: 'None',
    audience: [['Country', 'is', 'Germany, France, Netherlands'], ['Visitor', 'is', 'Identified']], trigger: ['Page load', '/payouts'], cap: CAPS[4], schedule: '18 Nov 08:00 – 20 Nov 18:00',
    title: '', body: 'SEPA payouts may take one extra business day this week due to bank maintenance.', cta: 'Details', sender: 'Acme Pay', sent: 0, opened: 0, replied: 0, converted: 0 },
  { id: 12, type: 'inapp', name: 'Seats nearly full: add more', product: 'acme-crm', status: 'Live', goal: 'Seats added',
    audience: [['Seats', 'greater than', '90% used'], ['Identity tag', 'is', 'Client']], trigger: ['Event happens', 'teammate_invited'], cap: CAPS[1], schedule: 'Always',
    title: 'You are using 18 of 20 seats', body: 'Add seats now so new teammates can join without waiting for an admin.', cta: 'Add seats', sender: 'Acme CRM', sent: 214, opened: 201, replied: 37, converted: 29 },
  { id: 13, type: 'changelog', name: 'Release 2.4.1: dark mode in the widget', product: 'acme-crm', status: 'Live', goal: 'None',
    audience: [['Visitor', 'is', 'Identified'], ['Last seen', 'less than', '30 days ago']], trigger: ['Page load', 'Any app page'], cap: CAPS[0], schedule: '12 Nov – 26 Nov',
    title: 'New in 2.4.1', body: 'The chat widget now follows your visitors’ dark mode setting.', cta: 'See what changed', sender: 'Acme CRM', sent: 3120, opened: 2284, replied: 96, converted: 0 },
  { id: 11, type: 'popup', name: 'Black Friday early access', product: 'acme-store', status: 'Draft', goal: 'Order placed',
    audience: [['Identity tag', 'is', 'Client'], ['Visitor', 'is', 'Identified']], trigger: ['Time on page', '10 s'], cap: CAPS[0], schedule: '27 Nov – 30 Nov',
    title: 'Early access is open', body: 'As a customer you get Black Friday prices 24 hours early.', cta: 'Shop the sale', sender: 'Acme Store team', sent: 0, opened: 0, replied: 0, converted: 0 },
])
export const useMessages = () => useStore(messagesStore)[0]
