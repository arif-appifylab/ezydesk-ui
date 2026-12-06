// Social comments: Facebook, Instagram, YouTube and LinkedIn comments on posts, ads and videos.
// Now: Tue 17 Nov 2026, ~10:40. The viewer is Rafi Hasan.

// dm: where a private reply goes (YouTube and LinkedIn pages cannot message a commenter).
export const NETWORKS = {
  facebook: { label: 'Facebook', dm: 'Messenger', dmChannel: 'messenger', url: 'https://www.facebook.com/' },
  instagram: { label: 'Instagram', dm: 'Instagram DM', dmChannel: 'instagram', url: 'https://www.instagram.com/' },
  youtube: { label: 'YouTube', dm: null, dmChannel: null, url: 'https://www.youtube.com/' },
  linkedin: { label: 'LinkedIn', dm: null, dmChannel: null, url: 'https://www.linkedin.com/' },
}
export const NETWORK_IDS = Object.keys(NETWORKS)

export const POSTS = {
  p1: { platform: 'facebook', kind: 'post', page: 'Acme Store', product: 'acme-store', at: '16 Nov, 17:00',
    caption: 'Reader Mini now comes in Sage and Sand. Same reader, same $49.', stats: '214 reactions · 38 comments · 12 shares' },
  p2: { platform: 'instagram', kind: 'ad', page: '@acme.store', product: 'acme-store', at: 'Running since 10 Nov',
    caption: 'Take card payments anywhere. Reader Mini, $49 with free shipping.', stats: '1,204 likes · 86 comments', campaign: 'Reader Mini · Q4 retail' },
  p3: { platform: 'facebook', kind: 'post', page: 'Acme CRM', product: 'acme-crm', at: '16 Nov, 12:00',
    caption: 'Acme CRM 2.3 is out. Read what changed in the release notes.', stats: '58 reactions · 9 comments' },
  p4: { platform: 'youtube', kind: 'video', page: 'Acme Store', product: 'acme-store', at: '14 Nov, 15:00',
    caption: 'Set up your Reader Mini in 3 minutes', stats: '8,412 views · 311 likes · 47 comments' },
  p5: { platform: 'linkedin', kind: 'post', page: 'Acme CRM', product: 'acme-crm', at: '16 Nov, 09:30',
    caption: 'How a 12-person agency cut its lead response time in half with shared pipelines.', stats: '342 reactions · 21 comments · 18 reposts' },
  p6: { platform: 'youtube', kind: 'video', page: 'Acme Pay', product: 'acme-pay', at: '12 Nov, 11:00',
    caption: 'Payouts explained: when your money arrives', stats: '3,960 views · 142 likes · 19 comments' },
  p7: { platform: 'linkedin', kind: 'ad', page: 'Acme Pay', product: 'acme-pay', at: 'Running since 9 Nov',
    caption: 'Next-day payouts for growing teams. No setup fee until January.', stats: '96 reactions · 7 comments', campaign: 'Acme Pay · B2B payouts' },
}

export const KIND_LABEL = { post: 'Post', ad: 'Ad', video: 'Video' }
export const postTitle = (p) => `${p.page} · ${p.caption.length > 34 ? `${p.caption.slice(0, 34)}…` : p.caption}`

export const LABELS = [
  { id: 'complaint', name: 'Complaint' },
  { id: 'lead', name: 'Lead' },
  { id: 'question', name: 'Question' },
  { id: 'praise', name: 'Praise' },
  { id: 'shipping', name: 'Shipping' },
  { id: 'feature', name: 'Feature request' },
]
export const labelName = (id) => LABELS.find((l) => l.id === id)?.name ?? id

