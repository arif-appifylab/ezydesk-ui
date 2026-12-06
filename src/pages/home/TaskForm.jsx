// The one task form. Used by My work › Add task and by the top bar › Create › Task.
// Usage: const [form, setForm] = useState(() => emptyTask()); <TaskFields form={form} setForm={setForm} />;
// on save: const res = saveTask(form) → { task, mine, message }.
import { Search, X, SquareKanban, Ticket, Contact, ListChecks, MessageSquare, UsersRound, CircleCheck } from 'lucide-react'
import { Field, Input, Select, Textarea, Button, Switch, cx } from '../../components/ui'
import { searchLinkables, LINK_KINDS } from './linkables'
import { useState } from 'react'
import { ME, TEAM } from '../../data/mock'
import { DEMO } from '../../data/clock'
import { addTask, teamNames, isTeam, teamOf, myTeam, TODAY_KEY } from '../../data/tasks'
import { pickRoundRobin } from './taskLogic'
import { addBlock } from './calData'
import { SlotFields, slotStart, slotLabel } from './slot'
import './home.css' // the top bar opens this form from any page

const SW = 1.8
const TODAY = new Date(`${DEMO.dateKey}T00:00:00`) // demo "today"
export const TYPE_ICON = { card: SquareKanban, request: Ticket, crm: Contact, meeting: ListChecks, comment: MessageSquare, shift: UsersRound, task: CircleCheck }
const BUCKET_OF = { Today: 'today', Tomorrow: 'upcoming', 'This week': 'upcoming', Later: 'later' }
const FLAG = { Urgent: 'bad', High: 'warn' }

export const emptyTask = (title = '') => ({ title, when: 'Today', date: '2026-11-19', time: '', priority: 'Normal', assignee: ME.name, mode: 'rr', link: null, q: '', notes: '', remind: 'No reminder', repeat: 'Does not repeat',
  cal: false, calDate: '', calStart: '', calLen: 30 })

// "Add to my calendar": the date comes from When; "This week" and "Later" ask for one.
const WHEN_DATE = { Today: TODAY_KEY, Tomorrow: '2026-11-18' }
const CAL_DEFAULT = { 'This week': '2026-11-19', Later: '2026-11-24' }
const needsCalDate = (form) => !WHEN_DATE[form.when] && form.when !== 'Pick a date'
const calSlot = (form) => ({
  date: WHEN_DATE[form.when] ?? (form.when === 'Pick a date' ? form.date : form.calDate || CAL_DEFAULT[form.when]),
  start: form.calStart || form.time, len: form.calLen,
})

/** Repeat rules. A repeating task creates its next occurrence when it is completed (taskLogic.completeTask). */
export const REPEATS = ['Does not repeat', 'Every day', 'Every weekday', 'Every week', 'Every 2 weeks', 'Every month']

export const REMINDERS = ['No reminder', 'At the due time', '15 minutes before', '1 hour before', '1 day before']
/** These reminders count back from a due time, so the task needs one. */
export const remindNeedsTime = (r) => ['At the due time', '15 minutes before', '1 hour before'].includes(r)

/** A date ('YYYY-MM-DD') and optional time → the task's bucket and due label. Past dates are overdue, the next 7 days upcoming, after that later. */
export function dueFromDate(date, time = '') {
  const d = new Date(`${date}T00:00:00`); const days = Math.round((d - TODAY) / 86400000)
  const bucket = days < 0 ? 'overdue' : days === 0 ? 'today' : days <= 7 ? 'upcoming' : 'later'
  const label = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() !== 2026 && { year: 'numeric' }) }).replace(',', '')
  return { bucket, due: days === 0 && time ? time : `${label}${time ? ` ${time}` : ''}` }
}
const MONTH_NO = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 }
/** Best guess of a task's due date and time from its fields, for the task panel's date and time inputs. */
export function dueParts(t) {
  const time = t.dueTime ?? (t.due ?? '').match(/\b(\d{2}:\d{2})\b/)?.[1] ?? ''
  if (t.dueDate) return { date: t.dueDate, time }
  const m = (t.due ?? '').match(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/)
  if (m) return { date: `2026-${String(MONTH_NO[m[2]]).padStart(2, '0')}-${m[1].padStart(2, '0')}`, time }
  if (/^Tomorrow/.test(t.due ?? '')) return { date: '2026-11-18', time }
  return { date: t.bucket === 'today' ? DEMO.dateKey : '', time }
}

