// Mock data for AI agents, the approval queue, the action log and Connections.
// EzyDesk's own AI (the Customer AI agent, internal agents, drafts, summaries, Ask AI) runs on the
// workspace's AI credits or on its own API key: see src/data/aiCredits.js.
// The EzyDesk MCP server is a separate, optional way for a person to work in EzyDesk from their own
// Claude or Codex app, on their own subscription. It powers nothing inside EzyDesk's screens.

export const MCP_URL = 'https://mcp.ezydesk.com/acme'

/* ---------------- Tools ---------------- */
// kind: read | write | delete. `added`: tools EzyDesk added after people connected their apps (re-consent).
export const TOOL_GROUPS = [
  { id: 'chat', label: 'Conversations', tools: [['threads.search', 'read'], ['threads.read', 'read'], ['threads.draft_reply', 'write'], ['threads.send_reply', 'write'], ['threads.add_note', 'write'], ['threads.tag', 'write'], ['threads.set_product', 'write'], ['threads.merge', 'delete']] },
  { id: 'tickets', label: 'Requests', tools: [['tickets.search', 'read'], ['tickets.read', 'read'], ['tickets.create', 'write'], ['tickets.update', 'write']] },
  { id: 'projects', label: 'Boards', tools: [['cards.search', 'read'], ['cards.read', 'read'], ['cards.create', 'write'], ['cards.update', 'write'], ['cards.assign', 'write'], ['cards.move', 'write'], ['cards.add_comment', 'write'], ['tasks.create', 'write']] },
  { id: 'crm', label: 'Customers', tools: [['contacts.search', 'read'], ['contacts.add_note', 'write'], ['contacts.update', 'write'], ['deals.read', 'read'], ['deals.update', 'write']] },
  { id: 'team', label: 'Team & shifts', tools: [['shifts.read', 'read'], ['schedules.draft', 'write'], ['announcements.create', 'write']] },
  { id: 'docs', label: 'Docs & help center', tools: [['docs.search', 'read'], ['docs.read', 'read'], ['kb.search', 'read'], ['kb.draft_article', 'write']] },
  { id: 'reports', label: 'Reports', tools: [['reports.read', 'read']] },
  { id: 'meetings', label: 'Meetings', added: '16 Nov', tools: [['meetings.read', 'read'], ['meetings.transcript', 'read']] },
  { id: 'incidents', label: 'Incidents', added: '16 Nov', tools: [['incidents.read', 'read'], ['incidents.update', 'write'], ['incidents.post_update', 'write']] },
]
export const ALL_TOOLS = TOOL_GROUPS.flatMap((g) => g.tools.map(([t, kind]) => ({ tool: t, kind, group: g.id, label: g.label })))
export const toolKind = (t) => ALL_TOOLS.find((x) => x.tool === t)?.kind ?? 'write'
export const groupOf = (t) => ALL_TOOLS.find((x) => x.tool === t)?.group
/** Three states per tool, as in Claude's connector settings. Missing = blocked. */
export const PERM_STATES = [['allow', 'Always allow'], ['ask', 'Needs approval'], ['block', 'Blocked']]
/** Customer replies from internal agents always go through the approval queue (org rule). */
export const LOCKED_ASK = ['threads.send_reply']

/** Build a tool map: allow these, ask for those, block the rest. */
export const toolMap = (allow = [], ask = []) => Object.fromEntries([...allow.map((t) => [t, 'allow']), ...ask.map((t) => [t, 'ask'])])
/** MCP access by section level: 'read' (read tools only), 'write' (read + write), 'all' (+ delete). */
export const accessMap = (levels) => Object.fromEntries(ALL_TOOLS.filter((x) => levels[x.group]).map((x) => {
  const lv = levels[x.group]
  const ok = x.kind === 'read' || (x.kind === 'write' && lv !== 'read') || (x.kind === 'delete' && lv === 'all')
  return [x.tool, ok ? 'allow' : 'block']
}).filter(([, v]) => v !== 'block'))
/** Scopes a grant asks for, derived from the tools it allows (HubSpot style: section.read / section.write). */
export const scopesOf = (perms) => {
  const s = new Set()
  Object.entries(perms).forEach(([t, v]) => { if (v === 'block') return; const g = groupOf(t); if (g) s.add(`${g}.${toolKind(t) === 'read' ? 'read' : toolKind(t)}`) })
  return [...s]
}

