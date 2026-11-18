// Task detail panel (side drawer), opened from My work and My calendar. Shows the TASK: title, status, due,
// priority, assignee, calendar block, the linked record, notes and activity.
// Usage: <TaskPanel id={taskId} onClose={...} show={toastShow} /> — show(text, action) is the page's toast.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, CalendarPlus, CalendarClock, Download, Trash2, Check, X, Users as UsersIcon } from 'lucide-react'
import { Drawer, Button, Checkbox, Avatar, Textarea, Field, cx } from '../../components/ui'
import { useTasks, setTaskDone, updateTask, removeTask, restoreTask, isTeam, teamOf, assigneeLabel, TODAY_KEY } from '../../data/tasks'
import { useBlocks, setBlocks, addBlock } from './calData'
import { TYPES } from './data'
import { TYPE_ICON } from './TaskForm'
import { SlotFields, slotStart, slotLabel } from './slot'
import { buildIcs, blockEvent, downloadIcs } from './ics'
import { ceil15, dur } from './dates'
import { ME } from '../../data/mock'

const SW = 1.8
const PRIORITIES = ['Urgent', 'High', 'Normal', 'Low']

/** What the linked record is, from where it opens. */
const RECORD = [
  ['/tickets', 'request'], ['/projects', 'card'], ['/crm/deals', 'deal'], ['/crm/contacts', 'contact'], ['/crm/companies', 'company'],
  ['/inbox', 'conversation'], ['/team', 'Team & Shifts'], ['/calendar', 'meeting'], ['/kb', 'knowledge base'],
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

export default function TaskPanel({ id, onClose, show }) {
  const tasks = useTasks()
  const blocks = useBlocks()
  const navigate = useNavigate()
  const t = tasks.find((x) => x.id === id)
  const block = blocks.find((b) => b.task === id)
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)
  const [slot, setSlot] = useState(null) // { date, start, len } while "Add to my calendar" is open

  // Reset the editable fields when a different task opens.
  useEffect(() => {
    setTitle(t?.title ?? ''); setNote(t?.note ?? ''); setSaved(false); setSlot(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (!t) return <Drawer open={false} />
  const mine = t.assignee === ME.name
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
    setTaskDone(t.id, done)
    if (done) show?.('Moved to Done', { label: 'Undo', onClick: () => setTaskDone(t.id, false) })
  }
  const del = () => {
    const removed = removeTask(t.id)
    const gone = blocks.filter((b) => b.task === t.id)
    setBlocks((bs) => bs.filter((b) => b.task !== t.id))
    onClose()
    show?.('Task deleted', { label: 'Undo', onClick: () => { restoreTask(removed.task, removed.index); setBlocks((bs) => [...bs, ...gone]) } })
  }
  const removeBlock = () => {
    const b = block
    setBlocks((bs) => bs.filter((x) => x.uid !== b.uid))
    show?.('Removed from your calendar', { label: 'Undo', onClick: () => setBlocks((bs) => [...bs, b]) })
  }
  const openSlot = () => setSlot({ date: TODAY_KEY, start: '', len: Math.min(90, ceil15(t.est ?? 30)) })
  const addToCal = () => {
    const start = slotStart(slot)
    addBlock({ task: t.id, date: slot.date, start, len: slot.len })
    setSlot(null)
    show?.(`Added to your calendar · ${slotLabel(slot.date, start, slot.len)}`)
  }
  const ics = () => {
    downloadIcs(`ezydesk-task-${t.id}-${block.date}.ics`, buildIcs([blockEvent(block, t)], t.title))
    show?.('Downloaded .ics for this block')
  }

  return (
    <Drawer open onClose={() => { saveNote(); onClose() }} title="Task"
      footer={<>
        <Button variant="ghost" icon={Trash2} className="home-tp-delete" onClick={del}>Delete</Button>
        <span className="grow" />
        {t.done
          ? <Button icon={X} onClick={() => setTaskDone(t.id, false)}>Mark not done</Button>
          : <Button variant="primary" icon={Check} onClick={() => toggleDone(true)}>Mark done</Button>}
      </>}>
      <div className="home-tp">
        <div className="home-tp-head">
          <Checkbox key={`${t.id}-${t.done}`} checked={t.done} label={t.done ? 'Mark not done' : 'Mark done'} onChange={toggleDone} />
          <textarea className={cx('home-tp-title', t.done && 'done')} rows={1} value={title} aria-label="Task title"
            onChange={(e) => setTitle(e.target.value.replace(/\n/g, ''))} onBlur={saveTitle}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } if (e.key === 'Escape') { e.stopPropagation(); setTitle(t.title) } }} />
        </div>

        <dl className="home-dl home-tp-dl">
          <dt>Due</dt>
          <dd className={cx('ez-mono', !t.done && (t.bucket === 'overdue' || t.flag === 'bad') && 'home-red')}>{t.due}{t.est ? <span className="muted"> · about {dur(t.est)}</span> : null}</dd>
          {t.remind && <><dt>Reminder</dt><dd>{t.remind}</dd></>}
          <dt>Priority</dt>
          <dd>
            <select className="vela-input ez-kit-control ez-kit-select select home-tp-select" aria-label="Priority" value={t.priority ?? 'Normal'}
              onChange={(e) => updateTask(t.id, { priority: e.target.value })}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </dd>
          <dt>Assignee</dt>
          <dd>
            {isTeam(t.assignee)
              ? <span className="vela-avatar vela-avatar--xs ez-tint-gray" aria-hidden="true"><UsersIcon size={14} strokeWidth={SW} /></span>
              : <Avatar name={t.assignee} size={24} />}
            <span>{mine ? 'You' : assigneeLabel(t.assignee)}{isTeam(t.assignee) && t.mode === 'claim' ? ' · first to claim' : ''}</span>
            {t.assignedBy && t.assignedBy !== t.assignee && <span className="muted xs">Assigned by {you(t.assignedBy)}</span>}
          </dd>
          <dt>Calendar</dt>
          <dd className="home-tp-cal">
            {block ? (<>
              <CalendarClock size={14} strokeWidth={SW} aria-hidden="true" />
              <span>On your calendar <span className="ez-mono">{slotLabel(block.date, block.start, block.len)}</span></span>
              <span className="home-tp-cal-actions">
                <Button size="sm" variant="ghost" icon={Download} onClick={ics}>Download .ics</Button>
                <Button size="sm" variant="ghost" onClick={removeBlock}>Remove</Button>
              </span>
            </>) : !mine ? <span className="muted">Only for your own tasks</span>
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
          {linked ? (
            <div className="home-linked home-tp-linked">
              <span className="ez-row__icon" title={TYPES[t.type]?.label}><Icon strokeWidth={SW} aria-hidden="true" /></span>
              <div className="ez-row__body">
                <div className="ez-row-title">{t.linkLabel ?? recLabel}</div>
                <div className="ez-meta">{t.linkLabel ? t.source : (recRest.join(' · ') || TYPES[t.type]?.label)}</div>
              </div>
              <Button size="sm" icon={ArrowUpRight} onClick={() => { saveNote(); onClose(); navigate(t.href) }}>{openLabel(t.href)}</Button>
            </div>
          ) : <p className="small muted home-tp-none">Not linked to a record · {t.source}</p>}
        </section>

        <section className="home-tp-sec">
          <Field label="Notes" hint={saved ? 'Saved' : 'Saved when you click away.'}>
            <Textarea rows={5} value={note} aria-label="Notes" placeholder="Add details, links or next steps"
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
