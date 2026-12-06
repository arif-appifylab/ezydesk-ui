import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, LayoutTemplate, Send, Copy, CalendarX, X, Settings, Save, Hand } from 'lucide-react'
import {
  PageHeader, Panel, Button, Chip, Avatar, Drawer, Modal, Field, Textarea, Checkbox, Select, Input,
  Menu, MenuItem, MenuLabel, MenuSep, Empty, Alert,
} from '../../components/ui'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast, toastUndo, useStore } from '../settings/toast'
import { useShifts } from '../../data/workspace'
import { PEOPLE, COVERAGE_MIN, shiftTypes, weekStart, addDays, isoOf, dayLabel } from './data'
import {
  scheduleStore, weekState, setWeek, gridFor, cellFlags, useLeave, useSwaps, useOffers, postOffer, withdrawOffer,
  useRotaTemplates, saveRotaTemplate, applyRotaTemplate, moveShift, planWeek,
} from './store'
import { AiSource, AiOut, useRunAi } from './ai'

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
/** "16–22 Nov 2026", "30 Nov – 6 Dec 2026" */
const weekLabel = (o) => {
  const a = weekStart(o), b = addDays(a, 6)
  return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MON[b.getMonth()]} ${b.getFullYear()}` : `${a.getDate()} ${MON[a.getMonth()]} – ${b.getDate()} ${MON[b.getMonth()]} ${b.getFullYear()}`
}
const TEAMS = ['All teams', ...new Set(PEOPLE.map((p) => p.team))]
const AI_OPTIONS = [
  ['workload', 'Workload-aware', 'People with fewer open tasks go first'],
  ['demand', 'Demand-based', 'People needed from chat volume, last 4 weeks'],
  ['fair', 'Fair rotation', 'Spreads nights and weekends evenly'],
  ['respect', 'Respect leave', 'Approved and pending leave requests'],
]
const AI_DEFAULT = { prompt: "Cover Saturday night. Keep rotation fair and don't give anyone more than 5 shifts.", workload: true, demand: true, fair: true, respect: true }
const DRAG = 'application/x-ezy-shift'

// A shift block. On the grid it can be dragged to another cell (mouse); the cell drawer does the same by keyboard or touch.
function Block({ t, drag }) {
  if (!t) return null
  return (
    <div className={`team-blk ${t.tone} ${drag ? 'team-blk--drag' : ''}`} draggable={!!drag}
      onDragStart={drag ? (e) => { e.stopPropagation(); e.dataTransfer.setData(DRAG, JSON.stringify(drag)); e.dataTransfer.effectAllowed = 'move' } : undefined}>
      <b>{t.name}</b><span>{t.hours}</span>
    </div>
  )
}

export default function Schedule() {
  const [sched] = useStore(scheduleStore)
  const leave = useLeave()
  const swaps = useSwaps()
  const offers = useOffers()
  const templates = useRotaTemplates()
  const types = shiftTypes(useShifts())
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [team, setTeam] = useState('All teams')
  const [offset, setOffset] = useState(0)
  const [edit, setEdit] = useState(null) // { name, day, shifts }
  const [ai, setAi] = useState(null) // { prompt, workload, demand, fair, respect, result? }
  const [runAi, aiOut, clearAiOut] = useRunAi('Internal agents')
  const [saveTpl, setSaveTpl] = useState(null) // template name being typed
  const [over, setOver] = useState(null) // cell key under a dragged shift
  // ?member=<name> (from a Directory profile): show only that person.
  const member = PEOPLE.some((p) => p.name === params.get('member')) ? params.get('member') : null
  useEffect(() => { if (member) setTeam('All teams') }, [member])

  const week = weekState(sched, offset)
  const { changes, published } = week
  const grid = useMemo(() => gridFor(offset, swaps, sched, offers), [offset, swaps, sched, offers])
  const flags = useMemo(() => cellFlags(offset, leave, swaps, offers), [offset, leave, swaps, offers])
  const weekIso = (d) => isoOf(addDays(weekStart(offset), d))
  const openShifts = offers.filter((o) => o.kind === 'open' && ['open', 'claimed'].includes(o.status) && days0(offset).includes(o.date))
  const days = DOW.map((short, i) => ({ id: i, short, date: addDays(weekStart(offset), i).getDate(), month: MON[addDays(weekStart(offset), i).getMonth()] }))
  const rows = PEOPLE.filter((p) => (member ? p.name === member : team === 'All teams' || p.team === team))
  const coverage = useMemo(() => ['M', 'E', 'N'].filter((s) => types[s]).map((s) => ({
    s, days: days.map((d) => ({ n: Object.entries(grid).filter(([name, r]) => r[d.id].includes(s) && !flags[`${name}-${d.id}`]?.leave).length, min: COVERAGE_MIN[s][d.id] })),
  })), [grid, flags]) // eslint-disable-line react-hooks/exhaustive-deps
  const gaps = coverage.flatMap((c) => c.days.filter((d) => d.n < d.min)).length

  const save = () => {
    setWeek(offset, (w) => ({ edits: { ...w.edits, [`${edit.name}-${edit.day}`]: edit.shifts }, changes: w.changes + 1, published: false }))
    setEdit(null)
  }
  // Plan with AI: one credit drafts the whole week from the prompt and the options; nothing changes until "Add to draft".
  const draftAi = () => runAi(() => setAi((a) => ({ ...a, result: planWeek(offset, a) })))
  const applyAi = () => {
    const { edits, lines } = ai.result
    const before = weekState(scheduleStore.get(), offset)
    const n = Object.keys(edits).length
    setWeek(offset, (w) => ({ edits: { ...w.edits, ...edits }, changes: w.changes + n, published: false, copied: true }))
    scheduleStore.set((s) => ({ ...s, aiNote: { offset, text: `AI draft for ${weekLabel(offset)}: ${lines.slice(0, 3).join('. ')}${lines.length > 3 ? `, and ${lines.length - 3} more` : ''}.` } }))
    setAi(null)
    toastUndo(`${n} change${n === 1 ? '' : 's'} added to the draft. Review, then publish.`, () => { setWeek(offset, before); scheduleStore.set((s) => ({ ...s, aiNote: null })) })
  }
  const openAi = () => { clearAiOut(); setAi({ ...AI_DEFAULT }) }
  const drop = (e, to) => {
    e.preventDefault(); setOver(null)
    const raw = e.dataTransfer.getData(DRAG)
    if (!raw || readOnly) return
    const from = JSON.parse(raw)
    if (moveShift(offset, from, to, from.code)) toast(`${types[from.code]?.name ?? 'Shift'} moved to ${to.name.split(' ')[0]}, ${days[to.day].short} ${days[to.day].date}. Saved to draft.`)
  }
  const postOpen = (c, d) => {
    const o = postOffer({ kind: 'open', date: weekIso(d), shift: c, reason: 'Coverage gap.' })
    toastUndo(`Open shift posted: ${types[c].name}, ${dayLabel(o.date)}. Qualified teammates can take it in Shift swaps.`, () => withdrawOffer(o.id))
  }
  const publish = () => {
    const before = week
    setWeek(offset, { changes: 0, published: true })
    toastUndo(`Schedule for ${weekLabel(offset)} published. Members with changed shifts are asked to confirm.`, () => setWeek(offset, before))
  }
  const copyWeek = (o, label) => {
    setWeek(o, (w) => ({ copied: true, published: false, changes: Math.max(1, w.changes) }))
    setOffset(o)
    toastUndo(label, () => setWeek(o, { copied: false, published: false, changes: 0, edits: {} }))
  }
  const target = offset <= 0 ? 1 : offset
  const applyTemplate = (t) => {
    const before = weekState(scheduleStore.get(), target)
    const n = applyRotaTemplate(target, t)
    setOffset(target)
    toastUndo(`"${t.name}" applied to ${weekLabel(target)} as a draft · ${n} cell${n === 1 ? '' : 's'} changed`, () => setWeek(target, before))
  }
  const saveTemplate = () => {
    const t = saveRotaTemplate(saveTpl, grid)
    setSaveTpl(null)
    toast(`Saved "${t.name}". Apply it to any coming week from Apply template.`)
  }
  const toggle = (id) => setEdit((e) => ({ ...e, shifts: e.shifts.includes(id) ? e.shifts.filter((x) => x !== id) : [...e.shifts, id] }))

  const empty = offset > 0 && !week.copied
  const readOnly = offset < 0
  const flag = edit && flags[`${edit.name}-${edit.day}`]
  const aiNote = sched.aiNote?.offset === offset ? sched.aiNote.text : null

  return (
    <div>
      <PageHeader title="Schedule" subtitle="Weekly shifts for Acme Inc. · times in GMT+6 (your timezone)"
        actions={<>
          <Menu align="right" width={240} trigger={<Button size="sm" icon={LayoutTemplate}>Apply template</Button>}>
            <MenuLabel>Apply to {weekLabel(target)}</MenuLabel>
            {templates.map((t) => <MenuItem key={t.id} onClick={() => applyTemplate(t)}>{t.name}</MenuItem>)}
            {!empty && <><MenuSep /><MenuItem icon={Save} onClick={() => setSaveTpl(`Week of ${weekLabel(offset).split(' ').slice(0, 2).join(' ')}`)}>Save this week as a template</MenuItem></>}
          </Menu>
          <Button size="sm" icon={Sparkles} disabled={readOnly} onClick={openAi}>Plan with AI</Button>
          <Button size="sm" variant="primary" icon={Send} disabled={published || readOnly || empty} onClick={publish}>
            {published ? 'Published' : `Publish ${changes} change${changes === 1 ? '' : 's'}`}</Button>
        </>} />

      <div className="row wrap between team-toolbar">
        <div className="row team-weeknav">
          <Button size="sm" iconOnly icon={ChevronLeft} aria-label="Previous week" disabled={offset <= -2} onClick={() => setOffset((o) => Math.max(-2, o - 1))} />
          <b className="ez-mono">{weekLabel(offset)}</b>
          <Button size="sm" iconOnly icon={ChevronRight} aria-label="Next week" disabled={offset >= 4} onClick={() => setOffset((o) => Math.min(4, o + 1))} />
          {offset !== 0 && <Button variant="ghost" size="sm" onClick={() => setOffset(0)}>Show this week</Button>}
        </div>
        <div className="row wrap">
          {!empty && !readOnly && (published
            ? <span className="ez-meta">Published{offset === 0 && <> · <span className="ez-mono">11/13</span> confirmed</>}</span>
            : <Chip tone="warn">Draft · {changes} unpublished</Chip>)}
          {!empty && !readOnly && gaps > 0 && <Chip tone="bad">{gaps} coverage gap{gaps > 1 ? 's' : ''}</Chip>}
          {readOnly && <span className="ez-meta">Past week · read only</span>}
          {member
            ? <span className="vela-tag">{member}<button type="button" className="vela-tag__close" aria-label={`Show everyone, not only ${member}`} onClick={() => setParams({}, { replace: true })}><X size={12} strokeWidth={1.8} aria-hidden="true" /></button></span>
            : <div className="team-w-160"><Select options={TEAMS} value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Team" /></div>}
        </div>
      </div>

      {aiNote && (
        <Alert tone="info" icon={Sparkles} className="team-alert">
          <div className="row"><span className="grow">{aiNote}</span><Button size="sm" variant="ghost" onClick={() => scheduleStore.set((s) => ({ ...s, aiNote: null }))}>Dismiss</Button></div>
        </Alert>
      )}

      {empty ? (
        <Panel>
          <Empty icon={CalendarX} title="No shifts drafted for this week"
            action={<Button icon={Copy} onClick={() => copyWeek(offset, `Week of 16 Nov copied to ${weekLabel(offset)} as a draft`)}>Copy week of 16 Nov</Button>}>
            Copy the current week as a starting point, or apply a template.
          </Empty>
        </Panel>
      ) : (
        <Panel pad={false}>
          <div className="team-sched-wrap">
            <div className="team-sched">
              <div className="team-sched-h">Member</div>
              {days.map((d) => (
                <div key={d.id} className={`team-sched-h ${offset === 0 && d.id === 1 ? 'today' : ''}`}>{d.short} <span className="ez-mono">{d.date}</span></div>
              ))}
              {rows.map((p) => (
                <Row key={p.name} p={p} cells={grid[p.name]} flags={flags} types={types} readOnly={readOnly} today={offset === 0 ? 1 : -1}
                  over={over} setOver={setOver} onDrop={drop}
                  onEdit={(day) => setEdit({ name: p.name, day, shifts: grid[p.name][day] })} />
              ))}
              {!member && openShifts.length > 0 && <OpenRow items={openShifts} types={types} offset={offset} onOpen={() => navigate('/team/swaps?tab=open')} />}
              {!member && coverage.map((c) => <CoverageRow key={c.s} c={c} name={types[c.s].name} onPost={readOnly ? null : (d) => postOpen(c.s, d)} />)}
            </div>
          </div>
        </Panel>
      )}

      <div className="row wrap xs muted team-legend">
        {Object.values(types).map((t) => <span key={t.id} className="row"><span className={`team-sw ${t.tone}`} />{t.name} {!t.rotating && <span className="ez-mono">{t.hours}</span>}</span>)}
        <span>Select a cell to edit, or drag a shift to another cell. Select a coverage gap to post an open shift. Members confirm after publish.</span>
        <Button size="sm" variant="link" icon={Settings} onClick={() => navigate('/settings/shifts')}>Edit shift types</Button>
      </div>

      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit ? `${edit.name} · ${days[edit.day].short} ${days[edit.day].date} ${days[edit.day].month}` : ''}
        footer={<><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" onClick={save}>Save to draft</Button></>}>
        {edit && (
          <div className="stack">
            <Field label="Shifts this day" hint="Pick two for a split day, e.g. Morning + On-call.">
              <div className="stack sm">
                {Object.values(types).map((t) => (
                  <label key={t.id} className="row team-pick">
                    <Checkbox key={`${edit.name}-${edit.day}-${t.id}`} checked={edit.shifts.includes(t.id)} onChange={() => toggle(t.id)} label={t.name} />
                    <span className="grow">{t.name}</span><span className="muted xs ez-mono">{t.rotating ? '24h from 09:00' : t.hours}</span>
                  </label>
                ))}
              </div>
            </Field>
            {flag && (
              <div className="row"><Chip tone={flag.tone}>{flag.label}</Chip>
                <Button size="sm" variant="ghost" onClick={() => navigate(`/team/${flag.to}`)}>Open request</Button></div>
            )}
            {flag?.leave && edit.shifts.length > 0 && <Alert tone="warning">{edit.name.split(' ')[0]} is on approved leave this day. A shift here will not be covered.</Alert>}
            <div className="small muted">Changes stay in draft until you publish. The member is asked to confirm.</div>
          </div>
        )}
      </Drawer>

      <Modal open={!!ai} onClose={() => setAi(null)} title={`Plan with AI · ${weekLabel(offset)}`} width={560}
        footer={ai && (ai.result
          ? <><Button onClick={() => setAi((a) => ({ ...a, result: null }))}>Back</Button><Button variant="primary" disabled={!Object.keys(ai.result.edits).length} onClick={applyAi}>Add to draft</Button></>
          : <><Button onClick={() => setAi(null)}>Cancel</Button><Button variant="primary" icon={Sparkles} disabled={!ai.prompt.trim()} onClick={draftAi}>Draft the week</Button></>)}>
        {ai && !ai.result && (
          <div className="stack">
            <Field label="What should the schedule do?" hint="Name days and shifts to cover, and a limit like “no more than 5 shifts”.">
              <Textarea value={ai.prompt} onChange={(e) => setAi((a) => ({ ...a, prompt: e.target.value }))} />
            </Field>
            <div className="stack sm small">
              {AI_OPTIONS.map(([k, l, h]) => (
                <div key={k} className="row"><Checkbox checked={ai[k]} label={l} onChange={(v) => setAi((a) => ({ ...a, [k]: v }))} /><span className="grow">{l}</span><span className="muted xs">{h}</span></div>
              ))}
            </div>
            <AiOut show={aiOut} />
            <AiSource />
          </div>
        )}
        {ai?.result && (
          <div className="stack">
            {ai.result.lines.length === 0
              ? <Alert tone="success">This week already meets the plan. Nothing to change.</Alert>
              : <ul className="team-ul">{ai.result.lines.map((l) => <li key={l}>{l}</li>)}</ul>}
            <div className="xs muted">{Object.keys(ai.result.edits).length} cells change. They go into the draft; nothing is published until you publish.</div>
            <AiSource />
          </div>
        )}
      </Modal>

      <Modal open={saveTpl !== null} onClose={() => setSaveTpl(null)} title="Save week as template"
        footer={<><Button onClick={() => setSaveTpl(null)}>Cancel</Button><Button variant="primary" disabled={!saveTpl?.trim()} onClick={saveTemplate}>Save template</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); if (saveTpl?.trim()) saveTemplate() }}>
          <Field label="Template name" hint={`Saves every member's shifts for ${weekLabel(offset)}, drafts included.`}>
            <Input autoFocus value={saveTpl ?? ''} onChange={(e) => setSaveTpl(e.target.value)} />
          </Field>
        </form>
      </Modal>
    </div>
  )
}

