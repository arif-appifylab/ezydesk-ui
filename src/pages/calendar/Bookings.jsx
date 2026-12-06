import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Video, CalendarClock, CalendarX, CalendarCheck, Check, Search, ExternalLink, Bell, FileText, UserX, Contact, CalendarDays, MoreHorizontal, Copy, UserRoundCog } from 'lucide-react'
import { PageHeader, Button, Chip, Avatar, Panel, Tabs, Input, Select, Menu, MenuItem, Empty } from '../../components/ui'
import { tagById } from '../../data/mock'
import { WHERE, RescheduleDialog, CancelDialog, ReassignDialog, membersOf } from './dialogs'
import { recordingHref } from './recStore'
import { toast, toastUndo } from '../settings/toast'
import { useBookings, useAllEvents, patchBooking, removeEvent, restoreEvent, eventHref, roomHref, meetLink, isPast } from '../../data/calendarStore'
import { findContact, contactHref } from '../../data/crm'

// Badges only when they matter (DESIGN rule 4): VIP and churned contacts.
const tagChip = (id) => {
  if (id === 'vip') return <Chip tone="info">{tagById(id)?.label ?? 'VIP'}</Chip>
  if (id === 'churned') return <Chip tone="bad">Churned</Chip>
  return null
}
const TABS = [{ id: 'upcoming', label: 'Upcoming' }, { id: 'unconfirmed', label: 'Unconfirmed' }, { id: 'past', label: 'Past' }, { id: 'cancelled', label: 'Cancelled' }]
export const openBookingPage = () => window.open(`${window.location.href.split('#')[0]}#/booking/demo`, '_blank', 'noopener')

