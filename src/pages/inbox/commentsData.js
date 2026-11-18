// Social comments: Facebook + Instagram comments on posts and ads. Now: Tue 17 Nov 2026, ~10:40.

export const POSTS = {
  p1: { platform: 'facebook', kind: 'post', page: 'Acme Store', product: 'acme-store', at: '16 Nov, 17:00',
    caption: 'Reader Mini now comes in Sage and Sand. Same reader, same $49.', stats: '214 reactions · 38 comments · 12 shares' },
  p2: { platform: 'instagram', kind: 'ad', page: '@acme.store', product: 'acme-store', at: 'Running since 10 Nov',
    caption: 'Take card payments anywhere. Reader Mini, $49 with free shipping.', stats: '1,204 likes · 86 comments', campaign: 'Reader Mini · Q4 retail' },
  p3: { platform: 'facebook', kind: 'post', page: 'Acme CRM', product: 'acme-crm', at: '16 Nov, 12:00',
    caption: 'Acme CRM 2.3 is out. Read what changed in the release notes.', stats: '58 reactions · 9 comments' },
}

// status: open | done ; hidden: true when hidden from the public
export const COMMENTS = [
  { id: 'c1', post: 'p2', author: 'Jules Laurent', handle: '@jules.ceramics', text: 'Does it work with an iPad? Asking before I buy', at: '12m', status: 'open', liked: false, hidden: false, replies: [] },
  { id: 'c2', post: 'p1', author: 'Rob Hale', text: 'Ordered 3 weeks ago and still nothing. Order 4802. Not happy.', at: '25m', status: 'open', liked: false, hidden: false, replies: [], negative: true },
  { id: 'c3', post: 'p1', author: 'Amira Saleh', text: 'Love the sage one!', at: '1h', status: 'open', liked: false, hidden: false, replies: [] },
  { id: 'c4', post: 'p3', author: 'Daniel Ortiz', text: 'Is the custom fields export in this release?', at: '2h', status: 'open', liked: false, hidden: false, replies: [] },
  { id: 'c5', post: 'p2', author: 'Kaito Mori', handle: '@kaito.moves', text: 'Ships to Japan?', at: '3h', status: 'open', liked: false, hidden: false, replies: [] },
  { id: 'c6', post: 'p2', author: 'crypto.gains.daily', handle: '@crypto.gains.daily', text: 'Earn $500 a day from home. DM me to start', at: '3h', status: 'open', liked: false, hidden: true,
    autoHidden: 'Spam keywords ("DM me", "earn $")', replies: [] },
  { id: 'c7', post: 'p1', author: 'Lea Fischer', text: 'When does it ship to Germany?', at: '16 Nov', status: 'done', liked: true, hidden: false,
    replies: [{ by: 'Acme Store', agent: 'Tanvir Ahmed', text: 'Hi Lea, it ships to Germany now. Delivery takes 3 to 5 business days.', at: '16 Nov, 19:20' }] },
]
