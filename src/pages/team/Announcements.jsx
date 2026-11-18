import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useToast, cardHref } from '../projects/toast'
import { PEOPLE } from './data'
import { Plus, Pin, BellRing, Megaphone } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, Tabs, Drawer, Modal, Field, Input, Textarea, Select, Switch, Progress, ListItem, Empty, Segmented } from '../../components/ui'

const SUPPORT = ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Omar Faruk', 'Jay Das', 'Nadia Islam']
const INITIAL = [
  {
    id: 'a6', status: 'published', title: 'Weekend cover for 28–29 Nov', audience: 'Department: Customer Support', pinned: false, urgent: true, ack: true,
    by: 'Arif Sarkar', when: 'Today 08:50', expires: 'Fri 20 Nov', body: 'Pick your weekend shifts in the schedule by Fri 20 Nov. Two people per shift on Saturday and Sunday.',
    seen: ['Tanvir Ahmed', 'Jay Das'], acked: ['Jay Das'],
  },
  {
    id: 'a1', status: 'published', title: 'New refund policy from 1 Dec', audience: 'Department: Customer Support', pinned: true, urgent: false, ack: true,
    by: 'Arif Sarkar', when: 'Mon 16 Nov', expires: '31 Dec', body: 'Refunds over $500 now need a manager approval in the ticket. Use the updated "Refund policy" macro. Details in Team Docs › Support › Refund runbook.',
    seen: SUPPORT, acked: ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Omar Faruk'],
  },
  {
    id: 'a2', status: 'published', title: 'Acme Pay payout delay: use the "Payout ETA" macro', audience: 'Shifts: Evening, Night', pinned: false, urgent: true, ack: true,
    by: 'Rafi Hasan', when: 'Today 10:15', expires: 'Fri 20 Nov', body: 'EUR payouts for 12–13 Nov are delayed by the bank. Don\'t promise a date. Tracked on card PAY-257. Shown at the start of each shift.',
    seen: ['Mina Roy', 'Nadia Islam'], acked: ['Mina Roy'], audienceList: ['Tanvir Ahmed', 'Jay Das', 'Omar Faruk', 'Mina Roy', 'Nadia Islam'],
  },
  {
    id: 'a3', status: 'published', title: 'Release 2.4.2 ships Thursday 19 Nov', audience: 'Whole organization', pinned: false, urgent: false, ack: false,
    by: 'Lena Kraus', when: 'Fri 13 Nov', expires: 'Fri 20 Nov', body: 'Safari 17 login fix, CSV export with custom fields and bulk assign for requests. Linked requests close when the cards move to Deployed. Release notes go to the portal changelog on Thursday.',
    seen: ['Rafi Hasan', 'Arif Sarkar', 'Kai Chen', 'Sara Ali', 'Tanvir Ahmed', 'Omar Faruk', 'Jay Das'], acked: [],
  },
  {
    id: 'a4', status: 'scheduled', title: 'Holiday cover sign-up opens', audience: 'Whole organization', pinned: false, urgent: false, ack: true,
    by: 'Arif Sarkar', when: 'Mon 23 Nov 09:00', expires: '4 Dec', body: 'Pick your December cover days in the schedule by 4 Dec.', seen: [], acked: [],
  },
  {
    id: 'a5', status: 'draft', title: 'Night shift: second backlog check at 04:30', audience: 'Shift: Night', pinned: false, urgent: false, ack: true,
    by: 'Rafi Hasan', when: 'Edited yesterday', expires: '—', body: 'From Mon 23 Nov the night shift adds a second backlog check at 04:30, on top of 02:00, so the Morning shift starts with fewer queued Acme Pay threads.', seen: [], acked: [],
  },
]
const ORG = ['Rafi Hasan', 'Lena Kraus', 'Tanvir Ahmed', 'Mina Roy', 'Arif Sarkar', 'Kai Chen', 'Sara Ali', 'Omar Faruk', 'Jay Das', 'Nadia Islam']
const audienceOf = (a) => a.audienceList ?? (a.audience.startsWith('Department') ? SUPPORT : ORG)
const DEPT = { 'Customer Support': 'Customer Support', Engineering: 'Engineering', Sales: 'Sales' }
const ROLE = { Agent: /agent|lead/i, Developer: /developer/i, Manager: /manager/i }
const pickAudience = (target, value) => PEOPLE.filter((p) => (
  target === 'Organization' ? true
    : target === 'Department' ? p.dept === DEPT[value]
      : target === 'Team' ? p.teams.includes(value)
        : target === 'Role' ? ROLE[value].test(p.role)
          : p.shift === value)).map((p) => p.name)

