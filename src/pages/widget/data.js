import { CreditCard, Smartphone, BatteryCharging, ShieldCheck } from 'lucide-react'

/* Help articles come from the one article list (src/data/articles.js), filtered to what is shown in the chat widget. */

// Demo slots offered in chat. label: the visitor's time (GMT+5:30); day/start: the team calendar (GMT+6, day 0 = Mon 16 Nov).
export const SLOTS = [
  { label: 'Thu 19 Nov · 10:15', day: 3, start: 10.75 },
  { label: 'Thu 19 Nov · 13:30', day: 3, start: 14 },
  { label: 'Fri 20 Nov · 14:30', day: 4, start: 15 },
]
/** "11:00 – 11:45" in GMT+6 → the visitor's GMT+5:30 time. */
export const toVisitorTime = (t = '') => t.replace(/(\d\d):(\d\d)/g, (_, h, m) => { const x = Number(h) * 60 + Number(m) - 30; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` })

/* ---------- ecommerce demo: Acme Store ---------- */
export const SHOPPER = { first: 'Maya', name: 'Maya Rao', email: 'maya@raostudio.in', address: '14 Hill Road, Bandra West, Mumbai 400050' }

export const ITEMS = {
  mini: { name: 'Reader Mini', price: 49, icon: Smartphone, colours: ['Charcoal', 'Sage'] },
  pro: { name: 'Reader Pro', price: 129, icon: CreditCard },
  dock: { name: 'Charging dock', price: 29, icon: BatteryCharging },
  case: { name: 'Protective case', price: 20, icon: ShieldCheck },
}

export const CART = [{ p: 'mini', opt: 'Sage' }, { p: 'dock', opt: 'Standard' }]
export const cartTotal = CART.reduce((s, i) => s + ITEMS[i.p].price, 0)

// cancellable: not packed yet, so the shopper can cancel it from the messenger (Gorgias order management).
export const ORDERS = [
  {
    id: '4851', date: 'Today', status: 'Processing', tone: 'warn', total: 49,
    items: [{ p: 'mini', opt: 'Charcoal' }],
    carrier: 'DHL Express', tracking: 'Not shipped yet', eta: 'Mon 23 Nov',
    returnable: false, returnNote: 'Not delivered yet', cancellable: true,
    steps: [
      ['Order placed', 'Today · 09:12', 'done'],
      ['Packed', 'Usually within 2 hours', 'now'],
      ['Shipped', '', 'todo'],
      ['Delivered', 'Expected Mon 23 Nov', 'todo'],
    ],
  },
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
