import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, RotateCcw, CircleCheck, CircleX, CircleMinus, Hourglass, ArrowRight, ExternalLink, Workflow, MoreHorizontal, Copy, Trash2, X, ArrowUp, ArrowDown, ListOrdered, UserCheck } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, Tabs, Table, Input, Select, Switch, Modal, Drawer, Empty, KpiRow, Avatar, Menu, MenuItem, Confirm, rowKeys,
} from '../../components/ui'
import { TEMPLATES, FAILURES, RESOLVED_FAILURES, SECTIONS, TPL_STEPS, TPL_FULL, RUN_STATS, ON_ERROR } from './data'
import { useStore, toast, toastUndo } from '../settings/toast'
import {
  rulesStore, runsStore, failStore, addRule, patchRule, removeRule, duplicateRule, ruleName, getRule, replayRun, replayBlocked, dismissFailure, openFailures,
  saveRule, categoryOf, categoriesOf, moveRule, decideApproval,
} from './store'
import { AI_SETTINGS_HREF } from '../../data/aiCredits'
import { getBoard } from '../projects/store'
import Builder from './Builder'
import './automations.css'

export default function Page({ page }) {
  if (page === 'templates') return <Templates />
  if (page === 'runs') return <Runs />
  if (page === 'failures') return <Failures />
  return <Rules />
}

/* ---------------- Rules ---------------- */
const STATUS = { active: ['Active', 'ok'], paused: ['Paused', undefined], draft: ['Draft', 'info'] }
const statusOf = (r) => (r.autoPaused && r.status === 'paused' ? ['Auto-paused', 'warn'] : STATUS[r.status])

