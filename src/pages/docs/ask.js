// Docs › Ask AI: answers from the team's own pages (Slite Ask, Notion Q&A). Verified pages rank first and can be
// the only source. Every answer lists the pages it came from. Callers take AI credits first (runAi).
import { verifyStatus } from './store'

const STOP = new Set(['what', 'when', 'where', 'which', 'who', 'whom', 'how', 'the', 'and', 'for', 'are', 'can', 'does', 'did', 'with', 'that', 'this', 'there', 'our', 'your', 'about', 'have', 'from', 'into', 'need', 'needs', 'should', 'would', 'page', 'pages', 'doc', 'docs'])
const words = (s) => (s.toLowerCase().match(/[a-z0-9$#,-]+/g) ?? []).map((w) => w.replace(/[,-]+$/, '')).filter((w) => w.length > 2 && !STOP.has(w))
const RANK = { verified: 2, due: 1, null: 1, expired: 0 }

/** The readable text of a page, one passage per paragraph, list item, table row or action item. */
export function passages(doc) {
  return doc.blocks.flatMap((b) => {
    if (['p', 'callout'].includes(b.t)) return b.text ? [b.text] : []
    if (['ul', 'ol'].includes(b.t)) return b.items
    if (b.t === 'table') return b.rows.map((r) => r.map((c, i) => `${b.cols[i]}: ${c}`).join(', '))
    if (b.t === 'todos') return b.items.map((it) => `${it.text} (${it.who}${it.due ? `, due ${it.due}` : ''})`)
    if (b.t === 'links') return b.items.map((l) => l.label)
    return []
  }).filter(Boolean)
}

/** Pages the viewer (Rafi Hasan) may read: no templates, no one else's private pages. */
export const readable = (docs) => docs.filter((d) => d.space !== 'templates' && (d.perm !== 'private' || d.owner === 'Rafi Hasan'))

/** { text, sources: [doc] } for a question across pages. */
export function answerDocs(docs, question, { verifiedOnly } = {}) {
  const pool = readable(docs).filter((d) => !verifiedOnly || verifyStatus(d) === 'verified')
  const terms = words(question)
  if (!terms.length) return { text: 'Ask a question with a few key words, e.g. "Who approves large refunds?"', sources: [] }
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const at = terms.map((t) => [new RegExp(`(^|[^a-z0-9])${esc(t)}`), new RegExp(`(^|[^a-z0-9])${esc(t.slice(0, 5))}`)])
  const scored = pool.flatMap((d) => passages(d).map((text) => {
    const low = text.toLowerCase()
    const score = at.reduce((n, [full, stem]) => n + (full.test(low) ? 2 : stem.test(low) ? 1 : 0), 0) + (d.title.toLowerCase().split(' ').some((w) => terms.includes(w)) ? 1 : 0)
    return { d, text, score, rank: RANK[verifyStatus(d)] }
  })).filter((h) => h.score > 1).sort((a, b) => b.score - a.score || b.rank - a.rank)
  const hits = scored.filter((h) => h.score >= (scored[0]?.score ?? 0) / 2).slice(0, 3)
  if (!hits.length) return { text: `No ${verifiedOnly ? 'verified ' : ''}team page answers that.${verifiedOnly ? ' Turn off "Only verified pages" to search everything.' : ''}`, sources: [] }
  const sources = [...new Set(hits.map((h) => h.d))].sort((a, b) => RANK[verifyStatus(b)] - RANK[verifyStatus(a)])
  return { text: hits.map((h) => (/[.!?)]$/.test(h.text) ? h.text : `${h.text}.`)).join(' '), sources }
}

export function summarize(doc) {
  const intro = doc.blocks.find((b) => b.t === 'p' || b.t === 'callout')?.text
  const heads = doc.blocks.filter((b) => b.t === 'h2').map((b) => b.text)
  const todos = doc.blocks.filter((b) => b.t === 'todos').flatMap((b) => b.items)
  return [intro || `${doc.title} has no introduction yet.`, heads.length ? `It covers ${heads.join(', ').toLowerCase()}.` : '',
    todos.length ? `${todos.filter((t) => !t.done).length} of ${todos.length} action items are open.` : ''].filter(Boolean).join(' ')
}

export function actionItems(doc) {
  const todos = doc.blocks.filter((b) => b.t === 'todos').flatMap((b) => b.items)
  if (!todos.length) return 'No action items in this page.'
  return todos.map((t) => `${t.done ? 'Done: ' : ''}${t.text} (${t.who || 'unassigned'}${t.due ? `, due ${t.due}` : ''})`).join('\n')
}
