import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, ChevronLeft, ChevronRight, Clock, Video, Globe, CalendarDays, CircleCheck, Users, Bell, X, Check, Hourglass, CalendarRange, Star, ShieldCheck,
} from 'lucide-react'
import { Avatar, AvatarStack, Button, Field, Input, Textarea, Segmented, cx } from '../../components/ui'
import { findContact } from '../../data/crm'
import { useStore } from '../../data/shared'
import { useAllEvents, useBookings, bookMeeting, cancelBooking, rescheduleBooking, dayFields, dateKeyOf } from '../../data/calendarStore'
import { typesStore, availabilityStore, formsStore, oooOn } from '../calendar/setupStore'
import { LEAVE_DAYS, HOST_SHIFT, dateOf } from '../calendar/data'
import './booking.css'

/*
  Customer booking page. It reads the event types, working hours, leave and the live calendar, so the slots
  on offer are really free, and it writes to the shared bookings and events stores: a confirmed, moved or
  cancelled meeting shows in Bookings and on the calendar of every open dashboard tab.
  ?from=portal: a signed-in client (Marco Rossi) instead of a website visitor.
*/
const TODAY = new Date(2026, 10, 17)
const LAST = new Date(2026, 11, 17) // booking window: next 30 days
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const TEAM_ZONE = 360 // the Acme team works in Dhaka time (GMT+6); slots are kept in Dhaka minutes

const ZONES = [
  { label: 'Asia/Kolkata (GMT+5:30)', off: 330 },
  { label: 'Europe/Rome (GMT+1)', off: 60 },
  { label: 'Europe/London (GMT+0)', off: 0 },
  { label: 'Asia/Dubai (GMT+4)', off: 240 },
  { label: 'Asia/Dhaka (GMT+6)', off: 360 },
]

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const fmtDay = (d) => `${DOW[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`
const mins = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))
function fmtTime(min, h24) {
  const m = ((min % 1440) + 1440) % 1440
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0')
  if (h24) return `${String(h).padStart(2, '0')}:${mm}`
  return `${h % 12 || 12}:${mm} ${h < 12 ? 'am' : 'pm'}`
}

// Who is booking. From the client portal (?from=portal) it is a signed-in client, otherwise a website visitor.
const VISITOR = { name: 'Priya Mehta', email: 'priya@kitehq.com', zone: 0 }
const CLIENT = { name: 'Marco Rossi', email: 'marco@rossilabs.it', zone: 1 }
const portalUrl = () => new URL('portal.html#/meetings', window.location.href.split('#')[0]).href

/**
 * Who hosts on a day. The routing form may prefer one member (account owner, skill, priority); otherwise members
 * take turns in order (round-robin). Members on leave are skipped. Rafi's out-of-office days go to the teammate
 * he picked in Availability, or are skipped when he picked nobody. Returns { host, away } (away: the OOO entry).
 */
