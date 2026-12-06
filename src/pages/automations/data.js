// Mock data for the Automations section.

// Section names follow the sidebar (Conversations, Boards, Customers, Help center).
export const SECTIONS = ['Conversations', 'Channels', 'Ecommerce', 'Requests', 'Boards', 'My work', 'Customers', 'Calendar', 'Team & shifts', 'Incidents', 'Help center', 'Forms', 'Schedule', 'Integrations', 'Webhook']

// step kinds: trigger | condition | branch | wait | action
// Finance questions: shared steps for the ready rule (r17) and its template (t21).
export const FINANCE_STEPS = [
  { id: 's1', kind: 'trigger', section: 'Requests', title: 'Request created or conversation tagged', detail: 'All products · tags billing, refund, invoice, payout' },
  { id: 's2', kind: 'condition', title: 'Category is Billing or AI topic is refund, invoice, payout', detail: '',
    conds: [
      { field: 'Request category', op: 'is', v: 'Billing' },
      { join: 'or', field: 'AI topic', op: 'is any of', v: 'Refund, Invoice, Payout' },
    ] },
  { id: 's3', kind: 'action', section: 'Requests', title: 'Assign to team', detail: 'Finance · whole team, first to claim', assign: { team: 'Finance', method: 'whole-team' } },
  { id: 's4', kind: 'action', section: 'My work', title: 'Create task', detail: '“Review {request.topic} for {contact.name}” · Finance, whole team · due within SLA · linked to the request',
    task: { title: 'Review {request.topic} for {contact.name}', to: 'team', team: 'Finance', person: 'Leila Noor', method: 'whole-team', due: 'sla', hours: 4, link: true } },
]

// Large refunds wait for a person: shared by the ready rule (r18) and its template (t22).
export const REFUND_STEPS = [
  { id: 's1', kind: 'trigger', section: 'Requests', title: 'Conversation tagged', detail: 'Acme Store · tag refund' },
  { id: 's2', kind: 'condition', title: 'AI topic is Refund and Order total greater than $200', detail: '',
    conds: [{ field: 'AI topic', op: 'is', v: 'Refund' }, { join: 'and', field: 'Order total', op: 'greater than', v: '$200' }] },
  { id: 's3', kind: 'approval', title: 'Approve refund over $200', detail: '', approval: { who: 'Arif Sarkar', ask: 'Refund {order.total} to {contact.name}?', hours: 24, onTimeout: 'stop' } },
  { id: 's4', kind: 'action', section: 'Ecommerce', title: 'Issue refund in Shopify', detail: 'Full refund of the latest order' },
  { id: 's5', kind: 'action', section: 'Conversations', title: 'Send message to customer', detail: '"Your refund of {order.total} is on its way"' },
]

