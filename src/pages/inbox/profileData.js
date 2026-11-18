// Identify-call attributes & events (SaaS) and channels used, keyed by contact email.
// Shared by ContactPanel and Live visitors so both tell the same story.
// Channel icons and labels come from threadChannels.jsx (channelById).

// [channel, last used, conversations]
export const CHANNELS_BY_EMAIL = {
  'priya@kitehq.com': [['chat', '16 Nov', 3], ['email', '14 Nov', 1]],
  'john@carterco.us': [['chat', 'Today', 4], ['email', '2 Oct', 2], ['sms', '12 Nov', 1]],
  'marco@rossilabs.it': [['chat', '16 Nov', 5], ['email', '9 Nov', 3]],
  'ana@lopezpartners.mx': [['chat', '16 Nov', 6], ['whatsapp', '11 Nov', 4], ['email', '30 Oct', 2]],
  'sam@northwind.io': [['chat', 'Today', 1]],
  'yuki@hoshi.jp': [['chat', 'Today', 7], ['email', '3 Nov', 4]],
  'nadia@brightlane.co': [['chat', 'Today', 2], ['messenger', '13 Nov', 1]],
  'elena@fjordtech.no': [['chat', '13 Nov', 2], ['email', '15 Nov', 2]],
  'tom@beckerbikes.de': [['chat', '16 Nov', 3], ['whatsapp', '16 Nov', 2], ['instagram', '4 Oct', 1], ['email', '2 Oct', 1]],
  'david@kimfoods.kr': [['chat', '16 Nov', 3], ['email', '5 Nov', 1]],
  'grace@lagosmade.ng': [['chat', '16 Nov', 2], ['instagram', '28 Oct', 1], ['telegram', '20 Sep', 1]],
  'hannah@wrightcoffee.co.uk': [['email', 'Today', 1], ['chat', '22 Oct', 1]],
  'carlos@mendestapas.es': [['whatsapp', '16 Nov', 1], ['email', '16 Nov', 1]],
  'beth@collinsflorals.com': [['sms', 'Today', 1], ['email', '16 Nov', 1]],
  'hello@zoeflowers.studio': [['instagram', 'Today', 2], ['chat', '24 Sep', 1]],
  'ivan@tallinnpay.ee': [['telegram', 'Today', 3], ['chat', '2 Nov', 1], ['email', '15 Jul', 1]],
}

