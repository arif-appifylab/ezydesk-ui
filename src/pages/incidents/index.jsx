import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, ExternalLink, CalendarClock, Phone, Users } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Table, Avatar, Select, Segmented, Drawer, Modal, Field, Input, Textarea, Switch, Checkbox, KpiRow, Alert, Empty, cx } from '../../components/ui'
import { SHIFTS } from '../../data/mock'
import { findSection } from '../../nav'
import Active from './Active'
import { COMP_STATUS, COMP_TONE, COMPS, Uptime, StatusPreview } from './status'
import { useFlash } from '../crm/flash'
import './incidents.css'

export default function Page({ page }) {
  if (page === 'history') return <History />
  if (page === 'on-call') return <OnCall />
  if (page === 'components') return <Components />
  if (page === 'maintenance') return <Maintenance />
  return <Active />
}

const SEV_TONE = { 'SEV-1': 'bad', 'SEV-2': 'warn', 'SEV-3': undefined }

/* ---------------- History ---------------- */
const PAST = [
  { id: 'INC-263', title: 'Webhook delivery delays', sev: 'SEV-2', started: 'Today 09:01', dur: 'Ongoing', comps: 'Webhooks', reqs: 12, review: 'Ongoing', lead: 'Kai Chen' },
  { id: 'INC-258', title: 'Chat widget failed to load in Safari', sev: 'SEV-2', started: 'Thu 5 Nov 14:20', dur: '1h 05m', comps: 'Chat widget', reqs: 23, review: 'Done', lead: 'Lena Kraus' },
  { id: 'INC-254', title: 'Slow search in Acme CRM', sev: 'SEV-3', started: 'Wed 28 Oct 10:12', dur: '42m', comps: 'Web app', reqs: 4, review: 'Not needed', lead: 'Kai Chen' },
  { id: 'INC-251', title: 'Payments API returning 500s', sev: 'SEV-1', started: 'Mon 19 Oct 02:47', dur: '28m', comps: 'API, Checkout', reqs: 41, review: 'Done', lead: 'Kai Chen' },
  { id: 'INC-247', title: 'Delayed email notifications', sev: 'SEV-3', started: 'Fri 9 Oct 16:30', dur: '2h 10m', comps: 'Notifications', reqs: 6, review: 'Due', lead: 'Lena Kraus' },
  { id: 'INC-242', title: 'Login loop after SSO change', sev: 'SEV-2', started: 'Tue 29 Sep 09:15', dur: '55m', comps: 'Web app', reqs: 17, review: 'Done', lead: 'Lena Kraus' },
]
const REVIEW_TONE = { Done: 'ok', Due: 'warn', Ongoing: 'bad', 'Not needed': undefined }

