// Team Docs mock data. Blocks: h2, p, ul, ol, callout, table, code, cards, links, todos

export const SPACES = {
  support: { name: 'Support', perm: 'Team · Support', icon: 'S' },
  engineering: { name: 'Engineering', perm: 'Department · Engineering', icon: 'E' },
  templates: { name: 'Templates', perm: 'Org', icon: 'T' },
}

export const PERMS = [
  { id: 'private', label: 'Private', hint: 'Only you' },
  { id: 'team', label: 'Team', hint: 'Your team' },
  { id: 'dept', label: 'Department', hint: 'Whole department' },
  { id: 'org', label: 'Org', hint: 'Everyone at Acme' },
]

const BILLING_CARDS = [
  { id: 'PAY-262', title: 'Proration applied twice on plan change', status: 'New', who: null },
  { id: 'PAY-257', title: 'Payouts delayed for EUR accounts', status: 'Investigating', who: 'Lena Kraus' },
  { id: 'PAY-255', title: 'Refund confirmation email template', status: 'Fix in progress', who: 'Tanvir Ahmed' },
]

export const DOCS = [
  // ---------------- Support
  {
    id: 'handbook', space: 'support', title: 'Support handbook', parent: null, owner: 'Rafi Hasan', wiki: { review: '1 Dec' }, perm: 'team',
    edited: 'Edited 3 days ago by Rafi Hasan',
    blocks: [
      { t: 'p', text: 'How the Acme support team works across Morning, Evening and Night shifts. Start here if you are new.' },
      { t: 'h2', text: 'Coverage' },
      { t: 'table', cols: ['Shift', 'Hours (Dhaka)', 'Lead', 'Products'], rows: [
        ['Morning', '09:00–17:00', 'Rafi Hasan', 'Acme CRM, Acme Pay, Acme Store'],
        ['Evening', '14:00–22:00', 'Tanvir Ahmed', 'Acme CRM, Acme Pay'],
        ['Night', '22:00–06:00', 'Mina Roy', 'Acme CRM (Acme Pay is off-hours)'],
      ] },
      { t: 'h2', text: 'First response' },
      { t: 'ul', items: ['Reply within 2 minutes during your shift.', 'Check the CRM sidebar before answering: plan, identity tag, open requests.', 'Use /create-ticket when the fix needs engineering. It creates a request and a card.'] },
      { t: 'h2', text: 'Pages in this handbook' },
      { t: 'ul', items: ['Refund runbook', 'Escalation SOP', 'Canned reply style'] },
    ],
  },
  {
    id: 'refund', space: 'support', title: 'Refund runbook', parent: 'handbook', owner: 'Rafi Hasan', wiki: { review: '1 Dec' }, perm: 'team', editors: ['Lena Kraus'], versions: true,
    edited: 'Edited 2h ago by Lena Kraus',
    blocks: [
      { t: 'callout', text: 'Applies to Acme Pay only. Refunds over $500 need approval from Arif Sarkar.' },
      { t: 'h2', text: 'When a customer reports a double charge or overcharge' },
      { t: 'ol', items: ['Open the contact in CRM and check recent invoices.', 'Create a request with category Billing and priority Urgent.', 'Reply with the "Refund confirmed" macro and set the request to Pending.', 'Add the card link to the request so the customer gets updates.'] },
      { t: 'h2', text: 'Open billing cards' },
      { t: 'cards', board: 'Billing board', filter: 'Not resolved', cards: BILLING_CARDS },
      { t: 'h2', text: 'Refund timelines' },
      { t: 'table', cols: ['Method', 'Time to customer', 'Notes'], rows: [
        ['Card', '5–10 business days', 'Depends on the bank'],
        ['Bank transfer', '2–3 business days', 'EUR currently delayed, see PAY-257'],
        ['Account credit', 'Instant', 'Offer first for small amounts'],
      ] },
      { t: 'links', items: [{ kind: 'Request', label: '#1042 · November invoice $40 too high after plan change · John Carter' }, { kind: 'Contact', label: 'John Carter · Carter & Co' }] },
    ],
    // Suggested edits (Notion-style): accepted by the page owner, or rejected.
    suggestions: [{ id: 's1', who: 'Arif Sarkar', when: '1h ago', from: 'Refunds over $500 need approval from Arif Sarkar.', to: 'Refunds over $1,000 need approval from Arif Sarkar (from 1 Dec).' }],
    comments: [
      { id: 1, who: 'Arif Sarkar', when: '1h ago', quote: 'Refunds over $500 need approval', text: 'Can we raise this to $1,000 from December? Matches the new policy.', assigned: 'Rafi Hasan', replies: [{ who: 'Rafi Hasan', text: 'Yes, I will update after the policy is announced.' }] },
      { id: 2, who: 'Tanvir Ahmed', when: 'Yesterday', quote: 'Refund confirmed', text: 'This macro was renamed to "Refund issued".', replies: [] },
    ],
  },
  {
    id: 'escalation', space: 'support', title: 'Escalation SOP', parent: 'handbook', owner: 'Rafi Hasan', wiki: { review: '15 Nov' }, perm: 'team', edited: 'Edited 9 Nov by Rafi Hasan',
    blocks: [
      { t: 'h2', text: 'When to escalate' },
      { t: 'ul', items: ['VIP customer waiting more than 10 minutes.', 'Same issue reported by 3+ customers in an hour.', 'Anything touching payments or data loss.'] },
      { t: 'h2', text: 'How' },
      { t: 'ol', items: ['Post in #support with the request link.', 'Tag the shift lead. Night shift tags the on-call developer.', 'If it is a system issue, the spike detector may have already opened a card. Link to it instead of creating a new one.'] },
    ],
  },
  {
    id: 'style', space: 'support', title: 'Canned reply style', parent: 'handbook', owner: 'Tanvir Ahmed', perm: 'team', edited: 'Edited 2 Nov by Tanvir Ahmed',
    blocks: [
      { t: 'p', text: 'Keep replies short, plain and in the customer\'s language. One question per message.' },
      { t: 'table', cols: ['Instead of', 'Write'], rows: [['We apologize for any inconvenience caused', 'Sorry about that'], ['Please be advised that', '(leave it out)'], ['Kindly revert', 'Let me know']] },
    ],
  },
  {
    id: 'handover', space: 'support', title: 'Shift handover guide', parent: null, owner: 'Mina Roy', wiki: { review: '15 Dec' }, perm: 'team', edited: 'Edited 5 days ago by Mina Roy',
    blocks: [
      { t: 'p', text: 'Handover runs at every shift change, not only at the end of the day.' },
      { t: 'ol', items: ['Read the AI shift summary in Team › Handover notes.', 'Add notes for anything the summary missed.', 'Warm transfer VIP threads: introduce the incoming agent in the thread.', 'Check the backlog for your products before you clock out.'] },
    ],
  },
  { id: 'notes', space: 'support', title: 'Meeting notes', parent: null, owner: 'Rafi Hasan', perm: 'team', edited: 'Edited today', blocks: [{ t: 'p', text: 'Weekly support sync notes. One page per meeting.' }] },
  {
    id: 'sync-16', space: 'support', title: 'Support sync · 16 Nov', parent: 'notes', owner: 'Rafi Hasan', perm: 'team', edited: 'Edited yesterday by Rafi Hasan',
    blocks: [
      { t: 'p', text: 'Attendees: Rafi Hasan, Tanvir Ahmed, Mina Roy, Omar Faruk' },
      { t: 'h2', text: 'Notes' },
      { t: 'ul', items: ['Backlog at evening handover was 14, target is 10.', 'Acme Pay refund questions are 30% of chats this week.', 'Night shift needs a second person on Fridays.'] },
      { t: 'h2', text: 'Action items' },
      { t: 'todos', items: [
        { text: 'Write KB article on refund timelines', who: 'Tanvir Ahmed', due: '20 Nov' },
        { text: 'Ask Arif about Friday night coverage', who: 'Rafi Hasan', due: '18 Nov' },
        { text: 'Review canned replies for Acme Pay', who: 'Omar Faruk', due: '21 Nov' },
      ] },
    ],
  },

  // ---------------- Engineering
  { id: 'runbooks', space: 'engineering', title: 'Incident runbooks', parent: null, owner: 'Lena Kraus', perm: 'dept', edited: 'Edited 1 week ago', blocks: [{ t: 'p', text: 'Runbooks attach to incidents automatically when the component matches.' }, { t: 'ul', items: ['Queue backlog (webhooks)', 'Payment gateway degraded'] }] },
  {
    id: 'webhook', space: 'engineering', title: 'Queue backlog', parent: 'runbooks', owner: 'Lena Kraus', wiki: { review: '20 Nov', due: true }, perm: 'dept', edited: 'Edited 12 Nov by Lena Kraus',
    blocks: [
      { t: 'callout', text: 'Attached to incident INC-263 · Webhook delivery delays (active, SEV-2).' },
      { t: 'h2', text: 'Check' },
      { t: 'code', lang: 'bash', text: 'kubectl -n hooks get pods\nkubectl -n hooks logs deploy/dispatcher --since=15m | grep retry' },
      { t: 'h2', text: 'Mitigate' },
      { t: 'ol', items: ['Scale the dispatcher to 6 replicas.', 'Pause retries for endpoints returning 410.', 'Post a status page update every 30 minutes.'] },
      { t: 'h2', text: 'Related cards' },
      { t: 'cards', board: 'Web App', filter: 'Label: webhooks', cards: [{ id: 'WEB-232', title: 'Webhook retries returning 502', status: 'In progress', who: 'Lena Kraus' }] },
      { t: 'links', items: [{ kind: 'Incident', label: 'INC-263 · Webhook delivery delays' }, { kind: 'Request', label: '#1036 · Webhook retries returning 502 · Yuki Tanaka' }] },
    ],
  },
  { id: 'gateway', space: 'engineering', title: 'Payment gateway degraded', parent: 'runbooks', owner: 'Lena Kraus', perm: 'dept', edited: 'Edited 28 Oct', blocks: [{ t: 'ol', items: ['Confirm on the provider status page.', 'Switch Acme Pay checkout to the backup provider.', 'Tell #support so agents can use the outage macro.'] }] },
  {
    id: 'release', space: 'engineering', title: 'Release checklist', parent: null, owner: 'Kai Chen', wiki: { review: '10 Jan' }, perm: 'dept', edited: 'Edited 4 days ago by Kai Chen',
    blocks: [
      { t: 'ol', items: ['All cards in the release are in Done.', 'Release notes drafted (AI draft from merged PRs, then edit).', 'Deploy to staging and run smoke tests.', 'Deploy to production. Cards move to Deployed and linked requests close.', 'Publish the changelog to the portal.'] },
      { t: 'h2', text: 'Release 2.4.2' },
      { t: 'cards', board: 'Web App', filter: 'Release 2.4.2', cards: [
        { id: 'WEB-247', title: 'Login fails with null pointer on Safari 17', status: 'Code review', who: 'Lena Kraus' },
        { id: 'WEB-239', title: 'CSV export missing custom field columns', status: 'QA', who: 'Tanvir Ahmed' },
        { id: 'WEB-236', title: 'Bulk assign requests from list view', status: 'Done', who: 'Kai Chen' },
      ] },
    ],
  },
  {
    id: 'api', space: 'engineering', title: 'API spec v3', parent: null, owner: 'Kai Chen', perm: 'dept', edited: 'Edited 6 Nov by Kai Chen',
    blocks: [
      { t: 'p', text: 'Public REST API for Acme CRM. v3 adds per-product identity tags on contacts.' },
      { t: 'h2', text: 'Get a contact' },
      { t: 'code', lang: 'http', text: 'GET /v3/contacts/{id}\nAuthorization: Bearer <token>' },
      { t: 'code', lang: 'json', text: '{\n  "id": "ct_812",\n  "email": "marco@rossilabs.it",\n  "tags": { "acme-crm": "client", "acme-pay": "vip" }\n}' },
    ],
  },
  { id: 'retros', space: 'engineering', title: 'Retros', parent: null, owner: 'Lena Kraus', perm: 'dept', edited: 'Edited 3 Nov', blocks: [{ t: 'p', text: 'One page per sprint.' }] },
  {
    id: 'retro-23', space: 'engineering', title: 'Sprint 23 retro', parent: 'retros', owner: 'Lena Kraus', perm: 'dept', edited: 'Edited 3 Nov by Lena Kraus',
    blocks: [
      { t: 'table', cols: ['Went well', 'To improve'], rows: [['Release 2.4.1 shipped on time', 'Too many cards rolled over (6)'], ['AI PR review caught 2 bugs', 'QA waited on staging twice']] },
      { t: 'h2', text: 'Action items' },
      { t: 'todos', items: [{ text: 'Cap sprint at 50 points', who: 'Lena Kraus', due: '18 Nov' }, { text: 'Second staging environment', who: 'Kai Chen', due: '30 Nov' }] },
    ],
  },
  {
    id: 'pir', space: 'engineering', title: 'Post-incident review · 5 Nov', parent: null, owner: 'Lena Kraus', perm: 'org', edited: 'Edited 6 Nov by Lena Kraus',
    blocks: [
      { t: 'callout', text: 'INC-258 · Chat widget failed to load in Safari · SEV-2 · 1h 05m · 23 requests' },
      { t: 'h2', text: 'Timeline' },
      { t: 'ul', items: ['14:20 Spike detected: widget load errors from Safari visitors.', '14:24 System issue card created on Web App, on-call paged.', '14:50 Workaround posted to the status page.', '15:25 Fix deployed, widget loads again.'] },
      { t: 'h2', text: 'Follow-ups' },
      { t: 'ul', items: ['Add Safari to the widget smoke tests.', 'Alert on widget load errors per browser.'] },
      { t: 'links', items: [{ kind: 'Incident', label: 'INC-258 · Chat widget failed to load in Safari' }, { kind: 'Card', label: 'WEB-258 · Chat widget overlaps cookie banner on mobile Safari' }] },
    ],
  },
]

