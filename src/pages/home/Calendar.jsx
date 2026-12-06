import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ChevronDown, Sparkles, ListFilter, Check, Video, Coffee, Clock, CalendarDays, CalendarSync, Download, Settings2, CalendarPlus } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Empty, Segmented, Checkbox, AvatarStack, Drawer, Menu, MenuItem, MenuLabel, MenuSep, Switch, cx } from '../../components/ui'
import TaskPanel from './TaskPanel'
import { buildIcs, blockEvent, meetingEvents, downloadIcs } from './ics'
import { toast as show, toastUndo, useStore } from '../settings/toast'
import { useAllEvents as useEvents } from '../../data/calendarStore'
import { shiftsOn } from '../team/store'
import { SHIFT_TYPES } from '../team/data'

const SW = 1.8
// Same accounts as Calendar › Availability › Connected calendars.
const CONNECTED = [
  { id: 'google', name: 'Google Calendar', short: 'Google', email: 'rafi.hasan@gmail.com' },
  { id: 'outlook', name: 'Outlook', short: 'Outlook', email: 'rafi@acme.com' },
]
import { calTask, SOURCES, eventsOn, useBlocks, getBlocks, setBlocks, joinHref, nextFreeSlot, syncStore, syncedTo } from './calData'
import { planDay } from './plan'
import { bucketOf, completeTask } from './taskLogic'
import { AiSource, AiOut, runAi, planningOn } from './ai'
import { useTasks, setTaskDone } from '../../data/tasks'
import { ME } from '../../data/mock'
import { TODAY, NOW, WD, MON, dkey, addDays, monday, sameDay, fmt, snap, ceil15, dur } from './dates'
import MiniMonth from './MiniMonth'
import './calendar.css'

const START = 8 * 60          // grid starts 08:00
const END = 19 * 60           // grid ends 19:00
const PX = 1.4                // px per minute
/** My working hours on a date, from Team › Schedule (the rota repeats weekly). null on a day off. */
function shiftOf(d) {
  const code = shiftsOn(ME.name, dkey(d)).find((c) => SHIFT_TYPES[c] && !SHIFT_TYPES[c].rotating)
  const t = code && SHIFT_TYPES[code]
  return t ? { name: `${t.name} shift`, from: t.start * 60, to: (t.end > t.start ? t.end : 24) * 60 } : null
}
const TODAY_KEY = dkey(TODAY)
const clampStart = (m, len) => Math.max(START, Math.min(END - len, m))


/** Side-by-side columns only where items overlap. Returns items with col / cols. */
function layout(items) {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.len - a.len)
  const out = []
  let cluster = [], ends = [], clusterEnd = -1
  const flush = () => { cluster.forEach((it) => out.push({ ...it, cols: ends.length })); cluster = []; ends = [] }
  for (const it of sorted) {
    if (it.start >= clusterEnd) flush()
    let col = ends.findIndex((e) => e <= it.start)
    if (col === -1) { col = ends.length; ends.push(0) }
    ends[col] = it.start + it.len
    cluster.push({ ...it, col })
    clusterEnd = Math.max(clusterEnd, it.start + it.len)
  }
  flush()
  return out
}
const pos = (it) => ({
  top: (it.start - START) * PX + 1,
  height: Math.max(it.len * PX - 2, 18),
  left: `calc(${(it.col / it.cols) * 100}% + 3px)`,
  width: `calc(${100 / it.cols}% - 6px)`,
})

const GROUPS = [
  { id: 'overdue', label: 'Overdue', match: (t) => bucketOf(t) === 'overdue' },
  { id: 'today', label: 'Due today', match: (t) => bucketOf(t) === 'today' },
  { id: 'later', label: 'Later', match: (t) => ['upcoming', 'later'].includes(bucketOf(t)) },
]