function hostFor(type, date, prefer, avail) {
  const order = [...new Set([...(prefer && type.members.includes(prefer) ? [prefer] : []), ...type.members])]
  for (const m of order) {
    if ((type.weights?.[m] ?? 100) === 0 || LEAVE_DAYS[m]?.includes(key(date))) continue
    const away = m === 'Rafi Hasan' ? oooOn(avail, key(date)) : null
    if (away) { if (away.redirect && !LEAVE_DAYS[away.redirect]?.includes(key(date))) return { host: away.redirect, away }; continue }
    return { host: m, away: null }
  }
  return { host: null, away: null }
}
// The routing form a booking link runs before the slot picker (Calendly / Cal.com routing forms).
const formFor = (forms, slug) => forms.find((f) => f.used?.endsWith(`/book/${slug}`))
const matchRoute = (f, answers) => f.routes.find((r) => !r.q || answers[r.q] === r.v)
const SKILL = { 'Acme Pay': 'Arif Sarkar', Both: 'Arif Sarkar' } // members tagged Payments
/** The member a route asks for, before falling back to round-robin. */
function preferredHost(route, type, answers, email) {
  if (route.assign === 'Account owner') return findContact(email)?.owner ?? null
  if (route.assign === 'Skill') return SKILL[Object.values(answers).find((a) => SKILL[a])] ?? null
  if (route.assign === 'Priority') return type.members.find((m) => type.prio?.[m] === 'High') ?? type.members[0]
  return null
}
// The invitee's own calendar when they overlay it (demo: two busy blocks a day, Dhaka minutes).
const myBusy = (d) => (d.getDate() % 2 ? [[15 * 60, 16 * 60], [19 * 60, 20 * 60]] : [[11 * 60, 12 * 60 + 30], [16 * 60 + 30, 17 * 60]])
/** Free start times (Dhaka minutes) for this type and host on a day: working hours inside the host's shift, minus their meetings. */
function slotsFor(type, date, host, events, weekly, skipEvent) {
  if (!host || date <= TODAY || date > LAST) return []
  const sameDay = events.filter((e) => e.id !== skipEvent && e.kind !== 'allday' && dateKeyOf(e) === key(date))
  if (type.group) {
    const session = sameDay.find((e) => e.type === type.name)
    if (!session) return date.getDay() === 4 ? [14 * 60] : [] // weekly session, Thursdays 14:00
    return session.with.filter((w) => !w.startsWith('+')).length + (parseInt(session.with.find((w) => w.startsWith('+')) ?? 0) || 0) < type.group ? [session.start * 60] : []
  }
  const day = weekly[(date.getDay() + 6) % 7]
  if (!day?.on) return []
  const [s0, s1] = (HOST_SHIFT[host] ?? [9, 17]).map((h) => h * 60)
  const busy = sameDay.filter((e) => e.host === host || e.with?.includes(host)).map((e) => [e.start * 60, (e.start + e.dur) * 60])
  const out = []
  day.ranges.forEach(([a, b]) => {
    for (let t = Math.max(mins(a), s0); t + type.dur <= Math.min(mins(b), s1); t += 30) {
      if (!busy.some(([x, y]) => t < y && x < t + type.dur)) out.push(t)
    }
  })
  return out
}