export const RULES = [
  {
    id: 'r17', name: 'Finance questions → Finance team', from: 'Requests', to: 'Requests', status: 'active', runs: 186, last: '6 min ago', owner: 'Leila Noor', failing: false, category: 'Routing',
    steps: FINANCE_STEPS,
  },
  {
    id: 'r1', name: 'Card moved → update request', from: 'Boards', to: 'Requests', status: 'active', runs: 1204, last: '4 min ago', owner: 'Lena Kraus', failing: false, category: 'Boards and tasks',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Boards', title: 'Card moved to another list', detail: 'Any board · Web App, Mobile App, Billing board' },
      { id: 's2', kind: 'condition', title: 'Card is linked to a request', detail: 'Linked request status is not Closed' },
      { id: 's3', kind: 'action', section: 'Requests', title: 'Update request status', detail: 'In progress → Done maps to Resolved' },
      { id: 's4', kind: 'action', section: 'Conversations', title: 'Send message to customer', detail: '"Your request moved to {card.list}"' },
    ],
  },
  {
    id: 'r2', name: 'Trial expiry follow-up', from: 'Customers', to: 'Customers', status: 'active', runs: 316, last: 'Today 10:40', owner: 'Sara Ali', failing: false, category: 'Customer messages',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Customers', title: 'Contact tag date reached', detail: 'Tag Trial user · expires in 3 days' },
      { id: 's2', kind: 'condition', title: 'Product is Acme CRM', detail: '' },
      { id: 's3', kind: 'action', section: 'Customers', title: 'Send email', detail: 'Template: Booking link · from the contact owner’s mailbox', email: { template: 'Booking link', from: 'owner' } },
      { id: 's4', kind: 'wait', title: 'Wait 2 days', detail: 'Stops if the contact replies', wait: { n: 2, unit: 'days', until: '—', stop: true } },
      { id: 's5', kind: 'branch', title: 'If email opened', detail: 'Yes → Create task · No → Add internal note', yes: 'Create task', no: 'Add internal note' },
    ],
  },
  {
    id: 'r3', name: 'New VIP conversation → senior agents', from: 'Conversations', to: 'Conversations', status: 'active', runs: 88, last: 'Today 10:12', owner: 'Rafi Hasan', failing: false, category: 'Routing',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Conversations', title: 'New conversation started', detail: 'Acme CRM, Acme Pay' },
      { id: 's2', kind: 'condition', title: 'Contact has tag VIP', detail: '' },
      { id: 's3', kind: 'action', section: 'Conversations', title: 'Assign to team', detail: 'Senior agents · whole team, first to claim', assign: { team: 'Senior agents', method: 'whole-team' } },
      { id: 's4', kind: 'action', section: 'Integrations', title: 'Send Slack message', detail: '#support-vip · "VIP conversation from {contact.name}"', chat: { channel: '#support-vip', message: 'VIP conversation from {contact.name}' } },
    ],
  },
  {
    id: 'r4', name: 'Deal won → onboarding card', from: 'Customers', to: 'Boards', status: 'active', runs: 12, last: 'Yesterday', owner: 'Arif Sarkar', failing: false, category: 'Boards and tasks',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Customers', title: 'Deal stage changed', detail: 'To Won' },
      { id: 's2', kind: 'action', section: 'Boards', title: 'Create card', detail: 'Web App · list To do · "Onboard {deal.company}"', card: { board: 'web-app', list: 'To do', title: 'Onboard {deal.company}' } },
      { id: 's3', kind: 'action', section: 'Customers', title: 'Change contact tag', detail: 'Trial user → Client' },
    ],
  },
  {
    id: 'r5', name: 'Shift start → backlog check', from: 'Team & shifts', to: 'Conversations', status: 'active', runs: 90, last: 'Today 09:00', owner: 'Rafi Hasan', failing: true, category: 'Notifications', pauseAfter: 3, streak: 1, onError: 'notify',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Team & shifts', title: 'Shift starts', detail: 'Morning, Evening, Night', shifts: ['Morning', 'Evening', 'Night'] },
      { id: 's2', kind: 'action', section: 'Conversations', title: 'Run backlog check', detail: 'Results go to the incoming shift' },
      { id: 's3', kind: 'action', section: 'Integrations', title: 'Send Discord message', detail: '#support-shift · "Backlog digest for the {shift.name} shift"', chat: { channel: '#support-shift', message: 'Backlog digest for the {shift.name} shift' } },
    ],
  },
  {
    id: 'r6', name: 'Form submitted → request', from: 'Forms', to: 'Requests', status: 'active', runs: 310, last: '2 h ago', owner: 'Tanvir Ahmed', failing: false, category: 'Routing',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Forms', title: 'Form submitted', detail: 'Bug report (Acme Pay), Developer support' },
      { id: 's2', kind: 'action', section: 'Requests', title: 'Create request with form fields', detail: 'Priority from "Impact" field' },
      { id: 's3', kind: 'action', section: 'Customers', title: 'Send email', detail: 'No template · "We got your request {request.id}" · to the submitter', email: { template: 'No template', subject: 'We got your request {request.id}' } },
    ],
  },
  {
    id: 'r7', name: 'Request waiting 2h → notify lead', from: 'Requests', to: 'Integrations', status: 'paused', runs: 57, last: '3 days ago', owner: 'Rafi Hasan', failing: false, category: 'Notifications',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Requests', title: 'Request waiting on agent', detail: 'For 2 hours' },
      { id: 's2', kind: 'condition', title: 'Priority is High or Urgent', detail: '', conds: [{ field: 'Priority', op: 'is any of', v: 'High, Urgent' }] },
      { id: 's3', kind: 'action', section: 'Integrations', title: 'Send Slack message', detail: '#support · "@rafi request {request.id} has waited 2 hours"', chat: { channel: '#support', message: '@rafi request {request.id} has waited 2 hours' } },
    ],
  },
  {
    id: 'r8', name: 'Outage webhook → system-issue card', from: 'Webhook', to: 'Boards', status: 'paused', autoPaused: true, runs: 3, last: '6 days ago', owner: 'Kai Chen', failing: true, category: 'Boards and tasks', pauseAfter: 3, streak: 3, onError: 'task',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Webhook', title: 'Incoming webhook', detail: 'UptimeRobot · monitor down' },
      { id: 's2', kind: 'action', section: 'Boards', title: 'Create card', detail: 'Billing board · list Incidents · "{monitor.name} is down"', card: { board: 'billing-board', list: 'Incidents', title: '{monitor.name} is down' } },
      { id: 's3', kind: 'action', section: 'Team & shifts', title: 'Alert on-call person', detail: 'Whoever is on call today' },
    ],
  },
  {
    id: 'r10', name: 'Where is my order? → auto-answer', from: 'Ecommerce', to: 'Ecommerce', status: 'active', runs: 2416, last: 'Yesterday 08:31', owner: 'Rafi Hasan', failing: false, category: 'Ecommerce',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Ecommerce', title: 'Customer asks about order', detail: 'Website chat, WhatsApp, Messenger, Instagram DMs · Acme Store' },
      { id: 's2', kind: 'condition', title: 'Contact has an order in the last 60 days', detail: 'Matched by email or phone in Shopify' },
      { id: 's3', kind: 'action', section: 'Ecommerce', title: 'Auto-answer with order status', detail: 'Status, carrier and tracking link for the latest order' },
      { id: 's4', kind: 'branch', title: 'If customer asks for a person', detail: 'Yes → Assign to team · No → Continue', yes: 'Assign to team', no: 'Continue' },
    ],
  },
  {
    id: 'r11', name: 'Abandoned cart follow-up', from: 'Ecommerce', to: 'Channels', status: 'active', runs: 384, last: '38 min ago', owner: 'Sara Ali', failing: false, category: 'Ecommerce',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Ecommerce', title: 'Cart abandoned', detail: 'Acme Store · cart value over $40' },
      { id: 's2', kind: 'wait', title: 'Wait 1 hour', detail: 'Stops if an order is placed', wait: { n: 1, unit: 'hours', until: '—', stop: true } },
      { id: 's3', kind: 'branch', title: 'If contact opted in to WhatsApp', detail: 'Yes → Continue · No → Send email', yes: 'Continue', no: 'Send email' },
      { id: 's4', kind: 'action', section: 'Channels', title: 'Send WhatsApp template', detail: 'Template: abandoned_cart_reminder', wa: 'abandoned_cart_reminder' },
    ],
  },
  {
    id: 'r12', name: 'Post-purchase review request', from: 'Ecommerce', to: 'Channels', status: 'active', runs: 912, last: 'Today 09:30', owner: 'Sara Ali', failing: false, category: 'Ecommerce',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Ecommerce', title: 'Order delivered', detail: 'Acme Store · all products' },
      { id: 's2', kind: 'wait', title: 'Wait 3 days', detail: 'Until Contact timezone 09:00', wait: { n: 3, unit: 'days', until: 'Contact timezone 09:00', stop: false } },
      { id: 's3', kind: 'condition', title: 'Order was not refunded', detail: 'No open request about this order' },
      { id: 's4', kind: 'action', section: 'Channels', title: 'Send review request', detail: 'Email with a review link, 1 to 5 stars' },
    ],
  },
  {
    id: 'r13', name: 'Auto-hide spam comments', from: 'Channels', to: 'Channels', status: 'active', runs: 1530, last: 'Today 07:41', owner: 'Rafi Hasan', failing: false, category: 'Moderation',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Channels', title: 'Comment received', detail: 'Facebook and Instagram · posts and ads' },
      { id: 's2', kind: 'condition', title: 'Comment contains a link or spam keyword', detail: '"DM me", "crypto", "free followers"' },
      { id: 's3', kind: 'action', section: 'Channels', title: 'Hide comment', detail: 'Hidden from the public, still visible to the author' },
      { id: 's4', kind: 'action', section: 'Conversations', title: 'Add tag', detail: 'spam-hidden' },
    ],
  },
  {
    id: 'r14', name: 'Instagram DMs → Store support', from: 'Channels', to: 'Conversations', status: 'active', runs: 640, last: '9 min ago', owner: 'Rafi Hasan', failing: false, category: 'Routing',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Channels', title: 'Message received on channel', detail: 'Instagram DMs, story replies and mentions · @acme.store, @acmepay' },
      { id: 's2', kind: 'condition', title: 'Contact is not a client', detail: 'Clients keep their usual team' },
      { id: 's3', kind: 'action', section: 'Conversations', title: 'Assign to team', detail: 'Store support · round robin, one person on shift', assign: { team: 'Store support', method: 'round-robin' } },
    ],
  },
  {
    id: 'r15', name: 'WhatsApp window closing → remind agent', from: 'Channels', to: 'Conversations', status: 'active', runs: 205, last: '1 h ago', owner: 'Rafi Hasan', failing: false, category: 'Notifications',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Channels', title: 'WhatsApp reply window closing', detail: '2 hours before the 24-hour window ends' },
      { id: 's2', kind: 'condition', title: 'Last message is from the customer', detail: 'Conversation is open' },
      { id: 's3', kind: 'action', section: 'Conversations', title: 'Notify assignee', detail: '"Reply to {contact.name} before {window.ends}. After that only templates can be sent."' },
    ],
  },
  {
    id: 'r16', name: 'VIP order over $500 → priority', from: 'Ecommerce', to: 'Conversations', status: 'paused', runs: 41, last: '2 days ago', owner: 'Arif Sarkar', failing: false, category: 'Ecommerce',
    steps: [
      { id: 's1', kind: 'trigger', section: 'Ecommerce', title: 'Order created', detail: 'Acme Store' },
      { id: 's2', kind: 'condition', title: 'Order total over $500', detail: 'Or customer total spent over $2,000' },
      { id: 's3', kind: 'action', section: 'Customers', title: 'Change contact tag', detail: 'Add VIP' },
      { id: 's4', kind: 'action', section: 'Conversations', title: 'Set priority', detail: 'High for this contact’s open and new conversations' },
    ],
  },
  {
    id: 'r18', name: 'Refund over $200 → lead approval', from: 'Requests', to: 'Ecommerce', status: 'active', runs: 9, last: 'Today 10:20', owner: 'Leila Noor', failing: false, category: 'Ecommerce',
    steps: REFUND_STEPS,
  },
]