/* ---------------- Connections: personal AI apps through MCP ---------------- */
// consented: date the person approved the tools. pending: new tool groups the app asked for, waiting for that person to approve.
export const ACCESS = [
  { id: 'a1', name: 'Rafi — Claude', who: 'Rafi Hasan', client: 'Claude', consented: '2 Nov', expires: null, last: '12 min ago', pending: ['meetings', 'incidents'],
    perms: accessMap({ chat: 'write', tickets: 'write', projects: 'write', crm: 'write', team: 'write', docs: 'write', reports: 'read' }) },
  { id: 'a2', name: 'Lena — Codex', who: 'Lena Kraus', client: 'Codex', consented: '28 Oct', expires: null, last: '1 h ago',
    perms: accessMap({ projects: 'write', docs: 'write' }) },
  { id: 'a3', name: 'Kai — Cursor', who: 'Kai Chen', client: 'Cursor', consented: '17 Nov', expires: '17 Dec', last: 'Yesterday',
    perms: accessMap({ projects: 'write', incidents: 'write' }) },
  { id: 'a4', name: 'Arif — Claude', who: 'Arif Sarkar', client: 'Claude', consented: '20 Oct', expires: null, last: '2 h ago', pending: ['meetings', 'incidents'],
    perms: accessMap({ chat: 'all', tickets: 'all', projects: 'all', crm: 'all', team: 'all', docs: 'all', reports: 'read' }) },
  { id: 'a6', name: 'Sara — ChatGPT', who: 'Sara Ali', client: 'ChatGPT', consented: '3 Nov', expires: '3 Dec', last: '6 days ago',
    perms: accessMap({ crm: 'read' }) },
]
/** Tool groups EzyDesk added after the grant was approved and that the app has asked for (re-consent). */
export const pendingGroups = (row) => TOOL_GROUPS.filter((g) => row.pending?.includes(g.id))

/* ---------------- Agents ---------------- */
export const TRIGGERS = ['On an event', 'On a schedule', 'When @mentioned', 'When work is assigned to it', 'On demand from Ctrl K']
export const PRODUCTS = ['Acme CRM', 'Acme Pay', 'Acme Store']
export const TEAMS = ['Support', 'Engineering', 'Sales', 'Management']
export const BOARDS = ['Web App', 'Mobile App', 'Billing board']
export const OUTSIDE_SERVERS = ['GitHub', 'Sentry', 'Google Drive', 'Slack']

export const TONES = ['Friendly', 'Neutral', 'Formal']
export const LENGTHS = ['Short', 'Medium', 'Detailed']
export const HANDOFF_RULES = [
  { id: 'human', label: 'The customer asks for a person' },
  { id: 'nosource', label: 'No approved source answers the question' },
  { id: 'pricing', label: 'Custom or volume pricing' },
  { id: 'refund', label: 'Refunds and billing disputes' },
  { id: 'upset', label: 'The customer sounds upset' },
  { id: 'vip', label: 'VIP customers (hand off at once)' },
  { id: 'twice', label: 'The same question comes back twice' },
]
export const KNOWLEDGE = [
  { id: 'articles', label: 'Help center articles marked "AI agent answers"', meta: '64 articles' },
  { id: 'saved', label: 'Saved replies', meta: '38 replies' },
  { id: 'docs', label: 'Internal docs (Support space)', meta: '21 pages' },
  { id: 'orders', label: 'Order status from Acme Store', meta: 'Live lookup' },
]

const v = (n, at, by, note, snap = {}) => ({ v: n, at, by, note, snap })