function Rules() {
  const [rules] = useStore(rulesStore)
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const open = rules.some((r) => r.id === params.get('rule')) ? params.get('rule') : null
  // Other pages link here filtered: ?section=Boards, or ?board=web-app for the rules of one board.
  const board = params.get('board') ? getBoard(params.get('board')) : null
  const sec = board ? 'Boards' : SECTIONS.includes(params.get('section')) ? params.get('section') : 'All sections'
  const setFilter = (next) => setParams(next.board ? { board: next.board } : next.section && next.section !== 'All sections' ? { section: next.section } : {})
  const setOpen = (id) => { const p = Object.fromEntries(params); delete p.rule; setParams(id ? { ...p, rule: id } : p) }
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [ordering, setOrdering] = useState(false)

  const list = useMemo(() => rules.filter((r) =>
    (tab === 'all' || r.status === tab) &&
    (sec === 'All sections' || r.from === sec || r.to === sec || r.steps.some((s) => s.section === sec)) &&
    (!board || r.steps.some((s) => s.card?.board === board.id || (s.section === 'Boards' && (s.detail.includes(board.name) || s.detail.includes('Any board'))))) &&
    r.name.toLowerCase().includes(q.trim().toLowerCase())), [rules, tab, q, sec, board])

  const del = (r) => {
    const undo = removeRule(r.id)
    toastUndo(`“${r.name}” deleted`, undo)
  }
  const dup = (r) => { duplicateRule(r.id); toast(`“${r.name}” duplicated as a draft`) }

  if (open) {
    const r = rules.find((x) => x.id === open)
    return <Builder key={r.id} rule={r} onBack={() => setOpen(null)}
      onSave={(nr, note) => { saveRule(nr, note); toast(note.startsWith('Restored') ? `Rule saved. ${note}` : 'Rule saved') }}
      onDuplicate={() => { const id = duplicateRule(r.id); toast('Duplicated as a draft'); setOpen(id) }}
      onDelete={() => { setOpen(null); del(r) }} />
  }

  const newRule = () => {
    const r = { id: `r${Date.now()}`, name: 'Untitled rule', from: 'Conversations', to: 'Conversations', status: 'draft', runs: 0, last: '—', owner: 'Rafi Hasan', failing: false, category: 'Routing',
      steps: [{ id: 's1', kind: 'trigger', section: 'Conversations', title: 'New conversation started', detail: '' }] }
    addRule(r); setOpen(r.id)
  }
  const toggle = (r, on) => { patchRule(r.id, { status: on ? 'active' : 'paused', autoPaused: false, ...(on ? { streak: 0 } : {}) }); toast(`“${r.name}” ${on ? 'turned on' : 'paused'}`) }
  const cats = categoriesOf(rules).filter((c) => list.some((r) => categoryOf(r) === c))
  const filtered = tab !== 'all' || q.trim() || sec !== 'All sections'

  return (
    <div>
      <PageHeader title="Automations" subtitle="Rules that run across every section when something happens"
        actions={<Button variant="primary" icon={Plus} onClick={newRule}>New rule</Button>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'all', label: 'All' }, { id: 'active', label: 'Active' },
        { id: 'paused', label: 'Paused' }, { id: 'draft', label: 'Drafts' }]} />
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="au-search"><Input icon={Search} placeholder="Search rules" aria-label="Search rules" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="au-select"><Select options={['All sections', ...SECTIONS]} value={sec} aria-label="Section" onChange={(e) => setFilter({ section: e.target.value })} /></div>
          {board && <span className="vela-tag">Board: {board.name}<button type="button" className="vela-tag__close" aria-label="Remove board filter" onClick={() => setFilter({ section: 'Boards' })}><X strokeWidth={1.8} size={12} aria-hidden="true" /></button></span>}
          <div className="grow" />
          <Button size="sm" variant="ghost" icon={ListOrdered} onClick={() => setOrdering(true)}>Reorder rules</Button>
        </div>
        {list.length === 0 ? (
          filtered ? <Empty icon={Search} title="No rules match" action={<Button onClick={() => { setTab('all'); setQ(''); setFilter({}) }}>Clear filters</Button>}>Try another search, tab or section.</Empty>
            : <Empty icon={Workflow} title="No rules yet" action={<Button onClick={() => navigate('/automations/templates')}>Browse templates</Button>}>Start from a template or create a rule from scratch.</Empty>
        ) : (
          <div className="ez-table-scroll table-wrap">
            <table className="ez-table ez-kit-table table">
              <thead><tr>
                <th style={{ width: 50 }}><span className="sr-only">On</span></th><th>Rule</th><th>Status</th>
                <th style={{ textAlign: 'right' }}>Runs (30d)</th><th style={{ textAlign: 'right' }}>Last run</th><th>Owner</th><th style={{ width: 44 }}><span className="sr-only">More</span></th>
              </tr></thead>
              {cats.map((c) => (
                <tbody key={c}>
                  <tr className="au-group"><th colSpan={7} scope="colgroup">{c}</th></tr>
                  {list.filter((r) => categoryOf(r) === c).map((r) => {
                    const [label, tone] = statusOf(r)
                    return (
                      <tr key={r.id} className="clickable" onClick={() => setOpen(r.id)} {...rowKeys(() => setOpen(r.id))}>
                        <td>{r.status === 'draft' ? null : <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}><Switch on={r.status === 'active'} onChange={(v) => toggle(r, v)} label={`Turn ${r.name} on or off`} /></span>}</td>
                        <td>
                          <div style={{ minWidth: 0 }}>
                            <div className="ez-row-title">{r.name}</div>
                            <div className="ez-meta row au-flow">{r.from} <ArrowRight strokeWidth={1.8} size={12} aria-hidden="true" /> {r.to} · <span className="ez-mono">{r.steps.length}</span> steps</div>
                          </div>
                        </td>
                        <td><div className="row au-chips"><Chip tone={tone}>{label}</Chip>{r.failing && <Chip tone="bad">Failing</Chip>}</div></td>
                        <td style={{ textAlign: 'right' }}><span className="ez-mono">{r.runs.toLocaleString()}</span></td>
                        <td style={{ textAlign: 'right' }}><span className="ez-mono au-time">{r.last}</span></td>
                        <td><div className="row"><Avatar name={r.owner} size={24} /><span className="small truncate">{r.owner.split(' ')[0]}</span></div></td>
                        <td>
                          <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                            <Menu align="right" width={170} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More for ${r.name}`} />}>
                              <MenuItem icon={Copy} onClick={() => dup(r)}>Duplicate rule</MenuItem>
                              <MenuItem icon={Trash2} danger onClick={() => del(r)}>Delete rule</MenuItem>
                            </Menu>
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              ))}
            </table>
          </div>
        )}
      </div>
      <Drawer open={ordering} onClose={() => setOrdering(false)} title="Rule order" footer={<Button onClick={() => setOrdering(false)}>Done</Button>}>
        <RuleOrder rules={rules} />
      </Drawer>
    </div>
  )
}

/** Run order inside each category. When several rules fire on one event they run top to bottom (Zendesk trigger categories). */
function RuleOrder({ rules }) {
  const live = rules.filter((r) => r.status !== 'draft')
  return (
    <div className="stack">
      <p className="small muted">When one event starts several rules, they run in this order, category by category. A rule's category is set in its Rule settings.</p>
      {categoriesOf(live).map((c) => {
        const inCat = live.filter((r) => categoryOf(r) === c)
        if (!inCat.length) return null
        return (
          <div key={c}>
            <div className="ez-overline au-order-h">{c}</div>
            {inCat.map((r, i) => (
              <div key={r.id} className="au-order">
                <span className="ez-mono au-time">{i + 1}</span>
                <span className="grow small truncate">{r.name}</span>
                <Button size="sm" variant="ghost" iconOnly icon={ArrowUp} aria-label={`Move ${r.name} up`} disabled={i === 0} onClick={() => moveRule(r.id, -1)} />
                <Button size="sm" variant="ghost" iconOnly icon={ArrowDown} aria-label={`Move ${r.name} down`} disabled={i === inCat.length - 1} onClick={() => moveRule(r.id, 1)} />
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- Templates ---------------- */
const KIND_LABEL = { trigger: 'Trigger', condition: 'Condition', branch: 'Branch', wait: 'Wait', approval: 'Approval', action: 'Action' }
/** Steps a template creates: the full rule when there is one, else trigger + condition + one action. */
function tplSteps(id) {
  if (TPL_FULL[id]) return TPL_FULL[id].map((s) => ({ ...s }))
  const [ts, tr, cond, as, act] = TPL_STEPS[id]
  return [
    { id: 's1', kind: 'trigger', section: ts, title: tr, detail: '' },
    { id: 's2', kind: 'condition', title: cond, detail: '' },
    { id: 's3', kind: 'action', section: as, title: act, detail: '' },
  ]
}
function Templates() {
  const navigate = useNavigate()
  const [rules] = useStore(rulesStore)
  const [cat, setCat] = useState('All')
  const [preview, setPreview] = useState(null)
  const cats = ['All', ...new Set(TEMPLATES.map((t) => t.cat))]
  const list = TEMPLATES.filter((t) => cat === 'All' || t.cat === cat)
  // A template counts as added while a rule made from it is still a draft.
  const draftOf = (t) => rules.find((r) => r.tpl === t.id && r.status === 'draft')
  const use = (t) => {
    const steps = tplSteps(t.id)
    const id = `r-${t.id}-${Date.now()}`
    addRule({ id, tpl: t.id, name: t.name, category: t.cat === 'Ecommerce' ? 'Ecommerce' : t.cat === 'Channels' ? 'Moderation' : 'Routing', from: steps[0].section, to: steps.find((s) => s.kind === 'action')?.section ?? steps[0].section, status: 'draft', runs: 0, last: '—', owner: 'Rafi Hasan', failing: false, steps })
    setPreview(null)
    toast(`“${t.name}” added to your drafts`, { label: 'Open rule', onClick: () => navigate(`/automations/rules?rule=${id}`) })
  }
  return (
    <div>
      <PageHeader title="Templates" subtitle="Start from a ready-made rule and adjust it" />
      <Tabs value={cat} onChange={setCat} items={cats} />
      <div className="grid g3">
        {list.map((t) => {
          const draft = draftOf(t)
          return (
            <div key={t.id} className="vela-card automations-tpl">
              <span className="ez-overline">{t.cat}</span>
              <div className="ez-section-title">{t.name}</div>
              <p className="small muted">{t.desc}</p>
              <div className="row au-tpl-act">
                {draft ? <><span className="small ok">Added to drafts</span><Button size="sm" variant="ghost" onClick={() => navigate(`/automations/rules?rule=${draft.id}`)}>Open rule</Button></>
                  : <><Button size="sm" onClick={() => use(t)}>Use template</Button><Button size="sm" variant="ghost" onClick={() => setPreview(t)}>Preview steps</Button></>}
              </div>
            </div>
          )
        })}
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
const STEP_VERB = { trigger: 'Trigger matched', condition: 'Condition passed', branch: 'Branch', wait: 'Waited', approval: 'Approved', action: 'Done' }

/** Step-by-step timeline for a run, built from the rule's own steps. */
function runSteps(run, rule) {
  const steps = rule?.steps ?? []
  const fail = FAILURES.find((f) => f.run === run.id)
  const out = []
  const from = run.replayFrom ? steps.findIndex((s) => s.title === run.replayFrom) : -1
  for (const [i, s] of steps.entries()) {
    const d = i === 0 ? '0.0s' : `${(0.1 + i * 0.3).toFixed(1)}s`
    if (i < from) { out.push({ t: s.title, s: 'skip', d: '—', err: `Done in ${run.replayOf}, not run again` }); continue }
    if (s.kind === 'approval' && run.approval) {
      const who = s.approval?.who ?? 'the approver'
      if (run.approval === 'pending') { out.push({ t: `${s.title}: waiting for ${who}`, s: 'wait', d: '—', err: s.approval?.ask }); break }
      if (run.approval === 'declined') { out.push({ t: `${s.title}: declined by ${who}`, s: 'skip', d, err: 'The run stopped here.' }); break }
      out.push({ t: `Approved by ${who}`, s: 'ok', d }); continue
    }
    if (run.status === 'failed' && fail && s.title === fail.step) { out.push({ t: s.title, s: 'bad', d, err: fail.error }); break }
    if (run.status === 'skipped' && s.kind === 'condition') { out.push({ t: `${s.title}: not met, stopped`, s: 'skip', d, err: s.detail }); break }
    if (run.status === 'waiting' && s.kind === 'wait') { out.push({ t: `${s.title}: waiting`, s: 'wait', d: '—', err: s.detail }); break }
    out.push({ t: s.kind === 'action' ? s.title : `${STEP_VERB[s.kind]} · ${s.title}`, s: 'ok', d })
  }
  return out
}

/** Replay from either page: the same result, the same toast. */
function useReplay() {
  const navigate = useNavigate()
  return (runId, ruleId, from = 'failed') => {
    const res = replayRun(runId, { from })
    if (res.ok) toast(`${ruleName(ruleId)}: ${from === 'failed' ? 'failed step replayed' : 'run replayed'} successfully`)
    else if (res.credits) toast('Out of AI credits. The run was not replayed', { label: 'Add credits', onClick: () => navigate(AI_SETTINGS_HREF) })
    else if (res.blocked) toast(res.error)
    else {
      const extra = [res.paused && `Rule paused after ${res.paused} failed runs in a row`, res.errorPath].filter(Boolean).join('. ')
      toast(`Replay failed again. ${res.error}${extra ? `. ${extra}` : ''}`, { label: 'Edit rule', onClick: () => navigate(`/automations/rules?rule=${ruleId}`) })
    }
    return res
  }
}

function Runs() {
  const navigate = useNavigate()
  const [runs] = useStore(runsStore)
  const [rulesList] = useStore(rulesStore)
  const [fails] = useStore(failStore)
  const replay = useReplay()
  const [f, setF] = useState('all')
  const [rule, setRule] = useState('all')
  const [openId, setOpenId] = useState(null)
  const open = runs.find((r) => r.id === openId)
  const ruleOf = (r) => rulesList.find((x) => x.id === r.ruleId)
  const nameOf = (r) => ruleOf(r)?.name ?? 'Deleted rule'
  const ruleIds = [...new Set(runs.map((r) => r.ruleId))]
  const list = runs.filter((r) => (f === 'all' || r.status === f) && (rule === 'all' || r.ruleId === rule))
  const failed = runs.filter((r) => r.status === 'failed').length
  const replays = runs.filter((r) => r.replayOf).length
  const week = RUN_STATS.week + replays
  const stillFailing = (r) => r.status === 'failed' && !fails[FAILURES.find((x) => x.run === r.id)?.id]?.state
  const decide = (run, ok) => {
    const undo = decideApproval(run.id, ok)
    toastUndo(ok ? `Approved. ${nameOf(run)} carries on` : `Declined. ${nameOf(run)} stopped for this run`, undo)
  }
  return (
    <div>
      <PageHeader title="Run history" subtitle="The latest runs of every rule, step by step" />
      <KpiRow items={[
        { label: 'Runs today', value: String(RUN_STATS.today + replays), delta: 'by 10:40' },
        { label: 'Success rate (7d)', value: `${(((week - failed) / week) * 100).toFixed(1)}%`, delta: `${week.toLocaleString()} runs` },
        { label: 'Waiting', value: String(RUN_STATS.waiting), delta: 'in wait steps' },
        { label: 'Failed (7d)', value: String(failed), delta: failed ? `${openFailures(fails).length} need attention` : 'none', trend: openFailures(fails).length ? 'down' : undefined },
      ]} />
      <Tabs value={f} onChange={setF} items={[{ id: 'all', label: 'All' }, { id: 'ok', label: 'Succeeded' }, { id: 'failed', label: 'Failed' }, { id: 'skipped', label: 'Skipped' }, { id: 'waiting', label: 'Waiting' }]} />
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="au-search">
            <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Rule" value={rule} onChange={(e) => setRule(e.target.value)}>
              <option value="all">All rules</option>
              {ruleIds.map((id) => <option key={id} value={id}>{ruleName(id)}</option>)}
            </select>
          </div>
        </div>
        {list.length === 0 ? <Empty icon={Search} title="No runs match" action={<Button onClick={() => { setF('all'); setRule('all') }}>Clear filters</Button>}>Nothing matches this status and rule.</Empty> : (
          <Table rows={list} onRowClick={(r) => setOpenId(r.id)} columns={[
            { key: 'status', label: 'Status', width: 120, render: (r) => { const [l, t] = RUN_STATUS[r.status]; return <Chip tone={t}>{l}</Chip> } },
            { key: 'rule', label: 'Rule', render: (r) => <span className="strong">{nameOf(r)}</span> },
            { key: 'event', label: 'Event', render: (r) => <span className="muted">{r.event}</span> },
            { key: 'at', label: 'Started', render: (r) => <span className="ez-mono au-time">{r.at}</span> },
            { key: 'dur', label: 'Duration', align: 'right', render: (r) => <span className="ez-mono au-time">{r.dur}</span> },
            { key: 'id', label: 'Run', render: (r) => <span className="ez-table__id">{r.id}</span> },
          ]} />
        )}
      </div>
      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open ? nameOf(open) : ''}
        footer={open && <>
          {ruleOf(open) && <Button icon={Workflow} onClick={() => navigate(`/automations/rules?rule=${open.ruleId}`)}>Open rule</Button>}
          <div className="grow" />
          {open.approval === 'pending' ? <><Button onClick={() => decide(open, false)}>Decline</Button><Button variant="primary" icon={UserCheck} onClick={() => decide(open, true)}>Approve</Button></>
            : stillFailing(open) && ruleOf(open) ? <Button variant="primary" icon={RotateCcw} onClick={() => { const res = replay(open.id, open.ruleId); if (res.ok) setOpenId(res.runId) }}>Replay failed step</Button>
            : <Button onClick={() => setOpenId(null)}>Close</Button>}
        </>}>
        {open && (
          <div className="stack">
            <div className="row wrap"><Chip tone={RUN_STATUS[open.status][1]}>{RUN_STATUS[open.status][0]}</Chip><span className="small muted ez-mono">{open.at} · {open.dur}</span><span className="ez-table__id">{open.id}</span></div>
            {open.replayOf && <div className="small muted">Replay of <button type="button" className="au-a ez-mono" onClick={() => setOpenId(open.replayOf)}>{open.replayOf}</button>{open.replayFrom ? `, from the step "${open.replayFrom}"` : ''}.</div>}
            {open.approval === 'pending' && <div className="small">Waiting for {ruleOf(open)?.steps.find((s) => s.kind === 'approval')?.approval?.who ?? 'an approver'}. As an admin you can decide for them: approve to run the next steps, or decline to stop this run.</div>}
            {open.status === 'failed' && !stillFailing(open) && <div className="small muted">This failure was replayed or dismissed.</div>}
            <div><div className="ez-overline">Event</div><div>{open.event}</div></div>
            {open.to && (
              <div className="row between">
                <div style={{ minWidth: 0 }}><div className="ez-overline">Acted on</div><div>{open.item}</div></div>
                <Button size="sm" icon={ExternalLink} onClick={() => navigate(open.to)}>Open record</Button>
              </div>
            )}
            <div className="divider" style={{ margin: 0 }} />
            <div className="automations-timeline">
              {runSteps(open, ruleOf(open)).map((s, i) => (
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
  const [state] = useStore(failStore)
  const [rules] = useStore(rulesStore)
  const replay = useReplay()
  const exists = (f) => rules.some((r) => r.id === f.ruleId)
  const open = openFailures(state).filter(exists)
  const closed = FAILURES.filter((f) => state[f.id]?.state)
    .map((f) => ({ ...f, rule: ruleName(f.ruleId), at: 'Today 10:40', by: state[f.id].state === 'replayed' ? 'Replayed by Rafi Hasan' : 'Dismissed by Rafi Hasan' }))
  const done = [...closed, ...RESOLVED_FAILURES]
  const dismiss = (f) => toastUndo('Failure dismissed', dismissFailure(f.id))
  const [whole, setWhole] = useState(null) // failure to replay from the first step (asks first)
  return (
    <div>
      <PageHeader title="Failures" subtitle="Runs that stopped after 3 retries. Fix the cause, then replay." />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'open', label: 'Needs attention' }, { id: 'done', label: 'Resolved' }]} />
      {tab === 'open' ? (
        open.length === 0 ? <Panel><Empty icon={CircleCheck} title="All clear" action={<Button onClick={() => navigate('/automations/runs')}>View run history</Button>}>No failed runs need attention.</Empty></Panel> : (
          <div className="stack">
            {open.map((f) => {
              const rule = getRule(f.ruleId)
              const blocked = replayBlocked(f)
              const errorPath = ON_ERROR.find((o) => o.id === (rule?.onError ?? 'none'))
              return (
                <Panel key={f.id} title={ruleName(f.ruleId)} actions={<span className="ez-row__time">{f.at}</span>}>
                  <div className="stack sm">
                    <div className="row wrap"><Chip tone="bad">Failed at: {f.step}</Chip>{rule?.autoPaused && rule.status === 'paused' && <Chip tone="warn">Auto-paused</Chip>}<span className="small muted">Event: {f.event} · <span className="ez-mono">{state[f.id]?.tries ?? f.tries}</span> tries</span></div>
                    <div className="mono automations-err">{f.error}</div>
                    <p className="small muted">{f.hint}</p>
                    {rule && <p className="xs muted">{[rule.onError && rule.onError !== 'none' && `On failure: ${errorPath.label.toLowerCase()}`, rule.pauseAfter && (rule.autoPaused ? `Paused after ${rule.pauseAfter} failed runs in a row` : `${rule.streak ?? 0} of ${rule.pauseAfter} failed runs in a row before the rule pauses`)].filter(Boolean).join(' · ') || 'No error path set for this rule.'}</p>}
                    {blocked && <p className="small warn">{blocked}</p>}
                    <div className="row wrap au-fail-act">
                      <Button size="sm" onClick={() => navigate(`/automations/rules?rule=${f.ruleId}`)}>Edit rule</Button>
                      <Button size="sm" icon={RotateCcw} disabled={!!blocked} onClick={() => replay(f.run, f.ruleId)}>Replay failed step</Button>
                      {f.link && <Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => navigate(f.link.to)}>{f.link.label}</Button>}
                      <Menu width={190} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More for ${ruleName(f.ruleId)} failure`} />}>
                        <MenuItem icon={RotateCcw} disabled={!!blocked} onClick={() => setWhole(f)}>Replay whole run</MenuItem>
                        <MenuItem icon={X} onClick={() => dismiss(f)}>Dismiss failure</MenuItem>
                      </Menu>
                    </div>
                  </div>
                </Panel>
              )
            })}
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
      <Confirm open={!!whole} onClose={() => setWhole(null)} title="Replay the whole run?" confirmLabel="Replay whole run"
        onConfirm={() => replay(whole.run, whole.ruleId, 'start')}>
        {whole && <>Every step of “{ruleName(whole.ruleId)}” runs again, including the ones that already worked, so they can happen twice. Replay failed step runs only “{whole.step}” and what comes after it.</>}
      </Confirm>
    </div>
  )
}
