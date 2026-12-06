// Automations state for the session: rules (edits, on/off, new rules, installed templates), runs and failures.
// Module-level stores, so everything survives leaving the page.
import { RULES, RUNS, FAILURES, DISCORD_NO_ACCESS, VERSIONS, CATEGORIES, usesAi } from './data'
import { createStore } from '../settings/toast'
import { addTask } from '../../data/tasks'
import { spendCredits } from '../../data/aiCredits'
import { teamsStore } from '../settings/catalog'
import { boardsStore } from '../projects/store'
import { chatAppsStore } from '../integrations/store'
import { isPrivateChannel, channelName } from '../integrations/data'
import { TEMPLATES as EMAIL_TEMPLATES } from '../crm/data'

export const rulesStore = createStore(RULES)
export const runsStore = createStore(RUNS)
// { [failure id]: { state: 'replayed' | 'dismissed', tries } } — a failure with no state still needs attention.
export const failStore = createStore({})

export const getRule = (id) => rulesStore.get().find((r) => r.id === id)
export const ruleName = (id) => getRule(id)?.name ?? 'Deleted rule'
export const patchRule = (id, patch) => rulesStore.set((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
export const addRule = (rule) => rulesStore.set((rs) => [rule, ...rs])
/** Remove a rule and return a function that puts it back in the same place. */
export function removeRule(id) {
  const before = rulesStore.get()
  rulesStore.set((rs) => rs.filter((r) => r.id !== id))
  return () => rulesStore.set(before)
}
/* ---------- versions (Zapier version rollback, Zendesk trigger revisions) ---------- */
/** Saved versions, newest first. The newest one is what the rule runs now; its steps are the rule's own. */
export const versionsOf = (rule) => rule.versions ?? VERSIONS[rule.id] ?? [{ v: 1, at: rule.runs ? 'Before this month' : 'Today 10:40', by: rule.owner, note: 'Created' }]
/** Save a rule and record a new version. `note` says what changed. */
export function saveRule(next, note = 'Edited') {
  const before = getRule(next.id)
  const versions = before ? versionsOf(before) : []
  const top = versions[0]
  const older = top ? [{ ...top, steps: top.steps ?? before.steps.map((s) => ({ ...s })) }, ...versions.slice(1)] : []
  patchRule(next.id, { ...next, versions: [{ v: (top?.v ?? 0) + 1, at: 'Today 10:40', by: 'Rafi Hasan', note }, ...older] })
}

/* ---------- categories and run order ---------- */
export const categoryOf = (r) => r.category ?? 'Routing'
export const categoriesOf = (rules) => [...new Set([...CATEGORIES, ...rules.map(categoryOf)])]
/** Move a rule one place up (-1) or down (+1) among the rules of its category. */
export function moveRule(id, dir) {
  rulesStore.set((rs) => {
    const r = rs.find((x) => x.id === id)
    const same = rs.filter((x) => categoryOf(x) === categoryOf(r))
    const j = same.indexOf(r) + dir
    if (j < 0 || j >= same.length) return rs
    const other = same[j]
    return rs.map((x) => (x.id === id ? other : x.id === other.id ? r : x))
  })
}

export function duplicateRule(id) {
  const r = getRule(id)
  if (!r) return null
  const copy = { ...r, id: `r${Date.now()}`, name: `${r.name} (copy)`, status: 'draft', runs: 0, last: '—', failing: false, tpl: undefined, versions: undefined, streak: 0, autoPaused: false, steps: r.steps.map((s) => ({ ...s })) }
  rulesStore.set((rs) => { const i = rs.findIndex((x) => x.id === id); return [...rs.slice(0, i + 1), copy, ...rs.slice(i + 1)] })
  return copy.id
}

/** Slack channels the EzyDesk app can post to: public ones, and private ones it was invited to. */
export const slackChannels = (all, joined = chatAppsStore.get().slack.joined) => all.filter((c) => !isPrivateChannel(c) || joined.includes(c) || joined.includes(channelName(c)))

/** Why a step cannot run right now, or null. Used by Test run and by Replay. */
export function stepProblem(step) {
  if (step.kind !== 'action') return null
  if (step.title === 'Send Discord message' && step.chat && DISCORD_NO_ACCESS.includes(step.chat.channel)) return `Discord returned 403: Missing access to ${step.chat.channel}`
  if (step.title === 'Send Slack message' && step.chat && isPrivateChannel(step.chat.channel) && !slackChannels([step.chat.channel]).length) return `Slack: the EzyDesk app is not in ${channelName(step.chat.channel)}`
  if ((step.title === 'Create card' || step.title === 'Move card') && step.card) {
    const board = boardsStore.get().boards.find((b) => b.id === step.card.board)
    if (!board) return 'The board no longer exists'
    if (!board.lists.some((l) => l.name === step.card.list && !l.archived)) return `Board "${board.name}" has no list named "${step.card.list}"`
  }
  if (step.title === 'Assign to team' && step.assign && !teamsStore.get().some((t) => t.name === step.assign.team)) return `Team "${step.assign.team}" does not exist`
  if (step.title === 'Send email' && step.email && step.email.template !== 'No template' && !EMAIL_TEMPLATES.some((t) => t.name === step.email.template)) return `Email template "${step.email.template}" does not exist`
  return null
}
export const ruleProblem = (rule) => { for (const s of rule?.steps ?? []) { const p = stepProblem(s); if (p) return { step: s, error: p } } return null }

export const openFailures = (state = failStore.get()) => FAILURES.filter((f) => !state[f.id]?.state)
/** A rule shows "Failing" while one of its failures still needs attention. */
function syncFailing(ruleId) {
  patchRule(ruleId, { failing: openFailures().some((f) => f.ruleId === ruleId) })
}
const nextRunId = () => `run-${Math.max(...runsStore.get().map((r) => parseInt(r.id.slice(4), 10) || 0)) + 1}`

// Step layout of each seeded rule when its failures happened. Replay is blocked once steps were added, removed or reordered
// (changing the failed step's own settings is the fix, so that is fine). Zapier blocks replay the same way.
const shape = (steps) => steps.map((s) => `${s.id}:${s.kind}`).join('|')
const SHAPE_AT_RUN = Object.fromEntries(RULES.map((r) => [r.id, shape(r.steps)]))
/** Id of the step a failure stopped at (from the rule as it was then). */
const failedStepId = (fail) => RULES.find((r) => r.id === fail.ruleId)?.steps.find((s) => s.title === fail.step)?.id
/** Why a failed run can no longer be replayed, or null. */
export function replayBlocked(fail) {
  const rule = getRule(fail.ruleId)
  if (!rule) return 'The rule was deleted.'
  if (SHAPE_AT_RUN[rule.id] && SHAPE_AT_RUN[rule.id] !== shape(rule.steps)) return 'Steps were added, removed or reordered since this run, so it cannot be replayed. The next event runs the new version.'
  if (!rule.steps.some((s) => s.id === failedStepId(fail))) return `The failed step "${fail.step}" is no longer in the rule.`
  return null
}

/** What the rule's error path did after a failed run, as one line (or null). */
function runErrorPath(rule, error) {
  if (rule.onError === 'task') {
    addTask({ title: `Fix automation: ${rule.name}`, assignee: rule.owner, source: 'Automations · failed run', note: error, href: '/automations/failures', priority: 'High' })
    return `Task added for ${rule.owner}`
  }
  if (rule.onError === 'notify') return `${rule.owner} was notified`
  if (rule.onError === 'slack') return 'Posted in #support on Slack'
  return null
}
/** A run failed again: count it, pause the rule after N in a row (Make), and run the error path. */
function recordFailure(rule, error) {
  const streak = (rule.streak ?? 0) + 1
  const pause = rule.pauseAfter && streak >= rule.pauseAfter && rule.status === 'active'
  patchRule(rule.id, { streak, ...(pause ? { status: 'paused', autoPaused: true } : {}) })
  return { paused: pause ? streak : 0, errorPath: runErrorPath(rule, error) }
}

/**
 * Replay a failed run with the rule as it is now. `from: 'failed'` (default) runs only the failed step and what comes after it;
 * `from: 'start'` runs every step again. It fails again while the cause is still there.
 * Returns { ok, runId?, error?, paused?, errorPath? }.
 */
export function replayRun(runId, { from = 'failed' } = {}) {
  const run = runsStore.get().find((r) => r.id === runId)
  if (!run) return { ok: false, error: 'Run not found' }
  const rule = getRule(run.ruleId)
  const fail = FAILURES.find((f) => f.run === runId)
  if (!rule) return { ok: false, error: 'The rule was deleted' }
  const blocked = fail && replayBlocked(fail)
  if (blocked) return { ok: false, error: blocked, blocked: true }
  const failedAt = fail ? rule.steps.findIndex((s) => s.id === failedStepId(fail)) : 0
  const steps = from === 'failed' && failedAt > 0 ? rule.steps.slice(failedAt) : rule.steps
  const problem = ruleProblem({ steps })
  if (problem) {
    if (fail) failStore.set((s) => ({ ...s, [fail.id]: { ...s[fail.id], tries: (s[fail.id]?.tries ?? fail.tries) + 1 } }))
    return { ok: false, error: problem.error, ...recordFailure(rule, problem.error) }
  }
  const ai = steps.filter(usesAi).length
  if (ai && !spendCredits(ai)) return { ok: false, error: 'Out of AI credits', credits: true }
  const id = nextRunId()
  runsStore.set((rs) => [{ ...run, id, status: 'ok', at: 'Today 10:40', dur: '1.0s', replayOf: run.id, replayFrom: from === 'failed' && failedAt > 0 ? rule.steps[failedAt].title : undefined }, ...rs])
  if (fail) { failStore.set((s) => ({ ...s, [fail.id]: { ...s[fail.id], state: 'replayed' } })); syncFailing(fail.ruleId) }
  patchRule(rule.id, { last: 'Today 10:40', runs: rule.runs + 1, streak: 0 })
  return { ok: true, runId: id }
}

/** Approve or decline a run that waits on an approval step. Returns the undo. */
export function decideApproval(runId, approved) {
  const before = runsStore.get()
  runsStore.set((rs) => rs.map((r) => (r.id === runId ? { ...r, approval: approved ? 'approved' : 'declined', status: approved ? 'ok' : 'skipped', dur: approved ? '20m 4s' : '20m 1s' } : r)))
  return () => runsStore.set(before)
}

/** Dismiss a failure without replaying it. Returns the undo. */
export function dismissFailure(id) {
  const fail = FAILURES.find((f) => f.id === id)
  const before = failStore.get()
  failStore.set((s) => ({ ...s, [id]: { ...s[id], state: 'dismissed' } }))
  syncFailing(fail.ruleId)
  return () => { failStore.set(before); syncFailing(fail.ruleId) }
}
