// How EzyDesk's built-in AI is paid for. Every workspace gets AI credits included in its plan each month,
// can add more, or can switch to its own API key (Anthropic or OpenAI). Personal AI apps (Claude, Codex)
// connected through the EzyDesk MCP server are separate: they run on the person's own subscription and
// do not power anything inside EzyDesk's own screens.
//
// One credit = one AI action (a reply draft, a summary, an agent step, an Ask AI answer…).
// Owner: the AI agent (src/pages/ai). Everyone else only imports.
//
// Usage in another area:
//   const [ai] = useAi()
//   <span className="ez-meta">{aiSourceLine(ai)}</span> <a href={`#${AI_SETTINGS_HREF}`}>AI settings</a>
//   if (!spendCredits(1, 'Reply drafts and rewrites')) { toast(OUT_OF_CREDITS, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) }); return }
//   if (!aiFeatureOn('drafts')) … (the switches on AI › Connections)
import { useStore } from '../pages/settings/toast'
import { sharedStore } from './shared'

/** Credit packs a workspace owner or admin can buy (mock prices, USD). */
export const CREDIT_PACKS = [
  { credits: 500, price: 10 },
  { credits: 1000, price: 20 },
  { credits: 5000, price: 80 },
]

/** The AI features a workspace can turn off. Ids are stable: other areas can check them with aiFeatureOn(id). */
export const AI_FEATURES = [
  { id: 'customer', label: 'Customer AI agent answers in chat and the widget' },
  { id: 'drafts', label: 'Reply drafts and rewrites in Conversations' },
  { id: 'summaries', label: 'Summaries and shift handovers' },
  { id: 'agents', label: 'Internal agents (triage, backlog, CRM…)' },
  { id: 'ask', label: 'Ask AI in the top bar' },
  { id: 'qa', label: 'QA review of AI conversations' },
]

export const aiStore = sharedStore('ai-credits', {
  source: 'credits', // 'credits' | 'own-key'
  included: 3000, // credits included in the plan each month
  added: 1000, // extra credits bought this month
  used: 2140, // used this month
  resetsOn: 'Tue 1 Dec',
  cap: 3800, // monthly cap in credits: AI stops when `used` reaches it; null = no cap
  ownKey: { provider: 'Anthropic', tail: '4f2a', addedBy: 'Arif Sarkar', addedOn: '2 Oct' }, // null when removed
  features: { customer: true, drafts: true, summaries: true, agents: true, ask: true, qa: true },
  purchases: [{ id: 'pu1', credits: 1000, price: 20, by: 'Arif Sarkar', on: '9 Nov', invoice: 'INV-1205' }], // Settings › Plan & billing lists them as invoices
  // Where the credits went this month (adds up to `used`).
  byFeature: [
    ['Customer AI agent', 980], ['Internal agents', 640], ['Reply drafts and rewrites', 220],
    ['Summaries and handover', 180], ['Ask AI', 120],
  ],
})

export const useAi = () => useStore(aiStore)
export const getAi = () => aiStore.get()
export const creditsTotal = (a = aiStore.get()) => a.included + a.added
export const creditsLeft = (a = aiStore.get()) => Math.max(0, a.included + a.added - a.used)
/** Credits that can still be used before the balance or the cap stops AI. */
export const creditsUsable = (a = aiStore.get()) => Math.max(0, Math.min(creditsLeft(a), a.cap ? a.cap - a.used : Infinity))
const fmt = (n) => n.toLocaleString('en-US')
/** The short line shown under AI features, e.g. "Uses your workspace AI credits · 1,860 left". */
export const aiSourceLine = (a = aiStore.get()) => (a.source === 'own-key' && a.ownKey
  ? `Uses your ${a.ownKey.provider} API key`
  : `Uses your workspace AI credits · ${fmt(creditsLeft(a))} left`)
/** Shown instead of running an AI action when spendCredits() returns false. */
export const OUT_OF_CREDITS = 'Out of AI credits'
export const AI_SETTINGS_HREF = '/ai/connections'
/** Opens AI › Connections with the Add credits dialog open. */
export const ADD_CREDITS_HREF = '/ai/connections?credits=add'

/** Is this AI feature turned on in AI › Connections? Unknown ids count as on. */
export const aiFeatureOn = (id, a = aiStore.get()) => a.features?.[id] !== false

/**
 * Take credits for one AI action. Returns false (and changes nothing) when the cap or the balance is reached.
 * feature: optional label from `byFeature` (e.g. 'Ask AI') so "Where credits went" stays right.
 */
export function spendCredits(n = 1, feature) {
  const a = aiStore.get()
  if (a.source === 'own-key' && a.ownKey) return true
  if (creditsLeft(a) < n || (a.cap && a.used + n > a.cap)) return false
  const label = a.byFeature.some(([f]) => f === feature) ? feature : 'Other AI actions'
  const byFeature = a.byFeature.some(([f]) => f === label)
    ? a.byFeature.map(([f, v]) => [f, f === label ? v + n : v])
    : [...a.byFeature, [label, n]]
  aiStore.set({ ...a, used: a.used + n, byFeature })
  return true
}

/* ---- Changes made from AI › Connections (owner or admin) ---- */
export const addCredits = (credits, price, by = 'Rafi Hasan') => aiStore.set((a) => ({
  ...a, added: a.added + credits, purchases: [{ id: `pu${Date.now()}`, credits, price, by, on: '17 Nov', invoice: `INV-${1220 + a.purchases.length}` }, ...a.purchases],
}))
export const setAiSource = (source) => aiStore.set((a) => ({ ...a, source: source === 'own-key' && !a.ownKey ? 'credits' : source }))
export const setOwnKey = (provider, key, by = 'Rafi Hasan') => aiStore.set((a) => ({
  ...a, source: 'own-key', ownKey: { provider, tail: key.trim().slice(-4), addedBy: by, addedOn: '17 Nov' },
}))
/** Removing the key always switches back to credits. */
export const removeOwnKey = () => aiStore.set((a) => ({ ...a, source: 'credits', ownKey: null }))
export const setCreditCap = (cap) => aiStore.set((a) => ({ ...a, cap: cap ? Math.max(0, Math.round(cap)) : null }))
export const setAiFeature = (id, on) => aiStore.set((a) => ({ ...a, features: { ...a.features, [id]: on } }))
