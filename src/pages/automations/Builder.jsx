import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Zap, Funnel, Split, Hourglass, Play, Plus, Trash2, Globe, X, ArrowUp, ArrowDown, MoreHorizontal, Copy, UserCheck, History, Sparkles } from 'lucide-react'
import { Button, Chip, Panel, Field, Input, Textarea, Select, Switch, Checkbox, Menu, MenuItem, MenuLabel, MenuSep, Segmented, Modal, Drawer, Confirm, Alert, cx } from '../../components/ui'
import { TRIGGERS, TRIGGER_SECTIONS, ACTIONS, ACTIONS_BY_SECTION, ACTION_SECTIONS, CONDITION_FIELDS, CONDITION_OPS, WA_TEMPLATES, ON_ERROR, usesAi } from './data'
import { runsStore, rulesStore, stepProblem, slackChannels, versionsOf, categoriesOf } from './store'
import { useAi, aiSourceLine, spendCredits, AI_SETTINGS_HREF } from '../../data/aiCredits'
import { useStore } from '../settings/toast'
import { teamsStore } from '../settings/catalog'
import { chatAppsStore } from '../integrations/store'
import { SLACK_CHANNELS, DISCORD_CHANNELS } from '../integrations/data'
import { TEMPLATES as EMAIL_TEMPLATES } from '../crm/data'
import { useBoards } from '../projects/store'
import { useShifts } from '../../data/workspace'
import { TEAM, ASSIGN_METHODS } from '../../data/mock'

const CHANNEL_LIST = ['Website chat', 'Email', 'WhatsApp', 'Messenger', 'Instagram DMs', 'Telegram', 'SMS']
// Which channels a trigger listens on: the saved choice, else read from its filter text
const channelsOf = (step) => {
  if (step.channels) return step.channels
  const on = CHANNEL_LIST.filter((c) => (step.detail ?? '').toLowerCase().includes(c.split(' ')[0].toLowerCase()))
  return on.length ? on : CHANNEL_LIST
}
const hasChannels = (step) => step.section === 'Conversations' || (step.section === 'Channels' && step.title !== 'Comment received') || step.title === 'Customer asks about order'

const KIND = {
  trigger: { label: 'Trigger', icon: Zap },
  condition: { label: 'Condition', icon: Funnel },
  branch: { label: 'Branch', icon: Split },
  wait: { label: 'Wait', icon: Hourglass },
  approval: { label: 'Approval', icon: UserCheck },
  action: { label: 'Action', icon: Play },
}

const NEW_WAIT = { n: 1, unit: 'days', until: '—', stop: true }
const NEW_STEP = {
  condition: () => ({ title: 'Contact tag is VIP', detail: '', conds: [{ field: 'Contact tag', op: 'is', v: 'VIP' }] }),
  branch: () => ({ title: 'If the customer replied', detail: 'Yes → Continue · No → Stop', yes: 'Continue', no: 'Stop' }),
  wait: () => ({ title: 'Wait 1 day', detail: waitDetail(NEW_WAIT), wait: NEW_WAIT }),
  approval: () => ({ title: 'Ask for approval', detail: '', approval: { ...NEW_APPROVAL } }),
  action: () => ({ section: 'Conversations', title: 'Assign to team', detail: assignSummary(NEW_ASSIGN), assign: NEW_ASSIGN }),
}
const NEW_APPROVAL = { who: 'Rafi Hasan', ask: 'Go ahead for {contact.name}?', hours: 24, onTimeout: 'stop' }
const approvalMeta = (a) => `${a.who} · ${a.onTimeout === 'continue' ? 'continues' : 'stops'} after ${a.hours} h without an answer`
const SCOPE_MODES = [{ id: 'all', label: 'All countries' }, { id: 'only', label: 'Only these' }, { id: 'except', label: 'All except' }]

/** The one meta line under a step on the canvas. */
function stepMeta(s) {
  const parts = [s.detail]
  if (s.kind === 'trigger' && s.channels && s.channels.length < CHANNEL_LIST.length) parts.push(`Only ${s.channels.join(', ')}`)
  if (s.commentsOn && s.commentsOn !== 'Posts and ads') parts.push(s.commentsOn)
  if (s.store) parts.push(s.store)
  if (s.kind === 'approval' && s.approval) parts.push(approvalMeta(s.approval))
  return parts.filter(Boolean).join(' · ')
}

let uid = 100