// Moderation rules. when.type: keyword | link | emoji | mention ; when.value: comma separated words or handles.
// then: hide (bool), label (label id or ''), assign (name or ''), request (bool).
export const RULES = [
  { id: 'r1', name: 'Spam keywords', on: true, when: { type: 'keyword', value: 'dm me, earn $, giveaway' }, then: { hide: true, label: '', assign: '', request: false } },
  { id: 'r2', name: 'Links to other sites', on: true, when: { type: 'link', value: '' }, then: { hide: true, label: '', assign: '', request: false } },
  { id: 'r3', name: 'Sales leads', on: true, when: { type: 'keyword', value: 'bulk, wholesale, pricing' }, then: { hide: false, label: 'lead', assign: 'Sara Ali', request: false } },
  { id: 'r4', name: 'Emoji only', on: true, when: { type: 'emoji', value: '' }, then: { hide: false, label: 'praise', assign: '', request: false } },
  { id: 'r5', name: 'Support tagged', on: true, when: { type: 'mention', value: '@acme.support' }, then: { hide: false, label: '', assign: 'Tanvir Ahmed', request: false } },
  { id: 'r6', name: 'Order problems', on: false, when: { type: 'keyword', value: 'refund, order, never arrived' }, then: { hide: false, label: 'complaint', assign: '', request: true } },
]

// status: open | followup | done | spam ; hidden: true when hidden from the public
// viewing / replying: a teammate who has the same comment open right now (collision alert)
// replies: public reply { by, agent, text, at } · private { private, to } · note { note } · event { event, kind, text, link }
const base = { status: 'open', liked: false, hidden: false, unread: false, labels: [], replies: [] }
export const COMMENTS = [
  { ...base, id: 'c1', post: 'p2', author: 'Jules Laurent', handle: '@jules.ceramics', text: 'Does it work with an iPad? Asking before I buy', at: '12m', unread: true, labels: ['question'] },
  { ...base, id: 'c2', post: 'p1', author: 'Rob Hale', text: 'Ordered 3 weeks ago and still nothing. Order 4802. Not happy.', at: '25m', negative: true, unread: true,
    labels: ['complaint', 'shipping'], viewing: 'Tanvir Ahmed' },
  { ...base, id: 'c8', post: 'p4', author: 'Priya Nair', handle: '@priyabakes', text: 'The pairing step at 1:40 fails on my Android phone. Any fix?', at: '31m', unread: true, labels: ['question'] },
  { ...base, id: 'c9', post: 'p5', author: 'Henrik Olsen', handle: 'Head of Sales at Nordlys', text: 'Interesting. Do you offer bulk pricing for 40 seats?', at: '44m', unread: true,
    labels: ['lead'], assignee: 'Sara Ali',
    replies: [{ event: true, kind: 'rule', text: 'Rule "Sales leads": labelled Lead, assigned to Sara Ali', at: '44m' }] },
  { ...base, id: 'c3', post: 'p1', author: 'Amira Saleh', text: 'Love the sage one!', at: '1h', labels: ['praise'] },
  { ...base, id: 'c10', post: 'p1', author: 'Rob Hale', text: 'Second time asking. Nobody answers the support email either.', at: '1h', negative: true, labels: ['complaint'] },
  { ...base, id: 'c11', post: 'p1', author: 'Hannah Wright', text: 'Is the Sand colour available for the countertop stand too?', at: '1h', labels: ['question'], replying: 'Mina Roy' },
  { ...base, id: 'c4', post: 'p3', author: 'Daniel Ortiz', text: 'Is the custom fields export in this release?', at: '2h', labels: ['question'] },
  { ...base, id: 'c12', post: 'p6', author: 'Marta Silva', handle: '@martasilva', text: '@acme.support my payout from Friday is still pending, who can check?', at: '2h', negative: true,
    assignee: 'Tanvir Ahmed', replies: [{ event: true, kind: 'rule', text: 'Rule "Support tagged": assigned to Tanvir Ahmed', at: '2h' }] },
  { ...base, id: 'c5', post: 'p2', author: 'Kaito Mori', handle: '@kaito.moves', text: 'Ships to Japan?', at: '3h', labels: ['shipping'] },
  { ...base, id: 'c6', post: 'p2', author: 'crypto.gains.daily', handle: '@crypto.gains.daily', text: 'Earn $500 a day from home. DM me to start', at: '3h', hidden: true,
    autoHidden: 'Spam keywords', replies: [{ event: true, kind: 'rule', text: 'Rule "Spam keywords": hidden from public', at: '3h' }] },
  { ...base, id: 'c13', post: 'p4', author: 'Leo Brandt', handle: '@leobrandt', text: '🔥🔥🔥', at: '4h', labels: ['praise'],
    replies: [{ event: true, kind: 'rule', text: 'Rule "Emoji only": labelled Praise', at: '4h' }] },
  { ...base, id: 'c14', post: 'p1', author: 'Tom Yilmaz', text: 'Do the old cases fit the new colours?', at: '5h', labels: ['question'] },
  { ...base, id: 'c15', post: 'p7', author: 'Sofia Marin', handle: 'Finance Manager at Tavola Group', text: 'Is next-day payout available for EU accounts as well?', at: '5h', status: 'followup',
    labels: ['question', 'lead'], assignee: 'Rafi Hasan',
    replies: [{ note: true, agent: 'Rafi Hasan', text: 'Asked Leila about the EU rollout date. Reply once she confirms.', at: '09:50' }] },
  { ...base, id: 'c16', post: 'p5', author: 'Deepak Rao', handle: 'Founder at Brightlane', text: 'We switched last quarter. Shared pipelines were the reason.', at: '6h', liked: true, labels: ['praise'] },
  { ...base, id: 'c17', post: 'p3', author: 'Nina Park', text: 'The new import keeps timing out for files over 5 MB.', at: '7h', negative: true, labels: ['complaint'] },
  { ...base, id: 'c18', post: 'p6', author: 'best-deals-4u', handle: '@best-deals-4u', text: 'Cheaper readers here www.cheap-readers.example', at: '8h', hidden: true,
    autoHidden: 'Links to other sites', replies: [{ event: true, kind: 'rule', text: 'Rule "Links to other sites": hidden from public', at: '8h' }] },
  { ...base, id: 'c19', post: 'p2', author: 'win.a.phone', handle: '@win.a.phone', text: 'Follow my page to win a phone today', at: '16 Nov', status: 'spam', hidden: true },
  { ...base, id: 'c7', post: 'p1', author: 'Lea Fischer', text: 'When does it ship to Germany?', at: '16 Nov', status: 'done', liked: true, labels: ['shipping'],
    replies: [{ by: 'Acme Store', agent: 'Tanvir Ahmed', text: 'Hi Lea, it ships to Germany now. Delivery takes 3 to 5 business days.', at: '16 Nov, 19:20' }] },
  { ...base, id: 'c20', post: 'p2', author: 'Rob Hale', text: 'How long does shipping to Manchester take?', at: '27 Oct', status: 'done', labels: ['shipping'],
    replies: [{ by: '@acme.store', agent: 'Mina Roy', text: 'Hi Rob, 3 to 5 business days within the UK.', at: '27 Oct, 21:05' }] },
]