export default function Bookings() {
  const navigate = useNavigate()
  const list = useBookings()
  const events = useAllEvents()
  // ?booking=b4 opens the tab that booking is in and marks its row (links from the calendar and the inbox)
  const [params, setParams] = useSearchParams()
  const target = list.find((b) => b.id === params.get('booking'))
  const [tab, setTabRaw] = useState(() => target?.status ?? 'upcoming')
  const [mark, setMark] = useState(() => target?.id ?? null)
  const setTab = (t) => { setTabRaw(t); setMark(null); if (params.get('booking')) setParams({}) }
  const [q, setQ] = useState('')
  const [host, setHost] = useState('All hosts')
  const [cancel, setCancel] = useState(null)
  const [resched, setResched] = useState(null)
  const [reassign, setReassign] = useState(null)
  useEffect(() => { if (mark) document.getElementById(`bk-${mark}`)?.scrollIntoView({ block: 'center' }) }, [mark])

  const eventOf = (b) => (b.eventId ? events.find((e) => e.id === b.eventId) : null)
  // An upcoming booking whose meeting has ended belongs under Past.
  const statusOf = (b) => { const e = eventOf(b); return b.status === 'upcoming' && e && (e.done || isPast(e)) ? 'past' : b.status }
  const hosts = ['All hosts', ...new Set(list.map((b) => b.host))]
  const rows = list.filter((b) => statusOf(b) === tab && (host === 'All hosts' || b.host === host) && `${b.who} ${b.type} ${b.email}`.toLowerCase().includes(q.toLowerCase()))
  const groups = [...new Set(rows.map((b) => b.when))]
  const filtered = q || host !== 'All hosts'
  const join = (b, e) => {
    if (b.where === 'native') return navigate(e ? roomHref(e) : `/meeting/room?${new URLSearchParams({ with: b.who, title: `${b.type} · ${b.who}` })}`)
    try { navigator.clipboard?.writeText(`https://${meetLink(e ?? b)}`) } catch { /* blocked */ }
    toast('Meet link copied')
  }
  const decline = (b, e) => {
    const note = 'Declined by host · invitee offered other times', text = `Declined. ${b.who} was offered other times.`
    if (!e) return undoable(b, { status: 'cancelled', reminders: note }, text)
    const removed = removeEvent(e.id, note)
    toastUndo(text, () => restoreEvent(removed))
  }
  const undoable = (b, patch, text) => { const before = { status: b.status, reminders: b.reminders, noShow: b.noShow }; patchBooking(b.id, patch); toastUndo(text, () => patchBooking(b.id, before)) }

  return (
    <>
      <PageHeader title="Bookings" subtitle="Appointments booked from booking pages, chat, the client portal and personal links."
        actions={<Button icon={ExternalLink} onClick={openBookingPage}>Open booking page</Button>} />
      <Tabs value={tab} onChange={setTab} items={TABS} />
      <div className="row wrap cal-filters">
        <div className="cal-search"><Input icon={Search} placeholder="Search invitee or type" aria-label="Search bookings" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="cal-host"><Select aria-label="Host" options={hosts} value={host} onChange={(e) => setHost(e.target.value)} /></div>
      </div>

      {groups.length === 0 && (
        <Panel pad={false}>
          <Empty icon={CalendarCheck} title={filtered ? 'No bookings match' : `No ${tab} bookings`}
            action={filtered ? <Button size="sm" onClick={() => { setQ(''); setHost('All hosts') }}>Clear filters</Button> : undefined}>
            {filtered ? 'Try another name or host.' : tab === 'unconfirmed' ? 'Event types that require confirmation send their requests here.' : 'Bookings from your booking pages, chat and the client portal show up in this list.'}
          </Empty>
        </Panel>
      )}
      <div className="stack">
        {groups.map((g) => (
          <Panel key={g} pad={false}>
            <div className="cal-group-head">{g}</div>
            {rows.filter((b) => b.when === g).map((b) => {
              const e = eventOf(b), c = findContact(b.email) || findContact(b.who)
              const live = e && !isPast(e) && e.day === 1 && !e.date
              return (
                <div key={b.id} id={`bk-${b.id}`} className={`cal-booking ${mark === b.id ? 'on' : ''}`}>
                  <div className="cal-bk-time">
                    <b className="small ez-mono">{b.time}</b>
                    <span className="xs muted row"><Video size={14} strokeWidth={1.8} aria-hidden="true" />{WHERE[b.where] ?? WHERE.native}</span>
                  </div>
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="row wrap">
                      {e ? <button className="cal-link small strong" title="Open on the calendar" onClick={() => navigate(eventHref(e.id))}>{b.type}</button> : <b className="small">{b.type}</b>}
                      <span className="muted small">with {c ? <button className="cal-link" onClick={() => navigate(contactHref(c.id))}>{b.who}</button> : b.who}</span>
                      {tagChip(b.tag)}{b.noShow && <Chip tone="bad">No-show</Chip>}
                    </div>
                    <div className="xs muted row wrap" style={{ marginTop: 4, gap: 10 }}>
                      <span className="row"><Avatar name={b.host} size={24} />{b.host}</span>
                      <span>Source: {b.source}</span>
                      {b.answers && <span>Answers: {b.answers.map(([, a]) => a).join(' · ')}</span>}
                      <span className="row"><Bell size={14} strokeWidth={1.8} aria-hidden="true" />{b.reminders}</span>
                    </div>
                  </div>
                  <div className="row cal-bk-actions">
                    {tab === 'upcoming' && <>
                      {live && <Button size="sm" icon={b.where === 'native' ? Video : Copy} onClick={() => join(b, e)}>{b.where === 'native' ? 'Join' : 'Copy Meet link'}</Button>}
                      <Button size="sm" onClick={() => (e ? setResched(e) : toast('This booking has no calendar event to move.'))} icon={CalendarClock}>Reschedule</Button>
                      <Menu align="right" trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More actions for ${b.who}`} />}>
                        {e && <MenuItem icon={CalendarDays} onClick={() => navigate(eventHref(e.id))}>Open on calendar</MenuItem>}
                        {c && <MenuItem icon={Contact} onClick={() => navigate(contactHref(c.id))}>Open contact</MenuItem>}
                        {e && !b.seat && !b.group && membersOf(e).length > 1 && <MenuItem icon={UserRoundCog} onClick={() => setReassign(e)}>Reassign host</MenuItem>}
                        <MenuItem icon={CalendarX} danger onClick={() => setCancel({ ev: b.seat ? null : e, booking: b })}>Cancel meeting</MenuItem>
                      </Menu>
                    </>}
                    {tab === 'unconfirmed' && <>
                      <Button size="sm" variant="ghost" onClick={() => decline(b, e)}>Decline</Button>
                      <Button size="sm" icon={Check} onClick={() => undoable(b, { status: 'upcoming', reminders: 'Confirmed · email sent' }, `Confirmed. ${b.who} got a confirmation email.`)}>Confirm</Button>
                    </>}
                    {tab === 'past' && (
                      <Menu align="right" trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${b.who}`} />}>
                        {(b.rec || e?.rec) && <MenuItem icon={FileText} onClick={() => navigate(recordingHref(b.rec || e.rec))}>Open notes</MenuItem>}
                        {e && <MenuItem icon={CalendarDays} onClick={() => navigate(eventHref(e.id))}>Open on calendar</MenuItem>}
                        {c && <MenuItem icon={Contact} onClick={() => navigate(contactHref(c.id))}>Open contact</MenuItem>}
                        {!b.noShow && !(b.rec || e?.rec) && <MenuItem icon={UserX} onClick={() => undoable(b, { noShow: true, reminders: 'No-show · follow-up email stopped · rebooking email sent' }, 'Marked as no-show. The follow-up email was stopped and a rebooking link sent.')}>Mark as no-show</MenuItem>}
                        {b.noShow && <MenuItem icon={UserX} onClick={() => undoable(b, { noShow: false, reminders: 'No-show removed · follow-up email sent' }, 'No-show removed. The follow-up email was sent.')}>Remove no-show</MenuItem>}
                        <MenuItem icon={CalendarClock} onClick={() => navigate(`/calendar/week?new=1&with=${encodeURIComponent(b.who)}&where=${b.where}`)}>Book follow-up</MenuItem>
                      </Menu>
                    )}
                    {tab === 'cancelled' && (e
                      ? <Button size="sm" variant="ghost" icon={CalendarDays} onClick={() => navigate(eventHref(e.id))}>Open on calendar</Button>
                      : !b.group && <Button size="sm" variant="ghost" icon={CalendarClock} onClick={() => navigate(`/calendar/week?new=1&with=${encodeURIComponent(b.who)}&where=${b.where}`)}>Book again</Button>)}
                  </div>
                </div>
              )
            })}
          </Panel>
        ))}
      </div>

      {cancel && <CancelDialog ev={cancel.ev} booking={cancel.booking} onClose={() => setCancel(null)} />}
      {resched && <RescheduleDialog ev={resched} onClose={() => setResched(null)} />}
      {reassign && <ReassignDialog ev={reassign} onClose={() => setReassign(null)} />}
    </>
  )
}
