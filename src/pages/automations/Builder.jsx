import { useState } from 'react'
import { ArrowLeft, Zap, Funnel, Split, Hourglass, Play, Plus, Trash2, Globe, X } from 'lucide-react'
import { Button, Chip, Panel, Field, Input, Textarea, Select, Switch, Checkbox, Menu, MenuItem, MenuLabel, Segmented, cx } from '../../components/ui'
import { SECTIONS, TRIGGERS, ACTIONS, CONDITION_FIELDS } from './data'
import { toast, useStore } from '../settings/toast'
import { teamsStore } from '../settings/catalog'
import { TEAM, ASSIGN_METHODS } from '../../data/mock'

const CHANNEL_LIST = ['Website chat', 'Email', 'WhatsApp', 'Messenger', 'Instagram DMs', 'Telegram', 'SMS']
// Which channels a trigger listens on, read from its filter text
const channelsIn = (detail = '') => {
  const on = CHANNEL_LIST.filter((c) => detail.toLowerCase().includes(c.split(' ')[0].toLowerCase()))
  return on.length ? on : CHANNEL_LIST
}

const KIND = {
  trigger: { label: 'Trigger', icon: Zap },
  condition: { label: 'Condition', icon: Funnel },
  branch: { label: 'Branch', icon: Split },
  wait: { label: 'Wait', icon: Hourglass },
  action: { label: 'Action', icon: Play },
}

const NEW_STEP = {
  condition: { title: 'Contact has tag', detail: 'Country scope: all countries' },
  branch: { title: 'If condition is met', detail: 'Yes → next action · No → stop' },
  wait: { title: 'Wait 1 day', detail: 'Stops if the contact replies' },
  action: { section: 'Chat', title: 'Assign to team', detail: '' },
}

let uid = 100

export default function Builder({ rule, onBack, onSave }) {
  const [name, setName] = useState(rule.name)
  const [active, setActive] = useState(rule.status === 'active')
  const [steps, setSteps] = useState(rule.steps)
  const [sel, setSel] = useState(rule.steps[0]?.id)
  const [saved, setSaved] = useState(false)
  const cur = steps.find((s) => s.id === sel)

  const patch = (id, p) => { setSaved(false); setSteps((ss) => ss.map((s) => (s.id === id ? { ...s, ...p } : s))) }
  const insertAfter = (idx, kind) => {
    const s = { id: `n${uid++}`, kind, ...NEW_STEP[kind] }
    setSaved(false)
    setSteps((ss) => [...ss.slice(0, idx + 1), s, ...ss.slice(idx + 1)])
    setSel(s.id)
  }
  const remove = (id) => {
    setSaved(false)
    setSteps((ss) => ss.filter((s) => s.id !== id))
    setSel(steps[0]?.id)
  }

  return (
    <div>
      <div className="automations-bhead">
        <Button variant="ghost" iconOnly icon={ArrowLeft} onClick={onBack} aria-label="Back to rules" />
        <input className="automations-name" value={name} onChange={(e) => { setName(e.target.value); setSaved(false) }} aria-label="Rule name" />
        {rule.status === 'draft' && !active && <Chip tone="info">Draft</Chip>}
        <div className="grow" />
        <span className="small muted"><span className="ez-mono">{rule.runs.toLocaleString()}</span> runs · last <span className="ez-mono">{rule.last}</span></span>
        <div className="row small"><Switch on={active} onChange={setActive} label="Rule active" /> On</div>
        <Button onClick={() => toast(`Test run passed: ${steps.length} steps checked, nothing was changed`)}>Test run</Button>
        <Button variant="primary" onClick={() => { setSaved(true); onSave?.({ ...rule, name, steps, status: active ? 'active' : rule.status === 'draft' ? 'draft' : 'paused' }) }}>
          {saved ? 'Saved' : 'Save'}
        </Button>
      </div>

      <div className="automations-builder">
        <div className="automations-canvas">
          {steps.map((s, i) => {
            const K = KIND[s.kind]
            return (
              <div key={s.id} className="automations-stepwrap">
                <button className={cx('automations-step', sel === s.id && 'on', s.kind)} onClick={() => setSel(s.id)}>
                  <span className="automations-stepicon"><K.icon strokeWidth={1.8} aria-hidden="true" /></span>
                  <span className="grow" style={{ textAlign: 'left' }}>
                    <span className="ez-overline automations-kind">{K.label}{s.section ? ` · ${s.section}` : ''}</span>
                    <span className="ez-row-title automations-block">{s.title}</span>
                    <span className="ez-meta automations-block">{s.detail}</span>
                  </span>
                </button>
                <div className="automations-link">
                  <Menu trigger={<button className="automations-add" aria-label="Add step"><Plus strokeWidth={1.8} aria-hidden="true" /></button>} width={180}>
                    <MenuLabel>Add step</MenuLabel>
                    <MenuItem icon={Funnel} onClick={() => insertAfter(i, 'condition')}>Condition</MenuItem>
                    <MenuItem icon={Split} onClick={() => insertAfter(i, 'branch')}>Branch</MenuItem>
                    <MenuItem icon={Hourglass} onClick={() => insertAfter(i, 'wait')}>Wait</MenuItem>
                    <MenuItem icon={Play} onClick={() => insertAfter(i, 'action')}>Action</MenuItem>
                  </Menu>
                </div>
              </div>
            )
          })}
          <div className="ez-overline automations-end">End</div>
        </div>

        <Panel title={cur ? `${KIND[cur.kind].label} settings` : 'Step settings'}
          actions={cur && cur.kind !== 'trigger' && <Button size="sm" variant="ghost" className="danger" icon={Trash2} onClick={() => remove(cur.id)}>Remove</Button>}>
          {cur ? <StepSettings key={cur.id} step={cur} onChange={(p) => patch(cur.id, p)} /> : <p className="muted small">Select a step.</p>}
        </Panel>
      </div>
    </div>
  )
}