export default function Builder({ rule, onBack, onSave, onDuplicate, onDelete }) {
  const [name, setName] = useState(rule.name)
  const [active, setActive] = useState(rule.status === 'active')
  const [steps, setSteps] = useState(rule.steps)
  const [scope, setScope] = useState(rule.scope ?? { mode: 'all', countries: '' })
  // Rule-level settings: category (run order on All rules), auto-pause after N failed runs in a row (Make), error path (n8n).
  const [opts, setOpts] = useState({ category: rule.category ?? 'Routing', pauseAfter: rule.pauseAfter ?? null, onError: rule.onError ?? 'none' })
  const [rules] = useStore(rulesStore)
  const [history, setHistory] = useState(false)
  const [restored, setRestored] = useState(null) // version number loaded into the editor, until saved
  const ai = useAi()[0]
  const [sel, setSel] = useState(rule.steps[0]?.id)
  const [dirty, setDirty] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [test, setTest] = useState(null)
  const settingsRef = useRef(null)
  const cur = steps.find((s) => s.id === sel)
  const idx = steps.findIndex((s) => s.id === sel)

  const change = (fn) => { setDirty(true); setSteps(fn) }
  const patch = (id, p) => change((ss) => ss.map((s) => (s.id === id ? { ...s, ...p } : s)))
  const select = (id) => {
    setSel(id)
    // On narrow screens the settings sit below the canvas: bring them into view.
    if (window.matchMedia('(max-width: 860px)').matches) setTimeout(() => settingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }
  const insertAfter = (i, kind) => {
    const s = { id: `n${uid++}`, kind, ...NEW_STEP[kind]() }
    change((ss) => [...ss.slice(0, i + 1), s, ...ss.slice(i + 1)])
    select(s.id)
  }
  const remove = (id) => { change((ss) => ss.filter((s) => s.id !== id)); setSel(steps[Math.max(0, idx - 1)]?.id) }
  const move = (dir) => change((ss) => {
    const i = ss.findIndex((s) => s.id === sel), j = i + dir
    if (i < 1 || j < 1 || j >= ss.length) return ss
    const next = [...ss];[next[i], next[j]] = [next[j], next[i]]
    return next
  })
  const duplicateStep = () => { const s = { ...cur, id: `n${uid++}` }; change((ss) => [...ss.slice(0, idx + 1), s, ...ss.slice(idx + 1)]); setSel(s.id) }

  const setOpt = (p) => { setOpts((o) => ({ ...o, ...p })); setDirty(true) }
  const save = () => {
    const firstAction = steps.find((s) => s.kind === 'action')
    const on = active ? 'active' : rule.status === 'draft' ? 'draft' : 'paused'
    onSave?.({ ...rule, ...opts, name: name.trim() || 'Untitled rule', steps, scope, from: steps[0]?.section ?? rule.from, to: firstAction?.section ?? rule.to,
      status: on, ...(on === 'active' ? { autoPaused: false, streak: 0 } : {}) }, restored ? `Restored from v${restored}` : 'Edited')
    setDirty(false); setRestored(null)
  }
  /** Load an older version into the editor. Nothing changes until it is saved. */
  const restore = (ver) => {
    setSteps((ver.steps ?? rule.steps).map((s) => ({ ...s }))); setSel(ver.steps?.[0]?.id ?? rule.steps[0]?.id)
    setRestored(ver.v); setDirty(true); setHistory(false)
  }
  const runTest = () => {
    const sample = runsStore.get().find((r) => r.ruleId === rule.id)
    // AI steps really run in a test, so they use credits (one per AI step).
    const aiSteps = steps.filter(usesAi).length
    const noCredits = aiSteps > 0 && !spendCredits(aiSteps)
    setTest({ sample: sample?.event, ai: aiSteps, rows: steps.map((s) => ({ title: s.title, kind: s.kind,
      error: stepProblem(s) ?? (s.kind === 'action' && !s.title ? 'Pick an action' : noCredits && usesAi(s) ? 'Out of AI credits' : null) })) })
  }
  const testFails = test?.rows.filter((r) => r.error).length ?? 0

  return (
    <div>
      <div className="automations-bhead">
        <Button variant="ghost" iconOnly icon={ArrowLeft} onClick={() => (dirty ? setLeaving(true) : onBack())} aria-label="Back to rules" />
        <input className="automations-name" value={name} onChange={(e) => { setName(e.target.value); setDirty(true) }} aria-label="Rule name" />
        {rule.status === 'draft' && !active && <Chip tone="info">Draft</Chip>}
        {dirty && <span className="ez-meta">{restored ? `Unsaved · restored from v${restored}` : 'Unsaved changes'}</span>}
        <div className="grow" />
        <span className="small muted"><span className="ez-mono">{rule.runs.toLocaleString()}</span> runs · last <span className="ez-mono">{rule.last}</span></span>
        <div className="row small"><Switch on={active} onChange={(v) => { setActive(v); setDirty(true) }} label="Rule active" /> On</div>
        <Button onClick={runTest}>Test run</Button>
        <Button variant="primary" disabled={!dirty} onClick={save}>Save rule</Button>
        <Menu align="right" width={190} trigger={<Button variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More rule actions" />}>
          <MenuItem icon={History} onClick={() => setHistory(true)}>Version history</MenuItem>
          <MenuItem icon={Copy} onClick={onDuplicate}>Duplicate rule</MenuItem>
          <MenuSep />
          <MenuItem icon={Trash2} danger onClick={onDelete}>Delete rule</MenuItem>
        </Menu>
      </div>

      <div className="automations-builder">
        <div className="automations-canvas">
          {steps.map((s, i) => {
            const K = KIND[s.kind]
            const meta = stepMeta(s)
            return (
              <div key={s.id} className="automations-stepwrap">
                <button type="button" className={cx('automations-step', sel === s.id && 'on', s.kind)} aria-pressed={sel === s.id} onClick={() => select(s.id)}>
                  <span className="automations-stepicon"><K.icon strokeWidth={1.8} aria-hidden="true" /></span>
                  <span className="grow" style={{ textAlign: 'left' }}>
                    <span className="ez-overline automations-kind">{K.label}{s.section ? ` · ${s.section}` : ''}</span>
                    <span className="ez-row-title automations-block">{s.title}</span>
                    {s.kind === 'branch' && s.yes ? (
                      <span className="automations-paths"><span><b>Yes</b> {s.yes}</span><span><b>No</b> {s.no}</span></span>
                    ) : meta && <span className="ez-meta automations-block">{meta}</span>}
                    {stepProblem(s) && <span className="automations-block xs bad">Will fail: {stepProblem(s)}</span>}
                  </span>
                  {usesAi(s) && <span className="automations-ai" title="Uses built-in AI"><Sparkles strokeWidth={1.8} size={14} aria-label="Uses built-in AI" /></span>}
                </button>
                {s.kind === 'branch' && (
                  <div className="automations-lanes" aria-label="Branch paths">
                    {[['Yes', s.yes ?? 'Continue'], ['No', s.no ?? 'Stop']].map(([k, v]) => (
                      <button key={k} type="button" className={cx('automations-lane', sel === s.id && 'on')} onClick={() => select(s.id)}>
                        <span className="ez-overline">If {k.toLowerCase()}</span>
                        <span className="small">{v === 'Continue' ? 'Go on to the next step' : v === 'Stop' ? 'End the run' : v}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="automations-link">
                  <Menu trigger={<button type="button" className="automations-add" aria-label="Add step"><Plus strokeWidth={1.8} aria-hidden="true" /></button>} width={180}>
                    <MenuLabel>Add step</MenuLabel>
                    <MenuItem icon={Funnel} onClick={() => insertAfter(i, 'condition')}>Condition</MenuItem>
                    <MenuItem icon={Split} onClick={() => insertAfter(i, 'branch')}>Branch</MenuItem>
                    <MenuItem icon={Hourglass} onClick={() => insertAfter(i, 'wait')}>Wait</MenuItem>
                    <MenuItem icon={UserCheck} onClick={() => insertAfter(i, 'approval')}>Approval</MenuItem>
                    <MenuItem icon={Play} onClick={() => insertAfter(i, 'action')}>Action</MenuItem>
                  </Menu>
                </div>
              </div>
            )
          })}
          <div className="ez-overline automations-end">End</div>
        </div>

        <div className="stack" ref={settingsRef}>
          <Panel title={cur ? `${KIND[cur.kind].label} settings` : 'Step settings'}
            actions={cur && cur.kind !== 'trigger' && (
              <>
                <Button size="sm" variant="ghost" iconOnly icon={ArrowUp} aria-label="Move step up" disabled={idx <= 1} onClick={() => move(-1)} />
                <Button size="sm" variant="ghost" iconOnly icon={ArrowDown} aria-label="Move step down" disabled={idx >= steps.length - 1} onClick={() => move(1)} />
                <Button size="sm" variant="ghost" iconOnly icon={Copy} aria-label="Duplicate step" onClick={duplicateStep} />
                <Button size="sm" variant="ghost" iconOnly className="danger" icon={Trash2} aria-label="Remove step" onClick={() => remove(cur.id)} />
              </>
            )}>
            {cur ? <StepSettings key={cur.id} step={cur} onChange={(p) => patch(cur.id, p)} /> : <p className="muted small">Select a step.</p>}
            {cur && usesAi(cur) && (
              <p className="xs muted automations-ailine"><Sparkles strokeWidth={1.8} size={14} aria-hidden="true" /><span>Built-in AI · 1 credit per run. {aiSourceLine(ai)}. <Link to={AI_SETTINGS_HREF} className="au-a">AI settings</Link></span></p>
            )}
          </Panel>
          <Panel title="Rule settings">
            <div className="stack">
              <Field label="Category" hint="Rules that fire on the same event run in their order on All rules.">
                <Select options={categoriesOf(rules)} value={opts.category} onChange={(e) => setOpt({ category: e.target.value })} />
              </Field>
              <Field label="Countries">
                <div className="stack sm">
                  <div className="row"><Globe strokeWidth={1.8} className="faint" size={16} aria-hidden="true" /><Segmented items={SCOPE_MODES} value={scope.mode} onChange={(mode) => { setScope({ ...scope, mode }); setDirty(true) }} /></div>
                  {scope.mode !== 'all' && <Input placeholder="Countries, separated by commas" aria-label="Countries" value={scope.countries} onChange={(e) => { setScope({ ...scope, countries: e.target.value }); setDirty(true) }} />}
                  <div className="xs muted">{scope.mode === 'all' ? 'Runs for visitors and contacts in every country.' : scope.mode === 'only' ? 'Runs only for visitors and contacts in these countries.' : 'Runs everywhere except these countries.'}</div>
                </div>
              </Field>
              <div className="stack sm">
                <div className="row between small"><span>Pause after failed runs in a row</span><Switch on={!!opts.pauseAfter} onChange={(v) => setOpt({ pauseAfter: v ? 3 : null })} label="Pause the rule after failed runs in a row" /></div>
                {opts.pauseAfter && (
                  <div className="automations-cond2"><Input type="number" min={1} max={10} aria-label="Failed runs in a row" value={opts.pauseAfter} onChange={(e) => setOpt({ pauseAfter: Math.min(10, Math.max(1, parseInt(e.target.value, 10) || 1)) })} /><span className="xs muted automations-mid">failed runs in a row, then the rule is paused</span></div>
                )}
              </div>
              <Field label="When a run fails" hint="After 3 retries. Every failure is also listed in Failures.">
                <Select options={ON_ERROR.map((o) => o.label)} value={ON_ERROR.find((o) => o.id === opts.onError)?.label} onChange={(e) => setOpt({ onError: ON_ERROR.find((o) => o.label === e.target.value).id })} />
              </Field>
            </div>
          </Panel>
        </div>
      </div>

      <Confirm open={leaving} onClose={() => setLeaving(false)} onConfirm={onBack} title="Discard unsaved changes?" confirmLabel="Discard changes" cancelLabel="Keep editing" danger>
        Your changes to “{name}” have not been saved.
      </Confirm>
      <Modal open={!!test} onClose={() => setTest(null)} title="Test run" width={520}
        footer={<><span className="xs muted grow">{test?.ai ? `A test checks every step. Nothing is sent or changed. AI steps used ${test.ai} ${test.ai === 1 ? 'credit' : 'credits'}.` : 'A test checks every step. Nothing is sent or changed.'}</span><Button onClick={() => setTest(null)}>Close</Button></>}>
        {test && (
          <div className="stack">
            <Alert tone={testFails ? 'warning' : 'success'}>{testFails ? `${testFails} ${testFails === 1 ? 'step' : 'steps'} would fail. Fix ${testFails === 1 ? 'it' : 'them'} before you turn the rule on.` : `All ${test.rows.length} steps can run.`}</Alert>
            <div className="small muted">{test.sample ? <>Sample event: {test.sample}</> : 'This rule has not run yet, so only its settings were checked.'}</div>
            <div className="automations-timeline">
              {test.rows.map((r, i) => (
                <div key={i} className={`automations-tl ${r.error ? 'bad' : 'ok'}`}>
                  <span className="automations-tldot" />
                  <div className="grow">
                    <div className="row between"><span>{i + 1}. {r.title}</span><span className="ez-meta">{KIND[r.kind].label}</span></div>
                    {r.error && <div className="small bad">{r.error}{r.error === 'Out of AI credits' && <> · <Link to={AI_SETTINGS_HREF} className="au-a">Add credits</Link></>}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
      <Drawer open={history} onClose={() => setHistory(false)} title="Version history">
        <div className="stack">
          <p className="small muted">Each save keeps a version. Restoring loads it into the editor; save to make it live.</p>
          {versionsOf(rule).map((ver, i) => (
            <div key={ver.v} className="automations-ver">
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="row"><b className="ez-mono">v{ver.v}</b>{i === 0 && <Chip tone="ok">Live</Chip>}</div>
                <div className="small">{ver.note}</div>
                <div className="ez-meta">{ver.by} · <span className="ez-mono">{ver.at}</span> · <span className="ez-mono">{(ver.steps ?? rule.steps).length}</span> steps</div>
              </div>
              {i > 0 && <Button size="sm" onClick={() => restore(ver)}>Restore this version</Button>}
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  )
}

function StepSettings({ step, onChange }) {
  const shifts = useShifts()
  if (step.kind === 'trigger') {
    const sec = step.section || 'Conversations'
    const evs = TRIGGERS[sec] || []
    const shiftNames = shifts.map((s) => s.name)
    const onShifts = step.shifts ?? shiftNames.filter((n) => (step.detail ?? '').includes(n))
    return (
      <div className="stack">
        <Field label="Section">
          <Select options={TRIGGER_SECTIONS.includes(sec) ? TRIGGER_SECTIONS : [sec, ...TRIGGER_SECTIONS]} value={sec}
            onChange={(e) => onChange({ section: e.target.value, title: TRIGGERS[e.target.value]?.[0], detail: '', channels: undefined, shifts: undefined, commentsOn: undefined, store: undefined })} />
        </Field>
        <Field label="When">
          <Select options={evs.includes(step.title) ? evs : [step.title, ...evs]} value={step.title} onChange={(e) => onChange({ title: e.target.value })} />
        </Field>
        {hasChannels(step) && <ChipPicker label="Channels" all={CHANNEL_LIST} on={channelsOf(step)} onChange={(channels) => onChange({ channels })} everyHint="Runs for messages from every channel." />}
        {(step.title === 'Shift starts' || step.title === 'Shift ends') && <ChipPicker label="Shifts" all={shiftNames} on={onShifts} onChange={(v) => onChange({ shifts: v, detail: v.join(', ') })} everyHint="Runs for every shift in Settings, Shifts." />}
        {step.title === 'Comment received' && (
          <Field label="Comments on"><Segmented items={['Posts and ads', 'Posts only', 'Ads only']} value={step.commentsOn ?? 'Posts and ads'} onChange={(commentsOn) => onChange({ commentsOn })} /></Field>
        )}
        {sec === 'Ecommerce' && <Field label="Store"><Select options={['Acme Store · Shopify', 'All connected stores']} value={step.store ?? 'Acme Store · Shopify'} onChange={(e) => onChange({ store: e.target.value === 'Acme Store · Shopify' ? undefined : e.target.value })} /></Field>}
        <Field label="Filter" hint="Optional. Narrow down which events start this rule.">
          <Input value={step.detail} onChange={(e) => onChange({ detail: e.target.value })} />
        </Field>
      </div>
    )
  }
  if (step.kind === 'condition') return <Conditions step={step} onChange={onChange} />
  if (step.kind === 'wait') {
    const w = step.wait ?? { ...NEW_WAIT, n: parseInt(step.title.replace(/\D/g, ''), 10) || 1, unit: /hour/.test(step.title) ? 'hours' : /min/.test(step.title) ? 'minutes' : 'days', stop: /Stops/.test(step.detail ?? '') }
    const set = (p) => { const wait = { ...w, ...p }; onChange({ wait, title: waitTitle(wait), detail: waitDetail(wait) }) }
    return (
      <div className="stack">
        <Field label="Wait for">
          <div className="automations-cond2"><Input type="number" min={1} aria-label="Amount" value={w.n} onChange={(e) => set({ n: Math.max(1, parseInt(e.target.value, 10) || 1) })} /><Select options={['days', 'hours', 'minutes']} aria-label="Unit" value={w.unit} onChange={(e) => set({ unit: e.target.value })} /></div>
        </Field>
        <Field label="Then continue at"><Select options={['—', 'Next business day 09:00', 'Next shift start', 'Contact timezone 09:00']} value={w.until} onChange={(e) => set({ until: e.target.value })} /></Field>
        <div className="row small"><Switch on={w.stop} onChange={(stop) => set({ stop })} label="Stop on reply" /> Stop this run if the contact replies</div>
      </div>
    )
  }
  if (step.kind === 'approval') return <ApprovalSettings step={step} onChange={onChange} />
  if (step.kind === 'branch') {
    const paths = ['Continue', 'Stop', ...ACTIONS]
    const yes = step.yes ?? 'Continue', no = step.no ?? 'Stop'
    const set = (p) => { const n = { yes, no, ...p }; onChange({ ...n, detail: `Yes → ${n.yes} · No → ${n.no}` }) }
    return (
      <div className="stack">
        <Field label="Branch on"><Input value={step.title} onChange={(e) => onChange({ title: e.target.value })} /></Field>
        <Field label="If yes"><Select options={paths} value={yes} onChange={(e) => set({ yes: e.target.value })} /></Field>
        <Field label="If no" hint="Each path runs one action. Continue goes on to the next step, Stop ends the run."><Select options={paths} value={no} onChange={(e) => set({ no: e.target.value })} /></Field>
      </div>
    )
  }
  return <ActionSettings step={step} onChange={onChange} />
}

/* ---------- Approval: the run pauses until a person approves (Zapier Human in the Loop) ---------- */
function ApprovalSettings({ step, onChange }) {
  const a = step.approval ?? NEW_APPROVAL
  const set = (p) => onChange({ approval: { ...a, ...p } })
  return (
    <div className="stack">
      <Field label="Step name"><Input value={step.title} onChange={(e) => onChange({ title: e.target.value })} /></Field>
      <Field label="Who approves"><Select options={TEAM.map((m) => m.name)} value={a.who} onChange={(e) => set({ who: e.target.value })} /></Field>
      <Field label="Question" hint="Shown to the approver with the record. Use {contact.name}, {order.total} to insert values.">
        <Input value={a.ask} onChange={(e) => set({ ask: e.target.value })} />
      </Field>
      <Field label="If nobody answers">
        <div className="automations-cond2">
          <Input type="number" min={1} aria-label="Hours" value={a.hours} onChange={(e) => set({ hours: Math.max(1, parseInt(e.target.value, 10) || 1) })} />
          <Select aria-label="Then" options={['hours, then stop', 'hours, then continue']} value={a.onTimeout === 'continue' ? 'hours, then continue' : 'hours, then stop'} onChange={(e) => set({ onTimeout: e.target.value.endsWith('continue') ? 'continue' : 'stop' })} />
        </div>
      </Field>
      <p className="small muted">The run waits here. {a.who.split(' ')[0]} approves or declines it in Run history. Declined runs stop.</p>
    </div>
  )
}

const waitTitle = (w) => `Wait ${w.n} ${w.n === 1 ? w.unit.replace(/s$/, '') : w.unit}`
const waitDetail = (w) => [w.until !== '—' && `Until ${w.until}`, w.stop && 'Stops if the contact replies'].filter(Boolean).join(' · ')

/* ---------- Actions ---------- */
const NEW_TASK = { title: 'Follow up with {contact.name}', to: 'team', team: 'Support', person: 'Rafi Hasan', method: 'round-robin', due: 'sla', hours: 4, link: true }
const NEW_ASSIGN = { team: 'Support', method: 'round-robin' }
const TASK_VARS = ['{contact.name}', '{request.id}', '{request.topic}', '{product.name}', '{channel.name}']
const DUE = [{ id: 'sla', label: 'Within SLA' }, { id: 'hours', label: 'In N hours' }, { id: 'shift', label: 'End of shift' }]
const METHOD_SHORT = { 'round-robin': 'round robin, one person on shift', 'whole-team': 'whole team, first to claim' }
const dueText = (t) => (t.due === 'hours' ? `due in ${t.hours} h` : t.due === 'shift' ? 'due end of shift' : 'due within SLA')
function taskSummary(t) {
  const who = t.to === 'person' ? t.person : `${t.team}, ${t.method === 'whole-team' ? 'whole team' : 'round robin'}`
  return `“${t.title}” · ${who} · ${dueText(t)}${t.link ? ' · linked to the request' : ''}`
}
function assignSummary(a) { return `${a.team} · ${METHOD_SHORT[a.method]}` }
const chatSummary = (c) => `${c.channel}${c.message ? ` · "${c.message}"` : ''}`
const emailSummary = (e) => (e.template === 'No template' ? `No template · "${e.subject ?? ''}"` : `Template: ${e.template}`)

function ActionSettings({ step, onChange }) {
  const { boards } = useBoards()
  useStore(chatAppsStore) // private Slack channels show once the app is invited
  const sec = step.section || 'Conversations'
  const acts = ACTIONS_BY_SECTION[sec] ?? []
  const problem = stepProblem(step)

  /** Defaults for an action that has its own settings. */
  const defaults = (title) => {
    if (title === 'Create task') { const task = step.task ?? NEW_TASK; return { task, detail: taskSummary(task) } }
    if (title === 'Assign to team') { const assign = step.assign ?? NEW_ASSIGN; return { assign, detail: assignSummary(assign) } }
    if (title === 'Send Slack message') { const chat = { channel: SLACK_CHANNELS[0], message: '' }; return { chat, detail: chatSummary(chat) } }
    if (title === 'Send Discord message') { const chat = { channel: DISCORD_CHANNELS[0], message: '' }; return { chat, detail: chatSummary(chat) } }
    if (title === 'Send email') { const email = { template: EMAIL_TEMPLATES[0].name }; return { email, detail: emailSummary(email) } }
    if (title === 'Create card' || title === 'Move card') { const card = cardDefault(boards); return { card, detail: cardSummary(card, boards, title) } }
    if (title === 'Send WhatsApp template') return { wa: WA_TEMPLATES[0], detail: `Template: ${WA_TEMPLATES[0]}` }
    return { detail: '' }
  }
  const pickAction = (title) => onChange({ title, ...defaults(title) })
  const pickSection = (section) => { const title = ACTIONS_BY_SECTION[section][0]; onChange({ section, title, ...defaults(title) }) }

  const chat = step.chat ?? { channel: (step.detail.match(/#[\w-]+/) ?? [''])[0], message: '' }
  const chatChannels = step.title === 'Send Slack message' ? slackChannels(SLACK_CHANNELS) : DISCORD_CHANNELS
  const setChat = (p) => { const c = { ...chat, ...p }; onChange({ chat: c, detail: chatSummary(c) }) }
  const email = step.email ?? { template: 'No template', subject: step.detail }
  const setEmail = (p) => { const e = { ...email, ...p }; onChange({ email: e, detail: emailSummary(e) }) }
  const card = step.card ?? cardDefault(boards)
  const setCard = (p) => { const c = { ...card, ...p }; onChange({ card: c, detail: cardSummary(c, boards, step.title) }) }
  const board = boards.find((b) => b.id === card.board)
  const lists = board ? board.lists.filter((l) => !l.archived).map((l) => l.name) : []

  return (
    <div className="stack">
      <Field label="Section"><Select options={ACTION_SECTIONS.includes(sec) ? ACTION_SECTIONS : [sec, ...ACTION_SECTIONS]} value={sec} onChange={(e) => pickSection(e.target.value)} /></Field>
      <Field label="Action">
        <Select options={acts.includes(step.title) ? acts : [step.title, ...acts]} value={step.title} onChange={(e) => pickAction(e.target.value)} />
      </Field>
      {problem && <Alert tone="warning">{problem}</Alert>}
      {step.title === 'Create task' ? <TaskSettings task={step.task ?? NEW_TASK} onChange={(task) => onChange({ task, detail: taskSummary(task) })} />
        : step.title === 'Assign to team' ? <AssignSettings assign={step.assign ?? NEW_ASSIGN} onChange={(assign) => onChange({ assign, detail: assignSummary(assign) })} />
        : step.title === 'Send Slack message' || step.title === 'Send Discord message' ? (
          <>
            <Field label="Channel" hint={step.title === 'Send Slack message' ? 'Private channels show after the EzyDesk app is invited to them.' : 'Channels of the connected Discord server.'}>
              <Select options={chatChannels.includes(chat.channel) || !chat.channel ? chatChannels : [chat.channel, ...chatChannels]} value={chat.channel} onChange={(e) => setChat({ channel: e.target.value })} />
            </Field>
            <Field label="Message" hint="Use {contact.name}, {card.title}, {request.id} to insert values.">
              <Textarea value={chat.message} onChange={(e) => setChat({ message: e.target.value })} />
            </Field>
          </>
        ) : step.title === 'Send email' ? (
          <>
            <Field label="Email template" hint="Templates are kept in Customers, Templates.">
              <Select options={['No template', ...EMAIL_TEMPLATES.map((t) => t.name)].includes(email.template) ? ['No template', ...EMAIL_TEMPLATES.map((t) => t.name)] : [email.template, 'No template', ...EMAIL_TEMPLATES.map((t) => t.name)]}
                value={email.template} onChange={(e) => setEmail({ template: e.target.value })} />
            </Field>
            {email.template === 'No template' && <Field label="Subject"><Input value={email.subject ?? ''} onChange={(e) => setEmail({ subject: e.target.value })} /></Field>}
          </>
        ) : step.title === 'Create card' || step.title === 'Move card' ? (
          <>
            <Field label="Board">
              <select className="vela-input ez-kit-control ez-kit-select select" value={card.board} onChange={(e) => { const b = boards.find((x) => x.id === e.target.value); setCard({ board: b.id, list: b.lists.find((l) => !l.archived)?.name ?? '' }) }}>
                {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="List"><Select options={lists.includes(card.list) ? lists : [card.list, ...lists]} value={card.list} onChange={(e) => setCard({ list: e.target.value })} /></Field>
            {step.title === 'Create card' && <Field label="Card title" hint="Use {contact.name}, {deal.company}, {monitor.name} to insert values."><Input value={card.title ?? ''} onChange={(e) => setCard({ title: e.target.value })} /></Field>}
          </>
        ) : step.title === 'Send WhatsApp template' ? (
          <Field label="WhatsApp template" hint="Approved templates from Settings, Channels.">
            <Select options={WA_TEMPLATES.includes(step.wa) || !step.wa ? WA_TEMPLATES : [step.wa, ...WA_TEMPLATES]} value={step.wa ?? WA_TEMPLATES[0]} onChange={(e) => onChange({ wa: e.target.value, detail: `Template: ${e.target.value}` })} />
          </Field>
        ) : (
          <Field label="Details" hint="Use {contact.name}, {card.title}, {request.id} to insert values.">
            <Textarea value={step.detail} onChange={(e) => onChange({ detail: e.target.value })} />
          </Field>
        )}
    </div>
  )
}
const cardDefault = (boards) => ({ board: boards[0]?.id, list: boards[0]?.lists.find((l) => !l.archived)?.name ?? '', title: '' })
const cardSummary = (c, boards, action) => `${boards.find((b) => b.id === c.board)?.name ?? 'Board'} · list ${c.list}${action === 'Create card' && c.title ? ` · "${c.title}"` : ''}`

function TeamPicker({ team, method, onChange }) {
  const [teams] = useStore(teamsStore)
  const names = teams.map((t) => t.name)
  const methodOf = (name) => teams.find((t) => t.name === name)?.method ?? 'round-robin'
  const cur = ASSIGN_METHODS.find((m) => m.id === method)
  return (
    <>
      <Field label="Team">
        <Select options={names.includes(team) ? names : [team, ...names]} value={team} onChange={(e) => onChange({ team: e.target.value, method: methodOf(e.target.value) })} />
      </Field>
      <Field label="Assignment" hint={cur?.desc}>
        <Select options={ASSIGN_METHODS.map((m) => m.label)} value={cur?.label}
          onChange={(e) => onChange({ method: ASSIGN_METHODS.find((m) => m.label === e.target.value).id })} />
      </Field>
    </>
  )
}

function AssignSettings({ assign, onChange }) {
  return (
    <div className="stack">
      <TeamPicker team={assign.team} method={assign.method} onChange={(p) => onChange({ ...assign, ...p })} />
      <p className="small muted">The request or conversation moves to this team. <Link to="/settings/members?tab=teams" className="au-a">Edit team members in Settings</Link>.</p>
    </div>
  )
}

function TaskSettings({ task, onChange }) {
  const set = (p) => onChange({ ...task, ...p })
  return (
    <div className="stack">
      <Field label="Task title" hint="Click a value below to add it to the title.">
        <Input value={task.title} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <div className="row wrap automations-vars">
        {TASK_VARS.map((v) => (
          <button key={v} type="button" className="ez-chip-tab automations-chpick ez-mono" onClick={() => set({ title: `${task.title.trimEnd()} ${v}` })}>{v}</button>
        ))}
      </div>
      <Field label="Assign to">
        <Segmented value={task.to} onChange={(to) => set({ to })} items={[{ id: 'team', label: 'Team' }, { id: 'person', label: 'Person' }]} />
      </Field>
      {task.to === 'team'
        ? <TeamPicker team={task.team} method={task.method} onChange={set} />
        : <Field label="Person"><Select options={TEAM.map((m) => m.name)} value={task.person} onChange={(e) => set({ person: e.target.value })} /></Field>}
      <Field label="Due">
        <div className={cx('automations-due', task.due === 'hours' && 'two')}>
          <Select options={DUE.map((d) => d.label)} value={DUE.find((d) => d.id === task.due).label} onChange={(e) => set({ due: DUE.find((d) => d.label === e.target.value).id })} />
          {task.due === 'hours' && <Input type="number" min={1} value={task.hours} aria-label="Hours" onChange={(e) => set({ hours: Math.max(1, parseInt(e.target.value, 10) || 1) })} />}
        </div>
      </Field>
      <div className="row small">
        <Checkbox checked={task.link} onChange={(link) => set({ link })} label="Link to the request" />
        Link the task to the request or conversation that started this rule
      </div>
    </div>
  )
}

/* ---------- Conditions: rows are saved on the step ---------- */
const condTitle = (rows) => rows.map((r, i) => `${i > 0 ? `${r.join ?? 'and'} ` : ''}${r.field} ${r.op} ${r.v}`.trim()).join(' ')
function Conditions({ step, onChange }) {
  const rows = step.conds ?? [{
    field: CONDITION_FIELDS.find((f) => step.title.toLowerCase().includes(f.toLowerCase())) ?? 'Contact tag', op: 'is',
    v: step.title.replace(/^.*\b(is|has tag)\s+/i, ''),
  }]
  const setRows = (next) => onChange({ conds: next, title: condTitle(next) })
  const setRow = (i, p) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)))
  return (
    <div className="stack">
      <Field label="If">
        <div className="stack sm">
          {rows.map((r, i) => (
            <div key={i} className="stack sm">
              {i > 0 && <div className="automations-join"><Select options={['and', 'or']} value={r.join ?? 'and'} aria-label="Join" onChange={(e) => setRow(i, { join: e.target.value })} /></div>}
              <div className="row" style={{ gap: 6 }}>
                <div className="automations-cond automations-cond--stack grow">
                  <Select options={CONDITION_FIELDS.includes(r.field) ? CONDITION_FIELDS : [r.field, ...CONDITION_FIELDS]} value={r.field} aria-label="Field" onChange={(e) => setRow(i, { field: e.target.value })} />
                  <Select options={CONDITION_OPS} value={r.op} aria-label="Operator" onChange={(e) => setRow(i, { op: e.target.value })} />
                  <Input value={r.v} placeholder="Value" aria-label="Value" onChange={(e) => setRow(i, { v: e.target.value })} />
                </div>
                {rows.length > 1 && <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove condition" onClick={() => setRows(rows.filter((_, j) => j !== i))} />}
              </div>
            </div>
          ))}
        </div>
      </Field>
      <div><Button size="sm" variant="ghost" icon={Plus} onClick={() => setRows([...rows, { join: 'and', field: CONDITION_FIELDS[0], op: 'is', v: '' }])}>Add condition</Button></div>
      {step.detail && <div className="xs muted">{step.detail}</div>}
    </div>
  )
}

/** Multi-select chips saved on the step (channels, shifts). */
function ChipPicker({ label, all, on, onChange, everyHint }) {
  const toggle = (c) => { const next = on.includes(c) ? on.filter((x) => x !== c) : all.filter((x) => on.includes(x) || x === c); if (next.length) onChange(next) }
  return (
    <Field label={label} hint={on.length === all.length ? everyHint : `Only ${on.join(', ')}.`}>
      <div className="row wrap" style={{ gap: 6 }}>
        {all.map((c) => (
          <button key={c} type="button" className="ez-chip-tab automations-chpick" aria-pressed={on.includes(c)} onClick={() => toggle(c)}>{c}</button>
        ))}
      </div>
    </Field>
  )
}