// One comment that arrives while the page is open, so the rules and the unread filter can be seen working.
export const INCOMING = { ...base, id: 'c21', post: 'p2', author: 'Farah Idris', handle: '@cafe.marigold', unread: true,
  text: 'We run six cafes. Do you have wholesale pricing for 20 readers?', at: 'Just now' }

// What the team knows about an author beyond the comments in this list.
export const AUTHORS = {
  'Rob Hale': {
    since: 'Oct 2026',
    history: [
      { text: 'Nice, just ordered two.', where: 'Facebook post · Acme Store', at: '24 Oct' },
    ],
    conversations: [
      { title: 'Where is order 4802?', where: 'Email · Acme Store', at: '9 Nov', status: 'Resolved' },
    ],
    notes: [
      { by: 'Mina Roy', text: 'Order 4802 was held at customs on 6 Nov. Carrier promised delivery by 18 Nov.', at: '12 Nov' },
    ],
  },
  'Hannah Wright': {
    since: 'Mar 2026',
    history: [
      { text: 'The stand is great, thanks for the fast delivery.', where: 'Instagram post · @acme.store', at: '2 Sep' },
    ],
    conversations: [
      { title: 'Open conversation in the inbox', where: 'Acme Store', at: 'Today', status: 'Open', href: '/inbox/all?thread=t14' },
    ],
    notes: [],
  },
  'Henrik Olsen': {
    since: 'Nov 2026', history: [], conversations: [],
    notes: [{ by: 'Sara Ali', text: 'Nordlys is on our outbound list. Loop me in before quoting.', at: '16 Nov' }],
  },
}
