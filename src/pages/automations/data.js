// Mock data for the Automations section.

export const SECTIONS = ['Chat', 'Channels', 'Ecommerce', 'Live visitors', 'Requests', 'Projects', 'CRM & email', 'Calendar', 'Team & shifts', 'Knowledge Base', 'Forms', 'Schedule', 'Webhook']

// step kinds: trigger | condition | branch | wait | action
// Finance questions: shared steps for the ready rule (r17) and its template (t21).
export const FINANCE_STEPS = [
  { id: 's1', kind: 'trigger', section: 'Requests', title: 'Request created or conversation tagged', detail: 'All products · tags billing, refund, invoice, payout' },
  { id: 's2', kind: 'condition', title: 'Category is Billing or AI topic is refund, invoice, payout', detail: 'Country scope: all countries',
    conds: [
      { field: 'Request category', op: 'is', v: 'Billing' },
      { join: 'or', field: 'AI topic', op: 'is any of', v: 'Refund, Invoice, Payout' },
    ] },
  { id: 's3', kind: 'action', section: 'Requests', title: 'Assign to team', detail: 'Finance · whole team, first to claim', assign: { team: 'Finance', method: 'whole-team' } },
  { id: 's4', kind: 'action', section: 'Requests', title: 'Create task', detail: '“Review {topic} for {customer}” · Finance, whole team · due within SLA · linked to the request',
    task: { title: 'Review {topic} for {customer}', to: 'team', team: 'Finance', person: 'Leila Noor', method: 'whole-team', due: 'sla', hours: 4, link: true } },
]

