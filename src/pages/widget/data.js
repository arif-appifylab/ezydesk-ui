import { CreditCard, Smartphone, BatteryCharging, ShieldCheck } from 'lucide-react'

/* Help Center articles shown in the messenger (SaaS site + store site) */
export const ARTICLES = [
  { id: 'a1', title: 'Export contacts as CSV', cat: 'Data & imports', product: 'Acme CRM', mins: 2,
    body: ['Go to Contacts and pick the view you want to export.', 'Open the menu at the top right and choose Export as CSV.', 'The file includes every column visible in the view. Large exports are emailed to you when ready.'] },
  { id: 'a2', title: 'Set up SAML single sign-on', cat: 'Security', product: 'Acme CRM', mins: 4,
    body: ['SSO is available on the Business plan.', 'In Settings → Security, choose SAML and paste your identity provider metadata URL.', 'Test the connection with one user before turning on "Require SSO" for everyone.'] },
  { id: 'a3', title: 'Seats and billing on the Team plan', cat: 'Billing', product: 'Acme CRM', mins: 3,
    body: ['The Team plan is billed per seat, monthly or yearly.', 'Adding a seat mid-cycle is charged pro rata on your next invoice.', 'Removed seats are credited at the end of the cycle.'] },
  { id: 'a4', title: 'Refund policy', cat: 'Billing', product: 'Acme Pay', mins: 2,
    body: ['Payments can be refunded in full or in part within 180 days.', 'Refunds return to the original payment method in 5–10 business days.', 'Processing fees are not returned on refunds.'] },
  { id: 'a5', title: 'Payout schedule and delays', cat: 'Payouts', product: 'Acme Pay', mins: 3,
    body: ['Payouts run daily on a 2-business-day rolling schedule.', 'A payout can be held when your account needs verification.', 'Check Payouts → Status for the reason and the next expected date.'] },
  { id: 's1', title: 'Shipping times and costs', cat: 'Shipping', product: 'Acme Store', mins: 2,
    body: ['Orders ship within 1 business day from our Singapore warehouse.', 'Express delivery takes 3–5 business days. Orders over $75 ship free.', 'You get a tracking link by email as soon as your order ships.'] },
  { id: 's2', title: 'Returns and exchanges', cat: 'Returns', product: 'Acme Store', mins: 2,
    body: ['You can return or exchange unused items within 30 days of delivery.', 'Start a request from the messenger: pick the order, the item and a reason.', 'We email a prepaid return label. Refunds go back to the original payment method within 5 business days of the item arriving.'] },
  { id: 's3', title: 'Which card reader should I choose?', cat: 'Products', product: 'Acme Store', mins: 3,
    body: ['Reader Mini ($49) is a pocket-size tap and chip reader for counters and pop-ups. It comes in Charcoal and Sage.', 'Reader Pro ($129) adds a built-in receipt printer and a larger screen for busy tills.', 'Every reader pairs with Acme Pay in under 5 minutes. The Charging dock ($29) and Protective case ($20) fit both Mini and Pro.'] },
  { id: 's4', title: 'Change or cancel an order', cat: 'Orders', product: 'Acme Store', mins: 1,
    body: ['Orders can be changed or cancelled until they are packed, usually within 2 hours.', 'Message us with your order number and what you would like to change.'] },
]

export const SLOTS = ['Thu 19 Nov · 10:15', 'Thu 19 Nov · 11:00', 'Fri 20 Nov · 14:30']

/* ---------- ecommerce demo: Acme Store ---------- */
export const SHOPPER = { first: 'Maya', name: 'Maya Rao', email: 'maya@raostudio.in', address: '14 Hill Road, Bandra West, Mumbai 400050' }

export const ITEMS = {
  mini: { name: 'Reader Mini', price: 49, icon: Smartphone, swaps: ['Charcoal', 'Sage'] },
  pro: { name: 'Reader Pro', price: 129, icon: CreditCard },
  dock: { name: 'Charging dock', price: 29, icon: BatteryCharging },
  case: { name: 'Protective case', price: 20, icon: ShieldCheck },
}

export const CART = [{ p: 'mini', opt: 'Sage' }, { p: 'dock', opt: 'Standard' }]
export const cartTotal = CART.reduce((s, i) => s + ITEMS[i.p].price, 0)

export const ORDERS = [
  {
    id: '4843', date: 'Sat 14 Nov', status: 'In transit', tone: 'info', total: 158,
    items: [{ p: 'pro', opt: 'Standard' }, { p: 'dock', opt: 'Standard' }],
    carrier: 'DHL Express', tracking: '4821 9930 57', eta: 'Thu 19 Nov',
    returnable: false, returnNote: 'Not delivered yet',
    steps: [
      ['Order placed', 'Sat 14 Nov · 10:12', 'done'],
      ['Packed', 'Sun 15 Nov · 16:40', 'done'],
      ['Shipped', 'Mon 16 Nov · 08:05 · Singapore', 'done'],
      ['In transit', 'Today · 06:15 · Arrived at Mumbai hub', 'now'],
      ['Out for delivery', 'Expected Thu 19 Nov', 'todo'],
      ['Delivered', '', 'todo'],
    ],
  },
  {
    id: '4762', date: 'Mon 2 Nov', status: 'Delivered', tone: 'ok', total: 69,
    items: [{ p: 'mini', opt: 'Charcoal' }, { p: 'case', opt: 'Standard' }],
    carrier: 'DHL Express', tracking: '4821 7712 03', delivered: 'Fri 6 Nov',
    returnable: true, returnNote: 'Return by 6 Dec',
    steps: [
      ['Order placed', 'Mon 2 Nov · 19:48', 'done'],
      ['Packed', 'Tue 3 Nov · 11:20', 'done'],
      ['Shipped', 'Tue 3 Nov · 17:02 · Singapore', 'done'],
      ['Out for delivery', 'Fri 6 Nov · 09:10', 'done'],
      ['Delivered', 'Fri 6 Nov · 14:22 · Left at reception', 'done'],
    ],
  },
  {
    id: '4458', date: 'Mon 12 Oct', status: 'Delivered', tone: 'ok', total: 49,
    items: [{ p: 'mini', opt: 'Sage' }],
    carrier: 'DHL Express', tracking: '4820 3381 46', delivered: 'Fri 16 Oct',
    returnable: false, returnNote: 'Return window closed 15 Nov',
    steps: [
      ['Order placed', 'Mon 12 Oct · 08:30', 'done'],
      ['Shipped', 'Tue 13 Oct · 15:44 · Singapore', 'done'],
      ['Delivered', 'Fri 16 Oct · 12:05', 'done'],
    ],
  },
]
export const findOrder = (id) => ORDERS.find((o) => o.id === String(id).replace(/[#\s]/g, ''))

export const CHANNELS = {
  saas: [
    ['whatsapp', 'WhatsApp', '+1 415 555 0178'],
    ['messenger', 'Messenger', 'm.me/acmecrm'],
    ['instagram', 'Instagram', '@acmecrm'],
    ['email', 'Email', 'support@acmecrm.com'],
  ],
  store: [
    ['whatsapp', 'WhatsApp', '+1 415 555 0142'],
    ['messenger', 'Messenger', 'm.me/acmestore'],
    ['instagram', 'Instagram', '@acme.store'],
    ['email', 'Email', 'help@acmestore.com'],
  ],
}
