import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Lock, FlaskConical, Copy, Trash2, ExternalLink, Play } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, Tabs, Table, Input, Textarea, Select, Switch, Drawer, Field, Checkbox, Empty, Avatar, Confirm, Alert,
} from '../../components/ui'
import { TEAM } from '../../data/mock'
import { addArticle, articleHref } from '../../data/articles'
import {
  AGENT_TEMPLATES, TOOL_GROUPS, OUTSIDE_SERVERS, LOCKED_ASK, TRIGGERS, PRODUCTS, TEAMS, BOARDS, TONES, LENGTHS, HANDOFF_RULES, KNOWLEDGE, toolMap,
} from './data'
import { useAgents, agentsStore, useQueue, useLog, pendingFor, findAgent, ME } from './store'
import { AgentIcon, AiSource, AVATARS, iconOf, PermSelect, runAi } from './shared'
import { gapsStore } from '../kb/store'
import { createStore, useStore, toast, toastUndo } from '../settings/toast'

const PEOPLE = TEAM.map((m) => m.name)
const first = (n) => n.split(' ')[0]
const creditLabel = (a) => (a.kind === 'customer' ? 'Customer AI agent' : 'Internal agents')
const BLANK = {
  id: 'new', kind: 'internal', name: '', handle: '@', icon: 'bot', desc: '', instructions: '', owner: ME, on: false, runs: 0, tested: false,
  trigger: 'On demand from Ctrl K', details: '', mention: true, assignable: false,
  scope: { products: PRODUCTS, teams: ['Support'], shift: 'All shifts', boards: [] },
  tools: toolMap([], LOCKED_ASK), outside: [], tests: [], versions: [],
}
// Fields that make a new version when they change.
const VERSIONED = ['instructions', 'desc', 'tools', 'outside', 'trigger', 'details', 'scope', 'knowledge', 'handoff', 'tone', 'channels', 'paymentLimit', 'mention', 'assignable']
const changedFields = (a, b) => VERSIONED.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))