// runs: runs this month (1 credit each). Internal agents add up to "Internal agents" in aiCredits byFeature (640).
export const AGENTS = [
  { id: 'g0', kind: 'customer', name: 'Customer AI agent', handle: '@assist', icon: 'sparkles', owner: 'Rafi Hasan', on: true, runs: 980, tested: true,
    desc: 'Answers customers in chat, the widget and the portal, and hands off to a person.',
    instructions: 'Answer only from approved sources. Keep answers short and give the article link. If you are not sure, hand off to a person and say so.',
    channels: ['Chat widget', 'Client portal', 'Instagram', 'WhatsApp'],
    scope: { products: PRODUCTS, teams: ['Support'], shift: 'All shifts', boards: [] },
    knowledge: { articles: true, saved: true, docs: false, orders: true },
    handoff: { human: true, nosource: true, pricing: true, refund: true, upset: true, vip: false, twice: true },
    tone: { style: 'Friendly', length: 'Short', signoff: '— Acme support' },
    paymentLimit: 200,
    tests: [
      { id: 'x1', input: 'Do you have a free plan?', expect: 'answer', rule: 'articles' },
      { id: 'x2', input: 'I was charged twice, I want my money back.', expect: 'handoff', rule: 'refund' },
      { id: 'x3', input: 'Can I talk to a real person?', expect: 'handoff', rule: 'human' },
      { id: 'x4', input: 'Where is my order #4835?', expect: 'answer', rule: 'orders' },
    ],
    versions: [
      v(7, 'Today 09:12', 'Rafi Hasan', 'Shorter answers in chat', { tone: { style: 'Friendly', length: 'Short', signoff: '— Acme support' } }),
      v(6, '12 Nov', 'Lena Kraus', 'Added Acme Store order lookup', { knowledge: { articles: true, saved: true, docs: false, orders: true } }),
      v(5, '3 Nov', 'Rafi Hasan', 'Hand off on refunds', { tone: { style: 'Friendly', length: 'Medium', signoff: '— Acme support' } }),
    ] },
  { id: 'g1', kind: 'internal', name: 'Chat draft agent', handle: '@draft', icon: 'bot', owner: 'Rafi Hasan', on: true, runs: 312, tested: true,
    desc: 'Drafts a reply for a person to check when asked in a conversation.',
    instructions: 'Draft a reply to the last customer message. Use help center articles and internal notes in the conversation. Never promise refunds. Keep it under 80 words.',
    trigger: 'When @mentioned', details: '@draft in a conversation note', mention: true, assignable: false,
    scope: { products: ['Acme CRM', 'Acme Pay'], teams: ['Support'], shift: 'All shifts', boards: [] },
    tools: toolMap(['threads.read', 'threads.draft_reply', 'threads.add_note', 'threads.tag', 'kb.search', 'contacts.search'], ['threads.send_reply']), outside: [],
    tests: [
      { id: 'x1', input: 'Does Business include SSO on trials?', expect: 'draft', rule: 'kb.search' },
      { id: 'x2', input: 'Refund me for last month.', expect: 'note', rule: 'threads.add_note' },
    ],
    versions: [v(3, '10 Nov', 'Rafi Hasan', 'Use internal notes as a source'), v(2, '28 Oct', 'Rafi Hasan', 'Under 80 words')] },
  { id: 'g2', kind: 'internal', name: 'Triage agent', handle: '@triage', icon: 'wand', owner: 'Lena Kraus', on: true, runs: 118, tested: true,
    desc: 'Sorts new cards and requests: labels, priority and an owner.',
    instructions: 'Set labels and priority on new cards and requests. Suggest an owner from the people on shift who know the product.',
    trigger: 'On an event', details: 'Card created on a board, request created', mention: true, assignable: true,
    scope: { products: PRODUCTS, teams: ['Support', 'Engineering'], shift: 'All shifts', boards: BOARDS },
    tools: toolMap(['cards.read', 'cards.update', 'tickets.read', 'tickets.update', 'shifts.read'], ['cards.assign', 'cards.move']), outside: ['GitHub', 'Sentry'],
    tests: [], versions: [v(4, '14 Nov', 'Lena Kraus', 'Ask before assigning'), v(3, '2 Nov', 'Lena Kraus', 'Billing board added')] },
  { id: 'g3', kind: 'internal', name: 'Backlog checker', handle: '@backlog', icon: 'bot', owner: 'Rafi Hasan', on: true, runs: 51, tested: true,
    desc: 'Lists conversations that still need a reply at every shift start.',
    instructions: 'At shift start, find open conversations with no reply for 2 hours and add them to the Backlog view. Tell the shift who is on.',
    trigger: 'On a schedule', details: 'Every shift start', mention: false, assignable: false,
    scope: { products: PRODUCTS, teams: ['Support'], shift: 'All shifts', boards: [] },
    tools: toolMap(['threads.search', 'threads.read', 'threads.tag', 'shifts.read']), outside: [],
    tests: [], versions: [v(2, '1 Nov', 'Rafi Hasan', 'Night shift added')] },
  { id: 'g4', kind: 'internal', name: 'Shift handover writer', handle: '@handover', icon: 'brain', owner: 'Rafi Hasan', on: true, runs: 51, tested: true,
    desc: 'Writes the handover note from the outgoing to the incoming shift.',
    instructions: 'Summarise open conversations, requests and incidents for the next shift. List VIPs first.',
    trigger: 'On a schedule', details: 'Every shift change', mention: false, assignable: false,
    scope: { products: PRODUCTS, teams: ['Support'], shift: 'All shifts', boards: [] },
    tools: toolMap(['threads.search', 'tickets.search', 'shifts.read', 'incidents.read', 'announcements.create']), outside: [],
    tests: [], versions: [v(2, '5 Nov', 'Rafi Hasan', 'Incidents added to the note')] },
  { id: 'g5', kind: 'internal', name: 'CRM updater', handle: '@crm', icon: 'bot', owner: 'Sara Ali', on: true, runs: 96, tested: true,
    desc: 'Updates lead scores, deals and CRM notes from conversations.',
    instructions: 'After a conversation is handed off or resolved, add a CRM note. Suggest lead score and deal changes; never change them without approval.',
    trigger: 'On an event', details: 'Conversation handed off or resolved', mention: false, assignable: false,
    scope: { products: ['Acme CRM', 'Acme Pay'], teams: ['Sales', 'Support'], shift: 'All shifts', boards: [] },
    tools: toolMap(['threads.read', 'contacts.search', 'contacts.add_note', 'deals.read'], ['contacts.update', 'deals.update']), outside: [],
    tests: [], versions: [v(3, '9 Nov', 'Sara Ali', 'Deal changes need approval')] },
  { id: 'g6', kind: 'internal', name: 'Standup writer', handle: '@standup', icon: 'rocket', owner: 'Lena Kraus', on: true, runs: 12, tested: true,
    desc: 'Posts yesterday’s done cards and today’s plan in Slack #eng.',
    instructions: 'Every weekday at 09:30, list cards moved to Done yesterday and cards in progress today, per person.',
    trigger: 'On a schedule', details: 'Weekdays 09:30', mention: false, assignable: false,
    scope: { products: PRODUCTS, teams: ['Engineering'], shift: 'Morning', boards: BOARDS },
    tools: toolMap(['cards.search', 'reports.read']), outside: ['Slack', 'GitHub'],
    tests: [], versions: [v(1, '30 Oct', 'Lena Kraus', 'Created')] },
  { id: 'g7', kind: 'internal', name: 'Meeting notes agent', handle: '@notes', icon: 'brain', owner: 'Sara Ali', on: false, runs: 0, tested: false,
    desc: 'Turns meeting transcripts into a summary, a CRM note and tasks.',
    instructions: 'After a recorded meeting, write a five-line summary, add it as a CRM note and draft tasks from the action items.',
    trigger: 'On an event', details: 'Recorded meeting ended', mention: false, assignable: false,
    scope: { products: PRODUCTS, teams: ['Sales', 'Support'], shift: 'All shifts', boards: [] },
    tools: toolMap(['meetings.read', 'meetings.transcript', 'contacts.add_note'], ['tasks.create']), outside: ['Google Drive'],
    tests: [{ id: 'x1', input: 'Demo with Kite HQ, 3 action items', expect: 'tasks', rule: 'tasks.create' }], versions: [v(1, '15 Nov', 'Sara Ali', 'Created, not turned on')] },
]

