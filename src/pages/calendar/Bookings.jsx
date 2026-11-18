import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Video, CalendarClock, CalendarX, CalendarCheck, Check, Search, ExternalLink, Bell, FileText, UserX, Contact } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Tabs, Input, Select, Modal, Field, Textarea, Switch, Menu, MenuItem, Empty,
} from '../../components/ui'
import { tagById } from '../../data/mock'
import { BOOKINGS } from './data'
import { contactByName, contactHref, recordingHref } from '../crm/links'
import { useFlash } from '../crm/flash'

// Badges only when they matter (DESIGN rule 4): VIP and churned contacts.
const tagChip = (id) => {
  if (id === 'vip') return <Chip tone="info">{tagById(id)?.label ?? 'VIP'}</Chip>
  if (id === 'churned') return <Chip tone="bad">Churned</Chip>
  return null
}

export default function Bookings() {
  const navigate = useNavigate()
  const [list, setList] = useState(BOOKINGS)
  const [tab, setTab] = useState('upcoming')
  const [q, setQ] = useState('')
  const [host, setHost] = useState('All hosts')
  const [cancel, setCancel] = useState(null)
  const [resched, setResched] = useState(null)
  const [flash, flashNode] = useFlash()

  const rows = list.filter((b) => b.status === tab && (host === 'All hosts' || b.host === host) && `${b.who} ${b.type} ${b.email}`.toLowerCase().includes(q.toLowerCase()))
  const groups = [...new Set(rows.map((b) => b.when))]
  const patch = (id, p) => setList((all) => all.map((b) => (b.id === id ? { ...b, ...p } : b)))

  return (
    <>
      <PageHeader title="Bookings" subtitle="Appointments booked from booking pages, chat, the client portal and personal links."
        actions={<Button variant="primary" icon={ExternalLink} onClick={() => navigate('/booking/demo')}>View booking page</Button>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'upcoming', label: 'Upcoming' },
        { id: 'unconfirmed', label: 'Unconfirmed' },
        { id: 'past', label: 'Past' },
        { id: 'cancelled', label: 'Cancelled' },
      ]} />
      <div className="row wrap cal-filters">
        <div className="cal-search"><Input icon={Search} placeholder="Search invitee or type" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="cal-host"><Select options={['All hosts', 'Rafi Hasan', 'Sara Ali', 'Tanvir Ahmed', 'Omar Faruk']} value={host} onChange={(e) => setHost(e.target.value)} /></div>
      </div>

      {groups.length === 0 && <Panel pad={false}><Empty icon={CalendarCheck} title="No bookings here">Bookings from your booking pages show up in this list.</Empty></Panel>}
      <div className="stack">
        {groups.map((g) => (
          <Panel key={g} pad={false}>
            <div className="cal-group-head">{g}</div>
            {rows.filter((b) => b.when === g).map((b) => (
              <div key={b.id} className="cal-booking">
                <div className="cal-bk-time">
                  <b className="small ez-mono">{b.time}</b>
                  <span className="xs muted row"><Video size={14} strokeWidth={1.8} aria-hidden="true" />{b.where === 'native' ? 'EzyDesk meeting' : 'Google Meet'}</span>
                </div>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row wrap"><b className="small">{b.type}</b><span className="muted small">with {contactByName(b.who) ? <button className="cal-link" onClick={() => navigate(contactHref(b.who))}>{b.who}</button> : b.who}</span>{tagChip(b.tag)}{b.noShow && <Chip tone="bad">No-show</Chip>}</div>
                  <div className="xs muted row wrap" style={{ marginTop: 4, gap: 10 }}>
                    <span className="row"><Avatar name={b.host} size={24} />{b.host}</span>
                    <span>Source: {b.source}</span>
                    <span className="row"><Bell size={14} strokeWidth={1.8} aria-hidden="true" />{b.reminders}</span>
                  </div>
                </div>
                <div className="row cal-bk-actions">
                  {b.status === 'upcoming' && <>
                    <Button size="sm" onClick={() => setResched(b)} icon={CalendarClock}>Reschedule</Button>
                    <Button size="sm" variant="ghost" onClick={() => setCancel(b)} icon={CalendarX}>Cancel</Button>
                    {b.when === 'Today' && <Button size="sm" icon={Video} onClick={() => (b.where === 'native' ? navigate('/meeting/room') : flash('Google Meet opens in a new tab · meet.google.com/xqv-hzpe-kta'))}>Join</Button>}
                  </>}
                  {b.status === 'unconfirmed' && <>
                    <Button size="sm" variant="ghost" onClick={() => { patch(b.id, { status: 'cancelled', reminders: 'Declined by host · invitee notified' }); flash(`Declined. ${b.who} was offered other times.`) }}>Decline</Button>
                    <Button size="sm" icon={Check} onClick={() => { patch(b.id, { status: 'upcoming', reminders: 'Confirmed · email sent' }); flash(`Confirmed. ${b.who} got a confirmation email.`) }}>Confirm</Button>
                  </>}
                  {b.status === 'past' && (
                    <Menu align="right" trigger={<Button size="sm">Actions</Button>}>
                      {b.rec ? <MenuItem icon={FileText} onClick={() => navigate(recordingHref(b.rec))}>Open notes</MenuItem>
                        : <MenuItem icon={FileText} onClick={() => flash(b.noShow ? 'No notes: the invitee did not join.' : 'This meeting was not recorded.')}>Open notes</MenuItem>}
                      {contactByName(b.who) && <MenuItem icon={Contact} onClick={() => navigate(contactHref(b.who))}>Open contact</MenuItem>}
                      {!b.noShow && <MenuItem icon={UserX} onClick={() => { patch(b.id, { noShow: true, reminders: 'Marked no-show · follow-up email sent' }); flash('Marked as no-show. A rebooking email was sent.') }}>Mark as no-show</MenuItem>}
                      <MenuItem icon={CalendarClock} onClick={() => navigate(`/calendar/week?new=1&with=${encodeURIComponent(b.who)}&where=${b.where}`)}>Book follow-up</MenuItem>
                    </Menu>
                  )}
                </div>
              </div>
            ))}
          </Panel>
        ))}
      </div>

      <Modal open={!!cancel} onClose={() => setCancel(null)} title="Cancel booking"
        footer={<><Button onClick={() => setCancel(null)}>Keep booking</Button><Button variant="danger" onClick={() => { patch(cancel.id, { status: 'cancelled', reminders: 'Cancelled by host · invitee notified' }); setCancel(null); flash('Booking cancelled. The invitee was notified.') }}>Cancel booking</Button></>}>
        {cancel && (
          <div className="stack">
            <div className="small">{cancel.type} with <b>{cancel.who}</b> · {cancel.when}, {cancel.time}</div>
            <Field label="Reason (sent to the invitee)"><Textarea rows={3} defaultValue="Something came up on our side. Please pick another time that works for you." /></Field>
            <div className="row between"><span className="small">Include a rebooking link</span><Switch on label="Rebooking link" /></div>
            <div className="xs muted">The cancellation is added to the CRM timeline and posted as a note in the contact's chat thread.</div>
          </div>
        )}
      </Modal>

      <Modal open={!!resched} onClose={() => setResched(null)} title="Reschedule"
        footer={<><Button onClick={() => setResched(null)}>Close</Button><Button variant="primary" onClick={() => { patch(resched.id, { reminders: 'Reschedule request sent · waiting for the invitee' }); setResched(null); flash(`Reschedule link sent to ${resched.email || resched.who}`) }}>Send request</Button></>}>
        {resched && (
          <div className="stack">
            <div className="small">{resched.type} with <b>{resched.who}</b></div>
            <Field label="Option"><Select options={['Ask invitee to pick a new time', 'Move to a specific time']} /></Field>
            <Field label="Message"><Textarea rows={3} defaultValue="Could we move our call? Here is a link to choose a new time." /></Field>
          </div>
        )}
      </Modal>
      {flashNode}
    </>
  )
}