function History() {
  const [sev, setSev] = useState('all')
  const [open, setOpen] = useState(null)
  const navigate = useNavigate()
  const req = findSection('tickets')?.label || 'Requests'
  const rows = PAST.filter((r) => sev === 'all' || r.sev === sev)
  return (
    <div>
      <PageHeader title="Incident history" subtitle="Past incidents, impact and post-incident reviews" />
      <KpiRow items={[
        { label: 'Incidents (90 days)', value: '9', delta: '−3 vs previous 90', trend: 'up' },
        { label: 'Mean time to resolve', value: '1h 02m', delta: '−18m', trend: 'up' },
        { label: 'Customer-facing minutes', value: '412', delta: '99.96% uptime' },
        { label: 'Reviews due', value: '1', delta: 'INC-247', trend: 'down' },
      ]} />
      <div className="inc-filter">
        <Segmented items={[{ id: 'all', label: 'All' }, { id: 'SEV-1', label: 'SEV-1' }, { id: 'SEV-2', label: 'SEV-2' }, { id: 'SEV-3', label: 'SEV-3' }]} value={sev} onChange={setSev} />
      </div>
      <Panel pad={false}>
        <Table rows={rows} onRowClick={setOpen} columns={[
          { key: 'id', label: 'ID', render: (r) => <span className="ez-table__id">{r.id}</span> },
          { key: 'title', label: 'Incident', render: (r) => <div><div className="ez-row-title">{r.title}</div><div className="ez-meta">{r.comps}</div></div> },
          { key: 'sev', label: 'Severity', render: (r) => <Chip tone={SEV_TONE[r.sev]}>{r.sev}</Chip> },
          { key: 'started', label: 'Started', render: (r) => <span className="ez-mono inc-cell-time">{r.started}</span> },
          { key: 'dur', label: 'Duration', align: 'right', render: (r) => <span className="ez-mono inc-cell-time">{r.dur}</span> },
          { key: 'reqs', label: `Linked ${req.toLowerCase()}`, align: 'right', render: (r) => <span className="ez-mono">{r.reqs}</span> },
          { key: 'review', label: 'Review', render: (r) => <Chip tone={REVIEW_TONE[r.review]}>{r.review}</Chip> },
        ]} />
      </Panel>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open ? `${open.id} · ${open.title}` : ''}
        footer={open?.review === 'Due' ? <Button variant="primary" onClick={() => navigate('/docs/templates')}>Start review from template</Button> : open?.review === 'Ongoing' ? <Button variant="primary" onClick={() => navigate('/incidents/active')}>Open incident</Button> : <Button onClick={() => setOpen(null)}>Close</Button>}>
        {open && (
          <div className="stack">
            <div className="row wrap"><Chip tone={SEV_TONE[open.sev]}>{open.sev}</Chip><span className="small muted"><span className="ez-mono">{open.dur}</span> · <span className="ez-mono">{open.reqs}</span> {req.toLowerCase()}</span><span className="row small"><Avatar name={open.lead} size={24} />{open.lead}</span></div>
            {open.review === 'Done' ? (
              <>
                <div><div className="ez-overline inc-h">Summary</div><p className="small">A config change rolled out without a feature flag. Error rates rose within 4 minutes; on-call rolled back after confirming the cause in the runbook.</p></div>
                <div><div className="ez-overline inc-h">Timeline</div>
                  <div className="small stack sm muted"><span>Alert from monitoring → system-issue card created</span><span>On-call paged · Slack channel opened</span><span>Status page updated · customers notified in chat and email</span><span>Rollback deployed · linked {req.toLowerCase()} resolved</span></div></div>
                <div><div className="ez-overline inc-h">Action items</div>
                  <div className="stack sm">
                    {['Add feature flag check to deploy pipeline', 'Alert on error rate per component', 'Update runbook with rollback steps'].map((a, i) => (
                      <div key={a} className="row small"><Checkbox checked={i < 2} label={a} /><span className="grow">{a}</span><span className="ez-row__time">Card #{270 + i}</span></div>
                    ))}
                  </div></div>
                <div className="xs muted">Review written in Team Docs · runbook updated</div>
              </>
            ) : <p className="small muted">{open.review === 'Ongoing' ? 'Incident still active. The review opens after it is resolved.' : open.review === 'Due' ? 'No review written yet. Start one from the incident review template in Team Docs.' : 'Minor incident. No review required by policy.'}</p>}
          </div>
        )}
      </Drawer>
    </div>
  )
}

/* ---------------- On-call ---------------- */
const DAYS = ['Mon 16', 'Tue 17', 'Wed 18', 'Thu 19', 'Fri 20', 'Sat 21', 'Sun 22']
const ROTA = {
  Morning: ['Kai Chen', 'Kai Chen', 'Lena Kraus', 'Lena Kraus', 'Kai Chen', 'Lena Kraus', 'Lena Kraus'],
  Evening: ['Lena Kraus', 'Lena Kraus', 'Kai Chen', 'Kai Chen', 'Lena Kraus', 'Kai Chen', 'Kai Chen'],
  Night: ['Mina Roy', 'Mina Roy', 'Mina Roy', 'Omar Faruk', 'Omar Faruk', 'Omar Faruk', 'Mina Roy'],
}