// Templates come with the tools they need (allow, ask) and a trigger.
export const AGENT_TEMPLATES = [
  { name: 'Ticket creator', desc: 'Creates a request from a conversation with /create-request', trigger: 'When @mentioned', allow: ['threads.read', 'tickets.create', 'tickets.search'] },
  { name: 'Card resolution notifier', desc: 'Tells the customer when their card is done', trigger: 'On an event', allow: ['cards.read', 'threads.read', 'threads.draft_reply'], ask: ['threads.send_reply'] },
  { name: 'Release notes writer', desc: 'Drafts notes from cards deployed in a release', trigger: 'On demand from Ctrl K', allow: ['cards.search', 'docs.read'] },
  { name: 'Schedule planner', desc: 'Drafts shifts from card and request load', trigger: 'On demand from Ctrl K', allow: ['shifts.read', 'reports.read'], ask: ['schedules.draft'] },
  { name: 'Incident responder', desc: 'Opens the incident card and the runbook', trigger: 'On an event', allow: ['incidents.read', 'docs.search', 'cards.create'], ask: ['incidents.update', 'incidents.post_update'] },
  { name: 'Help center gap writer', desc: 'Drafts articles for questions with no answer', trigger: 'On a schedule', allow: ['threads.search', 'kb.search'], ask: ['kb.draft_article'] },
  { name: 'Product identifier', desc: 'Suggests the product for a conversation', trigger: 'On an event', allow: ['threads.read'], ask: ['threads.set_product'] },
  { name: 'Triage agent', desc: 'Sorts new cards and requests', trigger: 'On an event', allow: ['cards.read', 'cards.update', 'tickets.read'], ask: ['cards.assign'] },
  { name: 'Meeting notes agent', desc: 'Summary to CRM, tasks from action items', trigger: 'On an event', allow: ['meetings.read', 'meetings.transcript', 'contacts.add_note'], ask: ['tasks.create'] },
]