/** Writes the task to the shared store. Returns { task, mine, message } — message is the toast text, if any. */
export function saveTask(form) {
  let bucket = BUCKET_OF[form.when]
  let due = form.when === 'Today' ? (form.time || 'Today') : `${form.when}${form.time ? ` ${form.time}` : ''}`
  if (form.when === 'Pick a date' && form.date) ({ bucket, due } = dueFromDate(form.date, form.time))
  const dueDate = form.when === 'Pick a date' ? form.date : WHEN_DATE[form.when]
  let assignee = form.assignee
  let mode
  let message = null
  if (isTeam(assignee)) {
    const team = teamOf(assignee)
    const pick = form.mode === 'rr' ? pickRoundRobin(team) : null
    if (pick) {
      assignee = pick.name; mode = 'rr'
      message = `Assigned to ${assignee} via ${team} round robin (${pick.when})`
    } else {
      if (form.mode === 'rr') message = `Nobody in ${team} is on shift and available · sent to the team to claim`
      mode = 'claim'
      message ??= `Sent to the ${team} team · the first to claim it gets it`
    }
  } else if (assignee !== ME.name) {
    message = `Assigned to ${assignee}`
  }
  const l = form.link
  const notes = form.notes.trim()
  const rrNote = mode === 'rr' ? `${teamOf(form.assignee)} round robin` : ''
  const withCal = form.cal && form.assignee === ME.name
  const slot = withCal ? calSlot(form) : null
  const task = addTask({
    bucket, due, title: form.title.trim(), type: l ? l.type : 'task',
    source: l ? l.source : ['Manual task', rrNote].filter(Boolean).join(' · '),
    remind: form.remind && form.remind !== 'No reminder' && (form.time || !remindNeedsTime(form.remind)) ? form.remind : null,
    dueDate, dueTime: form.time || undefined, repeat: form.repeat && form.repeat !== REPEATS[0] ? form.repeat : undefined,
    note: notes, href: l?.href, linkLabel: l?.label, assignee, mode, priority: form.priority, flag: FLAG[form.priority],
    ...(withCal && { est: slot.len }),
  })
  let block = null
  if (withCal && slot.date) {
    const start = slotStart(slot)
    block = addBlock({ task: task.id, date: slot.date, start, len: slot.len })
    message = `Added to My work and your calendar · ${slotLabel(slot.date, start, slot.len)}`
  }
  const mine = assignee === ME.name || (mode === 'claim' && teamOf(form.assignee) === myTeam())
  return { task, mine, message, block }
}

