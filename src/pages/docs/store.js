// Team docs, kept for the session: page edits, new pages and templates survive switching pages and spaces.
// Every page (templates too) is { id, space, slug, title, parent, owner, perm, edited, blocks: [{ uid, t, … }], comments, history, kb }.
// Links open a page with /docs/<space>?doc=<slug>, where slug is the page title when it was created (it does
// not change when the title is edited, so links keep working).
import { createStore, useStore } from '../settings/toast'
import { DOCS, TEMPLATES } from './data'

export const slugify = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
let seq = 0
export const uid = () => `b${Date.now().toString(36)}${++seq}`
const withUids = (blocks) => blocks.map((b) => ({ ...b, uid: uid() }))

export const docsStore = createStore([
  ...DOCS.map((d) => ({ comments: [], ...d, slug: slugify(d.title), blocks: withUids(d.blocks) })),
  ...TEMPLATES.map((t) => ({ ...t, space: 'templates', parent: null, owner: 'Rafi Hasan', perm: 'org', edited: 'Org template', comments: [], slug: slugify(t.title), blocks: withUids(t.blocks) })),
])
export const useDocs = () => useStore(docsStore)[0]
export const getDocs = () => docsStore.get()
/** By slug (or id), in any space. */
export const findDoc = (key) => { const k = slugify(key); return getDocs().find((d) => d.slug === k || d.id === key) }
export const docHref = (d) => `/docs/${d.space}?doc=${d.slug}`
export const patchDoc = (id, patch) => docsStore.set((list) => list.map((d) => (d.id === id ? { ...d, ...(typeof patch === 'function' ? patch(d) : patch) } : d)))
export const patchBlock = (id, blockUid, patch) => patchDoc(id, (d) => ({ edited: 'Edited just now by Rafi Hasan', blocks: d.blocks.map((b) => (b.uid === blockUid ? { ...b, ...patch } : b)) }))

/** Add a page (or template) and return it. Blocks are copied, so a page made from a template is its own. */
export function addDoc({ title, space, parent = null, blocks = [{ t: 'p', text: '' }], ...rest }) {
  const name = title?.trim() || 'Untitled'
  let slug = slugify(name) || 'untitled', n = 1
  while (getDocs().some((d) => d.slug === slug)) slug = `${slugify(name) || 'untitled'}-${++n}`
  const d = { id: `doc-${Date.now().toString(36)}${++seq}`, space, slug, title: name, parent, owner: 'Rafi Hasan', perm: space === 'templates' ? 'org' : 'team', edited: 'Created just now', comments: [], blocks: withUids(blocks), ...rest }
  docsStore.set((list) => [...list, d])
  return d
}
export const removeDoc = (id) => docsStore.set((list) => list.filter((d) => d.id !== id && d.parent !== id))
export const restoreDocs = (list) => docsStore.set(list)

/* ---------------- verification (Notion verified pages, Slite trust statuses) ---------------- */
// doc.wiki = { review: 'D Mon' (verified until), due?: true (owner asked to re-check), by?, forever?: true }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const TODAY = new Date(2026, 10, 17)
/** '1 Dec' → a date in the demo year (January and later months roll into 2027). */
export function parseDay(label = '') {
  const [d, m] = label.split(' '), mi = MONTHS.indexOf(m)
  if (mi < 0) return null
  return new Date(mi < 6 ? 2027 : 2026, mi, Number(d))
}
export const dayLabel = (date) => `${date.getDate()} ${MONTHS[date.getMonth()]}`
/** 'verified' | 'due' (needs verifying) | 'expired' | null (never verified). */
export function verifyStatus(doc) {
  const w = doc.wiki
  if (!w) return null
  if (w.forever) return 'verified'
  const until = parseDay(w.review)
  if (until && until < TODAY) return 'expired'
  if (w.due || (until && (until - TODAY) / 864e5 <= 3)) return 'due'
  return 'verified'
}
export const STATUS_LABEL = { verified: 'Verified', due: 'Needs verifying', expired: 'Expired' }
export const statusText = (doc) => {
  const st = verifyStatus(doc), w = doc.wiki
  if (st === 'verified') return w.forever ? 'Verified' : `Verified until ${w.review}`
  if (st === 'due') return `Review due ${w.review}`
  if (st === 'expired') return `Verification expired ${w.review}`
  return null
}