function StepSettings({ step, onChange }) {
  if (step.kind === 'trigger') {
    const sec = step.section || 'Chat'
    const evs = TRIGGERS[sec] || []
    return (
      <div className="stack">
        <Field label="Section">
          <Select options={SECTIONS} value={sec} onChange={(e) => onChange({ section: e.target.value, title: TRIGGERS[e.target.value]?.[0] })} />
        </Field>
        <Field label="When">
          <Select options={evs.includes(step.title) ? evs : [step.title, ...evs]} value={step.title} onChange={(e) => onChange({ title: e.target.value })} />
        </Field>
        {(sec === 'Chat' || (sec === 'Channels' && step.title !== 'Comment received') || step.title === 'Customer asks about order') && <ChannelPicker detail={step.detail} />}
        {step.title === 'Comment received' && (
          <Field label="Comments on"><Segmented items={['Posts and ads', 'Posts only', 'Ads only']} /></Field>
        )}
        {sec === 'Ecommerce' && <Field label="Store"><Select options={['Acme Store · Shopify', 'All connected stores']} /></Field>}
        {sec === 'Live visitors' && (
          <Field label="Audience" hint="Visitors on the website or in the app right now.">
            <Segmented items={['Everyone', 'Identified users', 'Anonymous']} />
          </Field>
        )}
        <Field label="Filter" hint="Optional. Narrow down which events start this rule.">
          <Input value={step.detail} onChange={(e) => onChange({ detail: e.target.value })} />
        </Field>
      </div>
    )
  }
  if (step.kind === 'condition') {
    return (
      <div className="stack">
        <Conditions step={step} />
        <div className="divider" />
        <Field label="Country scope" hint="Run this rule only for visitors and contacts in these countries.">
          <div className="row"><Globe strokeWidth={1.8} className="faint" size={16} aria-hidden="true" /><Segmented items={['All countries', 'Only these', 'All except']} /></div>
        </Field>
        <Input placeholder="Add countries…" defaultValue={step.detail.includes(':') && !step.detail.includes('all countries') ? step.detail.split(': ')[1] : ''} />
      </div>
    )
  }
  if (step.kind === 'wait') {
    return (
      <div className="stack">
        <Field label="Wait for">
          <div className="automations-cond2"><Input type="number" defaultValue={parseInt(step.title.replace(/\D/g, ''), 10) || 1} /><Select options={['days', 'hours', 'minutes']} /></div>
        </Field>
        <Field label="Or until"><Select options={['—', 'Next business day 09:00', 'Next shift start', 'Contact timezone 09:00']} /></Field>
        <div className="row small"><Switch on label="Stop on reply" /> Stop this run if the contact replies</div>
      </div>
    )
  }
  if (step.kind === 'branch') {
    return (
      <div className="stack">
        <Field label="Branch on"><Input value={step.title} onChange={(e) => onChange({ title: e.target.value })} /></Field>
        <Field label="Paths" hint="Each path runs its own actions."><Textarea value={step.detail} onChange={(e) => onChange({ detail: e.target.value })} /></Field>
      </div>
    )
  }
  const pickAction = (title) => {
    if (title === 'Create task') {
      const task = step.task ?? NEW_TASK
      return onChange({ title, task, detail: taskSummary(task) })
    }
    if (title === 'Assign to team') {
      const assign = step.assign ?? NEW_ASSIGN
      return onChange({ title, assign, detail: assignSummary(assign) })
    }
    onChange({ title })
  }
  return (
    <div className="stack">
      <Field label="Section"><Select options={SECTIONS} value={step.section || 'Chat'} onChange={(e) => onChange({ section: e.target.value })} /></Field>
      <Field label="Action">
        <Select options={ACTIONS.includes(step.title) ? ACTIONS : [step.title, ...ACTIONS]} value={step.title} onChange={(e) => pickAction(e.target.value)} />
      </Field>
      {step.title === 'Create task' ? <TaskSettings task={step.task ?? NEW_TASK} onChange={(task) => onChange({ task, detail: taskSummary(task) })} />
        : step.title === 'Assign to team' ? <AssignSettings assign={step.assign ?? NEW_ASSIGN} onChange={(assign) => onChange({ assign, detail: assignSummary(assign) })} />
        : (
          <Field label="Details" hint="Use {contact.name}, {card.title}, {request.id} to insert values.">
            <Textarea value={step.detail} onChange={(e) => onChange({ detail: e.target.value })} />
          </Field>
        )}
    </div>
  )
}

