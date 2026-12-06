// Answers questions about meetings from their transcripts, summaries and action items (Ask Fathom, Zoom AI
// Companion questions). Used by Recordings › Ask and by the meeting room during a call. Every answer points
// at the moments it came from: { rec, at: 'mm:ss', who, line }.
// Callers take AI credits first (runAi in ./ai.jsx).

const STOP = new Set(['the', 'and', 'for', 'are', 'you', 'can', 'how', 'who', 'why', 'any', 'all', 'customer', 'customers', 'client', 'ask', 'asked', 'what', 'when', 'where', 'which', 'with', 'that', 'this', 'there', 'they', 'their', 'about', 'have', 'does', 'did', 'from', 'were', 'will', 'would', 'should', 'could', 'into', 'your', 'ours', 'anyone', 'meeting', 'meetings', 'call', 'calls', 'said', 'say', 'tell', 'talk', 'talked'])
const words = (s) => (s.toLowerCase().match(/[a-z0-9$#]+/g) ?? []).filter((w) => w.length > 2 && !STOP.has(w))

export const PRESETS = ['Catch me up', 'What are the action items?', 'What did the customer ask for?']

/** Transcript lines as [at, who, text] whatever order the source keeps them in. */
const linesOf = (r) => (r.transcript ?? []).map((l) => (/^\d/.test(l[0]) ? l : [l[1].length > 5 ? l[1].slice(3) : l[1], l[0], l[2]]))

/**
 * recs: recordings in scope (one when asking about a single meeting). staff: names of the Acme team.
 * Returns { text, refs: [{ rec, at, who, line }] }.
 */
export function answerFrom(recs, question, staff = []) {
  const q = question.trim().toLowerCase()
  if (!recs.length) return { text: 'There are no recorded meetings to search yet.', refs: [] }
  if (/catch me up|summar|recap/.test(q)) {
    const list = recs.slice(0, 3)
    return {
      text: list.map((r) => (recs.length > 1 ? `${r.title}: ${r.summary || 'No summary yet.'}` : r.summary || 'Nothing has been said yet that changes the plan.')).join('\n\n'),
      refs: list.flatMap((r) => linesOf(r).slice(-1).map(([at, who, line]) => ({ rec: r, at, who, line }))),
    }
  }
  if (/action|to.?do|next step|follow/.test(q)) {
    const open = recs.flatMap((r) => (r.actions ?? []).filter((a) => !r.done?.[a.id]).map((a) => ({ r, a })))
    if (!open.length) return { text: 'No open action items.', refs: [] }
    return {
      text: open.slice(0, 6).map(({ r, a }) => `${a.text} (${a.owner}, ${a.due})${recs.length > 1 ? ` · ${r.title}` : ''}`).join('\n'),
      refs: open.filter(({ a }) => a.at).slice(0, 3).map(({ r, a }) => ({ rec: r, at: a.at, who: a.owner, line: a.text })),
    }
  }
  const asksCustomer = /customer|client|they ask|asked for|want/.test(q)
  const terms = words(q)
  const hits = recs.flatMap((r) => linesOf(r).map(([at, who, line]) => {
    const text = line.toLowerCase()
    let score = terms.reduce((n, t) => n + (text.includes(t) ? 2 : 0), 0)
    if (asksCustomer) score = staff.includes(who) ? 0 : score + (/\?|need|want|require|ask/.test(text) ? 2 : 1)
    return { rec: r, at, who, line, score }
  })).filter((h) => h.score > 0).sort((a, b) => b.score - a.score).slice(0, 3)
  if (!hits.length) return { text: `Nothing in ${recs.length > 1 ? 'these meetings' : 'this meeting'} mentions that. Try other words.`, refs: [] }
  return {
    text: hits.map((h) => `${h.who}: "${h.line}"`).join('\n'),
    refs: hits.map(({ score: _s, ...h }) => h),
  }
}

// Topic trackers (Fireflies): keywords counted across meetings. Reports › Meetings can read topicCounts().
export const TOPICS = { Pricing: /pric|seats?\b|business plan|\$\d/i, SSO: /\bsso\b|okta|saml/i, Refunds: /refund|invoice|charged|proration/i, Exports: /export|csv/i, Security: /security|audit log|permission/i, Onboarding: /onboard|import/i }
const textOfRec = (r) => [r.summary, ...(r.decisions ?? []), ...(r.transcript ?? []).map((l) => l[2])].join(' ')
/** Topics a meeting touched. */
export const topicsOf = (r) => Object.keys(TOPICS).filter((t) => TOPICS[t].test(textOfRec(r)))
/** { topic: number of meetings that mention it } across recordings. */
export const topicCounts = (recs) => Object.fromEntries(Object.keys(TOPICS).map((t) => [t, recs.filter((r) => TOPICS[t].test(textOfRec(r))).length]))