function Row({ p, cells, flags, types, readOnly, today, onEdit, over, setOver, onDrop }) {
  return (
    <>
      <div className="team-sched-who">
        <Avatar name={p.name} size={24} />
        <div className="truncate"><div className="truncate">{p.name}</div><div className="xs muted truncate">{p.role}</div></div>
      </div>
      {cells.map((c, i) => {
        const flag = flags[`${p.name}-${i}`]
        return (
          <button key={i} className={`team-sched-cell ${i === today ? 'today' : ''} ${over === `${p.name}-${i}` ? 'team-drop' : ''}`} disabled={readOnly} onClick={() => onEdit(i)}
            onDragOver={readOnly ? undefined : (e) => { if (e.dataTransfer.types.includes(DRAG)) { e.preventDefault(); setOver(`${p.name}-${i}`) } }}
            onDragLeave={() => setOver(null)} onDrop={(e) => onDrop(e, { name: p.name, day: i })}
            aria-label={`${p.name}, ${DOW[i]}: ${c.length ? c.map((s) => types[s]?.name ?? s).join(' and ') : 'off'}${flag ? `, ${flag.label}` : ''}`}>
            {c.length ? c.map((s) => <Block key={s} t={types[s]} drag={readOnly ? null : { name: p.name, day: i, code: s }} />) : <span className="muted xs">Off</span>}
            {flag && <span className={`team-flag ${flag.tone}`}>{flag.label}</span>}
          </button>
        )
      })}
    </>
  )
}

