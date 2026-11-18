import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Sparkles, LayoutTemplate, Send, Copy, CalendarX } from 'lucide-react'
import {
  PageHeader, Panel, Button, Chip, Avatar, Segmented, Drawer, Modal, Field, Textarea, Checkbox,
  Menu, MenuItem, MenuLabel, Empty, Alert,
} from '../../components/ui'
import { useNavigate } from 'react-router-dom'
import { WEEK, SHIFT_TYPES, PEOPLE, COVERAGE_MIN, cellFlags, scheduleNow } from './data'
import { useToast } from '../projects/toast'

const WEEK_LABEL = (o) => {
  const starts = ['2–8 Nov', '9–15 Nov', '16–22 Nov', '23–29 Nov', '30 Nov – 6 Dec']
  return `${starts[o + 2] ?? 'Week'} 2026`
}

function Block({ id }) {
  const t = SHIFT_TYPES[id]
  return (
    <div className={`team-blk ${t.tone}`}>
      <b>{t.name}</b><span>{id === 'O' ? '24h' : t.hours}</span>
    </div>
  )
}

export default function Schedule() {
  const [grid, setGrid] = useState(scheduleNow)
  const [CELL_FLAGS] = useState(cellFlags)
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const [team, setTeam] = useState('All')
  const [offset, setOffset] = useState(0)
  const [copied, setCopied] = useState(false)
  const [changes, setChanges] = useState(0)
  const [published, setPublished] = useState(true)
  const [edit, setEdit] = useState(null) // { name, day, shifts }
  const [ai, setAi] = useState(false)
  const [aiNote, setAiNote] = useState(null)

  const rows = PEOPLE.filter((p) => team === 'All' || p.team === team)
  const coverage = useMemo(() => ['M', 'E', 'N'].map((s) => ({
    s, days: WEEK.map((d) => ({ n: Object.entries(grid).filter(([name, r]) => r[d.id].includes(s) && !CELL_FLAGS[`${name}-${d.id}`]?.leave).length, min: COVERAGE_MIN[s][d.id] })),
  })), [grid, CELL_FLAGS])
  const gaps = coverage.flatMap((c) => c.days.filter((d) => d.n < d.min)).length

  const save = () => {
    setGrid((g) => ({ ...g, [edit.name]: g[edit.name].map((c, i) => (i === edit.day ? edit.shifts : c)) }))
    setChanges((c) => c + 1); setPublished(false); setEdit(null)
  }
  const applyAi = () => {
    setGrid((g) => ({ ...g, 'Nadia Islam': g['Nadia Islam'].map((c, i) => (i === 5 ? ['N'] : i === 4 ? [] : c)) }))
    setChanges((c) => c + 2); setPublished(false); setAi(false)
    setAiNote('Moved Nadia Islam from Fri Night to Sat Night to close the Saturday gap. Mina Roy still covers Fri Night.')
  }
  const toggle = (id) => setEdit((e) => ({ ...e, shifts: e.shifts.includes(id) ? e.shifts.filter((x) => x !== id) : [...e.shifts, id] }))

  const empty = offset > 0 && !copied
  const readOnly = offset < 0
  const flag = edit && CELL_FLAGS[`${edit.name}-${edit.day}`]

  return (
    <div>
      <PageHeader title="Schedule" subtitle="Weekly shifts for Acme Inc. · times in GMT+6 (your timezone)"
        actions={<>
          <Menu align="right" width={240} trigger={<Button size="sm" icon={LayoutTemplate}>Templates</Button>}>
            <MenuLabel>Apply template</MenuLabel>
            {['Support 3-shift week', 'Engineering + on-call rotation', 'Holiday skeleton crew'].map((t) => (
              <MenuItem key={t} onClick={() => { if (offset < 0) { show('Past weeks are read only'); return } setOffset(1); setCopied(true); show(`"${t}" applied to 23–29 Nov as a draft`) }}>{t}</MenuItem>
            ))}
            <MenuLabel>Rotation</MenuLabel>
            <MenuItem onClick={() => show('Rotation saved: Morning and Night swap every 2 weeks from 30 Nov. Members are asked to confirm.')}>2 weeks Morning → 2 weeks Night</MenuItem>
          </Menu>
          <Button size="sm" icon={Sparkles} onClick={() => setAi(true)}>Plan with AI</Button>
          <Button size="sm" variant="primary" icon={Send} disabled={published || readOnly}
            onClick={() => { setPublished(true); setChanges(0); show('Schedule published. Members with changed shifts are asked to confirm.') }}>{published ? 'Published' : `Publish ${changes} change${changes === 1 ? '' : 's'}`}</Button>
        </>} />

      <div className="row wrap between team-toolbar">
        <div className="row team-weeknav">
          <Button size="sm" iconOnly icon={ChevronLeft} aria-label="Previous week" onClick={() => setOffset((o) => Math.max(-2, o - 1))} />
          <b className="ez-mono">{WEEK_LABEL(offset)}</b>
          <Button size="sm" iconOnly icon={ChevronRight} aria-label="Next week" onClick={() => setOffset((o) => Math.min(2, o + 1))} />
          {offset !== 0 && <Button variant="ghost" size="sm" onClick={() => setOffset(0)}>This week</Button>}
        </div>
        <div className="row wrap">
          {offset === 0 && (published
            ? <span className="ez-meta">Published · <span className="ez-mono">8/10</span> confirmed</span>
            : <Chip tone="warn">Draft · {changes} unpublished</Chip>)}
          {offset === 0 && gaps > 0 && <Chip tone="bad">{gaps} coverage gap{gaps > 1 ? 's' : ''}</Chip>}
          {readOnly && <span className="ez-meta">Past week · read only</span>}
          <Segmented size="sm" items={['All', 'Support', 'Engineering', 'Sales', 'Finance', 'Management']} value={team} onChange={setTeam} />
        </div>
      </div>

      {aiNote && offset === 0 && (
        <Alert tone="info" icon={Sparkles} className="team-alert">
          <div className="row"><span className="grow">{aiNote}</span><Button size="sm" variant="ghost" onClick={() => setAiNote(null)}>Dismiss</Button></div>
        </Alert>
      )}

      {empty ? (
        <Panel>
          <Empty icon={CalendarX} title="No shifts drafted for this week"
            action={<Button icon={Copy} onClick={() => setCopied(true)}>Copy week of 16 Nov</Button>}>
            Copy the current week as a starting point, or plan with AI.
          </Empty>
        </Panel>
      ) : (
        <Panel pad={false}>
          <div className="team-sched-wrap">
            <div className="team-sched">
              <div className="team-sched-h">Member</div>
              {WEEK.map((d) => (
                <div key={d.id} className={`team-sched-h ${offset === 0 && d.id === 1 ? 'today' : ''}`}>{d.short} <span className="ez-mono">{d.date}</span></div>
              ))}
              {rows.map((p) => (
                <Row key={p.name} p={p} cells={grid[p.name]} flags={CELL_FLAGS} readOnly={readOnly}
                  onEdit={(day) => setEdit({ name: p.name, day, shifts: grid[p.name][day] })} />
              ))}
              {coverage.map((c) => (
                <CoverageRow key={c.s} c={c} />
              ))}
            </div>
          </div>
        </Panel>
      )}

      <div className="row wrap xs muted team-legend">
        {Object.values(SHIFT_TYPES).map((t) => <span key={t.id} className="row"><span className={`team-sw ${t.tone}`} />{t.name} {t.id !== 'O' && <span className="ez-mono">{t.hours}</span>}</span>)}
        <span>Click a cell to edit. Members confirm after publish.</span>
      </div>

      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit ? `${edit.name} · ${WEEK[edit.day].short} ${WEEK[edit.day].date} Nov` : ''}
        footer={<><Button onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" onClick={save}>Save to draft</Button></>}>
        {edit && (
          <div className="stack">
            <Field label="Shifts this day" hint="Pick two for a split day, e.g. Morning + On-call.">
              <div className="stack sm">
                {Object.values(SHIFT_TYPES).map((t) => (
                  <label key={t.id} className="row team-pick">
                    <Checkbox key={`${edit.name}-${edit.day}-${t.id}`} checked={edit.shifts.includes(t.id)} onChange={() => toggle(t.id)} label={t.name} />
                    <span className="grow">{t.name}</span><span className="muted xs ez-mono">{t.id === 'O' ? '24h from 09:00' : t.hours}</span>
                  </label>
                ))}
              </div>
            </Field>
            {flag && (
              <div className="row"><Chip tone={flag.tone}>{flag.label}</Chip>
                <Button size="sm" variant="ghost" onClick={() => navigate(flag.label.startsWith('Swap') ? '/team/swaps' : '/team/leave')}>Open request</Button></div>
            )}
            <Field label="Note for member"><Textarea placeholder="Optional" /></Field>
            <div className="small muted">Changes stay in draft until you publish. The member is asked to confirm.</div>
          </div>
        )}
      </Drawer>

      <Modal open={ai} onClose={() => setAi(false)} title="Plan with AI" width={520}
        footer={<><Button onClick={() => setAi(false)}>Cancel</Button><Button variant="primary" icon={Sparkles} onClick={applyAi}>Draft changes</Button></>}>
        <div className="stack">
          <Field label="What should the schedule do?">
            <Textarea defaultValue="Cover Saturday night. Keep rotation fair and don't give anyone more than 5 shifts." />
          </Field>
          <div className="stack sm small">
            {[['Workload-aware', 'Reads open cards and tickets per person', true], ['Demand-based', 'Uses chat volume by hour from the last 4 weeks', true], ['Fair rotation', 'Spreads nights and weekends evenly', true], ['Respect leave and swaps', 'Approved and pending requests', true]].map(([l, h, on]) => (
              <div key={l} className="row"><Checkbox checked={on} label={l} /><span className="grow">{l}</span><span className="muted xs">{h}</span></div>
            ))}
          </div>
          <div className="xs muted">AI drafts changes only. You review them before publishing.</div>
        </div>
      </Modal>
      {toast}
    </div>
  )
}