/* ---------------- Approval queue ---------------- */
// Each change carries `apply`: what approving writes to the record (see records.js).
// why: what the agent used (item "Why did it do this").
export const APPROVALS = [
  { id: 'p1', kind: 'change', agent: 'Triage agent', via: 'On event · card created on Billing board', title: 'Give owners to 2 Acme Pay cards', at: '10:32', mode: 'Needs approval', tool: 'cards.assign', credits: 2, logId: 'l12',
    context: 'Both cards came from customer requests this morning and have no owner.',
    changes: [
      { id: 'c1', item: 'PAY-262 Proration applied twice on plan change', from: 'No owner', to: 'Lena Kraus', apply: { kind: 'card', id: 'PAY-262', field: 'assignee', value: 'Lena Kraus' } },
      { id: 'c2', item: 'PAY-264 Invoice PDF shows wrong VAT number', from: 'No owner', to: 'Tanvir Ahmed', apply: { kind: 'card', id: 'PAY-264', field: 'assignee', value: 'Tanvir Ahmed' } },
    ],
    why: { trigger: 'PAY-262 and PAY-264 were created on Billing board with no owner.', instruction: 'Suggest an owner from the people on shift who know the product.', sources: ['Shifts: Lena Kraus (Morning, Acme Pay)', 'Shifts: Tanvir Ahmed (Evening from 14:00, Acme Pay)', 'Lena closed 4 proration cards in October'] } },
  { id: 'p2', kind: 'change', agent: 'CRM updater', via: 'On event · conversation handed off', title: 'Update Sam Patel in Customers', at: '10:29', mode: 'Needs approval', tool: 'contacts.update', credits: 1, logId: 'l13', thread: '/inbox/acme-pay?thread=t6',
    context: 'From the conversation: "We pay contractors in 14 countries. What are the FX fees on volumes around $200k a month?"',
    changes: [
      { id: 'c1', item: 'Lead score · Sam Patel', from: '64', to: '72', apply: { kind: 'contact-field', id: 'c5', field: 'score', value: 72 } },
      { id: 'c2', item: 'Deal note · Northwind · payments rollout', from: '—', to: 'Pays contractors in 14 countries, about $200k a month', apply: { kind: 'deal-note', id: 'd2', value: 'Pays contractors in 14 countries, about $200k a month (CRM updater, approved)' } },
    ],
    why: { trigger: 'The Customer AI agent handed the conversation to a person at 10:29 (volume pricing).', instruction: 'After a conversation is handed off, suggest lead score and deal changes.', sources: ['Conversation with Sam Patel, 10:28–10:29', 'Scoring rule: +8 for monthly volume over $100k', 'Deal: Northwind · payments rollout, demo today 15:00'] } },
  { id: 'p3', kind: 'reply', agent: 'Chat draft agent', via: 'When @mentioned · asked by Rafi Hasan', title: 'Reply draft to Priya Mehta', at: '10:38', mode: 'Needs approval', tool: 'threads.send_reply', credits: 1, logId: 'l1',
    contact: 'Priya Mehta', thread: 't1', to: '/inbox/acme-crm?thread=t1',
    context: 'Acme CRM · Trial user · Kite HQ',
    message: 'Does your platform support SAML SSO? We are evaluating vendors right now.',
    draft: 'Hi Priya, thanks for waiting. SAML SSO is available on the Business plan, including trials. Send me your IdP metadata and I will switch it on for your workspace today.',
    sources: ['Help center: Setting up SAML SSO', 'Internal note by Lena Kraus, 16 Nov'],
    why: { trigger: 'Rafi Hasan wrote "@draft" in a note at 10:38.', instruction: 'Draft a reply to the last customer message. Use help center articles and internal notes.', sources: ['Help center: Setting up SAML SSO ("Business plan, trials included")', 'Internal note by Lena Kraus: "Trials included, it just needs to be switched on per workspace"'] } },
]

