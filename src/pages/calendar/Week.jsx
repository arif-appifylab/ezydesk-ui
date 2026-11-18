import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus, Video, RefreshCw, Users, Clock, Contact, CalendarX, CalendarClock, MapPin, CheckSquare, ArrowUpRight, CalendarDays } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Segmented, Drawer, Modal, Field, Input, Select, Checkbox, Textarea,
} from '../../components/ui'
import { DAYS, TODAY, NOW, EVENTS, MONTH_EVENTS, CALENDARS, TEAM_DAY, TODAY_DATE, fmtH, fmtDay, dateOf, weekPos, monthOff, sameDay, monthCells, taskBlockEvents } from './data'
import Month from './Month'
import { contactHref, recordingHref } from '../crm/links'
import { useFlash } from '../crm/flash'
import { useBlocks, calTask, SOURCES } from '../home/calData'
import { useTasks } from '../../data/tasks'
import { ME } from '../../data/mock'

const H0 = 8, H1 = 20, ROW = 48
const HOURS = Array.from({ length: H1 - H0 }, (_, i) => H0 + i)
const HALF_HOURS = Array.from({ length: (H1 - H0) * 2 }, (_, i) => H0 + i / 2)
export const WHERE = { native: 'EzyDesk meeting', meet: 'Google Meet', none: 'No video' }

