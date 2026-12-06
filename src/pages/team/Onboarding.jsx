import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, UserPlus, Archive, CircleCheck, ListChecks } from 'lucide-react'
import { PageHeader, Panel, Button, Avatar, Tabs, ListItem, Progress, Checkbox, Modal, Field, Select, Input, Table, Empty, Menu, MenuItem } from '../../components/ui'
import { toast, toastUndo, useStore } from '../settings/toast'
import { TEAM } from '../../data/mock'
import { useTasks, restoreTask } from '../../data/tasks'
import { onboardStore, templatesStore, startOnboarding, setStepDone, addStep, editStep, removeStep, setOnboardingStatus, stepDay, REMIND_BEFORE } from './store'
import { DEMO } from '../../data/clock'
import { dayLabel } from './data'

const PEOPLE_NAMES = TEAM.map((p) => p.name)
const TPL_WHO = ['New member', 'Buddy', 'IT', ...PEOPLE_NAMES]
const EMPTY_FORM = { name: '', template: 'Support agent', start: '2026-12-01', buddy: 'Mina Roy' }

export default function Onboarding() {
  const [list] = useStore(onboardStore)
  const [templates, setTemplates] = useStore(templatesStore)
  const tasks = useTasks()
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState(EMPTY_FORM)
  const [tab, setTab] = useState('active')
  const [sel, setSel] = useState(null)
  const [open, setOpen] = useState(false)
  const [stepForm, setStepForm] = useState(null) // { id?, phase, label, who }
  const [tpl, setTpl] = useState(null)           // template being edited (a copy)

  // ?id=<onboarding> (from a My work task or the invite toast): open that checklist.
  useEffect(() => {
    const o = list.find((x) => x.id === params.get('id'))
    if (!o) return
    setTab(o.status === 'active' ? 'active' : 'finished'); setSel(o.id)
    setParams({}, { replace: true })
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps

  const isDone = (s) => (s.taskId ? tasks.find((t) => t.id === s.taskId)?.done ?? s.done : s.done)
  const pct = (o) => { const all = o.phases.flatMap((ph) => ph.items); return [all.filter(isDone).length, all.length] }
  const shown = list.filter((o) => (tab === 'active' ? o.status === 'active' : o.status !== 'active'))
  const p = shown.find((x) => x.id === sel) ?? shown[0]
  const [d, t] = p ? pct(p) : [0, 0]
  const whoOptions = p ? [...new Set([p.name, ...PEOPLE_NAMES, 'IT'])] : []

  const start = () => {
    const name = form.name.includes('@') ? form.name.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : form.name.trim()
    const o = startOnboarding({ ...form, name })
    const made = o.phases.flatMap((ph) => ph.items).filter((s) => s.taskId).length
    setSel(o.id); setOpen(false); setTab('active'); setForm(EMPTY_FORM)
    toast(`Onboarding started for ${name}. ${made} steps are now tasks in their assignee's My work.`)
  }
  const saveStep = () => {
    const label = stepForm.label.trim()
    if (stepForm.id) editStep(p.id, stepForm.id, label, stepForm.who, stepForm.due)
    else addStep(p.id, stepForm.phase, label, stepForm.who, stepForm.due)
    setStepForm(null)
  }
  const deleteStep = () => {
    const { before, gone } = removeStep(p.id, stepForm.id)
    setStepForm(null)
    toastUndo('Step deleted', () => { onboardStore.set(before); if (gone) restoreTask(gone.task, gone.index) })
  }
  const setStatus = (o, status, text) => {
    const prev = o.status
    setOnboardingStatus(o.id, status); setSel(null)
    toastUndo(text, () => setOnboardingStatus(o.id, prev))
  }
  const saveTpl = () => {
    setTemplates((ts) => ts.map((x) => (x.id === tpl.id ? { ...tpl, phases: tpl.phases.map((ph) => ({ ...ph, items: ph.items.filter(([l]) => l.trim()) })) } : x)))
    toast(`"${tpl.name}" saved. New onboardings use it; active checklists keep their steps.`)
    setTpl(null)
  }
  const tplStep = (pi, si, patch) => setTpl((x) => ({ ...x, phases: x.phases.map((ph, i) => (i !== pi ? ph : { ...ph, items: patch === null ? ph.items.filter((_, j) => j !== si) : ph.items.map((it, j) => (j === si ? patch(it) : it)) })) }))

  return (
    <div>
      <PageHeader title="Onboarding" subtitle="Checklists for new team members. Each step is a task for its assignee."
        actions={<Button size="sm" variant="primary" icon={Plus} onClick={() => setOpen(true)}>Start onboarding</Button>} />
      <Tabs value={tab} onChange={(v) => { setTab(v); setSel(null) }} items={[{ id: 'active', label: 'In progress' }, { id: 'finished', label: 'Finished' }, { id: 'templates', label: 'Templates' }]} />

      {tab === 'templates' ? (
        <Panel pad={false}>
          <Table rows={templates} columns={[
            { key: 'name', label: 'Template', render: (r) => <span className="ez-row-title">{r.name}</span> },
            { key: 'steps', label: 'Steps', align: 'right', render: (r) => <span className="ez-mono xs muted">{r.phases.reduce((n, ph) => n + ph.items.length, 0)}</span> },
            { key: 'used', label: 'Used', align: 'right', render: (r) => <span className="xs muted"><span className="ez-mono">{r.used}</span> times</span> },
            { key: 'owner', label: 'Owner' },
            { key: 'x', label: '', align: 'right', render: (r) => <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setTpl(JSON.parse(JSON.stringify(r)))}>Edit steps</Button> },
          ]} />
        </Panel>
      ) : !p ? (
        <Panel pad={false}>
          <Empty icon={UserPlus} title={tab === 'active' ? 'No onboarding in progress' : 'Nothing finished yet'}
            action={tab === 'active' ? <Button icon={Plus} onClick={() => setOpen(true)}>Start onboarding</Button> : <Button onClick={() => setTab('active')}>Show in progress</Button>}>
            {tab === 'active' ? 'Start one when a new member joins.' : 'Finished and archived onboardings show here.'}
          </Empty>
        </Panel>
      ) : (
        <div className="team-split">
          <Panel pad={false}>
            {shown.map((x) => {
              const [a, b] = pct(x)
              return (
                <ListItem key={x.id} active={x.id === p.id} onClick={() => setSel(x.id)} lead={<Avatar name={x.name} size={32} />}
                  title={x.name} sub={`${x.role} · ${x.status === 'active' ? x.start : x.status === 'finished' ? 'Finished' : 'Archived'}`} right={<span className="ez-row__time">{a}/{b}</span>} />
              )
            })}
          </Panel>
          <Panel title={<span className="row">{p.name}<span className="ez-meta">{p.template} checklist · buddy {p.buddy}</span></span>}
            actions={p.status === 'active' ? (
              <>
                <Button size="sm" icon={CircleCheck} disabled={d < t} title={d < t ? 'Tick every step first' : undefined} onClick={() => setStatus(p, 'finished', `Onboarding finished for ${p.name}`)}>Finish</Button>
                <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost">More</Button>}>
                  <MenuItem icon={Plus} onClick={() => setStepForm({ phase: p.phases[p.phases.length - 1].name, label: '', who: p.name, due: '' })}>Add step</MenuItem>
                  <MenuItem icon={Archive} onClick={() => setStatus(p, 'archived', `Onboarding for ${p.name} archived`)}>Archive onboarding</MenuItem>
                </Menu>
              </>
            ) : <Button size="sm" onClick={() => setStatus(p, 'active', `Onboarding for ${p.name} reopened`)}>Reopen</Button>}>
            <div className="row team-progress-row">
              <div className="grow"><Progress value={t ? (d / t) * 100 : 0} /></div><span className="small"><span className="ez-mono">{d}/{t}</span> done</span>
            </div>
            <div className="stack">
              {p.phases.map((ph) => (
                <div key={ph.name}>
                  <div className="ez-overline team-overline">{ph.name}</div>
                  {ph.items.length === 0 && <div className="small muted team-check">No steps in this phase.</div>}
                  {ph.items.map((s) => {
                    const done = isDone(s)
                    return (
                      <div key={s.id} className="team-check">
                        <Checkbox key={`${s.id}-${done}`} checked={done} label={s.label} onChange={(v) => setStepDone(p.id, s.id, v)} />
                        <span className={`grow small ${done ? 'team-strike' : ''}`}>{s.label}</span>
                        {s.due && <span className={`xs ez-mono ${!done && s.due < DEMO.dateKey ? 'bad' : 'muted'}`} title={!done && s.due < DEMO.dateKey ? 'Overdue' : 'Due'}>{dayLabel(s.due)}</span>}
                        <span className="row xs muted" title={s.taskId ? `Task in ${s.who}'s My work` : undefined}><Avatar name={s.who} size={24} /><span className="team-hide-sm">{s.who}</span></span>
                        {p.status === 'active' && <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Edit step: ${s.label}`} onClick={() => setStepForm({ id: s.id, phase: ph.name, label: s.label, who: s.who, due: s.due ?? '' })} />}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

      <Modal open={!!stepForm} onClose={() => setStepForm(null)} title={stepForm?.id ? 'Edit step' : 'Add step'}
        footer={stepForm && <>
          {stepForm.id && <Button variant="ghost" icon={Trash2} onClick={deleteStep}>Delete step</Button>}
          <span className="grow" />
          <Button onClick={() => setStepForm(null)}>Cancel</Button>
          <Button variant="primary" disabled={!stepForm.label.trim()} onClick={saveStep}>{stepForm.id ? 'Save step' : 'Add step'}</Button>
        </>}>
        {stepForm && p && (
          <div className="stack">
            <Field label="Step"><Input autoFocus value={stepForm.label} onChange={(e) => setStepForm((f) => ({ ...f, label: e.target.value }))} placeholder="What needs doing?" /></Field>
            <div className="grid g2">
              {!stepForm.id && <Field label="Phase"><Select options={p.phases.map((ph) => ph.name)} value={stepForm.phase} onChange={(e) => setStepForm((f) => ({ ...f, phase: e.target.value }))} /></Field>}
              <Field label="Assignee" hint={stepForm.id ? undefined : 'A teammate gets it as a task in My work.'}><Select options={whoOptions} value={stepForm.who} onChange={(e) => setStepForm((f) => ({ ...f, who: e.target.value }))} /></Field>
            </div>
            <Field label="Due" hint={stepForm.id ? `Reminder ${p.remind && p.remind !== 'No reminder' ? p.remind : 'off'}.` : `Leave empty to use the phase default from the start date. Reminder ${p.remind && p.remind !== 'No reminder' ? p.remind : 'off'}.`}>
              <Input type="date" value={stepForm.due} onChange={(e) => setStepForm((f) => ({ ...f, due: e.target.value }))} />
            </Field>
          </div>
        )}
      </Modal>

      <Modal open={!!tpl} onClose={() => setTpl(null)} title={tpl ? `Edit template: ${tpl.name}` : ''} width={580}
        footer={<><Button onClick={() => setTpl(null)}>Cancel</Button><Button variant="primary" onClick={saveTpl}>Save template</Button></>}>
        {tpl && (
          <div className="stack">
            <Field label="Remind assignees" hint="Before each step is due, as a reminder on their My work task.">
              <Select options={REMIND_BEFORE} value={tpl.remind ?? '1 day before'} onChange={(e) => setTpl((x) => ({ ...x, remind: e.target.value }))} />
            </Field>
            <div className="xs muted">Day = days from the start date (day 0). Negative days are before the first day.</div>
            {tpl.phases.map((ph, pi) => (
              <div key={ph.name} className="stack sm">
                <div className="ez-overline team-overline">{ph.name}</div>
                {ph.items.map(([label, who, day], si) => (
                  <div key={si} className="row team-tpl-step">
                    <div className="grow"><Input value={label} aria-label={`Step ${si + 1} in ${ph.name}`} onChange={(e) => tplStep(pi, si, (it) => [e.target.value, it[1], it[2]])} /></div>
                    <div className="team-w-160"><Select options={TPL_WHO} value={who} aria-label="Assignee" onChange={(e) => tplStep(pi, si, (it) => [it[0], e.target.value, it[2]])} /></div>
                    <div className="team-w-80"><Input type="number" aria-label={`Due day for step ${si + 1}`} title="Day from start" value={stepDay(ph.name, label, day)} onChange={(e) => tplStep(pi, si, (it) => [it[0], it[1], Number(e.target.value)])} /></div>
                    <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Remove step: ${label}`} onClick={() => tplStep(pi, si, null)} />
                  </div>
                ))}
                <div><Button size="sm" variant="ghost" icon={Plus} onClick={() => setTpl((x) => ({ ...x, phases: x.phases.map((y, i) => (i === pi ? { ...y, items: [...y.items, ['', 'New member']] } : y)) }))}>Add step</Button></div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title="Start onboarding"
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={!form.name.trim()} onClick={start}>Start onboarding</Button></>}>
        <div className="stack">
          <Field label="New member"><Input placeholder="Name or email" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></Field>
          <div className="grid g2">
            <Field label="Checklist"><Select value={form.template} onChange={(e) => setForm((f) => ({ ...f, template: e.target.value }))} options={templates.map((x) => x.name)} /></Field>
            <Field label="Start date"><Input type="date" value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))} /></Field>
          </div>
          <Field label="Buddy"><Select value={form.buddy} onChange={(e) => setForm((f) => ({ ...f, buddy: e.target.value }))} options={['Mina Roy', 'Tanvir Ahmed', 'Kai Chen', 'Sara Ali']} /></Field>
          <div className="row xs muted"><ListChecks size={14} strokeWidth={1.8} aria-hidden="true" />Steps are due relative to the start date. Steps for a teammate show up as tasks in their My work, with a reminder {templates.find((x) => x.name === form.template)?.remind ?? '1 day before'}.</div>
        </div>
      </Modal>
    </div>
  )
}
