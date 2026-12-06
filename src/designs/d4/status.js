// My status details and the workspace rules that tie status to routing (Slack / Intercom / Zendesk style).
// The status itself ('online' | 'away' | 'meeting' | 'dnd') stays in data/workspace presenceStore, so every
// existing reader keeps working. This store adds what goes with it:
//   reason      why I'm away ('Lunch', 'Break', 'Training'…), required when routing.requireReason is on
//   clearAt     'HH:MM' on the demo clock when the status goes back to Online, or null
//   clearLabel  what the person picked ('30 minutes', 'Today'…), for the menu
//   pause       true = no notifications until the status clears (Slack "pause notifications")
//   auto        true when the status was set by automatic away (inactivity), not by the person
// routingStore holds the workspace rules (Settings would own them in a real product; the profile menu shows them):
//   awayStopsAssign  people who are Away, In a meeting or Do not disturb get no new round-robin conversations or tasks
//   reassignAtShiftEnd  open conversations go back to the team when the owner's shift ends or they go Away
//   requireReason    Away needs a reason
//   autoAwayMins     minutes of inactivity before automatic away (0 = off)
import { createStore, useStore } from '../../pages/settings/toast'
import { presenceStore } from '../../data/workspace'
import { TEAM, ME } from '../../data/mock'
import { DEMO } from '../../data/clock'

export const AWAY_REASONS = ['Lunch', 'Break', 'Training', 'Coaching', 'Admin work']
export const CLEAR_AFTER = [['30 minutes', 30], ['1 hour', 60], ['2 hours', 120], ['Today', null], ["Don't clear", 0]]

export const statusStore = createStore({ reason: null, clearAt: null, clearLabel: "Don't clear", pause: false, auto: false })
export const useMyStatus = () => useStore(statusStore)[0]

export const routingStore = createStore({ awayStopsAssign: true, reassignAtShiftEnd: true, requireReason: true, autoAwayMins: 10 })
export const useRouting = () => useStore(routingStore)[0]

const pad = (n) => String(n).padStart(2, '0')
const hhmm = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`

/** Set my status in one go. opts: { reason, clear: label from CLEAR_AFTER, pause, auto }. */
export function setMyStatus(presence, opts = {}) {
  const row = CLEAR_AFTER.find(([l]) => l === opts.clear)
  const mins = row ? row[1] : 0
  const clearAt = presence === 'online' || !row || mins === 0 ? null : mins === null ? '17:00' : hhmm(DEMO.minutes + mins)
  presenceStore.set(presence)
  statusStore.set({
    reason: presence === 'away' ? opts.reason ?? null : null,
    clearAt,
    clearLabel: presence === 'online' ? "Don't clear" : opts.clear ?? "Don't clear",
    pause: presence !== 'online' && !!opts.pause,
    auto: !!opts.auto,
  })
}

/** A person's status: mine from the profile menu, everyone else's from the team list. */
export const statusOf = (name) => (name === ME.name ? presenceStore.get() : TEAM.find((p) => p.name === name)?.status ?? 'offline')

/** Can this person get new work by round robin right now? */
export function isAssignable(name) {
  const s = statusOf(name)
  if (s === 'offline') return false
  if (!routingStore.get().awayStopsAssign) return true
  return s === 'online'
}

/** One line for the menu: "Away · Lunch · until 11:10". */
export function statusLine(presence, st = statusStore.get()) {
  const label = { online: 'Online', away: 'Away', meeting: 'In a meeting', dnd: 'Do not disturb' }[presence] ?? presence
  return [label, st.reason, st.auto && 'automatic', st.clearAt && `until ${st.clearAt}`].filter(Boolean).join(' · ')
}
