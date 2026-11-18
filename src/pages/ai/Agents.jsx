import { useState } from 'react'
import { Plus, Lock, KeyRound, Bot, Sparkles, Wand, Brain, Rocket } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, Tabs, Table, Input, Textarea, Select, Switch, Drawer, Field, Checkbox, Segmented, Empty,
} from '../../components/ui'
import { AGENTS, AGENT_TEMPLATES, TOOL_GROUPS, OUTSIDE_SERVERS, APPROVAL_MODES, LOG } from './data'
import { AgentIcon } from './shared'
import { toast } from '../settings/toast'

const AVATARS = [['bot', Bot], ['sparkles', Sparkles], ['wand', Wand], ['brain', Brain], ['rocket', Rocket]]
const iconOf = (id) => (AVATARS.find(([k]) => k === id) ?? AVATARS[0])[1]

const BLANK = { id: 'new', name: '', handle: '@', desc: '', when: 'On demand · from Cmd+K', scope: 'All products', on: false, runs: 0, pending: 0, tools: [], outside: [], actions: [['Draft reply to customer', 'Draft for approval', true]] }

export default function Agents() {
  const [tab, setTab] = useState('agents')
  const [agents, setAgents] = useState(AGENTS)
  const [open, setOpen] = useState(null)

  const fromTemplate = ([name, desc]) => setOpen({ ...BLANK, name, desc, handle: '@' + name.split(' ')[0].toLowerCase() })

  return (
    <div>
      <PageHeader title="Agents" subtitle="Agents work through the EzyDesk MCP server and run on the org API key"
        actions={<Button variant="primary" icon={Plus} onClick={() => setOpen(BLANK)}>New agent</Button>} />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'agents', label: 'Your agents' }, { id: 'templates', label: 'Templates' }]} />

      {tab === 'agents' ? (
        <Panel pad={false}>
          <Table rows={agents} onRowClick={setOpen} columns={[
            { key: 'on', label: '', width: 50, render: (a) => (
              <span onClick={(e) => e.stopPropagation()}><Switch on={a.on} label={`${a.name} on`} onChange={(v) => { setAgents((as) => as.map((x) => (x.id === a.id ? { ...x, on: v } : x))); toast(`${a.name} ${v ? 'turned on' : 'paused'}`) }} /></span>) },
            { key: 'name', label: 'Agent', render: (a) => (
              <div className="row"><AgentIcon size={28} icon={iconOf(a.icon)} /><div style={{ minWidth: 0 }}><div className="ez-row-title">{a.name} <span className="ez-meta">{a.handle}</span></div><div className="ez-meta">{a.desc}</div></div></div>) },
            { key: 'when', label: 'Runs', render: (a) => <span className="small muted">{a.when}</span> },
            { key: 'scope', label: 'Scope', render: (a) => <span className="small muted">{a.scope}</span> },
            { key: 'runs', label: 'Runs (30d)', align: 'right', render: (a) => <span className="ez-mono">{a.runs.toLocaleString()}</span> },
            { key: 'pending', label: '', align: 'right', render: (a) => a.pending > 0 && <Chip tone="warn"><span className="ez-mono">{a.pending}</span> waiting</Chip> },
          ]} />
        </Panel>
      ) : (
        <div className="grid g3">
          {AGENT_TEMPLATES.map((t) => (
            <div key={t[0]} className="vela-card ai-tpl">
              <div className="row"><AgentIcon size={28} /><span className="ez-section-title grow">{t[0]}</span></div>
              <p className="small muted">{t[1]}</p>
              <div><Button size="sm" onClick={() => fromTemplate(t)}>Use template</Button></div>
            </div>
          ))}
        </div>
      )}

      {open && <AgentDrawer agent={open} onClose={() => setOpen(null)}
        onSave={(a) => { setAgents((as) => (a.id === 'new' ? [...as, { ...a, id: `g${Date.now()}` }] : as.map((x) => (x.id === a.id ? a : x)))); setOpen(null); toast(a.id === 'new' ? `${a.name} created. Turn it on when you are ready.` : `${a.name} saved`) }} />}
    </div>
  )
}