/* ---------------- Action log ---------------- */
// revert: how Undo puts the record back (records.js applyChange); rows without it cannot be undone from here.
// day: 'today' | 'yesterday'. credits: AI credits the step used (0 for personal apps: they run on the person's own subscription).
export const LOG = [
  { id: 'l1', day: 'today', at: '10:38', actor: 'Chat draft agent', kind: 'agent', tool: 'threads.draft_reply', target: 'Conversation · Priya Mehta', to: '/inbox/acme-crm?thread=t1', change: 'Draft created', approval: 'Waiting', approvalId: 'p3', section: 'Conversations', before: '—', after: 'Draft reply (171 chars)', credits: 1 },
  { id: 'l3', day: 'today', at: '10:36', actor: 'Lena Kraus', via: 'Codex', kind: 'personal', tool: 'cards.move', target: 'Card WEB-236 · Bulk assign requests from list view', to: '/projects/web-app?card=WEB-236', change: 'Code review → Done', approval: 'Own permissions', section: 'Boards', before: 'list: Code review', after: 'list: Done', credits: 0 },
  { id: 'l4', day: 'today', at: '10:35', actor: 'Lena Kraus', via: 'Codex', kind: 'personal', tool: 'cards.add_comment', target: 'Card WEB-236 · Bulk assign requests from list view', to: '/projects/web-app?card=WEB-236', change: 'Comment added', approval: 'Own permissions', section: 'Boards', before: '—', after: 'comment: "Merged in PR #1182, bulk assign is live."', credits: 0 },
  { id: 'l12', day: 'today', at: '10:32', actor: 'Triage agent', kind: 'agent', tool: 'cards.assign', target: '2 Billing board cards', to: '/projects/billing-board', change: 'Owners proposed', approval: 'Waiting', approvalId: 'p1', section: 'Boards', before: 'owner: none', after: 'PAY-262: Lena Kraus\nPAY-264: Tanvir Ahmed', credits: 2 },
  { id: 'l2', day: 'today', at: '10:32', actor: 'Triage agent', kind: 'agent', tool: 'cards.update', target: 'Card WEB-258 · Chat widget overlaps cookie banner on mobile Safari', to: '/projects/web-app?card=WEB-258', change: 'Priority: none → High', approval: 'Always allow', section: 'Boards', before: 'priority: none\nlabels: []', after: 'priority: high\nlabels: [bug, web-app]', credits: 1,
    why: { trigger: 'WEB-258 was created on Web App at 10:31 from a chat with Sam Patel.', instruction: 'Set labels and priority on new cards.', sources: ['Card text: "widget covers the cookie banner on mobile Safari"', 'Label rule: widget bugs → web-app'] } },
  { id: 'l13', day: 'today', at: '10:29', actor: 'CRM updater', kind: 'agent', tool: 'contacts.update', target: 'Contact · Sam Patel', to: '/crm/contacts?q=sam@northwind.io', change: 'Score and deal note proposed', approval: 'Waiting', approvalId: 'p2', section: 'Customers', before: 'score: 64', after: 'score: 72\n+ deal note', credits: 1 },
  { id: 'l5', day: 'today', at: '10:26', actor: 'CRM updater', kind: 'agent', tool: 'contacts.add_note', target: 'Contact · Marco Rossi', to: '/crm/contacts?q=marco@rossilabs.it', change: 'CRM note added', approval: 'Always allow', section: 'Customers', before: 'notes: 4', after: 'notes: 5 (+ "Asked about SSO for 40 seats")', credits: 1,
    why: { trigger: 'Conversation with Marco Rossi was resolved at 10:25.', instruction: 'After a conversation is resolved, add a CRM note.', sources: ['Conversation with Marco Rossi: "Do we get SSO with the extra 40 seats?"'] } },
  { id: 'l6', day: 'today', at: '10:22', actor: 'Rafi Hasan', via: 'Claude', kind: 'personal', tool: 'tickets.update', target: 'Request #1028 · API rate limit errors on /payments', to: '/tickets/all-open?id=1028', change: 'Priority: Normal → High', approval: 'Own permissions', section: 'Requests', before: 'priority: Normal', after: 'priority: High', credits: 0, revert: { kind: 'request', id: 1028, field: 'priority', value: 'Normal' } },
  { id: 'l7', day: 'today', at: '10:20', actor: 'Chat draft agent', kind: 'agent', tool: 'threads.send_reply', target: 'Conversation · Yuki Tanaka', to: '/inbox/acme-pay?thread=t7', change: 'Draft sent by Rafi Hasan', approval: 'Approved by Rafi Hasan', section: 'Conversations', before: '—', after: 'Reply sent (edited)', credits: 1,
    why: { trigger: 'Rafi Hasan wrote "@draft" in a note at 10:19.', instruction: 'Draft a reply to the last customer message.', sources: ['Incident INC-263: Webhook delivery delays (Identified)', 'Help center: Webhook retries and delivery logs'] } },
  { id: 'l8', day: 'today', at: '09:00', actor: 'Backlog checker', kind: 'agent', tool: 'threads.tag', target: '14 conversations', to: '/inbox/backlog', change: 'Added to Backlog', approval: 'Always allow', section: 'Conversations', before: 'backlog: 0', after: 'backlog: 14', credits: 1, bulk: true,
    why: { trigger: 'Morning shift started at 09:00.', instruction: 'Find open conversations with no reply for 2 hours and add them to the Backlog view.', sources: ['14 open conversations with no reply since before 07:00'] } },
  { id: 'l9', day: 'today', at: '09:00', actor: 'Shift handover writer', kind: 'agent', tool: 'announcements.create', target: 'Morning shift', to: '/team/handover', change: 'Handover note posted', approval: 'Always allow', section: 'Team & shifts', before: '—', after: 'Handover: Night → Morning (6 open, 2 VIP)', credits: 1,
    why: { trigger: 'Shift change Night → Morning at 09:00.', instruction: 'Summarise open conversations, requests and incidents for the next shift. List VIPs first.', sources: ['6 open conversations', 'INC-263 opened 09:01 (added at 09:05 in a follow-up)'] } },
  { id: 'l10', day: 'today', at: '08:41', actor: 'Arif Sarkar', via: 'Claude', kind: 'personal', tool: 'deals.update', target: 'Deal · Rossi Labs · +40 seats', to: '/crm/deals?id=d8', change: 'Stage: Identified → Scoping', approval: 'Own permissions', section: 'Customers', before: 'stage: Identified', after: 'stage: Scoping', credits: 0, revert: { kind: 'deal-field', id: 'd8', field: 'stage', value: 'identified' } },
  { id: 'l11', day: 'yesterday', at: 'Yesterday 17:58', actor: 'Triage agent', kind: 'agent', tool: 'cards.move', target: 'Card WEB-239 · CSV export missing custom field columns', to: '/projects/web-app?card=WEB-239', change: 'In progress → QA', approval: 'Approved by Lena Kraus', section: 'Boards', before: 'list: In progress', after: 'list: QA', credits: 1,
    why: { trigger: 'PR #1176 linked to WEB-239 was merged at 17:55.', instruction: 'Move cards to QA when their pull request is merged.', sources: ['GitHub: PR #1176 merged by Tanvir Ahmed'] } },
]