export const TRIGGERS = {
  Conversations: ['New conversation started', 'Message received', 'Conversation waiting on agent', 'Conversation resolved'],
  Channels: ['Message received on channel', 'Comment received', 'Story reply or mention', 'WhatsApp reply window closing', 'Channel needs attention'],
  Ecommerce: ['Order created', 'Order fulfilled', 'Order delivered', 'Order refunded', 'Cart abandoned', 'Customer asks about order'],
  Requests: ['Request created', 'Conversation tagged', 'Request created or conversation tagged', 'Status changed', 'Request waiting on agent', 'SLA about to breach'],
  Boards: ['Card created', 'Card moved to another list', 'Card assigned', 'Comment added'],
  Customers: ['Contact created', 'Contact tag added', 'Contact tag date reached', 'Deal stage changed', 'Email replied'],
  Calendar: ['Call booked', 'Meeting completed', 'Booking cancelled'],
  'Team & shifts': ['Shift starts', 'Shift ends', 'Leave approved', 'Tracker clock-in'],
  Incidents: ['Incident declared', 'Incident resolved', 'Monitor reports down'],
  'Help center': ['Article published', 'Article rated unhelpful'],
  Forms: ['Form submitted'],
  Schedule: ['Every day at', 'Every weekday at'],
  Webhook: ['Incoming webhook', 'Incoming email'],
}
export const TRIGGER_SECTIONS = Object.keys(TRIGGERS)

