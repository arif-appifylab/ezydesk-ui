// Session state of Social comments (comments, moderation rules, author notes), kept while you visit other sections.
import { createStore } from '../settings/toast'
import { addRequest } from '../tickets/store'
import { PRODUCTS } from '../../data/mock'
import { addThread } from './threadStore'
import { POSTS, COMMENTS, RULES, AUTHORS, NETWORKS, labelName } from './commentsData'

export const ME = 'Rafi Hasan'

export const commentsStore = createStore({
  items: structuredClone(COMMENTS),
  rules: structuredClone(RULES),
  notes: Object.fromEntries(Object.entries(AUTHORS).map(([name, a]) => [name, [...a.notes]])),
  arrived: false, // the simulated incoming comment was added
})

const patch = (fn) => commentsStore.set((s) => ({ ...s, ...fn(s) }))
const event = (kind, text, extra) => ({ event: true, kind, text, at: 'Just now', ...extra })

export const updateComment = (id, fn) => patch((s) => ({ items: s.items.map((c) => (c.id === id ? fn(c) : c)) }))
export const updateMany = (ids, fn) => patch((s) => ({ items: s.items.map((c) => (ids.includes(c.id) ? fn(c) : c)) }))
export const removeComments = (ids) => patch((s) => ({ items: s.items.filter((c) => !ids.includes(c.id)) }))
export const setRules = (fn) => patch((s) => ({ rules: typeof fn === 'function' ? fn(s.rules) : fn }))
export const addAuthorNote = (author, text) => patch((s) => ({ notes: { ...s.notes, [author]: [...(s.notes[author] ?? []), { by: ME, text, at: 'Just now' }] } }))

/* ---------- actions shared by the comment view, the post view and bulk actions ---------- */
export const assignTo = (c, name) => ({ ...c, assignee: name, replies: [...c.replies, event('assign', name ? `Assigned to ${name} by ${ME}` : `Unassigned by ${ME}`)] })
export const toggleLabel = (c, id) => ({ ...c, labels: c.labels.includes(id) ? c.labels.filter((l) => l !== id) : [...c.labels, id] })
export const addLabel = (c, id) => (c.labels.includes(id) ? c : { ...c, labels: [...c.labels, id] })
export const setStatus = (c, status) => ({ ...c, status })
export const setHidden = (c, hidden) => ({ ...c, hidden, autoHidden: null })

/** Reply to a comment. mode: public | private | note. A private reply opens a real conversation in the inbox. */
export function sendReply(id, mode, body) {
  const c = commentsStore.get().items.find((x) => x.id === id)
  if (!c || !body) return
  if (mode === 'note') return updateComment(id, (x) => ({ ...x, replies: [...x.replies, { note: true, agent: ME, text: body, at: 'Just now' }] }))
  const post = POSTS[c.post]
  const net = NETWORKS[post.platform]
  const to = mode === 'private' && net.dmChannel ? addThread({
    id: `cmt-${c.id}`, name: c.author, product: post.product, tag: 'visitor', channel: net.dmChannel, snippet: body, online: false,
    contact: { handle: c.handle ?? c.author, avatarName: c.author, tags: { [post.product]: ['visitor'] }, confidence: { level: 'Probable', how: `${net.label} profile` }, visitor: { pages: [], source: `${net.label} ${post.kind} comment`, ipCompany: '' } },
    messages: [
      { k: 'sys', vis: 'agent', icon: 'megaphone', text: `Started from a ${net.label} ${post.kind} comment: "${c.text}"`, at: 'Just now' },
      { k: 'out', by: ME, text: body, at: 'Just now' },
    ],
  }) : null
  updateComment(id, (x) => ({
    ...x, status: 'done', unread: false,
    replies: [...x.replies, { by: post.page, agent: ME, text: body, at: 'Just now', private: mode === 'private', to }],
  }))
}

