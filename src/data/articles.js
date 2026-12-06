// The one help article list. Help center admin, the inbox article picker and /kb command, the chat
// widget's Help tab and the client portal all read it, so publishing in one place shows in the others.
// Article: { id (number), title, category, product (name), status: 'Published' | 'Draft' | 'Needs review',
//            views, helpful, votes, langs, updated, author, slug, body: [paragraphs],
//            shownIn: { help, widget, portal }, outdated?: [language codes whose translation is older than the English text],
//            review?: { every: '3 months' | '6 months' | '12 months' | 'Off', due: 'Tue 1 Dec', reason } (review reminder),
//            schedule?: { publish?: 'Thu 19 Nov · 09:00', unpublish?: '…' } }
// Status 'Needs review' is set when a review reminder comes due; 'Stale' when it is overdue by a month or more.
// 'Needs review' and 'Stale' articles are still live: the flag only asks the owner to check them. Only drafts are hidden from customers.
// Reader feedback ("No" votes with a reason and comment) is a separate shared list: feedbackStore below.
import { sharedStore, useStore } from './shared'
import { PRODUCTS } from './mock'

const everywhere = { help: true, widget: true, portal: true }
const a = (id, title, category, product, status, stats, slug, body, extra = {}) => ({
  id, title, category, product, status, views: stats[0], helpful: stats[1], votes: stats[2], langs: stats[3], updated: stats[4], author: stats[5],
  slug, body, shownIn: everywhere, ...extra,
})

