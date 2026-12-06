// Inbox demo data. Now: Tue 17 Nov 2026, ~10:40, Morning shift. Viewer: Rafi Hasan.

// status: open | pending | snoozed | resolved
// Message kinds: session · in · out · bot · note · sys · slots · csat · product · scheduled · payment
// channel: chat | email | messenger | instagram | whatsapp | telegram | viber | sms | discord (see threadChannels.jsx)
// discord (Discord only): { server, channel, kind: 'forum' | 'emoji', post? }. A forum post becomes a conversation and replies go
// to the same Discord thread; in normal channels a ticket emoji on a message opens one. contact.handle = Discord username.
// m.ch on a message = it arrived on another channel than the thread's own (same contact).
// waRoute (WhatsApp only): 'meta' (Meta Cloud API, default) | 'twilio'. Acme Store's number +1 415 555 0142 runs via Twilio.
// ad: set when the conversation started from a Meta click-to-message ad (see payments.jsx · AdAttribution).
// payment message: { k: 'payment', by, at, pay: { id, amount, currency, gateway, desc, order?, invoice?, expiry, status, statusAt, txn? } }
const BASE_THREADS = [
  {
    id: 't1', name: 'Priya Mehta', product: 'acme-crm', tag: 'trial', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '21h', unread: false, sessions: 3,
    snippet: 'Does your platform support SAML SSO? We are evaluating vendors right now.',
    flags: ['backlog'], online: false, typing: null,
    draft: 'Yes, SAML SSO is supported on the Business plan and you can test it during your trial. If you send your IdP metadata, I can switch it on for your workspace today.',
    contact: {
      email: 'priya@kitehq.com', company: 'Kite HQ', country: 'India', localTime: '16:10', avatarName: 'Priya Mehta',
      tags: { 'acme-crm': ['trial'], 'acme-pay': ['visitor'] },
      confidence: { level: 'Verified', how: 'Logged in · identify call' },
      crm: { plan: 'Business (trial)', trialLeft: 3, owner: 'Sara Ali', deal: 'Demo booked · $4,800', score: 82 },
      visitor: { pages: ['/settings/security', '/pricing', '/docs/sso'], source: 'G2 · utm_campaign=crm-compare', ipCompany: 'Kite HQ (Bengaluru)' },
      linked: { requests: [], cards: [], meetings: [{ title: 'Product demo', when: 'Thu 19 Nov · 11:00', event: 'e12' }] },
      past: [
        { date: '12 Nov', product: 'acme-crm', text: 'Seat pricing for 20 users', status: 'Merged' },
        { date: '14 Nov', product: 'acme-crm', text: 'Import from HubSpot', status: 'Merged' },
      ],
      dup: { who: 'priya.m@gmail.com', how: 'same browser fingerprint', pct: 85 },
    },
    messages: [
      { k: 'session', text: 'Session from 12 Nov · Chrome on macOS · acmecrm.com/pricing · before login' },
      { k: 'in', text: 'Hi, what is the price for 20 seats on the Business plan?', at: '12 Nov, 14:02' },
      { k: 'out', by: 'Rafi Hasan', text: 'Hi Priya, Business is $24 per seat per month, so $480 for 20 seats. Annual billing takes 15% off.', at: '12 Nov, 14:05' },
      { k: 'session', text: 'Session from 14 Nov · email reply · priya@kitehq.com' },
      { k: 'in', ch: 'email', text: 'Can we import our contacts and deals from HubSpot?', at: '14 Nov, 09:41' },
      { k: 'out', ch: 'email', by: 'Rafi Hasan', text: 'Yes. Settings > Imports has a HubSpot connector that brings over contacts, companies and deals.', at: '14 Nov, 09:50' },
      { k: 'session', text: 'Session from 16 Nov · Chrome on macOS · app.acmecrm.com · logged in (latest)' },
      { k: 'sys', vis: 'agent', icon: 'mail', text: 'CRM email sent by Sara Ali: "Your Acme CRM trial guide"', at: '16 Nov, 10:02' },
      { k: 'in', text: 'Does your platform support SAML SSO? We are evaluating vendors right now.', at: '16 Nov, 13:15' },
      { k: 'out', by: 'Rafi Hasan', text: 'Good question. Let me check with our engineering team and get back to you shortly.', at: '16 Nov, 13:20' },
      { k: 'note', by: 'Rafi Hasan', text: '@Lena Kraus can you confirm SSO is available on Business trials?', at: '16 Nov, 13:21' },
      { k: 'note', by: 'Lena Kraus', text: 'Yes, Business and up. Trials included, it just needs to be switched on per workspace.', at: '16 Nov, 15:48' },
      { k: 'sys', vis: 'customer', icon: 'calendar', text: 'Call booked: Product demo on Thu 19 Nov at 11:00 · meeting link sent', at: '16 Nov, 16:30' },
      { k: 'sys', vis: 'agent', icon: 'search', text: 'Backlog check 09:00: follow-up promised 21h ago, no reply sent', at: '17 Nov, 09:00' },
    ],
  },
  {
    id: 't2', name: 'John Carter', product: 'acme-pay', tag: 'client', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '4m', unread: true, sessions: 1,
    snippet: 'My invoice shows $120 but I am on the $80 plan.',
    flags: [], online: true, typing: 'I can send a screenshot of the invoice if that hel', viewing: 'Arif Sarkar',
    convTags: ['billing', 'refund'],
    contact: {
      email: 'john@carterco.us', company: 'Carter & Co', country: 'United States', localTime: '23:40', avatarName: 'John Carter',
      tags: { 'acme-pay': ['client'], 'acme-crm': ['visitor'] },
      confidence: { level: 'Verified', how: 'Logged in · identify call' },
      crm: { plan: 'Growth · $80/mo', owner: 'Sara Ali', deal: 'Won · Mar 2025', score: 64 },
      visitor: { pages: ['/billing/invoices/INV-20931', '/billing'], source: 'In-app widget', ipCompany: 'Comcast (Austin, TX)' },
      linked: { requests: [{ id: '#1042', title: 'November invoice $40 too high after plan change', status: 'Open' }], cards: [{ id: 'PAY-262', title: 'Proration applied twice on plan change', status: 'New' }], meetings: [] },
      past: [{ date: '2 Oct', product: 'acme-pay', text: 'Adding a second payout account', status: 'Resolved' }],
    },
    messages: [
      { k: 'in', text: 'Hi, my invoice for November shows $120 but I am on the $80 plan. Can you check?', at: '10:31' },
      { k: 'out', by: 'Rafi Hasan', text: 'Hi John, I can see the invoice. It looks like the plan change on 3 Nov was prorated twice. I am raising this with billing now.', at: '10:34' },
      { k: 'sys', vis: 'customer', icon: 'ticket', text: 'Request #1042 created: November invoice $40 too high after plan change', at: '10:35' },
      { k: 'sys', vis: 'agent', icon: 'card', text: 'Card PAY-262 added to Billing board · New', at: '10:35' },
      { k: 'in', text: 'Thanks. Will the extra $40 come back to the same card?', at: '10:36' },
    ],
  },
  {
    id: 't3', name: 'Visitor · Berlin', product: 'acme-crm', tag: 'visitor', status: 'open',
    assignee: null, shift: 'Morning', time: '3m', unread: true, sessions: 1,
    snippet: 'Do you have a free plan for small teams?', flags: [], online: true, typing: null,
    productSuggested: true,
    contact: {
      email: null, company: null, country: 'Germany', localTime: '11:37', avatarName: 'Visitor Berlin',
      tags: { 'acme-crm': ['visitor'] },
      confidence: { level: 'Anonymous', how: 'Cookie only · first visit' },
      crm: null,
      visitor: { pages: ['acme.com', 'acme.com/pricing', 'acme.com/compare'], source: 'Google · organic', ipCompany: 'Deutsche Telekom (Berlin)' },
      linked: { requests: [], cards: [], meetings: [] },
      past: [],
    },
    messages: [
      { k: 'sys', vis: 'agent', icon: 'sparkles', text: 'Product not set by widget key or URL rule. AI suggests Acme CRM from the first messages.', at: '10:37' },
      { k: 'in', text: 'Hello! Do you have a free plan for small teams?', at: '10:37' },
      { k: 'bot', text: 'Hi! Acme CRM has a free plan for up to 3 users. Want me to connect you with someone for anything bigger?', at: '10:37' },
      { k: 'in', text: 'We are 6 people. What would that cost?', at: '10:38' },
      { k: 'sys', vis: 'agent', icon: 'user', text: 'AI agent handed off to a human: pricing question outside the KB', at: '10:38' },
    ],
  },
  {
    id: 't4', name: 'Marco Rossi', product: 'acme-crm', tag: 'client', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '1h', unread: false, sessions: 2,
    snippet: 'Can the deal export include custom fields?', flags: [], online: false, typing: null,
    translate: 'Italian', convTags: ['feature-request'],
    contact: {
      email: 'marco@rossilabs.it', company: 'Rossi Labs', country: 'Italy', localTime: '11:40', avatarName: 'Marco Rossi',
      tags: { 'acme-crm': ['client'] },
      confidence: { level: 'Verified', how: 'Email confirmed' },
      crm: { plan: 'Business · 12 seats', owner: 'Sara Ali', deal: 'Renewal · Feb 2027', score: 71 },
      visitor: { pages: ['/deals', '/settings/export'], source: 'In-app widget', ipCompany: 'Rossi Labs (Milan)' },
      linked: { requests: [{ id: '#1039', title: 'CSV export missing custom field columns', status: 'In progress' }], cards: [{ id: 'WEB-239', title: 'CSV export missing custom field columns', status: 'QA' }], meetings: [{ title: 'Native meeting · export walkthrough', when: '16 Nov · done' }] },
      past: [{ date: '16 Nov', product: 'acme-crm', text: 'Export walkthrough call', status: 'Merged' }],
    },
    messages: [
      { k: 'session', text: 'Session from 16 Nov · Firefox on Windows · app.acmecrm.com · logged in' },
      { k: 'in', text: 'Good morning. Our finance team exports the deals every Friday.', orig: 'Buongiorno. Il nostro team finance esporta le trattative ogni venerdì.', at: '16 Nov, 14:40' },
      { k: 'in', text: 'This week the file is missing three columns.', orig: 'Questa settimana nel file mancano tre colonne.', at: '16 Nov, 14:41' },
      { k: 'out', by: 'Rafi Hasan', text: 'Good morning Marco. Which columns are missing?', orig: 'Buongiorno Marco. Quali colonne mancano?', at: '16 Nov, 14:44' },
      { k: 'in', text: 'Region, Segment and Renewal date. All three are custom fields.', orig: 'Region, Segment e Renewal date. Sono tutti e tre campi personalizzati.', at: '16 Nov, 14:46' },
      { k: 'out', by: 'Rafi Hasan', text: 'Thank you. I can walk you through the export on a short call if that helps.', orig: 'Grazie. Posso mostrarti l\'esportazione in una breve chiamata, se ti è utile.', at: '16 Nov, 14:49' },
      { k: 'in', text: 'Yes, a call works. I am free at 15:00.', orig: 'Sì, una chiamata va bene. Sono libero alle 15:00.', at: '16 Nov, 14:52' },
      { k: 'sys', vis: 'customer', icon: 'video', text: 'Meeting completed: export walkthrough (24 min)', at: '16 Nov, 15:30' },
      { k: 'sys', vis: 'agent', icon: 'sparkles', text: 'Meeting summary: Marco needs custom fields in the deal export. Action item: share export docs.', at: '16 Nov, 15:32' },
      { k: 'session', text: 'Session from 17 Nov · Firefox on Windows · app.acmecrm.com · logged in (latest)' },
      { k: 'in', text: 'Can the deal export include custom fields? We need the "Region" field for our finance team.', orig: "L'esportazione delle trattative può includere i campi personalizzati? Ci serve il campo \"Region\" per il nostro team finance.", at: '09:38' },
      { k: 'out', by: 'Rafi Hasan', text: 'Not yet, but it is in testing now as card WEB-239. I will update you here as soon as it ships.', orig: 'Non ancora, ma è in fase di test come card WEB-239. Ti aggiorno qui appena viene rilasciato.', at: '09:44' },
      { k: 'sys', vis: 'customer', icon: 'card', text: 'Linked card WEB-239 moved to QA', at: '10:12' },
      { k: 'in', text: 'Perfect, thank you. Any rough date?', orig: 'Perfetto, grazie. Una data indicativa?', lowConf: true, at: '10:15' },
    ],
  },
  {
    id: 't5', name: 'Ana Lopez', product: 'acme-crm', tag: 'partner', status: 'open',
    assignee: 'Tanvir Ahmed', shift: 'Evening', time: '2h', unread: false, sessions: 1,
    snippet: 'Two of our clients cannot see the partner portal yet.', flags: ['backlog'], online: false, typing: null,
    channel: 'whatsapp', waRoute: 'meta', wa: { open: true, left: '9h 30m', closesAt: '20:10' },
    contact: {
      email: 'ana@lopezpartners.mx', handle: '+52 55 4120 8831', company: 'Lopez Partners', country: 'Mexico', localTime: '03:40', avatarName: 'Ana Lopez',
      tags: { 'acme-crm': ['partner'] },
      confidence: { level: 'Verified', how: 'Logged in · identify call' },
      crm: { plan: 'Partner program', owner: 'Arif Sarkar', deal: 'Reseller · 9 clients', score: 77 },
      visitor: { pages: ['/partners/clients'], source: 'WhatsApp Business · Acme CRM · +1 415 555 0178', ipCompany: 'Lopez Partners (CDMX)' },
      linked: { requests: [{ id: '#1037', title: 'Partner portal access for sub-accounts', status: 'Pending' }], cards: [], meetings: [] },
      past: [{ date: '30 Oct', product: 'acme-crm', text: 'Reseller margin question', status: 'Resolved' }],
    },
    messages: [
      { k: 'in', text: 'Two of our clients cannot see the partner portal yet. We added them yesterday.', at: '16 Nov, 20:10' },
      { k: 'out', by: 'Tanvir Ahmed', text: 'Thanks Ana, I have added one of them. Checking the second one now.', at: '16 Nov, 20:31' },
      { k: 'sys', vis: 'customer', icon: 'ticket', text: 'Request #1037 status changed to Pending', at: '16 Nov, 20:33' },
    ],
  },
  {
    id: 't6', name: 'Sam Patel', product: 'acme-pay', tag: 'visitor', status: 'open',
    assignee: null, shift: 'Morning', time: '12m', unread: true, sessions: 1,
    snippet: 'Can Acme Pay handle multi-currency payouts?', flags: [], online: true, typing: null,
    contact: {
      email: 'sam@northwind.io', company: 'Northwind', country: 'United Kingdom', localTime: '10:40', avatarName: 'Sam Patel',
      tags: { 'acme-pay': ['visitor'], 'acme-crm': ['visitor'] },
      confidence: { level: 'Probable', how: 'Email typed · not verified' },
      crm: { plan: 'None', owner: 'Sara Ali', deal: 'Lead · $12,400', score: 58 },
      visitor: { pages: ['acmepay.io/pricing', 'acmepay.io/payouts'], source: 'LinkedIn ad · utm_campaign=payouts-q4', ipCompany: 'Northwind (London)' },
      linked: { requests: [], cards: [], meetings: [] },
      past: [],
    },
    messages: [
      { k: 'in', text: 'Hi, can Acme Pay handle multi-currency payouts? We pay contractors in 14 countries.', at: '10:28' },
      { k: 'bot', text: 'Yes, Acme Pay supports payouts in 38 currencies. Here is the guide: "Sending multi-currency payouts".', at: '10:28' },
      { k: 'in', text: 'Thanks. What are the FX fees on volumes around $200k a month?', at: '10:29' },
      { k: 'sys', vis: 'agent', icon: 'user', text: 'AI agent handed off to a human: volume pricing', at: '10:29' },
    ],
  },
  {
    id: 't7', name: 'Yuki Tanaka', product: 'acme-pay', tag: 'vip', status: 'pending',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '25m', unread: false, sessions: 1,
    snippet: 'Webhook retries are failing since this morning.', flags: ['sla'], online: true, typing: null,
    translate: 'Japanese', convTags: ['bug'], following: true, replying: 'Lena Kraus',
    contact: {
      email: 'yuki@hoshi.jp', company: 'Hoshi', country: 'Japan', localTime: '19:40', avatarName: 'Yuki Tanaka',
      tags: { 'acme-pay': ['vip', 'client'] },
      confidence: { level: 'Verified', how: 'Logged in · identify call' },
      crm: { plan: 'Enterprise', owner: 'Arif Sarkar', deal: 'Expansion · $38,000', score: 91 },
      visitor: { pages: ['/developers/webhooks', '/developers/logs'], source: 'In-app widget', ipCompany: 'Hoshi (Tokyo)' },
      linked: { requests: [{ id: '#1036', title: 'Webhook retries returning 502', status: 'In progress' }], cards: [{ id: 'WEB-232', title: 'Webhook retries returning 502', status: 'In progress' }], meetings: [] },
      past: [{ date: '3 Nov', product: 'acme-pay', text: 'API rate limits', status: 'Resolved' }],
    },
    messages: [
      { k: 'in', text: 'Webhook retries are failing since this morning. All return 502.', orig: '今朝からWebhookの再送がすべて502で失敗しています。', at: '10:12' },
      { k: 'out', by: 'Rafi Hasan', text: 'Thank you, Yuki. I can see the errors on our side and have escalated this to engineering as a priority.', orig: 'ありがとうございます。こちらでもエラーを確認しました。優先度高でエンジニアに共有しました。', at: '10:15' },
      { k: 'sys', vis: 'customer', icon: 'ticket', text: 'Request #1036 created: Webhook retries returning 502', at: '10:15' },
      { k: 'note', by: 'Rafi Hasan', text: '@Lena Kraus VIP account, can you look at card WEB-232 first?', at: '10:16' },
    ],
  },
  {
    id: 't8', name: 'Visitor · São Paulo', product: 'acme-pay', tag: 'visitor', status: 'open',
    assignee: null, shift: 'Morning', time: '4h', unread: false, sessions: 1,
    snippet: 'Is Pix supported for checkout?', flags: [], online: false, typing: null,
    contact: {
      email: null, company: null, country: 'Brazil', localTime: '07:40', avatarName: 'Visitor Sao Paulo',
      tags: { 'acme-pay': ['visitor'] },
      confidence: { level: 'Anonymous', how: 'Cookie only' },
      crm: null,
      visitor: { pages: ['acmepay.io', 'acmepay.io/methods'], source: 'Direct', ipCompany: 'Vivo (São Paulo)' },
      linked: { requests: [], cards: [], meetings: [] },
      past: [],
    },
    messages: [
      { k: 'in', text: 'Is Pix supported for checkout?', at: '06:40' },
      { k: 'sys', vis: 'agent', icon: 'moon', text: 'No shift covering Acme Pay. Off-hours message sent: "We reply from 09:00 GMT+6". Queued for Morning shift.', at: '06:40' },
    ],
  },
  {
    id: 't9', name: 'Nadia Hussain', product: 'acme-crm', tag: 'trial', status: 'open',
    assignee: 'Omar Faruk', shift: 'Evening', time: '16h', unread: false, sessions: 1,
    snippet: 'The Gmail sync stopped after I changed my password.', flags: ['backlog'], online: false, typing: null,
    contact: {
      email: 'nadia@brightlane.co', company: 'Brightlane', country: 'Bangladesh', localTime: '10:40', avatarName: 'Nadia Hussain',
      tags: { 'acme-crm': ['trial'] },
      confidence: { level: 'Verified', how: 'Logged in · identify call' },
      crm: { plan: 'Starter (trial)', trialLeft: 9, owner: 'Sara Ali', deal: 'Trial', score: 49 },
      visitor: { pages: ['/settings/email'], source: 'In-app widget', ipCompany: 'Brightlane (Dhaka)' },
      linked: { requests: [], cards: [], meetings: [] },
      past: [],
    },
    messages: [
      { k: 'in', text: 'The Gmail sync stopped after I changed my password.', at: '16 Nov, 18:22' },
      { k: 'out', by: 'Omar Faruk', text: 'Please reconnect Gmail under Settings > Email. That should restart the sync.', at: '16 Nov, 18:40' },
      { k: 'in', text: 'Done, but older emails are still missing.', at: '16 Nov, 18:55' },
    ],
  },
  {
    id: 't10', name: 'Elena Petrova', product: 'acme-crm', tag: 'trial', status: 'snoozed', snoozedUntil: 'Tomorrow 09:00',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '1d', unread: false, sessions: 1,
    snippet: 'I will check with my manager and come back to you.', flags: [], online: false, typing: null,
    channel: 'email', subject: 'Annual billing for 15 seats', convTags: ['pricing'],
    contact: {
      email: 'elena@fjordtech.no', company: 'Fjord Tech', country: 'Norway', localTime: '05:40', avatarName: 'Elena Petrova',
      tags: { 'acme-crm': ['trial'] }, confidence: { level: 'Verified', how: 'Email confirmed' },
      crm: { plan: 'Business (trial)', trialLeft: 5, owner: 'Sara Ali', deal: 'Proposal · $7,200', score: 74 },
      visitor: { pages: ['/pricing'], source: 'Capterra', ipCompany: 'Fjord Tech (Oslo)' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Hello,\n\nIs there a discount for annual billing with 15 seats?\n\nElena Petrova\nFjord Tech', at: '16 Nov, 11:02' },
      { k: 'out', by: 'Rafi Hasan', text: 'Hi Elena,\n\nYes, annual billing is 15% off. The quote for 15 Business seats is attached.\n\nBest,\nRafi', files: ['Acme-CRM-quote-Q-2291.pdf'], at: '16 Nov, 11:10',
        quoted: 'On Mon 16 Nov at 11:02, Elena Petrova wrote:\n> Is there a discount for annual billing with 15 seats?' },
      { k: 'in', text: 'Thanks Rafi.\n\nI will check with my manager and come back to you.\n\nElena', at: '16 Nov, 11:30',
        quoted: 'On Mon 16 Nov at 11:10, Acme CRM Support wrote:\n> Yes, annual billing is 15% off. The quote for 15 Business seats is attached.' },
    ],
  },
  {
    id: 't11', name: 'Tom Becker', product: 'acme-pay', tag: 'client', status: 'snoozed', snoozedUntil: 'Thu 19 Nov',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '2d', unread: false, sessions: 1,
    snippet: 'Waiting on our finance team to confirm the bank details.', flags: [], online: false, typing: null,
    contact: {
      email: 'tom@beckerbikes.de', company: 'Becker Bikes', country: 'Germany', localTime: '05:40', avatarName: 'Tom Becker',
      tags: { 'acme-pay': ['client'] }, confidence: { level: 'Verified', how: 'Logged in · identify call' },
      crm: { plan: 'Growth · $80/mo', owner: 'Sara Ali', deal: 'Won · Jun 2026', score: 60 },
      visitor: { pages: ['/settings/payouts'], source: 'In-app widget', ipCompany: 'Becker Bikes (Hamburg)' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'How do I change the payout bank account?', at: '15 Nov, 10:00' },
      { k: 'out', by: 'Rafi Hasan', text: 'Go to Settings > Payouts > Bank account. A verification code goes to the account owner.', at: '15 Nov, 10:06' },
      { k: 'in', text: 'Waiting on our finance team to confirm the bank details.', at: '15 Nov, 10:20' },
    ],
  },
  {
    id: 't12', name: 'David Kim', product: 'acme-pay', tag: 'client', status: 'resolved', csat: 5,
    assignee: 'Rafi Hasan', shift: 'Morning', time: 'Mon', unread: false, sessions: 1,
    snippet: 'Got it, the refund shows now. Thanks!', flags: [], online: false, typing: null,
    contact: {
      email: 'david@kimfoods.kr', company: 'Kim Foods', country: 'South Korea', localTime: '19:40', avatarName: 'David Kim',
      tags: { 'acme-pay': ['client'] }, confidence: { level: 'Verified', how: 'Logged in · identify call' },
      crm: { plan: 'Growth · $80/mo', owner: 'Sara Ali', deal: 'Won · Jan 2026', score: 66 },
      visitor: { pages: ['/payments/refunds'], source: 'In-app widget', ipCompany: 'Kim Foods (Seoul)' },
      linked: { requests: [{ id: '#1024', title: 'Refund not visible to buyer', status: 'Resolved' }], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'My customer says the refund is not showing on their card.', at: '16 Nov, 09:12' },
      { k: 'out', by: 'Rafi Hasan', text: 'The refund went out on 14 Nov. Card issuers can take 5 to 10 days. Here is the reference: RF-88231.', at: '16 Nov, 09:20' },
      { k: 'in', text: 'Got it, the refund shows now. Thanks!', at: '16 Nov, 14:02' },
      { k: 'sys', vis: 'customer', icon: 'check', text: 'Conversation resolved by Rafi Hasan · CSAT survey sent', at: '16 Nov, 14:05' },
      { k: 'csat', score: 5, text: 'Quick and clear.' },
    ],
  },
  {
    id: 't13', name: 'Grace Okafor', product: 'acme-crm', tag: 'client', status: 'resolved', csat: 4,
    assignee: 'Tanvir Ahmed', shift: 'Evening', time: 'Mon', unread: false, sessions: 1,
    snippet: 'Pipeline view is back to normal now.', flags: [], online: false, typing: null,
    contact: {
      email: 'grace@lagosmade.ng', company: 'Lagos Made', country: 'Nigeria', localTime: '05:40', avatarName: 'Grace Okafor',
      tags: { 'acme-crm': ['client'] }, confidence: { level: 'Verified', how: 'Logged in · identify call' },
      crm: { plan: 'Business · 6 seats', owner: 'Sara Ali', deal: 'Won · Aug 2026', score: 62 },
      visitor: { pages: ['/pipeline'], source: 'In-app widget', ipCompany: 'Lagos Made (Lagos)' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Pipeline view is loading forever.', at: '16 Nov, 19:02' },
      { k: 'out', by: 'Tanvir Ahmed', text: 'We had a short slowdown on our side. Could you refresh now?', at: '16 Nov, 19:10' },
      { k: 'in', text: 'Pipeline view is back to normal now.', at: '16 Nov, 19:14' },
      { k: 'csat', score: 4, text: '' },
    ],
  },
  // ---- Other channels. Acme Store (shop.acme.com on Shopify) sells card readers and accessories; most buyers also run Acme Pay.
  {
    id: 't14', name: 'Hannah Wright', product: 'acme-store', tag: 'client', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '9m', unread: true, sessions: 1,
    channel: 'email', subject: 'Order #4821 arrived without the cases', convTags: ['refund', 'missing-item'],
    snippet: 'Will the cases be back in stock before Christmas?', flags: [], online: false, typing: null,
    contact: {
      email: 'hannah@wrightcoffee.co.uk', company: 'Wright Coffee', country: 'United Kingdom', localTime: '04:40', avatarName: 'Hannah Wright',
      tags: { 'acme-store': ['client'], 'acme-pay': ['client'] }, confidence: { level: 'Verified', how: 'Email matches Shopify customer' },
      crm: { plan: 'Starter · pay as you go', owner: 'Sara Ali', deal: 'Won · Oct 2026', score: 55 },
      visitor: { pages: ['shop.acme.com/orders/4821'], source: 'Email · orders@shop.acme.com', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Hi,\n\nOur order #4821 arrived this morning. Both Reader Minis are here, but the two protective cases are missing from the box.\n\nCan you send them or refund them?\n\nThanks,\nHannah\nWright Coffee', at: '09:58' },
      { k: 'sys', vis: 'agent', icon: 'shop', text: 'Refund $40.00 issued in Shopify · order #4821 · 2 × Protective case', at: '10:11' },
      { k: 'out', by: 'Rafi Hasan', text: 'Hi Hannah,\n\nSorry about that. The cases are out of stock at our warehouse, so I have refunded them instead. You will see $40.00 back on your card within 5 to 10 business days.\n\nBest,\nRafi\nAcme Store Support', at: '10:12',
        quoted: 'On Tue 17 Nov at 09:58, Hannah Wright wrote:\n> Our order #4821 arrived this morning. Both Reader Minis are here, but the two protective cases are missing from the box.' },
      { k: 'in', text: 'Thanks Rafi, that works.\n\nWill the cases be back in stock before Christmas? We would still like them.\n\nHannah', at: '10:31',
        quoted: 'On Tue 17 Nov at 10:12, Acme Store Support wrote:\n> Sorry about that. The cases are out of stock at our warehouse, so I have refunded them instead.' },
    ],
  },
  {
    id: 't15', name: 'Carlos Mendes', product: 'acme-store', tag: 'client', status: 'open',
    assignee: 'Tanvir Ahmed', shift: 'Evening', time: '26h', unread: false, sessions: 1,
    channel: 'whatsapp', waRoute: 'twilio', wa: { open: false, closedAt: '08:40' }, convTags: ['order-status', 'shipping'],
    snippet: 'It has been stuck there for 3 days. Can someone check?', flags: [], online: false, typing: null,
    contact: {
      email: 'carlos@mendestapas.es', handle: '+34 612 448 190', company: 'Mendes Tapas', country: 'Spain', localTime: '05:40', avatarName: 'Carlos Mendes',
      tags: { 'acme-store': ['client'], 'acme-pay': ['client'] }, confidence: { level: 'Verified', how: 'Phone matches Shopify customer' },
      crm: { plan: 'Starter · pay as you go', owner: 'Sara Ali', deal: 'Won · Nov 2026', score: 52 },
      visitor: { pages: [], source: 'WhatsApp Business · Acme Store · +1 415 555 0142 · via Twilio', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Hi, where is my order #4835? It says shipped 5 days ago.', at: '16 Nov, 08:31' },
      { k: 'bot', text: 'Order #4835 shipped on 11 Nov with DHL Express, tracking JD014600006281. Last update: held at customs, Madrid.', at: '16 Nov, 08:31' },
      { k: 'in', text: 'It has been stuck there for 3 days. Can someone check?', at: '16 Nov, 08:40' },
      { k: 'sys', vis: 'agent', icon: 'user', text: 'AI agent handed off to a human: shipment held at customs', at: '16 Nov, 08:40' },
      { k: 'sys', vis: 'agent', icon: 'shop', text: 'Tracking resent by email by Tanvir Ahmed · order #4835', at: '16 Nov, 15:05' },
      { k: 'sys', vis: 'agent', icon: 'clock', text: 'WhatsApp 24-hour window closed. Only approved templates can be sent until Carlos replies.', at: '17 Nov, 08:40' },
    ],
  },
  {
    id: 't16', name: 'Mia Thompson', product: 'acme-store', tag: 'visitor', status: 'open',
    assignee: null, shift: 'Morning', time: '8m', unread: true, sessions: 1,
    channel: 'instagram', convTags: [],
    snippet: 'Need 1 for my market stall this weekend', flags: [], online: true, typing: null,
    contact: {
      email: null, handle: '@mia.bakes', company: null, country: 'United Kingdom', localTime: '04:40', avatarName: 'Mia Thompson',
      tags: { 'acme-store': ['visitor'] }, confidence: { level: 'Probable', how: 'Instagram profile · not verified' },
      crm: null,
      visitor: { pages: [], source: 'Instagram DM · @acme.store story reply', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', story: { kind: 'reply', caption: 'Reader Mini, now in Sage' }, text: 'Is the sage one available in the UK yet?', at: '10:31' },
      { k: 'in', text: 'Need 1 for my market stall this weekend', at: '10:32' },
    ],
  },
  {
    id: 't17', name: 'Zoe Martin', product: 'acme-store', tag: 'client', status: 'open',
    assignee: null, shift: 'Morning', time: '40m', unread: false, sessions: 1,
    channel: 'instagram', convTags: [],
    snippet: 'Mentioned @acme.store in their story', flags: [], online: false, typing: null,
    contact: {
      email: 'hello@zoeflowers.studio', handle: '@zoeflowers.studio', company: 'Zoe Flowers Studio', country: 'Ireland', localTime: '04:40', avatarName: 'Zoe Martin',
      tags: { 'acme-store': ['client'], 'acme-pay': ['client'] }, confidence: { level: 'Probable', how: 'Instagram profile · email in bio' },
      crm: { plan: 'Starter · pay as you go', owner: 'Sara Ali', deal: 'Won · Sep 2026', score: 48 },
      visitor: { pages: [], source: 'Instagram · @acme.store story mention', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', story: { kind: 'mention', caption: 'First market day with the new reader. Tap to pay, done.' }, text: '', at: '10:00' },
    ],
  },
  {
    id: 't18', name: 'Lukas Weber', product: 'acme-crm', tag: 'visitor', status: 'open',
    assignee: null, shift: 'Morning', time: '18m', unread: true, sessions: 1,
    channel: 'messenger', convTags: [],
    ad: { type: 'Click-to-Messenger', platform: 'Facebook', campaign: 'Acme CRM · SMB Q4', adSet: 'Real estate · DACH · 25–54', adName: 'Acme CRM for small sales teams', clickedAt: '17 Nov, 10:21', adId: '120211904417830' },
    snippet: 'Does Acme CRM work for a 4 person real estate team?', flags: [], online: true, typing: null,
    contact: {
      email: null, handle: 'Lukas Weber (Facebook)', company: null, country: 'Austria', localTime: '05:40', avatarName: 'Lukas Weber',
      tags: { 'acme-crm': ['visitor'] }, confidence: { level: 'Anonymous', how: 'Facebook profile only' },
      crm: null,
      visitor: { pages: [], source: 'Facebook ad · "Acme CRM for small sales teams"', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'sys', vis: 'agent', icon: 'megaphone', text: 'Started from Facebook ad "Acme CRM for small sales teams" · Acme CRM page', at: '10:22' },
      { k: 'in', text: 'Hi, saw your ad. Does Acme CRM work for a 4 person real estate team?', at: '10:22' },
      { k: 'in', text: 'We mostly need a shared pipeline and email follow ups', at: '10:23' },
    ],
  },
  {
    id: 't19', name: 'Ivan Petrov', product: 'acme-pay', tag: 'client', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '50m', unread: false, sessions: 1,
    channel: 'telegram', convTags: ['api'],
    snippet: 'Ah, I copied the live one. Works now, thanks.', flags: [], online: false, typing: null,
    contact: {
      email: 'ivan@tallinnpay.ee', handle: '@ivan_dev', company: 'Tallinn Pay', country: 'Estonia', localTime: '06:40', avatarName: 'Ivan Petrov',
      tags: { 'acme-pay': ['client'] }, confidence: { level: 'Verified', how: 'Telegram linked from account settings' },
      crm: { plan: 'Growth · $80/mo', owner: 'Sara Ali', deal: 'Won · Jul 2026', score: 69 },
      visitor: { pages: [], source: 'Telegram · @AcmePaySupportBot', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Sandbox API returns 401 since this morning, with a fresh key.', at: '09:41' },
      { k: 'out', by: 'Rafi Hasan', text: 'Hi Ivan, sandbox keys start with sk_test_. Could you check the prefix of the key you are using?', at: '09:46' },
      { k: 'in', text: 'Ah, I copied the live one. Works now, thanks.', at: '09:50' },
    ],
  },
  {
    id: 't20', name: 'Beth Collins', product: 'acme-store', tag: 'client', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '15m', unread: false, sessions: 1,
    channel: 'sms', convTags: ['shipping'],
    snippet: 'Perfect, thank you!', flags: [], online: false, typing: null,
    contact: {
      email: 'beth@collinsflorals.com', handle: '+1 415 555 0187', company: 'Collins Florals', country: 'United States', localTime: '20:40', avatarName: 'Beth Collins',
      tags: { 'acme-store': ['client'], 'acme-pay': ['client'] }, confidence: { level: 'Verified', how: 'Phone matches Shopify customer' },
      crm: { plan: 'Starter · pay as you go', owner: 'Sara Ali', deal: 'Won · Nov 2026', score: 50 },
      visitor: { pages: [], source: 'SMS · Acme Store · +1 415 555 0199', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Hi, this is Beth from Collins Florals. Can you change the shipping address on order #4840 to 88 Pine St, Suite 4, San Francisco CA 94111?', at: '10:18' },
      { k: 'sys', vis: 'agent', icon: 'shop', text: 'Shipping address updated in Shopify by Rafi Hasan · order #4840', at: '10:21' },
      { k: 'out', by: 'Rafi Hasan', text: 'Hi Beth, done. Order #4840 will ship to 88 Pine St, Suite 4 today. Tracking comes by email.', at: '10:22' },
      { k: 'in', text: 'Perfect, thank you!', at: '10:25' },
    ],
  },
  {
    // WhatsApp via Twilio (Acme Store number), started from a click-to-WhatsApp ad, duty paid by payment link in BDT.
    id: 't24', name: 'Farhana Rahman', product: 'acme-store', tag: 'client', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '34m', unread: false, sessions: 1,
    channel: 'whatsapp', waRoute: 'twilio', wa: { open: true, left: '23h 26m', closesAt: 'Wed 10:06' }, convTags: ['order-status', 'shipping'],
    ad: { type: 'Click-to-WhatsApp', platform: 'Facebook & Instagram', campaign: 'Acme Store · Bangladesh launch', adSet: 'Dhaka cafés and shops', adName: 'Reader Mini for cafés', clickedAt: '14 Nov, 19:04', adId: '120213377650214' },
    snippet: 'Paid, thank you! When will they deliver?', flags: [], online: false, typing: null,
    contact: {
      email: 'farhana@dhakabrew.com.bd', handle: '+880 1711 524 309', company: 'Dhaka Brew', country: 'Bangladesh', localTime: '10:40', avatarName: 'Farhana Rahman',
      tags: { 'acme-store': ['client'] }, confidence: { level: 'Verified', how: 'Phone matches Shopify customer' },
      crm: { plan: 'Store customer · 1 order', owner: 'Rafi Hasan', deal: 'Lifetime value $116', score: null },
      visitor: { pages: [], source: 'WhatsApp · click-to-WhatsApp ad · +1 415 555 0142 · via Twilio', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'sys', vis: 'agent', icon: 'megaphone', text: 'Started from click-to-WhatsApp ad "Reader Mini for cafés" · Acme Store', at: '14 Nov, 19:05' },
      { k: 'in', text: 'Hi, do you ship the Reader Mini to Dhaka?', at: '14 Nov, 19:05' },
      { k: 'bot', text: 'Yes, Acme Store ships to Bangladesh with DHL Express in 5 to 7 days. Import duty is collected before delivery.', at: '14 Nov, 19:05' },
      { k: 'sys', vis: 'agent', icon: 'shop', text: 'Order #4852 placed on shop.acme.com · 2 × Reader Mini · Charcoal', at: '14 Nov, 19:40' },
      { k: 'in', text: 'DHL says the parcel for #4852 is at Dhaka customs and needs the duty paid before they deliver. Can I pay you in taka?', at: '16 Nov, 11:20' },
      { k: 'out', by: 'Rafi Hasan', text: 'Hi Farhana, yes. Duty and last-mile delivery come to ৳2,850. Here is a link, you can pay with bKash, Nagad or card.', at: '16 Nov, 11:32' },
      { k: 'payment', by: 'Rafi Hasan', at: '16 Nov, 11:32', pay: { id: 'PL-1038', amount: 2850, currency: 'BDT', gateway: 'shurjopay', desc: 'Import duty and delivery for order #4852', order: '#4852', expiry: '1 hour', status: 'expired', statusAt: '16 Nov, 12:32' } },
      { k: 'in', text: 'Sorry, I was at the café all day. The link says expired', at: '09:48' },
      { k: 'out', by: 'Rafi Hasan', text: 'No problem, here is a new one. This one stays open for 24 hours.', at: '09:55' },
      { k: 'payment', by: 'Rafi Hasan', at: '09:55', pay: { id: 'PL-1041', amount: 2850, currency: 'BDT', gateway: 'sslcommerz', desc: 'Import duty and delivery for order #4852', order: '#4852', expiry: '24 hours', status: 'paid', statusAt: '10:02', txn: 'SSLCZ2611171002K8QX' } },
      { k: 'sys', vis: 'agent', icon: 'pay', text: 'Payment received · ৳2,850 via SSLCommerz · TXN SSLCZ2611171002K8QX', at: '10:02' },
      { k: 'sys', vis: 'agent', icon: 'shop', text: 'Duty receipt sent to DHL Express by Rafi Hasan · order #4852', at: '10:05' },
      { k: 'in', text: 'Paid, thank you! When will they deliver?', at: '10:06' },
    ],
  },
  {
    id: 't25', name: 'Olena Kovalenko', product: 'acme-store', tag: 'client', status: 'open',
    assignee: null, shift: 'Morning', time: '26m', unread: true, sessions: 1,
    channel: 'viber', convTags: ['order-status', 'shipping'],
    snippet: 'Can DHL deliver it to my shop instead of home?', flags: [], online: true, typing: null,
    contact: {
      email: 'olena@kavakyiv.com.ua', handle: '+380 67 512 4471', company: 'Kava Kyiv', country: 'Ukraine', localTime: '06:40', avatarName: 'Olena Kovalenko',
      tags: { 'acme-store': ['client'], 'acme-pay': ['client'] }, confidence: { level: 'Verified', how: 'Phone matches Shopify customer' },
      crm: { plan: 'Starter · pay as you go', owner: 'Sara Ali', deal: 'Won · Nov 2026', score: 47 },
      visitor: { pages: [], source: 'Viber · Acme Store bot', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Hello! When will my order #4844 arrive? I need the reader for Saturday.', at: '10:12' },
      { k: 'bot', text: 'Order #4844 shipped on 13 Nov with DHL Express, tracking JD014600006433. Expected delivery: Thu 19 Nov.', at: '10:12' },
      { k: 'in', text: 'Can DHL deliver it to my shop instead of home? Khreshchatyk St 22, Kyiv', at: '10:14' },
      { k: 'sys', vis: 'agent', icon: 'user', text: 'AI agent handed off to a human: delivery address change', at: '10:14' },
    ],
  },
  {
    id: 't26', name: 'Jake Morris', product: 'acme-store', tag: 'visitor', status: 'open',
    assignee: null, shift: 'Morning', time: '5m', unread: true, sessions: 1,
    channel: 'instagram', convTags: ['pricing'],
    ad: { type: 'Click-to-Instagram', platform: 'Instagram', campaign: 'Black Friday 2026', adSet: 'UK small retail · Reels', adName: 'Black Friday card reader', clickedAt: '17 Nov, 10:34', adId: '120214052981177' },
    snippet: 'Is the 30% off for the Reader Pro too or only the Mini?', flags: [], online: true, typing: null,
    contact: {
      email: null, handle: '@morris.records', company: null, country: 'United Kingdom', localTime: '04:40', avatarName: 'Jake Morris',
      tags: { 'acme-store': ['visitor'] }, confidence: { level: 'Anonymous', how: 'Instagram profile only' },
      crm: null,
      visitor: { pages: [], source: 'Instagram ad · "Black Friday card reader"', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'sys', vis: 'agent', icon: 'megaphone', text: 'Started from Instagram ad "Black Friday card reader" · @acme.store', at: '10:35' },
      { k: 'in', text: 'Saw the Black Friday ad. Is the 30% off for the Reader Pro too or only the Mini?', at: '10:35' },
    ],
  },
  // ---- Replies to CRM campaigns (campaign: CRM campaign id · opens with /inbox/<view>?campaign=<id>)
  {
    id: 't21', name: 'Emma Clarke', product: 'acme-store', tag: 'client', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '40m', unread: true, sessions: 1,
    channel: 'whatsapp', waRoute: 'twilio', wa: { open: true }, campaign: 'cp8', convTags: ['order-status'],
    snippet: 'Is the Sage Reader Mini back in stock? I want one for my sister.', flags: [], online: false, typing: null,
    contact: {
      email: 'emma.clarke@gmail.com', handle: '+44 7700 900 381', company: null, country: 'United Kingdom', localTime: '04:40', avatarName: 'Emma Clarke',
      tags: { 'acme-store': ['client', 'vip'] }, confidence: { level: 'Verified', how: 'Phone matches Shopify customer' },
      crm: { plan: 'Store customer · 5 orders', owner: 'Rafi Hasan', deal: 'Lifetime value $452', score: null },
      visitor: { pages: [], source: 'WhatsApp · reply to campaign "Order delivered: how was it?" · +1 415 555 0142 · via Twilio', ipCompany: '—' },
      linked: { requests: [{ id: '#1019', title: 'Return for order #4610', status: 'Resolved' }], cards: [], meetings: [] },
      past: [{ date: '29 Oct', product: 'acme-store', text: 'Return for order #4610', status: 'Resolved' }],
    },
    messages: [
      { k: 'sys', vis: 'agent', icon: 'megaphone', text: 'Reply to WhatsApp campaign "Order delivered: how was it?" · Acme Store · +1 415 555 0142', at: '10:00' },
      { k: 'in', text: 'Thanks! Everything arrived fine and the reader works great.', at: '10:00' },
      { k: 'in', text: 'Is the Sage Reader Mini back in stock? I want one for my sister.', at: '10:01' },
    ],
  },
  {
    id: 't22', name: 'Hana Kim', product: 'acme-crm', tag: 'trial', status: 'open',
    assignee: null, shift: 'Morning', time: '1h', unread: true, sessions: 1,
    channel: 'email', subject: 'Re: Trial ending: 3 tips', campaign: 'cp3', convTags: ['onboarding'],
    snippet: 'Could we get one more week? Priya is out until Monday.', flags: [], online: false, typing: null,
    contact: {
      email: 'hana@kitehq.com', company: 'Kite HQ', country: 'South Korea', localTime: '13:40', avatarName: 'Hana Kim',
      tags: { 'acme-crm': ['trial'] }, confidence: { level: 'Verified', how: 'Email matches CRM contact' },
      crm: { plan: 'Business (trial)', trialLeft: 3, owner: 'Sara Ali', deal: 'Demo booked · $4,800', score: 48 },
      visitor: { pages: [], source: 'Email · reply to campaign "Trial ending: 3 tips"', ipCompany: 'Kite HQ' },
      linked: { requests: [], cards: [], meetings: [{ title: 'Product demo', when: 'Thu 19 Nov · 11:00', event: 'e12' }] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Hi,\n\nThanks for the tips, the import one helped. Could we get one more week on the trial? Priya is out until Monday and she makes the call.\n\nHana\nKite HQ', at: '09:38',
        quoted: 'On Tue 17 Nov at 08:00, Acme CRM wrote:\n> Your trial ends in 3 days. Here are 3 tips to get the most out of it.' },
    ],
  },
  {
    id: 't23', name: 'Ravi Kumar', product: 'acme-crm', tag: 'client', status: 'resolved', csat: 5,
    assignee: 'Tanvir Ahmed', shift: 'Evening', time: 'Fri', unread: false, sessions: 1,
    channel: 'email', subject: "Re: What's new in November", campaign: 'cp1', convTags: ['feature-request'],
    snippet: 'Great, saved views is exactly what we needed.', flags: [], online: false, typing: null,
    contact: {
      email: 'ravi@quantalabs.in', company: 'Quanta Labs', country: 'India', localTime: '10:10', avatarName: 'Ravi Kumar',
      tags: { 'acme-crm': ['client'] }, confidence: { level: 'Verified', how: 'Email matches CRM contact' },
      crm: { plan: 'Business · 20 seats', owner: 'Sara Ali', deal: 'Won · Apr 2025', score: 77 },
      visitor: { pages: [], source: 'Email · reply to campaign "What\'s new in November"', ipCompany: 'Quanta Labs' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Hi,\n\nCan saved views be shared with the whole sales team, or only per user?\n\nRavi', at: '13 Nov, 08:12',
        quoted: "On Thu 12 Nov, Acme wrote:\n> New: saved views for Contacts, shareable with your team." },
      { k: 'out', by: 'Tanvir Ahmed', text: 'Hi Ravi,\n\nThey can be shared with the whole team. Open the view, then Share, then pick Everyone.\n\nBest,\nTanvir', at: '13 Nov, 15:20' },
      { k: 'in', text: 'Great, saved views is exactly what we needed.', at: '13 Nov, 16:02' },
      { k: 'csat', score: 5, text: '' },
    ],
  },
  {
    id: 't27', name: 'Mateo Alvarez', product: 'acme-pay', tag: 'client', status: 'open',
    assignee: 'Rafi Hasan', shift: 'Morning', time: '9m', unread: true, sessions: 1,
    channel: 'discord', subject: 'Webhook signature fails after key rotation', convTags: ['api'],
    discord: { server: 'Acme Dev server', channel: '#help', kind: 'forum', post: 'Webhook signature fails after key rotation' },
    snippet: 'Yes, rotated yesterday around 18:00 UTC.', flags: [], online: true, typing: null,
    contact: {
      email: 'mateo@fintraq.mx', handle: 'mateo.dev', company: 'Fintraq', country: 'Mexico', localTime: '22:40', avatarName: 'Mateo Alvarez',
      tags: { 'acme-pay': ['client'] }, confidence: { level: 'Verified', how: 'Discord linked from account settings' },
      crm: { plan: 'Growth · $80/mo', owner: 'Sara Ali', deal: 'Won · Mar 2026', score: 71 },
      visitor: { pages: [], source: 'Discord · Acme Dev server · forum #help', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'sys', vis: 'agent', icon: 'tag', text: 'Forum post in #help on Acme Dev server: "Webhook signature fails after key rotation". Replies from here appear in the same Discord thread.', at: '10:22' },
      { k: 'in', text: 'After rotating our signing secret, every webhook fails verification with "signature mismatch". Payload and timestamp look fine. Using the Node SDK 4.2.', at: '10:22' },
      { k: 'out', by: 'Rafi Hasan', text: 'Hi Mateo, thanks for the details. Did you rotate the secret in the dashboard in the last 24 hours?', at: '10:27' },
      { k: 'in', text: 'Yes, rotated yesterday around 18:00 UTC.', at: '10:31' },
    ],
  },
  {
    id: 't28', name: 'pixel_nomad', product: 'acme-pay', tag: 'visitor', status: 'open',
    assignee: null, shift: 'Morning', time: '4m', unread: true, sessions: 1,
    channel: 'discord', convTags: [],
    discord: { server: 'Acme Dev server', channel: '#general', kind: 'emoji' },
    snippet: 'Is there a sandbox for payouts, or only for charges?', flags: [], online: true, typing: null,
    contact: {
      email: null, handle: 'pixel_nomad', company: null, country: 'Portugal', localTime: '04:40', avatarName: 'Pixel Nomad',
      tags: { 'acme-pay': ['visitor'] }, confidence: { level: 'Probable', how: 'Discord profile only · no email yet' },
      crm: null,
      visitor: { pages: [], source: 'Discord · Acme Dev server · #general', ipCompany: '—' },
      linked: { requests: [], cards: [], meetings: [] }, past: [],
    },
    messages: [
      { k: 'in', text: 'Is there a sandbox for payouts, or only for charges?', at: '10:34' },
      { k: 'sys', vis: 'agent', icon: 'ticket', text: 'Opened from #general: Kai Chen added the ticket emoji to this message. A thread was started on it in Discord.', at: '10:36' },
    ],
  },
]

// Extras for the list views: each conversation's own SLA time left, @mentions of the viewer in notes,
// and scheduled messages waiting to send.
const SLA_LEFT = { t7: '12m', t2: '26m', t25: '48m' }
const EXTRA_MESSAGES = {
  t5: [{ k: 'note', by: 'Tanvir Ahmed', text: '@Rafi Hasan can you confirm the second client account before I reply?', at: '08:12' }],
  t15: [{ k: 'note', by: 'Tanvir Ahmed', text: '@Rafi Hasan the courier has not answered. Should we send a replacement?', at: '09:26' }],
  t4: [{ k: 'scheduled', by: 'Rafi Hasan', text: 'Hi Marco, a quick update: custom fields in the deal export are still in testing. I will confirm the release date tomorrow.', when: 'Today 16:00', at: '09:45' }],
  t19: [{ k: 'scheduled', by: 'Rafi Hasan', text: 'Hi Ivan, checking in. Are the live keys still working after the deploy?', when: 'Tomorrow 09:00', at: '09:52' }],
}

const LIVE_THREADS = BASE_THREADS.map((t) => ({
  channel: 'chat', convTags: [], following: false, ...t,
  // lang: the customer's language. translateOn: translate messages as they come on screen.
  lang: t.translate ?? null, translateOn: !!t.translate,
  slaLeft: SLA_LEFT[t.id],
  flags: SLA_LEFT[t.id] && !t.flags.includes('sla') ? [...t.flags, 'sla'] : t.flags,
  messages: [...t.messages, ...(EXTRA_MESSAGES[t.id] ?? [])],
  // Past conversations that were resolved on their own open as real (resolved) conversations.
  contact: { ...t.contact, past: t.contact.past.map((p, i) => (p.status === 'Resolved' ? { ...p, thread: `${t.id}-past${i}` } : p)) },
}))
const PAST_THREADS = LIVE_THREADS.flatMap((t) => t.contact.past.filter((p) => p.thread).map((p) => ({
  ...t, id: p.thread, product: p.product, status: 'resolved', time: p.date, unread: false, sessions: 1, snippet: p.text, subject: undefined, channel: 'chat',
  flags: [], slaLeft: undefined, draft: null, typing: null, viewing: null, replying: null, productSuggested: false, convTags: [], following: false, campaign: undefined, ad: undefined, translate: undefined, lang: null, translateOn: false,
  messages: [
    { k: 'in', text: `Hi, a question about this: ${p.text.toLowerCase()}.`, at: `${p.date}, 10:12` },
    { k: 'out', by: t.assignee ?? 'Rafi Hasan', text: 'Thanks for reaching out. I have checked this and sent you the details. Anything else I can help with?', at: `${p.date}, 10:20` },
    { k: 'in', text: 'That answers it, thank you.', at: `${p.date}, 10:31` },
    { k: 'sys', vis: 'customer', icon: 'check', text: `Conversation resolved by ${t.assignee ?? 'Rafi Hasan'} · CSAT survey sent`, at: `${p.date}, 10:32` },
  ],
})))
export const THREADS = [...LIVE_THREADS, ...PAST_THREADS]

// Conversation tags (topic labels, separate from identity tags)
export const CONV_TAGS = ['billing', 'refund', 'bug', 'feature-request', 'pricing', 'shipping', 'order-status', 'missing-item', 'api', 'onboarding']

// WhatsApp Business templates approved by Meta for the Acme Store number +1 415 555 0142.
// Same names and bodies as Settings → Channels → WhatsApp templates (approved ones only).
export const WA_TEMPLATES = [
  { id: 'follow_up_after_chat', category: 'Utility', lang: 'English (US)', vars: ['Customer name', 'Topic'],
    body: 'Hi {{1}}, following up on your question about {{2}}. Reply here any time.' },
  { id: 'order_shipped', category: 'Utility', lang: 'English (US)', vars: ['Customer name', 'Order number', 'Carrier', 'Tracking link'],
    body: 'Hi {{1}}, your order {{2}} has shipped with {{3}}. Track it here: {{4}}' },
  { id: 'order_confirmation', category: 'Utility', lang: 'English (US)', vars: ['Order number'],
    body: 'Thanks for your order {{1}}! We will message you when it ships.' },
  { id: 'return_label', category: 'Utility', lang: 'English (US)', vars: ['Order number', 'Label link'],
    body: 'Your return for order {{1}} is approved. Download your label: {{2}}' },
]

// Shopify catalog for the Acme Store (product cards)
export const SHOP_PRODUCTS = [
  { id: 'sp1', name: 'Reader Mini · Charcoal', price: '$49.00', stock: 'In stock · 214', slug: 'reader-mini?variant=charcoal' },
  { id: 'sp2', name: 'Reader Mini · Sage', price: '$49.00', stock: 'In stock · 38', slug: 'reader-mini?variant=sage' },
  { id: 'sp3', name: 'Reader Pro', price: '$129.00', stock: 'In stock · 76', slug: 'reader-pro' },
  { id: 'sp4', name: 'Charging dock', price: '$29.00', stock: 'In stock · 120', slug: 'charging-dock' },
  { id: 'sp5', name: 'Protective case', price: '$20.00', stock: 'Out of stock', slug: 'protective-case', out: true },
]

// Backlog results from the 09:00 check (Morning shift, Support)
export const BACKLOG = [
  { id: 'b1', threadId: 't1', kind: 'no-follow-up', wait: '21h', severity: 'High', finding: 'Agent promised to check SSO and get back. No reply sent since 16 Nov, 13:20. Lena confirmed the answer in a note.',
    draft: 'Hi Priya, thanks for waiting. SAML SSO is available on the Business plan, including trials. Send me your IdP metadata and I will switch it on for your workspace today.' },
  { id: 'b2', threadId: 't9', kind: 'unanswered', wait: '16h', severity: 'Medium', finding: 'Customer said older emails are still missing. Last message unanswered.',
    draft: 'Hi Nadia, after a reconnect, older emails sync in the background and can take up to 24 hours. If they are still missing tomorrow morning, reply here and we will run a manual resync.' },
  { id: 'b3', threadId: 't5', kind: 'partial', wait: '14h', severity: 'Medium', finding: 'Only one of the two client accounts was added. Second account not confirmed.',
    draft: 'Hi Ana, both client accounts now have partner portal access. They may need to sign out and back in once to see it.' },
  { id: 'b4', threadId: 't11', kind: 'skipped', wait: '2d', severity: 'Low', finding: 'Customer also asked about payout timing in an earlier message. Not answered.',
    draft: 'Hi Tom, about your earlier question: payouts to a new bank account start on the next business day after verification.' },
  { id: 'b5', threadId: 't4', kind: 'partial', wait: '25m', severity: 'Low', finding: 'Customer asked for a rough date for card WEB-239. No date given yet.',
    draft: 'Hi Marco, card WEB-239 is planned for release 2.4.2, currently targeted for 26 Nov. I will confirm here when it ships.' },
]

export const BACKLOG_KINDS = [
  { id: 'all', label: 'All' },
  { id: 'skipped', label: 'Skipped question' },
  { id: 'no-follow-up', label: 'No follow-up' },
  { id: 'unanswered', label: 'Unanswered last message' },
  { id: 'partial', label: 'Partial answer' },
]

export const SLASH = [
  { cmd: '/create-ticket', desc: 'AI reads the chat and creates a request + card' },
  { cmd: '/book-call', desc: 'Send booking slots to the customer' },
  { cmd: '/meet', desc: 'Start a native meeting now' },
  { cmd: '/create-task', desc: 'Create a task in My Work' },
  { cmd: '/kb', desc: 'Share a help article' },
  { cmd: '/payment', desc: 'Request a payment · send a payment link' },
  { cmd: '/refund-policy', desc: 'Canned reply · Refund policy' },
  { cmd: '/hours', desc: 'Canned reply · Support hours' },
]

export const KB_ARTICLES = [
  'Setting up SAML SSO',
  'Exporting deals and contacts',
  'Sending multi-currency payouts',
  'Webhook retries and logs',
  'Shipping times and costs',
  'Returns and exchanges',
]
// Help center articles for the knowledge base picker (same titles as KB_ARTICLES).
export const KB_LIBRARY = [
  { id: 'kb1', product: 'acme-crm', title: 'Setting up SAML SSO', slug: 'sso', read: '4 min', body: 'SAML SSO is available on the Business plan, trials included. Open Settings, then Security, then Single sign-on, and upload your identity provider metadata. Test with one user before you enforce it for the workspace.' },
  { id: 'kb2', product: 'acme-crm', title: 'Exporting deals and contacts', slug: 'export', read: '3 min', body: 'Open any list, choose Export and pick CSV or Excel. Exports include the columns shown in the current view. Large exports arrive by email when they are ready.' },
  { id: 'kb3', product: 'acme-pay', title: 'Sending multi-currency payouts', slug: 'payouts', read: '5 min', body: 'Acme Pay sends payouts in 38 currencies. Add a payout account per currency, then choose the currency when you create the payout. FX fees are shown before you confirm.' },
  { id: 'kb4', product: 'acme-pay', title: 'Webhook retries and logs', slug: 'webhooks', read: '4 min', body: 'Failed webhooks are retried for 72 hours with growing gaps. Open Developers, then Webhooks, then Logs to see each attempt, the response code and the payload.' },
  { id: 'kb5', product: 'acme-store', title: 'Shipping times and costs', slug: 'shipping', read: '2 min', body: 'Standard shipping takes 3 to 5 business days and is free over $50. Express takes 1 to 2 business days. You get a tracking link by email when the order ships.' },
  { id: 'kb6', product: 'acme-store', title: 'Returns and exchanges', slug: 'returns', read: '3 min', body: 'You can return unused items within 30 days. Start a return from your order page to get a prepaid label. Refunds go back to the original payment method.' },
]
// Suggested help articles per product (indexes into KB_ARTICLES) and the help center slug used by /kb
export const KB_BY_PRODUCT = {
  'acme-crm': { items: [0, 1], slug: 'sso' },
  'acme-pay': { items: [2, 3], slug: 'payouts' },
  'acme-store': { items: [4, 5], slug: 'shipping' },
}

export const VIEW_TITLES = {
  all: 'All', mentions: 'Mentions', scheduled: 'Scheduled', mine: 'Mine', unassigned: 'Unassigned', team: 'Team', 'my-shift': 'My shift',
  following: 'Following', snoozed: 'Snoozed', backlog: 'Backlog', resolved: 'Resolved', 'acme-crm': 'Acme CRM', 'acme-pay': 'Acme Pay', 'acme-store': 'Acme Store',
}

const isActive = (t) => t.status === 'open' || t.status === 'pending'

const ME = 'Rafi Hasan'
export const mentionsMe = (t) => t.messages.some((m) => m.k === 'note' && m.by !== ME && m.text.includes(`@${ME}`))
export const hasScheduled = (t) => t.messages.some((m) => m.k === 'scheduled')

/** Where a conversation sits, for search results that span every view. */
export const viewOf = (t) => (t.status === 'resolved' ? 'Resolved' : t.status === 'snoozed' ? 'Snoozed' : !t.assignee ? 'Unassigned' : t.assignee === ME ? 'Mine' : 'Team')

export function threadsForView(view, threads) {
  switch (view) {
    case 'all': return threads.filter(isActive)
    case 'mine': return threads.filter((t) => isActive(t) && t.assignee === ME)
    case 'unassigned': return threads.filter((t) => isActive(t) && !t.assignee)
    case 'team': return threads.filter((t) => isActive(t) && t.assignee && t.assignee !== ME)
    case 'mentions': return threads.filter((t) => t.status !== 'resolved' && mentionsMe(t))
    case 'scheduled': return threads.filter(hasScheduled)
    case 'my-shift': return threads.filter((t) => isActive(t) && t.shift === 'Morning')
    case 'following': return threads.filter((t) => t.following)
    case 'snoozed': return threads.filter((t) => t.status === 'snoozed')
    case 'resolved': return threads.filter((t) => t.status === 'resolved')
    case 'acme-crm':
    case 'acme-pay':
    case 'acme-store': return threads.filter((t) => isActive(t) && t.product === view)
    default: return threads
  }
}