// What a rule can do, by the section it acts in. Website greetings and proactive messages are set in Settings › Messages and triggers.
export const ACTIONS_BY_SECTION = {
  Conversations: ['Assign to team', 'Assign to person', 'Add tag', 'Add internal note', 'Send message to customer', 'Set priority', 'Notify assignee', 'Run backlog check'],
  Requests: ['Create request', 'Create request with form fields', 'Update request status', 'Assign to team', 'Assign to person', 'Set priority', 'Add tag'],
  Boards: ['Create card', 'Move card'],
  'My work': ['Create task'],
  Customers: ['Send email', 'Change contact tag'],
  Channels: ['Send WhatsApp template', 'Send SMS', 'Send Messenger message', 'Send review request', 'Hide comment', 'Reply to comment', 'Reply privately to comment'],
  Ecommerce: ['Auto-answer with order status', 'Issue refund in Shopify', 'Create discount code'],
  'Team & shifts': ['Alert on-call person'],
  Incidents: ['Declare incident', 'Post status update'],
  // Built-in AI: runs on the workspace AI credits (or the workspace's own API key).
  AI: ['Draft reply for review', 'Summarize for the assignee', 'Detect topic and sentiment'],
  Integrations: ['Send Slack message', 'Send Discord message', 'Send webhook'],
}
export const ACTION_SECTIONS = Object.keys(ACTIONS_BY_SECTION)
export const ACTIONS = [...new Set(Object.values(ACTIONS_BY_SECTION).flat())]

