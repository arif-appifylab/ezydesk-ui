// Team's AI features run on EzyDesk's built-in AI (workspace AI credits or the workspace's own API key).
// <AiSource />: the short source line under an AI feature. useRunAi(feature): spend a credit before an AI action.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAi, aiSourceLine, spendCredits, AI_SETTINGS_HREF, ADD_CREDITS_HREF, OUT_OF_CREDITS } from '../../data/aiCredits'
import { Alert } from '../../components/ui'

export function AiSource({ className = '' }) {
  const [ai] = useAi()
  return (
    <div className={`xs muted ${className}`}>
      {aiSourceLine(ai)} · <Link to={AI_SETTINGS_HREF} className="team-idlink">AI settings</Link>
    </div>
  )
}

/**
 * const [run, out] = useRunAi('Summaries and handover'); run(() => doIt(), credits)
 * → false (and nothing runs) when credits ran out. `feature` is the AI › Connections usage row it counts under.
 */
export function useRunAi(feature) {
  const [out, setOut] = useState(false)
  const run = (fn, n = 1) => {
    if (!spendCredits(n, feature)) { setOut(true); return false }
    setOut(false); fn?.(); return true
  }
  return [run, out, () => setOut(false)]
}

export function AiOut({ show, className = '' }) {
  if (!show) return null
  return (
    <Alert tone="warning" className={className}>
      {OUT_OF_CREDITS}. <Link to={ADD_CREDITS_HREF} className="team-idlink">Add credits</Link> or switch to your own API key to run this.
    </Alert>
  )
}
