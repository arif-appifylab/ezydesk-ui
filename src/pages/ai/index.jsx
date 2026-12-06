import Agents from './Agents'
import Approvals from './Approvals'
import ActionLog from './ActionLog'
import Connections from './Connections'
import './ai.css'

// AI section: Agents, Approval queue, Action log (with QA review) and Connections (AI credits, own API key, MCP).
export default function Page({ page }) {
  if (page === 'agents') return <Agents />
  if (page === 'approvals') return <Approvals />
  if (page === 'log') return <ActionLog />
  return <Connections />
}
