import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  ChevronLeft, ChevronRight, Plus, Video, RefreshCw, Users, Clock, Contact, CalendarX, CalendarClock, MapPin, CheckSquare, ArrowUpRight,
  CalendarDays, Pencil, Copy, Link2, FileText, AlignLeft, Check, SlidersHorizontal, CalendarCheck,
} from 'lucide-react'
import { PageHeader, Button, Chip, Avatar, Segmented, Drawer, Checkbox, Menu, MenuItem, Empty } from '../../components/ui'
import { TODAY, NOW, CALENDARS, TEAM_DAY, TODAY_DATE, fmtH, fmtDay, dateOf, weekPos, monthOff, sameDay, monthCells, taskBlockEvents } from './data'
import Month from './Month'
import { WHERE, MeetingForm, RescheduleDialog, CancelDialog, linkHref } from './dialogs'
import { recordingHref } from './recStore'
import { toast } from '../settings/toast'
import { useAllEvents, useBookings, bookingHref, roomHref, meetLink, isPast, dateKeyOf } from '../../data/calendarStore'
import { contactHref } from '../../data/crm'
import { useBlocks, calTask, SOURCES } from '../home/calData'
import { useTasks } from '../../data/tasks'
import { ME } from '../../data/mock'

export { WHERE }
const ROW = 48
const narrow = () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const dayAt = (offset, i) => new Date(2026, 10, 16 + offset * 7 + i)
const dateFor = (offset, i) => {
  const d = dayAt(offset, i)
  return { dow: d.toLocaleDateString('en-GB', { weekday: 'short' }), n: d.getDate(), month: d.toLocaleDateString('en-GB', { month: 'short' }) }
}

function lanes(evts) {
  // side-by-side layout for overlapping events in the same day
  return evts.map((e) => {
    const overlap = evts.filter((o) => o.day === e.day && o.start < e.start + e.dur && e.start < o.start + o.dur)
    return { ...e, lane: overlap.indexOf(e), lanes: overlap.length }
  })
}

