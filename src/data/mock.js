// Shared demo data so every section tells the same story.
// Org: Acme Inc. — three products: Acme CRM and Acme Pay (SaaS) and Acme Store (ecommerce: the Shopify
// store shop.acme.com that sells card readers and accessories). Today: Tue 17 Nov 2026.

export const ORG = { name: 'Acme Inc.', initials: 'AC', domain: 'acme.com' }
export const ME = { name: 'Rafi Hasan', role: 'Support lead', shift: 'Morning', status: 'online' }

export const PRODUCTS = [
  { id: 'acme-crm', name: 'Acme CRM', domain: 'app.acmecrm.com', color: '#8b98f5' },
  { id: 'acme-pay', name: 'Acme Pay', domain: 'acmepay.io', color: '#4cc38a' },
  { id: 'acme-store', name: 'Acme Store', domain: 'shop.acme.com', color: '#f2a93b', type: 'ecommerce' },
]

// Default identity tags + org-added custom ones (unlimited)
export const IDENTITY_TAGS = [
  { id: 'visitor', label: 'Visitor / Lead', tone: undefined },
  { id: 'trial', label: 'Trial user', tone: 'warn' },
  { id: 'client', label: 'Client', tone: 'ok' },
  { id: 'partner', label: 'Partner', tone: 'acc', custom: true },
  { id: 'vip', label: 'VIP', tone: 'info' },
]

export const SHIFTS = [
  { id: 'morning', name: 'Morning', hours: '09:00–17:00', tone: 'ok' },
  { id: 'evening', name: 'Evening', hours: '14:00–22:00', tone: 'warn' },
  { id: 'night', name: 'Night', hours: '22:00–06:00', tone: 'info' },
]

export const TEAM = [
  { name: 'Rafi Hasan', role: 'Support lead', team: 'Support', shift: 'Morning', status: 'online' },
  { name: 'Lena Kraus', role: 'Developer', team: 'Engineering', shift: 'Morning', status: 'busy' },
  { name: 'Tanvir Ahmed', role: 'Support agent', team: 'Support', shift: 'Evening', status: 'away' },
  { name: 'Mina Roy', role: 'Support agent', team: 'Support', shift: 'Night', status: 'offline' },
  { name: 'Arif Sarkar', role: 'Manager', team: 'Management', shift: 'Morning', status: 'online' },
  { name: 'Kai Chen', role: 'Developer', team: 'Engineering', shift: 'Morning', status: 'online' },
  { name: 'Sara Ali', role: 'Sales', team: 'Sales', shift: 'Morning', status: 'online' },
  { name: 'Omar Faruk', role: 'Support agent', team: 'Support', shift: 'Evening', status: 'offline' },
  { name: 'Leila Noor', role: 'Finance lead', team: 'Finance', shift: 'Morning', status: 'online' },
  { name: 'Joel Martin', role: 'Billing specialist', team: 'Finance', shift: 'Morning', status: 'busy' },
  { name: 'Ines Duarte', role: 'Payouts specialist', team: 'Finance', shift: 'Evening', status: 'away' },
  { name: 'Jay Das', role: 'Support agent', team: 'Support', shift: 'Evening', status: 'offline' },
  { name: 'Nadia Islam', role: 'Support agent', team: 'Support', shift: 'Night', status: 'offline' },
]

// How a team gets new work (requests, threads, tasks from automations).
export const ASSIGN_METHODS = [
  { id: 'round-robin', label: 'Round robin (one person on shift)', short: 'Round robin', desc: 'Each item goes to the next teammate on shift.' },
  { id: 'whole-team', label: 'Whole team (first to claim)', short: 'Whole team', desc: 'Everyone sees it. The first to claim it owns it.' },
]
export const methodLabel = (id) => ASSIGN_METHODS.find((m) => m.id === id)?.short ?? id

// Routing teams: who receives requests, threads and tasks. Used by Settings, channels and automations.
export const ROUTING_TEAMS = [
  { id: 'support', name: 'Support', desc: 'General questions for Acme CRM.', lead: 'Rafi Hasan', members: ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Omar Faruk', 'Jay Das', 'Nadia Islam'], method: 'round-robin' },
  { id: 'payments', name: 'Payments support', desc: 'Acme Pay accounts and payments.', lead: 'Tanvir Ahmed', members: ['Tanvir Ahmed', 'Omar Faruk'], method: 'round-robin' },
  { id: 'store', name: 'Store support', desc: 'Acme Store orders and returns.', lead: 'Rafi Hasan', members: ['Rafi Hasan', 'Mina Roy', 'Omar Faruk'], method: 'round-robin' },
  { id: 'finance', name: 'Finance', desc: 'Billing, invoices, refunds and payouts.', lead: 'Leila Noor', members: ['Leila Noor', 'Joel Martin', 'Ines Duarte'], method: 'whole-team' },
  { id: 'senior', name: 'Senior agents', desc: 'VIP contacts and escalations.', lead: 'Rafi Hasan', members: ['Rafi Hasan', 'Arif Sarkar'], method: 'whole-team' },
  { id: 'sales', name: 'Sales', desc: 'Demos, pricing and trials.', lead: 'Sara Ali', members: ['Sara Ali'], method: 'round-robin' },
  { id: 'engineering', name: 'Engineering', desc: 'Bugs and technical escalations.', lead: 'Lena Kraus', members: ['Lena Kraus', 'Kai Chen'], method: 'round-robin' },
]

export const CUSTOMERS = [
  { name: 'Priya Mehta', email: 'priya@kitehq.com', company: 'Kite HQ', country: 'India', product: 'Acme CRM', tag: 'trial' },
  { name: 'John Carter', email: 'john@carterco.us', company: 'Carter & Co', country: 'United States', product: 'Acme Pay', tag: 'client' },
  { name: 'Marco Rossi', email: 'marco@rossilabs.it', company: 'Rossi Labs', country: 'Italy', product: 'Acme CRM', tag: 'client' },
  { name: 'Ana Lopez', email: 'ana@lopezpartners.mx', company: 'Lopez Partners', country: 'Mexico', product: 'Acme CRM', tag: 'partner' },
  { name: 'Sam Patel', email: 'sam@northwind.io', company: 'Northwind', country: 'United Kingdom', product: 'Acme Pay', tag: 'visitor' },
  { name: 'Yuki Tanaka', email: 'yuki@hoshi.jp', company: 'Hoshi', country: 'Japan', product: 'Acme Pay', tag: 'vip' },
]

// Settings › Identity tags owns the live list (data/workspace.js registers it here); the five above are the fallback.
let tagSource = () => IDENTITY_TAGS
export const setTagSource = (fn) => { tagSource = fn }
export const tagById = (id) => tagSource().find((t) => t.id === id) ?? IDENTITY_TAGS.find((t) => t.id === id)
