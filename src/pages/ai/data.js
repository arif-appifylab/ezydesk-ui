// Mock data for AI & MCP. EzyDesk has no built-in model: people connect their own AI apps,
// and an optional org API key powers background work.

export const MCP_URL = 'https://mcp.ezydesk.com/acme'

export const TOOL_GROUPS = [
  { id: 'chat', label: 'Chat', tools: ['threads.search', 'threads.read', 'threads.draft_reply', 'threads.add_note', 'threads.tag', 'threads.set_product', 'threads.merge'] },
  { id: 'tickets', label: 'Requests', tools: ['tickets.search', 'tickets.read', 'tickets.create', 'tickets.update'] },
  { id: 'projects', label: 'Projects', tools: ['cards.search', 'cards.read', 'cards.create', 'cards.update', 'cards.move', 'cards.add_comment', 'tasks.create'] },
  { id: 'crm', label: 'CRM', tools: ['contacts.search', 'contacts.update', 'deals.read', 'deals.update'] },
  { id: 'team', label: 'Team & shifts', tools: ['shifts.read', 'schedules.draft', 'announcements.create'] },
  { id: 'docs', label: 'Docs & KB', tools: ['docs.search', 'docs.read', 'kb.search', 'kb.draft_article'] },
  { id: 'reports', label: 'Reports', tools: ['reports.read'] },
]

export const ACCESS = [
  { id: 'a1', name: 'Rafi — Claude', who: 'Rafi Hasan', type: 'Personal', client: 'Claude', sections: 'All sections', perms: ['Read', 'Write'], last: '12 min ago' },
  { id: 'a2', name: 'Lena — Codex', who: 'Lena Kraus', type: 'Personal', client: 'Codex', sections: 'Projects, Docs & KB', perms: ['Read', 'Write'], last: '1 h ago' },
  { id: 'a3', name: 'Kai — Cursor', who: 'Kai Chen', type: 'Personal', client: 'Cursor', sections: 'Projects', perms: ['Read', 'Write'], last: 'Yesterday' },
  { id: 'a4', name: 'Arif — Claude', who: 'Arif Sarkar', type: 'Personal', client: 'Claude', sections: 'All sections', perms: ['Read', 'Write', 'Delete'], last: '2 h ago' },
  { id: 'a5', name: 'EzyDesk agents', who: 'Org', type: 'Org', client: 'Org API key', sections: 'Per agent scope', perms: ['Read', 'Write'], last: 'Just now' },
  { id: 'a6', name: 'Sara — ChatGPT', who: 'Sara Ali', type: 'Personal', client: 'ChatGPT', sections: 'CRM', perms: ['Read'], last: '6 days ago' },
]

export const POWERS = [
  { id: 'drafts', label: 'Instant drafts when a message arrives', on: true },
  { id: 'buttons', label: 'In-app AI buttons (summarize, rewrite, /create-ticket)', on: true },
  { id: 'backlog', label: 'Scheduled backlog checks', on: true },
  { id: 'handover', label: 'Shift handovers', on: true },
  { id: 'agents', label: 'Triggered agents', on: true },
  { id: 'kb', label: 'KB gap suggestions from chat', on: false },
]

export const APPROVAL_MODES = ['Auto-do', 'Draft for approval', 'Ask first']