// Fields a condition step can check
export const CONDITION_FIELDS = [
  'Request category', 'AI topic', 'AI sentiment', 'Conversation tag', 'Contact tag', 'Product', 'Priority', 'Deal stage', 'Shift', 'Contact country',
  'Channel', 'Order total', 'Order status', 'Customer total spent', 'Cart value', 'Comment text', 'WhatsApp window',
]
// Values worked out by EzyDesk's built-in AI. A rule that checks or does one of these uses one AI credit per run.
export const AI_FIELDS = ['AI topic', 'AI sentiment']
export const AI_TRIGGERS = ['Customer asks about order']
export const AI_ACTIONS = ['Draft reply for review', 'Summarize for the assignee', 'Detect topic and sentiment', 'Auto-answer with order status']
/** Does this step run the built-in AI? */
export const usesAi = (s) => (s.kind === 'trigger' && AI_TRIGGERS.includes(s.title)) || (s.kind === 'action' && AI_ACTIONS.includes(s.title))
  || (s.kind === 'condition' && (s.conds ? s.conds.some((c) => AI_FIELDS.includes(c.field)) : /\bAI\b/.test(s.title)))

// Rule categories on All rules. Rules that fire on the same event run in list order, top to bottom (Zendesk trigger categories).
export const CATEGORIES = ['Routing', 'Notifications', 'Customer messages', 'Boards and tasks', 'Ecommerce', 'Moderation']
// What happens after a rule's run fails for good (after 3 retries).
export const ON_ERROR = [
  { id: 'none', label: 'Only list it in Failures' },
  { id: 'notify', label: 'Notify the rule owner' },
  { id: 'task', label: 'Create a task for the rule owner' },
  { id: 'slack', label: 'Post in #support on Slack' },
]

export const CONDITION_OPS = ['is', 'is not', 'is any of', 'contains', 'greater than', 'less than']

// Approved WhatsApp templates (Settings › Channels › WhatsApp templates).
export const WA_TEMPLATES = ['order_shipped', 'order_confirmation', 'follow_up_after_chat', 'abandoned_cart_reminder', 'return_label', 'payout_delayed', 'reply_to_request', 'trial_ending']
// Discord channels the EzyDesk bot can no longer post to (it was removed from them).
export const DISCORD_NO_ACCESS = ['#support-shift']

export const TEMPLATES = [
  { id: 't1', cat: 'Conversations', name: 'Route VIP chats to senior agents', desc: 'A new conversation from a VIP contact goes to the Senior agents team.' },
  { id: 't2', cat: 'Conversations', name: 'Off-hours auto note', desc: 'When no shift covers a product, add an internal note so the next shift picks the conversation up.' },
  { id: 't21', cat: 'Requests', name: 'Finance questions → Finance team', desc: 'Billing, refund, invoice and payout questions go to Finance with a task anyone on the team can claim.' },
  { id: 't3', cat: 'Requests', name: 'Escalate breaching SLA', desc: 'Notify the lead in Slack 30 min before a request breaches SLA.' },
  { id: 't4', cat: 'Requests', name: 'Form to request', desc: 'Create a request from a form, assign it and email the submitter.' },
  { id: 't5', cat: 'Boards', name: 'Card done → resolve request', desc: 'Resolve the linked request and tell the customer when a card is done.' },
  { id: 't6', cat: 'Boards', name: 'Deployed → close with version', desc: 'Close linked requests with the release version when a card is deployed.' },
  { id: 't8', cat: 'Customers', name: 'Deal won → onboarding card', desc: 'Create an onboarding card on a board when a deal is won.' },
  { id: 't9', cat: 'Calendar', name: 'Meeting done → follow-up task', desc: 'Create a follow-up task for the owner after a meeting ends.' },
  { id: 't10', cat: 'Team & shifts', name: 'Shift start backlog check', desc: 'Run a backlog check for the incoming shift and post the digest to Slack.' },
  { id: 't11', cat: 'Team & shifts', name: 'Daily standup to Discord', desc: 'Post yesterday’s done cards to a Discord channel each weekday.' },
  { id: 't13', cat: 'Ecommerce', name: 'Where is my order? auto-answer', desc: 'Answer order-status questions with the latest order, carrier and tracking link.' },
  { id: 't14', cat: 'Ecommerce', name: 'Abandoned cart follow-up', desc: 'Send a WhatsApp template or email an hour after a cart is left.' },
  { id: 't15', cat: 'Ecommerce', name: 'Post-purchase review request', desc: 'Ask for a review three days after delivery. Skipped if refunded.' },
  { id: 't16', cat: 'Ecommerce', name: 'VIP order → priority', desc: 'Tag the customer VIP and raise priority when an order is over $500.' },
  { id: 't17', cat: 'Channels', name: 'Auto-hide spam comments', desc: 'Hide Facebook and Instagram comments with links or spam keywords.' },
  { id: 't18', cat: 'Channels', name: 'Instagram DMs to one team', desc: 'Route Instagram DMs, story replies and mentions to one team.' },
  { id: 't19', cat: 'Channels', name: 'WhatsApp window reminder', desc: 'Remind the assignee before the 24-hour WhatsApp reply window closes.' },
  { id: 't22', cat: 'Ecommerce', name: 'Large refund needs approval', desc: 'Refunds over $200 wait until a lead approves them, then the refund is issued and the customer told.' },
  { id: 't12', cat: 'Help center', name: 'Unhelpful article → task', desc: 'Create a review task when an article gets three unhelpful ratings.' },
]