const dateFor = (offset, i) => {
  const d = new Date(2026, 10, 16 + offset * 7 + i)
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
  const linked = [...EVENTS, ...MONTH_EVENTS].find((e) => e.id === params.get('event'))
  const [view, setView] = useState(() => (linked?.date ? 'month' : 'week'))
  const [offset, setOffset] = useState(() => (linked ? Math.max(weekPos(dateOf(linked)).offset, 0) : 0))
  const [mOff, setMOff] = useState(() => (linked ? monthOff(dateOf(linked)) : 0)) // month view: 0 = November 2026
  const [shown, setShown] = useState(Object.fromEntries(CALENDARS.map((c) => [c.id, true])))
  const [events, setEvents] = useState([...EVENTS, ...MONTH_EVENTS])
  const [open, setOpenRaw] = useState(() => linked?.id || null)
  const setOpen = (id) => { setOpenRaw(id); if (!id && params.get('event')) setParams({}) }
  const [newOpen, setNewOpenRaw] = useState(() => params.get('new') === '1')
  const setNewOpen = (v) => { setNewOpenRaw(v); if (!v && params.get('new')) setParams({}) }
  const prefill = { with: params.get('with') || '', where: params.get('where') || 'native' }
  const [resched, setResched] = useState(null)
  const [flash, flashNode] = useFlash()
  const patchEvent = (id, p) => setEvents((all) => all.map((e) => (e.id === id ? { ...e, ...p } : e)))
  const join = (e) => {
    if (e.done) return e.rec ? navigate(recordingHref(e.rec)) : flash('Notes are still processing. They appear in Recordings and notes in a few minutes.')
    if (e.where === 'native') return navigate(e.room ? `/meeting/room?m=${e.room}` : '/meeting/room')
    return flash('Google Meet opens in a new tab · meet.google.com/xqv-hzpe-kta')
  }

  // My task blocks: live from the shared block and task stores (Home › My calendar, My work)
  const blocks = useBlocks(), tasks = useTasks()
  const all = [...events, ...taskBlockEvents(blocks, tasks, ME.name)]
  const days = view === 'workweek' ? 5 : 7
  const mine = all.filter((e) => shown[e.cal])
  // all-day leave / shift markers only appear in the month view
  const visible = lanes(mine.filter((e) => e.kind !== 'allday').map((e) => ({ ...e, ...weekPos(dateOf(e)) })).filter((e) => e.offset === offset && e.day < days))
  const first = dateFor(offset, 0), last = dateFor(offset, days - 1)
  const ev = all.find((e) => e.id === open)
  const calTone = (id) => CALENDARS.find((c) => c.id === id).tone
  const weekStart = new Date(2026, 10, 16 + offset * 7)
  const monthTitle = monthCells(mOff).first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

  const switchView = (v) => {
    if (v === 'month' && view !== 'month') setMOff(monthOff(weekStart))
    if ((v === 'week' || v === 'workweek') && view === 'month') setOffset(mOff === 0 ? 0 : weekPos(monthCells(mOff).first).offset)
    setView(v)
  }
  const openWeek = (d) => { setOffset(weekPos(d).offset); setView('week') }
  const step = (n) => (view === 'month' ? setMOff(mOff + n) : setOffset(offset + n))
  const pickMini = (d) => {
    if (view === 'month') setMOff(monthOff(d))
    else if (view !== 'team') setOffset(weekPos(d).offset)
  }

  return (
    <div className="cal-fill">
      <PageHeader title="Calendar" subtitle="Your meetings, booked appointments and team availability. Synced with Google and Outlook."
        actions={<>
          <Segmented value={view} onChange={switchView} items={[{ id: 'week', label: 'Week' }, { id: 'workweek', label: 'Work week' }, { id: 'month', label: 'Month' }, { id: 'team', label: 'Team availability' }]} />
          <Button variant="primary" icon={Plus} onClick={() => setNewOpen(true)}>New meeting</Button>
        </>} />

      <div className="cal-layout">
        <aside className="cal-side">
          <MiniMonth off={view === 'month' ? mOff : view === 'team' ? 0 : monthOff(weekStart)} week={view === 'week' || view === 'workweek' ? offset : null} onPick={pickMini} />
          {['My calendars', 'Team'].map((g) => (
            <div key={g} className="cal-side-group">
              <div className="cal-side-label">{g}</div>
              {CALENDARS.filter((c) => c.group === g).map((c) => (
                <label key={c.id} className="cal-cal-row">
                  <Checkbox checked={shown[c.id]} onChange={(v) => setShown({ ...shown, [c.id]: v })} label={c.label} />
                  {c.blocks ? <CheckSquare size={12} strokeWidth={2} aria-hidden="true" className="cal-swatch-icon" /> : <span className={`cal-swatch cal-t-${c.tone}`} />}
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
            <Button size="sm" onClick={() => { setOffset(0); setMOff(0) }}>Today</Button>
            <Button size="sm" variant="ghost" iconOnly icon={ChevronLeft} aria-label={view === 'month' ? 'Previous month' : 'Previous week'} onClick={() => step(-1)} />
            <Button size="sm" variant="ghost" iconOnly icon={ChevronRight} aria-label={view === 'month' ? 'Next month' : 'Next week'} onClick={() => step(1)} />
            <span className="cal-toolbar-title">{view === 'team' ? 'Tuesday, 17 November 2026' : view === 'month' ? monthTitle : `${first.n} ${first.month} – ${last.n} ${last.month} 2026`}</span>
            <span className="grow" />
            <span className="xs muted">GMT+6 · Dhaka</span>
          </div>

          {view === 'team' ? <TeamAvailability /> : view === 'month' ? (
            <Month off={mOff} events={mine} onOpen={setOpen} onPickDay={openWeek} />
          ) : (
            <div className="cal-scroll">
              <div className="cal-grid" style={{ gridTemplateColumns: `52px repeat(${days}, minmax(0, 1fr))` }}>
                <div className="cal-corner" />
                {Array.from({ length: days }, (_, i) => {
                  const d = dateFor(offset, i)
                  const today = offset === 0 && i === TODAY
                  return (
                    <div key={i} className={`cal-dayhead ${today ? 'today' : ''}`}>
                      <span className="xs muted">{d.dow}</span><span className="cal-daynum">{d.n}</span>
                    </div>
                  )
                })}
                <div className="cal-gutter">
                  {HOURS.map((h) => <div key={h} className="cal-hour" style={{ height: ROW }}>{h === H0 ? '' : fmtH(h)}</div>)}
                </div>
                {Array.from({ length: days }, (_, i) => (
                  <div key={i} className={`cal-day ${i >= 5 ? 'weekend' : ''}`} style={{ height: ROW * HOURS.length }}
                    onDoubleClick={() => setNewOpen(true)}>
                    {HOURS.map((h) => <div key={h} className="cal-slot" style={{ height: ROW }} />)}
                    {visible.filter((e) => e.day === i).map((e) => e.kind === 'task' ? (
                      <button key={e.id} className={`cal-ev cal-task ${e.done ? 'done' : ''} ${e.dur < 0.5 ? 'short' : ''}`}
                        title={`${fmtH(e.start)} – ${fmtH(e.start + e.dur)} · ${e.title}`}
                        style={{ top: (e.start - H0) * ROW + 1, height: Math.max(e.dur * ROW - 2, 10), left: `calc(${(100 / e.lanes) * e.lane}% + 2px)`, width: `calc(${100 / e.lanes}% - 4px)` }}
                        onClick={() => setOpen(e.id)}>
                        <span className="cal-ev-title"><CheckSquare size={10} strokeWidth={2.2} aria-hidden="true" />{e.title}</span>
                        {e.dur >= 0.5 && <span className="cal-ev-time">{fmtH(e.start)} – {fmtH(e.start + e.dur)}</span>}
                      </button>
                    ) : (
                      <button key={e.id} className={`cal-ev cal-t-${calTone(e.cal)} ${e.kind === 'external' ? 'ext' : ''} ${e.kind === 'focus' ? 'focus' : ''} ${e.done ? 'done' : ''}`}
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
              {visible.length === 0 && <div className="cal-empty-week xs muted">No meetings this week yet.</div>}
            </div>
          )}
        </div>
      </div>

      {ev?.kind === 'task' ? <TaskBlock ev={ev} onClose={() => setOpen(null)} onGo={(to) => { setOpen(null); navigate(to) }} /> : (
      <Drawer open={!!ev} onClose={() => setOpen(null)} title={ev?.title}
        footer={ev && ev.kind !== 'external' && ev.kind !== 'focus' && ev.kind !== 'allday' && <>
          {!ev.done && <Button variant="ghost" icon={CalendarX} className="cal-danger-btn" onClick={() => { setEvents(events.filter((x) => x.id !== ev.id)); setOpen(null); flash(`"${ev.title}" cancelled. Guests were notified.`) }}>Cancel meeting</Button>}
          {!ev.done && <Button icon={CalendarClock} onClick={() => setResched(ev)}>Reschedule</Button>}
          {ev.where !== 'none' && <Button variant="primary" icon={Video} onClick={() => join(ev)}>{ev.done ? 'View notes' : 'Join'}</Button>}
        </>}>
        {ev && (
          <div className="stack">
            <div className="row wrap">
              {ev.kind === 'booked' && <Chip tone="acc">Booked · {ev.type}</Chip>}
              {ev.kind === 'internal' && <Chip>Internal</Chip>}
              {ev.kind === 'external' && <Chip tone="info">From {CALENDARS.find((c) => c.id === ev.cal).sync}</Chip>}
              {ev.kind === 'focus' && <Chip>Focus time</Chip>}
              {ev.kind === 'allday' && <Chip tone={ev.sub === 'leave' ? 'warn' : 'info'}>{ev.sub === 'leave' ? 'Leave' : 'Shift change'}</Chip>}
              {ev.done && <Chip tone="ok">Completed · notes ready</Chip>}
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
              <MapPin size={16} strokeWidth={1.8} aria-hidden="true" /><span>{WHERE[ev.where]}{ev.where === 'meet' && <span className="muted"> · meet.google.com/xqv-hzpe-kta</span>}{ev.where === 'native' && <span className="muted"> · recording and AI notes on</span>}</span>
              <Users size={16} strokeWidth={1.8} aria-hidden="true" /><span className="row wrap"><Avatar name={ev.host} size={24} />{ev.host} (host){ev.with.map((w) => <span key={w} className="row"><Avatar name={w} size={24} />{w}</span>)}</span>
            </div>
            )}
            {ev.contact && (
              <div className="cal-crm">
                <div className="row between"><span className="row small strong"><Contact size={16} strokeWidth={1.8} aria-hidden="true" className="cal-icon" />CRM · {ev.contact}</span><Button size="sm" variant="ghost" onClick={() => navigate(contactHref(ev.contact))}>Open contact</Button></div>
                <div className="xs muted" style={{ marginTop: 6 }}>Booking saved to the contact timeline and posted as a note in their chat thread. Reminders: email 24h, chat thread 1h.</div>
              </div>
            )}
            {ev.kind === 'booked' && (
              <div>
                <div className="cal-sub">Booking answers</div>
                <div className="small"><span className="muted">What would you like to cover?</span><br />{ev.type === 'Product demo' ? 'Pipeline views and reporting for a 20-person team.' : 'Follow-up on an open request.'}</div>
              </div>
            )}
          </div>
        )}
      </Drawer>
      )}

      {newOpen && <NewMeeting prefill={prefill} onClose={() => setNewOpen(false)}
        onSave={(e) => {
          setEvents([...events, e]); setNewOpen(false); setView((v) => (v === 'month' || v === 'team' ? 'week' : v)); setOffset(0)
          flash(`"${e.title}" added for ${DAYS[e.day]} Nov at ${fmtH(e.start)}${e.contact ? '. Saved to the CRM timeline.' : ''}`)
        }} />}
      {resched && <Reschedule ev={resched} onClose={() => setResched(null)}
        onSave={(day, start) => {
          patchEvent(resched.id, { day, start, date: undefined })
          setResched(null); setOffset(0); if (view === 'month' || view === 'team') setView('week')
          flash(`Moved to ${DAYS[day]} Nov, ${fmtH(start)}. ${resched.with.length ? 'Guests were sent the new time.' : ''}`)
        }} />}
      {flashNode}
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

function Reschedule({ ev, onClose, onSave }) {
  const d = dateOf(ev), wp = weekPos(d)
  const [day, setDay] = useState(String(wp.offset === 0 ? wp.day : TODAY))
  const [start, setStart] = useState(String(ev.start))
  return (
    <Modal open onClose={onClose} title={`Reschedule · ${ev.title}`} width={460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onSave(Number(day), Number(start))}>Move and notify guests</Button></>}>
      <div className="stack">
        <div className="small muted">Now: {fmtDay(d)} · {fmtH(ev.start)} – {fmtH(ev.start + ev.dur)}</div>
        <div className="grid g2">
          <Field label="Day">
            <select className="select" value={day} onChange={(e) => setDay(e.target.value)}>{DAYS.map((x, i) => <option key={x} value={i} disabled={i < TODAY}>{x} Nov</option>)}</select>
          </Field>
          <Field label="Start">
            <select className="select" value={start} onChange={(e) => setStart(e.target.value)}>{HALF_HOURS.map((h) => <option key={h} value={h}>{fmtH(h)}</option>)}</select>
          </Field>
        </div>
        <div className="xs muted">{ev.contact ? `${ev.contact} gets an email with the new time and a note is added to their chat thread.` : 'Guests get an updated invite.'}</div>
      </div>
    </Modal>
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
          <button key={d.toISOString()} onClick={() => onPick(d)}
            className={`cal-mini-d ${sameDay(d, TODAY_DATE) ? 'today' : ''} ${week !== null && weekPos(d).offset === week ? 'wk' : ''} ${d.getMonth() !== first.getMonth() ? 'out' : ''}`}>{d.getDate()}</button>
        ))}
      </div>
    </div>
  )
}

function TeamAvailability() {
  const HRS = Array.from({ length: 16 }, (_, i) => 8 + i) // 08–23
  const pos = (h) => `${((h - 8) / 16) * 100}%`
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
            <span className="cal-team-shift" style={{ left: pos(Math.max(p.shift[0], 8)), width: `${((Math.min(p.shift[1], 24) - Math.max(p.shift[0], 8)) / 16) * 100}%` }} />
            {p.busy.map(([a, b]) => <span key={a} className="cal-team-busy" style={{ left: pos(a), width: `${((b - a) / 16) * 100}%` }} />)}
            <span className="cal-now-v" style={{ left: pos(NOW) }} />
          </div>
        </div>
      ))}
      <div className="cal-team-key xs muted">
        <span className="row"><span className="cal-key shift" />On shift</span>
        <span className="row"><span className="cal-key busy" />Busy</span>
        <span>Booking slots only open when a member is on shift and free.</span>
      </div>
    </div>
  )
}

function NewMeeting({ prefill, onClose, onSave }) {
  const [f, setF] = useState({ title: prefill.with ? `Call · ${prefill.with}` : '', day: '2', start: '14', where: prefill.where === 'meet' ? 'meet' : 'native', guests: prefill.with, link: prefill.with ? `Contact: ${prefill.with}` : 'Nothing' })
  const contact = f.link.startsWith('Contact: ') ? f.link.slice(9) : null
  const save = () => onSave({
    id: 'n' + Date.now(), day: Number(f.day), start: Number(f.start), dur: 0.5, title: f.title || 'New meeting', cal: 'me',
    kind: contact ? 'booked' : 'internal', type: contact ? 'Consultation' : undefined, where: f.where,
    with: f.guests.split(',').map((x) => x.trim()).filter(Boolean), host: 'Rafi Hasan', contact,
  })
  const links = ['Nothing', ...new Set([prefill.with && `Contact: ${prefill.with}`, 'Contact: Marco Rossi', 'Deal: Rossi Labs · +40 seats', 'Request #1041', 'Card WEB-247'].filter(Boolean))]
  return (
    <Modal open onClose={onClose} title="New meeting"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save and send invites</Button></>}>
      <div className="stack">
        <Field label="Title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Rollout check-in · Rossi Labs" /></Field>
        <div className="grid g2">
          <Field label="Day">
            <select className="select" value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })}>{DAYS.map((d, i) => <option key={d} value={i} disabled={i < TODAY}>{d} Nov</option>)}</select>
          </Field>
          <Field label="Start">
            <select className="select" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })}>{HALF_HOURS.map((h) => <option key={h} value={h}>{fmtH(h)}</option>)}</select>
          </Field>
        </div>
        <Field label="Video">
          <Segmented value={f.where} onChange={(v) => setF({ ...f, where: v })} items={[{ id: 'native', label: 'EzyDesk meeting' }, { id: 'meet', label: 'Google Meet' }]} />
        </Field>
        <Field label="Guests" hint="Comma separated. Contacts get the meeting on their CRM timeline"><Input value={f.guests} onChange={(e) => setF({ ...f, guests: e.target.value })} placeholder="Add team members or contacts" /></Field>
        <Field label="Link to"><Select options={links} value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} /></Field>
        <Field label="Agenda"><Textarea rows={3} /></Field>
      </div>
    </Modal>
  )
}