export const AGENTS = [
  { id: 'g1', name: 'Chat draft agent', handle: '@draft', desc: 'Drafts a reply for every new customer message.', when: 'On event · new message in Acme CRM, Acme Pay', scope: 'Acme CRM, Acme Pay · Support · all shifts', on: true, runs: 1388, pending: 1,
    tools: ['threads.read', 'threads.draft_reply', 'kb.search', 'contacts.search'], outside: [],
    actions: [['Draft reply to customer', 'Draft for approval', true], ['Add internal note', 'Auto-do'], ['Add tags', 'Auto-do']] },
  { id: 'g2', name: 'Triage agent', handle: '@triage', desc: 'Sorts new cards and tickets, sets labels and suggests a sprint.', when: 'On event · card created in Triage, ticket created', scope: 'Web App, Mobile App, Billing board', on: true, runs: 214, pending: 1,
    tools: ['cards.read', 'cards.update', 'cards.move', 'tickets.read', 'tickets.update'], outside: ['GitHub', 'Sentry'],
    actions: [['Set labels and priority', 'Auto-do'], ['Move card to sprint', 'Ask first'], ['Assign to a person', 'Draft for approval']] },
  { id: 'g3', name: 'Backlog checker', handle: '@backlog', desc: 'Scans open threads and lists what still needs a reply.', when: 'On schedule · every shift start', scope: 'Support · Morning, Evening, Night', on: true, runs: 42, pending: 0,
    tools: ['threads.search', 'threads.read', 'threads.tag'], outside: [],
    actions: [['Add to Backlog view', 'Auto-do'], ['Notify shift members', 'Auto-do']] },
  { id: 'g4', name: 'Shift handover writer', handle: '@handover', desc: 'Writes the handover note from outgoing to incoming shift.', when: 'On schedule · every shift change', scope: 'Support · all shifts', on: true, runs: 63, pending: 0,
    tools: ['threads.search', 'tickets.search', 'shifts.read', 'announcements.create'], outside: [],
    actions: [['Post handover note', 'Auto-do']] },
  { id: 'g5', name: 'CRM updater', handle: '@crm', desc: 'Updates identity tags and deal stage from conversations.', when: 'On event · thread resolved', scope: 'Acme CRM, Acme Pay · Sales, Support', on: true, runs: 501, pending: 1,
    tools: ['threads.read', 'contacts.update', 'deals.update'], outside: [],
    actions: [['Change identity tag', 'Ask first'], ['Change deal stage', 'Ask first'], ['Add CRM note', 'Auto-do']] },
  { id: 'g6', name: 'Standup writer', handle: '@standup', desc: 'Posts yesterday’s done and today’s plan to Discord.', when: 'On schedule · weekdays 09:30', scope: 'Engineering · Morning', on: true, runs: 31, pending: 0,
    tools: ['cards.search', 'reports.read'], outside: ['Discord', 'GitHub'],
    actions: [['Post message in Discord', 'Auto-do']] },
  { id: 'g7', name: 'Meeting notes agent', handle: '@notes', desc: 'Turns meeting transcripts into a summary, CRM note and tasks.', when: 'On event · meeting completed', scope: 'Sales, Support', on: false, runs: 0, pending: 0,
    tools: ['contacts.update', 'tasks.create', 'threads.add_note'], outside: ['Google Drive'],
    actions: [['Add CRM note', 'Auto-do'], ['Create tasks', 'Draft for approval']] },
]

export const AGENT_TEMPLATES = [
  ['Chat draft agent', 'Auto-reply to draft for each new message'],
  ['Ticket creator', 'Creates a ticket from a thread with /create-ticket'],
  ['Triage agent', 'Sorts new cards and tickets'],
  ['Backlog checker', 'Per team or shift schedule'],
  ['Shift handover writer', 'At every shift change'],
  ['Standup writer', 'Posts to Slack or Discord'],
  ['Card resolution notifier', 'Tells the customer when work is done'],
  ['Release notes writer', 'From cards deployed in a release'],
  ['Meeting notes agent', 'Summary to CRM, tasks from action items'],
  ['CRM updater', 'Tags and deal stage from conversations'],
  ['Schedule planner', 'Drafts shifts from card and ticket load'],
  ['Incident responder', 'Opens the incident card and runbook'],
  ['KB gap writer', 'Drafts articles for questions with no answer'],
  ['Product identifier', 'Suggests the product for a thread'],
]

export const OUTSIDE_SERVERS = ['GitHub', 'Sentry', 'Google Drive', 'Slack', 'Discord']

export const APPROVALS = [
  { id: 'p1', kind: 'change', agent: 'Triage agent', via: 'Asked by Arif Sarkar in Claude', title: 'Give owners to 3 open Acme Pay cards', at: '8 min ago', mode: 'Ask first', to: '/projects/billing-board', open: 'Open Billing board',
    context: 'Prompt: "make sure every new Acme Pay card has an owner, and bump the EUR payout delay"',
    changes: [
      ['PAY-262 Proration applied twice on plan change', 'Unassigned', 'Lena Kraus'],
      ['PAY-264 Invoice PDF shows wrong VAT number', 'Unassigned', 'Tanvir Ahmed'],
      ['PAY-257 Payouts delayed for EUR accounts', 'Priority High', 'Priority Urgent'],
    ] },
  { id: 'p2', kind: 'change', agent: 'CRM updater', via: 'On event · thread resolved', title: 'Change tag for Sam Patel', at: '21 min ago', mode: 'Ask first', to: '/crm/contacts?q=sam@northwind.io', open: 'Open contact',
    context: 'From thread: "We started the trial yesterday, the payout page is what we need."',
    changes: [['Identity tag · Acme Pay', 'Visitor / Lead', 'Trial user'], ['Deal stage · Northwind · payments rollout', 'Demo', 'Trial']] },
  { id: 'p3', kind: 'reply', agent: 'Chat draft agent', via: 'On event · new message', title: 'Reply draft to Priya Mehta', at: '2 min ago', mode: 'Draft for approval', contact: 'Priya Mehta', to: '/inbox/acme-crm?thread=t1', open: 'Open in thread',
    context: 'Acme CRM · Trial user · Kite HQ',
    message: 'Hi, I imported 2,000 contacts but the "Owner" column came in empty. Is that expected?',
    draft: 'Hi Priya, thanks for flagging this. The Owner column only maps when the value matches a teammate’s email in Acme CRM. You can re-run the import with emails in that column, or bulk-assign owners from Contacts → Select all → Set owner. Want me to do the bulk update for you?',
    sources: ['KB: Importing contacts from CSV', 'KB: Bulk edit contacts'] },
]