// Each run links to the exact record it acted on (`to` = deep link, `item` = what opens there). `ruleId` is the rule that ran.
export const RUNS = [
  { id: 'run-9186', ruleId: 'r2', event: 'Priya Mehta · Acme CRM trial ends 20 Nov', status: 'waiting', at: 'Today 10:40', dur: '—', to: '/crm/contacts?q=priya@kitehq.com', item: 'Contact · Priya Mehta' },
  { id: 'run-9195', ruleId: 'r18', event: 'Carlos Mendes · refund request, order $240', status: 'waiting', at: 'Today 10:20', dur: '—', to: '/inbox/acme-store?thread=t15', item: 'Conversation · Carlos Mendes', approval: 'pending' },
  { id: 'run-9185', ruleId: 'r1', event: 'Card WEB-236 moved to Done', status: 'ok', at: 'Today 10:36', dur: '1.2s', to: '/projects/web-app?card=WEB-236', item: 'Card WEB-236' },
  { id: 'run-9190', ruleId: 'r17', event: 'Request #1042 from John Carter · AI topic: invoice', status: 'ok', at: 'Today 10:34', dur: '0.7s', to: '/tickets/all-open?id=1042', item: 'Request #1042' },
  { id: 'run-9184', ruleId: 'r14', event: 'Instagram DM from Mia Thompson', status: 'ok', at: 'Today 10:31', dur: '0.5s', to: '/inbox/unassigned?thread=t16', item: 'Conversation · Mia Thompson' },
  { id: 'run-9182', ruleId: 'r3', event: 'Conversation from Yuki Tanaka', status: 'ok', at: 'Today 10:12', dur: '0.6s', to: '/inbox/acme-pay?thread=t7', item: 'Conversation · Yuki Tanaka' },
  { id: 'run-9191', ruleId: 'r17', event: 'Request #1040 from Yuki Tanaka · AI topic: refund', status: 'ok', at: 'Today 10:05', dur: '0.8s', to: '/tickets/all-open?id=1040', item: 'Request #1040' },
  { id: 'run-9181', ruleId: 'r11', event: 'Omar Haddad · cart $187', status: 'ok', at: 'Today 10:02', dur: '1.1s', to: '/crm/contacts?q=omar.h@outlook.com', item: 'Contact · Omar Haddad' },
  { id: 'run-9180', ruleId: 'r5', event: 'Morning shift started', status: 'failed', at: 'Today 09:00', dur: '3.4s', to: '/inbox/backlog', item: 'Backlog view' },
  { id: 'run-9192', ruleId: 'r17', event: 'Request #1041 from Marco Rossi · AI topic: login', status: 'skipped', at: 'Today 08:58', dur: '0.3s', to: '/tickets/all-open?id=1041', item: 'Request #1041' },
  { id: 'run-9179', ruleId: 'r1', event: 'Card WEB-239 moved to QA', status: 'skipped', at: 'Today 08:51', dur: '0.2s', to: '/projects/web-app?card=WEB-239', item: 'Card WEB-239' },
  { id: 'run-9178', ruleId: 'r6', event: 'Developer support form from Sam Patel · API rate limit errors on /payments', status: 'ok', at: 'Today 08:40', dur: '0.9s', to: '/tickets/all-open?id=1028', item: 'Request #1028' },
  { id: 'run-9177', ruleId: 'r1', event: 'Card WEB-221 moved to Deployed', status: 'ok', at: 'Today 08:30', dur: '1.4s', to: '/projects/web-app?card=WEB-221', item: 'Card WEB-221' },
  { id: 'run-9183', ruleId: 'r13', event: 'Instagram comment from @crypto.gains.daily', status: 'ok', at: 'Today 07:41', dur: '0.4s', to: '/inbox/comments?comment=c6', item: 'Hidden comment · @crypto.gains.daily' },
  { id: 'run-9176', ruleId: 'r5', event: 'Night shift started', status: 'ok', at: 'Yesterday 22:00', dur: '2.8s', to: '/inbox/backlog', item: 'Backlog view' },
  { id: 'run-9193', ruleId: 'r17', event: 'Conversation from Yuki Tanaka tagged payout', status: 'ok', at: 'Yesterday 17:12', dur: '0.6s', to: '/tickets/all-open?id=1029', item: 'Request #1029' },
  { id: 'run-9194', ruleId: 'r17', event: 'Request #1035 from John Carter · category: Billing', status: 'ok', at: 'Yesterday 16:40', dur: '0.7s', to: '/tickets/all-open?id=1035', item: 'Request #1035' },
  { id: 'run-9175', ruleId: 'r6', event: 'Bug report from John Carter · Invoice PDF shows wrong VAT', status: 'ok', at: 'Yesterday 16:38', dur: '1.0s', to: '/tickets/all-open?id=1035', item: 'Request #1035' },
  { id: 'run-9174', ruleId: 'r4', event: 'Deal won · Hoshi · Acme CRM add-on', status: 'ok', at: 'Yesterday 16:05', dur: '2.1s', to: '/crm/deals?id=d6', item: 'Deal · Hoshi · Acme CRM add-on' },
  { id: 'run-9173', ruleId: 'r2', event: 'Hana Kim · Acme CRM trial ends 20 Nov', status: 'ok', at: 'Yesterday 10:40', dur: '1.1s', to: '/crm/contacts?q=hana@kitehq.com', item: 'Contact · Hana Kim' },
  { id: 'run-9172', ruleId: 'r10', event: 'WhatsApp from Carlos Mendes · “Where is my order?”', status: 'ok', at: 'Yesterday 08:31', dur: '0.8s', to: '/inbox/acme-store?thread=t15', item: 'Conversation · Carlos Mendes' },
  { id: 'run-9168', ruleId: 'r8', event: 'UptimeRobot: api.acmepay.io down', status: 'failed', at: '11 Nov 03:12', dur: '0.4s', to: '/projects/billing-board', item: 'Billing board · no card was created' },
]