export const RULES = [
  {
    id: 'r17', name: 'Finance questions → Finance team', from: 'Requests', to: 'Requests', status: 'active', runs: 186, last: '14 min ago', owner: 'Leila Noor', failing: false,
    steps: FINANCE_STEPS,
  },
  {
    id: 'r1', name: 'Card moved → update request', from: 'Projects', to: 'Requests', status: 'active', runs: 1204, last: '4 min ago', owner: 'Lena Kraus', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Projects', title: 'Card moved to another list', detail: 'Any board · Web App, Mobile App, Billing board' },
      { id: 's2', kind: 'condition', title: 'Card is linked to a request', detail: 'Linked request status is not Closed' },
      { id: 's3', kind: 'action', section: 'Requests', title: 'Update request status', detail: 'In progress → Done maps to Resolved' },
      { id: 's4', kind: 'action', section: 'Chat', title: 'Post note in customer thread', detail: 'Visible to customer: "Your request moved to {card.list}"' },
    ],
  },
  {
    id: 'r2', name: 'Trial expiry follow-up', from: 'CRM & email', to: 'CRM & email', status: 'active', runs: 316, last: '1 h ago', owner: 'Sara Ali', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'CRM & email', title: 'Contact tag date reached', detail: 'Tag Trial user · expires in 3 days' },
      { id: 's2', kind: 'condition', title: 'Product is Acme CRM', detail: 'Country scope: all countries' },
      { id: 's3', kind: 'action', section: 'CRM & email', title: 'Send email from owner’s mailbox', detail: 'Template: Trial ending soon' },
      { id: 's4', kind: 'wait', title: 'Wait 2 days', detail: 'Stops if the contact replies' },
      { id: 's5', kind: 'branch', title: 'If email opened', detail: 'Yes → create follow-up task for owner · No → post note in thread' },
    ],
  },
  {
    id: 'r3', name: 'New VIP thread → senior agents', from: 'Chat', to: 'Chat', status: 'active', runs: 88, last: 'Today 10:12', owner: 'Rafi Hasan', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Chat', title: 'New thread started', detail: 'Acme CRM, Acme Pay' },
      { id: 's2', kind: 'condition', title: 'Contact has tag VIP', detail: 'Country scope: all countries' },
      { id: 's3', kind: 'action', section: 'Chat', title: 'Assign to team', detail: 'Senior agents on current shift' },
      { id: 's4', kind: 'action', section: 'Webhook', title: 'Send Slack message', detail: '#support-vip · "VIP chat from {contact.name}"' },
    ],
  },
  {
    id: 'r4', name: 'Deal won → create project', from: 'CRM & email', to: 'Projects', status: 'active', runs: 12, last: 'Yesterday', owner: 'Arif Sarkar', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'CRM & email', title: 'Deal stage changed', detail: 'To Won' },
      { id: 's2', kind: 'action', section: 'Projects', title: 'Create project from template', detail: 'Template: Client onboarding' },
      { id: 's3', kind: 'action', section: 'CRM & email', title: 'Change contact tag', detail: 'Trial user → Client' },
    ],
  },
  {
    id: 'r5', name: 'Shift start → backlog check', from: 'Team & shifts', to: 'Chat', status: 'active', runs: 42, last: 'Today 09:00', owner: 'Rafi Hasan', failing: true,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Schedule', title: 'Shift starts', detail: 'Morning, Evening, Night' },
      { id: 's2', kind: 'action', section: 'Chat', title: 'Run backlog check', detail: 'Results go to the incoming shift' },
      { id: 's3', kind: 'action', section: 'Webhook', title: 'Send Discord message', detail: '#support-shift · backlog digest' },
    ],
  },
  {
    id: 'r6', name: 'Form submitted → request', from: 'Forms', to: 'Requests', status: 'active', runs: 310, last: '2 h ago', owner: 'Tanvir Ahmed', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Forms', title: 'Form submitted', detail: 'Bug report (Acme Pay)' },
      { id: 's2', kind: 'action', section: 'Requests', title: 'Create request with form fields', detail: 'Priority from "Impact" field' },
      { id: 's3', kind: 'action', section: 'CRM & email', title: 'Email the submitter', detail: 'Template: We got your request' },
    ],
  },
  {
    id: 'r7', name: 'Request waiting 2h → notify lead', from: 'Requests', to: 'Webhook', status: 'paused', runs: 57, last: '3 days ago', owner: 'Rafi Hasan', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Requests', title: 'Request waiting on agent', detail: 'For 2 hours' },
      { id: 's2', kind: 'condition', title: 'Priority is High or Urgent', detail: 'Country scope: all countries' },
      { id: 's3', kind: 'action', section: 'Webhook', title: 'Send Slack message', detail: '@rafi in #support' },
    ],
  },
  {
    id: 'r8', name: 'Outage webhook → system-issue card', from: 'Webhook', to: 'Projects', status: 'active', runs: 3, last: '6 days ago', owner: 'Kai Chen', failing: true,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Webhook', title: 'Incoming webhook', detail: 'UptimeRobot · monitor down' },
      { id: 's2', kind: 'action', section: 'Projects', title: 'Create card', detail: 'Billing board · label System issue' },
      { id: 's3', kind: 'action', section: 'Team & shifts', title: 'Alert on-call person', detail: 'Current on-call shift' },
    ],
  },
  {
    id: 'r9', name: 'Spain visitors → Spanish greeting', from: 'Chat', to: 'Chat', status: 'draft', runs: 0, last: '—', owner: 'Tanvir Ahmed', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Chat', title: 'Widget opened', detail: 'Acme CRM' },
      { id: 's2', kind: 'condition', title: 'Visitor country', detail: 'Country scope: Spain, Mexico' },
      { id: 's3', kind: 'action', section: 'Chat', title: 'Show greeting', detail: '"Hola, ¿en qué podemos ayudarte?"' },
    ],
  },
  {
    id: 'r10', name: 'Where is my order? → auto-answer', from: 'Ecommerce', to: 'Chat', status: 'active', runs: 2416, last: '6 min ago', owner: 'Rafi Hasan', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Ecommerce', title: 'Customer asks about order', detail: 'Website chat, WhatsApp, Messenger, Instagram DMs · Acme Store' },
      { id: 's2', kind: 'condition', title: 'Contact has an order in the last 60 days', detail: 'Matched by email or phone in Shopify' },
      { id: 's3', kind: 'action', section: 'Ecommerce', title: 'Auto-answer with order status', detail: 'Status, carrier and tracking link for the latest order' },
      { id: 's4', kind: 'branch', title: 'If customer asks for a person', detail: 'Yes → assign to Store support · No → resolve after 24 h' },
    ],
  },
  {
    id: 'r11', name: 'Abandoned cart follow-up', from: 'Ecommerce', to: 'Channels', status: 'active', runs: 384, last: '35 min ago', owner: 'Sara Ali', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Ecommerce', title: 'Cart abandoned', detail: 'Acme Store · cart value over $40' },
      { id: 's2', kind: 'wait', title: 'Wait 1 hour', detail: 'Stops if an order is placed' },
      { id: 's3', kind: 'branch', title: 'If contact opted in to WhatsApp', detail: 'Yes → WhatsApp template cart_reminder · No → email "You left something behind"' },
      { id: 's4', kind: 'action', section: 'Channels', title: 'Send WhatsApp template', detail: 'Template: cart_reminder · {contact.first_name}, {cart.items}' },
    ],
  },
  {
    id: 'r12', name: 'Post-purchase review request', from: 'Ecommerce', to: 'Channels', status: 'active', runs: 912, last: 'Today 09:30', owner: 'Sara Ali', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Ecommerce', title: 'Order delivered', detail: 'Acme Store · all products' },
      { id: 's2', kind: 'wait', title: 'Wait 3 days', detail: 'Contact timezone 10:00' },
      { id: 's3', kind: 'condition', title: 'Order was not refunded', detail: 'No open request about this order' },
      { id: 's4', kind: 'action', section: 'Channels', title: 'Send review request', detail: 'WhatsApp template review_request, else email' },
    ],
  },
  {
    id: 'r13', name: 'Auto-hide spam comments', from: 'Channels', to: 'Channels', status: 'active', runs: 1530, last: '12 min ago', owner: 'Rafi Hasan', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Channels', title: 'Comment received', detail: 'Facebook and Instagram · posts and ads' },
      { id: 's2', kind: 'condition', title: 'Comment contains a link or spam keyword', detail: '"DM me", "crypto", "free followers"' },
      { id: 's3', kind: 'action', section: 'Channels', title: 'Hide comment', detail: 'Hidden from the public, still visible to the author' },
      { id: 's4', kind: 'action', section: 'Chat', title: 'Add tag', detail: 'spam-hidden' },
    ],
  },
  {
    id: 'r14', name: 'Instagram DMs → social team', from: 'Channels', to: 'Chat', status: 'active', runs: 640, last: '9 min ago', owner: 'Rafi Hasan', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Channels', title: 'Message received on channel', detail: 'Instagram DMs, story replies and mentions · @acme.store, @acmepay' },
      { id: 's2', kind: 'condition', title: 'Contact is not a client', detail: 'Clients keep their usual team' },
      { id: 's3', kind: 'action', section: 'Chat', title: 'Assign to team', detail: 'Social team on current shift' },
    ],
  },
  {
    id: 'r15', name: 'WhatsApp window closing → remind agent', from: 'Channels', to: 'Chat', status: 'active', runs: 205, last: '1 h ago', owner: 'Rafi Hasan', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Channels', title: 'WhatsApp reply window closing', detail: '2 hours before the 24-hour window ends' },
      { id: 's2', kind: 'condition', title: 'Last message is from the customer', detail: 'Thread is open' },
      { id: 's3', kind: 'action', section: 'Chat', title: 'Notify assignee', detail: '"Reply to {contact.name} before {window.ends}. After that only templates can be sent."' },
    ],
  },
  {
    id: 'r16', name: 'VIP order over $500 → priority', from: 'Ecommerce', to: 'Chat', status: 'paused', runs: 41, last: '2 days ago', owner: 'Arif Sarkar', failing: false,
    steps: [
      { id: 's1', kind: 'trigger', section: 'Ecommerce', title: 'Order created', detail: 'Acme Store' },
      { id: 's2', kind: 'condition', title: 'Order total over $500', detail: 'Or customer total spent over $2,000' },
      { id: 's3', kind: 'action', section: 'CRM & email', title: 'Change contact tag', detail: 'Add VIP' },
      { id: 's4', kind: 'action', section: 'Chat', title: 'Set priority', detail: 'High for this contact’s open and new threads' },
    ],
  },
]