function CoverageRow({ c, name, onPost }) {
  return (
    <>
      <div className="team-sched-who team-cov-label"><span className="small muted">{name} coverage</span></div>
      {c.days.map((d, i) => (
        <div key={i} className="team-sched-cov">
          {d.min === 0 && d.n === 0 ? <span className="muted xs">—</span>
            : d.n < d.min && onPost
              ? <button type="button" className="xs bad strong team-idlink" title={`Post an open ${name} shift for ${DOW[i]}`} aria-label={`${name} ${DOW[i]}: ${d.n} of ${d.min}. Post an open shift`} onClick={() => onPost(i)}>{d.n}/{d.min}</button>
              : <span className={`xs ${d.n < d.min ? 'bad strong' : 'muted'}`}>{d.n}/{d.min}</span>}
        </div>
      ))}
    </>
  )
}

/** Open shifts posted for this week: one row above coverage. */
function OpenRow({ items, types, offset, onOpen }) {
  const start = weekStart(offset)
  return (
    <>
      <div className="team-sched-who team-cov-label"><Hand size={14} strokeWidth={1.8} aria-hidden="true" /><span className="small muted">Open shifts</span></div>
      {DOW.map((_, i) => {
        const iso = isoOf(addDays(start, i))
        const here = items.filter((o) => o.date === iso)
        return (
          <div key={i} className="team-sched-cov">
            {here.map((o) => (
              <button key={o.id} type="button" className="xs team-idlink" onClick={onOpen}>
                {types[o.shift]?.name} · {o.status === 'claimed' ? `taken by ${o.claimedBy.split(' ')[0]}` : 'open'}
              </button>
            ))}
          </div>
        )
      })}
    </>
  )
}

/** The seven ISO dates of a week. */
function days0(offset) { const s = weekStart(offset); return DOW.map((_, i) => isoOf(addDays(s, i))) }
