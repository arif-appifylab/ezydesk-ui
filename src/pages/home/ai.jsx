// Home's AI features (Plan my day, Focus on these 3) run on EzyDesk's built-in AI: workspace AI credits or the
// workspace's own API key. <AiSource /> is the short source line under them; runAi() spends a credit first.
import { Link } from 'react-router-dom'
import { useAi, aiSourceLine, spendCredits, AI_SETTINGS_HREF, ADD_CREDITS_HREF, OUT_OF_CREDITS, aiFeatureOn } from '../../data/aiCredits'

export function AiSource({ className = '' }) {
  const [ai] = useAi()
  return <div className={`xs muted ${className}`}>{aiSourceLine(ai)} · <Link to={AI_SETTINGS_HREF}>AI settings</Link></div>
}

/** Spend one credit for a planning action. Returns false (nothing should run) when credits ran out. */
export const runAi = (n = 1) => spendCredits(n, 'Internal agents')
/** Planning is off when the workspace turned off internal agents in AI › Connections. */
export const planningOn = () => aiFeatureOn('agents')

export function AiOut({ className = '' }) {
  return (
    <div className={`vela-alert vela-alert--warning ${className}`} role="status">
      <div className="small">{OUT_OF_CREDITS}. <Link to={ADD_CREDITS_HREF}>Add credits</Link> or switch to your own API key.</div>
    </div>
  )
}