export const TRIGGERS = {
  Chat: ['New thread started', 'Message received', 'Thread waiting on agent', 'Thread resolved', 'Widget opened'],
  Channels: ['Message received on channel', 'Comment received', 'Story reply or mention', 'WhatsApp reply window closing', 'Channel needs attention'],
  Ecommerce: ['Order created', 'Order fulfilled', 'Order delivered', 'Order refunded', 'Cart abandoned', 'Customer asks about order'],
  'Live visitors': ['Visitor on page', 'Cart value above', 'Exit intent', 'Returning visitor', 'Came from campaign (UTM)', 'User event performed'],
  Requests: ['Request created', 'Conversation tagged', 'Request created or conversation tagged', 'Status changed', 'Request waiting on agent', 'SLA about to breach'],
  Projects: ['Card created', 'Card moved to another list', 'Card assigned', 'Comment added'],
  'CRM & email': ['Contact created', 'Contact tag added', 'Contact tag date reached', 'Deal stage changed', 'Email replied'],
  Calendar: ['Call booked', 'Meeting completed', 'Booking cancelled'],
  'Team & shifts': ['Shift starts', 'Shift ends', 'Leave approved', 'Tracker clock-in'],
  'Knowledge Base': ['Article published', 'Article rated unhelpful'],
  Forms: ['Form submitted'],
  Schedule: ['Every day at', 'Every weekday at', 'Shift starts'],
  Webhook: ['Incoming webhook', 'Incoming email'],
}