export default function Page({ page }) {
  const [params] = useSearchParams()
  const fromPortal = params.get('from') === 'portal'
  const who = fromPortal ? CLIENT : VISITOR
  const [allTypes] = useStore(typesStore)
  const [avail] = useStore(availabilityStore)
  const [forms, setForms] = useStore(formsStore)
  const events = useAllEvents()
  const bookings = useBookings()
  const types = allTypes.filter((t) => t.on)
  const [typeId, setTypeId] = useState(() => (types.find((t) => t.slug === page) ?? types[0])?.id)
  const type = types.find((t) => t.id === typeId) ?? types[0]
  const [step, setStep] = useState(() => (fromPortal ? 'types' : formFor(forms, page) ? 'route' : 'pick')) // types | route | pick | form | done | cancel
  const [answers, setAnswers] = useState({})
  const [route, setRoute] = useState(null) // { assign, prefer, form } once the routing form is answered
  const [overlay, setOverlay] = useState(null) // null | 'ask' | 'Google' | 'Outlook'
  const [month, setMonth] = useState({ y: 2026, m: 10 })
  const [date, setDate] = useState(null)
  const [time, setTime] = useState(null) // Dhaka minutes
  const [zone, setZone] = useState(ZONES[who.zone])
  const [h24, setH24] = useState(false)
  const [form, setForm] = useState({ name: who.name, email: who.email, phone: '', sms: false, notes: '' })
  const [guests, setGuests] = useState(null) // null = hidden, string = shown
  const [added, setAdded] = useState([])
  const [booked, setBooked] = useState(null) // { bookingId, eventId }
  const [resched, setResched] = useState(null) // label of the time being replaced
  const [reason, setReason] = useState('')

  if (!type) {
    return <Shell fromPortal={fromPortal}><div className="booking-card booking-result"><h2>Online booking is closed</h2><p className="muted">Message us in the chat and we will find a time with you.</p></div></Shell>
  }

  const live = booked && bookings.find((b) => b.id === booked.bookingId)
  const liveEvent = booked && events.find((e) => e.id === booked.eventId)
  const routing = formFor(forms, type.slug)
  const answerList = route ? route.form.questions.filter((q) => answers[q.id]).map((q) => [q.label, answers[q.id]]) : []
  const own = resched ? booked?.eventId : null
  const hostOn = (d) => hostFor(type, d, route?.prefer, avail)
  const slotsOn = (d) => slotsFor(type, d, hostOn(d).host, events, avail.work, own)
  const day = date ?? (() => { for (let d = new Date(2026, 10, 18); d <= LAST; d.setDate(d.getDate() + 1)) if (slotsOn(d).length) return new Date(d); return null })()
  const dayHost = day ? hostOn(day) : { host: type.members[0], away: null }
  const host = liveEvent?.host ?? dayHost.host
  const sms = !!type.reminders?.sms1
  const pref = avail.preferred?.on ? [mins(avail.preferred.from), mins(avail.preferred.to)] : null
  const reminderText = [type.reminders?.email24 !== false && 'by email 24 hours before', sms && live?.phone && 'by SMS 1 hour before'].filter(Boolean).join(' and ')
  const slots = day ? slotsOn(day) : []
  const label = (d, t, dur) => `${fmtDay(d)} · ${fmtTime(t - TEAM_ZONE + zone.off, h24)}–${fmtTime(t - TEAM_ZONE + zone.off + dur, h24)}`
  // Once booked, the time comes from the calendar event, so a change made by the host shows here too.
  const when = liveEvent ? label(dateOf(liveEvent), liveEvent.start * 60, liveEvent.dur * 60) : day && time != null ? label(day, time, type.dur) : ''
  const whereText = type.where === 'meet' ? 'Google Meet' : 'Acme video meeting'
  const cancelled = live?.status === 'cancelled'
  const waiting = live?.status === 'unconfirmed'

  const reset = () => { setTime(null); setDate(null); setAdded([]) }
  const confirm = () => {
    const session = type.group && events.find((e) => e.type === type.name && dateKeyOf(e) === key(day))
    const res = bookMeeting({
      who: form.name.trim(), email: form.email.trim(), phone: sms && form.sms && form.phone.trim() ? form.phone.trim() : undefined, type: type.name, host, where: type.where,
      source: fromPortal ? 'Client portal' : route ? 'Routing form' : 'Booking page', tag: fromPortal ? 'client' : 'visitor', answers: answerList.length ? answerList : undefined,
      ...dayFields(day), start: time / 60, dur: type.dur / 60, status: type.confirm ? 'unconfirmed' : 'upcoming', eventId: session?.id,
      title: type.group ? `${type.name} (group)` : undefined,
      note: [...answerList.map(([, a]) => a), form.notes.trim()].filter(Boolean).join(' · ') || undefined,
    })
    setBooked({ bookingId: res.booking.id, eventId: res.event.id }); setStep('done')
  }
  const move = () => {
    rescheduleBooking(booked.bookingId, { ...dayFields(day), start: time / 60 }, 'Rescheduled by invitee · new invite sent')
    setAdded([]); setStep('done')
  }
  const cancel = () => { cancelBooking(booked.bookingId, `Cancelled by invitee${reason.trim() ? ` · "${reason.trim()}"` : ''}`); setStep('done') }
  const pickTime = (t) => { setTime(t); if (!resched) setStep('form') }
  const pickType = (id) => { const t = types.find((x) => x.id === id); setTypeId(id); reset(); setRoute(null); setStep(formFor(forms, t.slug) ? 'route' : 'pick') }
  // Routing form answered: count the submission, then go to the event type and host the first matching route names.
  const submitRoute = () => {
    const f = routing, r = matchRoute(f, answers) ?? { to: type.name, assign: 'Round-robin' }
    const target = types.find((t) => t.name === r.to) ?? type
    setForms((all) => all.map((x) => (x.id === f.id ? { ...x, submissions: x.submissions + 1 } : x)))
    setTypeId(target.id); setRoute({ assign: r.assign, prefer: preferredHost(r, target, answers, form.email), form: f }); reset(); setStep('pick')
  }

  if (step === 'route' && routing) {
    const done = routing.questions.every((q) => answers[q.id])
    return (
      <Shell fromPortal={fromPortal}>
        <div className="booking-card booking-route">
          <div className="booking-org"><span className="booking-logo">A</span><div><h1>{type.name}</h1><p className="muted">A few questions so we can match you with the right person.</p></div></div>
          {routing.questions.map((q) => (
            <Field key={q.id} label={q.label}>
              <div className="row wrap">
                {q.options.map((o) => (
                  <button key={o} className={cx('booking-choice', answers[q.id] === o && 'on')} aria-pressed={answers[q.id] === o} onClick={() => setAnswers({ ...answers, [q.id]: o })}>{o}</button>
                ))}
              </div>
            </Field>
          ))}
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            {fromPortal && <Button variant="ghost" onClick={() => setStep('types')}>Back</Button>}
            <Button variant="primary" disabled={!done} onClick={submitRoute}>See available times</Button>
          </div>
        </div>
      </Shell>
    )
  }

  if (step === 'types') {
    return (
      <Shell fromPortal={fromPortal}>
        <div className="booking-types">
          <div className="booking-org"><span className="booking-logo">A</span><div><h1>Acme</h1><p className="muted">{fromPortal ? `Book a call with the Acme team, ${who.name.split(' ')[0]}` : 'Book a call with our team'}</p></div></div>
          {types.map((e) => (
            <button key={e.id} className="booking-type" onClick={() => pickType(e.id)}>
              <div className="grow"><b>{e.name}</b><p className="small muted">{e.desc}</p>
                <div className="row" style={{ marginTop: 8 }}><span className="booking-pill"><Clock size={12} strokeWidth={1.8} aria-hidden="true" /><span className="ez-mono">{e.dur}</span> min</span><span className="booking-pill"><Video size={12} strokeWidth={1.8} aria-hidden="true" />{e.where === 'meet' ? 'Google Meet' : 'Acme video'}</span>{e.confirm && <span className="booking-pill"><ShieldCheck size={12} strokeWidth={1.8} aria-hidden="true" />Requires confirmation</span>}</div></div>
              <ChevronRight size={18} className="faint" strokeWidth={1.8} aria-hidden="true" />
            </button>
          ))}
        </div>
      </Shell>
    )
  }

  if (step === 'done' || step === 'cancel') {
    const joinHref = `#/meeting/room?${new URLSearchParams({ as: 'guest', event: booked.eventId, with: form.name.trim(), title: `${type.name} · ${form.name.trim()}`, ...(fromPortal ? { org: 'rossi' } : {}), host, when: `${when} · ${zone.label.split(' ')[0]}` })}`
    return (
      <Shell fromPortal={fromPortal}>
        <div className="booking-card booking-result">
          {cancelled ? (
            <>
              <div className="booking-check bad"><X size={22} strokeWidth={1.8} aria-hidden="true" /></div>
              <h2>This meeting is cancelled</h2>
              <p className="muted">{/invitee/.test(live.reminders) ? `${host} has been notified.` : `${host} cancelled this meeting.`} No further reminders will be sent.</p>
              <Summary type={type} when={when} zone={zone} host={host} form={form} where={whereText} answers={answerList} struck />
              <Button variant="primary" onClick={() => { reset(); setResched(null); setBooked(null); setReason(''); setStep('pick') }}>Book a new time</Button>
            </>
          ) : step === 'cancel' ? (
            <>
              <h2>Cancel this meeting?</h2>
              <Summary type={type} when={when} zone={zone} host={host} form={form} where={whereText} answers={answerList} />
              <Field label="Reason for cancelling (optional)"><Textarea placeholder="Let the host know why" style={{ minHeight: 70 }} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <Button onClick={() => setStep('done')}>Keep meeting</Button>
                <Button variant="danger" onClick={cancel}>Cancel meeting</Button>
              </div>
            </>
          ) : (
            <>
              <div className="booking-check">{waiting ? <Hourglass size={22} strokeWidth={1.8} aria-hidden="true" /> : <CircleCheck size={22} strokeWidth={1.8} aria-hidden="true" />}</div>
              <h2>{waiting ? 'Request sent' : resched ? 'Meeting rescheduled' : 'This meeting is scheduled'}</h2>
              <p className="muted">{waiting ? `${host} confirms each ${type.name.toLowerCase()} request. You will get an email at ${form.email} when it is confirmed.` : `We sent a calendar invite to ${form.email}.`}</p>
              <Summary type={type} when={when} zone={zone} host={host} form={form} where={whereText} answers={answerList} prev={resched} />
              {!waiting && type.where !== 'meet' && (
                <div className="booking-join">
                  <Video size={16} strokeWidth={1.8} aria-hidden="true" />
                  <div className="grow"><b className="small">Acme video meeting</b><div className="xs muted">The link is also in your invite.</div></div>
                  <a className="vela-btn vela-btn--primary vela-btn--sm" href={joinHref}><Video strokeWidth={1.8} aria-hidden="true" />Join meeting</a>
                </div>
              )}
              {!waiting && reminderText && <div className="booking-note"><Bell size={14} strokeWidth={1.8} aria-hidden="true" />You will get a reminder {reminderText}.{type.reminders?.reconfirm ? ' The email asks you to confirm you are still coming.' : ''}</div>}
              {!waiting && (
                <div className="row wrap" style={{ justifyContent: 'center' }}>
                  <span className="small muted">Add to calendar</span>
                  {['Google', 'Outlook', 'Apple (.ics)'].map((c) => (
                    <Button key={c} size="sm" icon={added.includes(c) ? Check : undefined} disabled={added.includes(c)} onClick={() => setAdded((a) => [...a, c])}>{added.includes(c) ? (c.startsWith('Apple') ? 'Downloaded' : 'Added') : c}</Button>
                  ))}
                </div>
              )}
              <div className="divider" style={{ width: '100%' }} />
              <div className="small muted">Need to make a change?{' '}
                {!type.group && <><button className="booking-link" onClick={() => { setResched(when); reset(); setStep('pick') }}>Reschedule</button> or{' '}</>}
                <button className="booking-link" onClick={() => setStep('cancel')}>Cancel</button>
              </div>
            </>
          )}
        </div>
      </Shell>
    )
  }

  return (
    <Shell fromPortal={fromPortal}>
      {resched && <div className="booking-banner">Rescheduling {type.name} · was {resched}. Pick a new time.</div>}
      <div className={cx('booking-card booking-main', step === 'form' && 'is-form')}>
        <aside className="booking-info">
          <button className="booking-back" onClick={() => (step === 'form' ? setStep('pick') : resched ? (setResched(null), setStep('done')) : route ? setStep('route') : setStep('types'))} aria-label="Back"><ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" /></button>
          {step === 'form' ? <div className="row small"><Avatar name={host} size={28} />{host}</div> : <AvatarStack names={type.members} size={28} />}
          <div className="small muted" style={{ marginTop: 10 }}>Acme {type.kind === 'Demo' ? 'Sales' : 'Support'}</div>
          <h1>{type.name}</h1>
          <div className="booking-meta">
            {step === 'form' && <div><CalendarDays size={16} strokeWidth={1.8} aria-hidden="true" /><span className="ez-mono">{when}</span></div>}
            <div><Clock size={16} strokeWidth={1.8} aria-hidden="true" /><span><span className="ez-mono">{type.dur}</span> min</span></div>
            <div><Video size={16} strokeWidth={1.8} aria-hidden="true" /><span>{whereText} · link sent after booking</span></div>
            <div><Globe size={16} strokeWidth={1.8} aria-hidden="true" />
              <select className="booking-zone" aria-label="Time zone" value={zone.label} onChange={(e) => setZone(ZONES.find((z) => z.label === e.target.value))}>
                {ZONES.map((z) => <option key={z.label}>{z.label}</option>)}
              </select>
            </div>
          </div>
          <p className="small muted" style={{ marginTop: 14 }}>{type.desc}</p>
          {type.confirm && <p className="xs muted row" style={{ marginTop: 8 }}><ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />Requires confirmation. The host confirms each request by email.</p>}
          {route && !resched && <p className="xs muted" style={{ marginTop: 8 }}>Matched from your answers. <button className="booking-link" onClick={() => setStep('route')}>Change answers</button></p>}
        </aside>

        {step === 'pick' ? (
          <>
            <section className="booking-cal">
              <div className="row between" style={{ marginBottom: 14 }}>
                <b>{MONTHS[month.m]} <span className="muted ez-mono">{month.y}</span></b>
                <div className="row" style={{ gap: 2 }}>
                  <button className="booking-nav" aria-label="Previous month" disabled={month.m === 10} onClick={() => setMonth({ y: 2026, m: 10 })}><ChevronLeft size={16} strokeWidth={1.8} aria-hidden="true" /></button>
                  <button className="booking-nav" aria-label="Next month" disabled={month.m === 11} onClick={() => setMonth({ y: 2026, m: 11 })}><ChevronRight size={16} strokeWidth={1.8} aria-hidden="true" /></button>
                </div>
              </div>
              <MonthGrid month={month} date={day} isAvailable={(d) => slotsOn(d).length > 0} onPick={(d) => { setDate(d); setTime(null) }} />
            </section>
            <section className="booking-slots">
              <div className="row between" style={{ marginBottom: 12 }}>
                <b>{day ? fmtDay(day) : 'No free days'}</b>
                <Segmented value={h24 ? '24h' : '12h'} onChange={(v) => setH24(v === '24h')} items={['12h', '24h']} />
              </div>
              {day && <div className="xs muted" style={{ marginBottom: 6 }}>With {host}</div>}
              {day && dayHost.away && <div className="booking-banner small" style={{ marginBottom: 10 }}>Rafi Hasan is out of office{dayHost.away.note ? ` (${dayHost.away.note})` : ''}. You are booking with {host}.</div>}
              <div className="booking-overlay xs">
                {!overlay && <button className="booking-link row" onClick={() => setOverlay('ask')}><CalendarRange size={14} strokeWidth={1.8} aria-hidden="true" />Show my calendar</button>}
                {overlay === 'ask' && <span className="row wrap">Show events from
                  {['Google', 'Outlook'].map((c) => <Button key={c} size="sm" onClick={() => setOverlay(c)}>{c}</Button>)}
                  <button className="booking-link" onClick={() => setOverlay(null)}>Not now</button></span>}
                {overlay && overlay !== 'ask' && <span className="muted" title={`${form.email}. Your calendar is read in your browser and never shared with Acme.`}>Your {overlay} calendar is shown. <button className="booking-link" onClick={() => setOverlay(null)}>Hide</button></span>}
              </div>
              <div className="booking-slot-list">
                {slots.map((t) => {
                  const busy = overlay && overlay !== 'ask' && myBusy(day).some(([a, b]) => t < b && a < t + type.dur)
                  const preferred = pref && t >= pref[0] && t + type.dur <= pref[1]
                  return (
                    <button key={t} className={cx('booking-slot', time === t && 'on', busy && 'busy')} aria-pressed={time === t} onClick={() => pickTime(t)}
                      aria-label={`${fmtTime(t - TEAM_ZONE + zone.off, h24)}${preferred ? ', preferred' : ''}${busy ? ', busy in your calendar' : ''}`}>
                      <span className={cx('dot', busy ? 'warn' : 'ok')} />{fmtTime(t - TEAM_ZONE + zone.off, h24)}
                      {busy ? <span className="booking-slot-tag">Busy for you</span> : preferred && <span className="booking-slot-tag"><Star size={12} strokeWidth={1.8} aria-hidden="true" />Preferred</span>}
                    </button>
                  )
                })}
                {!slots.length && <div className="small muted">No free times in the next 30 days. Try another call type.</div>}
              </div>
              {resched && <Button variant="primary" style={{ marginTop: 12 }} disabled={time == null} onClick={move}>Confirm new time</Button>}
            </section>
          </>
        ) : (
          <section className="booking-form">
            <div className="stack">
              <div className="grid g2">
                <Field label="Your name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
                <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              </div>
              {sms && (
                <Field label="Phone for SMS reminders (optional)">
                  <Input type="tel" placeholder="+44 7700 900123" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value, sms: form.sms && !!e.target.value })} />
                </Field>
              )}
              {sms && form.phone.trim() && (
                <label className="row small booking-consent">
                  <input type="checkbox" className="ez-checkbox" checked={form.sms} onChange={(e) => setForm({ ...form, sms: e.target.checked })} />
                  <span>Text me reminders about this meeting. Message and data rates may apply. Reply STOP to opt out.</span>
                </label>
              )}
              <Field label="What would you like to cover?"><Textarea placeholder="Optional" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
              {guests === null ? (
                <button className="booking-link row" style={{ alignSelf: 'flex-start' }} onClick={() => setGuests('')}><Users size={14} strokeWidth={1.8} aria-hidden="true" />Add guests</button>
              ) : (
                <Field label="Guests" hint="Separate emails with commas. Each guest gets the invite.">
                  <div className="row"><Input placeholder="name@company.com" value={guests} autoFocus onChange={(e) => setGuests(e.target.value)} />
                    <Button variant="ghost" iconOnly icon={X} aria-label="Remove guests" onClick={() => setGuests(null)} /></div>
                </Field>
              )}
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <Button variant="ghost" onClick={() => setStep('pick')}>Back</Button>
                <Button variant="primary" disabled={!form.name.trim() || !form.email.includes('@') || time == null || !slots.includes(time)} onClick={confirm}>{type.confirm ? 'Request booking' : 'Confirm booking'}</Button>
              </div>
            </div>
          </section>
        )}
      </div>
    </Shell>
  )
}