export const LOG = [
  { id: 'l1', at: '10:38', actor: 'Chat draft agent', kind: 'agent', tool: 'threads.draft_reply', target: 'Thread · Priya Mehta', to: '/inbox/acme-crm?thread=t1', change: 'Draft created', approval: 'Waiting', section: 'Chat', before: '—', after: 'Draft reply (412 chars)' },
  { id: 'l3', at: '10:36', actor: 'Lena Kraus', via: 'Codex', kind: 'personal', tool: 'cards.move', target: 'Card WEB-236 · Bulk assign requests from list view', to: '/projects/web-app?card=WEB-236', change: 'Code review → Done', approval: 'Own permissions', section: 'Projects', before: 'list: Code review', after: 'list: Done' },
  { id: 'l4', at: '10:35', actor: 'Lena Kraus', via: 'Codex', kind: 'personal', tool: 'cards.add_comment', target: 'Card WEB-236 · Bulk assign requests from list view', to: '/projects/web-app?card=WEB-236', change: 'Comment added', approval: 'Own permissions', section: 'Projects', before: '—', after: 'comment: "Merged in PR #1182, bulk assign is live."' },
  { id: 'l2', at: '10:32', actor: 'Triage agent', kind: 'agent', tool: 'cards.update', target: 'Card WEB-258 · Chat widget overlaps cookie banner', to: '/projects/web-app?card=WEB-258', change: 'Priority: none → High', approval: 'Auto-do', section: 'Projects', before: 'priority: none\nlabels: []', after: 'priority: high\nlabels: [bug, web-app]' },
  { id: 'l5', at: '10:26', actor: 'CRM updater', kind: 'agent', tool: 'contacts.update', target: 'Contact · Marco Rossi', to: '/crm/contacts?q=marco@rossilabs.it', change: 'CRM note added', approval: 'Auto-do', section: 'CRM', before: 'notes: 4', after: 'notes: 5 (+ "Asked about SSO for 40 seats")' },
  { id: 'l6', at: '10:22', actor: 'Rafi Hasan', via: 'Claude', kind: 'personal', tool: 'tickets.update', target: 'Request #1028 · API rate limit errors on /payments', to: '/tickets/all-open?id=1028', change: 'Priority: Normal → High', approval: 'Own permissions', section: 'Requests', before: 'priority: Normal', after: 'priority: High' },
  { id: 'l7', at: '10:20', actor: 'Chat draft agent', kind: 'agent', tool: 'threads.draft_reply', target: 'Thread · Yuki Tanaka', to: '/inbox/acme-pay?thread=t7', change: 'Draft sent by Rafi Hasan', approval: 'Approved by Rafi Hasan', section: 'Chat', before: '—', after: 'Reply sent (edited)' },
  { id: 'l8', at: '09:00', actor: 'Backlog checker', kind: 'agent', tool: 'threads.tag', target: '14 threads', to: '/inbox/backlog', change: 'Added to Backlog', approval: 'Auto-do', section: 'Chat', before: 'backlog: 0', after: 'backlog: 14' },
  { id: 'l9', at: '09:00', actor: 'Shift handover writer', kind: 'agent', tool: 'announcements.create', target: 'Morning shift', to: '/team/handover', change: 'Handover note posted', approval: 'Auto-do', section: 'Team & shifts', before: '—', after: 'Handover: Night → Morning (6 open, 2 VIP)' },
  { id: 'l10', at: '08:41', actor: 'Arif Sarkar', via: 'Claude', kind: 'personal', tool: 'deals.update', target: 'Deal · Rossi Labs · +40 seats', to: '/crm/deals?id=d8', change: 'Stage: Identified → Scoping', approval: 'Own permissions', section: 'CRM', before: 'stage: Identified', after: 'stage: Scoping' },
  { id: 'l11', at: 'Yesterday 17:58', actor: 'Triage agent', kind: 'agent', tool: 'cards.move', target: 'Card WEB-239 · CSV export missing custom field columns', to: '/projects/web-app?card=WEB-239', change: 'Backlog → Sprint 24', approval: 'Approved by Lena Kraus', section: 'Projects', before: 'sprint: —', after: 'sprint: Sprint 24' },
]