export const ACTIONS = [
  'Assign to team', 'Assign to person', 'Add tag', 'Post note in customer thread', 'Create request', 'Update request status',
  'Create card', 'Move card', 'Create task', 'Send email', 'Change contact tag', 'Create project from template',
  'Alert on-call person', 'Send Slack message', 'Send Discord message', 'Send webhook',
  'Set priority', 'Notify assignee', 'Send WhatsApp template', 'Send SMS', 'Send Messenger message', 'Send proactive chat message',
  'Auto-answer with order status', 'Send review request', 'Create discount code', 'Hide comment', 'Reply to comment', 'Reply privately to comment',
]

// Fields a condition step can check
export const CONDITION_FIELDS = [
  'Request category', 'AI topic', 'Conversation tag', 'Contact tag', 'Product', 'Priority', 'Deal stage', 'Shift', 'Visitor country',
  'Channel', 'Order total', 'Order status', 'Customer total spent', 'Cart value', 'Comment text',
  'Page URL', 'User attribute', 'Event performed', 'WhatsApp window',
]

export const TEMPLATES = [
  { id: 't1', cat: 'Chat', name: 'Route VIP chats to senior agents', desc: 'New thread from a VIP contact goes to senior agents on shift.', uses: 1840 },
  { id: 't2', cat: 'Chat', name: 'Off-hours auto note', desc: 'When no shift covers a product, queue the thread for the next shift.', uses: 1210 },
  { id: 't21', cat: 'Requests', name: 'Finance questions → Finance team', desc: 'Billing, refund, invoice and payout questions go to Finance with a task anyone on the team can claim.', uses: 1385 },
  { id: 't3', cat: 'Requests', name: 'Escalate breaching SLA', desc: 'Notify the lead in Slack 30 min before a request breaches SLA.', uses: 2302 },
  { id: 't4', cat: 'Requests', name: 'Form to request', desc: 'Create a request from a form, assign it and email the submitter.', uses: 1675 },
  { id: 't5', cat: 'Projects', name: 'Card done → resolve request', desc: 'Resolve the linked request and tell the customer when a card is done.', uses: 2950 },
  { id: 't6', cat: 'Projects', name: 'Deployed → close with version', desc: 'Close linked requests with the release version when a card is deployed.', uses: 980 },
  { id: 't7', cat: 'CRM & email', name: 'Trial follow-up sequence', desc: 'Emails with wait steps before trial expiry. Stops on reply.', uses: 1422 },
  { id: 't8', cat: 'CRM & email', name: 'Deal won → onboarding project', desc: 'Create a project and board when a deal is won.', uses: 744 },
  { id: 't9', cat: 'Calendar', name: 'Meeting done → follow-up task', desc: 'Create a follow-up task for the owner after a meeting ends.', uses: 615 },
  { id: 't10', cat: 'Team & shifts', name: 'Shift start backlog check', desc: 'Run a backlog check for the incoming shift and post the digest.', uses: 530 },
  { id: 't11', cat: 'Team & shifts', name: 'Daily standup to Discord', desc: 'Post yesterday’s done cards to a Discord channel each weekday.', uses: 402 },
  { id: 't13', cat: 'Ecommerce', name: 'Where is my order? auto-answer', desc: 'Answer order-status questions with the latest order, carrier and tracking link.', uses: 3120 },
  { id: 't14', cat: 'Ecommerce', name: 'Abandoned cart follow-up', desc: 'Send a WhatsApp template or email an hour after a cart is left.', uses: 2480 },
  { id: 't15', cat: 'Ecommerce', name: 'Post-purchase review request', desc: 'Ask for a review three days after delivery. Skipped if refunded.', uses: 1906 },
  { id: 't16', cat: 'Ecommerce', name: 'VIP order → priority', desc: 'Tag the customer VIP and raise priority when an order is over $500.', uses: 860 },
  { id: 't17', cat: 'Channels', name: 'Auto-hide spam comments', desc: 'Hide Facebook and Instagram comments with links or spam keywords.', uses: 2210 },
  { id: 't18', cat: 'Channels', name: 'Instagram DMs to social team', desc: 'Route Instagram DMs, story replies and mentions to the social team.', uses: 1340 },
  { id: 't19', cat: 'Channels', name: 'WhatsApp window reminder', desc: 'Remind the assignee before the 24-hour WhatsApp reply window closes.', uses: 1150 },
  { id: 't20', cat: 'Live visitors', name: 'Pricing page proactive chat', desc: 'Offer help to visitors who stay on /pricing for 60 seconds.', uses: 2650 },
  { id: 't12', cat: 'Knowledge Base', name: 'Unhelpful article → task', desc: 'Create a review task when an article gets three unhelpful ratings.', uses: 188 },
]