function OnCall() {
  const [overrides, setOverrides] = useState([{ id: 1, who: 'Lena Kraus', for: 'Kai Chen', when: 'Fri 20 Nov · Morning', why: 'Dentist' }])
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ who: 'Kai Chen', for: 'Lena Kraus', day: 'Sat 21', shift: 'Morning', why: '' })
  const [flash, flashNode] = useFlash()
  const ovFor = (shift, day) => overrides.find((o) => o.when === `${day} Nov · ${shift}`)
  return (
    <div>
      {flashNode}
      <PageHeader title="On-call" subtitle="Follows team shifts. Alerts page whoever is on call for the current shift."
        actions={<Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>Add override</Button>} />
      <div className="grid g3 inc-gap">
        {[
          { role: 'Primary', name: 'Kai Chen', note: 'Engineering · until 17:00', status: 'online' },
          { role: 'Secondary', name: 'Lena Kraus', note: 'Engineering · after 5 min', status: 'busy' },
          { role: 'Escalation', name: 'Arif Sarkar', note: 'Manager · after 15 min', status: 'online' },
        ].map((p) => (
          <Panel key={p.role}>
            <div className="row">
              <Avatar name={p.name} size={36} presence={p.status} />
              <div className="grow" style={{ minWidth: 0 }}><div className="ez-meta">{p.role} · now</div><div className="ez-row-title">{p.name}</div><div className="ez-meta">{p.note}</div></div>
              <Button size="sm" variant="ghost" iconOnly icon={Phone} aria-label={`Page ${p.name}`} onClick={() => flash(`Paging ${p.name} by push and SMS`)} />
            </div>
          </Panel>
        ))}
      </div>
      <div className="grid g21">
        <Panel pad={false} title="This week · Engineering rotation" actions={<span className="ez-meta">Rotates weekly on Monday</span>}>
          <div className="ez-table-scroll">
            <table className="ez-table inc-rota">
              <thead><tr><th>Shift</th>{DAYS.map((d) => <th key={d} className={cx(d === 'Tue 17' && 'inc-today')}>{d}</th>)}</tr></thead>
              <tbody>
                {SHIFTS.map((s) => (
                  <tr key={s.id}>
                    <td><b className="small">{s.name}</b><div className="ez-meta ez-mono">{s.hours}</div></td>
                    {ROTA[s.name].map((n, i) => {
                      const ov = ovFor(s.name, DAYS[i])
                      const who = ov ? ov.who : n
                      return <td key={i} className={cx(i === 1 && 'inc-today')}><span className={cx('inc-slot', ov && 'ov')} title={who}><Avatar name={who} size={24} />{who.split(' ')[0]}</span></td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="stack">
          <Panel title="Escalation policy">
            <ol className="inc-steps">
              <li><b className="ez-mono">0 min</b> · page on-call for the shift (push, SMS)</li>
              <li><b className="ez-mono">5 min</b> · page secondary if not acknowledged</li>
              <li><b className="ez-mono">15 min</b> · page Arif Sarkar and post in #engineering</li>
            </ol>
            <div className="divider" />
            <div className="row between small"><span>SEV-1 pages primary and secondary together</span><Switch on /></div>
          </Panel>
          <Panel pad={false} title="Overrides">
            {overrides.length === 0 ? <Empty icon={Users} title="No overrides">Everyone covers their own shifts this week.</Empty> : overrides.map((o) => (
              <div key={o.id} className="inc-row">
                <Avatar name={o.who} size={24} />
                <div className="grow"><div className="small"><b>{o.who}</b> covers {o.for}</div><div className="ez-meta"><span className="ez-mono">{o.when}</span> · {o.why}</div></div>
                <Button size="sm" variant="ghost" onClick={() => setOverrides(overrides.filter((x) => x.id !== o.id))}>Remove</Button>
              </div>
            ))}
          </Panel>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Add override" width={480}
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={f.who === f.for} onClick={() => { setOverrides([...overrides.filter((o) => o.when !== `${f.day} Nov · ${f.shift}`), { id: Date.now(), who: f.who, for: f.for, when: `${f.day} Nov · ${f.shift}`, why: f.why || 'Swap' }]); setOpen(false); flash(`${f.who} covers ${f.day} Nov, ${f.shift}`) }}>Add override</Button></>}>
        <div className="stack">
          <div className="grid g2">
            <Field label="Who covers"><Select options={['Kai Chen', 'Lena Kraus', 'Mina Roy', 'Omar Faruk']} value={f.who} onChange={(e) => setF({ ...f, who: e.target.value })} /></Field>
            <Field label="Instead of"><Select options={['Lena Kraus', 'Kai Chen', 'Mina Roy', 'Omar Faruk']} value={f.for} onChange={(e) => setF({ ...f, for: e.target.value })} /></Field>
          </div>
          <div className="grid g2">
            <Field label="Day"><Select options={DAYS.slice(1)} value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} /></Field>
            <Field label="Shift"><select className="select" value={f.shift} onChange={(e) => setF({ ...f, shift: e.target.value })}>{SHIFTS.map((s) => <option key={s.id} value={s.name}>{s.name} · {s.hours}</option>)}</select></Field>
          </div>
          <Field label="Reason"><Input placeholder="Optional" value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} /></Field>
          {f.who === f.for && <div className="xs bad">Pick two different people.</div>}
        </div>
      </Modal>
    </div>
  )
}

/* ---------------- Status page components ---------------- */

function Components() {
  const [comps, setComps] = useState(COMPS)
  const [preview, setPreview] = useState(false)
  const [adding, setAdding] = useState(false)
  const [nc, setNc] = useState({ name: '', group: 'Acme CRM' })
  const [flash, flashNode] = useFlash()
  const groups = [...new Set(comps.map((c) => c.group))]
  const allOk = comps.every((c) => c.status === 'Operational')
  return (
    <div>
      <PageHeader title="Status page components" subtitle={<>status.acme.com · <span className="ez-mono">1,284</span> subscribers</>}
        actions={<><Button icon={ExternalLink} onClick={() => setPreview(true)}>View status page</Button><Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add component</Button></>} />
      <Alert tone={allOk ? 'success' : 'warning'} className="inc-alert">
        <b>{allOk ? 'All systems operational' : 'Some systems are affected'}</b> <span className="muted">· {allOk ? 'Shown at the top of the status page' : <>Webhooks · linked to <span className="ez-mono">INC-263</span></>}</span>
      </Alert>
      <div className="stack">
        {groups.map((g) => (
          <Panel key={g} pad={false} title={g}>
            {comps.filter((c) => c.group === g).map((c) => (
              <div key={c.id} className="inc-comp">
                <div className="inc-comp-name">
                  <b>{c.name}</b>
                  <div className="ez-meta"><span className="ez-mono">{c.uptime}%</span> uptime · 90 days</div>
                </div>
                <Uptime bad={c.bad} today />
                <select className={cx('select inc-status', COMP_TONE[c.status])} value={c.status}
                  onChange={(e) => { setComps(comps.map((x) => (x.id === c.id ? { ...x, status: e.target.value } : x))); flash(`${c.name}: ${e.target.value}. Shown on status.acme.com now.`) }}>
                  {COMP_STATUS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            ))}
          </Panel>
        ))}
      </div>
      <div className="row xs muted inc-legend">
        <span className="row"><span className="inc-key" />No downtime</span>
        <span className="row"><span className="inc-key warn" />Degraded</span>
        <span className="row"><span className="inc-key bad" />Outage</span>
      </div>
      <StatusPreview open={preview} onClose={() => setPreview(false)} comps={comps} />
      <Modal open={adding} onClose={() => setAdding(false)} title="Add component" width={440}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!nc.name.trim()} onClick={() => {
          setComps([...comps, { id: 'c' + Date.now(), group: nc.group, name: nc.name.trim(), status: 'Operational', uptime: '100.0', bad: [] }])
          setAdding(false); flash(`${nc.name.trim()} added to the status page`); setNc({ name: '', group: nc.group })
        }}>Add</Button></>}>
        <div className="stack">
          <Field label="Name"><Input value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} placeholder="e.g. Payouts" /></Field>
          <Field label="Group"><Select options={['Acme CRM', 'Acme Pay', 'Shared']} value={nc.group} onChange={(e) => setNc({ ...nc, group: e.target.value })} /></Field>
          <div className="xs muted">Uptime starts counting from today. Link a monitor in Integrations to update it automatically.</div>
        </div>
      </Modal>
      {flashNode}
    </div>
  )
}