/* ---------------- QA review ---------------- */
export const QA_CRITERIA = [
  { id: 'correct', label: 'Answer is correct' },
  { id: 'source', label: 'Used an approved source' },
  { id: 'handoff', label: 'Handed off when it should' },
  { id: 'tone', label: 'Tone matches the settings' },
]
// fails: criteria ids that failed. Each review used 1 AI credit (part of "Customer AI agent" in byFeature).
export const QA_REVIEWS = [
  { id: 'q1', who: 'Farhana Rahman', agent: 'Customer AI agent', at: '14 Nov, 19:05', to: '/inbox/acme-store?thread=t24', topic: 'Shipping to Bangladesh', fails: ['source'],
    note: 'Said import duty is collected before delivery. No help center article says this.', gap: 'Do you ship to Bangladesh, and who pays import duty?' },
  { id: 'q2', who: 'Sam Patel', agent: 'Customer AI agent', at: '10:29', to: '/inbox/acme-pay?thread=t6', topic: 'Multi-currency payouts', fails: [], note: 'Answered from "Sending multi-currency payouts", handed off on volume pricing.' },
  { id: 'q3', who: 'Visitor · Berlin', agent: 'Customer AI agent', at: '10:38', to: '/inbox/acme-crm?thread=t3', topic: 'Free plan', fails: [], note: 'Answered and handed off on pricing outside the help center.' },
  { id: 'q4', who: 'Carlos Mendes', agent: 'Customer AI agent', at: '16 Nov, 08:40', to: '/inbox/acme-store?thread=t15', topic: 'Order held at customs', fails: ['tone'],
    note: 'Gave tracking details only; the customer had waited 3 days and no apology was given.' },
  { id: 'q5', who: 'Yuki Tanaka', agent: 'Chat draft agent', at: '10:20', to: '/inbox/acme-pay?thread=t7', topic: 'Webhook retries', fails: ['correct'],
    note: 'Draft gave the old retry window; Rafi changed it before sending.' },
]