// Each run links to the item it acted on (`to` = page, `item` = what to look for there).
export const RUNS = [
  { id: 'run-9186', rule: 'Trial expiry follow-up', event: 'Priya Mehta · Acme CRM trial ends 20 Nov', status: 'waiting', at: 'Today 10:40', dur: '—', to: '/crm/contacts?q=priya@kitehq.com', item: 'Contact · Priya Mehta' },
  { id: 'run-9185', rule: 'Card moved → update request', event: 'Card WEB-236 moved to Done', status: 'ok', at: 'Today 10:36', dur: '1.2s', to: '/projects/web-app?card=WEB-236', item: 'Card WEB-236' },
  { id: 'run-9190', rule: 'Finance questions → Finance team', event: 'Request #1042 from John Carter · AI topic: invoice', status: 'ok', at: 'Today 10:34', dur: '0.7s', to: '/tickets/all-open?id=1042', item: 'Request #1042' },
  { id: 'run-9184', rule: 'Instagram DMs → social team', event: 'Instagram DM from Mia Thompson', status: 'ok', at: 'Today 10:31', dur: '0.5s', to: '/inbox/unassigned?thread=t16', item: 'Thread · Mia Thompson' },
  { id: 'run-9183', rule: 'Auto-hide spam comments', event: 'Instagram comment from @crypto.gains.daily', status: 'ok', at: 'Today 10:28', dur: '0.4s', to: '/inbox/comments', item: 'Social comments · hidden' },
  { id: 'run-9182', rule: 'New VIP thread → senior agents', event: 'Thread from Yuki Tanaka', status: 'ok', at: 'Today 10:12', dur: '0.6s', to: '/inbox/acme-pay?thread=t7', item: 'Thread · Yuki Tanaka' },
  { id: 'run-9191', rule: 'Finance questions → Finance team', event: 'Request #1040 from Yuki Tanaka · AI topic: refund', status: 'ok', at: 'Today 10:05', dur: '0.8s', to: '/tickets/all-open?id=1040', item: 'Request #1040' },
  { id: 'run-9181', rule: 'Abandoned cart follow-up', event: 'Omar Haddad · cart $187', status: 'ok', at: 'Today 10:02', dur: '1.1s', to: '/crm/contacts?q=omar.h@outlook.com', item: 'Contact · Omar Haddad' },
  { id: 'run-9180', rule: 'Shift start → backlog check', event: 'Morning shift started', status: 'failed', at: 'Today 09:00', dur: '3.4s', to: '/inbox/backlog', item: 'Backlog' },
  { id: 'run-9192', rule: 'Finance questions → Finance team', event: 'Request #1041 from Marco Rossi · AI topic: login', status: 'skipped', at: 'Today 08:58', dur: '0.3s', to: '/tickets/all-open?id=1041', item: 'Request #1041' },
  { id: 'run-9179', rule: 'Card moved → update request', event: 'Card WEB-239 moved to QA', status: 'skipped', at: 'Today 08:51', dur: '0.2s', to: '/projects/web-app?card=WEB-239', item: 'Card WEB-239' },
  { id: 'run-9178', rule: 'Form submitted → request', event: 'Developer support form from Sam Patel', status: 'ok', at: 'Today 08:40', dur: '0.9s', to: '/tickets/all-open?id=1028', item: 'Request #1028' },
  { id: 'run-9177', rule: 'Card moved → update request', event: 'Card WEB-221 moved to Deployed', status: 'ok', at: 'Today 08:30', dur: '1.4s', to: '/projects/web-app?card=WEB-221', item: 'Card WEB-221' },
  { id: 'run-9176', rule: 'Shift start → backlog check', event: 'Night shift started', status: 'ok', at: 'Yesterday 22:00', dur: '2.8s', to: '/inbox/backlog', item: 'Backlog' },
  { id: 'run-9175', rule: 'Form submitted → request', event: 'Bug report from John Carter', status: 'ok', at: 'Yesterday 21:18', dur: '1.0s', to: '/tickets/all-open?id=1035', item: 'Request #1035' },
  { id: 'run-9193', rule: 'Finance questions → Finance team', event: 'Thread from Yuki Tanaka tagged payout', status: 'ok', at: 'Yesterday 17:12', dur: '0.6s', to: '/tickets/all-open?id=1029', item: 'Request #1029' },
  { id: 'run-9194', rule: 'Finance questions → Finance team', event: 'Request #1035 from John Carter · category: Billing', status: 'ok', at: 'Yesterday 16:40', dur: '0.7s', to: '/tickets/all-open?id=1035', item: 'Request #1035' },
  { id: 'run-9174', rule: 'Deal won → create project', event: 'Deal won · Hoshi · Acme CRM add-on', status: 'ok', at: 'Yesterday 16:05', dur: '2.1s', to: '/crm/deals?id=d6', item: 'Deal · Hoshi · Acme CRM add-on' },
  { id: 'run-9173', rule: 'Trial expiry follow-up', event: 'Hana Kim · Acme CRM trial ends 20 Nov', status: 'ok', at: 'Yesterday 10:40', dur: '1.1s', to: '/crm/contacts?q=hana@kitehq.com', item: 'Contact · Hana Kim' },
  { id: 'run-9172', rule: 'Where is my order? → auto-answer', event: 'WhatsApp from Carlos Mendes · “Where is my order?”', status: 'ok', at: 'Yesterday 08:31', dur: '0.8s', to: '/inbox/acme-store?thread=t15', item: 'Thread · Carlos Mendes' },
  { id: 'run-9168', rule: 'Outage webhook → system-issue card', event: 'UptimeRobot: api.acmepay.io down', status: 'failed', at: '11 Nov 03:12', dur: '0.4s', to: '/incidents/history', item: 'Incident history' },
]

