// Live visitors right now (Tue 17 Nov 2026, 10:40). 23 on site — matches the nav count.
// product: which product the site maps to. The Shopify store (shop.acme.com) is the Acme Store product.
// chat.state: chatting | waiting | bot | invited | none

const pg = (at, path, title) => ({ k: 'page', at, path, title })
const ev = (at, text, k = 'event') => ({ k, at, text })
const cart = (...rows) => {
  const items = rows.map(([name, qty, price]) => ({ name, qty, price }))
  return { items, total: items.reduce((a, i) => a + i.qty * i.price, 0) }
}

export const VISITORS = [
  // ---------- Acme CRM ----------
  {
    id: 'v1', name: null, label: 'Visitor · Berlin', threadId: 't3', city: 'Berlin', country: 'Germany', product: 'acme-crm', site: 'acmecrm.com',
    page: '/compare', since: 9, source: 'Google · organic', utm: null, tag: 'visitor', returning: false, visits: 1,
    device: 'Chrome · Windows', ip: 'Deutsche Telekom', chat: { state: 'waiting' },
    journey: [pg('10:31', '/', 'Acme CRM · Home'), pg('10:33', '/pricing', 'Pricing'), pg('10:36', '/compare', 'Acme CRM vs HubSpot'), ev('10:37', 'Started chat: "Do you have a free plan for small teams?"', 'chat')],
  },
  {
    id: 'v5', name: null, label: 'Visitor · Lyon', city: 'Lyon', country: 'France', product: 'acme-crm', site: 'acmecrm.com',
    page: '/pricing', since: 6, onPage: '3m 20s', source: 'Google Ads', utm: 'google / cpc / crm-brand-eu', tag: 'visitor', returning: false, visits: 1,
    device: 'Safari · macOS', ip: 'Orange', chat: { state: 'none' },
    journey: [pg('10:34', '/', 'Acme CRM · Home'), pg('10:35', '/features/pipelines', 'Pipelines'), pg('10:37', '/pricing', 'Pricing')],
  },
  {
    id: 'v6', name: 'Hannah Schmidt', email: 'hannah@vektor-gmbh.de', company: 'Vektor GmbH', city: 'Munich', country: 'Germany', product: 'acme-crm', site: 'app.acmecrm.com',
    page: '/settings/imports', since: 22, source: 'Direct', utm: null, tag: 'trial', returning: true, visits: 6,
    device: 'Chrome · macOS', ip: 'Vektor GmbH', chat: { state: 'none' },
    attrs: [['User ID', 'usr_3a90d7'], ['Plan', 'Business (trial)'], ['Signup', '15 Nov 2026'], ['Seats', '2 of 10'], ['Trial ends', 'in 12 days']],
    events: [{ name: 'Import failed', detail: 'CSV · 312 rows · bad date format', at: 'Today, 10:31' }, { name: 'Invited teammate', at: '16 Nov, 15:02' }],
    journey: [pg('10:18', '/deals', 'Deals'), pg('10:24', '/settings/imports', 'Imports'), ev('10:31', 'Import failed · CSV · 312 rows'), pg('10:32', '/docs/imports/csv-format', 'CSV format guide'), pg('10:35', '/settings/imports', 'Imports')],
  },
  {
    id: 'v7', name: null, label: 'Visitor · Toronto', city: 'Toronto', country: 'Canada', product: 'acme-crm', site: 'acmecrm.com',
    page: '/blog/pipeline-stages', since: 4, source: 'Google · organic', utm: null, tag: 'visitor', returning: false, visits: 1,
    device: 'Chrome · Android', ip: 'Rogers', chat: { state: 'none' },
    journey: [pg('10:36', '/blog/pipeline-stages', 'How many pipeline stages do you need?')],
  },
  {
    id: 'v8', name: 'Ravi Kumar', email: 'ravi@quantalabs.in', company: 'Quanta Labs', city: 'Pune', country: 'India', product: 'acme-crm', site: 'app.acmecrm.com',
    page: '/reports/forecast', since: 38, source: 'Direct', utm: null, tag: 'client', returning: true, visits: 214,
    device: 'Edge · Windows', ip: 'Quanta Labs', chat: { state: 'none' },
    attrs: [['User ID', 'usr_0c7f15'], ['Plan', 'Business'], ['Signup', '3 Apr 2025'], ['Seats', '18 of 20'], ['Role', 'Sales manager']],
    events: [{ name: 'Exported report', detail: 'Forecast · Q4 · PDF', at: 'Today, 10:20' }, { name: 'Created dashboard', at: 'Today, 10:08' }],
    journey: [pg('10:02', '/dashboard', 'Dashboard'), pg('10:05', '/reports', 'Reports'), ev('10:20', 'Exported report · Forecast Q4'), pg('10:22', '/reports/forecast', 'Forecast')],
  },
  {
    id: 'v9', name: null, label: 'Visitor · Austin', city: 'Austin', country: 'United States', product: 'acme-crm', site: 'acmecrm.com',
    page: '/integrations/hubspot', since: 11, source: 'G2', utm: 'g2 / referral / crm-compare', tag: 'visitor', returning: true, visits: 2,
    device: 'Firefox · macOS', ip: 'AT&T', chat: { state: 'none' },
    journey: [pg('10:29', '/', 'Acme CRM · Home'), pg('10:30', '/integrations', 'Integrations'), pg('10:33', '/integrations/hubspot', 'HubSpot import')],
  },
  {
    id: 'v10', name: 'Lucy Evans', email: 'lucy@harbourlegal.co.uk', company: 'Harbour Legal', city: 'Bristol', country: 'United Kingdom', product: 'acme-crm', site: 'app.acmecrm.com',
    page: '/settings/users', since: 15, source: 'Direct', utm: null, tag: 'client', returning: true, visits: 96,
    device: 'Chrome · Windows', ip: 'BT', chat: { state: 'none' },
    attrs: [['User ID', 'usr_b51e02'], ['Plan', 'Pro'], ['Signup', '19 Sep 2025'], ['Seats', '8 of 8'], ['Role', 'Admin']],
    events: [{ name: 'Seat limit reached', at: 'Today, 10:30' }, { name: 'Invited teammate', detail: 'Blocked · no free seats', at: 'Today, 10:30' }],
    journey: [pg('10:25', '/contacts', 'Contacts'), pg('10:29', '/settings/users', 'Users'), ev('10:30', 'Invite blocked · seat limit reached')],
  },
  {
    id: 'v11', name: null, label: 'Visitor · Sydney', city: 'Sydney', country: 'Australia', product: 'acme-crm', site: 'acmecrm.com',
    page: '/docs/api/webhooks', since: 27, source: 'Direct', utm: null, tag: 'visitor', returning: true, visits: 5,
    device: 'Chrome · Linux', ip: 'Telstra', chat: { state: 'none' },
    journey: [pg('10:13', '/docs/api', 'API reference'), pg('10:19', '/docs/api/auth', 'Authentication'), pg('10:26', '/docs/api/webhooks', 'Webhooks')],
  },
  {
    id: 'v12', name: null, label: 'Visitor · Dhaka', city: 'Dhaka', country: 'Bangladesh', product: 'acme-crm', site: 'acmecrm.com',
    page: '/signup', since: 2, source: 'Facebook ad', utm: 'facebook / paid / smb-trial', tag: 'visitor', returning: false, visits: 1,
    device: 'Chrome · Android', ip: 'Grameenphone', chat: { state: 'none' },
    journey: [pg('10:38', '/lp/small-teams', 'CRM for small teams'), pg('10:39', '/signup', 'Start free trial')],
  },
  {
    id: 'v23', name: 'Aisha Rahman', email: 'aisha@brightpath.io', company: 'Brightpath', city: 'Dubai', country: 'United Arab Emirates', product: 'acme-crm', site: 'app.acmecrm.com',
    page: '/deals', since: 8, source: 'Direct', utm: null, tag: 'trial', returning: true, visits: 4,
    device: 'Safari · iPadOS', ip: 'du', chat: { state: 'invited', by: 'Rafi Hasan' },
    attrs: [['User ID', 'usr_e10b44'], ['Plan', 'Starter (trial)'], ['Signup', '13 Nov 2026'], ['Seats', '1 of 3'], ['Trial ends', 'in 10 days']],
    events: [{ name: 'Created first deal', at: 'Today, 10:35' }],
    journey: [pg('10:32', '/onboarding', 'Getting started'), pg('10:34', '/deals', 'Deals'), ev('10:35', 'Created first deal'), ev('10:38', 'Proactive message sent by Rafi Hasan', 'chat')],
  },

  // ---------- Acme Pay ----------
  {
    id: 'v2', name: 'John Carter', email: 'john@carterco.us', company: 'Carter & Co', threadId: 't2', city: 'Austin', country: 'United States', product: 'acme-pay', site: 'dashboard.acmepay.io',
    page: '/billing/invoices/INV-20931', since: 14, source: 'In-app widget', utm: null, tag: 'client', returning: true, visits: 41,
    device: 'Chrome · macOS', ip: 'Comcast', chat: { state: 'chatting', by: 'Rafi Hasan' },
    journey: [pg('10:26', '/home', 'Dashboard'), pg('10:28', '/billing', 'Billing'), pg('10:30', '/billing/invoices/INV-20931', 'Invoice INV-20931'), ev('10:31', 'Started chat with Rafi Hasan', 'chat')],
  },
  {
    id: 'v3', name: 'Sam Patel', email: 'sam@northwind.io', company: 'Northwind', threadId: 't6', city: 'London', country: 'United Kingdom', product: 'acme-pay', site: 'acmepay.io',
    page: '/payouts', since: 16, source: 'LinkedIn ad', utm: 'linkedin / paid / payouts-q4', tag: 'visitor', returning: false, visits: 1,
    device: 'Chrome · Windows', ip: 'Northwind', chat: { state: 'waiting' },
    attrs: [['Email', 'Typed in chat · not verified'], ['Company size', '51–200 (IP lookup)']],
    journey: [pg('10:24', '/pricing', 'Pricing'), pg('10:26', '/payouts', 'Global payouts'), ev('10:28', 'Chat with AI agent · handed off to a human', 'chat')],
  },
  {
    id: 'v4', name: 'Yuki Tanaka', email: 'yuki@hoshi.jp', company: 'Hoshi', threadId: 't7', city: 'Tokyo', country: 'Japan', product: 'acme-pay', site: 'dashboard.acmepay.io',
    page: '/developers/logs', since: 41, source: 'In-app widget', utm: null, tag: 'vip', returning: true, visits: 388,
    device: 'Chrome · macOS', ip: 'Hoshi', chat: { state: 'chatting', by: 'Rafi Hasan' },
    journey: [pg('09:59', '/developers/webhooks', 'Webhooks'), ev('10:05', 'Retried webhook · 18 deliveries · 502'), pg('10:09', '/developers/logs', 'Logs'), ev('10:12', 'Started chat', 'chat')],
  },
  {
    id: 'v13', name: null, label: 'Visitor · Amsterdam', city: 'Amsterdam', country: 'Netherlands', product: 'acme-pay', site: 'acmepay.io',
    page: '/pricing', since: 5, onPage: '1m 40s', source: 'Capterra', utm: 'capterra / referral / payments', tag: 'visitor', returning: false, visits: 1,
    device: 'Firefox · Windows', ip: 'KPN', chat: { state: 'none' },
    journey: [pg('10:35', '/', 'Acme Pay · Home'), pg('10:37', '/methods', 'Payment methods'), pg('10:38', '/pricing', 'Pricing')],
  },
  {
    id: 'v14', name: 'Chen Wei', email: 'chen@lumaretail.sg', company: 'Luma Retail', city: 'Singapore', country: 'Singapore', product: 'acme-pay', site: 'dashboard.acmepay.io',
    page: '/payouts/schedule', since: 19, source: 'Direct', utm: null, tag: 'client', returning: true, visits: 127,
    device: 'Chrome · macOS', ip: 'Singtel', chat: { state: 'none' },
    attrs: [['User ID', 'usr_44c2a9'], ['Plan', 'Growth'], ['Signup', '27 Jul 2025'], ['Seats', '3 of 5'], ['Role', 'Finance']],
    events: [{ name: 'Changed payout schedule', detail: 'Weekly → Daily', at: 'Today, 10:33' }],
    journey: [pg('10:21', '/home', 'Dashboard'), pg('10:27', '/payouts', 'Payouts'), pg('10:31', '/payouts/schedule', 'Payout schedule'), ev('10:33', 'Changed payout schedule · Weekly → Daily')],
  },
  {
    id: 'v15', name: null, label: 'Visitor · Lagos', city: 'Lagos', country: 'Nigeria', product: 'acme-pay', site: 'acmepay.io',
    page: '/developers/quickstart', since: 12, source: 'Direct', utm: null, tag: 'visitor', returning: true, visits: 3,
    device: 'Chrome · Linux', ip: 'MTN Nigeria', chat: { state: 'none' },
    journey: [pg('10:28', '/developers', 'Developers'), pg('10:31', '/developers/quickstart', 'Quickstart')],
  },

  // ---------- Acme Store (shop.acme.com · Shopify) ----------
  {
    id: 'v16', name: null, label: 'Visitor · Chicago', city: 'Chicago', country: 'United States', product: 'acme-store', site: 'shop.acme.com', store: true,
    page: '/cart', since: 9, idle: '3m', source: 'Google Ads', utm: 'google / cpc / readers-bf', tag: 'visitor', returning: false, visits: 1,
    device: 'Safari · iOS', ip: 'Comcast', chat: { state: 'none' },
    cart: cart(['Reader Pro', 1, 129], ['Charging dock', 1, 29]),
    journey: [pg('10:31', '/products/reader-pro', 'Reader Pro'), ev('10:33', 'Added Reader Pro × 1 to cart', 'cart'), pg('10:34', '/products/charging-dock', 'Charging dock'), ev('10:35', 'Added Charging dock × 1 to cart', 'cart'), pg('10:37', '/cart', 'Cart')],
  },
  {
    id: 'v17', name: 'Olivia Brown', email: 'olivia@brownsbakery.co.uk', company: "Brown's Bakery", city: 'Leeds', country: 'United Kingdom', product: 'acme-store', site: 'shop.acme.com', store: true,
    page: '/products/reader-pro', since: 13, source: 'Email', utm: 'newsletter / email / nov-reader-pro', tag: 'client', returning: true, visits: 9,
    device: 'Chrome · Windows', ip: 'Virgin Media', chat: { state: 'none' },
    cart: cart(['Reader Pro', 1, 129]),
    attrs: [['Store customer', '2 orders · $147.00'], ['Last order', '#4390 · 19 Oct'], ['Acme Pay plan', 'Starter · pay as you go'], ['Accepts marketing', 'Yes']],
    journey: [pg('10:27', '/', 'Acme Store'), pg('10:28', '/collections/readers', 'Card readers'), pg('10:30', '/products/reader-pro', 'Reader Pro'), ev('10:32', 'Added Reader Pro × 1 to cart', 'cart'), pg('10:34', '/pages/compare-readers', 'Compare readers'), pg('10:36', '/products/reader-pro', 'Reader Pro')],
  },
  {
    id: 'v18', name: null, label: 'Visitor · Madrid', city: 'Madrid', country: 'Spain', product: 'acme-store', site: 'shop.acme.com', store: true,
    page: '/products/reader-mini', since: 3, source: 'Instagram', utm: 'instagram / social / reader-mini-sage', tag: 'visitor', returning: false, visits: 1,
    device: 'Instagram in-app · iOS', ip: 'Movistar', chat: { state: 'none' },
    journey: [pg('10:37', '/products/reader-mini?variant=sage', 'Reader Mini · Sage')],
  },
  {
    id: 'v19', name: 'Mateo Silva', email: 'mateo@cafesilva.pt', company: 'Café Silva', city: 'Porto', country: 'Portugal', product: 'acme-store', site: 'shop.acme.com', store: true,
    page: '/checkout', since: 7, idle: '1m', source: 'Direct', utm: null, tag: 'client', returning: true, visits: 4,
    device: 'Chrome · Android', ip: 'MEO', chat: { state: 'none' },
    cart: cart(['Reader Mini · Charcoal', 2, 49], ['Charging dock', 1, 29]),
    attrs: [['Store customer', '1 order · $49.00'], ['Last order', '#3907 · 30 Aug'], ['Acme Pay plan', 'Starter · pay as you go'], ['Accepts marketing', 'No']],
    journey: [pg('10:33', '/products/reader-mini', 'Reader Mini'), ev('10:34', 'Added 3 items to cart', 'cart'), pg('10:36', '/cart', 'Cart'), pg('10:37', '/checkout', 'Checkout · shipping')],
  },
  {
    id: 'v20', name: null, label: 'Visitor · Denver', city: 'Denver', country: 'United States', product: 'acme-store', site: 'shop.acme.com', store: true,
    page: '/collections/accessories', since: 6, source: 'Google · organic', utm: null, tag: 'visitor', returning: true, visits: 2,
    device: 'Chrome · macOS', ip: 'Xfinity', chat: { state: 'none' },
    cart: cart(['Charging dock', 2, 29]),
    journey: [pg('10:34', '/collections/accessories', 'Accessories'), ev('10:36', 'Added Charging dock × 2 to cart', 'cart')],
  },
  {
    id: 'v21', name: null, label: 'Visitor · Melbourne', city: 'Melbourne', country: 'Australia', product: 'acme-store', site: 'shop.acme.com', store: true,
    page: '/pages/track-order', since: 4, source: 'Email', utm: 'shopify / email / shipping-confirmation', tag: 'visitor', returning: true, visits: 3,
    device: 'Safari · iOS', ip: 'Optus', chat: { state: 'bot' },
    journey: [pg('10:36', '/pages/track-order', 'Track my order'), ev('10:37', 'Asked AI agent: "Where is my order?"', 'chat')],
  },
  {
    id: 'v22', name: null, label: 'Visitor · Seattle', city: 'Seattle', country: 'United States', product: 'acme-store', site: 'shop.acme.com', store: true,
    page: '/products/protective-case', since: 10, source: 'Google Shopping', utm: 'google / shopping / readers', tag: 'visitor', returning: false, visits: 1,
    device: 'Edge · Windows', ip: 'CenturyLink', chat: { state: 'none' },
    cart: cart(['Reader Mini · Sage', 2, 49], ['Charging dock', 1, 29]),
    journey: [pg('10:30', '/products/reader-mini?variant=sage', 'Reader Mini · Sage'), ev('10:32', 'Added Reader Mini · Sage × 2 to cart', 'cart'), pg('10:33', '/products/charging-dock', 'Charging dock'), ev('10:34', 'Added Charging dock × 1 to cart', 'cart'), pg('10:35', '/products/protective-case', 'Protective case · out of stock')],
  },
]

export const PROACTIVE_TEMPLATES = [
  { id: 'help', label: 'Offer help', text: 'Hi {first_name}, I am {agent} from Acme. Anything I can help you with?' },
  { id: 'pricing', label: 'Pricing question', text: 'Hi, comparing plans? Happy to help you pick the right one for your team.' },
  { id: 'cart', label: 'Cart help', text: 'Hi, I see you have a few items in your cart. Any questions about shipping or which reader fits your business?' },
  { id: 'docs', label: 'Developer help', text: 'Hi, working on an integration? I can point you to the right guide or loop in an engineer.' },
]