/* ---------------- Maintenance ---------------- */
const MAINT = [
  { id: 'm1', title: 'Acme Pay database upgrade', when: 'Sat 21 Nov · 02:00–03:00 UTC', comps: ['Payments API', 'Checkout'], status: 'Scheduled', notify: '24h and 1h before', by: 'Kai Chen' },
  { id: 'm2', title: 'Search index rebuild', when: 'Tue 1 Dec · 22:00–23:30 UTC', comps: ['Web app'], status: 'Scheduled', notify: '24h before', by: 'Lena Kraus' },
  { id: 'm3', title: 'Email provider migration', when: 'Sun 8 Nov · 01:00–02:10 UTC', comps: ['Email notifications'], status: 'Completed', notify: 'Sent', by: 'Kai Chen' },
  { id: 'm4', title: 'Chat widget CDN switch', when: 'Sat 24 Oct · 03:00–03:20 UTC', comps: ['Chat widget'], status: 'Completed', notify: 'Sent', by: 'Lena Kraus' },
]

function Maintenance() {
  const [items, setItems] = useState(MAINT)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [m, setM] = useState({ date: '2026-11-28', from: '02:00', to: '03:00', comp: `${COMPS[0].group} · ${COMPS[0].name}` })
  const [flash, flashNode] = useFlash()
  const add = () => {
    const d = new Date(`${m.date}T00:00`)
    const when = `${isNaN(d) ? m.date : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · ${m.from}–${m.to} UTC`
    setItems([{ id: `n${Date.now()}`, title: title || 'Scheduled maintenance', when, comps: [m.comp.split(' · ')[1]], status: 'Scheduled', notify: '24h and 1h before', by: 'Rafi Hasan' }, ...items])
    setTitle(''); setOpen(false); flash(`Maintenance scheduled for ${when}. Subscribers will be emailed.`)
  }
  const section = (status) => items.filter((m) => m.status === status)
  return (
    <div>
      <PageHeader title="Maintenance" subtitle="Planned work shown on status.acme.com and announced to subscribers"
        actions={<Button variant="primary" icon={CalendarClock} onClick={() => setOpen(true)}>Schedule maintenance</Button>} />
      <div className="stack inc-stack">
      {['Scheduled', 'Completed'].map((st) => (
        <Panel key={st} pad={false} title={st === 'Scheduled' ? 'Upcoming' : 'Completed'}>
          {section(st).map((m) => (
            <div key={m.id} className="inc-row inc-maint">
              <div className="inc-date"><CalendarClock strokeWidth={1.8} size={16} aria-hidden="true" /></div>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="ez-row-title">{m.title}</div>
                <div className="ez-meta"><span className="ez-mono">{m.when}</span> · by {m.by}</div>
                <div className="ez-meta">{m.comps.join(', ')}</div>
              </div>
              <div className="inc-maint-side">
                <Chip tone={st === 'Scheduled' ? 'info' : 'ok'}>{m.status}</Chip>
                <div className="ez-meta">Notify: {m.notify}</div>
              </div>
              {st === 'Scheduled' && <Button size="sm" variant="ghost" onClick={() => { setItems(items.filter((x) => x.id !== m.id)); flash(`"${m.title}" cancelled. Subscribers were told.`) }}>Cancel</Button>}
            </div>
          ))}
          {section(st).length === 0 && <Empty icon={CalendarClock} title="Nothing scheduled">Planned work shows here once it is scheduled.</Empty>}
        </Panel>
      ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Schedule maintenance" width={540}
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={add}>Schedule</Button></>}>
        <div className="stack">
          <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Reports database upgrade" /></Field>
          <div className="grid g3">
            <Field label="Date"><Input type="date" min="2026-11-17" value={m.date} onChange={(e) => setM({ ...m, date: e.target.value })} /></Field>
            <Field label="Start (UTC)"><Input type="time" value={m.from} onChange={(e) => setM({ ...m, from: e.target.value })} /></Field>
            <Field label="End (UTC)"><Input type="time" value={m.to} onChange={(e) => setM({ ...m, to: e.target.value })} /></Field>
          </div>
          <Field label="Components"><Select options={COMPS.map((c) => `${c.group} · ${c.name}`)} value={m.comp} onChange={(e) => setM({ ...m, comp: e.target.value })} /></Field>
          <Field label="Message to customers"><Textarea rows={3} defaultValue="We will upgrade our infrastructure during this window. Short interruptions are possible." /></Field>
          <div className="row between small"><span className="row"><Users strokeWidth={1.8} size={14} className="faint" aria-hidden="true" />Email subscribers 24h and 1h before</span><Switch on /></div>
          <div className="row between small"><span>Show banner in the chat widget during the window</span><Switch on /></div>
          <div className="row between small"><span>Set components to Under maintenance automatically</span><Switch on /></div>
        </div>
      </Modal>
      {flashNode}
    </div>
  )
}
