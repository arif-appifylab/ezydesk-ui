// State of the AI section that survives page changes: agents, approval queue, action log, MCP access, QA.
// Deep links read by these pages:
//   /ai/agents?agent=<id or name>      opens that agent's drawer (e.g. ?agent=g0 for the Customer AI agent)
//   /ai/approvals?item=<id>            selects that approval;  ?agent=<name> filters the queue to one agent
//   /ai/log?entry=<id>                 opens that log entry;   ?tab=qa opens QA review
//   /ai/connections?credits=add        opens the Add credits dialog
import { createStore, useStore } from '../settings/toast'
import { accessStore as membersStore } from '../settings/stores'
import { AGENTS, APPROVALS, LOG, ACCESS, QA_REVIEWS } from './data'

export const ME = 'Rafi Hasan'

export const agentsStore = createStore(AGENTS)
export const queueStore = createStore({ items: APPROVALS, done: [] })
export const logStore = createStore(LOG)
export const mcpStore = createStore({ access: ACCESS, apps: { Claude: true, Codex: false } })
export const qaStore = createStore({ reviews: QA_REVIEWS, reviewed: [], every: true })

export const useAgents = () => useStore(agentsStore)
export const useQueue = () => useStore(queueStore)
export const useLog = () => useStore(logStore)
export const useMcp = () => useStore(mcpStore)
export const useQa = () => useStore(qaStore)

export const findAgent = (key) => agentsStore.get().find((a) => a.id === key || a.name.toLowerCase() === String(key).toLowerCase())
/** Agents that can be delegated cards and requests ("Can be delegated work" on, agent on). The person who delegates stays the owner. */
export const delegatableAgents = (list = agentsStore.get()) => list.filter((a) => a.on && a.kind === 'internal' && a.assignable)
export const useDelegatableAgents = () => delegatableAgents(useStore(agentsStore)[0])
/** "Delegated to Triage agent · owner Rafi Hasan" */
export const delegateLine = (agent, owner) => `Delegated to ${agent} · owner ${owner}`
export const pendingFor = (name, items = queueStore.get().items) => items.filter((i) => i.agent === name).length

let seq = 100
/** Add a row at the top of the action log. Returns its id. */
export function addLog(row) {
  const id = `l${++seq}`
  logStore.set((l) => [{ id, day: 'today', at: '10:40', section: 'Conversations', before: '—', after: '—', credits: 0, ...row }, ...l])
  return id
}
export const patchLog = (id, patch) => logStore.set((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)))

/** The viewer's role and AI rights, from Settings › Members & roles. */
export function myAiRights() {
  const { members, roles } = membersStore.get()
  const role = members.find((m) => m.name === ME)?.role ?? 'Agent'
  const r = roles.find((x) => x.id === role || x.name === role)
  return { role, manage: ['Owner', 'Admin'].includes(role), approve: !!r?.ai?.approve, assign: !!r?.ai?.assign }
}