export default function Calendar() {
  const all = useTasks()
  const tasks = useMemo(() => all.filter((t) => t.assignee === ME.name).map(calTask), [all])
  const taskById = useMemo(() => Object.fromEntries(tasks.map((t) => [t.id, t])), [tasks])
  // A block is done when its task is done; ticking it here ticks the task in My work too.
  const blocks = useBlocks().filter((b) => taskById[b.task]).map((b) => ({ ...b, done: taskById[b.task].done }))
  const [ghosts, setGhosts] = useState([])
  const [date, setDate] = useState(TODAY)
  const [view, setView] = useState('day')
  const [srcFilter, setSrcFilter] = useState('all')
  const [closed, setClosed] = useState({})
  const [hover, setHover] = useState(null)       // { k, start, len } drop preview
  const [detail, setDetail] = useState(null)     // { type: 'task', id } | { type: 'event', ev, k }
  const [sync, setSync] = useStore(syncStore)
  // Meetings come from the shared calendar store, so a meeting created anywhere shows up here.
  const events = useEvents()
  const eventsFor = (d) => eventsOn(dkey(d), events)
  const drag = useRef(null)                       // { kind: 'task'|'block', id, len, offset }
  const resize = useRef(null)
  const justResized = useRef(false)

  const days = view === 'week' ? Array.from({ length: 5 }, (_, i) => addDays(monday(date), i)) : [date]
  const scheduled = new Set(blocks.map((b) => b.task))
  const open = tasks.filter((t) => !t.done && !scheduled.has(t.id))
  const shown = open.filter((t) => srcFilter === 'all' || t.src === srcFilter)

  // ----- summary for the selected date
  const dk = dkey(date)
  const shift = shiftOf(date)
  const shiftMin = shift ? shift.to - shift.from : 0
  const meetMin = eventsFor(date).filter((e) => e.kind === 'meeting').reduce((s, e) => s + e.len, 0)
  const planMin = blocks.filter((b) => b.date === dk).reduce((s, b) => s + b.len, 0)
  const over = shiftMin > 0 && meetMin + planMin > shiftMin
  const capBase = Math.max(shiftMin, meetMin + planMin) || 1

  const nextMeeting = eventsFor(TODAY).filter((e) => e.kind === 'meeting' && e.start + e.len > NOW).sort((a, b) => a.start - b.start)[0]

  // ----- drag & drop (HTML5 for moving, pointer events for resizing)
  const startDrag = (e, data) => {
    if (resize.current) { e.preventDefault(); return }
    drag.current = data
    e.dataTransfer.setData('text/plain', data.id)
    e.dataTransfer.effectAllowed = 'move'
  }
  const endDrag = () => { drag.current = null; setHover(null) }
  const minuteAt = (e) => START + (e.clientY - e.currentTarget.getBoundingClientRect().top) / PX
  const onOver = (e, k) => {
    if (!drag.current) return
    e.preventDefault()
    const { len, offset } = drag.current
    const start = clampStart(snap(minuteAt(e) - offset), len)
    setHover((h) => (h && h.k === k && h.start === start ? h : { k, start, len }))
  }
  const onLeave = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHover(null) }
  const onDrop = (e, k) => {
    e.preventDefault()
    const d = drag.current
    if (!d) return
    const start = clampStart(snap(minuteAt(e) - d.offset), d.len)
    if (d.kind === 'task') {
      setBlocks((bs) => [...bs, { uid: `b${Date.now()}`, task: d.id, date: k, start, len: d.len, done: false }])
      setGhosts((gs) => gs.filter((g) => g.task !== d.id))
    } else {
      setBlocks((bs) => bs.map((b) => (b.uid === d.id ? { ...b, date: k, start } : b)))
    }
    endDrag()
  }
  const onDropToList = (e) => {
    e.preventDefault()
    const d = drag.current
    if (d?.kind === 'block') setBlocks((bs) => bs.filter((b) => b.uid !== d.id))
    endDrag()
  }
  const startResize = (e, b) => {
    e.preventDefault(); e.stopPropagation()
    resize.current = { uid: b.uid, y0: e.clientY, len0: b.len, start: b.start }
    const move = (ev) => {
      const r = resize.current
      const len = Math.max(15, Math.min(END - r.start, snap(r.len0 + (ev.clientY - r.y0) / PX)))
      setBlocks((bs) => bs.map((x) => (x.uid === r.uid && x.len !== len ? { ...x, len } : x)))
    }
    const up = () => {
      resize.current = null; justResized.current = true
      setTimeout(() => { justResized.current = false }, 0)
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
  }

  // Without drag and drop (touch, keyboard): put a task in the next free slot of the selected day.
  const schedule = (t) => {
    const k = dkey(date), len = ceil15(t.est)
    const start = clampStart(nextFreeSlot(k, len, k === TODAY_KEY ? NOW : (shift?.from ?? 9 * 60)), len)
    const uid = `b${t.id}-${Date.now()}`
    setBlocks((bs) => [...bs, { uid, task: t.id, date: k, start, len, done: false }])
    toastUndo(`Scheduled ${WD[date.getDay()]} ${date.getDate()} ${MON[date.getMonth()]} ${fmt(start)}–${fmt(start + len)}`, () => setBlocks((bs) => bs.filter((b) => b.uid !== uid)))
  }
  const setDone = (uid, done) => {
    const b = blocks.find((x) => x.uid === uid)
    if (!b) return
    if (done) completeTask(taskById[b.task]); else setTaskDone(b.task, false)
  }
  const pushed = () => (syncedTo(sync) ? ` · sent to ${syncedTo(sync)}` : '')
  const acceptGhost = (g) => {
    const uid = `b${g.task}-${Date.now()}`
    setBlocks((bs) => [...bs, { uid, task: g.task, date: TODAY_KEY, start: g.start, len: g.len, done: false }])
    setGhosts((gs) => gs.filter((x) => x.task !== g.task))
    toastUndo(`Added ${fmt(g.start)}–${fmt(g.start + g.len)}${pushed()}`, () => setBlocks((bs) => bs.filter((b) => b.uid !== uid)))
  }
  const acceptAll = () => {
    const stamp = Date.now()
    const uids = ghosts.map((g, i) => `b${g.task}-${stamp}-${i}`)
    setBlocks((bs) => [...bs, ...ghosts.map((g, i) => ({ uid: uids[i], task: g.task, date: TODAY_KEY, start: g.start, len: g.len, done: false }))])
    toastUndo(`Added ${ghosts.length} ${ghosts.length === 1 ? 'block' : 'blocks'} to today${pushed()}`, () => setBlocks((bs) => bs.filter((b) => !uids.includes(b.uid))))
    setGhosts([])
  }
  // Plan my day: 1 AI credit. The plan respects due times and SLAs and fits around today's meetings.
  const [aiOut, setAiOut] = useState(false)
  const todayShift = shiftOf(TODAY)
  const makePlan = () => planDay({ from: NOW, end: todayShift?.to ?? 17 * 60, events })
  const runPlan = () => {
    setDate(TODAY)
    if (!runAi()) { setAiOut(true); return }
    setAiOut(false)
    const g = makePlan()
    setGhosts(g)
    if (!g.length) show('Nothing left to plan today: every open task already has a time')
  }
  // Re-plan when a meeting moves while suggestions are showing (another credit), so they never sit on a meeting.
  const eventsSig = useMemo(() => JSON.stringify(eventsOn(TODAY_KEY, events).map((e) => [e.id, e.start, e.len])), [events])
  const lastSig = useRef(eventsSig)
  useEffect(() => {
    if (lastSig.current === eventsSig) return
    lastSig.current = eventsSig
    if (!ghosts.length) return
    if (!runAi()) { setAiOut(true); setGhosts([]); return }
    setGhosts(makePlan())
    show('A meeting changed · your suggested plan was updated')
  }, [eventsSig]) // eslint-disable-line react-hooks/exhaustive-deps
  // Blocks that now overlap a meeting (a meeting was added or moved): offer to move them to free time.
  const dayMeetings = eventsFor(date).filter((e) => e.kind === 'meeting')
  const clashes = blocks.filter((b) => b.date === dk && !b.done && dayMeetings.some((m) => b.start < m.start + m.len && m.start < b.start + b.len))
  const moveClashes = () => {
    const before = blocks.map((b) => ({ ...b }))
    let next = getBlocks().filter((b) => !clashes.some((c) => c.uid === b.uid))
    const moved = clashes.map((c) => {
      const from = dk === TODAY_KEY ? NOW : (shift?.from ?? 9 * 60)
      const busy = [...dayMeetings, ...next.filter((b) => b.date === dk)]
      let start = null
      for (let s = Math.ceil(from / 15) * 15; s + c.len <= (shift?.to ?? END); s += 15) if (!busy.some((e) => s < e.start + e.len && e.start < s + c.len)) { start = s; break }
      const nb = { ...c, start: start ?? c.start }
      next = [...next, nb]
      return nb
    })
    setBlocks(next)
    toastUndo(`Moved ${moved.length} ${moved.length === 1 ? 'block' : 'blocks'} to free time`, () => setBlocks(before))
  }

  const step = (n) => setDate((d) => addDays(d, view === 'week' ? n * 7 : n))
  const label = view === 'week'
    ? `${days[0].getDate()} – ${days[4].getDate()} ${MON[days[4].getMonth()]} ${days[4].getFullYear()}`
    : `${WD[date.getDay()]} ${date.getDate()} ${MON[date.getMonth()]} ${date.getFullYear()}`
  const showingToday = days.some((d) => sameDay(d, TODAY))

  // ----- Calendar sync: .ics of the selected week (task blocks + meetings), and the push-to-calendar switches
  const weekStart = monday(date)
  const downloadWeek = () => {
    const keys = Array.from({ length: 7 }, (_, i) => dkey(addDays(weekStart, i)))
    const events = keys.flatMap((k) => [
      ...meetingEvents(k),
      ...blocks.filter((b) => b.date === k).map((b) => blockEvent(b, taskById[b.task])),
    ]).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
    downloadIcs(`ezydesk-my-calendar-${dkey(weekStart)}.ics`, buildIcs(events))
    show(`Downloaded ${events.length} events for the week of ${weekStart.getDate()} ${MON[weekStart.getMonth()]}`)
  }
  const toggleSync = (id, on) => {
    setSync((s) => ({ ...s, [id]: on }))
    const name = CONNECTED.find((c) => c.id === id).name
    show(on ? `Task blocks will be added to ${name}` : `Task blocks no longer sent to ${name}`)
  }

  return (
    <>
      <PageHeader title="My calendar" subtitle="Time-block your day. Drag a task onto the calendar, or use its schedule button."
        actions={<>
          <span className="home-sync-menu"><Menu align="right" width={300} trigger={<Button icon={CalendarSync}>Sync calendars</Button>}>
            <MenuItem icon={Download} onClick={downloadWeek}>Download .ics (this week)</MenuItem>
            <MenuSep />
            <MenuLabel>Connected calendars</MenuLabel>
            {CONNECTED.map((c) => (
              <div key={c.id} className="home-sync">
                <div className="home-sync__head">
                  <div className="grow">
                    <div className="small strong">{c.name}</div>
                    <div className="xs muted truncate">{c.email}</div>
                  </div>
                  <Chip tone="ok">Connected</Chip>
                </div>
                <label className="home-sync__toggle">
                  <span className="xs">Send my task blocks to {c.short}</span>
                  <Switch on={!!sync[c.id]} label={`Send my task blocks to ${c.short}`} onChange={(v) => toggleSync(c.id, v)} />
                </label>
              </div>
            ))}
            <MenuSep />
            <Link to="/calendar/availability" className="ez-menu__item menu-item"><Settings2 strokeWidth={SW} aria-hidden="true" /><span className="grow">Manage calendar connections</span></Link>
          </Menu></span>
          {planningOn() && <Button variant="primary" icon={Sparkles} onClick={runPlan} disabled={ghosts.length > 0} title="Uses 1 AI credit">Plan my day</Button>}
        </>} />

      <div className="home-cal">
        <div className="home-cal-side">
          <MiniMonth key={`${date.getFullYear()}-${date.getMonth()}`} value={date} range={[days[0], days[days.length - 1]]} onPick={setDate} />

          <Panel title="To schedule" pad={false} className="home-todo"
            actions={
              <Menu align="right" width={210} trigger={<Button size="sm" variant="ghost" icon={ListFilter}>{srcFilter === 'all' ? 'All sources' : SOURCES[srcFilter].label}</Button>}>
                <MenuLabel>Source</MenuLabel>
                <MenuItem icon={ListFilter} onClick={() => setSrcFilter('all')} right={srcFilter === 'all' ? <Check size={16} strokeWidth={SW} aria-hidden="true" /> : null}>All sources</MenuItem>
                {Object.entries(SOURCES).map(([id, s]) => {
                  return (
                    <MenuItem key={id} icon={s.icon} onClick={() => setSrcFilter(id)}
                      right={srcFilter === id ? <Check size={16} strokeWidth={SW} aria-hidden="true" /> : null}>{s.label}</MenuItem>
                  )
                })}
              </Menu>
            }>
            <div className="home-todo-list" onDragOver={(e) => drag.current?.kind === 'block' && e.preventDefault()} onDrop={onDropToList}>
              {shown.length === 0 && <Empty icon={CalendarDays} title="Nothing to schedule" action={srcFilter === 'all' ? <Link className="vela-btn vela-btn--secondary vela-btn--sm" to="/home/my-work">Open My work</Link> : <Button size="sm" onClick={() => setSrcFilter('all')}>Show all sources</Button>}>{srcFilter === 'all' ? 'Every task has a time.' : 'No open items from this source.'}</Empty>}
              {GROUPS.map((g) => {
                const items = shown.filter(g.match)
                if (!items.length) return null
                return (
                  <div key={g.id}>
                    <button className={cx('home-grp', g.id === 'overdue' && 'bad')} onClick={() => setClosed((c) => ({ ...c, [g.id]: !c[g.id] }))} aria-expanded={!closed[g.id]}>
                      <ChevronDown size={14} strokeWidth={SW} aria-hidden="true" className={cx('home-grp-chev', closed[g.id] && 'shut')} />
                      {g.label}
                    </button>
                    {!closed[g.id] && items.map((t) => {
                      const S = SOURCES[t.src]
                      return (
                        <div key={t.id} className="home-drag-row">
                          <button type="button" className="home-drag" draggable title="Drag onto the calendar, or open the task" aria-haspopup="dialog"
                            onClick={() => setDetail({ type: 'task', id: t.id })}
                            onDragStart={(e) => startDrag(e, { kind: 'task', id: t.id, len: ceil15(t.est), offset: 0 })} onDragEnd={endDrag}>
                            <span className="home-src" title={S.label}><S.icon size={14} strokeWidth={SW} aria-hidden="true" /></span>
                            <span className="grow home-drag-text">
                              <span className="small truncate">{t.title}</span>
                              <span className={cx('xs truncate', g.id === 'overdue' ? 'home-red' : t.flag === 'bad' ? 'home-red' : t.flag === 'warn' ? 'home-amber' : 'muted')}>
                                {S.label} · Due {t.due}
                              </span>
                            </span>
                            <span className="ez-row__time">{dur(t.est)}</span>
                          </button>
                          <Button size="sm" variant="ghost" iconOnly icon={CalendarPlus} className="home-sched-btn" disabled={!shift}
                            aria-label={`Schedule "${t.title}" on ${WD[date.getDay()]} ${date.getDate()} ${MON[date.getMonth()]}`} title="Put in the next free slot" onClick={() => schedule(t)} />
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>

        <Panel pad={false} className="home-cal-main" title={
          <span className="row home-nav">
            <Button size="sm" onClick={() => setDate(TODAY)} disabled={showingToday && (view === 'week' || sameDay(date, TODAY))}>Go to today</Button>
            <Button size="sm" variant="ghost" iconOnly icon={ChevronLeft} aria-label={view === 'week' ? 'Previous week' : 'Previous day'} onClick={() => step(-1)} />
            <Button size="sm" variant="ghost" iconOnly icon={ChevronRight} aria-label={view === 'week' ? 'Next week' : 'Next day'} onClick={() => step(1)} />
            <span className="truncate ez-mono home-title">{label}</span>
          </span>
        } actions={<Segmented items={[{ id: 'day', label: 'Day' }, { id: 'week', label: 'Week' }]} value={view} onChange={setView} />}>

          <div className="home-sum">
            <div className="home-sum-text small">
              {view === 'week' && <span className="strong">{WD[date.getDay()]} <span className="ez-mono">{date.getDate()}</span></span>}
              {shiftMin === 0 ? <span className="muted">No shift on this day</span> : <>
                <span className="row home-sum-k"><i className="home-key meeting" />Meetings <span className="ez-mono">{dur(meetMin)}</span></span>
                <span className="muted">·</span>
                <span className="row home-sum-k"><i className="home-key block" />Planned <span className="ez-mono">{dur(planMin)}</span></span>
                <span className="muted">·</span>
                {over ? <span className="home-amber">Over by <span className="ez-mono">{dur(meetMin + planMin - shiftMin)}</span></span> : <span>Free <span className="ez-mono">{dur(shiftMin - meetMin - planMin)}</span></span>}
              </>}
            </div>
            {shiftMin > 0 && (
              <div className={cx('home-cap', over && 'over')} role="img" aria-label={`Meetings ${dur(meetMin)}, planned ${dur(planMin)} of ${dur(shiftMin)} shift`}>
                <span className="m" style={{ width: `${(meetMin / capBase) * 100}%` }} />
                <span className="p" style={{ width: `${(planMin / capBase) * 100}%` }} />
              </div>
            )}
          </div>

          {aiOut && <AiOut className="home-clash" />}
          {clashes.length > 0 && (
            <div className="vela-alert vela-alert--warning home-clash" role="status">
              <div className="grow small">{clashes.length === 1 ? 'A task block overlaps a meeting.' : `${clashes.length} task blocks overlap a meeting.`}</div>
              <Button size="sm" onClick={moveClashes}>Move to free time</Button>
            </div>
          )}
          {ghosts.length > 0 && (
            <div className="home-ai">
              <Sparkles size={16} strokeWidth={SW} aria-hidden="true" />
              <div className="grow">
                <div className="small"><span className="strong">{ghosts.length} suggested {ghosts.length === 1 ? 'block' : 'blocks'} for today</span> <span className="muted">· click one to accept it</span></div>
                <AiSource />
              </div>
              <Button size="sm" variant="ghost" onClick={() => setGhosts([])}>Discard</Button>
              <Button size="sm" variant="primary" icon={Check} onClick={acceptAll}>Accept all</Button>
            </div>
          )}

          <div className="home-tl-scroll">
            <div className={cx('home-grid', view === 'day' ? 'home-grid--day' : 'home-grid--week')} style={{ gridTemplateColumns: `52px repeat(${days.length}, minmax(0, 1fr))` }}>
              {view === 'week' && <div className="home-colhead gutter" />}
              {view === 'week' && days.map((d) => {
                const we = !shiftOf(d)
                return (
                  <button key={dkey(d)} className={cx('home-colhead', sameDay(d, TODAY) && 'today', view === 'week' && sameDay(d, date) && 'sel')}
                    onClick={() => setDate(d)}>
                    <span className="home-colday">{WD[d.getDay()]} <b>{d.getDate()}</b></span>
                    {we && <span className="xs muted truncate">No shift</span>}
                  </button>
                )
              })}

              <div className="home-gutter" style={{ height: (END - START) * PX }}>
                {Array.from({ length: (END - START) / 60 + 1 }, (_, i) => START + i * 60).map((m) => (
                  <span key={m} style={{ top: (m - START) * PX }}>{fmt(m)}</span>
                ))}
                {showingToday && <span className="home-now-label" style={{ top: (NOW - START) * PX }}>{fmt(NOW)}</span>}
              </div>

              {days.map((d) => {
                const k = dkey(d)
                const isToday = k === TODAY_KEY
                const sh = shiftOf(d)
                const items = layout([
                  ...eventsFor(d).map((ev) => ({ ...ev, key: `${k}-${ev.id}`, type: ev.kind })),
                  ...blocks.filter((b) => b.date === k).map((b) => ({ ...b, key: b.uid, type: 'task' })),
                  ...(isToday ? ghosts.map((g) => ({ ...g, key: `g-${g.task}`, type: 'ghost' })) : []),
                ])
                return (
                  <div key={k} className="home-col" style={{ height: (END - START) * PX }}
                    onDragOver={(e) => onOver(e, k)} onDragLeave={onLeave} onDrop={(e) => onDrop(e, k)}>
                    {!sh ? <div className="home-off" style={{ top: 0, bottom: 0 }} /> : <>
                      <div className="home-off" style={{ top: 0, height: Math.max(0, sh.from - START) * PX }} />
                      <div className="home-off" style={{ top: Math.min(END, sh.to) * PX - START * PX, bottom: 0 }} />
                    </>}
                    {Array.from({ length: (END - START) / 60 }, (_, i) => (
                      <div key={i} className="home-hour" style={{ top: i * 60 * PX }} />
                    ))}

                    {items.map((it) => {
                      const short = it.len <= 15
                      if (it.type === 'task') {
                        const t = taskById[it.task]
                        const S = SOURCES[t.src]
                        return (
                          <div key={it.key} className={cx('home-it task', it.done && 'done', short && 'short')} style={pos(it)}
                            draggable onDragStart={(e) => {
                              const off = snap((e.clientY - e.currentTarget.getBoundingClientRect().top) / PX)
                              startDrag(e, { kind: 'block', id: it.uid, len: it.len, offset: Math.min(off, it.len - 15) })
                            }} onDragEnd={endDrag}>
                            <Checkbox key={`${it.uid}-${it.done}`} checked={it.done} label="Mark done" onChange={(v) => setDone(it.uid, v)} />
                            <button type="button" className="home-it-body home-it-open" aria-haspopup="dialog" onClick={() => !justResized.current && setDetail({ type: 'task', id: it.task })}>
                              <span className="home-it-title">{t.title}</span>
                              <span className="home-it-time">{fmt(it.start)}–{fmt(it.start + it.len)}</span>
                            </button>
                            {it.cols === 1 && <S.icon size={14} strokeWidth={SW} className="home-it-src" aria-label={S.label} />}
                            <span className="home-resize" onPointerDown={(e) => startResize(e, it)} title="Drag to resize" aria-hidden="true" />
                          </div>
                        )
                      }
                      if (it.type === 'ghost') {
                        const t = taskById[it.task]
                        return (
                          <button key={it.key} className={cx('home-it ghost', short && 'short')} style={pos(it)} onClick={() => acceptGhost(it)}
                            title={`Accept: ${t.title} · ${it.why}`}>
                            <div className="home-it-body">
                              <span className="home-it-title">{t.title}</span>
                              <span className="home-it-why"><Sparkles size={12} strokeWidth={SW} aria-hidden="true" />{it.why}</span>
                            </div>
                          </button>
                        )
                      }
                      if (it.type === 'break') {
                        return (
                          <div key={it.key} className="home-it break" style={pos(it)}>
                            <div className="home-it-body"><span className="home-it-title"><Coffee size={12} strokeWidth={SW} aria-hidden="true" />{it.title}</span><span className="home-it-time">{fmt(it.start)}–{fmt(it.start + it.len)}</span></div>
                          </div>
                        )
                      }
                      const isNext = isToday && nextMeeting && it.id === nextMeeting.id
                      return (
                        <div key={it.key} className={cx('home-it meeting', short && 'short')} style={pos(it)}>
                          <button type="button" className="home-it-body home-it-open" aria-haspopup="dialog" onClick={() => setDetail({ type: 'event', ev: it, k })}>
                            <span className="home-it-title"><Video size={12} strokeWidth={SW} aria-hidden="true" />{it.title}</span>
                            <span className="home-it-time">{fmt(it.start)}–{fmt(it.start + it.len)}</span>
                          </button>
                          {isNext && view === 'day' && <Link className="vela-btn vela-btn--secondary vela-btn--sm home-join" to={joinHref(it)}>Join</Link>}
                        </div>
                      )
                    })}

                    {hover?.k === k && <div className="home-drop" style={{ top: (hover.start - START) * PX + 1, height: hover.len * PX - 2 }}><span>{fmt(hover.start)}</span></div>}
                    {isToday && <div className="home-now" style={{ top: (NOW - START) * PX }} />}
                  </div>
                )
              })}
            </div>
          </div>
        </Panel>
      </div>

      <div className="row xs muted home-legend">
        <span className="row"><i className="home-key block" />Task blocks</span>
        <span className="row"><i className="home-key meeting" />Meetings</span>
        <span className="row"><i className="home-key break" />Breaks</span>
        <span className="row"><i className="home-key off" />Outside shift</span>
        <span>Drag the bottom edge of a block to resize it</span>
      </div>

      {detail?.type === 'task' && <TaskPanel id={detail.id} onClose={() => setDetail(null)} />}

      <Drawer open={detail?.type === 'event'} onClose={() => setDetail(null)} title="Meeting"
        footer={detail?.type === 'event' && <>
          <Link className="vela-btn vela-btn--secondary" to={detail.ev.href}><CalendarDays strokeWidth={SW} aria-hidden="true" />Open in Calendar</Link>
          {detail.k === TODAY_KEY && nextMeeting?.id === detail.ev.id && <Link className="vela-btn vela-btn--primary" to={joinHref(detail.ev)}><Video strokeWidth={SW} aria-hidden="true" />Join</Link>}
        </>}>
        {detail?.type === 'event' && (() => {
          const d = new Date(detail.k + 'T00:00')
          return (
            <div className="stack">
              <div className="ez-section-title">{detail.ev.title}</div>
              <dl className="home-dl">
                <dt>When</dt><dd><Clock size={14} strokeWidth={SW} aria-hidden="true" />{WD[d.getDay()]} {d.getDate()} {MON[d.getMonth()]} · <span className="ez-mono">{fmt(detail.ev.start)}–{fmt(detail.ev.start + detail.ev.len)}</span></dd>
                {detail.ev.where && <><dt>Where</dt><dd>{detail.ev.where}</dd></>}
                {detail.ev.who && <><dt>With</dt><dd><AvatarStack names={detail.ev.who} size={24} /><span className="muted">{detail.ev.who.join(', ')}</span></dd></>}
              </dl>
              <p className="xs muted">Meetings are read-only here. Reschedule them in Calendar.</p>
            </div>
          )
        })()}
      </Drawer>
    </>
  )
}