// Totals behind the Run history numbers. The table lists the latest runs; these count every run.
// week = the 30-day run counts of all rules (8,394) / 30 × 7. Failed runs are counted from the list.
export const RUN_STATS = { today: 104, week: 1959, waiting: 94 }

// Runs that stopped after 3 retries. `step` is the action that failed; `link` opens the place to fix it.
export const FAILURES = [
  { id: 'f1', ruleId: 'r5', run: 'run-9180', step: 'Send Discord message', error: 'Discord returned 403: Missing access to #support-shift', at: 'Today 09:00', event: 'Morning shift started', tries: 3,
    hint: 'The EzyDesk bot was removed from the channel. Re-add it in Discord or pick another channel in the rule.', link: { label: 'Open Discord settings', to: '/integrations/connected?app=discord' } },
  { id: 'f2', ruleId: 'r8', run: 'run-9168', step: 'Create card', error: 'Board "Billing board" has no list named "Incidents"', at: '11 Nov 03:12', event: 'UptimeRobot: api.acmepay.io down', tries: 3,
    hint: 'The list was renamed to "Investigating". Pick the new list in the rule, then replay.', link: { label: 'Open Billing board', to: '/projects/billing-board' } },
]

export const RESOLVED_FAILURES = [
  { id: 'f0', rule: 'Trial expiry follow-up', step: 'Send email', error: 'Mailbox sara@acme.com needs to reconnect', at: '9 Nov 10:40', by: 'Replayed by Sara Ali' },
  { id: 'f-1', rule: 'Form submitted → request', step: 'Create request', error: 'Required field "Product" was empty', at: '4 Nov 15:02', by: 'Rule updated by Tanvir Ahmed' },
]

// Templates with more than one action keep their full steps here (used instead of TPL_STEPS).
export const TPL_FULL = {
  t21: FINANCE_STEPS,
  t22: REFUND_STEPS,
  t10: [
    { id: 's1', kind: 'trigger', section: 'Team & shifts', title: 'Shift starts', detail: 'Morning, Evening, Night', shifts: ['Morning', 'Evening', 'Night'] },
    { id: 's2', kind: 'action', section: 'Conversations', title: 'Run backlog check', detail: 'Results go to the incoming shift' },
    { id: 's3', kind: 'action', section: 'Integrations', title: 'Send Slack message', detail: '#support · "Backlog digest for the {shift.name} shift"', chat: { channel: '#support', message: 'Backlog digest for the {shift.name} shift' } },
  ],
}