export const TEMPLATES = [
  { id: 'tpl-sop', title: 'SOP', desc: 'Step-by-step procedure with owner and review date.', blocks: [{ t: 'h2', text: 'Purpose' }, { t: 'p', text: 'What this procedure is for and when to use it.' }, { t: 'h2', text: 'Steps' }, { t: 'ol', items: ['Step one', 'Step two', 'Step three'] }, { t: 'h2', text: 'Owner and review' }, { t: 'p', text: 'Owner, review date, related docs.' }] },
  { id: 'tpl-runbook', title: 'Runbook', desc: 'Checks and mitigation for one failure. Attaches to incidents.', blocks: [{ t: 'callout', text: 'Component and severity this runbook covers.' }, { t: 'h2', text: 'Check' }, { t: 'code', lang: 'bash', text: '# commands to confirm the problem' }, { t: 'h2', text: 'Mitigate' }, { t: 'ol', items: ['First action', 'Tell #support', 'Update the status page'] }] },
  { id: 'tpl-notes', title: 'Meeting notes', desc: 'Attendees, notes and action items that become tasks.', blocks: [{ t: 'p', text: 'Attendees:' }, { t: 'h2', text: 'Notes' }, { t: 'ul', items: ['Topic'] }, { t: 'h2', text: 'Action items' }, { t: 'todos', items: [{ text: 'Action item', who: null, due: '' }] }] },
  { id: 'tpl-onboarding', title: 'Onboarding', desc: 'First-week checklist for a new team member.', blocks: [{ t: 'h2', text: 'Day 1' }, { t: 'todos', items: [{ text: 'Accounts and access', who: null, due: '' }, { text: 'Meet your buddy', who: null, due: '' }] }, { t: 'h2', text: 'Week 1' }, { t: 'ul', items: ['Shadow two shifts', 'Read the support handbook'] }] },
  { id: 'tpl-spec', title: 'Spec', desc: 'Problem, proposal, scope and open questions.', blocks: [{ t: 'h2', text: 'Problem' }, { t: 'p', text: 'Who has it and how we know.' }, { t: 'h2', text: 'Proposal' }, { t: 'p', text: '' }, { t: 'h2', text: 'Out of scope' }, { t: 'h2', text: 'Open questions' }] },
  { id: 'tpl-retro', title: 'Retro', desc: 'What went well, what to improve, actions.', blocks: [{ t: 'table', cols: ['Went well', 'To improve'], rows: [['', '']] }, { t: 'h2', text: 'Action items' }, { t: 'todos', items: [{ text: 'Action item', who: null, due: '' }] }] },
  { id: 'tpl-pir', title: 'Incident review', desc: 'Impact, timeline, root cause, follow-ups.', blocks: [{ t: 'callout', text: 'Incident ID · duration · customers affected' }, { t: 'h2', text: 'Timeline' }, { t: 'h2', text: 'Root cause' }, { t: 'h2', text: 'Follow-ups' }, { t: 'todos', items: [{ text: 'Update the runbook', who: null, due: '' }] }] },
]

// Version history of the Refund runbook (other pages start their history when someone edits them).
export const VERSIONS = [
  { who: 'Lena Kraus', when: 'Today 08:41', what: 'Updated refund timelines table' },
  { who: 'Rafi Hasan', when: 'Yesterday 17:02', what: 'Added billing card list' },
  { who: 'Arif Sarkar', when: '12 Nov 11:20', what: 'Approval threshold note' },
  { who: 'Rafi Hasan', when: '2 Oct 10:05', what: 'Created from SOP template' },
]
