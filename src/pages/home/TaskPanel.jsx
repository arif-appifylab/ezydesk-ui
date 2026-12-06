// Task detail panel (side drawer), opened from My work and My calendar. Shows the TASK: title, status, due,
// priority, assignee, calendar block, the linked record, notes and activity.
// Usage: <TaskPanel id={taskId} onClose={...} />. You can change everything on your own tasks and on tasks you
// created; a task someone else gave to another person is read-only here.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, CalendarPlus, CalendarClock, Download, Trash2, Check, X, Hand, Users as UsersIcon } from 'lucide-react'
import { Drawer, Button, Checkbox, Avatar, Textarea, Field, Input, cx } from '../../components/ui'
import { toast, toastUndo } from '../settings/toast'
import { useTasks, setTaskDone, updateTask, removeTask, restoreTask, claimTask, unclaimTask, isTeam, teamOf, teamNames, myTeam, assigneeLabel, TODAY_KEY } from '../../data/tasks'
import { useBlocks, setBlocks, addBlock, useSync } from './calData'
import { TYPES } from './data'
import { TYPE_ICON, LinkPicker, ReminderSelect, remindNeedsTime, dueParts, dueFromDate, REPEATS } from './TaskForm'
import { completeTask, repeats } from './taskLogic'
import { SlotFields, slotStart, slotLabel } from './slot'
import { buildIcs, blockEvent, downloadIcs } from './ics'
import { ceil15, dur } from './dates'
import { ME, TEAM } from '../../data/mock'

const SW = 1.8
const PRIORITIES = ['Urgent', 'High', 'Normal', 'Low']
const REMIND_OPTIONS = ['At the due time', '15 minutes before', '1 hour before', '1 day before']

/** What the linked record is, from where it opens. */
const RECORD = [
  ['/tickets', 'request'], ['/projects', 'card'], ['/crm/deals', 'deal'], ['/crm/contacts', 'contact'], ['/crm/companies', 'company'],
  ['/inbox', 'conversation'], ['/team/onboarding', 'onboarding'], ['/team', 'Team and shifts'], ['/calendar/recordings', 'meeting notes'], ['/calendar', 'meeting'], ['/kb', 'help center'],
]
export const openLabel = (href = '') => `Open ${RECORD.find(([p]) => href.startsWith(p))?.[1] ?? 'record'}`

const you = (name) => (name === ME.name ? 'You' : name)
/** '2026-11-17T10:42' → 'Today 10:42' / 'Mon 16 Nov 10:42' */
function when(at) {
  if (!at) return ''
  if (at.startsWith(TODAY_KEY)) return `Today ${at.slice(11, 16)}`
  return `${new Date(at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} ${at.slice(11, 16)}`
}

function activity(t) {
  const created = t.createdBy
    ? `${you(t.createdBy)} created this task`
    : `Added from ${t.source.split(' · ')[0]}`
  const items = [{ k: 'c', text: created, at: t.createdAt }]
  if (t.assignedBy && t.assignee !== t.assignedBy) items.push({ k: 'a', text: `${you(t.assignedBy)} assigned it to ${t.assignee === ME.name ? 'you' : assigneeLabel(t.assignee)}`, at: t.createdAt })
  if (t.claimedFrom) items.push({ k: 'cl', text: `You claimed it from the ${teamOf(t.claimedFrom)} team` })
  if (t.done) items.push({ k: 'd', text: `${t.assignee === ME.name ? 'You' : assigneeLabel(t.assignee)} completed it`, at: t.doneAt })
  return items
}