function Row({ p, cells, flags: CELL_FLAGS, readOnly, onEdit }) {
  return (
    <>
      <div className="team-sched-who">
        <Avatar name={p.name} size={24} />
        <div className="truncate"><div className="truncate">{p.name}</div><div className="xs muted truncate">{p.role}</div></div>
      </div>
      {cells.map((c, i) => {
        const flag = CELL_FLAGS[`${p.name}-${i}`]
        return (
          <button key={i} className={`team-sched-cell ${i === 1 ? 'today' : ''}`} disabled={readOnly} onClick={() => onEdit(i)}>
            {c.length ? c.map((s) => <Block key={s} id={s} />) : <span className="muted xs">Off</span>}
            {flag && <span className={`team-flag ${flag.tone}`}>{flag.label}</span>}
          </button>
        )
      })}
    </>
  )
}

function CoverageRow({ c }) {
  return (
    <>
      <div className="team-sched-who team-cov-label"><span className="small muted">{SHIFT_TYPES[c.s].name} coverage</span></div>
      {c.days.map((d, i) => (
        <div key={i} className="team-sched-cov">
          {d.min === 0 && d.n === 0 ? <span className="muted xs">—</span>
            : <span className={`xs ${d.n < d.min ? 'bad strong' : 'muted'}`}>{d.n}/{d.min}</span>}
        </div>
      ))}
    </>
  )
}