export function TaskFields({ form, setForm, autoFocus = true }) {
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const people = TEAM.filter((p) => p.name !== ME.name)
  const team = isTeam(form.assignee) ? teamOf(form.assignee) : null
  const forMe = form.assignee === ME.name
  return (
    <div className="home-addtask">
      <Field label="Task">
        <Input autoFocus={autoFocus} value={form.title} placeholder="What needs doing?" aria-label="Task" onChange={set('title')} />
      </Field>
      <div className={cx('home-addtask__row', form.when === 'Pick a date' && 'three')}>
        <Field label="When">
          <Select value={form.when} aria-label="When" options={['Today', 'Tomorrow', 'This week', 'Later', 'Pick a date']} onChange={set('when')} />
        </Field>
        {form.when === 'Pick a date' && (
          <Field label="Date">
            <Input type="date" aria-label="Date" value={form.date} onChange={set('date')} />
          </Field>
        )}
        <Field label="Time" hint="Optional">
          <Input type="time" aria-label="Time" value={form.time} onChange={set('time')} />
        </Field>
      </div>
      <div className="home-addtask__row">
        <Field label="Priority">
          <Select value={form.priority} aria-label="Priority" options={['Normal', 'High', 'Urgent', 'Low']} onChange={set('priority')} />
        </Field>
        <Field label="Assignee">
          <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Assignee" value={form.assignee} onChange={set('assignee')}>
            <option value={ME.name}>Me</option>
            <optgroup label="People">
              {people.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
            </optgroup>
            <optgroup label="Teams">
              {teamNames().map((t) => <option key={t} value={`team:${t}`}>{t} team</option>)}
            </optgroup>
          </select>
        </Field>
      </div>
      <Field label="Repeat" hint={form.repeat !== REPEATS[0] ? 'The next one is created when you complete this one.' : undefined}>
        <Select value={form.repeat ?? REPEATS[0]} aria-label="Repeat" options={REPEATS} onChange={set('repeat')} />
      </Field>
      <Field label="Reminder" hint={!form.time ? 'Set a time above to be reminded at or just before it.' : forMe ? 'You get a notification at this time.' : 'The assignee gets a notification at this time.'}>
        <ReminderSelect value={form.time || !remindNeedsTime(form.remind) ? form.remind : 'No reminder'} hasTime={!!form.time} onChange={set('remind')} />
      </Field>
      {team && (
        <fieldset className="home-assign-mode">
          <legend className="vela-field__label">Who in the {team} team</legend>
          {[['rr', 'Next person on shift (round robin, skips Away)'], ['claim', 'Whole team (first to claim)']].map(([id, label]) => (
            <label key={id} className="vela-check vela-check--radio">
              <input type="radio" name="assign-mode" value={id} checked={form.mode === id} onChange={() => setForm((f) => ({ ...f, mode: id }))} />
              <span className="vela-check__box" />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="home-calopt">
        <div className="home-calopt__head">
          <div className="grow">
            <div className="vela-field__label">Add to my calendar</div>
            <div className="vela-field__hint">{forMe ? 'Blocks time for it on My calendar.' : 'Only for your own tasks.'}</div>
          </div>
          {forMe && <Switch on={form.cal} label="Add to my calendar" onChange={(v) => setForm((f) => ({ ...f, cal: v }))} />}
        </div>
        {forMe && form.cal && (
          <SlotFields slot={calSlot(form)} showDate={needsCalDate(form)}
            setSlot={(fn) => setForm((f) => { const s = fn(calSlot(f)); return { ...f, calDate: s.date, calStart: s.start, calLen: s.len } })} />
        )}
      </div>
      <Field label="Link to" hint="Optional. A request, conversation, card, deal or contact. The task opens it.">
        <LinkPicker link={form.link} onPick={(m) => setForm((f) => ({ ...f, link: m, q: '' }))} onClear={() => setForm((f) => ({ ...f, link: null, q: '' }))} />
      </Field>
      <Field label="Notes" hint="Optional. Shown when you open the task.">
        <Textarea rows={3} aria-label="Notes" value={form.notes} onChange={set('notes')} />
      </Field>
    </div>
  )
}

/** Reminder choices. The ones that count back from a due time are disabled until the task has a time. */
export function ReminderSelect({ value, hasTime, onChange, className }) {
  return (
    <select className={cx('vela-input ez-kit-control ez-kit-select select', className)} aria-label="Reminder" value={value ?? 'No reminder'} onChange={onChange}>
      {REMINDERS.map((r) => <option key={r} value={r} disabled={!hasTime && remindNeedsTime(r)}>{r}</option>)}
    </select>
  )
}

/** Pick the record a task is about: shows the linked record, or a search over requests, conversations, cards, deals and contacts. */
export function LinkPicker({ link, onPick, onClear }) {
  const [q, setQ] = useState('')
  if (link) {
    const I = TYPE_ICON[link.type] ?? TYPE_ICON.task
    return (
      <div className="home-linked">
        <span className="ez-row__icon"><I strokeWidth={SW} aria-hidden="true" /></span>
        <div className="ez-row__body"><div className="ez-row-title">{link.label}</div><div className="ez-meta">{link.source}</div></div>
        <Button type="button" size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove link" onClick={onClear} />
      </div>
    )
  }
  const matches = searchLinkables(q)
  return (
    <div className="home-linksearch">
      <Input icon={Search} value={q} placeholder="Search #1042, Priya, WEB-239, Northwind…" aria-label="Search records to link" onChange={(e) => setQ(e.target.value)} />
      {q.trim() && (
        <div className="ez-menu home-linksearch__list" role="listbox" aria-label="Matching records">
          {matches.length === 0 && <div className="ez-meta home-linksearch__none">No matches</div>}
          {matches.map((m) => { const I = TYPE_ICON[m.type]; return (
            <button type="button" key={m.key} role="option" aria-selected="false" className="ez-menu__item home-linksearch__item" onClick={() => { setQ(''); onPick(m) }}>
              <I strokeWidth={SW} aria-hidden="true" />
              <span className="home-linksearch__text"><span className="ez-row-title">{m.label}</span><span className="ez-meta">{LINK_KINDS[m.kind]}</span></span>
            </button>
          ) })}
        </div>
      )}
    </div>
  )
}