export default function TaskPanel({ id, onClose }) {
  const show = (text, action) => (action ? toastUndo(text, action.onClick) : toast(text))
  const tasks = useTasks()
  const blocks = useBlocks()
  const navigate = useNavigate()
  const t = tasks.find((x) => x.id === id)
  const block = blocks.find((b) => b.task === id)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)
  const [slot, setSlot] = useState(null) // { date, start, len } while "Add to my calendar" is open
  const sync = useSync()
  const synced = [sync.google && 'Google Calendar', sync.outlook && 'Outlook'].filter(Boolean).join(' and ')

  // Reset the editable fields when a different task opens.
  useEffect(() => {
    setTitle(t?.title ?? ''); setNote(t?.note ?? ''); setSaved(false); setSlot(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (!t) return <Drawer open={false} />
  const mine = t.assignee === ME.name
  // Your own tasks and tasks you created or assigned are yours to change; anything else is read-only.
  const canEdit = mine || t.createdBy === ME.name || t.assignedBy === ME.name
  const claimable = !canEdit && isTeam(t.assignee) && t.mode === 'claim' && teamOf(t.assignee) === myTeam()
  const due = dueParts(t)
  const setDue = (date, time) => {
    if (!date) return
    const d = dueFromDate(date, time)
    updateTask(t.id, { dueDate: date, dueTime: time || undefined, bucket: d.bucket, due: d.due, ...(!time && remindNeedsTime(t.remind) ? { remind: null } : {}) })
  }
  const setAssignee = (to) => {
    const before = { assignee: t.assignee, mode: t.mode, assignedBy: t.assignedBy }
    updateTask(t.id, { assignee: to, mode: isTeam(to) ? 'claim' : undefined, assignedBy: ME.name })
    if (to !== ME.name) toastUndo(isTeam(to) ? `Sent to the ${teamOf(to)} team · the first to claim it gets it` : `Assigned to ${to}`, () => updateTask(t.id, before))
  }
  const claim = () => { claimTask(t.id); toastUndo(`Claimed from the ${teamOf(t.assignee)} team · it's yours now`, () => unclaimTask(t.id)) }
  const link = t.href ? { type: t.type, label: t.linkLabel ?? t.source.split(' · ')[0], source: t.linkLabel ? t.source : (t.source.split(' · ').slice(1).join(' · ') || TYPES[t.type]?.label) } : null
  const Icon = TYPE_ICON[t.type] ?? TYPE_ICON.task
  const linked = !!t.href
  const [recLabel, ...recRest] = t.source.split(' · ')

  const saveTitle = () => {
    const v = title.trim()
    if (!v) { setTitle(t.title); return }
    if (v !== t.title) updateTask(t.id, { title: v })
  }
  const saveNote = () => {
    if (note === (t.note ?? '')) return
    updateTask(t.id, { note }); setSaved(true)
  }
  const toggleDone = (done) => {
    if (done) completeTask(t)
    else setTaskDone(t.id, false)
  }
  const del = () => {
    const removed = removeTask(t.id)
    const gone = blocks.filter((b) => b.task === t.id)
    setBlocks((bs) => bs.filter((b) => b.task !== t.id))
    onClose()
    show('Task deleted', { label: 'Undo', onClick: () => { restoreTask(removed.task, removed.index); setBlocks((bs) => [...bs, ...gone]) } })
  }
  const removeBlock = () => {
    const b = block
    setBlocks((bs) => bs.filter((x) => x.uid !== b.uid))
    show('Removed from your calendar', { label: 'Undo', onClick: () => setBlocks((bs) => [...bs, b]) })
  }
  const openSlot = () => setSlot({ date: TODAY_KEY, start: '', len: Math.min(90, ceil15(t.est ?? 30)) })
  const addToCal = () => {
    const start = slotStart(slot)
    addBlock({ task: t.id, date: slot.date, start, len: slot.len })
    setSlot(null)
    show(`Added to your calendar · ${slotLabel(slot.date, start, slot.len)}`)
  }
  const ics = () => {
    downloadIcs(`ezydesk-task-${t.id}-${block.date}.ics`, buildIcs([blockEvent(block, t)], t.title))
    show('Downloaded .ics for this block')
  }

  return (
    <Drawer open onClose={() => { saveNote(); onClose() }} title="Task"
      footer={canEdit ? <>
        <Button variant="ghost" icon={Trash2} className="home-tp-delete" onClick={del}>Delete</Button>
        <span className="grow" />
        {t.done
          ? <Button icon={X} onClick={() => setTaskDone(t.id, false)}>Mark not done</Button>
          : <Button variant="primary" icon={Check} onClick={() => toggleDone(true)}>Mark done</Button>}
      </> : claimable ? <>
        <span className="grow" />
        <Button variant="primary" icon={Hand} onClick={claim}>Claim task</Button>
      </> : <span className="small muted">Only {assigneeLabel(t.assignee)} or {t.assignedBy ?? 'the creator'} can complete or delete this task.</span>}>
      <div className="home-tp">
        <div className="home-tp-head">
          {canEdit && <Checkbox key={`${t.id}-${t.done}`} checked={t.done} label={t.done ? 'Mark not done' : 'Mark done'} onChange={toggleDone} />}
          <textarea className={cx('home-tp-title', t.done && 'done')} rows={1} value={title} aria-label="Task title" readOnly={!canEdit}
            onChange={(e) => setTitle(e.target.value.replace(/\n/g, ''))} onBlur={saveTitle}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } if (e.key === 'Escape') { e.stopPropagation(); setTitle(t.title) } }} />
        </div>

        <dl className="home-dl home-tp-dl">
          <dt>Due</dt>
          <dd className={cx(!t.done && (t.bucket === 'overdue' || t.flag === 'bad') && 'home-red')}>
            {canEdit ? (
              <span className="home-tp-due">
                <Input type="date" aria-label="Due date" value={due.date} onChange={(e) => setDue(e.target.value, due.time)} />
                <Input type="time" aria-label="Due time" value={due.time} onChange={(e) => setDue(due.date || TODAY_KEY, e.target.value)} />
              </span>
            ) : <span className="ez-mono">{t.due}</span>}
            <span className="muted xs">{canEdit && <span className="ez-mono">{t.due}</span>}{t.est ? `${canEdit ? ' · ' : ''}about ${dur(t.est)}` : ''}</span>
          </dd>
          <dt>Reminder</dt>
          <dd>
            {canEdit
              ? <ReminderSelect className="home-tp-select" value={t.remind && REMIND_OPTIONS.includes(t.remind) ? t.remind : 'No reminder'} hasTime={!!due.time}
                  onChange={(e) => updateTask(t.id, { remind: e.target.value === 'No reminder' ? null : e.target.value })} />
              : <span>{t.remind ?? 'No reminder'}</span>}
            {canEdit && t.remind && !REMIND_OPTIONS.includes(t.remind) && <span className="muted xs">{t.remind}</span>}
          </dd>
          <dt>Repeat</dt>
          <dd>
            {canEdit ? (
              <select className="vela-input ez-kit-control ez-kit-select select home-tp-select" aria-label="Repeat" value={t.repeat ?? REPEATS[0]}
                onChange={(e) => updateTask(t.id, { repeat: e.target.value === REPEATS[0] ? undefined : e.target.value })}>
                {REPEATS.map((r) => <option key={r}>{r}</option>)}
              </select>
            ) : <span>{t.repeat ?? REPEATS[0]}</span>}
            {repeats(t) && !t.done && <span className="muted xs">Next one is added when this is done</span>}
          </dd>
          <dt>Priority</dt>
          <dd>
            {canEdit ? (
              <select className="vela-input ez-kit-control ez-kit-select select home-tp-select" aria-label="Priority" value={t.priority ?? 'Normal'}
                onChange={(e) => updateTask(t.id, { priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </select>
            ) : <span>{t.priority ?? 'Normal'}</span>}
          </dd>
          <dt>Assignee</dt>
          <dd>
            {isTeam(t.assignee)
              ? <span className="vela-avatar vela-avatar--xs ez-tint-gray" aria-hidden="true"><UsersIcon size={14} strokeWidth={SW} /></span>
              : <Avatar name={t.assignee} size={24} />}
            {canEdit ? (
              <select className="vela-input ez-kit-control ez-kit-select select home-tp-select" aria-label="Assignee" value={t.assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value={ME.name}>Me</option>
                <optgroup label="People">{TEAM.filter((p) => p.name !== ME.name).map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}</optgroup>
                <optgroup label="Teams (first to claim)">{teamNames().map((n) => <option key={n} value={`team:${n}`}>{n} team</option>)}</optgroup>
              </select>
            ) : <span>{assigneeLabel(t.assignee)}{isTeam(t.assignee) && t.mode === 'claim' ? ' · first to claim' : ''}</span>}
            {t.assignedBy && t.assignedBy !== t.assignee && <span className="muted xs">Assigned by {you(t.assignedBy)}</span>}
          </dd>
          <dt>Calendar</dt>
          <dd className="home-tp-cal">
            {block ? (<>
              <CalendarClock size={14} strokeWidth={SW} aria-hidden="true" />
              <span>On your calendar <span className="ez-mono">{slotLabel(block.date, block.start, block.len)}</span>{synced && <span className="muted xs"> · also in {synced}</span>}</span>
              <span className="home-tp-cal-actions">
                <Button size="sm" variant="ghost" icon={Download} onClick={ics}>Download .ics</Button>
                <Button size="sm" variant="ghost" onClick={removeBlock}>Remove</Button>
              </span>
            </>) : !mine ? <span className="muted">Only for tasks assigned to you</span>
              : t.done ? <span className="muted">Not on your calendar</span>
              : !slot ? <Button size="sm" icon={CalendarPlus} onClick={openSlot}>Add to my calendar</Button>
              : null}
          </dd>
        </dl>
        {slot && !block && (
          <div className="home-tp-slot">
            <SlotFields slot={slot} setSlot={setSlot} showDate />
            <div className="row home-tp-slot-actions">
              <Button size="sm" variant="ghost" onClick={() => setSlot(null)}>Cancel</Button>
              <Button size="sm" icon={CalendarPlus} onClick={addToCal} disabled={!slot.date}>Add block</Button>
            </div>
          </div>
        )}

        <section className="home-tp-sec">
          <h3 className="ez-overline">Linked to</h3>
          {canEdit ? (
            <LinkPicker link={link}
              onPick={(m) => updateTask(t.id, { href: m.href, linkLabel: m.label, source: m.source, type: m.type })}
              onClear={() => updateTask(t.id, { href: undefined, linkLabel: undefined, source: 'Manual task', type: 'task' })} />
          ) : !linked && <p className="small muted home-tp-none">Not linked to a record · {t.source}</p>}
          {linked && (
            <div className={cx('home-tp-open', !canEdit && 'home-linked home-tp-linked')}>
              {!canEdit && <>
                <span className="ez-row__icon" title={TYPES[t.type]?.label}><Icon strokeWidth={SW} aria-hidden="true" /></span>
                <div className="ez-row__body">
                  <div className="ez-row-title">{t.linkLabel ?? recLabel}</div>
                  <div className="ez-meta">{t.linkLabel ? t.source : (recRest.join(' · ') || TYPES[t.type]?.label)}</div>
                </div>
              </>}
              <Button size="sm" icon={ArrowUpRight} onClick={() => { saveNote(); onClose(); navigate(t.href) }}>{openLabel(t.href)}</Button>
            </div>
          )}
        </section>

        <section className="home-tp-sec">
          <Field label="Notes" hint={saved ? 'Saved' : 'Saved when you click away.'}>
            <Textarea rows={5} value={note} aria-label="Notes" placeholder="Add details, links or next steps" readOnly={!canEdit}
              onChange={(e) => { setNote(e.target.value); setSaved(false) }} onBlur={saveNote} />
          </Field>
        </section>

        <section className="home-tp-sec">
          <h3 className="ez-overline">Activity</h3>
          <ol className="home-tp-activity">
            {activity(t).map((a) => (
              <li key={a.k}><span className="small">{a.text}</span>{a.at && <span className="xs muted ez-mono">{when(a.at)}</span>}</li>
            ))}
          </ol>
        </section>
      </div>
    </Drawer>
  )
}
