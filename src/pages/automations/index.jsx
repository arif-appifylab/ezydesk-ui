import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, RotateCcw, CircleCheck, CircleX, CircleMinus, Hourglass, ArrowRight, ExternalLink, Workflow } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, Tabs, Segmented, Table, Input, Select, Switch, Modal, Drawer, Empty, KpiRow, Avatar,
} from '../../components/ui'
import { RULES, TEMPLATES, RUNS, FAILURES, RESOLVED_FAILURES, SECTIONS, TPL_STEPS, TPL_FULL } from './data'
import { createStore, useStore, toast } from '../settings/toast'
import Builder from './Builder'
import './automations.css'

// Rules, runs and failures are shared by all Automations pages (each page remounts on navigation).
const rulesStore = createStore(RULES)
const runsStore = createStore(RUNS)
const failStore = createStore({})

export default function Page({ page }) {
  const [rules, setRules] = useStore(rulesStore)
  if (page === 'templates') return <Templates onUse={(r) => setRules((rs) => [r, ...rs])} />
  if (page === 'runs') return <Runs />
  if (page === 'failures') return <Failures />
  return <Rules rules={rules} setRules={setRules} />
}

/* ---------------- Rules ---------------- */
const STATUS = { active: ['Active', 'ok'], paused: ['Paused', undefined], draft: ['Draft', 'info'] }

function Rules({ rules, setRules }) {
  const [params, setParams] = useSearchParams()
  const open = rules.some((r) => r.id === params.get('rule')) ? params.get('rule') : null
  const setOpen = (id) => setParams(id ? { rule: id } : {})
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [sec, setSec] = useState('All sections')

  const list = useMemo(() => rules.filter((r) =>
    (tab === 'all' || r.status === tab) &&
    (sec === 'All sections' || r.from === sec || r.to === sec) &&
    r.name.toLowerCase().includes(q.toLowerCase())), [rules, tab, q, sec])

  if (open) {
    const r = rules.find((x) => x.id === open)
    return <Builder key={r.id} rule={r} onBack={() => setOpen(null)} onSave={(nr) => { setRules((rs) => rs.map((x) => (x.id === nr.id ? nr : x))); toast('Rule saved') }} />
  }

  const newRule = () => {
    const r = { id: `r${Date.now()}`, name: 'Untitled rule', from: 'Chat', to: 'Chat', status: 'draft', runs: 0, last: '—', owner: 'Rafi Hasan',
      steps: [{ id: 's1', kind: 'trigger', section: 'Chat', title: 'New thread started', detail: 'Acme CRM, Acme Pay' }] }
    setRules((rs) => [r, ...rs]); setOpen(r.id)
  }
  const toggle = (id, on) => setRules((rs) => rs.map((r) => (r.id === id ? { ...r, status: on ? 'active' : 'paused' } : r)))

  return (
    <div>
      <PageHeader title="Automations" subtitle="Rules that run across every section when something happens"
        actions={<Button variant="primary" icon={Plus} onClick={newRule}>New rule</Button>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'all', label: 'All' }, { id: 'active', label: 'Active' },
        { id: 'paused', label: 'Paused' }, { id: 'draft', label: 'Drafts' }]} />
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="au-search"><Input icon={Search} placeholder="Search rules" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="au-select"><Select options={['All sections', ...SECTIONS]} value={sec} onChange={(e) => setSec(e.target.value)} /></div>
        </div>
        {list.length === 0 ? <Empty title="No rules match">Try another filter.</Empty> : (
          <Table onRowClick={(r) => setOpen(r.id)} rows={list} columns={[
            { key: 'on', label: '', width: 50, render: (r) => r.status === 'draft' ? <span /> : (
              <span onClick={(e) => e.stopPropagation()}><Switch key={r.status} on={r.status === 'active'} onChange={(v) => toggle(r.id, v)} label={`Turn ${r.name} on or off`} /></span>) },
            { key: 'name', label: 'Rule', render: (r) => (
              <div style={{ minWidth: 0 }}>
                <div className="ez-row-title">{r.name}</div>
                <div className="ez-meta row au-flow">{r.from} <ArrowRight strokeWidth={1.8} size={12} aria-hidden="true" /> {r.to} · <span className="ez-mono">{r.steps.length}</span> steps</div>
              </div>) },
            { key: 'status', label: 'Status', render: (r) => (
              <div className="row au-chips"><Chip tone={STATUS[r.status][1]}>{STATUS[r.status][0]}</Chip>{r.failing && <Chip tone="bad">Failing</Chip>}</div>) },
            { key: 'runs', label: 'Runs (30d)', align: 'right', render: (r) => <span className="ez-mono">{r.runs.toLocaleString()}</span> },
            { key: 'last', label: 'Last run', align: 'right', render: (r) => <span className="ez-mono au-time">{r.last}</span> },
            { key: 'owner', label: 'Owner', render: (r) => <div className="row"><Avatar name={r.owner} size={24} /><span className="small truncate">{r.owner.split(' ')[0]}</span></div> },
          ]} />
        )}
      </div>
    </div>
  )
}

