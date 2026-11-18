import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Link2, Copy, Clock, Video, Users, Trash2, ArrowRight, ExternalLink, Check, RefreshCw, Vote } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, AvatarStack, Panel, Tabs, Switch, Field, Input, Select, Textarea, Drawer, Segmented, ListItem, Checkbox, Menu, MenuItem,
} from '../../components/ui'
import { EVENT_TYPES, POLLS, WEEKLY, OVERRIDES, ROUTING_FORMS } from './data'
import { useFlash } from '../crm/flash'

const DEFAULT_QS = [['Name', 'Required', true], ['Email', 'Required · links to CRM contact', true], ['Company', 'Optional', false], ['What would you like to cover?', 'Long text · optional', false], ['Phone (for SMS reminders)', 'Optional', false]]

/* ---------------- Event types ---------------- */
const ASSIGN = ['Round-robin', 'Priority', 'Skill', 'Account owner', 'Routing form', 'Group', 'Collective (all hosts)']

export function EventTypes() {
  const navigate = useNavigate()
  const [types, setTypes] = useState(EVENT_TYPES)
  const [open, setOpen] = useState(null)
  const [tab, setTab] = useState('details')
  const [copied, setCopied] = useState(null)
  const [polls, setPolls] = useState(POLLS)
  const [qs, setQs] = useState(DEFAULT_QS)
  const [flash, flashNode] = useFlash()
  const t = types.find((x) => x.id === open)
  const set = (k, v) => setTypes((all) => all.map((x) => (x.id === open ? { ...x, [k]: v } : x)))
  const copy = (id) => {
    const slug = id === 'me' ? 'rafi' : `book/${types.find((x) => x.id === id)?.slug}`
    try { navigator.clipboard?.writeText(`https://acme.ezydesk.com/${slug}`) } catch { /* blocked */ }
    setCopied(id); setTimeout(() => setCopied(null), 1400)
  }
  const newType = () => {
    const id = 'et' + Date.now()
    setTypes((all) => [...all, { id, name: 'New event type', slug: 'new-event', dur: 30, where: 'native', assign: 'Round-robin · Support (on shift)', members: ['Rafi Hasan'], on: false, bookings: 0, desc: '' }])
    setOpen(id); setTab('details')
  }
  const newPoll = () => { setPolls((ps) => [{ id: 'p' + Date.now(), title: 'Kite HQ · rollout planning', options: 3, votes: '0 of 3 voted', best: '—', status: 'Open' }, ...ps]); flash('Poll created. Voting link sent to Priya Mehta, Hana Kim and Sara Ali.') }

  return (
    <>
      <PageHeader title="Event types" subtitle="What people can book with your team. Each one has its own link, rules and meeting type."
        actions={<><Button icon={ExternalLink} onClick={() => navigate('/booking/demo')}>Preview booking page</Button><Button variant="primary" icon={Plus} onClick={newType}>New event type</Button></>} />

      <div className="cal-link-bar">
        <Link2 size={16} strokeWidth={1.8} aria-hidden="true" className="cal-icon" />
        <span className="small">Team page <span className="mono">acme.ezydesk.com/book</span></span>
        <span className="muted">·</span>
        <span className="small">Your personal link <span className="mono">acme.ezydesk.com/rafi</span></span>
        <span className="grow" />
        <Button size="sm" icon={copied === 'me' ? Check : Copy} onClick={() => copy('me')}>{copied === 'me' ? 'Copied' : 'Copy personal link'}</Button>
      </div>

      <Panel pad={false}>
        {types.map((x) => (
          <div key={x.id} className="cal-et" onClick={() => { setOpen(x.id); setTab('details') }}>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="row wrap">
                <span className="ez-row-title">{x.name}</span>
                {!x.on && <Chip>Hidden</Chip>}
              </div>
              <div className="xs muted ez-mono" style={{ marginTop: 3 }}>/book/{x.slug}</div>
              <div className="row wrap xs muted" style={{ marginTop: 8, gap: 12 }}>
                <span className="row"><Clock size={14} strokeWidth={1.8} aria-hidden="true" /><span className="ez-mono">{x.dur} min</span></span>
                <span className="row"><Video size={14} strokeWidth={1.8} aria-hidden="true" />{x.where === 'native' ? 'EzyDesk meeting' : 'Google Meet'}</span>
                <span className="row"><Users size={14} strokeWidth={1.8} aria-hidden="true" />{x.assign}</span>
                {x.group && <span>Group · <span className="ez-mono">{x.group}</span> seats</span>}
              </div>
            </div>
            <AvatarStack names={x.members} size={24} />
            <span className="xs muted cal-et-count"><span className="ez-mono">{x.bookings}</span> this month</span>
            <div className="row" onClick={(e) => e.stopPropagation()}>
              <Switch on={x.on} label={`Show ${x.name} on booking page`} onChange={(v) => setTypes((all) => all.map((y) => (y.id === x.id ? { ...y, on: v } : y)))} />
              <Button size="sm" variant="ghost" iconOnly icon={copied === x.id ? Check : Copy} aria-label="Copy link" onClick={() => copy(x.id)} />
            </div>
          </div>
        ))}
      </Panel>

      <Panel title="Meeting polls" actions={<Button size="sm" icon={Vote} onClick={newPoll}>New poll</Button>} className="cal-polls" pad={false}>
        {polls.map((p) => (
          <ListItem key={p.id} title={p.title} onClick={() => flash(p.status === 'Booked' ? `Booked for ${p.best}. It is on the calendar.` : `${p.votes}. Best time so far: ${p.best}`)} sub={`${p.options} time options · ${p.votes} · best: ${p.best}`}
            right={<Chip tone={p.status === 'Booked' ? 'ok' : 'info'}>{p.status}</Chip>} />
        ))}
      </Panel>

      <Drawer open={!!t} onClose={() => setOpen(null)} title={t?.name}
        footer={<><Button onClick={() => setOpen(null)}>Close</Button><Button variant="primary" onClick={() => { setOpen(null); flash(`"${t?.name}" saved`) }}>Save</Button></>}>
        {t && (
          <div key={t.id}>
            <Tabs value={tab} onChange={setTab} items={[{ id: 'details', label: 'Details' }, { id: 'limits', label: 'Limits' }, { id: 'questions', label: 'Questions' }, { id: 'team', label: 'Team' }, { id: 'reminders', label: 'Reminders' }]} />
            {tab === 'details' && (
              <div className="stack">
                <Field label="Title"><Input value={t.name} onChange={(e) => set('name', e.target.value)} /></Field>
                <Field label="Description"><Textarea rows={3} value={t.desc} onChange={(e) => set('desc', e.target.value)} /></Field>
                <div className="grid g2">
                  <Field label="Duration"><Select value={`${t.dur} min`} onChange={(e) => set('dur', parseInt(e.target.value))} options={['15 min', '30 min', '45 min', '60 min', '90 min']} /></Field>
                  <Field label="Type"><Select options={['Support', 'Demo', 'Onboarding', 'Consultation', 'Custom']} defaultValue={t.name.includes('demo') ? 'Demo' : t.name.includes('Onboarding') ? 'Onboarding' : t.name.includes('Support') ? 'Support' : 'Consultation'} /></Field>
                </div>
                <Field label="Meeting type">
                  <Segmented value={t.where} onChange={(v) => set('where', v)} items={[{ id: 'native', label: 'EzyDesk meeting' }, { id: 'meet', label: 'Google Meet' }]} />
                </Field>
                <div className="xs muted">{t.where === 'native' ? 'Recording, live transcript and AI notes are on. Agents see the CRM sidebar during the call.' : 'A Meet link is created on the host\'s Google calendar. AI notes are added when the recording syncs.'}</div>
                <div className="row between"><span className="small">Group booking</span><Switch on={!!t.group} label="Group booking" onChange={(v) => set('group', v ? 10 : undefined)} /></div>
                {t.group && <Field label="Seats per slot"><Input type="number" value={t.group} onChange={(e) => set('group', Number(e.target.value))} /></Field>}
              </div>
            )}
            {tab === 'limits' && (
              <div className="stack">
                <div className="grid g2">
                  <Field label="Buffer before"><Select options={['None', '5 min', '10 min', '15 min']} defaultValue="5 min" /></Field>
                  <Field label="Buffer after"><Select options={['None', '5 min', '10 min', '15 min']} defaultValue="10 min" /></Field>
                  <Field label="Minimum notice"><Select options={['1 hour', '4 hours', '12 hours', '24 hours']} defaultValue="4 hours" /></Field>
                  <Field label="Booking window"><Select options={['Next 14 days', 'Next 30 days', 'Next 60 days']} defaultValue="Next 30 days" /></Field>
                  <Field label="Max per day (per host)"><Input type="number" defaultValue={4} /></Field>
                  <Field label="Slot interval"><Select options={['Every 15 min', 'Every 30 min', 'Every 60 min']} defaultValue="Every 30 min" /></Field>
                </div>
                <Field label="Cancellation and reschedule" hint="Shown on the confirmation and on the reschedule/cancel page">
                  <Select options={['Allowed up to 2 hours before', 'Allowed up to 24 hours before', 'Reschedule only', 'Not allowed online']} />
                </Field>
                <Field label="Availability schedule"><Select options={['Working hours', 'Weekend support']} /></Field>
              </div>
            )}
            {tab === 'questions' && (
              <div className="stack sm">
                {qs.map(([q, m, locked]) => (
                  <div key={q} className="cal-q"><div className="grow"><div className="small strong">{q}</div><div className="xs muted">{m}</div></div>{!locked && <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove question" onClick={() => setQs((all) => all.filter((x) => x[0] !== q))} />}</div>
                ))}
                <div><Button size="sm" icon={Plus} onClick={() => setQs((all) => [...all, [all.some((x) => x[0] === 'How many people will join?') ? `Custom question ${all.length + 1}` : 'How many people will join?', 'Number · optional', false]])}>Add question</Button></div>
              </div>
            )}
            {tab === 'team' && (
              <div className="stack">
                <Field label="Assignment">
                  <Select defaultValue={ASSIGN.find((o) => t.assign.startsWith(o.split(' ')[0]))} options={ASSIGN} />
                </Field>
                <div className="xs muted">Round-robin skips members who are off shift, on leave or busy.</div>
                <div>
                  <div className="cal-sub">Members</div>
                  {t.members.map((m, i) => (
                    <div key={m} className="row between cal-line">
                      <span className="row small"><Avatar name={m} size={24} />{m}</span>
                      <span className="row xs muted">Priority<Select className="cal-prio" options={['High', 'Medium', 'Low']} defaultValue={i === 0 ? 'High' : 'Medium'} /></span>
                    </div>
                  ))}
                  <Menu trigger={<Button size="sm" icon={Plus} className="cal-add-member">Add member</Button>}>
                    {['Rafi Hasan', 'Tanvir Ahmed', 'Omar Faruk', 'Mina Roy', 'Sara Ali', 'Arif Sarkar', 'Lena Kraus'].filter((m) => !t.members.includes(m)).map((m) => (
                      <MenuItem key={m} onClick={() => set('members', [...t.members, m])}>{m}</MenuItem>
                    ))}
                  </Menu>
                </div>
              </div>
            )}
            {tab === 'reminders' && (
              <div className="stack">
                {[['Email confirmation to invitee', true], ['Email reminder 24 hours before', true], ['SMS reminder 1 hour before', false], ['Chat thread note 1 hour before', true], ['Note in chat thread when booked', true], ['Follow-up email after the meeting (with AI summary)', true], ['Notify host on reschedule or cancel', true]].map(([l, on]) => (
                  <div key={l} className="row between"><span className="small">{l}</span><Switch on={on} label={l} /></div>
                ))}
                <Field label="Follow-up template"><Select options={['Demo recap', 'Booking link', 'None']} /></Field>
              </div>
            )}
          </div>
        )}
      </Drawer>
      {flashNode}
    </>
  )
}

/* ---------------- Availability ---------------- */
export function Availability() {
  const navigate = useNavigate()
  const [sched, setSched] = useState('work')
  const [week, setWeek] = useState(WEEKLY)
  const [overrides, setOverrides] = useState(OVERRIDES)
  const [flash, flashNode] = useFlash()
  const setDay = (i, p) => setWeek((w) => w.map((d, j) => (j === i ? { ...d, ...p } : d)))

  return (
    <>
      <PageHeader title="Availability" subtitle="When you can be booked. Shifts and approved leave are applied automatically."
        actions={<><Segmented value={sched} onChange={setSched} items={[{ id: 'work', label: 'Working hours' }, { id: 'weekend', label: 'Weekend support' }]} /><Button variant="primary" onClick={() => flash('Availability saved. Booking pages update right away.')}>Save</Button></>} />
      {flashNode}
      <div className="grid g21">
        <Panel title={sched === 'work' ? 'Working hours' : 'Weekend support'} actions={<span className="row small muted cal-tz"><Select options={['Asia/Dhaka (GMT+6)', 'Europe/Berlin (GMT+1)', 'UTC']} /></span>}>
          <div className="stack sm" key={sched}>
            {(sched === 'work' ? week : WEEKLY.map((d, i) => ({ ...d, on: i >= 5, ranges: i >= 5 ? [['10:00', '14:00']] : [] }))).map((d, i) => (
              <div key={d.d} className="cal-avail-row">
                <span className="row cal-avail-day"><Switch on={d.on} label={d.d} onChange={(v) => sched === 'work' && setDay(i, { on: v, ranges: v && !d.ranges.length ? [['09:00', '17:00']] : d.ranges })} /><span className="small">{d.d}</span></span>
                <div className="stack sm grow">
                  {d.on ? d.ranges.map((r, k) => (
                    <div key={k} className="row">
                      <input className="input cal-time" defaultValue={r[0]} aria-label="From" />
                      <span className="muted">–</span>
                      <input className="input cal-time" defaultValue={r[1]} aria-label="To" />
                      {sched === 'work' && <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove range" onClick={() => setDay(i, { ranges: d.ranges.filter((_, x) => x !== k), on: d.ranges.length > 1 })} />}
                      {k === 0 && sched === 'work' && <Button size="sm" variant="ghost" iconOnly icon={Plus} aria-label="Add range" onClick={() => setDay(i, { ranges: [...d.ranges, ['18:00', '19:00']] })} />}
                    </div>
                  )) : <span className="small muted cal-unavail">Unavailable</span>}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <div className="stack">
          <Panel title="Date overrides" actions={<Button size="sm" icon={Plus} onClick={() => setOverrides([...overrides, { id: 'o' + Date.now(), date: 'Thu 24 Dec', note: 'Unavailable' }])}>Add</Button>} pad={false}>
            {overrides.map((o) => (
              <ListItem key={o.id} title={o.date} sub={o.note} right={<Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove override" onClick={() => setOverrides(overrides.filter((x) => x.id !== o.id))} />} />
            ))}
          </Panel>
          <Panel title="Connected calendars" actions={<Button size="sm" variant="ghost" onClick={() => navigate('/integrations/connected')}>Manage in Integrations</Button>}>
            <div className="stack sm">
              {[['Google Calendar', 'rafi.hasan@gmail.com', false], ['Outlook', 'rafi@acme.com', true]].map(([n, a, syncBlocks]) => (
                <div key={n} className="cal-conn-card">
                  <div className="row">
                    <div className="grow"><div className="small strong">{n}</div><div className="xs muted">{a}</div></div>
                    <Chip tone="ok">Connected</Chip>
                  </div>
                  <div className="row between"><span className="small">Sync my task blocks to this calendar</span><Switch on={syncBlocks} label={`Sync my task blocks to ${a}`} onChange={(v) => flash(v ? `Task blocks from My calendar now sync to ${a}` : `Task blocks no longer sync to ${a}`)} /></div>
                  <div className="row between"><span className="small">Show this calendar's events on My calendar</span><Switch on label={`Show ${a} events on My calendar`} /></div>
                </div>
              ))}
              <div className="row between"><span className="small">Check these for conflicts</span><Switch on label="Check conflicts" /></div>
              <div className="row between"><span className="small">Add new bookings to</span><span className="cal-target"><Select options={['Google Calendar', 'Outlook']} /></span></div>
              <div className="xs muted row"><RefreshCw size={14} strokeWidth={1.8} aria-hidden="true" />Last synced <span className="ez-mono">2 min</span> ago</div>
            </div>
          </Panel>
          <Panel title="From Team & Shifts">
            <div className="stack sm small">
              <div className="row"><Checkbox checked label="Limit to my shift" />Only offer slots inside my shift</div>
              <div className="row"><Checkbox checked label="Block leave" />Block approved leave days</div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}

/* ---------------- Routing ---------------- */
const STRATEGIES = [
  ['Round-robin', 'Spread bookings evenly across members who are on shift and free.'],
  ['Priority', 'Offer the highest-priority member first, then fall back.'],
  ['Skill', 'Match members tagged with a skill, e.g. Payments or Security.'],
  ['Account owner', 'Existing contacts go to their CRM owner.'],
]

export function Routing() {
  const [sel, setSel] = useState('rf1')
  const [answers, setAnswers] = useState({})
  const [forms, setForms] = useState(ROUTING_FORMS)
  const [flash, flashNode] = useFlash()
  const f = forms.find((x) => x.id === sel)
  const newForm = () => {
    const id = 'rf' + Date.now()
    setForms((all) => [...all, { id, name: 'Untitled routing form', used: 'Not published', submissions: 0,
      questions: [{ id: 'q1', label: 'Which product?', type: 'Select', options: ['Acme CRM', 'Acme Pay'] }],
      routes: [{ id: 'r1', when: 'Product = Acme Pay', to: 'Product demo', assign: 'Skill: Payments' }, { id: 'r2', when: 'Otherwise', to: 'Product demo', assign: 'Round-robin: Sales' }] }])
    setSel(id); setAnswers({}); flash('Routing form created')
  }
  const addQuestion = () => setForms((all) => all.map((x) => (x.id === sel ? { ...x, questions: [...x.questions, { id: 'q' + Date.now(), label: 'What is your role?', type: 'Select', options: ['Founder', 'Sales', 'Support', 'Engineering'] }] } : x)))

  const result = (() => {
    if (sel === 'rf1') {
      if (answers.q3 === 'Yes') return f.routes[0]
      if (answers.q2 === '200+') return f.routes[1]
      if (answers.q1 === 'Acme Pay') return f.routes[2]
      return f.routes[3]
    }
    if (answers.q2 === 'Setup') return f.routes[1]
    return sel === 'rf2' ? f.routes[2] : f.routes[f.routes.length - 1]
  })()

  return (
    <>
      <PageHeader title="Routing forms" subtitle="Ask a few questions before someone books, then send them to the right event type and person."
        actions={<Button variant="primary" icon={Plus} onClick={newForm}>New routing form</Button>} />
      {flashNode}
      <Tabs variant="chip" className="cal-rf-tabs" value={sel} onChange={(id) => { setSel(id); setAnswers({}) }}
        items={forms.map((x) => ({ id: x.id, label: x.name }))} />
      <p className="xs muted cal-rf-meta">{f.used} · <span className="ez-mono">{f.submissions}</span> submissions</p>

      <div className="grid g21">
        <div className="stack">
          <Panel title="Questions" actions={<Button size="sm" icon={Plus} onClick={addQuestion}>Add question</Button>}>
            <div className="stack sm">
              {f.questions.map((q, i) => (
                <div key={q.id} className="cal-q">
                  <span className="cal-q-n">{i + 1}</span>
                  <div className="grow"><div className="small strong">{q.label}</div><div className="xs muted">{q.type} · {q.options.join(', ')}</div></div>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Routes" actions={<span className="xs muted">First match wins</span>} pad={false}>
            {f.routes.map((r, i) => (
              <div key={r.id} className={`cal-route ${result.id === r.id ? 'hit' : ''}`}>
                <span className="cal-q-n">{i + 1}</span>
                <span className="small cal-route-when">{r.when === 'Otherwise' ? <span className="muted">Otherwise</span> : <>If <b>{r.when}</b></>}</span>
                <ArrowRight size={14} strokeWidth={1.8} aria-hidden="true" className="cal-icon" />
                <div className="grow" style={{ minWidth: 0 }}><div className="small strong">{r.to}</div><div className="xs muted">{r.assign}</div></div>
              </div>
            ))}
          </Panel>
        </div>

        <div className="stack">
          <Panel title="Test this form">
            <div className="stack">
              {f.questions.map((q) => (
                <Field key={q.id} label={q.label}>
                  <Select options={['—', ...q.options]} value={answers[q.id] || '—'} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} />
                </Field>
              ))}
              <div className="cal-result">
                <div className="xs muted">Routes to</div>
                <b>{result.to}</b>
                <div className="small muted">{result.assign}</div>
              </div>
            </div>
          </Panel>
          <Panel title="Assignment methods">
            <div className="stack sm">
              {STRATEGIES.map(([n, d]) => <div key={n}><div className="small strong">{n}</div><div className="xs muted">{d}</div></div>)}
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}