const SEED = [
  a(1, 'How to export data as CSV', 'Data & import', 'Acme CRM', 'Published', [2410, 92, 210, ['EN', 'DE', 'ES'], '2d ago', 'Rafi Hasan'], 'export',
    ['Open Contacts or Deals and pick the view you want to export.', 'Open the menu at the top right and choose Export as CSV.', 'The file includes every column shown in the view. Large exports are emailed to you when they are ready.'],
    { outdated: ['DE'], review: { every: '6 months', due: 'Mon 3 May', reason: 'Export limits change with each plan' } }),
  a(2, 'Setting up SAML SSO', 'Security', 'Acme CRM', 'Needs review', [1180, 74, 96, ['EN'], '14d ago', 'Lena Kraus'], 'sso',
    ['SAML SSO is available on the Business plan, trials included.', 'Open Settings, then Security, then Single sign-on, and upload your identity provider metadata.', 'Test with one user before you turn on "Require SSO" for the workspace.'],
    { review: { every: '3 months', due: 'Tue 10 Nov', reason: 'SSO moved to the Business plan in 2.3; check plan names and screenshots' } }),
  a(3, 'Refund policy', 'Billing', 'Acme Pay', 'Published', [3020, 88, 301, ['EN', 'BN'], '1d ago', 'Tanvir Ahmed'], 'refunds',
    ['Payments can be refunded in full or in part within 180 days.', 'Refunds return to the original payment method in 5 to 10 business days.', 'Processing fees are not returned on refunds.'],
    { outdated: ['BN'], review: { every: '6 months', due: 'Fri 15 Jan', reason: 'Card network refund times change' } }),
  a(4, 'Webhook retries and delivery logs', 'Developers', 'Acme Pay', 'Published', [640, 81, 44, ['EN'], '9d ago', 'Kai Chen'], 'webhooks',
    ['Failed webhooks are retried for 72 hours with growing gaps.', 'Open Developers, then Webhooks, then Logs to see each attempt, the response code and the payload.']),
  a(5, 'Inviting teammates to your workspace', 'Getting started', 'Acme CRM', 'Published', [1875, 95, 160, ['EN', 'DE', 'ES'], '1mo ago', 'Rafi Hasan'], 'invite',
    ['Open Settings, then Members, and choose Invite.', 'Enter one email per line and pick a role.', 'Invites expire after 7 days. You can send them again from the same page.'],
    { outdated: ['ES'] }),
  a(6, 'Turning on two-factor authentication', 'Security', 'Acme CRM', 'Published', [990, 90, 72, ['EN', 'DE'], '3w ago', 'Mina Roy'], '2fa',
    ['Open your profile, then Security, and choose Turn on two-factor authentication.', 'Scan the code with an authenticator app and enter the 6-digit code.', 'Save the recovery codes somewhere safe.']),
  a(7, 'Payout schedules by country', 'Payouts', 'Acme Pay', 'Stale', [1420, 69, 118, ['EN', 'ES'], '2mo ago', 'Tanvir Ahmed'], 'payouts',
    ['Payouts run daily on a 2-business-day rolling schedule in most countries.', 'A payout can be held when your account needs verification.', 'Open Payouts, then Status, for the reason and the next expected date.'],
    { review: { every: '3 months', due: 'Thu 17 Sep', reason: 'New payout countries are added every quarter' } }),
  a(8, 'API rate limits', 'Developers', 'Acme Pay', 'Draft', [0, null, 0, ['EN'], '3h ago', 'Kai Chen'], 'rate-limits',
    ['The API allows 100 requests per second per account.', 'A 429 response includes a Retry-After header.'],
    { schedule: { publish: 'Thu 19 Nov · 09:00' } }),
  a(9, 'Importing contacts from a spreadsheet', 'Data & import', 'Acme CRM', 'Published', [2105, 86, 190, ['EN', 'DE', 'ES', 'BN'], '5d ago', 'Omar Faruk'], 'import',
    ['Open Contacts, choose Import and upload your CSV or Excel file.', 'Match each column to a field. Custom fields must exist before the import.', 'You get an email when the import finishes.'],
    { outdated: ['DE', 'BN'] }),
  a(10, 'Reading your invoice and VAT lines', 'Billing', 'Acme Pay', 'Draft', [0, null, 0, ['EN'], 'Yesterday', 'Rafi Hasan'], 'invoice',
    ['Each invoice lists your plan, seats and any pro rata changes.', 'VAT is shown on its own line with the rate that applies to your country.']),
  a(11, 'Seats and billing on the Team plan', 'Billing', 'Acme CRM', 'Published', [860, 84, 61, ['EN'], '3w ago', 'Leila Noor'], 'seats',
    ['The Team plan is billed per seat, monthly or yearly.', 'Adding a seat mid-cycle is charged pro rata on your next invoice.', 'Removed seats are credited at the end of the cycle.']),
  a(12, 'Shipping times and costs', 'Orders & shipping', 'Acme Store', 'Published', [1310, 91, 140, ['EN'], '6d ago', 'Omar Faruk'], 'shipping',
    ['Orders ship within 1 business day.', 'Standard delivery takes 3 to 5 business days. Orders over $75 ship free.', 'You get a tracking link by email as soon as your order ships.']),
  a(13, 'Returns and exchanges', 'Returns & exchanges', 'Acme Store', 'Published', [1105, 87, 98, ['EN'], '2w ago', 'Mina Roy'], 'returns',
    ['You can return or exchange unused items within 30 days of delivery.', 'Start a return from your order page or the chat to get a prepaid label.', 'Refunds go back to the original payment method within 5 business days of the item arriving.']),
  a(14, 'Which card reader should I choose?', 'Product guides', 'Acme Store', 'Published', [742, 89, 57, ['EN'], '1mo ago', 'Rafi Hasan'], 'readers',
    ['Reader Mini ($49) is a pocket-size tap and chip reader for counters and pop-ups. It comes in Charcoal and Sage.', 'Reader Pro ($129) adds a built-in receipt printer and a larger screen for busy tills.', 'Every reader pairs with Acme Pay in under 5 minutes.']),
  a(15, 'Change or cancel an order', 'Orders & shipping', 'Acme Store', 'Published', [530, 93, 41, ['EN'], '1mo ago', 'Omar Faruk'], 'change-order',
    ['Orders can be changed or cancelled until they are packed, usually within 2 hours.', 'Message us with your order number and what you would like to change.']),
]

export const articlesStore = sharedStore('articles', SEED)
export const getArticles = () => articlesStore.get()
export const useArticles = () => useStore(articlesStore)[0]

export const findArticle = (idOrTitle) => getArticles().find((x) => String(x.id) === String(idOrTitle) || x.title.toLowerCase() === String(idOrTitle).toLowerCase())
/** Opens the article in Help center admin. */
export const articleHref = (idOrTitle) => { const x = findArticle(idOrTitle); return x ? `/kb/articles?article=${x.id}` : `/kb/articles?q=${encodeURIComponent(idOrTitle ?? '')}` }
export const readMins = (x) => Math.max(1, Math.round(x.body.join(' ').split(/\s+/).length / 40))
export const productIdOf = (name) => PRODUCTS.find((p) => p.name === name)?.id

/** Published articles a customer-facing surface may show. surface: 'help' | 'widget' | 'portal'. product: name, optional. */
export const isLive = (x) => x.status === 'Published' || x.status === 'Needs review' || x.status === 'Stale'
/** Both review states: the "Needs review" tab shows them together. */
export const needsReview = (x) => x.status === 'Needs review' || x.status === 'Stale'
export const REVIEW_EVERY = ['Off', '3 months', '6 months', '12 months']
export const liveArticles = (list, surface = 'help', product) =>
  list.filter((x) => isLive(x) && x.shownIn?.[surface] !== false && (!product || x.product === product))