export default function Week() {
  const navigate = useNavigate()
  // Links from other sections: ?event=e12 opens an event, ?new=1&with=Name&where=meet opens "New meeting" prefilled
  const [params, setParams] = useSearchParams()
  const events = useAllEvents()
  const bookings = useBookings()
  const linked = events.find((e) => e.id === params.get('event'))
  const [view, setView] = useState(() => (linked ? (weekPos(dateOf(linked)).offset >= 0 ? 'week' : 'month') : narrow() ? 'day' : 'week'))
  const [offset, setOffset] = useState(() => (linked ? Math.max(weekPos(dateOf(linked)).offset, 0) : 0))
  const [dayI, setDayI] = useState(() => (linked ? weekPos(dateOf(linked)).day : TODAY)) // day view: which day of the week on screen
  const [mOff, setMOff] = useState(() => (linked ? monthOff(dateOf(linked)) : 0)) // month view: 0 = November 2026
  const [shown, setShown] = useState(Object.fromEntries(CALENDARS.map((c) => [c.id, true])))
  const [open, setOpenRaw] = useState(() => linked?.id || null)
  const setOpen = (id) => { setOpenRaw(id); if (!id && params.get('event')) setParams({}) }
  const [form, setFormRaw] = useState(() => (params.get('new') === '1' ? { prefill: { with: params.get('with') || '', where: params.get('where') || 'native' } } : null)) // { ev } | { prefill }
  const setForm = (v) => { setFormRaw(v); if (!v && params.get('new')) setParams({}) }
  const [resched, setResched] = useState(null)
  const [cancel, setCancel] = useState(null)

  // My task blocks: live from the shared block and task stores (Home › My calendar, My work)
  const blocks = useBlocks(), tasks = useTasks()
  const all = [...events, ...taskBlockEvents(blocks, tasks, ME.name)]
  const single = view === 'day'
  const days = single ? 1 : 7
  const mine = all.filter((e) => shown[e.cal])
  const inWeek = mine.map((e) => ({ ...e, ...weekPos(dateOf(e)) })).filter((e) => e.offset === offset && (!single || e.day === dayI))
  const timed = lanes(inWeek.filter((e) => e.kind !== 'allday'))
  const allDay = inWeek.filter((e) => e.kind === 'allday')
  // The grid shows 08:00–20:00 and grows when a meeting starts earlier or ends later.
  const H0 = Math.max(0, Math.min(8, ...timed.map((e) => Math.floor(e.start))))
  const H1 = Math.min(24, Math.max(20, ...timed.map((e) => Math.ceil(e.start + e.dur))))
  const HOURS = Array.from({ length: H1 - H0 }, (_, i) => H0 + i)
  const cols = single ? [dayI] : [0, 1, 2, 3, 4, 5, 6]
  const first = dateFor(offset, cols[0]), last = dateFor(offset, cols[cols.length - 1])
  const ev = all.find((e) => e.id === open)
  const booking = ev?.bookingId ? bookings.find((b) => b.id === ev.bookingId) : null
  const calTone = (id) => CALENDARS.find((c) => c.id === id)?.tone ?? 'accent'
  const weekStart = dayAt(offset, 0)
  const monthTitle = monthCells(mOff).first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const title = view === 'team' ? 'Today · Tuesday 17 November'
    : view === 'month' ? monthTitle
    : single ? dayAt(offset, dayI).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    : `${first.n} ${first.month} – ${last.n} ${last.month} 2026`

  const switchView = (v) => {
    if (v === 'month' && view !== 'month') setMOff(monthOff(weekStart))
    if ((v === 'week' || v === 'day') && view === 'month') { setOffset(mOff === 0 ? 0 : weekPos(monthCells(mOff).first).offset); if (mOff === 0) setDayI(TODAY) }
    setView(v)
  }
  const goTo = (d) => { const p = weekPos(d); setOffset(p.offset); setDayI(p.day) }
  const openDay = (d) => { goTo(d); setView(narrow() ? 'day' : 'week') }
  const step = (n) => {
    if (view === 'month') setMOff(mOff + n)
    else if (single) goTo(dayAt(offset, dayI + n))
    else setOffset(offset + n)
  }
  const today = () => { setOffset(0); setMOff(0); setDayI(TODAY) }
  const pickMini = (d) => (view === 'month' ? setMOff(monthOff(d)) : view === 'team' ? openDay(d) : goTo(d))
  const show = (e) => { if (!e) return; const d = dateOf(e); goTo(d); setMOff(monthOff(d)); if (view === 'team') setView('week') }
  const copyMeet = (e) => { try { navigator.clipboard?.writeText(`https://${meetLink(e)}`) } catch { /* blocked */ } toast('Meet link copied') }
  const ended = ev && (ev.done || isPast(ev))
  const editable = ev && !ended && ev.kind !== 'external' && ev.kind !== 'allday'
  const isBooking = ev && (ev.bookingId || ev.kind === 'booked')

  const calendarsList = (g) => CALENDARS.filter((c) => c.group === g)

  return (
    <div className="cal-fill">
      <PageHeader title="Calendar" subtitle="Your meetings, booked appointments and team availability. Synced with Google and Outlook."
        actions={<>
          <Segmented value={view} onChange={switchView} items={[{ id: 'day', label: 'Day' }, { id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }, { id: 'team', label: 'Team' }]} />
          <Button variant="primary" icon={Plus} onClick={() => setForm({ prefill: {} })}>New meeting</Button>
        </>} />

      <div className="cal-layout">
        <aside className="cal-side">
          <MiniMonth off={view === 'month' ? mOff : view === 'team' ? 0 : monthOff(single ? dayAt(offset, dayI) : weekStart)} week={view === 'week' || view === 'day' ? offset : null} onPick={pickMini} />
          {['My calendars', 'Team'].map((g) => (
            <div key={g} className="cal-side-group">
              <div className="cal-side-label">{g}</div>
              {calendarsList(g).map((c) => (
                <label key={c.id} className="cal-cal-row">
                  <Checkbox checked={shown[c.id]} onChange={(v) => setShown({ ...shown, [c.id]: v })} label={c.label} />
                  {c.blocks ? <CheckSquare size={12} strokeWidth={1.8} aria-hidden="true" className="cal-swatch-icon" /> : <span className={`cal-swatch cal-t-${c.tone}`} />}
                  <span className="truncate small grow">{c.label}</span>
                  {c.sync && <span className="xs muted">{c.sync}</span>}
                </label>
              ))}
            </div>
          ))}
          <div className="cal-sync"><RefreshCw size={14} strokeWidth={1.8} aria-hidden="true" />Synced <span className="ez-mono">2 min</span> ago</div>
        </aside>

        <div className="vela-card cal-main">
          <div className="cal-toolbar">
            {view !== 'team' && <>
              <Button size="sm" onClick={today}>Today</Button>
              <Button size="sm" variant="ghost" iconOnly icon={ChevronLeft} aria-label={view === 'month' ? 'Previous month' : single ? 'Previous day' : 'Previous week'} onClick={() => step(-1)} />
              <Button size="sm" variant="ghost" iconOnly icon={ChevronRight} aria-label={view === 'month' ? 'Next month' : single ? 'Next day' : 'Next week'} onClick={() => step(1)} />
            </>}
            <span className="cal-toolbar-title">{title}</span>
            <span className="grow" />
            <span className="xs muted cal-wide-only">GMT+6 · Dhaka</span>
            {view !== 'team' && (
              <span className="cal-narrow-only">
                <Menu align="right" width={250} trigger={<Button size="sm" variant="ghost" icon={SlidersHorizontal}>Calendars</Button>}>
                  {CALENDARS.map((c) => (
                    <MenuItem key={c.id} role="menuitemcheckbox" aria-checked={shown[c.id]} onClick={() => setShown({ ...shown, [c.id]: !shown[c.id] })}
                      right={shown[c.id] ? <Check size={16} strokeWidth={1.8} aria-hidden="true" /> : null}>{c.label}</MenuItem>
                  ))}
                </Menu>
              </span>
            )}
          </div>

          {view === 'team' ? <TeamAvailability events={events} onOpen={(to) => navigate(to)} /> : view === 'month' ? (
            <Month off={mOff} events={mine} onOpen={setOpen} onPickDay={openDay} />
          ) : (
            <div className="cal-scroll">
              <div className="cal-grid" style={{ gridTemplateColumns: `52px repeat(${days}, minmax(0, 1fr))` }}>
                <div className="cal-corner" />
                {cols.map((i) => {
                  const d = dateFor(offset, i)
                  return (
                    <div key={i} className={`cal-dayhead ${offset === 0 && i === TODAY ? 'today' : ''}`}>
                      <span className="xs muted">{d.dow}</span><span className="cal-daynum">{d.n}</span>
                    </div>
                  )
                })}
                {allDay.length > 0 && <>
                  <div className="cal-allday-label xs muted">All day</div>
                  {cols.map((i) => (
                    <div key={i} className="cal-allday">
                      {allDay.filter((e) => e.day === i).map((e) => (
                        <button key={e.id} className={`cal-mchip allday cal-t-${calTone(e.cal)}`} title={e.title} onClick={() => setOpen(e.id)}><span className="truncate">{e.title}</span></button>
                      ))}
                    </div>
                  ))}
                </>}
                <div className="cal-gutter">
                  {HOURS.map((h) => <div key={h} className="cal-hour" style={{ height: ROW }}>{h === H0 ? '' : fmtH(h)}</div>)}
                </div>
                {cols.map((i) => (
                  <div key={i} className={`cal-day ${i >= 5 ? 'weekend' : ''}`} style={{ height: ROW * HOURS.length }}>
                    {HOURS.map((h) => (
                      <button key={h} type="button" tabIndex={-1} className="cal-slot" style={{ height: ROW }}
                        aria-label={`New meeting on ${fmtDay(dayAt(offset, i))} at ${fmtH(h)}`} onClick={() => setForm({ prefill: { date: key(dayAt(offset, i)), start: h } })} />
                    ))}
                    {timed.filter((e) => e.day === i).map((e) => e.kind === 'task' ? (
                      <button key={e.id} className={`cal-ev cal-task ${e.done ? 'done' : ''} ${e.dur < 0.5 ? 'short' : ''}`}
                        title={`${fmtH(e.start)} – ${fmtH(e.start + e.dur)} · ${e.title}`}
                        style={{ top: (e.start - H0) * ROW + 1, height: Math.max(e.dur * ROW - 2, 10), left: `calc(${(100 / e.lanes) * e.lane}% + 2px)`, width: `calc(${100 / e.lanes}% - 4px)` }}
                        onClick={() => setOpen(e.id)}>
                        <span className="cal-ev-title"><CheckSquare size={12} strokeWidth={1.8} aria-hidden="true" />{e.title}</span>
                        {e.dur >= 0.5 && <span className="cal-ev-time">{fmtH(e.start)} – {fmtH(e.start + e.dur)}</span>}
                      </button>
                    ) : (
                      <button key={e.id} className={`cal-ev cal-t-${calTone(e.cal)} ${e.kind === 'external' ? 'ext' : ''} ${e.kind === 'focus' ? 'focus' : ''} ${e.done || isPast(e) ? 'done' : ''}`}
                        title={`${fmtH(e.start)} – ${fmtH(e.start + e.dur)} · ${e.title}`}
                        style={{ top: (e.start - H0) * ROW + 1, height: Math.max(e.dur * ROW - 3, 18), left: `calc(${(100 / e.lanes) * e.lane}% + 2px)`, width: `calc(${100 / e.lanes}% - 4px)` }}
                        onClick={() => setOpen(e.id)}>
                        <span className="cal-ev-title">{e.title}</span>
                        {e.dur >= 0.5 && <span className="cal-ev-time">{fmtH(e.start)}{e.where === 'native' ? ' · EzyDesk' : e.where === 'meet' ? ' · Meet' : ''}</span>}
                      </button>
                    ))}
                    {offset === 0 && i === TODAY && <div className="cal-now" style={{ top: (NOW - H0) * ROW }} />}
                  </div>
                ))}
              </div>
              {timed.length === 0 && allDay.length === 0 && (
                <div className="cal-empty-week"><Empty icon={CalendarDays} title={single ? 'Nothing on this day' : 'Nothing this week'}>Click a time slot or use New meeting to add one.</Empty></div>
              )}
            </div>
          )}
        </div>
      </div>

      {ev?.kind === 'task' ? <TaskBlock ev={ev} onClose={() => setOpen(null)} onGo={(to) => { setOpen(null); navigate(to) }} /> : (
      <Drawer open={!!ev} onClose={() => setOpen(null)} title={ev?.title}
        footer={ev && (ev.kind === 'allday'
          ? <Button icon={ArrowUpRight} onClick={() => navigate(ev.sub === 'leave' ? '/team/leave' : '/team/schedule')}>{ev.sub === 'leave' ? 'Open leave' : 'Open schedule'}</Button>
          : ended ? (ev.rec && <Button variant="primary" icon={FileText} onClick={() => navigate(recordingHref(ev.rec))}>View notes</Button>)
          : editable && <>
            <Button variant="ghost" icon={CalendarX} className="cal-danger-btn" onClick={() => setCancel(ev)}>Cancel meeting</Button>
            {isBooking ? <Button icon={CalendarClock} onClick={() => setResched(ev)}>Reschedule</Button> : <Button icon={Pencil} onClick={() => setForm({ ev })}>Edit</Button>}
            {ev.where === 'native' && <Button variant="primary" icon={Video} onClick={() => navigate(roomHref(ev))}>Join</Button>}
            {ev.where === 'meet' && <Button variant="primary" icon={Copy} onClick={() => copyMeet(ev)}>Copy Meet link</Button>}
          </>)}>
        {ev && (
          <div className="stack">
            <div className="row wrap">
              {isBooking && <Chip tone="acc">Booked{ev.type ? ` · ${ev.type}` : ''}</Chip>}
              {!isBooking && ev.kind === 'internal' && <Chip>{ev.contact ? 'Customer meeting' : 'Internal'}</Chip>}
              {ev.kind === 'external' && <Chip tone="info">From {CALENDARS.find((c) => c.id === ev.cal)?.sync}</Chip>}
              {ev.kind === 'focus' && <Chip>Focus time</Chip>}
              {ev.kind === 'allday' && <Chip tone={ev.sub === 'leave' ? 'warn' : 'info'}>{ev.sub === 'leave' ? 'Leave' : 'Shift change'}</Chip>}
              {booking?.status === 'unconfirmed' && <Chip tone="warn">Awaiting confirmation</Chip>}
              {ev.kind !== 'allday' && ended && <Chip tone="ok">{ev.rec ? 'Completed' : 'Ended'}</Chip>}
            </div>
            {ev.kind === 'allday' ? (
              <div className="cal-dl">
                <Clock size={16} strokeWidth={1.8} aria-hidden="true" /><span>{fmtDay(dateOf(ev))} · All day</span>
                <Users size={16} strokeWidth={1.8} aria-hidden="true" /><span className="row"><Avatar name={ev.host} size={24} />{ev.host}</span>
                <CalendarClock size={16} strokeWidth={1.8} aria-hidden="true" /><span>{ev.note}</span>
              </div>
            ) : (
            <div className="cal-dl">
              <Clock size={16} strokeWidth={1.8} aria-hidden="true" /><span>{fmtDay(dateOf(ev))} · <span className="ez-mono">{fmtH(ev.start)} – {fmtH(ev.start + ev.dur)}</span></span>
              <MapPin size={16} strokeWidth={1.8} aria-hidden="true" /><span>{WHERE[ev.where]}{ev.where === 'meet' && <span className="muted ez-mono"> · {meetLink(ev)}</span>}{ev.where === 'native' && <span className="muted"> · recording and AI notes on</span>}</span>
              <Users size={16} strokeWidth={1.8} aria-hidden="true" /><span className="row wrap"><Avatar name={ev.host} size={24} />{ev.host} (host){ev.with.map((w) => <span key={w} className="row"><Avatar name={w} size={24} />{w}</span>)}</span>
              {ev.link && <><Link2 size={16} strokeWidth={1.8} aria-hidden="true" /><span><button className="cal-link" onClick={() => navigate(linkHref(ev.link))}>{ev.link}</button></span></>}
              {ev.agenda && <><AlignLeft size={16} strokeWidth={1.8} aria-hidden="true" /><span className="cal-pre">{ev.agenda}</span></>}
            </div>
            )}
            {ev.kind === 'external' && <div className="xs muted">Synced from {CALENDARS.find((c) => c.id === ev.cal)?.sync}. Change it there and it updates here.</div>}
            {ev.contact && (
              <div className="cal-crm">
                <div className="row between"><span className="row small strong"><Contact size={16} strokeWidth={1.8} aria-hidden="true" className="cal-icon" />CRM · {ev.contact}</span><Button size="sm" variant="ghost" onClick={() => navigate(contactHref(ev.contact))}>Open contact</Button></div>
                <div className="xs muted" style={{ marginTop: 6 }}>{booking ? `Booked from ${booking.source}. ${booking.reminders}.` : 'On the contact\'s CRM timeline.'}</div>
              </div>
            )}
            {booking && (
              <div className="row between">
                <span className="row small"><CalendarCheck size={16} strokeWidth={1.8} aria-hidden="true" className="cal-icon" />Booking · {booking.who}</span>
                <Button size="sm" variant="ghost" onClick={() => navigate(bookingHref(booking.id))}>Open booking</Button>
              </div>
            )}
            {booking?.note && (
              <div>
                <div className="cal-sub">Booking answers</div>
                <div className="small"><span className="muted">What would you like to cover?</span><br />{booking.note}</div>
              </div>
            )}
          </div>
        )}
      </Drawer>
      )}

      {form && <MeetingForm key={form.ev?.id ?? 'new'} ev={form.ev} prefill={form.prefill} onClose={() => setForm(null)} onSaved={show} />}
      {resched && <RescheduleDialog ev={resched} onClose={() => setResched(null)} onDone={show} />}
      {cancel && <CancelDialog ev={cancel} onClose={() => setCancel(null)} onDone={() => setOpen(null)} />}
    </div>
  )
}