// Trigger and first action for each template: [trigger section, trigger, condition, action section, action]
export const TPL_STEPS = {
  t22: ['Requests', 'Conversation tagged', 'AI topic is Refund', 'Ecommerce', 'Issue refund in Shopify'],
  t21: ['Requests', 'Request created or conversation tagged', 'Category is Billing or AI topic is refund, invoice, payout', 'My work', 'Create task'],
  t1: ['Conversations', 'New conversation started', 'Contact has tag VIP', 'Conversations', 'Assign to team'],
  t2: ['Conversations', 'Message received', 'No shift covers the product', 'Conversations', 'Add internal note'],
  t3: ['Requests', 'SLA about to breach', 'Breach in 30 minutes', 'Integrations', 'Send Slack message'],
  t4: ['Forms', 'Form submitted', 'Form is any request form', 'Requests', 'Create request'],
  t5: ['Boards', 'Card moved to another list', 'List is Done', 'Requests', 'Update request status'],
  t6: ['Boards', 'Card moved to another list', 'List is Deployed', 'Requests', 'Update request status'],
  t8: ['Customers', 'Deal stage changed', 'Stage is Won', 'Boards', 'Create card'],
  t9: ['Calendar', 'Meeting completed', 'Meeting has a contact', 'My work', 'Create task'],
  t10: ['Team & shifts', 'Shift starts', 'Shift is any', 'Integrations', 'Send Slack message'],
  t11: ['Schedule', 'Every weekday at', 'Time is 09:30', 'Integrations', 'Send Discord message'],
  t12: ['Help center', 'Article rated unhelpful', '3 unhelpful ratings in 7 days', 'My work', 'Create task'],
  t13: ['Ecommerce', 'Customer asks about order', 'Contact has a recent order', 'Ecommerce', 'Auto-answer with order status'],
  t14: ['Ecommerce', 'Cart abandoned', 'Cart value over $40', 'Channels', 'Send WhatsApp template'],
  t15: ['Ecommerce', 'Order delivered', 'Order was not refunded', 'Channels', 'Send review request'],
  t16: ['Ecommerce', 'Order created', 'Order total over $500', 'Conversations', 'Set priority'],
  t17: ['Channels', 'Comment received', 'Comment contains a link or spam keyword', 'Channels', 'Hide comment'],
  t18: ['Channels', 'Message received on channel', 'Channel is Instagram', 'Conversations', 'Assign to team'],
  t19: ['Channels', 'WhatsApp reply window closing', 'Last message is from the customer', 'Conversations', 'Notify assignee'],
}

// Earlier saved versions of a few rules (newest first). Every rule's current steps are its latest version; saving adds one.
export const VERSIONS = {
  r5: [
    { v: 2, at: 'Mon 9 Nov 16:12', by: 'Rafi Hasan', note: 'Digest moved from Slack to Discord #support-shift' },
    { v: 1, at: 'Mon 2 Nov 11:30', by: 'Rafi Hasan', note: 'Created from the template "Shift start backlog check"',
      steps: [
        { id: 's1', kind: 'trigger', section: 'Team & shifts', title: 'Shift starts', detail: 'Morning, Evening, Night', shifts: ['Morning', 'Evening', 'Night'] },
        { id: 's2', kind: 'action', section: 'Conversations', title: 'Run backlog check', detail: 'Results go to the incoming shift' },
        { id: 's3', kind: 'action', section: 'Integrations', title: 'Send Slack message', detail: '#support · "Backlog digest for the {shift.name} shift"', chat: { channel: '#support', message: 'Backlog digest for the {shift.name} shift' } },
      ] },
  ],
  r17: [
    { v: 2, at: 'Thu 12 Nov 09:05', by: 'Leila Noor', note: 'Added AI topic and the Finance task' },
    { v: 1, at: 'Tue 3 Nov 14:40', by: 'Leila Noor', note: 'Created',
      steps: [
        { id: 's1', kind: 'trigger', section: 'Requests', title: 'Request created', detail: 'All products' },
        { id: 's2', kind: 'condition', title: 'Request category is Billing', detail: '', conds: [{ field: 'Request category', op: 'is', v: 'Billing' }] },
        { id: 's3', kind: 'action', section: 'Requests', title: 'Assign to team', detail: 'Finance · whole team, first to claim', assign: { team: 'Finance', method: 'whole-team' } },
      ] },
  ],
  r8: [
    { v: 1, at: 'Wed 4 Nov 10:15', by: 'Kai Chen', note: 'Created' },
  ],
}