export const FAILURES = [
  { id: 'f1', ruleId: 'r5', run: 'run-9180', rule: 'Shift start → backlog check', step: 'Send Discord message', error: 'Discord returned 403: Missing access to #support-shift', at: 'Today 09:00', event: 'Morning shift started', tries: 3, hint: 'The EzyDesk bot was removed from the channel. Re-add it in Discord or pick another channel.' },
  { id: 'f2', ruleId: 'r8', run: 'run-9168', rule: 'Outage webhook → system-issue card', step: 'Create card', error: 'Board "Billing board" has no list named "Incidents"', at: '11 Nov 03:12', event: 'UptimeRobot: api.acmepay.io down', tries: 3, hint: 'The list was renamed to "System issues". Update the action to use the new list.' },
]

export const RESOLVED_FAILURES = [
  { id: 'f0', rule: 'Trial expiry follow-up', step: 'Send email', error: 'Mailbox sara@acme.com needs to reconnect', at: '9 Nov 10:40', by: 'Replayed by Sara Ali' },
  { id: 'f-1', rule: 'Form submitted → request', step: 'Create request', error: 'Required field "Product" was empty', at: '4 Nov 15:02', by: 'Rule updated by Tanvir Ahmed' },
]

// Templates with more than one action keep their full steps here (used instead of TPL_STEPS).
export const TPL_FULL = { t21: FINANCE_STEPS }