function TaskBlock({ ev, onClose, onGo }) {
  const t = calTask(ev.task), src = SOURCES[t.src]
  return (
    <Drawer open onClose={onClose} title={ev.title}
      footer={<>
        {t.href && <Button icon={ArrowUpRight} onClick={() => onGo(t.href)}>Open linked item</Button>}
        <Button variant="primary" icon={CalendarDays} onClick={() => onGo('/home/calendar')}>Open in My calendar</Button>
      </>}>
      <div className="stack">
        <div className="row wrap">
          <Chip>Task block</Chip>
          {ev.done && <Chip tone="ok">Done</Chip>}
        </div>
        <div className="cal-dl">
          <Clock size={16} strokeWidth={1.8} aria-hidden="true" /><span>{fmtDay(dateOf(ev))} · <span className="ez-mono">{fmtH(ev.start)} – {fmtH(ev.start + ev.dur)}</span></span>
          <src.icon size={16} strokeWidth={1.8} aria-hidden="true" /><span>{src.label}{t.source && <span className="muted"> · {t.source}</span>}</span>
          <Users size={16} strokeWidth={1.8} aria-hidden="true" /><span className="row"><Avatar name={ev.host} size={24} />{ev.host}</span>
        </div>
        <div className="xs muted">Planned on My calendar. Move or resize it there and the change shows here right away.</div>
      </div>
    </Drawer>
  )
}

