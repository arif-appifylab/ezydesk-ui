export const ARTICLES = [
  { id: 1, title: 'How to export data as CSV', category: 'Data & import', product: 'Acme CRM', status: 'Published', views: 2410, helpful: 92, votes: 210, langs: ['EN', 'DE', 'ES'], updated: '2d ago', author: 'Rafi Hasan' },
  { id: 2, title: 'Setting up SAML SSO', category: 'Security', product: 'Acme CRM', status: 'Needs review', views: 1180, helpful: 74, votes: 96, langs: ['EN'], updated: '14d ago', author: 'Lena Kraus' },
  { id: 3, title: 'Refund policy', category: 'Billing', product: 'Acme Pay', status: 'Published', views: 3020, helpful: 88, votes: 301, langs: ['EN', 'BN'], updated: '1d ago', author: 'Tanvir Ahmed' },
  { id: 4, title: 'Webhook retries and delivery logs', category: 'Developers', product: 'Acme Pay', status: 'Published', views: 640, helpful: 81, votes: 44, langs: ['EN'], updated: '9d ago', author: 'Kai Chen' },
  { id: 5, title: 'Inviting teammates to your workspace', category: 'Getting started', product: 'Acme CRM', status: 'Published', views: 1875, helpful: 95, votes: 160, langs: ['EN', 'DE', 'ES'], updated: '1mo ago', author: 'Rafi Hasan' },
  { id: 6, title: 'Turning on two-factor authentication', category: 'Security', product: 'Acme CRM', status: 'Published', views: 990, helpful: 90, votes: 72, langs: ['EN', 'DE'], updated: '3w ago', author: 'Mina Roy' },
  { id: 7, title: 'Payout schedules by country', category: 'Payouts', product: 'Acme Pay', status: 'Published', views: 1420, helpful: 69, votes: 118, langs: ['EN', 'ES'], updated: '2mo ago', author: 'Tanvir Ahmed' },
  { id: 8, title: 'API rate limits', category: 'Developers', product: 'Acme Pay', status: 'Draft', views: 0, helpful: null, votes: 0, langs: ['EN'], updated: '3h ago', author: 'Kai Chen' },
  { id: 9, title: 'Importing contacts from a spreadsheet', category: 'Data & import', product: 'Acme CRM', status: 'Published', views: 2105, helpful: 86, votes: 190, langs: ['EN', 'DE', 'ES', 'BN'], updated: '5d ago', author: 'Omar Faruk' },
  { id: 10, title: 'Reading your invoice and VAT lines', category: 'Billing', product: 'Acme Pay', status: 'Draft', views: 0, helpful: null, votes: 0, langs: ['EN'], updated: 'Yesterday', author: 'Rafi Hasan' },
]

export const CATEGORIES = [
  { id: 'gs', name: 'Getting started', product: 'Acme CRM', articles: 12, desc: 'Workspace setup, inviting your team, first pipeline' },
  { id: 'data', name: 'Data & import', product: 'Acme CRM', articles: 9, desc: 'Imports, exports and custom fields' },
  { id: 'sec', name: 'Security', product: 'Acme CRM', articles: 7, desc: 'SSO, 2FA, roles and audit logs' },
  { id: 'rep', name: 'Reports', product: 'Acme CRM', articles: 5, desc: 'Dashboards, filters and scheduled reports', clientsOnly: true },
  { id: 'bill', name: 'Billing', product: 'Acme Pay', articles: 11, desc: 'Plans, invoices, refunds and VAT', clientsOnly: false },
  { id: 'pay', name: 'Payouts', product: 'Acme Pay', articles: 6, desc: 'Payout timing, bank accounts and currencies' },
  { id: 'dev', name: 'Developers', product: 'Acme Pay', articles: 14, desc: 'API, webhooks, rate limits and SDKs' },
  { id: 'ship', name: 'Orders & shipping', product: 'Acme Store', articles: 8, desc: 'Delivery times, costs, tracking and order changes' },
  { id: 'ret', name: 'Returns & exchanges', product: 'Acme Store', articles: 5, desc: 'Return window, prepaid labels and refunds' },
  { id: 'prod', name: 'Product guides', product: 'Acme Store', articles: 6, desc: 'Reader Mini and Reader Pro setup, cases and charging' },
]
// Help center path per product (help.acme.com/<path>)
export const HELP_PATH = { 'acme-crm': 'crm', 'acme-pay': 'pay', 'acme-store': 'store' }

export const GAPS = [
  { id: 'g1', q: 'Do you have a free plan?', asked: 9, product: 'Acme CRM', trend: '+4 vs last week', threads: ['Sam Patel', 'Priya Mehta', 'Visitor · Berlin'], related: 'Pricing (not in KB)' },
  { id: 'g2', q: 'Why was I charged twice?', asked: 7, product: 'Acme Pay', trend: '+5 vs last week', threads: ['John Carter', 'Visitor · São Paulo'], related: 'Refund policy' },
  { id: 'g3', q: 'How do I change the payout currency?', asked: 6, product: 'Acme Pay', trend: 'Same as last week', threads: ['Yuki Tanaka'], related: 'Payout schedules by country' },
  { id: 'g4', q: 'Can I restore a deleted contact?', asked: 5, product: 'Acme CRM', trend: '+2 vs last week', threads: ['Marco Rossi', 'Ana Lopez'], related: null },
  { id: 'g5', q: 'Webhook signature verification fails', asked: 4, product: 'Acme Pay', trend: 'New this week', threads: ['Yuki Tanaka', 'Sam Patel'], related: 'Webhook retries and delivery logs' },
  { id: 'g6', q: 'How many users can join a trial?', asked: 3, product: 'Acme CRM', trend: 'New this week', threads: ['Priya Mehta'], related: null },
]

export const LANGUAGES = [
  { code: 'EN', name: 'English', default: true, translated: 64, outdated: 0, views: '81%' },
  { code: 'DE', name: 'German', translated: 41, outdated: 3, views: '9%' },
  { code: 'ES', name: 'Spanish', translated: 38, outdated: 5, views: '6%' },
  { code: 'BN', name: 'Bengali', translated: 17, outdated: 1, views: '4%' },
]