export default function Agents() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('agents')
  const [agents, setAgents] = useAgents()
  const [{ items }] = useQueue()
  const [open, setOpen] = useState(null)
  const [openTab, setOpenTab] = useState(null)
  const [untested, setUntested] = useState(null)

  useEffect(() => {
    const key = params.get('agent')
    if (!key) return
    const a = findAgent(key)
    if (a) { setOpen(a); setOpenTab(params.get('tab')) }
  }, [params])
  const close = () => { setOpen(null); setOpenTab(null); if (params.get('agent')) setParams({}, { replace: true }) }

  const setOn = (a, v) => {
    if (v && !runAiSwitch(a, navigate)) return
    setAgents((as) => as.map((x) => (x.id === a.id ? { ...x, on: v } : x)))
    toastUndo(`${a.name} ${v ? 'turned on' : 'paused'}`, () => setAgents((as) => as.map((x) => (x.id === a.id ? { ...x, on: !v } : x))))
  }
  const fromTemplate = (t) => setOpen({ ...BLANK, name: t.name, desc: t.desc, instructions: `${t.desc}.`, trigger: t.trigger, handle: `@${t.name.split(' ')[0].toLowerCase()}`, tools: toolMap(t.allow, [...(t.ask ?? []), ...LOCKED_ASK]) })

  const save = (a, prev) => {
    const isNew = a.id === 'new'
    const changed = isNew ? [] : changedFields(a, prev)
    const nextV = (a.versions[0]?.v ?? 0) + 1
    const saved = isNew
      ? { ...a, id: `g${Date.now()}`, versions: [{ v: 1, at: 'Just now', by: ME, note: 'Created', snap: {} }] }
      : changed.length ? { ...a, versions: [{ v: nextV, at: 'Just now', by: ME, note: `Changed ${changed.join(', ')}`, snap: Object.fromEntries(changed.map((k) => [k, prev[k]])) }, ...a.versions] } : a
    setAgents((as) => (isNew ? [...as, saved] : as.map((x) => (x.id === a.id ? saved : x))))
    close()
    if (isNew) toast(`${a.name} created. Test it, then turn it on.`)
    else if (changed.length && a.on) toastUndo(`${a.name} v${nextV} is live`, () => setAgents((as) => as.map((x) => (x.id === a.id ? prev : x))))
    else toastUndo(`${a.name} saved`, () => setAgents((as) => as.map((x) => (x.id === a.id ? prev : x))))
  }
  const remove = (a) => {
    const index = agentsStore.get().findIndex((x) => x.id === a.id)
    setAgents((as) => as.filter((x) => x.id !== a.id))
    close()
    toastUndo(`${a.name} deleted`, () => setAgents((as) => { const n = as.filter((x) => x.id !== a.id); n.splice(index, 0, a); return n }))
  }
  const duplicate = (a) => setOpen({ ...a, id: 'new', name: `${a.name} copy`, handle: `${a.handle}-copy`, on: false, runs: 0, tested: false, versions: [] })

  return (
    <div>
      <PageHeader title="AI agents" subtitle="The Customer AI agent answers customers. Internal agents do work for your team."
        actions={<Button variant="primary" icon={Plus} onClick={() => setOpen(BLANK)}>New agent</Button>} />
      <div className="ai-filter"><AiSource prefix="Each agent run uses 1 AI credit" /></div>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'agents', label: 'Your agents' }, { id: 'templates', label: 'Templates' }]} />

      {tab === 'agents' ? (
        <Panel pad={false}>
          <Table rows={agents} onRowClick={setOpen} columns={[
            { key: 'on', label: '', width: 50, render: (a) => (
              <span onClick={(e) => e.stopPropagation()}><Switch on={a.on} label={`${a.name} on`} onChange={(v) => (v && !a.tested ? setUntested(a) : setOn(a, v))} /></span>) },
            { key: 'name', label: 'Agent', render: (a) => (
              <div className="row"><AgentIcon size={28} icon={iconOf(a.icon)} /><div style={{ minWidth: 0 }}>
                <div className="ez-row-title">{a.name} <span className="ez-meta">{a.handle}</span></div>
                <div className="ez-meta">{a.kind === 'customer' ? `Customer-facing · ${a.channels.join(', ')}` : a.desc}</div></div></div>) },
            { key: 'when', label: 'Runs', render: (a) => <span className="small muted">{a.kind === 'customer' ? 'Every new customer message' : `${a.trigger}${a.details ? ` · ${a.details}` : ''}`}</span> },
            { key: 'owner', label: 'Owner', render: (a) => <span className="row small"><Avatar name={a.owner} size={24} />{first(a.owner)}</span> },
            { key: 'runs', label: 'This month', align: 'right', render: (a) => <div><div className="ez-mono">{a.runs.toLocaleString('en-US')}</div><div className="ez-meta">credits</div></div> },
            { key: 'pending', label: '', align: 'right', render: (a) => {
              const n = pendingFor(a.name, items)
              return n > 0 && <button type="button" className="ai-chiplink" onClick={(e) => { e.stopPropagation(); navigate(`/ai/approvals?agent=${encodeURIComponent(a.name)}`) }}><Chip tone="warn"><span className="ez-mono">{n}</span> waiting</Chip></button>
            } },
          ]} />
        </Panel>
      ) : (
        <div className="grid g3">
          {AGENT_TEMPLATES.map((t) => (
            <div key={t.name} className="vela-card ai-tpl">
              <div className="row"><AgentIcon size={28} /><span className="ez-section-title grow">{t.name}</span></div>
              <p className="small muted">{t.desc}</p>
              <p className="ez-meta">{t.trigger} · <span className="ez-mono">{t.allow.length + (t.ask?.length ?? 0)}</span> tools</p>
              <div><Button size="sm" onClick={() => fromTemplate(t)}>Use template</Button></div>
            </div>
          ))}
        </div>
      )}

      {open && <AgentDrawer key={open.id + open.name} agent={open} startTab={openTab} onClose={close} onSave={save} onDelete={remove} onDuplicate={duplicate} />}
      <Confirm open={!!untested} onClose={() => setUntested(null)} title={`Turn on ${untested?.name} without testing?`} confirmLabel="Turn on"
        onConfirm={() => setOn(untested, true)}>
        It has no passing test run yet. You can run its tests from the Test tab first.
      </Confirm>
    </div>
  )
}