function MiniMonth({ off, week, onPick }) {
  // follows the main view: the month on screen (Monday-first), selected week highlighted
  const { first, cells } = monthCells(off)
  return (
    <div className="cal-mini">
      <div className="cal-mini-title">{first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</div>
      <div className="cal-mini-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={'h' + i} className="cal-mini-wd">{d}</span>)}
        {cells.map((d) => (
          <button key={d.toISOString()} onClick={() => onPick(d)} aria-label={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            className={`cal-mini-d ${sameDay(d, TODAY_DATE) ? 'today' : ''} ${week !== null && weekPos(d).offset === week ? 'wk' : ''} ${d.getMonth() !== first.getMonth() ? 'out' : ''}`}>{d.getDate()}</button>
        ))}
      </div>
    </div>
  )
}

/* Today, per person: shift (Team › Schedule) and busy time (their meetings on the calendar). */
function TeamAvailability({ events, onOpen }) {
  const HRS = Array.from({ length: 16 }, (_, i) => 8 + i) // 08–23
  const pos = (h) => `${((h - 8) / 16) * 100}%`
  const todays = events.filter((e) => e.kind !== 'allday' && e.kind !== 'task' && sameDay(dateOf(e), TODAY_DATE))
  const onLeave = events.filter((e) => e.sub === 'leave' && dateKeyOf(e) === '2026-11-17').map((e) => e.host)
  const busyOf = (p) => [...p.busy, ...todays.filter((e) => e.host === p.name || e.with.includes(p.name)).map((e) => [e.start, e.start + e.dur])]
    .map(([a, b]) => [Math.max(a, 8), Math.min(b, 24)]).filter(([a, b]) => b > a)
  return (
    <div className="cal-team">
      <div className="cal-team-row head">
        <span />
        <div className="cal-team-track">{HRS.map((h) => <span key={h} className="cal-team-tick xs muted" style={{ left: pos(h) }}>{h % 2 === 0 ? fmtH(h) : ''}</span>)}</div>
      </div>
      {TEAM_DAY.map((p) => (
        <div key={p.name} className="cal-team-row">
          <span className="row small" style={{ minWidth: 0 }}><Avatar name={p.name} size={24} /><span className="truncate">{p.name}</span></span>
          <div className="cal-team-track">
            {HRS.map((h) => <span key={h} className="cal-team-grid" style={{ left: pos(h) }} />)}
            {!onLeave.includes(p.name) && <span className="cal-team-shift" style={{ left: pos(Math.max(p.shift[0], 8)), width: `${((Math.min(p.shift[1], 24) - Math.max(p.shift[0], 8)) / 16) * 100}%` }} />}
            {busyOf(p).map(([a, b], i) => <span key={i} className="cal-team-busy" style={{ left: pos(a), width: `${((b - a) / 16) * 100}%` }} />)}
            <span className="cal-now-v" style={{ left: pos(NOW) }} />
          </div>
        </div>
      ))}
      <div className="cal-team-key xs muted">
        <span className="row"><span className="cal-key shift" />On shift</span>
        <span className="row"><span className="cal-key busy" />Busy</span>
        <span>Booking slots only open when a member is on shift and free.</span>
        <button className="cal-link" onClick={() => onOpen('/team/schedule')}>Open the shift schedule</button>
      </div>
    </div>
  )
}