// Attributes sent with the identify call, plus recent tracked events.
export const SAAS_BY_EMAIL = {
  'priya@kitehq.com': {
    product: 'acme-crm', userId: 'usr_8f21c4', plan: 'Business (trial)', signup: '10 Nov 2026', lastSeen: '16 Nov, 13:15', seats: '3 of 20', role: 'Admin',
    events: [
      { name: 'Viewed SSO settings', at: '16 Nov, 13:12' },
      { name: 'Imported contacts', detail: 'HubSpot · 1,240 rows', at: '14 Nov, 10:02' },
      { name: 'Invited teammate', detail: '2 invites', at: '12 Nov, 14:20' },
      { name: 'Created pipeline', detail: 'Enterprise deals', at: '11 Nov, 09:48' },
    ],
  },
  'john@carterco.us': {
    product: 'acme-pay', userId: 'usr_2b77e0', plan: 'Growth', signup: '4 Mar 2025', lastSeen: 'Online now', seats: '2 of 5', role: 'Owner',
    events: [
      { name: 'Viewed invoice', detail: 'INV-20931', at: 'Today, 10:30' },
      { name: 'Changed plan', detail: 'Starter → Growth', at: '3 Nov, 16:05' },
      { name: 'Added payout account', at: '2 Oct, 11:12' },
    ],
  },
  'marco@rossilabs.it': {
    product: 'acme-crm', userId: 'usr_5d1a90', plan: 'Business', signup: '21 Feb 2024', lastSeen: '16 Nov, 18:02', seats: '12 of 12', role: 'Admin',
    events: [
      { name: 'Exported report', detail: 'Deals by stage · CSV', at: '16 Nov, 17:55' },
      { name: 'Added custom field', detail: 'Deal · "Region"', at: '16 Nov, 17:40' },
      { name: 'Invited teammate', at: '9 Nov, 10:14' },
    ],
  },
  'ana@lopezpartners.mx': {
    product: 'acme-crm', userId: 'usr_ptr_031', plan: 'Partner program', signup: '7 Jan 2025', lastSeen: '16 Nov, 20:12', seats: '9 client workspaces', role: 'Partner admin',
    events: [
      { name: 'Added client workspace', detail: 'Two added', at: '16 Nov, 19:58' },
      { name: 'Opened partner portal', at: '16 Nov, 19:50' },
    ],
  },
  'yuki@hoshi.jp': {
    product: 'acme-pay', userId: 'usr_ent_114', plan: 'Enterprise', signup: '18 Aug 2023', lastSeen: 'Online now', seats: '41 of 50', role: 'Developer',
    events: [
      { name: 'Viewed webhook logs', at: 'Today, 10:09' },
      { name: 'Retried webhook', detail: '18 deliveries · 502', at: 'Today, 09:52' },
      { name: 'Rotated API key', at: '3 Nov, 15:30' },
    ],
  },
  'nadia@brightlane.co': {
    product: 'acme-crm', userId: 'usr_9c03f2', plan: 'Starter (trial)', signup: '12 Nov 2026', lastSeen: 'Today, 09:20', seats: '1 of 3', role: 'Owner',
    events: [
      { name: 'Gmail sync failed', detail: 'Auth expired', at: 'Today, 09:18' },
      { name: 'Changed password', at: '16 Nov, 21:04' },
      { name: 'Connected Gmail', at: '12 Nov, 12:30' },
    ],
  },
  'elena@fjordtech.no': {
    product: 'acme-crm', userId: 'usr_4e8b11', plan: 'Business (trial)', signup: '8 Nov 2026', lastSeen: '15 Nov, 16:41', seats: '6 of 25', role: 'Admin',
    events: [
      { name: 'Viewed pricing', at: '15 Nov, 16:38' },
      { name: 'Invited teammate', detail: '4 invites', at: '10 Nov, 09:12' },
    ],
  },
  'tom@beckerbikes.de': {
    product: 'acme-pay', userId: 'usr_7a6d52', plan: 'Growth', signup: '11 Jun 2026', lastSeen: '16 Nov, 17:22', seats: '3 of 5', role: 'Owner',
    events: [
      { name: 'Started payout account change', at: '16 Nov, 17:20' },
      { name: 'Paired card reader', detail: 'Acme Reader S2', at: '3 Oct, 10:05' },
    ],
  },
  'david@kimfoods.kr': {
    product: 'acme-pay', userId: 'usr_1f44a7', plan: 'Growth', signup: '9 Jan 2026', lastSeen: '16 Nov, 19:40', seats: '4 of 5', role: 'Finance',
    events: [
      { name: 'Issued refund', detail: '$64.00', at: '16 Nov, 19:31' },
      { name: 'Exported report', detail: 'Payouts · October', at: '2 Nov, 11:00' },
    ],
  },
  'ivan@tallinnpay.ee': {
    product: 'acme-pay', userId: 'usr_3e91b0', plan: 'Growth', signup: '8 Jul 2026', lastSeen: 'Today, 09:52', seats: '2 of 5', role: 'Developer',
    events: [
      { name: 'Sandbox API call failed', detail: '401 · live key used', at: 'Today, 09:39' },
      { name: 'Created API key', detail: 'Sandbox', at: 'Today, 09:35' },
    ],
  },
  'hannah@wrightcoffee.co.uk': {
    product: 'acme-pay', userId: 'usr_5f02aa', plan: 'Starter · pay as you go', signup: '20 Oct 2026', lastSeen: '16 Nov, 17:05', seats: '1 of 2', role: 'Owner',
    events: [
      { name: 'Paired card reader', detail: 'Reader Mini', at: '25 Oct, 08:12' },
      { name: 'First payment taken', at: '25 Oct, 08:30' },
    ],
  },
  'grace@lagosmade.ng': {
    product: 'acme-crm', userId: 'usr_6b20d8', plan: 'Business', signup: '14 Aug 2026', lastSeen: '16 Nov, 12:10', seats: '6 of 6', role: 'Admin',
    events: [
      { name: 'Opened pipeline view', at: '16 Nov, 12:08' },
      { name: 'Invited teammate', at: '1 Nov, 09:44' },
    ],
  },
}