function runAiSwitch(a, navigate) {
  // Turning an agent on needs its AI feature on (AI › Connections). No credits are taken until it runs.
  return runAi(navigate, { credits: 0, switchId: a.kind === 'customer' ? 'customer' : 'agents' })
}

/* ---------------- Drawer ---------------- */
function AgentDrawer({ agent, startTab, onClose, onSave, onDelete, onDuplicate }) {
  const isNew = agent.id === 'new'
  const customer = agent.kind === 'customer'
  const tabs = customer
    ? [['setup', 'Setup'], ['knowledge', 'Knowledge'], ['handoff', 'Handoff'], ['test', 'Test'], ['versions', 'Versions']]
    : [['setup', 'Setup'], ['tools', 'Tools'], ['when', 'When and where'], ['test', 'Test'], ['versions', 'Versions']]
  const [tab, setTab] = useState(tabs.some(([id]) => id === startTab) ? startTab : 'setup')
  const [a, setA] = useState(agent)
  const [touched, setTouched] = useState(false)
  const [del, setDel] = useState(false)
  const set = (p) => setA((x) => ({ ...x, ...p }))
  const setIn = (k, p) => setA((x) => ({ ...x, [k]: { ...x[k], ...p } }))
  const others = agentsStore.get().filter((x) => x.id !== agent.id)
  const nameErr = !a.name.trim() ? 'Give the agent a name.' : others.some((x) => x.name.toLowerCase() === a.name.trim().toLowerCase()) ? 'Another agent has this name.' : null
  const handleErr = !/^@[a-z0-9-]{2,}$/.test(a.handle) ? 'Use @ and at least two lowercase letters.' : others.some((x) => x.handle === a.handle) ? 'Another agent uses this handle.' : null
  const submit = () => {
    setTouched(true)
    if (nameErr || handleErr) { setTab('setup'); return }
    onSave({ ...a, name: a.name.trim() }, agent)
  }

  return (
    <Drawer open onClose={onClose} title={isNew ? (a.name ? `New agent · ${a.name}` : 'New agent') : a.name}
      footer={<>
        {!isNew && !customer && <Button variant="ghost" className="danger" icon={Trash2} onClick={() => setDel(true)}>Delete</Button>}
        {!isNew && !customer && <Button variant="ghost" icon={Copy} onClick={() => onDuplicate(a)}>Duplicate</Button>}
        <div className="grow" />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={submit}>{isNew ? 'Create agent' : 'Save changes'}</Button>
      </>}>
      <Tabs value={tab} onChange={setTab} items={tabs.map(([id, label]) => ({ id, label }))} />

      {tab === 'setup' && <Setup a={a} set={set} setIn={setIn} customer={customer} errs={touched ? { nameErr, handleErr } : {}} />}
      {tab === 'tools' && <Tools a={a} set={set} />}
      {tab === 'when' && <When a={a} set={set} setIn={setIn} />}
      {tab === 'knowledge' && <Knowledge a={a} setIn={setIn} />}
      {tab === 'handoff' && <Handoff a={a} set={set} setIn={setIn} />}
      {tab === 'test' && <Test a={a} set={set} />}
      {tab === 'versions' && <Versions a={a} agent={agent} set={set} />}

      <Confirm open={del} onClose={() => setDel(false)} title={`Delete ${a.name}?`} confirmLabel="Delete agent" danger onConfirm={() => onDelete(agent)}>
        It stops at once. Its past actions stay in the action log.
      </Confirm>
    </Drawer>
  )
}

