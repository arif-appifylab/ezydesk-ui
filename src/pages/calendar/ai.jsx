// EzyDesk's built-in AI in Calendar, Recordings, the meeting room and Docs. Every AI action takes workspace
// AI credits (or runs on the workspace's own Anthropic or OpenAI key, see AI › Connections). A person's own
// Claude or Codex app connected through MCP is separate and powers nothing on these screens.
import { Sparkles } from 'lucide-react'
import { useAi, aiSourceLine, spendCredits, AI_SETTINGS_HREF } from '../../data/aiCredits'
import { toast } from '../settings/toast'

const settingsUrl = () => `${window.location.href.split('#')[0]}#${AI_SETTINGS_HREF}`
const openSettings = (newTab) => (newTab ? window.open(settingsUrl(), '_blank', 'noopener') : (window.location.hash = AI_SETTINGS_HREF))

/** "Out of AI credits", with a way to add more. */
export const outOfCredits = (newTab) => toast('Out of AI credits', { label: 'Add credits', onClick: () => openSettings(newTab) })

/**
 * Run one AI action. Takes `n` credits first; when the balance or the monthly cap is reached it shows
 * "Out of AI credits" and does not run. Returns true when it ran.
 */
export function runAi(fn, { n = 1, newTab } = {}) {
  if (!spendCredits(n)) { outOfCredits(newTab); return false }
  fn?.()
  return true
}

/** The short source line under an AI feature: "Uses your workspace AI credits · 1,860 left · AI settings". */
export function AiSource({ newTab, style }) {
  const [ai] = useAi()
  return (
    <div className="row wrap xs muted" style={{ gap: 'var(--space-1-5)', ...style }}>
      <Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />
      <span>{aiSourceLine(ai)}</span>
      <span aria-hidden="true">·</span>
      <a className="vela-btn vela-btn--link xs" href={`#${AI_SETTINGS_HREF}`} target={newTab ? '_blank' : undefined} rel={newTab ? 'noreferrer' : undefined}>AI settings</a>
    </div>
  )
}