function AgentDrawer({ agent, onClose, onSave }) {
  const [tab, setTab] = useState('setup')
  const [a, setA] = useState(agent)
  const isNew = agent.id === 'new'
  const set = (p) => setA((x) => ({ ...x, ...p }))
  const history = LOG.filter((l) => l.actor === agent.name)

  return (
    <Drawer open onClose={onClose} title={isNew ? (a.name ? `New agent · ${a.name}` : 'New agent') : a.name}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onSave(a)}>{isNew ? 'Create agent' : 'Save changes'}</Button></>}>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'setup', label: 'Setup' }, { id: 'tools', label: 'Tools' }, { id: 'when', label: 'When it runs' }, { id: 'perm', label: 'Approvals' }, { id: 'scope', label: 'Scope' }, ...(isNew ? [] : [{ id: 'activity', label: 'Activity' }])]} />

      {tab === 'setup' && (
        <div className="stack">
          <Field label="Avatar">
            <div className="row ai-avatars">
              {AVATARS.map(([k, Ic]) => (
                <button key={k} type="button" className="ai-avatar-pick" aria-label={`Avatar ${k}`} aria-pressed={(a.icon ?? 'bot') === k} onClick={() => set({ icon: k })}><AgentIcon size={36} icon={Ic} /></button>
              ))}
            </div>
          </Field>
          <div className="grid g2">
            <Field label="Name"><Input value={a.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Triage agent" /></Field>
            <Field label="Mention as"><Input value={a.handle} onChange={(e) => set({ handle: e.target.value })} /></Field>
          </div>
          <Field label="Instructions" hint="What the agent should do and how. It can only use the tools you allow.">
            <Textarea rows={6} defaultValue={a.desc ? `${a.desc}\n\nKeep replies short and friendly. Use KB articles when they answer the question. If unsure, leave an internal note instead of guessing.` : ''} />
          </Field>
          <div className="ai-note"><KeyRound strokeWidth={1.8} size={14} aria-hidden="true" /> Runs on the org API key (Anthropic). Members can also mention it from their own AI app.</div>
        </div>
      )}

      {tab === 'tools' && (
        <div className="stack">
          <div className="ez-overline">EzyDesk MCP</div>
          {TOOL_GROUPS.map((g) => (
            <div key={g.id} className="ai-toolgroup">
              <div className="strong small ai-group-title">{g.label}</div>
              <div className="ai-tools">
                {g.tools.map((t) => (
                  <label key={t} className="row small ai-tool-pick">
                    <Checkbox checked={a.tools.includes(t)} label={t} /><span className="ez-mono ai-tool">{t}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="ez-overline">Outside MCP servers</div>
          {OUTSIDE_SERVERS.map((s) => (
            <div key={s} className="row between small">
              <span>{s}</span><Switch on={a.outside.includes(s)} label={s} />
            </div>
          ))}
        </div>
      )}

      {tab === 'when' && (
        <div className="stack">
          <Field label="Trigger">
            <Select options={['On a schedule', 'On an event', 'When @mentioned', 'When a card or ticket is assigned to it', 'On demand from Cmd+K']}
              defaultValue={a.when.startsWith('On schedule') ? 'On a schedule' : a.when.startsWith('On event') ? 'On an event' : 'On demand from Cmd+K'} />
          </Field>
          <Field label="Details" hint="e.g. every shift start, new ticket, card moved, thread waiting 2h">
            <Input defaultValue={a.when.split(' · ')[1] || ''} />
          </Field>
          <div className="divider" style={{ margin: 0 }} />
          <div className="row between small"><span>Also run when @mentioned</span><Switch on label="Run on mention" /></div>
          <div className="row between small"><span>Can be assigned cards and tickets</span><Switch on label="Assignable" /></div>
        </div>
      )}

      {tab === 'perm' && (
        <div className="stack">
          <p className="small muted">Choose what happens for each kind of action.</p>
          <div className="vela-card">
            {a.actions.map(([label, mode, locked]) => (
              <div key={label} className="list-item">
                <div className="li-main"><div className="li-title">{label}</div>{locked && <div className="li-sub row ai-lock"><Lock strokeWidth={1.8} size={12} aria-hidden="true" /> Customer-facing messages are always drafts (org setting)</div>}</div>
                {locked ? <Chip>{mode}</Chip> : <div className="ai-select"><Select options={APPROVAL_MODES} defaultValue={mode} /></div>}
              </div>
            ))}
          </div>
          <div className="xs muted">Auto-do: acts and logs. Draft for approval: goes to the approval queue. Ask first: asks before it starts.</div>
        </div>
      )}

      {tab === 'scope' && (
        <div className="stack">
          <Field label="Products"><div className="row wrap">{['Acme CRM', 'Acme Pay', 'Acme Store'].map((p) => <label key={p} className="row small"><Checkbox checked={!a.scope.includes('Acme') || a.scope.includes(p)} label={p} />{p}</label>)}</div></Field>
          <Field label="Teams"><div className="row wrap">{['Support', 'Engineering', 'Sales', 'Management'].map((t) => <label key={t} className="row small"><Checkbox checked={a.scope.includes(t)} label={t} />{t}</label>)}</div></Field>
          <Field label="Shifts"><Segmented items={['All shifts', 'Morning', 'Evening', 'Night']} /></Field>
          <Field label="Boards"><div className="row wrap">{['Web App', 'Mobile App', 'Billing board'].map((b) => <label key={b} className="row small"><Checkbox checked={a.scope.includes(b)} label={b} />{b}</label>)}</div></Field>
        </div>
      )}

      {tab === 'activity' && (
        history.length === 0 ? <Empty title="No activity yet">Actions this agent takes will show here.</Empty> : (
          <div className="vela-card">
            {history.map((l) => (
              <div key={l.id} className="list-item">
                <div className="li-main"><div className="li-title">{l.change}</div><div className="li-sub">{l.target} · <span className="ez-mono">{l.tool}</span></div></div>
                <span className="ez-row__time">{l.at}</span>
              </div>
            ))}
          </div>
        )
      )}
    </Drawer>
  )
}