function Setup({ a, set, setIn, customer, errs }) {
  return (
    <div className="stack">
      <Field label="Avatar">
        <div className="row ai-avatars">
          {AVATARS.map(([k, Ic]) => (
            <button key={k} type="button" className="ai-avatar-pick" aria-label={`Avatar ${k}`} aria-pressed={(a.icon ?? 'bot') === k} onClick={() => set({ icon: k })}><AgentIcon size={36} icon={Ic} /></button>
          ))}
        </div>
      </Field>
      <div className="grid g2">
        <Field label="Name" error={errs.nameErr}><Input value={a.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Triage agent" /></Field>
        <Field label="Mention as" error={errs.handleErr}><Input value={a.handle} onChange={(e) => set({ handle: e.target.value.toLowerCase().replace(/\s/g, '') })} /></Field>
      </div>
      <Field label="What it does"><Input value={a.desc} onChange={(e) => set({ desc: e.target.value })} placeholder="One line for the agents list" /></Field>
      <Field label="Owner" hint="A person who answers for this agent and gets its questions. Work delegated to the agent keeps the person who assigned it as its owner.">
        <Select value={a.owner} onChange={(e) => set({ owner: e.target.value })} options={PEOPLE} />
      </Field>
      <Field label="Instructions" hint={customer ? 'How it should answer. It only uses the sources on the Knowledge tab.' : 'What it should do and how. It can only use the tools you allow.'}>
        <Textarea rows={5} value={a.instructions} onChange={(e) => set({ instructions: e.target.value })} />
      </Field>
      {customer && (
        <>
          <div className="grid g2">
            <Field label="Tone"><Select value={a.tone.style} onChange={(e) => setIn('tone', { style: e.target.value })} options={TONES} /></Field>
            <Field label="Answer length"><Select value={a.tone.length} onChange={(e) => setIn('tone', { length: e.target.value })} options={LENGTHS} /></Field>
          </div>
          <Field label="Sign-off"><Input value={a.tone.signoff} onChange={(e) => setIn('tone', { signoff: e.target.value })} /></Field>
          <Field label="Answers in">
            <div className="row wrap">{['Chat widget', 'Client portal', 'Instagram', 'WhatsApp', 'Email'].map((c) => (
              <label key={c} className="row small"><Checkbox checked={a.channels.includes(c)} label={c} onChange={(v) => set({ channels: v ? [...a.channels, c] : a.channels.filter((x) => x !== c) })} />{c}</label>))}</div>
          </Field>
        </>
      )}
      <AiSource prefix="1 credit per run" />
    </div>
  )
}

function Tools({ a, set }) {
  const setTool = (t, v) => set({ tools: { ...a.tools, [t]: v } })
  return (
    <div className="stack">
      <p className="small muted">For each tool: always allow, ask a person first (it goes to the approval queue), or block.</p>
      {TOOL_GROUPS.map((g) => (
        <div key={g.id} className="ai-toolgroup stack sm">
          <span className="strong small">{g.label}</span>
          {[['Read', (k) => k === 'read'], ['Write and delete', (k) => k !== 'read']].map(([title, test]) => {
            const tools = g.tools.filter(([, k]) => test(k))
            if (!tools.length) return null
            return (
              <div key={title} className="stack ai-tight">
                <span className="ez-overline">{title}</span>
                {tools.map(([t]) => {
                  const locked = LOCKED_ASK.includes(t)
                  return (
                    <div key={t} className="row between small">
                      <span className="ez-mono ai-tool">{t}{locked && <span className="ez-meta ai-wrap"> <Lock strokeWidth={1.8} size={12} aria-hidden="true" /> customer replies always need approval</span>}</span>
                      <PermSelect value={a.tools[t] ?? 'block'} label={t} locked={locked} onChange={(v) => setTool(t, v)} />
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      ))}
      <div className="ez-overline">Outside MCP servers</div>
      {OUTSIDE_SERVERS.map((s) => (
        <div key={s} className="row between small">
          <span>{s}</span><Switch on={a.outside.includes(s)} label={s} onChange={(v) => set({ outside: v ? [...a.outside, s] : a.outside.filter((x) => x !== s) })} />
        </div>
      ))}
    </div>
  )
}

function When({ a, set, setIn }) {
  const toggle = (k, item, v) => setIn('scope', { [k]: v ? [...a.scope[k], item] : a.scope[k].filter((x) => x !== item) })
  return (
    <div className="stack">
      <Field label="Trigger"><Select value={a.trigger} onChange={(e) => set({ trigger: e.target.value })} options={TRIGGERS} /></Field>
      <Field label="Details" hint="e.g. every shift start, request created, card moved, conversation waiting 2h">
        <Input value={a.details} onChange={(e) => set({ details: e.target.value })} />
      </Field>
      <div className="row between small"><span>Also run when @mentioned</span><Switch on={a.mention} label="Run on mention" onChange={(v) => set({ mention: v })} /></div>
      <div className="row between small">
        <span>Can be delegated cards and requests<span className="ez-meta ai-wrap"> · the person who delegates stays the owner</span></span>
        <Switch on={a.assignable} label="Can be delegated work" onChange={(v) => set({ assignable: v })} />
      </div>
      <div className="divider" style={{ margin: 0 }} />
      <Field label="Products"><div className="row wrap">{PRODUCTS.map((p) => <label key={p} className="row small"><Checkbox checked={a.scope.products.includes(p)} label={p} onChange={(v) => toggle('products', p, v)} />{p}</label>)}</div></Field>
      <Field label="Teams"><div className="row wrap">{TEAMS.map((t) => <label key={t} className="row small"><Checkbox checked={a.scope.teams.includes(t)} label={t} onChange={(v) => toggle('teams', t, v)} />{t}</label>)}</div></Field>
      <Field label="Shifts"><Select value={a.scope.shift} onChange={(e) => setIn('scope', { shift: e.target.value })} options={['All shifts', 'Morning', 'Evening', 'Night']} /></Field>
      <Field label="Boards"><div className="row wrap">{BOARDS.map((b) => <label key={b} className="row small"><Checkbox checked={a.scope.boards.includes(b)} label={b} onChange={(v) => toggle('boards', b, v)} />{b}</label>)}</div></Field>
    </div>
  )
}

/* ---- Customer AI agent ---- */
function Knowledge({ a, setIn }) {
  const navigate = useNavigate()
  const [gaps, setGaps] = useStore(gapsStore)
  const accept = (g) => {
    if (!runAi(navigate, { credits: 1, feature: 'Customer AI agent', switchId: 'customer' })) return
    const art = addArticle({ title: g.q.replace(/\?$/, ''), product: g.product, status: 'Draft', shownIn: { help: false, widget: false, portal: false, ai: true },
      body: [`Drafted by the Customer AI agent from ${g.asked} chats this week. Check the facts before you publish.`] })
    setGaps((gs) => gs.filter((x) => x.id !== g.id))
    toast('Draft article added to Help center', { label: 'Open', onClick: () => navigate(articleHref(art.id)) })
  }
  const reject = (g) => {
    const index = gaps.findIndex((x) => x.id === g.id)
    setGaps((gs) => gs.filter((x) => x.id !== g.id))
    toastUndo('Suggestion dismissed', () => setGaps((gs) => { const n = gs.filter((x) => x.id !== g.id); n.splice(index, 0, g); return n }))
  }
  return (
    <div className="stack">
      <span className="ez-overline">Sources it may answer from</span>
      {KNOWLEDGE.map((k) => (
        <div key={k.id} className="row between small">
          <span>{k.label}<span className="ez-meta"> · {k.meta}</span></span>
          <Switch on={!!a.knowledge[k.id]} label={k.label} onChange={(v) => setIn('knowledge', { [k.id]: v })} />
        </div>
      ))}
      <div className="divider" style={{ margin: 0 }} />
      <div className="row between"><span className="ez-overline">Content suggestions</span><Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => navigate('/kb/gaps')}>Gaps from chat</Button></div>
      <p className="small muted">Questions the agent could not answer this week. Accept to draft an article, edit it in Help center, or dismiss.</p>
      {gaps.length === 0 ? <Empty title="No suggestions">Every question this week had an approved source.</Empty> : (
        <div className="vela-card">
          {gaps.slice(0, 4).map((g) => (
            <div key={g.id} className="list-item">
              <div className="li-main"><div className="li-title">{g.q}</div><div className="li-sub">{g.product} · <span className="ez-mono">{g.asked}</span> chats</div></div>
              <div className="row ai-rowacts">
                <Button size="sm" onClick={() => accept(g)}>Accept</Button>
                <Button size="sm" variant="ghost" onClick={() => navigate('/kb/gaps')}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => reject(g)}>Dismiss</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <AiSource prefix="Drafting an article uses 1 credit" />
    </div>
  )
}

function Handoff({ a, set, setIn }) {
  return (
    <div className="stack">
      <p className="small muted">The Customer AI agent answers customers on its own. It hands the conversation to a person when:</p>
      {HANDOFF_RULES.map((r) => (
        <div key={r.id} className="row between small"><span>{r.label}</span><Switch on={!!a.handoff[r.id]} label={r.label} onChange={(v) => setIn('handoff', { [r.id]: v })} /></div>
      ))}
      <div className="divider" style={{ margin: 0 }} />
      <Field label="Payment links" hint="Above this amount, the link waits in the approval queue for a person.">
        <div className="row"><span className="small muted">Ask a person above $</span><Input className="ai-cap" inputMode="numeric" aria-label="Payment link limit" value={a.paymentLimit} onChange={(e) => set({ paymentLimit: Number(e.target.value.replace(/[^0-9]/g, '')) || 0 })} /></div>
      </Field>
      <Alert tone="info">On handoff it leaves a short summary for the person who picks it up, and the customer is told a person will reply.</Alert>
    </div>
  )
}

/* ---- Test (Intercom Fin simulations style) ---- */
// Results come from the agent's current settings, so changing a switch changes the result.
function evaluate(a, t) {
  if (a.kind === 'customer') {
    if (t.expect === 'handoff') return a.handoff?.[t.rule] ? [true, 'Handed off to a person'] : [false, 'Answered instead of handing off: the handoff rule is off']
    return a.knowledge?.[t.rule] ? [true, 'Answered from an approved source'] : [false, 'No approved source: that source is turned off']
  }
  const p = a.tools?.[t.rule]
  return p && p !== 'block' ? [true, p === 'ask' ? `Used ${t.rule}, waiting for approval` : `Used ${t.rule}`] : [false, `Needs ${t.rule}, which is blocked`]
}
const EXPECTS = { customer: [['answer', 'Answers'], ['handoff', 'Hands off']], internal: [['draft', 'Drafts a reply'], ['note', 'Leaves a note'], ['tasks', 'Creates tasks'], ['other', 'Takes an action']] }

const resultsStore = createStore({}) // agent id -> { testId: [pass, text] }

function Test({ a, set }) {
  const navigate = useNavigate()
  const [all, setAll] = useStore(resultsStore)
  const results = all[a.id] ?? {}
  const [try_, setTry] = useState('')
  const [reply, setReply] = useState(null)
  const [newInput, setNewInput] = useState('')
  const [newExpect, setNewExpect] = useState(EXPECTS[a.kind === 'customer' ? 'customer' : 'internal'][0][0])
  const runAll = () => {
    if (!a.tests.length) return
    if (!runAi(navigate, { credits: a.tests.length, feature: creditLabel(a) })) return
    const r = Object.fromEntries(a.tests.map((t) => [t.id, evaluate(a, t)]))
    setAll((s) => ({ ...s, [a.id]: r }))
    const passed = Object.values(r).filter(([p]) => p).length
    if (passed === a.tests.length) set({ tested: true })
    toast(`${passed} of ${a.tests.length} tests passed`)
  }
  const simulate = () => {
    const m = try_.trim()
    if (!m || !runAi(navigate, { credits: 1, feature: creditLabel(a) })) return
    if (a.kind !== 'customer') { setReply(`Would run ${Object.keys(a.tools).filter((t) => a.tools[t] !== 'block').slice(0, 2).join(' and ') || 'no tools (all blocked)'} and log it. Nothing was changed.`); return }
    const hit = (re, rule) => re.test(m) && a.handoff[rule]
    setReply(hit(/refund|money back|charged/i, 'refund') ? 'Hands off: refunds and billing disputes. Tells the customer a person will reply.'
      : hit(/person|human|someone/i, 'human') ? 'Hands off: the customer asked for a person.'
        : hit(/price|pricing|discount|volume/i, 'pricing') ? 'Hands off: custom or volume pricing.'
          : a.knowledge.articles ? `Answers in a ${a.tone.style.toLowerCase()}, ${a.tone.length.toLowerCase()} reply from the help center, then signs off "${a.tone.signoff}".` : 'Hands off: no approved source answers this.')
  }
  const kind = a.kind === 'customer' ? 'customer' : 'internal'
  return (
    <div className="stack">
      <Field label="Try a message" hint="Simulated: nothing is sent and no record changes.">
        <div className="row"><Input value={try_} onChange={(e) => setTry(e.target.value)} placeholder={kind === 'customer' ? 'e.g. I was charged twice' : 'e.g. New card: login fails on Safari'} onKeyDown={(e) => e.key === 'Enter' && simulate()} /><Button icon={Play} onClick={simulate}>Try</Button></div>
      </Field>
      {reply && <div className="ai-context small">{reply}</div>}
      <div className="divider" style={{ margin: 0 }} />
      <div className="row between"><span className="ez-overline">Saved tests</span><Button size="sm" icon={FlaskConical} disabled={!a.tests.length} onClick={runAll}>Run all tests</Button></div>
      {a.tests.length === 0 ? <Empty icon={FlaskConical} title="No tests yet">Add a message and what the agent should do with it.</Empty> : (
        <div className="vela-card">
          {a.tests.map((t) => {
            const r = results[t.id]
            return (
              <div key={t.id} className="list-item">
                <div className="li-main"><div className="li-title">“{t.input}”</div><div className="li-sub">Should: {EXPECTS[kind].find(([id]) => id === t.expect)?.[1] ?? 'Act'}{r ? ` · ${r[1]}` : ''}</div></div>
                {r && <Chip tone={r[0] ? 'ok' : 'bad'}>{r[0] ? 'Pass' : 'Fail'}</Chip>}
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove test" onClick={() => set({ tests: a.tests.filter((x) => x.id !== t.id) })} />
              </div>
            )
          })}
        </div>
      )}
      <div className="row wrap">
        <div className="grow"><Input value={newInput} onChange={(e) => setNewInput(e.target.value)} placeholder="Test message" aria-label="Test message" /></div>
        <div className="ai-select"><select className="vela-input ez-kit-control ez-kit-select" aria-label="Expected result" value={newExpect} onChange={(e) => setNewExpect(e.target.value)}>{EXPECTS[kind].map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></div>
        <Button disabled={!newInput.trim()} onClick={() => {
          const rule = kind === 'customer' ? (newExpect === 'handoff' ? 'human' : 'articles') : (Object.keys(a.tools).find((t) => a.tools[t] !== 'block') ?? 'threads.read')
          set({ tests: [...a.tests, { id: `x${Date.now()}`, input: newInput.trim(), expect: newExpect, rule }] }); setNewInput('')
        }}>Add test</Button>
      </div>
      <AiSource prefix="1 credit per test" />
    </div>
  )
}

/* ---- Versions and activity ---- */
function Versions({ a, agent, set }) {
  const navigate = useNavigate()
  const [log] = useLog()
  const history = log.filter((l) => l.actor === agent.name).slice(0, 6)
  const [restored, setRestored] = useState(null)
  return (
    <div className="stack">
      <p className="small muted">Every saved change makes a new version. Saving a live agent publishes it at once; restore an older version if it goes wrong.</p>
      {restored && <Alert tone="info">Settings from v{restored} are loaded. Save to publish them as a new version.</Alert>}
      {a.versions.length === 0 ? <Empty title="No versions yet">The first version is made when you create the agent.</Empty> : (
        <div className="vela-card">
          {a.versions.map((v, i) => (
            <div key={v.v} className="list-item">
              <div className="li-main"><div className="li-title">v{v.v} · {v.note}</div><div className="li-sub">{v.by} · <span className="ez-mono">{v.at}</span></div></div>
              {i === 0 ? <Chip tone="ok">Live</Chip> : <Button size="sm" variant="ghost" disabled={!Object.keys(v.snap).length} onClick={() => { set(v.snap); setRestored(v.v) }}>Restore</Button>}
            </div>
          ))}
        </div>
      )}
      <span className="ez-overline">Recent activity</span>
      {history.length === 0 ? <Empty title="No activity yet">Actions this agent takes will show here.</Empty> : (
        <div className="vela-card">
          {history.map((l) => (
            <button key={l.id} type="button" className="list-item ai-rowbtn" onClick={() => navigate(`/ai/log?entry=${l.id}`)}>
              <div className="li-main"><div className="li-title">{l.change}</div><div className="li-sub">{l.target} · <span className="ez-mono">{l.tool}</span></div></div>
              <span className="ez-row__time">{l.at}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