// Trigger and first action for each template: [trigger section, trigger, condition, action section, action]
export const TPL_STEPS = {
  t21: ['Requests', 'Request created or conversation tagged', 'Category is Billing or AI topic is refund, invoice, payout', 'Requests', 'Create task'],
  t1: ['Chat', 'New thread started', 'Contact has tag VIP', 'Chat', 'Assign to team'],
  t2: ['Chat', 'Message received', 'No shift covers the product', 'Chat', 'Post note in customer thread'],
  t3: ['Requests', 'SLA about to breach', 'Breach in 30 minutes', 'Webhook', 'Send Slack message'],
  t4: ['Forms', 'Form submitted', 'Form is any request form', 'Requests', 'Create request'],
  t5: ['Projects', 'Card moved to another list', 'List is Done', 'Requests', 'Update request status'],
  t6: ['Projects', 'Card moved to another list', 'List is Deployed', 'Requests', 'Update request status'],
  t7: ['CRM & email', 'Contact tag date reached', 'Tag is Trial user', 'CRM & email', 'Send email'],
  t8: ['CRM & email', 'Deal stage changed', 'Stage is Won', 'Projects', 'Create project from template'],
  t9: ['Calendar', 'Meeting completed', 'Meeting has a contact', 'Projects', 'Create task'],
  t10: ['Schedule', 'Shift starts', 'Shift is any', 'Chat', 'Assign to team'],
  t11: ['Schedule', 'Every weekday at', 'Time is 09:30', 'Webhook', 'Send Discord message'],
  t12: ['Knowledge Base', 'Article rated unhelpful', '3 unhelpful ratings in 7 days', 'Projects', 'Create task'],
  t13: ['Ecommerce', 'Customer asks about order', 'Contact has a recent order', 'Ecommerce', 'Auto-answer with order status'],
  t14: ['Ecommerce', 'Cart abandoned', 'Cart value over $40', 'Channels', 'Send WhatsApp template'],
  t15: ['Ecommerce', 'Order delivered', 'Order was not refunded', 'Channels', 'Send review request'],
  t16: ['Ecommerce', 'Order created', 'Order total over $500', 'Chat', 'Set priority'],
  t17: ['Channels', 'Comment received', 'Comment contains a link or spam keyword', 'Channels', 'Hide comment'],
  t18: ['Channels', 'Message received on channel', 'Channel is Instagram', 'Chat', 'Assign to team'],
  t19: ['Channels', 'WhatsApp reply window closing', 'Last message is from the customer', 'Chat', 'Notify assignee'],
  t20: ['Live visitors', 'Visitor on page', 'Page is /pricing for 60 seconds', 'Live visitors', 'Send proactive chat message'],
}
