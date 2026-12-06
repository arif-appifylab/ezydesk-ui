import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Plus, Sparkles, Video, Megaphone, ListFilter, Check, ArrowUpRight, RefreshCw, CalendarClock, Send,
  SquareKanban, Ticket, Smile, Reply, Bug, CircleCheck, Handshake, PhoneCall, Trophy, TriangleAlert, UsersRound,
  Inbox, ClipboardList, ListChecks, StickyNote, AlarmClock, UserCheck, Repeat, Layers,
} from 'lucide-react'
import TaskPanel, { openLabel } from './TaskPanel'
import { PageHeader, Button, Chip, KpiRow, Panel, Tabs, Menu, MenuItem, MenuLabel, MenuSep, Avatar, AvatarStack, Empty, Modal, cx } from '../../components/ui'
import { TYPES } from './data'
import { useFocus, regenerateFocus } from './plan'
import { completeTask, bucketOf, parseQuick, repeats } from './taskLogic'
import { AiSource, AiOut, runAi, planningOn } from './ai'
import { eventsOn, joinHref } from './calData'
import { useAllEvents as useEvents } from '../../data/calendarStore'
import { DEMO } from '../../data/clock'
import { toast as showToast, toastUndo } from '../settings/toast'
import { useAnnouncements, myAnnouncements, acknowledge, useSwaps, useLeave } from '../team/store'

const NOW_MIN = DEMO.minutes // the one demo clock, matches the calendars' now-line
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
import { TaskFields, emptyTask, saveTask, TYPE_ICON } from './TaskForm'
import { useTasks, addTask, setTaskDone, claimTask, unclaimTask, isMine, isTeam, teamOf, assigneeLabel, myTeam, TODAY_KEY } from '../../data/tasks'
import { useBlocks, setBlocks } from './calData'
import { ROLES, MY_ROLE, myTeamLabel, usePreviewRole, setPreviewRole } from './role'
import { ceil15 } from './dates'
import { ME } from '../../data/mock'

const SW = 1.8
const BUCKETS = [
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'later', label: 'Later' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'done', label: 'Done' },
]
const ASSIGNED = 'assigned' // source filter: tasks I gave to other people or teams
const QUEUE = 'queue' // team queue: whole-team tasks anyone in the team can claim, and who claimed them
const DAY_MS = 86400000
const TODAY = new Date(`${TODAY_KEY}T00:00`)

/** "Done 10:42" today, "Done Mon 16 Nov" before that. */
const doneLabel = (at) => {
  if (!at) return 'Done'
  if (at.startsWith(TODAY_KEY)) return `Done ${at.slice(11, 16)}`
  return `Done ${new Date(at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`
}
const within30 = (at) => at && TODAY - new Date(`${at.slice(0, 10)}T00:00`) <= 30 * DAY_MS

/** The three numbers at the top depend on the role. Values match the rest of the demo. */
function kpisFor(role, dueToday, waiting) {
  switch (role) {
    case 'developer': return [
      { label: 'Cards in progress', icon: SquareKanban, value: '4', delta: '2 in review', trend: 'up' },
      { label: 'Customer-linked bugs', icon: Bug, value: '3', delta: '#1041 SLA at risk', trend: 'down' },
      { label: 'Cards done this week', icon: CircleCheck, value: '7', delta: '+2 vs last week', trend: 'up' },
    ]
    case 'sales': return [
      { label: 'Open deals', icon: Handshake, value: '9', delta: '$84,600 pipeline' },
      { label: 'Follow-ups due today', icon: PhoneCall, value: '3', delta: '1 overdue', trend: 'down' },
      { label: 'Won this month', icon: Trophy, value: '$21,300', delta: '4 deals', trend: 'up' },
    ]
    case 'manager': return [
      { label: 'Team CSAT', icon: Smile, value: '94%', delta: '+1 pt', trend: 'up' },
      { label: 'SLA breaches today', icon: TriangleAlert, value: '1', delta: '1 more at risk', trend: 'down' },
      { label: 'Approvals waiting', icon: UserCheck, value: String(waiting.swaps + waiting.leave), delta: `${waiting.swaps} swap · ${waiting.leave} leave` },
    ]
    case 'shift': return [
      { label: 'Backlog threads', icon: Inbox, value: '14', delta: 'Next check 14:00' },
      { label: 'Handover items', icon: ClipboardList, value: '3', delta: '1 urgent', trend: 'down' },
      { label: 'Tasks due today', icon: ListChecks, value: String(dueToday), delta: '1 SLA at 11:05', trend: 'down' },
    ]
    default: return [
      { label: 'Open requests', icon: Ticket, value: '6', delta: '1 SLA breached · 1 at risk', trend: 'down' },
      { label: 'First reply today', icon: Reply, value: '14m', delta: 'Target 30m', trend: 'up' },
      { label: 'CSAT · 30 days', icon: Smile, value: '96%', delta: '+2 pts', trend: 'up' },
    ]
  }
}

