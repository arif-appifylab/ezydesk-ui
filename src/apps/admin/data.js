// Shared super-admin demo data. Read-only for page builders; add page-specific data in your own page folder.
// Today: Tue 17 Nov 2026. Viewer: Nadia Karim, Platform lead at EzyDesk.

export const STAFF_ME = { name: 'Nadia Karim', role: 'Platform lead' }

export const STAFF = [
  { name: 'Nadia Karim', role: 'Platform lead', email: 'nadia@ezydesk.app' },
  { name: 'Tom Becker', role: 'Support engineer', email: 'tom@ezydesk.app' },
  { name: 'Farhan Hossain', role: 'Trust & safety', email: 'farhan@ezydesk.app' },
  { name: 'Lina Haque', role: 'Customer success', email: 'lina@ezydesk.app' },
  { name: 'Arif Rahman', role: 'Owner', email: 'arif@ezydesk.app' },
]

// status: active | trial | at-risk | suspended | deletion
// aiActions30: AI actions this month (1 action = 1 AI credit). Acme matches the dashboard (src/data/aiCredits.js: 2,140 used).
export const ORGS = [
  { id: 'acme', name: 'Acme Inc.', domain: 'acme.com', type: 'SaaS + Ecommerce', country: 'United States', status: 'active', seats: 13, products: 3, chats30: 4210, aiActions30: 2140, created: '12 Feb 2026', owner: 'Arif Sarkar', health: 92 },
  { id: 'rossi', name: 'Rossi Labs', domain: 'rossilabs.it', type: 'SaaS', country: 'Italy', status: 'active', seats: 8, products: 1, chats30: 1290, aiActions30: 640, created: '3 Mar 2026', owner: 'Marco Rossi', health: 88 },
  { id: 'kite', name: 'Kite HQ', domain: 'kitehq.com', type: 'SaaS', country: 'India', status: 'trial', seats: 5, products: 1, chats30: 210, aiActions30: 95, created: '9 Nov 2026', owner: 'Priya Mehta', health: 71, trialEnds: '23 Nov' },
  { id: 'hoshi', name: 'Hoshi', domain: 'hoshi.jp', type: 'Ecommerce', country: 'Japan', status: 'active', seats: 11, products: 2, chats30: 3380, aiActions30: 2100, created: '21 Jan 2026', owner: 'Yuki Tanaka', health: 95 },
  { id: 'northwind', name: 'Northwind', domain: 'northwind.io', type: 'Ecommerce', country: 'United Kingdom', status: 'at-risk', seats: 6, products: 1, chats30: 180, aiActions30: 12, created: '2 May 2026', owner: 'Sam Patel', health: 38 },
  { id: 'daraz-mart', name: 'Bazar Mart', domain: 'bazarmart.com.bd', type: 'Ecommerce', country: 'Bangladesh', status: 'active', seats: 22, products: 2, chats30: 9840, aiActions30: 5120, created: '14 Aug 2025', owner: 'Rakib Hasan', health: 90 },
  { id: 'shikho', name: 'Pathshala', domain: 'pathshala.app', type: 'SaaS', country: 'Bangladesh', status: 'active', seats: 17, products: 2, chats30: 6120, aiActions30: 2890, created: '30 Sep 2025', owner: 'Tahmina Akter', health: 86 },
  { id: 'lopez', name: 'Lopez Partners', domain: 'lopezpartners.mx', type: 'Agency', country: 'Mexico', status: 'suspended', seats: 4, products: 1, chats30: 0, aiActions30: 0, created: '18 Jun 2026', owner: 'Ana Lopez', health: 0, suspendReason: 'Spam reports on WhatsApp number' },
  { id: 'fjord', name: 'Fjord Apparel', domain: 'fjordapparel.no', type: 'Ecommerce', country: 'Norway', status: 'deletion', seats: 3, products: 1, chats30: 40, aiActions30: 0, created: '7 Jul 2026', owner: 'Ingrid Berg', health: 20, deletionOn: '24 Nov' },
  { id: 'carter', name: 'Carter & Co', domain: 'carterco.us', type: 'Services', country: 'United States', status: 'trial', seats: 2, products: 1, chats30: 64, aiActions30: 30, created: '12 Nov 2026', owner: 'John Carter', health: 64, trialEnds: '26 Nov' },
]
// Platform totals. 128 orgs, mostly small teams: about 1,700 users and 2,400 chats a day (the 10 demo orgs are among the largest).
export const ORG_TOTALS = { orgs: 128, users: 1712, activeUsers: 1388, chatsToday: 2410, aiActionsToday: 1030, mrrHidden: true }

export const orgById = (id) => ORGS.find((o) => o.id === id)
