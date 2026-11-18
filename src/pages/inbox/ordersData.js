// Connected store: Acme Store (shop.acme.com on Shopify) sells card readers and accessories.
// Same catalog as SHOP_PRODUCTS in data.js. Orders keyed by contact email. Amounts in USD.

export const STORE = { name: 'Acme Store', platform: 'Shopify', domain: 'shop.acme.com', product: 'acme-store' }

const CATALOG = {
  miniC: { name: 'Reader Mini · Charcoal', price: 49 },
  miniS: { name: 'Reader Mini · Sage', price: 49 },
  pro: { name: 'Reader Pro', price: 129 },
  dock: { name: 'Charging dock', price: 29 },
  case: { name: 'Protective case', price: 20 },
}

const it = (id, qty) => ({ id, name: CATALOG[id].name, qty, price: CATALOG[id].price })

export const CARRIERS = {
  'Royal Mail': 'https://www.royalmail.com/track-your-item',
  'DHL Express': 'https://www.dhl.com/tracking',
  UPS: 'https://www.ups.com/track',
  USPS: 'https://tools.usps.com/go/TrackConfirmAction',
}

const addr = {
  hannah: ['Hannah Wright', 'Wright Coffee, 14 Kirkgate', 'Leeds LS1 6BY', 'United Kingdom'],
  carlos: ['Carlos Mendes', 'Mendes Tapas, Calle de Toledo 52', '28005 Madrid', 'Spain'],
  beth: ['Beth Collins', 'Collins Florals, 88 Pine St, Suite 4', 'San Francisco, CA 94111', 'United States'],
  zoe: ['Zoe Martin', 'Zoe Flowers Studio, 9 Drury St', 'Dublin D02 W017', 'Ireland'],
  john: ['John Carter', 'Carter & Co, 1200 E 6th St, Suite 210', 'Austin, TX 78702', 'United States'],
  emma: ['Emma Clarke', '22 Elm Row', 'Edinburgh EH7 4AA', 'United Kingdom'],
  tom: ['Tom Becker', 'Becker Bikes, Schanzenstraße 41', '20357 Hamburg', 'Germany'],
  farhana: ['Farhana Rahman', 'Dhaka Brew, House 12, Road 11, Banani', 'Dhaka 1213', 'Bangladesh'],
  olena: ['Olena Kovalenko', 'vul. Saksahanskoho 41, apt 9', 'Kyiv 01033', 'Ukraine'],
}

// payment: Paid | Pending | Refunded | Partially refunded
// fulfilment: Unfulfilled | In transit | Delivered | Cancelled
export const ORDERS_BY_EMAIL = {
  'emma.clarke@gmail.com': {
    customerSince: 'Mar 2025',
    orders: [
      { no: '#4818', date: '13 Nov 2026', items: [it('pro', 1), it('case', 1)], shipping: 0,
        payment: 'Paid', fulfilment: 'Delivered', carrier: 'Royal Mail', tracking: 'RM481822104GB', address: addr.emma },
      { no: '#4610', date: '28 Oct 2026', items: [it('miniC', 2)], shipping: 0, refunded: 98,
        payment: 'Refunded', fulfilment: 'Delivered', carrier: 'Royal Mail', tracking: 'RM461007731GB', address: addr.emma },
      { no: '#4377', date: '2 Oct 2026', items: [it('dock', 1)], shipping: 0,
        payment: 'Paid', fulfilment: 'Delivered', carrier: 'Royal Mail', tracking: 'RM437710385GB', address: addr.emma },
    ],
  },
  'hannah@wrightcoffee.co.uk': {
    customerSince: 'Oct 2026',
    orders: [
      { no: '#4821', date: '13 Nov 2026', items: [it('miniC', 2), it('case', 2)], shipping: 0, refunded: 40,
        payment: 'Partially refunded', fulfilment: 'Delivered', carrier: 'Royal Mail', tracking: 'RM482193055GB', address: addr.hannah },
      { no: '#4417', date: '22 Oct 2026', items: [it('miniC', 1), it('dock', 1)], shipping: 0,
        payment: 'Paid', fulfilment: 'Delivered', carrier: 'Royal Mail', tracking: 'RM441702218GB', address: addr.hannah },
    ],
  },
  'carlos@mendestapas.es': {
    customerSince: 'Nov 2026',
    orders: [
      { no: '#4835', date: '10 Nov 2026', items: [it('pro', 1), it('dock', 1)], shipping: 12,
        payment: 'Paid', fulfilment: 'In transit', carrier: 'DHL Express', tracking: 'JD014600006281', eta: 'Held at customs, Madrid', address: addr.carlos },
    ],
  },
  'beth@collinsflorals.com': {
    customerSince: 'Nov 2026',
    orders: [
      { no: '#4840', date: '16 Nov 2026', items: [it('miniS', 2), it('case', 2)], shipping: 0,
        payment: 'Paid', fulfilment: 'Unfulfilled', carrier: null, tracking: null, address: addr.beth },
    ],
  },
  'hello@zoeflowers.studio': {
    customerSince: 'Sep 2026',
    orders: [
      { no: '#4188', date: '24 Sep 2026', items: [it('miniS', 1), it('case', 1)], shipping: 6,
        payment: 'Paid', fulfilment: 'Delivered', carrier: 'DHL Express', tracking: 'JD014600004410', address: addr.zoe },
    ],
  },
  'john@carterco.us': {
    customerSince: 'Mar 2025',
    orders: [
      { no: '#4796', date: '12 Nov 2026', items: [it('pro', 2), it('dock', 2)], shipping: 0,
        payment: 'Paid', fulfilment: 'In transit', carrier: 'UPS', tracking: '1Z84A7W00318425521', eta: 'Arrives Thu 19 Nov', address: addr.john },
      { no: '#2310', date: '18 Mar 2025', items: [it('miniC', 2)], shipping: 0,
        payment: 'Paid', fulfilment: 'Delivered', carrier: 'USPS', tracking: '9400111899223817460052', address: addr.john },
    ],
  },
  'tom@beckerbikes.de': {
    customerSince: 'Jun 2026',
    orders: [
      { no: '#4849', date: '16 Nov 2026', items: [it('miniC', 1), it('case', 1)], shipping: 9,
        payment: 'Paid', fulfilment: 'Unfulfilled', carrier: null, tracking: null, address: addr.tom },
      { no: '#3561', date: '14 Jun 2026', items: [it('miniC', 2), it('dock', 1)], shipping: 9, refunded: 29,
        payment: 'Partially refunded', fulfilment: 'Delivered', carrier: 'DHL Express', tracking: 'JD014600005920', address: addr.tom },
    ],
  },
  'farhana@dhakabrew.com.bd': {
    customerSince: 'Nov 2026',
    orders: [
      { no: '#4852', date: '14 Nov 2026', items: [it('miniC', 2)], shipping: 18,
        payment: 'Paid', fulfilment: 'In transit', carrier: 'DHL Express', tracking: 'JD014600006590', eta: 'Dhaka customs · duty paid', address: addr.farhana },
    ],
  },
  'olena@kavakyiv.com.ua': {
    customerSince: 'Nov 2026',
    orders: [
      { no: '#4844', date: '12 Nov 2026', items: [it('pro', 1), it('dock', 1)], shipping: 14,
        payment: 'Paid', fulfilment: 'In transit', carrier: 'DHL Express', tracking: 'JD014600006433', eta: 'Arrives Thu 19 Nov', address: addr.olena },
    ],
  },
}

export const orderTotal = (o) => o.items.reduce((a, i) => a + i.qty * i.price, 0) + (o.shipping || 0)
export const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