function Shell({ children, fromPortal }) {
  return (
    <div className="booking">
      {fromPortal && <a className="booking-portal-link" href={portalUrl()}><ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />Back to client portal</a>}
      <div className="booking-wrap">{children}</div>
      <div className="booking-foot">acme.ezydesk.com/book</div>
    </div>
  )
}

function MonthGrid({ month, date, isAvailable, onPick }) {
  const first = new Date(month.y, month.m, 1)
  const days = new Date(month.y, month.m + 1, 0).getDate()
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => new Date(month.y, month.m, i + 1))]
  return (
    <div className="booking-grid">
      {DOW.map((d) => <div key={d} className="booking-dow">{d}</div>)}
      {cells.map((d, i) => {
        if (!d) return <div key={`e${i}`} />
        const avail = isAvailable(d)
        const sel = date && key(d) === key(date)
        return (
          <button key={key(d)} disabled={!avail} onClick={() => onPick(d)} aria-pressed={!!sel} aria-label={`${fmtDay(d)}${avail ? '' : ', no free times'}`}
            className={cx('booking-day', avail && 'avail', sel && 'sel', key(d) === key(TODAY) && 'today')}>
            {d.getDate()}
          </button>
        )
      })}
    </div>
  )
}

function Summary({ type, when, zone, host, form, where, answers = [], prev, struck }) {
  return (
    <dl className={cx('booking-sum', struck && 'struck')}>
      <dt>What</dt><dd>{type.name} between {host} and {form.name}</dd>
      <dt>When</dt><dd>{prev && <s className="muted ez-mono" style={{ display: 'block' }}>{prev}</s>}<span className="ez-mono">{when}</span><span className="muted"> · {zone.label}</span></dd>
      <dt>Who</dt><dd>
        <div className="row"><Avatar name={host} size={20} />{host}<span className="xs muted">Host</span></div>
        <div className="row" style={{ marginTop: 4 }}><Avatar name={form.name || 'Guest'} size={20} />{form.name}<span className="xs muted">{form.email}</span></div>
      </dd>
      <dt>Where</dt><dd>{where} · link in your invite</dd>
      {answers.length > 0 && (<><dt>Answers</dt><dd>{answers.map(([, a]) => a).join(' · ')}</dd></>)}
      {form.notes && (<><dt>Notes</dt><dd>{form.notes}</dd></>)}
    </dl>
  )
}
