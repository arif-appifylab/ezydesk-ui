// The one task form. Used by My work › Add task and by the top bar › Create › Task.
// Usage: const [form, setForm] = useState(() => emptyTask()); <TaskFields form={form} setForm={setForm} />;
// on save: const res = saveTask(form) → { task, mine, message }.
import { Search, X, SquareKanban, Ticket, Contact, ListChecks, MessageSquare, UsersRound, CircleCheck } from 'lucide-react'
import { Field, Input, Select, Textarea, Button, Switch, cx } from '../../components/ui'
import { searchLinkables, LINK_KINDS } from './linkables'
import { ME, TEAM } from '../../data/mock'
import { addTask, teamNames, nextInRotation, isTeam, teamOf, myTeam, TODAY_KEY } from '../../data/tasks'
import { addBlock } from './calData'
import { SlotFields, slotStart, slotLabel } from './slot'
import './home.css' // the top bar opens this form from any page

const SW = 1.8
const TODAY = new Date('2026-11-17T00:00:00') // demo "today"
export const TYPE_ICON = { card: SquareKanban, request: Ticket, crm: Contact, meeting: ListChecks, comment: MessageSquare, shift: UsersRound, task: CircleCheck }
const BUCKET_OF = { Today: 'today', Tomorrow: 'upcoming', 'This week': 'upcoming', Later: 'later' }
const FLAG = { Urgent: 'bad', High: 'warn' }

export const emptyTask = (title = '') => ({ title, when: 'Today', date: '2026-11-19', time: '', priority: 'Normal', assignee: ME.name, mode: 'rr', link: null, q: '', notes: '', remind: 'No reminder',
  cal: false, calDate: '', calStart: '', calLen: 30 })

// "Add to my calendar": the date comes from When; "This week" and "Later" ask for one.
const WHEN_DATE = { Today: TODAY_KEY, Tomorrow: '2026-11-18' }
const CAL_DEFAULT = { 'This week': '2026-11-19', Later: '2026-11-24' }
const needsCalDate = (form) => !WHEN_DATE[form.when] && form.when !== 'Pick a date'
const calSlot = (form) => ({
  date: WHEN_DATE[form.when] ?? (form.when === 'Pick a date' ? form.date : form.calDate || CAL_DEFAULT[form.when]),
  start: form.calStart || form.time, len: form.calLen,
})

/** Writes the task to the shared store. Returns { task, mine, message } — message is the toast text, if any. */
export function saveTask(form) {
  let bucket = BUCKET_OF[form.when]
  let due = form.when === 'Today' ? (form.time || 'Today') : `${form.when}${form.time ? ` ${form.time}` : ''}`
  if (form.when === 'Pick a date' && form.date) {
    // Past dates are overdue, the next 7 days upcoming, after that later.
    const d = new Date(`${form.date}T00:00:00`); const days = Math.round((d - TODAY) / 86400000)
    bucket = days < 0 ? 'overdue' : days === 0 ? 'today' : days <= 7 ? 'upcoming' : 'later'
    const label = days === 0 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() !== 2026 && { year: 'numeric' }) })
    due = days === 0 && form.time ? form.time : `${label}${form.time ? ` ${form.time}` : ''}`
  }
  let assignee = form.assignee
  let mode
  let message = null
  if (isTeam(assignee)) {
    const team = teamOf(assignee)
    if (form.mode === 'rr') {
      assignee = nextInRotation(team); mode = 'rr'
      message = assignee === ME.name ? null : `Assigned to ${assignee} via ${team} round robin · they've been notified`
    } else {
      mode = 'claim'
      message = `Sent to the ${team} team · the first to claim it gets it`
    }
  } else if (assignee !== ME.name) {
    message = `Assigned to ${assignee} · they've been notified`
  }
  const l = form.link
  const notes = form.notes.trim()
  const rrNote = mode === 'rr' ? `${teamOf(form.assignee)} round robin` : ''
  const withCal = form.cal && form.assignee === ME.name
  const slot = withCal ? calSlot(form) : null
  const task = addTask({
    bucket, due, title: form.title.trim(), type: l ? l.type : 'task',
    source: l ? l.source : ['Manual task', rrNote].filter(Boolean).join(' · '),
    remind: form.remind && form.remind !== 'No reminder' ? form.remind : null,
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
  const matches = form.link ? [] : searchLinkables(form.q || '')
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
      <Field label="Reminder" hint={forMe ? 'You get a notification at this time.' : 'The assignee gets a notification at this time.'}>
        <Select value={form.remind ?? 'No reminder'} aria-label="Reminder" options={['No reminder', 'At the due time', '15 minutes before', '1 hour before', '1 day before']} onChange={set('remind')} />
      </Field>
      {team && (
        <fieldset className="home-assign-mode">
          <legend className="vela-field__label">Who in the {team} team</legend>
          {[['rr', 'One person on shift (round robin)'], ['claim', 'Whole team (first to claim)']].map(([id, label]) => (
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
        {form.link ? (
          <div className="home-linked">
            <span className="ez-row__icon">{(() => { const I = TYPE_ICON[form.link.type]; return <I strokeWidth={SW} aria-hidden="true" /> })()}</span>
            <div className="ez-row__body"><div className="ez-row-title">{form.link.label}</div><div className="ez-meta">{form.link.source}</div></div>
            <Button type="button" size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove link" onClick={() => setForm((f) => ({ ...f, link: null, q: '' }))} />
          </div>
        ) : (
          <div className="home-linksearch">
            <Input icon={Search} value={form.q} placeholder="Search #1042, Priya, WEB-239, Northwind…" aria-label="Search records to link" onChange={set('q')} />
            {form.q?.trim() && (
              <div className="ez-menu home-linksearch__list" role="listbox" aria-label="Matching records">
                {matches.length === 0 && <div className="ez-meta home-linksearch__none">No matches</div>}
                {matches.map((m) => { const I = TYPE_ICON[m.type]; return (
                  <button type="button" key={m.key} role="option" aria-selected="false" className="ez-menu__item home-linksearch__item" onClick={() => setForm((f) => ({ ...f, link: m, q: '' }))}>
                    <I strokeWidth={SW} aria-hidden="true" />
                    <span className="home-linksearch__text"><span className="ez-row-title">{m.label}</span><span className="ez-meta">{LINK_KINDS[m.kind]}</span></span>
                  </button>
                ) })}
              </div>
            )}
          </div>
        )}
      </Field>
      <Field label="Notes" hint="Optional. Shown when you open the task.">
        <Textarea rows={3} aria-label="Notes" value={form.notes} onChange={set('notes')} />
      </Field>
    </div>
  )
}
