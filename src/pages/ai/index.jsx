import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, KeyRound, Search, Undo2, ExternalLink, Download } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, Table, Input, Select, Switch, Segmented, Modal, Drawer, Field, Checkbox, Avatar, Progress, Dot,
} from '../../components/ui'
import { MCP_URL, TOOL_GROUPS, ACCESS, POWERS, LOG } from './data'
import { AppTile, AgentIcon, CopyBtn } from './shared'
import Agents from './Agents'
import Approvals from './Approvals'
import { toast } from '../settings/toast'
import './ai.css'

export default function Page({ page }) {
  if (page === 'agents') return <Agents />
  if (page === 'approvals') return <Approvals />
  if (page === 'log') return <ActionLog />
  return <Connections />
}

/* ---------------- Connections ---------------- */
const CLIENT_STEPS = {
  Claude: ['Open Claude → Settings → Connectors.', 'Choose Add custom connector and paste the EzyDesk MCP server URL.', 'Sign in to EzyDesk and approve the sections it can use.'],
  'Codex / ChatGPT': ['Open Codex → Settings → MCP servers (or ChatGPT → Settings → Connectors).', 'Add a server and paste the EzyDesk MCP server URL.', 'Sign in to EzyDesk and approve the sections it can use.'],
}

function Connections() {
  const [apps, setApps] = useState({ Claude: true, 'Codex / ChatGPT': false })
  const [connect, setConnect] = useState(null)
  const [access, setAccess] = useState(ACCESS)
  const [newOpen, setNewOpen] = useState(false)
  const [keyOpen, setKeyOpen] = useState(false)
  const [provider, setProvider] = useState('Anthropic')
  const [keyTail, setKeyTail] = useState('4f2a')
  const [draftProvider, setDraftProvider] = useState('Anthropic')
  const [draftKey, setDraftKey] = useState('')

  return (
    <div>
      <PageHeader title="Connections" subtitle="EzyDesk has no built-in AI. Connect your own AI app, or add an org API key for work that runs on its own."
        actions={<Button variant="primary" icon={Plus} onClick={() => setNewOpen(true)}>New MCP access</Button>} />

      <div className="grid g21">
        <div className="stack">
          <Panel title="Your AI apps" pad={false}>
            {Object.keys(apps).map((n) => (
              <div key={n} className="list-item">
                <AppTile name={n} />
                <div className="li-main">
                  <div className="li-title">{n}</div>
                  <div className="li-sub">{apps[n] ? 'Your subscription · last used 12 min ago' : 'Use EzyDesk from your own Codex or ChatGPT subscription'}</div>
                </div>
                {apps[n]
                  ? <><Chip tone="ok">Connected</Chip><Button size="sm" variant="ghost" onClick={() => { setApps((a) => ({ ...a, [n]: false })); toast(`${n} disconnected from EzyDesk MCP`) }}>Disconnect</Button></>
                  : <Button size="sm" onClick={() => setConnect(n)}>Connect</Button>}
              </div>
            ))}
            <div className="list-item small muted">Also works with Cursor and any other MCP client. Changes use your own EzyDesk permissions and are logged.</div>
          </Panel>

          <Panel title="MCP access" pad={false} actions={<span className="ez-meta"><span className="ez-mono">{access.length}</span> active</span>}>
            <Table rows={access} columns={[
              { key: 'name', label: 'Name', render: (r) => (
                <div className="row"><Avatar name={r.who === 'Org' ? 'Acme Inc' : r.who} size={24} /><div style={{ minWidth: 0 }}><div className="ez-row-title">{r.name}</div><div className="ez-meta">{r.client}</div></div></div>) },
              { key: 'type', label: 'Type', render: (r) => <Chip tone={r.type === 'Org' ? 'acc' : undefined}>{r.type}</Chip> },
              { key: 'sections', label: 'Sections', render: (r) => <span className="small muted">{r.sections}</span> },
              { key: 'perms', label: 'Can', render: (r) => <span className="small">{r.perms.join(' · ')}</span> },
              { key: 'last', label: 'Last used', render: (r) => <span className="ez-mono ai-time">{r.last}</span> },
              { key: 'x', label: '', align: 'right', render: (r) => <Button size="sm" variant="ghost" className="danger" onClick={() => { setAccess((a) => a.filter((x) => x.id !== r.id)); toast(`Access revoked: ${r.name}`) }}>Revoke</Button> },
            ]} />
          </Panel>
        </div>

        <div className="stack">
          <Panel title="EzyDesk MCP server" actions={<Chip tone="ok"><Dot tone="ok" /> Online</Chip>}>
            <div className="stack sm">
              <span className="ez-overline">Server URL</span>
              <div className="row"><code className="ai-code grow truncate">{MCP_URL}</code><CopyBtn text={MCP_URL} /></div>
              <p className="small muted"><span className="ez-mono">{TOOL_GROUPS.reduce((n, g) => n + g.tools.length, 0)}</span> tools across <span className="ez-mono">{TOOL_GROUPS.length}</span> sections. Agents and outside AI apps use the same server.</p>
              <p className="small muted">{TOOL_GROUPS.map((g, i) => <span key={g.id}>{i > 0 && ' · '}{g.label} <span className="ez-mono">{g.tools.length}</span></span>)}</p>
            </div>
          </Panel>

          <Panel title="Org API key" actions={<Button size="sm" variant="ghost" onClick={() => setKeyOpen(true)}>Replace</Button>}>
            <div className="stack">
              <div className="row">
                <span className="ai-keyicon"><KeyRound strokeWidth={1.8} aria-hidden="true" /></span>
                <div className="grow">
                  <div className="strong">{provider}</div>
                  <div className="ez-mono ai-time">{provider === 'Anthropic' ? 'sk-ant-' : 'sk-'}•••• •••• {keyTail}</div>
                </div>
                <Chip tone="ok">Active</Chip>
              </div>
              <p className="small muted">Added by Arif Sarkar on <span className="ez-mono">2 Oct</span>. Used only for work that runs without anyone's AI app open.</p>
              <div className="stack sm">
                {POWERS.map((p) => (
                  <div key={p.id} className="row between small"><span>{p.label}</span><Switch on={p.on} label={p.label} /></div>
                ))}
              </div>
              <div className="divider" style={{ margin: 0 }} />
              <div className="stack sm">
                <div className="row between small"><span>Usage this month</span><span className="muted ez-mono">18.2M of 40M tokens</span></div>
                <Progress value={46} />
                <span className="ez-meta">Cap set by the org. Background work pauses at the cap.</span>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      <Modal open={!!connect} onClose={() => setConnect(null)} title={`Connect ${connect}`}
        footer={<><Button onClick={() => setConnect(null)}>Cancel</Button><Button variant="primary" onClick={() => { setApps((a) => ({ ...a, [connect]: true })); setConnect(null) }}>I've added it</Button></>}>
        {connect && (
          <div className="stack">
            <ol className="ai-steps">{CLIENT_STEPS[connect].map((s) => <li key={s}>{s}</li>)}</ol>
            <div className="row"><code className="ai-code grow truncate">{MCP_URL}</code><CopyBtn text={MCP_URL} /></div>
            <p className="small muted">This uses your own subscription. You can revoke it from MCP access any time.</p>
          </div>
        )}
      </Modal>

      <NewAccess open={newOpen} onClose={() => setNewOpen(false)} onCreate={(a) => { setAccess((x) => [a, ...x]); setNewOpen(false); toast(`MCP access created: ${a.name}`) }} />

      <Modal open={keyOpen} onClose={() => setKeyOpen(false)} title="Replace org API key"
        footer={<><Button onClick={() => setKeyOpen(false)}>Cancel</Button><Button variant="primary" disabled={draftKey.trim().length < 8} onClick={() => { setProvider(draftProvider); setKeyTail(draftKey.trim().slice(-4)); setDraftKey(''); setKeyOpen(false); toast(`${draftProvider} key saved. Background AI work uses it from now on.`) }}>Save key</Button></>}>
        <div className="stack">
          <Field label="Provider"><Select value={draftProvider} onChange={(e) => setDraftProvider(e.target.value)} options={['Anthropic', 'OpenAI']} /></Field>
          <Field label="API key" hint="Stored encrypted. Only admins can see the last four characters."><Input type="password" placeholder="Paste key" value={draftKey} onChange={(e) => setDraftKey(e.target.value)} /></Field>
          <Field label="Monthly cap"><Input defaultValue="40,000,000 tokens" /></Field>
        </div>
      </Modal>
    </div>
  )
}

function NewAccess({ open, onClose, onCreate }) {
  const [name, setName] = useState('')
  const [type, setType] = useState('Personal')
  return (
    <Drawer open={open} onClose={onClose} title="New MCP access"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onCreate({ id: `a${Date.now()}`, name: name || 'Rafi — new access', who: 'Rafi Hasan', type, client: 'Any MCP client', sections: 'Chat, Requests', perms: ['Read', 'Write'], last: 'Never' })}>Create access</Button></>}>
      <div className="stack">
        <Field label="Name"><Input placeholder="e.g. Rafi — Claude desktop" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Access level" hint={type === 'Personal' ? 'Acts as you, with your role’s permissions.' : 'Shared by the org. Used by EzyDesk agents and the org API key.'}>
          <Segmented value={type} onChange={setType} items={['Personal', 'Org']} />
        </Field>
        <Field label="Allowed sections and actions">
          <div className="ez-table-wrap">
            <table className="ez-table">
              <thead><tr><th>Section</th><th style={{ textAlign: 'center' }}>Read</th><th style={{ textAlign: 'center' }}>Write</th><th style={{ textAlign: 'center' }}>Delete</th></tr></thead>
              <tbody>
                {TOOL_GROUPS.map((g, i) => (
                  <tr key={g.id}>
                    <td>{g.label}</td>
                    <td style={{ textAlign: 'center' }}><Checkbox checked label={`${g.label} read`} /></td>
                    <td style={{ textAlign: 'center' }}><Checkbox checked={i < 2} label={`${g.label} write`} /></td>
                    <td style={{ textAlign: 'center' }}><Checkbox label={`${g.label} delete`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Field>
        <Field label="Expires"><Select options={['Never', 'In 30 days', 'In 90 days']} /></Field>
      </div>
    </Drawer>
  )
}

/* ---------------- Action log ---------------- */
function ActionLog() {
  const navigate = useNavigate()
  const [who, setWho] = useState('all')
  const [sec, setSec] = useState('All sections')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [undone, setUndone] = useState({})
  const list = LOG.filter((l) => (who === 'all' || l.kind === who) && (sec === 'All sections' || l.section === sec) &&
    `${l.actor} ${l.target} ${l.tool}`.toLowerCase().includes(q.toLowerCase()))
  const canUndo = (l) => l.before !== '—' && l.approval !== 'Waiting'

  return (
    <div>
      <PageHeader title="Action log" subtitle="Every MCP tool call by agents and connected AI apps, with before and after values"
        actions={<Button icon={Download} onClick={() => toast(`Exported ${list.length} actions as CSV`)}>Export</Button>} />
      <div className="row wrap ai-filter">
        <Segmented value={who} onChange={setWho} items={[{ id: 'all', label: 'All' }, { id: 'agent', label: 'Agents' }, { id: 'personal', label: 'Personal AI' }]} />
      </div>
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="ai-search"><Input icon={Search} placeholder="Search actor, item or tool" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="ai-select"><Select options={['All sections', 'Chat', 'Requests', 'Projects', 'CRM', 'Team & shifts']} value={sec} onChange={(e) => setSec(e.target.value)} /></div>
        </div>
        <Table rows={list} onRowClick={setOpen} columns={[
          { key: 'at', label: 'Time', width: 90, render: (l) => <span className="ez-mono ai-time">{l.at}</span> },
          { key: 'actor', label: 'Actor', render: (l) => (
            <div className="row">{l.kind === 'agent' ? <AgentIcon /> : <Avatar name={l.actor} size={24} />}
              <div style={{ minWidth: 0 }}><div className="small strong truncate">{l.actor}</div>{l.via && <div className="ez-meta">via {l.via}</div>}</div></div>) },
          { key: 'tool', label: 'Tool', render: (l) => <span className="ez-mono ai-tool">{l.tool}</span> },
          { key: 'target', label: 'Item', render: (l) => <div style={{ minWidth: 0 }}><div className="small truncate">{l.target}</div><div className="ez-meta">{l.change}</div></div> },
          { key: 'approval', label: 'Approval', render: (l) => <Chip tone={l.approval.startsWith('Approved') ? 'ok' : l.approval === 'Waiting' ? 'warn' : undefined}>{l.approval}</Chip> },
          { key: 'undo', label: '', align: 'right', render: (l) => canUndo(l) && (
            undone[l.id] ? <span className="ez-meta">Undone</span>
              : <Button size="sm" variant="ghost" icon={Undo2} onClick={(e) => { e.stopPropagation(); setUndone((u) => ({ ...u, [l.id]: true })); toast('Change undone') }}>Undo</Button>) },
        ]} />
      </div>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.change}
        footer={open && <>
          {open.to && <Button icon={ExternalLink} onClick={() => navigate(open.to)}>Open item</Button>}
          <div className="grow" />
          {canUndo(open) && !undone[open.id] && <Button icon={Undo2} onClick={() => { setUndone((u) => ({ ...u, [open.id]: true })); setOpen(null); toast('Change undone') }}>Undo this change</Button>}
        </>}>
        {open && (
          <div className="stack">
            <div className="ai-kv">
              <span>Actor</span><span>{open.actor}{open.via ? ` via ${open.via}` : ''}</span>
              <span>Tool</span><span className="ez-mono">{open.tool}</span>
              <span>Item</span><span>{open.target}</span>
              <span>Time</span><span className="ez-mono">{open.at.includes(':') && !open.at.includes(' ') ? `Today ${open.at}` : open.at}</span>
              <span>Approval</span><span>{open.approval}</span>
            </div>
            <div className="grid g2 ai-diffs">
              <div><div className="ez-overline ai-diff-label">Before</div><pre className="ai-diff before">{open.before}</pre></div>
              <div><div className="ez-overline ai-diff-label">After</div><pre className="ai-diff after">{open.after}</pre></div>
            </div>
            {undone[open.id] && <div className="small muted">Undone by Rafi Hasan</div>}
          </div>
        )}
      </Drawer>
    </div>
  )
}