/* ---------------- Templates ---------------- */
const KIND_LABEL = { trigger: 'Trigger', condition: 'Condition', branch: 'Branch', wait: 'Wait', action: 'Action' }
/** Steps a template creates: the full rule when there is one, else trigger + condition + one action. */
function tplSteps(id) {
  if (TPL_FULL[id]) return TPL_FULL[id].map((s) => ({ ...s }))
  const [ts, tr, cond, as, act] = TPL_STEPS[id]
  return [
    { id: 's1', kind: 'trigger', section: ts, title: tr, detail: '' },
    { id: 's2', kind: 'condition', title: cond, detail: 'Country scope: all countries' },
    { id: 's3', kind: 'action', section: as, title: act, detail: '' },
  ]
}
function Templates({ onUse }) {
  const navigate = useNavigate()
  const [cat, setCat] = useState('All')
  const [preview, setPreview] = useState(null)
  const [used, setUsed] = useState({})
  const cats = ['All', ...new Set(TEMPLATES.map((t) => t.cat))]
  const list = TEMPLATES.filter((t) => cat === 'All' || t.cat === cat)
  const use = (t) => {
    const [ts, , , as] = TPL_STEPS[t.id]
    const id = `r-${t.id}-${Date.now()}`
    onUse({ id, name: t.name, from: ts, to: as, status: 'draft', runs: 0, last: '—', owner: 'Rafi Hasan', steps: tplSteps(t.id) })
    setUsed((u) => ({ ...u, [t.id]: id })); setPreview(null); toast(`Added “${t.name}” to your drafts`)
  }
  return (
    <div>
      <PageHeader title="Templates" subtitle="Start from a ready-made rule and adjust it" />
      <Tabs value={cat} onChange={setCat} items={cats} />
      <div className="grid g3">
        {list.map((t) => (
          <div key={t.id} className="vela-card automations-tpl">
            <div className="row between"><span className="ez-overline">{t.cat}</span><span className="ez-meta"><span className="ez-mono">{t.uses.toLocaleString()}</span> orgs use this</span></div>
            <div className="ez-section-title">{t.name}</div>
            <p className="small muted">{t.desc}</p>
            <div className="row au-tpl-act">
              {used[t.id] ? <><span className="small ok">Added to drafts</span><Button size="sm" variant="ghost" onClick={() => navigate(`/automations/rules?rule=${used[t.id]}`)}>Open</Button></> : <Button size="sm" onClick={() => use(t)}>Use template</Button>}
              <Button size="sm" variant="ghost" onClick={() => setPreview(t)}>Preview</Button>
            </div>
          </div>
        ))}
      </div>
      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name}
        footer={<><Button onClick={() => setPreview(null)}>Cancel</Button><Button variant="primary" onClick={() => use(preview)}>Use template</Button></>}>
        {preview && (
          <div className="stack">
            <p className="muted">{preview.desc}</p>
            <div className="automations-mini">
              {tplSteps(preview.id).map((s) => (
                <div key={s.id}>
                  <span className="ez-overline">{KIND_LABEL[s.kind]}{s.section ? ` · ${s.section}` : ''}</span>
                  <div>{s.title}</div>
                  {s.detail && <div className="ez-meta automations-wrap">{s.detail}</div>}
                </div>
              ))}
            </div>
            <p className="small muted">The rule is added as a draft. Turn it on after you check it.</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ---------------- Runs ---------------- */
const RUN_STATUS = {
  ok: ['Succeeded', 'ok', CircleCheck], failed: ['Failed', 'bad', CircleX], skipped: ['Skipped', undefined, CircleMinus], waiting: ['Waiting', 'info', Hourglass],
}
const STEP_VERB = { trigger: 'Trigger matched', condition: 'Condition passed', branch: 'Branch', wait: 'Waited', action: 'Done' }

/** Step-by-step timeline for a run, built from the rule's own steps. */
function runSteps(run, rule) {
  const steps = rule?.steps ?? []
  const fail = FAILURES.find((f) => f.run === run.id)
  const out = []
  for (const [i, s] of steps.entries()) {
    const d = i === 0 ? '0.0s' : `${(0.1 + i * 0.3).toFixed(1)}s`
    if (run.status === 'failed' && fail && s.title === fail.step) { out.push({ t: s.title, s: 'bad', d, err: fail.error }); break }
    if (run.status === 'skipped' && s.kind === 'condition') { out.push({ t: `${s.title}: not met, stopped`, s: 'skip', d, err: s.detail }); break }
    if (run.status === 'waiting' && s.kind === 'wait') { out.push({ t: `${s.title}: waiting`, s: 'wait', d: '—', err: s.detail }); break }
    out.push({ t: s.kind === 'action' ? s.title : `${STEP_VERB[s.kind]} · ${s.title}`, s: 'ok', d })
  }
  return out
}

function Runs() {
  const navigate = useNavigate()
  const [runs, setRuns] = useStore(runsStore)
  const [rulesList] = useStore(rulesStore)
  const [f, setF] = useState('all')
  const [rule, setRule] = useState('All rules')
  const [openId, setOpenId] = useState(null)
  const open = runs.find((r) => r.id === openId)
  // Prefer the live rule over a draft copied from a template with the same name
  const ruleOf = (r) => rulesList.find((x) => x.name === r.rule && x.status !== 'draft') ?? rulesList.find((x) => x.name === r.rule)
  const rules = ['All rules', ...new Set(runs.map((r) => r.rule))]
  const list = runs.filter((r) => (f === 'all' || r.status === f) && (rule === 'All rules' || r.rule === rule))
  const replay = (run) => {
    const id = `run-${Math.max(...runs.map((r) => parseInt(r.id.slice(4), 10) || 0)) + 1}`
    setRuns((rs) => [{ ...run, id, status: 'ok', at: 'Today, just now', dur: '1.0s', replayOf: run.id }, ...rs])
    setOpenId(id); toast(`Replayed ${run.id}`)
  }
  const failed = runs.filter((r) => r.status === 'failed').length
  return (
    <div>
      <PageHeader title="Run history" subtitle="Every time a rule ran, step by step" />
      <KpiRow items={[
        { label: 'Runs today', value: '214', delta: '+6% vs last Tue', trend: 'up' },
        { label: 'Success rate (7d)', value: '99.1%' },
        { label: 'Waiting', value: '38', delta: 'in wait steps' },
        { label: 'Failed (7d)', value: String(failed), delta: failed ? '1 more than last week' : 'none open', trend: failed ? 'down' : undefined },
      ]} />
      <div className="row wrap au-filter">
        <Segmented value={f} onChange={setF} items={[{ id: 'all', label: 'All' }, { id: 'ok', label: 'Succeeded' }, { id: 'failed', label: 'Failed' }, { id: 'skipped', label: 'Skipped' }, { id: 'waiting', label: 'Waiting' }]} />
        <div className="au-search"><Select options={rules} value={rule} onChange={(e) => setRule(e.target.value)} /></div>
      </div>
      <Panel pad={false}>
        {list.length === 0 ? <Empty title="No runs">Nothing matches these filters.</Empty> : (
          <Table rows={list} onRowClick={(r) => setOpenId(r.id)} columns={[
            { key: 'status', label: 'Status', width: 120, render: (r) => { const [l, t] = RUN_STATUS[r.status]; return <Chip tone={t}>{l}</Chip> } },
            { key: 'rule', label: 'Rule', render: (r) => <span className="strong">{r.rule}</span> },
            { key: 'event', label: 'Event', render: (r) => <span className="muted">{r.event}</span> },
            { key: 'at', label: 'Started', render: (r) => <span className="ez-mono au-time">{r.at}</span> },
            { key: 'dur', label: 'Duration', align: 'right', render: (r) => <span className="ez-mono au-time">{r.dur}</span> },
            { key: 'id', label: 'Run', render: (r) => <span className="ez-table__id">{r.id}</span> },
          ]} />
        )}
      </Panel>
      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open?.rule}
        footer={open && <>
          {ruleOf(open) && <Button icon={Workflow} onClick={() => navigate(`/automations/rules?rule=${ruleOf(open).id}`)}>Open rule</Button>}
          <div className="grow" />
          <Button onClick={() => setOpenId(null)}>Close</Button>
          {open.status === 'failed' && <Button variant="primary" icon={RotateCcw} onClick={() => replay(open)}>Replay run</Button>}
        </>}>
        {open && (
          <div className="stack">
            <div className="row wrap"><Chip tone={RUN_STATUS[open.status][1]}>{RUN_STATUS[open.status][0]}</Chip><span className="small muted ez-mono">{open.at} · {open.dur}</span><span className="ez-table__id">{open.id}</span></div>
            {open.replayOf && <div className="small muted">Replay of <span className="ez-mono">{open.replayOf}</span>.</div>}
            <div><div className="ez-overline">Event</div><div>{open.event}</div></div>
            {open.to && (
              <div className="row between">
                <div><div className="ez-overline">Acted on</div><div>{open.item}</div></div>
                <Button size="sm" icon={ExternalLink} onClick={() => navigate(open.to)}>Open</Button>
              </div>
            )}
            <div className="divider" style={{ margin: 0 }} />
            <div className="automations-timeline">
              {runSteps(open.replayOf ? { ...open, status: 'ok' } : open, ruleOf(open)).map((s, i) => (
                <div key={i} className={`automations-tl ${s.s}`}>
                  <span className="automations-tldot" />
                  <div className="grow">
                    <div className="row between"><span>{i + 1}. {s.t}</span><span className="ez-row__time">{s.d}</span></div>
                    {s.err && <div className={`small ${s.s === 'bad' ? 'bad' : 'muted'}`}>{s.err}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}

/* ---------------- Failures ---------------- */
function Failures() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('open')
  const [state, setState] = useStore(failStore)
  const open = FAILURES.filter((f) => !state[f.id] || state[f.id] === 'running')
  const closed = FAILURES.filter((f) => state[f.id] === 'replayed' || state[f.id] === 'dismissed')
    .map((f) => ({ ...f, at: 'Just now', by: state[f.id] === 'replayed' ? 'Replayed by Rafi Hasan' : 'Dismissed by Rafi Hasan' }))
  const done = [...closed, ...RESOLVED_FAILURES]
  const replay = (f) => {
    setState((s) => ({ ...s, [f.id]: 'running' }))
    setTimeout(() => {
      setState((s) => ({ ...s, [f.id]: 'replayed' }))
      runsStore.set((rs) => rs.map((r) => (r.id === f.run ? { ...r, status: 'ok', event: `${r.event} · replayed` } : r)))
      rulesStore.set((rs) => rs.map((r) => (r.id === f.ruleId ? { ...r, failing: false } : r)))
      toast(`${f.rule}: replayed successfully`)
    }, 1200)
  }
  return (
    <div>
      <PageHeader title="Failures" subtitle="Runs that stopped after 3 retries. Fix the cause, then replay." />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'open', label: 'Needs attention' }, { id: 'done', label: 'Resolved' }]} />
      {tab === 'open' ? (
        open.length === 0 ? <Panel><Empty icon={CircleCheck} title="All clear">No failed runs need attention.</Empty></Panel> : (
          <div className="stack">
            {open.map((f) => (
              <Panel key={f.id} title={f.rule} actions={<span className="ez-row__time">{f.at}</span>}>
                <div className="stack sm">
                  <div className="row wrap"><Chip tone="bad">Failed at: {f.step}</Chip><span className="small muted">Event: {f.event} · <span className="ez-mono">{f.tries}</span> tries</span></div>
                  <div className="mono automations-err">{f.error}</div>
                  <p className="small muted">{f.hint}</p>
                  <div className="row wrap au-fail-act">
                    <Button variant="primary" size="sm" icon={RotateCcw} disabled={state[f.id] === 'running'} onClick={() => replay(f)}>
                      {state[f.id] === 'running' ? 'Replaying…' : 'Replay'}
                    </Button>
                    <Button size="sm" onClick={() => navigate(`/automations/rules?rule=${f.ruleId}`)}>Edit rule</Button>
                    {f.ruleId === 'r5' && <Button size="sm" variant="ghost" onClick={() => navigate('/integrations/connected')}>Check Discord</Button>}
                    <Button size="sm" variant="ghost" onClick={() => { setState((s) => ({ ...s, [f.id]: 'dismissed' })); toast('Failure dismissed') }}>Dismiss</Button>
                  </div>
                </div>
              </Panel>
            ))}
          </div>
        )
      ) : (
        <Panel pad={false}>
          <Table rows={done} columns={[
            { key: 'rule', label: 'Rule', render: (r) => <span className="strong">{r.rule}</span> },
            { key: 'step', label: 'Step' },
            { key: 'error', label: 'Error', render: (r) => <span className="small muted">{r.error}</span> },
            { key: 'by', label: 'Resolution', render: (r) => <span className="small">{r.by}</span> },
            { key: 'at', label: 'When', align: 'right', render: (r) => <span className="ez-mono au-time">{r.at}</span> },
          ]} />
        </Panel>
      )}
    </div>
  )
}