/** "how-to-export-data-as-csv" from a title. */
export const slugOf = (title = '') => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function addArticle(fields) {
  const id = Math.max(0, ...getArticles().map((x) => x.id)) + 1
  const title = fields.title ?? 'Untitled article'
  const art = {
    id, title, category: 'Getting started', product: 'Acme CRM', status: 'Draft', views: 0, helpful: null, votes: 0, langs: ['EN'], updated: 'Just now',
    author: 'Rafi Hasan', slug: slugOf(title), body: [], shownIn: everywhere, ...fields,
  }
  articlesStore.set((list) => [art, ...list])
  return art
}
export const patchArticle = (id, patch) => articlesStore.set((list) => list.map((x) => (x.id === id ? { ...x, updated: 'Just now', ...patch } : x)))
export const removeArticle = (id) => articlesStore.set((list) => list.filter((x) => x.id !== id))
/** Put an article back where it was (Undo after delete). */
export const restoreArticle = (art, index = 0) => articlesStore.set((list) => { const next = list.filter((x) => x.id !== art.id); next.splice(index, 0, art); return next })

/** The shape the inbox article picker uses: { id, product (id), title, slug, read, body (text) }. */
export const inboxArticles = (list = getArticles()) => liveArticles(list, 'help').map((x) => ({
  id: `kb${x.id}`, articleId: x.id, product: productIdOf(x.product) ?? 'acme-crm', title: x.title, slug: x.slug, read: `${readMins(x)} min`, body: x.body.join(' '),
}))

/* ---------------- reader feedback ----------------
 * A "No" vote on an article in the portal or the chat widget asks for a reason and an optional comment
 * (Document360 feedback manager). Admins work through them in Help center › Articles › Reader feedback.
 * Item: { id, articleId, reason, comment, from, surface: 'Client portal' | 'Chat widget' | 'Help center', at, status, assignee } */
export const FEEDBACK_REASONS = ['Need more information', 'Inaccurate or out of date', 'Hard to understand', 'Broken link or image', 'Other']
export const FEEDBACK_STATUSES = ['New', 'In progress', 'Done']
const FEEDBACK = [
  { id: 'f1', articleId: 1, reason: 'Need more information', comment: 'Needed info on the row limit.', from: 'Priya Mehta', surface: 'Chat widget', at: 'Today, 10:38', status: 'New', assignee: null },
  { id: 'f2', articleId: 1, reason: 'Inaccurate or out of date', comment: 'Steps did not match my screen.', from: 'Visitor · Berlin', surface: 'Help center', at: 'Yesterday', status: 'In progress', assignee: 'Rafi Hasan' },
  { id: 'f3', articleId: 3, reason: 'Need more information', comment: 'Could you say how long a partial refund takes?', from: 'John Carter', surface: 'Client portal', at: 'Mon 16 Nov', status: 'New', assignee: null },
  { id: 'f4', articleId: 7, reason: 'Inaccurate or out of date', comment: 'My country is not in the list.', from: 'Yuki Tanaka', surface: 'Client portal', at: 'Sun 15 Nov', status: 'New', assignee: 'Tanvir Ahmed' },
  { id: 'f5', articleId: 7, reason: 'Hard to understand', comment: 'Did not explain why my payout was held.', from: 'Visitor · São Paulo', surface: 'Help center', at: 'Fri 13 Nov', status: 'Done', assignee: 'Tanvir Ahmed' },
]
export const feedbackStore = sharedStore('article-feedback', FEEDBACK)
export const useFeedback = () => useStore(feedbackStore)[0]
let fbSeq = 1
export const patchFeedback = (id, patch) => feedbackStore.set((l) => l.map((f) => (f.id === id ? { ...f, ...patch } : f)))
/** Record a reader's vote. A "No" with a reason also lands in the feedback list. */
export function rateArticle(articleId, helpful, { reason, comment, from, surface } = {}) {
  articlesStore.set((list) => list.map((x) => {
    if (x.id !== articleId) return x
    const yes = Math.round(((x.helpful ?? 0) * x.votes) / 100) + (helpful ? 1 : 0)
    const votes = x.votes + 1
    return { ...x, votes, helpful: Math.round((yes / votes) * 100) }
  }))
  if (!helpful && reason) {
    feedbackStore.set((l) => [{ id: `fn${Date.now()}-${fbSeq++}`, articleId, reason, comment: (comment ?? '').trim(), from: from ?? 'Visitor', surface: surface ?? 'Help center', at: 'Just now', status: 'New', assignee: null }, ...l])
  }
}