export default function Announcements() {
  const [params, setParams] = useSearchParams()
  const linked = INITIAL.find((x) => x.id === params.get('id'))
  const [items, setItems] = useState(INITIAL)
  // ?id=a1 (from My work): open that announcement on its tab and keep its row highlighted.
  const [tab, setTab] = useState(linked?.status ?? 'published')
  const [open, setOpen] = useState(linked?.id ?? null)
  const [highlight, setHighlight] = useState(linked?.id ?? null)
  useEffect(() => {
    const id = params.get('id')
    const x = items.find((i) => i.id === id)
    if (!x) return
    setTab(x.status); setOpen(x.id); setHighlight(x.id)
    requestAnimationFrame(() => document.querySelector('.list-item[aria-current="true"]')?.scrollIntoView({ block: 'center' }))
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { setOpen(null); if (params.get('id')) setParams({}, { replace: true }) }
  const [compose, setCompose] = useState(false)
  const [form, setForm] = useState({ title: '', body: '', target: 'Shift', value: 'Evening', when: 'now', pin: false, urgent: false, ack: true })
  const [reminded, setReminded] = useState({})
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const list = items.filter((i) => i.status === tab)
  const a = items.find((x) => x.id === open)

  const save = () => {
    const status = form.when === 'now' ? 'published' : 'scheduled'
    setItems((xs) => [{
      id: `a${xs.length + 1}`, status, title: form.title || 'Untitled announcement', audience: `${form.target}: ${form.value}`,
      pinned: form.pin, urgent: form.urgent, ack: form.ack, by: 'Rafi Hasan', when: status === 'published' ? 'Just now' : 'Thu 19 Nov 09:00',
      expires: '—', body: form.body, seen: [], acked: [], audienceList: pickAudience(form.target, form.value),
    }, ...xs])
    setTab(status); setCompose(false)
    show(status === 'published' ? `Published to ${pickAudience(form.target, form.value).length} people${form.target === 'Shift' ? `. Shown when they start the ${form.value} shift.` : ''}` : 'Scheduled for Thu 19 Nov 09:00')
    setForm({ title: '', body: '', target: 'Shift', value: 'Evening', when: 'now', pin: false, urgent: false, ack: true })
  }
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }))
  const VALUES = { Organization: ['Everyone'], Department: ['Customer Support', 'Engineering', 'Sales'], Team: ['Web App', 'Mobile App'], Role: ['Agent', 'Developer', 'Manager'], Shift: ['Morning', 'Evening', 'Night'] }

  return (
    <div>
      <PageHeader title="Announcements" subtitle="Targeted updates with acknowledgement tracking"
        actions={<Button size="sm" variant="primary" icon={Plus} onClick={() => setCompose(true)}>New announcement</Button>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'published', label: 'Published' }, { id: 'scheduled', label: 'Scheduled' }, { id: 'draft', label: 'Drafts' },
      ]} />

      <Panel pad={false}>
        {list.length === 0 && <Empty icon={Megaphone} title="Nothing here">No {tab} announcements.</Empty>}
        {list.map((x) => {
          const aud = audienceOf(x)
          return (
            <ListItem key={x.id} onClick={() => { setOpen(x.id); setHighlight(x.id) }} active={highlight === x.id}
              lead={<Avatar name={x.by} size={32} />}
              title={<span className="row">{x.pinned && <Pin size={14} strokeWidth={1.8} aria-label="Pinned" className="muted" />}<span className="truncate">{x.title}</span>{x.urgent && <Chip tone="bad">Urgent</Chip>}</span>}
              sub={`${x.audience} · ${x.status === 'scheduled' ? `Publishes ${x.when}` : x.when} · expires ${x.expires}`}
              right={x.status === 'published' ? (
                <div className="stack sm team-ack">
                  <span className="xs muted ez-mono">{x.ack ? `${x.acked.length}/${aud.length} acknowledged` : `${x.seen.length}/${aud.length} seen`}</span>
                  <Progress value={((x.ack ? x.acked.length : x.seen.length) / aud.length) * 100} />
                </div>
              ) : null} />
          )
        })}
      </Panel>

      <Drawer open={!!a} onClose={close} title="Announcement"
        footer={a?.status === 'draft' ? <Button variant="primary" onClick={() => { setItems((xs) => xs.map((x) => (x.id === a.id ? { ...x, status: 'published', when: 'Just now' } : x))); setOpen(null); setTab('published') }}>Publish now</Button> : null}>
        {a && (() => {
          const aud = audienceOf(a)
          const missing = aud.filter((p) => !(a.ack ? a.acked : a.seen).includes(p))
          return (
            <div className="stack">
              <div>
                {(a.pinned || a.urgent) && (
                  <div className="row wrap team-sub-title">
                    {a.pinned && <Chip><Pin size={12} strokeWidth={1.8} aria-hidden="true" />Pinned</Chip>}{a.urgent && <Chip tone="bad">Urgent</Chip>}
                  </div>
                )}
                <h3 className="ez-section-title">{a.title}</h3>
                <div className="xs muted team-profile-mail">{a.audience} · {a.by} · {a.when} · expires {a.expires}</div>
              </div>
              <p className="small">{a.body}</p>
              {/PAY-257/.test(a.body) && <Button size="sm" variant="ghost" onClick={() => navigate(cardHref('PAY-257'))}>Open card PAY-257</Button>}
              {/Refund runbook/.test(a.body) && <Button size="sm" variant="ghost" onClick={() => navigate('/docs/support')}>Open Refund runbook</Button>}
              {a.audience.startsWith('Shift') && <div className="xs muted">Shown to each member when they start that shift.</div>}
              {a.status === 'published' && (
                <>
                  <div className="team-stats">
                    <div className="team-stat"><small>Audience</small><b>{aud.length}</b></div>
                    <div className="team-stat"><small>Seen</small><b>{a.seen.length}</b></div>
                    <div className="team-stat"><small>Acknowledged</small><b>{a.ack ? a.acked.length : '—'}</b></div>
                  </div>
                  <div>
                    <div className="row between team-sub-title">
                      <span className="small strong">{a.ack ? 'Not acknowledged yet' : 'Not seen yet'}</span>
                      {missing.length > 0 && <Button size="sm" icon={BellRing} disabled={reminded[a.id]} onClick={() => { setReminded((r) => ({ ...r, [a.id]: true })); show(`Reminder sent to ${missing.length} ${missing.length === 1 ? 'person' : 'people'}`) }}>{reminded[a.id] ? 'Reminder sent' : 'Remind all'}</Button>}
                    </div>
                    {missing.length === 0 ? <div className="small muted">Everyone is done.</div> : missing.map((p) => (
                      <div key={p} className="row small team-missing"><Avatar name={p} size={24} />{p}<span className="grow" /><span className="xs muted">{a.seen.includes(p) ? 'Seen' : 'Not opened'}</span></div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )
        })()}
      </Drawer>

      <Modal open={compose} onClose={() => setCompose(false)} title="New announcement" width={580}
        footer={<><Button onClick={() => setCompose(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={save}>{form.when === 'now' ? 'Publish' : 'Schedule'}</Button></>}>
        <div className="stack">
          <Field label="Title"><Input value={form.title} onChange={set('title')} placeholder="Short and specific" /></Field>
          <Field label="Message"><Textarea value={form.body} onChange={set('body')} /></Field>
          <div className="grid g2">
            <Field label="Audience"><Select options={Object.keys(VALUES)} value={form.target} onChange={(e) => setForm((f) => ({ ...f, target: e.target.value, value: VALUES[e.target.value][0] }))} /></Field>
            <Field label={form.target}><Select options={VALUES[form.target]} value={form.value} onChange={set('value')} /></Field>
          </div>
          {form.target === 'Shift' && <div className="xs muted">Members see it when they start the {form.value} shift.</div>}
          <div className="grid g2">
            <Field label="Publish"><Segmented items={[{ id: 'now', label: 'Now' }, { id: 'later', label: 'Schedule' }]} value={form.when} onChange={set('when')} /></Field>
            <Field label="Expires"><Input type="date" defaultValue="2026-11-30" /></Field>
          </div>
          {form.when === 'later' && <Field label="Publish at"><Input type="datetime-local" defaultValue="2026-11-19T09:00" /></Field>}
          <div className="stack sm small">
            <div className="row"><span className="grow">Require acknowledgement</span><Switch on={form.ack} onChange={set('ack')} label="Require acknowledgement" /></div>
            <div className="row"><span className="grow">Pin to top</span><Switch on={form.pin} onChange={set('pin')} label="Pin" /></div>
            <div className="row"><span className="grow">Mark as urgent</span><Switch on={form.urgent} onChange={set('urgent')} label="Urgent" /></div>
          </div>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
