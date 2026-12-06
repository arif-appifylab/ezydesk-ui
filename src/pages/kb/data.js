// Help center admin data. Articles live in src/data/articles.js (the one article list); category article counts,
// language coverage and outdated translations are all counted from that list.
export const CATEGORIES = [
  { id: 'gs', name: 'Getting started', product: 'Acme CRM', desc: 'Workspace setup, inviting your team, first pipeline' },
  { id: 'data', name: 'Data & import', product: 'Acme CRM', desc: 'Imports, exports and custom fields' },
  { id: 'sec', name: 'Security', product: 'Acme CRM', desc: 'SSO, 2FA, roles and audit logs' },
  { id: 'rep', name: 'Reports', product: 'Acme CRM', desc: 'Dashboards, filters and scheduled reports', clientsOnly: true },
  { id: 'bill', name: 'Billing', product: 'Acme Pay', desc: 'Plans, invoices, refunds and VAT', clientsOnly: false },
  { id: 'pay', name: 'Payouts', product: 'Acme Pay', desc: 'Payout timing, bank accounts and currencies' },
  { id: 'dev', name: 'Developers', product: 'Acme Pay', desc: 'API, webhooks, rate limits and SDKs' },
  { id: 'ship', name: 'Orders & shipping', product: 'Acme Store', desc: 'Delivery times, costs, tracking and order changes' },
  { id: 'ret', name: 'Returns & exchanges', product: 'Acme Store', desc: 'Return window, prepaid labels and refunds' },
  { id: 'prod', name: 'Product guides', product: 'Acme Store', desc: 'Reader Mini and Reader Pro setup, cases and charging' },
]
// Help center path per product (help.acme.com/<path>)
export const HELP_PATH = { 'acme-crm': 'crm', 'acme-pay': 'pay', 'acme-store': 'store' }

// reason: why no article answered (Intercom Fin content suggestions): Missing, Unclear, Duplicated or Contradictory content.
export const GAP_REASONS = ['Missing', 'Unclear', 'Duplicated', 'Contradictory']
export const GAPS = [
  { id: 'g1', q: 'Do you have a free plan?', asked: 9, product: 'Acme CRM', trend: '+4 vs last week', threads: ['Sam Patel', 'Priya Mehta', 'Visitor · Berlin'], related: null, reason: 'Missing', why: 'No article covers plans or pricing.' },
  { id: 'g2', q: 'Why was I charged twice?', asked: 7, product: 'Acme Pay', trend: '+5 vs last week', threads: ['John Carter', 'Visitor · São Paulo'], related: 'Refund policy', reason: 'Missing', why: 'Refund policy never mentions duplicate charges.' },
  { id: 'g3', q: 'How do I change the payout currency?', asked: 6, product: 'Acme Pay', trend: 'Same as last week', threads: ['Yuki Tanaka'], related: 'Payout schedules by country', reason: 'Unclear', why: 'The article mentions currencies once, with no steps.' },
  { id: 'g4', q: 'Can I restore a deleted contact?', asked: 5, product: 'Acme CRM', trend: '+2 vs last week', threads: ['Marco Rossi', 'Ana Lopez'], related: null, reason: 'Missing', why: 'Nothing on deleted contacts or the 30-day bin.' },
  { id: 'g5', q: 'Webhook signature verification fails', asked: 4, product: 'Acme Pay', trend: 'New this week', threads: ['Yuki Tanaka', 'Sam Patel'], related: 'Webhook retries and delivery logs', reason: 'Unclear', why: 'Signature checks are one line with no example.' },
  { id: 'g6', q: 'How many users can join a trial?', asked: 3, product: 'Acme CRM', trend: 'New this week', threads: ['Priya Mehta'], related: 'Inviting teammates to your workspace', reason: 'Contradictory', why: 'The article says any number; the pricing page says 2 on Starter.' },
]

// `views`: share of help center views in the last 30 days. Translated and outdated counts come from the article list.
export const LANGUAGES = [
  { code: 'EN', name: 'English', default: true, views: '81%' },
  { code: 'DE', name: 'German', views: '9%' },
  { code: 'ES', name: 'Spanish', views: '6%' },
  { code: 'BN', name: 'Bengali', views: '4%' },
]
export const LANGUAGE_CODES = { French: 'FR', Japanese: 'JA', Italian: 'IT', Portuguese: 'PT', Hindi: 'HI' }