const SLA = { Urgent: '30m', High: '1h' }
/** Build a request from a comment and return the comment with the link to it. by: who or which rule created it. */
function withRequest(c, { subject, priority = 'Normal', by }) {
  const post = POSTS[c.post]
  const net = NETWORKS[post.platform]
  const r = addRequest({
    subject, product: PRODUCTS.find((p) => p.id === post.product)?.name ?? post.page, priority, assignee: c.assignee ?? ME,
    source: `${net.label} comment`, category: 'General', tags: c.labels.slice(0, 2), isNew: true,
    contact: { name: c.author, email: c.handle?.startsWith('@') ? c.handle : '', company: '', country: '', tag: 'visitor' },
    sla: { label: SLA[priority] ?? '4h', kind: 'Resolution' },
  })
  return { ...c, request: r.id, replies: [...c.replies, event('request', `Request #${r.id} created by ${by}: ${subject}`, { link: { to: `/tickets/all-open?id=${r.id}`, label: 'Open request' } })] }
}
export const defaultSubject = (c) => (c.text.length > 70 ? `${c.text.slice(0, 70)}…` : c.text)
export function createRequestFrom(id, fields) {
  let made = null
  updateComment(id, (c) => { const next = withRequest(c, { ...fields, by: ME }); made = next.request; return next })
  return made
}

/* ---------- moderation rules ---------- */
const LINK = /(https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(com|net|org|io|co|shop|ly|example)\b/i
const EMOJI_ONLY = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}️‍\s]+$/u
const MENTION = /(^|\s)@[\w.-]+/
const terms = (value) => value.split(',').map((w) => w.trim().toLowerCase()).filter(Boolean)

export function ruleMatches(rule, c) {
  const text = c.text.toLowerCase()
  const { type, value } = rule.when
  if (type === 'keyword') return terms(value).some((w) => text.includes(w))
  if (type === 'link') return LINK.test(c.text)
  if (type === 'emoji') return EMOJI_ONLY.test(c.text.trim())
  if (type === 'mention') return terms(value).length ? terms(value).some((w) => text.includes(w)) : MENTION.test(c.text)
  return false
}
export const ruleValid = (r) => !!r.name.trim() && (r.when.type !== 'keyword' || terms(r.when.value).length > 0)
  && (r.then.hide || !!r.then.label || !!r.then.assign || r.then.request)

export const WHEN_LABEL = { keyword: 'Contains a keyword', link: 'Contains a link', emoji: 'Is only emoji', mention: 'Mentions an account' }
export function ruleSummary(r) {
  const when = r.when.type === 'keyword' ? `Keyword: ${terms(r.when.value).join(', ')}`
    : r.when.type === 'mention' ? (terms(r.when.value).length ? `Mentions ${terms(r.when.value).join(', ')}` : 'Mentions any account')
      : WHEN_LABEL[r.when.type]
  const then = [r.then.hide && 'hide', r.then.label && `label ${labelName(r.then.label)}`, r.then.assign && `assign to ${r.then.assign}`, r.then.request && 'turn into a request'].filter(Boolean)
  return `${when} · ${then.join(', ') || 'no action'}`
}

/** Run every active rule on a comment (used for comments as they arrive). */
export function applyRules(c, rules) {
  return rules.filter((r) => r.on && ruleMatches(r, c)).reduce((x, r) => {
    const done = []
    let next = x
    if (r.then.hide && !next.hidden) { next = { ...next, hidden: true, autoHidden: r.name }; done.push('hidden from public') }
    if (r.then.label && !next.labels.includes(r.then.label)) { next = addLabel(next, r.then.label); done.push(`labelled ${labelName(r.then.label)}`) }
    if (r.then.assign && next.assignee !== r.then.assign) { next = { ...next, assignee: r.then.assign }; done.push(`assigned to ${r.then.assign}`) }
    if (done.length) next = { ...next, replies: [...next.replies, event('rule', `Rule "${r.name}": ${done.join(', ')}`)] }
    if (r.then.request && !next.request) next = withRequest(next, { subject: defaultSubject(next), by: `rule "${r.name}"` })
    return next
  }, c)
}

/** Add a comment that just arrived, after the moderation rules ran on it. Returns it. */
export function receiveComment(raw) {
  const s = commentsStore.get()
  if (s.items.some((c) => c.id === raw.id)) return null
  const c = applyRules(structuredClone(raw), s.rules)
  patch((st) => ({ items: [c, ...st.items], arrived: true }))
  return c
}