/* ---------- Create task / Assign to team ---------- */
const NEW_TASK = { title: 'Follow up with {customer}', to: 'team', team: 'Support', person: 'Rafi Hasan', method: 'round-robin', due: 'sla', hours: 4, link: true }
const NEW_ASSIGN = { team: 'Support', method: 'round-robin' }
const TASK_VARS = ['{customer}', '{request_id}', '{topic}', '{product}', '{channel}']
const DUE = [{ id: 'sla', label: 'Within SLA' }, { id: 'hours', label: 'In N hours' }, { id: 'shift', label: 'End of shift' }]
const METHOD_SHORT = { 'round-robin': 'round robin, one person on shift', 'whole-team': 'whole team, first to claim' }
const dueText = (t) => (t.due === 'hours' ? `due in ${t.hours} h` : t.due === 'shift' ? 'due end of shift' : 'due within SLA')
function taskSummary(t) {
  const who = t.to === 'person' ? t.person : `${t.team}, ${t.method === 'whole-team' ? 'whole team' : 'round robin'}`
  return `“${t.title}” · ${who} · ${dueText(t)}${t.link ? ' · linked to the request' : ''}`
}
const assignSummary = (a) => `${a.team} · ${METHOD_SHORT[a.method]}`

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
      <p className="small muted">The request or thread moves to this team. Members are set in Settings, Members & roles, Teams.</p>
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
      <label className="row small">
        <Checkbox checked={task.link} onChange={(link) => set({ link })} label="Link to the request" />
        Link the task to the request or conversation that started this rule
      </label>
    </div>
  )
}

function Conditions({ step }) {
  const [rows, setRows] = useState(() => step.conds
    ? step.conds.map((c, i) => ({ id: i + 1, ...c }))
    : [{ id: 1, v: step.title.replace(/^.*\b(is|has tag)\s+/i, '') }])
  return (
    <>
      <Field label="If">
        <div className="stack sm">
          {rows.map((r, i) => (
            <div key={r.id} className="stack sm">
            {i > 0 && <div className="automations-join"><Select options={['and', 'or']} defaultValue={r.join ?? 'and'} aria-label="Join" /></div>}
            <div className="row" style={{ gap: 6 }}>
              <div className="automations-cond automations-cond--stack grow">
                <Select options={CONDITION_FIELDS} defaultValue={r.field} aria-label="Field" />
                <Select options={['is', 'is not', 'is any of', 'contains', 'greater than', 'less than']} defaultValue={r.op} aria-label="Operator" />
                <Input defaultValue={r.v} placeholder="Value" />
              </div>
              {rows.length > 1 && <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove condition" onClick={() => setRows(rows.filter((x) => x.id !== r.id))} />}
            </div>
            </div>
          ))}
        </div>
      </Field>
      <div><Button size="sm" variant="ghost" icon={Plus} onClick={() => setRows([...rows, { id: Date.now(), v: '' }])}>Add condition</Button></div>
    </>
  )
}

function ChannelPicker({ detail }) {
  const [on, setOn] = useState(() => channelsIn(detail))
  const toggle = (c) => setOn((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]))
  return (
    <Field label="Channels" hint={on.length === CHANNEL_LIST.length ? 'Runs for messages from every channel.' : `Only ${on.join(', ')}.`}>
      <div className="row wrap" style={{ gap: 6 }}>
        {CHANNEL_LIST.map((c) => (
          <button key={c} type="button" className="ez-chip-tab automations-chpick" aria-pressed={on.includes(c)} onClick={() => toggle(c)}>{c}</button>
        ))}
      </div>
    </Field>
  )
}