const hm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }
const FOCUS = 'focus-'

export default function MyWork() {
  const tasks = useTasks()
  const blocks = useBlocks()
  const preview = usePreviewRole()
  const role = preview ?? MY_ROLE
  const [params, setParams] = useSearchParams()
  const [bucket, setBucket] = useState('today')
  const [type, setType] = useState(() => [ASSIGNED, QUEUE].includes(params.get('view')) ? params.get('view') : 'all')
  const focus = useFocus()
  const [aiOut, setAiOut] = useState(false)
  const [draft, setDraft] = useState('')
  const announcements = myAnnouncements(useAnnouncements()).slice(0, 3)
  // Today's meetings from the shared calendar store (same source as My calendar and Work › Calendar).
  const events = useEvents()
  const waiting = { swaps: useSwaps().filter((x) => x.status === 'pending' && x.accepted && !x.mine).length, leave: useLeave().filter((x) => x.status === 'pending' && !x.mine).length }
  const meetingsToday = eventsOn(DEMO.dateKey, events).filter((e) => e.kind === 'meeting')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(() => emptyTask())
  const [openId, setOpenId] = useState(null) // task panel
  const show = (text, action) => showToast(text, action)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  // Top bar › Create › Task opens My work on the new task's tab (?tab=), and on "Assigned by me" (?view=assigned)
  // when it went to someone else.
  useEffect(() => {
    const view = params.get('view'), tab = params.get('tab'), task = params.get('task')
    if (!view && !tab && !task) return
    if (task) setOpenId(task) // ?task=<id> opens the task panel (search results link here)
    if (view || tab) setType([ASSIGNED, QUEUE].includes(view) ? view : 'all')
    if (BUCKETS.some((b) => b.id === tab)) setBucket(tab)
    setParams({}, { replace: true })
  }, [params, setParams])

  // Quick capture: press T (outside a text field) to focus the add-task field. Browsers keep Ctrl/Cmd + T for a new tab.
  useEffect(() => {
    const h = (e) => {
      if (e.key.toLowerCase() !== 't' || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      e.preventDefault(); inputRef.current?.focus()
    }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [])

  const outgoing = (t) => t.assignedBy === ME.name && t.assignee !== ME.name
  const inQueue = (t) => (isTeam(t.assignee) && t.mode === 'claim') || !!t.claimedFrom
  const base = type === ASSIGNED ? tasks.filter(outgoing) : type === QUEUE ? tasks.filter(inQueue) : tasks.filter((t) => isMine(t) && (type === 'all' || t.type === type))
  const list = bucket === 'done'
    ? base.filter((t) => t.done && within30(t.doneAt)).sort((a, b) => b.doneAt.localeCompare(a.doneAt))
    : base.filter((t) => !t.done && bucketOf(t) === bucket)
  const mine = tasks.filter(isMine)
  const doneToday = mine.filter((t) => t.done && t.doneAt?.startsWith(TODAY_KEY)).length
  const dueToday = mine.filter((t) => !t.done && bucketOf(t) === 'today').length

  const tick = (t) => {
    if (t.done) { setTaskDone(t.id, false); return }
    completeTask(t)
  }
  const claim = (t) => {
    claimTask(t.id)
    show(`Claimed from the ${teamOf(t.assignee)} team · it's yours now`, { label: 'Undo', onClick: () => unclaimTask(t.id) })
  }
  // Quick capture understands dates, times, priority (p1–p4), repeats and @first-name: "Call Yuki tomorrow 3pm p1".
  const quick = draft.trim() ? parseQuick(draft) : null
  const add = () => {
    if (!quick?.title) return
    const t = addTask({
      title: quick.title, source: 'Manual task · just added',
      ...(quick.date && { bucket: quick.bucket, due: quick.due, dueDate: quick.date, dueTime: quick.time ?? undefined }),
      ...(quick.priority && { priority: quick.priority, flag: quick.priority === 'Urgent' ? 'bad' : quick.priority === 'High' ? 'warn' : undefined }),
      ...(quick.repeat && { repeat: quick.repeat }),
      ...(quick.assignee && quick.assignee !== ME.name && { assignee: quick.assignee }),
    })
    setDraft('')
    if (t.assignee !== ME.name) show(`Assigned to ${t.assignee}`, { label: 'View', onClick: () => { setType(ASSIGNED); setBucket(t.bucket) } })
    else setBucket(t.bucket)
  }
  const openAdd = () => { setForm(emptyTask(draft.trim())); setAdding(true) }
  const save = () => {
    if (!form.title.trim()) return
    const { task, mine: forMe, message } = saveTask(form)
    setAdding(false); setDraft('')
    if (forMe) { setBucket(task.bucket); if (type === ASSIGNED) setType('all') }
    if (message) show(message, forMe ? undefined : { label: 'View', onClick: () => { setType(ASSIGNED); setBucket(task.bucket) } })
  }

  // "Focus on these 3" → blocks on My calendar today, at the suggested times. Regenerate builds a new plan (1 AI credit).
  const regenerate = () => {
    if (!runAi()) { setAiOut(true); return }
    setAiOut(false)
    const n = regenerateFocus()
    show(n ? 'New plan made from your tasks, meetings and shift' : 'Nothing left to plan today')
  }
  const planTasks = focus.items.map((p) => ({ ...p, task: tasks.find((x) => x.id === p.id) })).filter((p) => p.task) // a deleted task leaves the plan
  const focusAdded = blocks.some((b) => b.uid.startsWith(FOCUS))
  const addFocus = () => {
    setBlocks((bs) => [
      ...bs,
      ...planTasks.filter((p) => p.task && !bs.some((b) => b.task === p.id))
        .map((p) => ({ uid: `${FOCUS}${p.id}`, task: p.id, date: TODAY_KEY, start: hm(p.when), len: ceil15(p.task.est) })),
    ])
  }
  const undoFocus = () => setBlocks((bs) => bs.filter((b) => !b.uid.startsWith(FOCUS)))

  const check = <Check size={16} strokeWidth={SW} aria-hidden="true" />
  const filterLabel = type === 'all' ? 'All sources' : type === ASSIGNED ? 'Assigned by me' : type === QUEUE ? 'Team queue' : TYPES[type].label
  const teamLabel = preview ? ROLES[preview].team : myTeamLabel()

  return (
    <>
      <PageHeader title="Good morning, Rafi"
        subtitle={<span className="home-preview-note">
          <span>Tuesday 17 November · {teamLabel}</span>
          {preview && <><Chip tone="info">Preview as {ROLES[preview].label}</Chip><Button size="sm" variant="link" onClick={() => setPreviewRole(null)}>Exit preview</Button></>}
        </span>}
        actions={<Button variant="primary" icon={Plus} onClick={openAdd}>Add task</Button>} />

      <Modal open={adding} onClose={() => setAdding(false)} title="Add task" width={480}
        footer={<><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={save}>Add task</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); save() }}>
          <TaskFields form={form} setForm={setForm} />
          <button type="submit" hidden />
        </form>
      </Modal>

      <KpiRow items={kpisFor(role, dueToday, waiting)} />

      <div className="grid g21">
        <Panel pad={false} title="My work" actions={
          <>
            {doneToday > 0 && <span className="home-done-count">{doneToday} done today</span>}
            <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" icon={ListFilter}>{filterLabel}</Button>}>
              <MenuLabel>Source</MenuLabel>
              <MenuItem onClick={() => setType('all')} right={type === 'all' ? check : null}>All sources</MenuItem>
              {Object.entries(TYPES).map(([id, t]) => (
                <MenuItem key={id} icon={TYPE_ICON[id]} onClick={() => setType(id)} right={type === id ? check : null}>{t.label}</MenuItem>
              ))}
              <MenuSep />
              <MenuItem icon={Send} onClick={() => setType(ASSIGNED)} right={type === ASSIGNED ? check : null}>Assigned by me</MenuItem>
              <MenuItem icon={Layers} onClick={() => setType(QUEUE)} right={type === QUEUE ? check : null}>Team queue</MenuItem>
            </Menu>
          </>
        }>
          <div className="home-tabs">
            <Tabs value={bucket} onChange={setBucket} items={BUCKETS} />
          </div>
          {type !== ASSIGNED && type !== QUEUE && bucket !== 'done' && (
            <div className="home-capture">
              <Plus size={16} strokeWidth={SW} aria-hidden="true" />
              <input ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()}
                placeholder="Add a task: “Call Yuki tomorrow 3pm p1”" aria-label="Quick capture" aria-describedby="home-quick-hint" />
              {draft ? <Button size="sm" onClick={add} disabled={!quick?.title}>Add task</Button> : <kbd className="ez-kbd home-kbd-hint" title="Press T to add a task">T</kbd>}
            </div>
          )}
          {quick && quick.chips.length > 0 && type !== ASSIGNED && type !== QUEUE && bucket !== 'done' && (
            <div className="home-quick" id="home-quick-hint" aria-live="polite">
              <span className="xs muted">Will add</span>
              {quick.chips.map((c) => <Chip key={c}>{c}</Chip>)}
            </div>
          )}
          {type === QUEUE && <p className="xs muted home-queue-note">Tasks sent to a whole team. Anyone in that team can claim one; claimed tasks stay here with the person who took them.</p>}
          {list.length === 0 && (
            bucket === 'done'
              ? <Empty icon={Check} title="Nothing done yet" action={<Button onClick={() => setBucket('today')}>Show today</Button>}>Tasks you tick off show here for 30 days.</Empty>
              : <Empty icon={Check} title={type === ASSIGNED ? 'Nothing assigned' : 'All clear'} action={<Button icon={Plus} onClick={openAdd}>Add task</Button>}>{type === ASSIGNED ? 'You have not given anyone a task for this list.' : 'You have no open tasks in this list.'}</Empty>
          )}
          {list.map((i) => {
            const Icon = TYPE_ICON[i.type]
            const out = type === ASSIGNED || (type === QUEUE && !isMine(i))
            const team = isTeam(i.assignee) && i.mode === 'claim'
            const late = !i.done && (i.flag === 'bad' || bucketOf(i) === 'overdue')
            const who = type === QUEUE
              ? (team ? `${teamOf(i.assignee)} team · not claimed` : `Claimed by ${i.assignee === ME.name ? 'you' : i.assignee}`)
              : out ? assigneeLabel(i.assignee) : team ? `${teamOf(i.assignee)} team · claim` : null
            return (
              <div key={i.id} className={cx('ez-row', 'home-item', i.done && bucket !== 'done' && 'done', bucket === 'done' && 'home-item--done')}>
                {out
                  ? (isTeam(i.assignee)
                    ? <span className="vela-avatar vela-avatar--xs ez-tint-gray" title={who} aria-hidden="true"><UsersRound size={14} strokeWidth={SW} /></span>
                    : <Avatar name={i.assignee} size={24} />)
                  : (
                    <button role="checkbox" aria-checked={i.done} aria-label={i.done ? `Mark "${i.title}" not done` : `Mark "${i.title}" done`} className={cx('check', 'home-round', i.done && 'on')} onClick={() => tick(i)}>
                      {i.done && <Check strokeWidth={SW} aria-hidden="true" />}
                    </button>
                  )}
                <span className="ez-row__icon" title={TYPES[i.type].label}><Icon strokeWidth={SW} aria-hidden="true" /></span>
                <div className="ez-row__body">
                  <button type="button" className="ez-row-title home-title-link" aria-haspopup="dialog" onClick={() => setOpenId(i.id)}>{i.title}</button>
                  <div className="ez-meta truncate"><span className="sr-only">{TYPES[i.type].label} · </span>{who ? `${who} · ` : ''}{i.source}</div>
                </div>
                {repeats(i) && !i.done && <span className="home-note-ic" title={i.repeat} role="img" aria-label={i.repeat}><Repeat size={14} strokeWidth={SW} aria-hidden="true" /></span>}
                {i.remind && !i.done && <span className="home-note-ic" title={`Reminder: ${i.remind}`} role="img" aria-label={`Reminder: ${i.remind}`}><AlarmClock size={14} strokeWidth={SW} aria-hidden="true" /></span>}
                {i.note && <span className="home-note-ic" title="Has notes" role="img" aria-label="Has notes"><StickyNote size={14} strokeWidth={SW} aria-hidden="true" /></span>}
                <span className={cx('ez-row__time', bucket !== 'done' && late && 'ez-row__time--late', bucket !== 'done' && !late && i.flag === 'warn' && 'home-due--warn')}>
                  {bucket === 'done' ? doneLabel(i.doneAt) : i.due}
                </span>
                <span className="home-row-actions">
                  {bucket === 'done' && !out && <Button size="sm" variant="ghost" onClick={() => setTaskDone(i.id, false)}>Undo</Button>}
                  {bucket !== 'done' && team && teamOf(i.assignee) === myTeam() && <Button size="sm" onClick={() => claim(i)}>Claim</Button>}
                  {i.href
                    ? <Button size="sm" variant="ghost" iconOnly icon={ArrowUpRight} aria-label={`${openLabel(i.href)}: ${i.source.split(' · ')[0]}`} title={`${openLabel(i.href)} · ${i.source.split(' · ')[0]}`} className="home-open" onClick={() => navigate(i.href)} />
                    : <span className="home-open-none" aria-hidden />}
                </span>
              </div>
            )
          })}
        </Panel>

        <div className="stack home-side">
          <Panel title={<span className="row"><Sparkles size={16} strokeWidth={SW} className="home-acc" aria-hidden="true" />Focus on these 3</span>}
            actions={planningOn() && <Button size="sm" variant="ghost" iconOnly icon={RefreshCw} aria-label="Regenerate plan" title="Regenerate plan (1 AI credit)" onClick={regenerate} />}>
            <p className="xs muted home-plan-note">Made at {focus.madeAt} from due dates, SLAs, meetings and your shift hours.</p>
            {aiOut && <AiOut className="home-plan-out" />}
            {planTasks.length === 0 && <p className="small muted">Nothing in this plan right now. Regenerate it to plan what is left.</p>}
            <ol className="home-plan">
              {planTasks.map(({ id, when, why, task }) => (
                <li key={id} className={task?.done ? 'done' : ''}>
                  <div className="row between"><span className="small strong truncate">{task?.title}</span><span className="ez-row__time">{when}</span></div>
                  <div className="xs muted">{why}</div>
                </li>
              ))}
            </ol>
            <div className="row home-plan-foot">
              {focusAdded
                ? <span className="xs ok row" role="status"><Check size={14} strokeWidth={SW} aria-hidden="true" />Added to your calendar<Button size="sm" variant="link" onClick={undoFocus}>Undo</Button></span>
                : <Button size="sm" icon={CalendarClock} onClick={addFocus}>Add to my calendar</Button>}
              <Link to="/home/calendar">Open my calendar</Link>
            </div>
            <AiSource className="home-plan-src" />
          </Panel>

          <Panel title="Meetings today" pad={false}>
            {meetingsToday.length === 0 && <Empty icon={Video} title="No meetings today" action={<Button onClick={() => navigate('/home/calendar')}>Open my calendar</Button>}>Your calendar is clear.</Empty>}
            {meetingsToday.map((m) => (
              <div key={m.id} className="home-meet">
                <div className="home-meet-time"><b>{clock(m.start)}</b><span>{clock(m.start + m.len)}</span></div>
                <div className="grow">
                  <button type="button" className="home-title-link small truncate" onClick={() => navigate(m.href)}>{m.title}</button>
                  <div className="xs muted truncate">{m.done ? 'Done' : m.where}</div>
                </div>
                <AvatarStack names={m.who} size={24} />
                {m.join && m.start + m.len > NOW_MIN && <Button size="sm" icon={Video} onClick={() => navigate(joinHref(m))}>Join</Button>}
              </div>
            ))}
          </Panel>

          <Panel title="Announcements" pad={false} actions={<Button size="sm" variant="ghost" onClick={() => navigate('/team/announcements')}>View all</Button>}>
            {announcements.length === 0 && <Empty icon={Megaphone} title="Nothing to acknowledge" action={<Button onClick={() => navigate('/team/announcements')}>Open announcements</Button>}>Announcements that need your acknowledgement show here.</Empty>}
            {announcements.map((a) => (
              <div key={a.id} className="home-ann">
                <div className="row between">
                  <button type="button" className="small strong home-ann-open" onClick={() => navigate(`/team/announcements?id=${a.id}`)}>
                    <Megaphone size={16} strokeWidth={SW} aria-hidden="true" /><span className="truncate">{a.title}</span>
                  </button>
                  {a.urgent && <Chip tone="bad">Urgent</Chip>}
                </div>
                <p className="small muted home-ann-body">{a.body}</p>
                <div className="row between">
                  <span className="xs muted">{a.by} · to {a.audience.replace(/^Department: /, '')}</span>
                  {a.acked.includes(ME.name)
                    ? <span className="xs ok row"><Check size={14} strokeWidth={SW} aria-hidden="true" />Acknowledged</span>
                    : <Button size="sm" onClick={() => { acknowledge(a.id); toastUndo('Acknowledged', () => acknowledge(a.id, false)) }}>Acknowledge</Button>}
                </div>
              </div>
            ))}
          </Panel>
        </div>
      </div>
      {openId && <TaskPanel id={openId} onClose={() => setOpenId(null)} />}
    </>
  )
}
