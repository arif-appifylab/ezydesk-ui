import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Building2, Globe, Ticket, FolderKanban, CalendarClock, Video } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, AvatarStack, Table, Input, Select, Segmented, Drawer, Field, KpiRow, Modal, Empty, Alert,
} from '../../components/ui'
import { PRODUCTS, TEAM } from '../../data/mock'
import { COMPANIES, DEALS, PIPELINES, CONTACTS, money } from './data'
import { StatusChip, MiniStats } from './Contacts'
import { contactHref, dealHref, recordingHref } from './links'
import { RECORDINGS } from '../calendar/data'
import { useFlash } from './flash'

const HEALTH = { good: ['Healthy', 'ok'], watch: ['Watch', 'warn'], risk: ['At risk', 'bad'], new: ['New', 'info'] }
const OWNERS = TEAM.filter((t) => ['Sales', 'Support', 'Management'].includes(t.team)).map((t) => t.name)

export function Companies() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [companies, setCompanies] = useState(COMPANIES)
  const [q, setQ] = useState('')
  const [health, setHealth] = useState('all')
  const [adding, setAdding] = useState(false)
  const [flash, flashNode] = useFlash()
  const open = params.get('id')
  const setOpen = (id) => setParams(id ? { id } : {})
  const rows = companies.filter((c) => (health === 'all' || c.health === health) && `${c.name} ${c.domain}`.toLowerCase().includes(q.toLowerCase()))
  const columns = [
    { key: 'name', label: 'Company', render: (c) => (
      <div className="row"><span className="crm-co-logo"><Building2 strokeWidth={1.8} aria-hidden="true" /></span><div><div className="strong">{c.name}</div><div className="xs muted">{c.domain}</div></div></div>
    ) },
    { key: 'status', label: 'Status', render: (c) => <span className="small">{c.status}</span> },
    { key: 'health', label: 'Health', render: (c) => <Chip tone={HEALTH[c.health][1]}>{HEALTH[c.health][0]}</Chip> },
    { key: 'contacts', label: 'Contacts', render: (c) => <span className="row" style={{ gap: 6 }}><AvatarStack names={c.contacts} size={24} /><span className="xs muted ez-mono">{c.contacts.length}</span></span> },
    { key: 'tickets', label: 'Open requests', align: 'right', render: (c) => <span className={`ez-mono small ${c.tickets > 2 ? 'bad' : c.tickets ? '' : 'muted'}`}>{c.tickets}</span> },
    { key: 'owner', label: 'Owner', render: (c) => <span className="row" style={{ gap: 6 }}><Avatar name={c.owner} size={24} /><span className="small">{c.owner.split(' ')[0]}</span></span> },
    { key: 'country', label: 'Country', render: (c) => <span className="small">{c.country}</span> },
  ]
  const co = companies.find((c) => c.id === open)
  return (
    <>
      <PageHeader title="Companies" subtitle="Accounts grouped from contacts by email domain." actions={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add company</Button>} />
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="crm-toolbar-search"><Input icon={Search} placeholder="Search companies" aria-label="Search companies" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Segmented size="sm" value={health} onChange={setHealth} items={[{ id: 'all', label: 'All' }, { id: 'good', label: 'Healthy' }, { id: 'watch', label: 'Watch' }, { id: 'risk', label: 'At risk' }, { id: 'new', label: 'New' }]} />
          <span className="crm-table-count">{rows.length} of {companies.length}</span>
        </div>
        {rows.length ? <Table columns={columns} rows={rows} onRowClick={(r) => setOpen(r.id)} /> : <Empty icon={Building2} title="No companies match">Try another search or health filter.</Empty>}
      </div>

      <Drawer open={!!co} onClose={() => setOpen(null)} title={co?.name}>
        {co && (
          <div className="stack">
            <div className="row"><span className="crm-co-logo crm-co-logo--lg"><Building2 strokeWidth={1.8} aria-hidden="true" /></span>
              <div><b className="strong">{co.name}</b><div className="small muted row" style={{ gap: 4 }}><Globe size={14} strokeWidth={1.8} aria-hidden="true" />{co.domain} · <span className="ez-mono">{co.employees}</span> employees</div></div>
              <span className="grow" /><Chip tone={HEALTH[co.health][1]}>{HEALTH[co.health][0]}</Chip>
            </div>
            <MiniStats items={[
              { label: 'Open requests', value: co.tickets },
              { label: 'Open deals', value: DEALS.filter((d) => d.company === co.name && !['won', 'lost'].includes(d.stage)).length },
              { label: 'Owner', value: co.owner, text: true },
            ]} />
            <div>
              <div className="crm-sub ez-overline">Contacts</div>
              {co.contacts.length === 0 && <div className="small muted">No contacts yet. Contacts with an @{co.domain} email are added automatically.</div>}
              {co.contacts.map((n) => {
                const c = CONTACTS.find((x) => x.name === n)
                return (
                  <div key={n} className="row between crm-line">
                    <span className="row"><Avatar name={n} size={24} /><span><button className="crm-link small strong" onClick={() => navigate(contactHref(n))}>{n}</button><div className="xs muted">{c?.role}</div></span></span>
                    <span className="row" style={{ gap: 4 }}>{c && Object.entries(c.products).map(([pid, st]) => <StatusChip key={pid} st={st} />)}</span>
                  </div>
                )
              })}
            </div>
            <div>
              <div className="crm-sub ez-overline">Deals</div>
              {DEALS.filter((d) => d.company === co.name).map((d) => (
                <div key={d.id} className="row between crm-line"><button className="crm-link small" onClick={() => navigate(dealHref(d.id))}>{d.name}</button><span className="row"><Chip>{PIPELINES[d.pipeline].stages.find((s) => s.id === d.stage).label}</Chip><span className="small ez-mono">{money(d.value)}</span></span></div>
              ))}
              {!DEALS.some((d) => d.company === co.name) && <div className="small muted">No deals.</div>}
            </div>
          </div>
        )}
      </Drawer>

      <AddCompany open={adding} onClose={() => setAdding(false)}
        onSave={(c) => { setCompanies((cs) => [c, ...cs]); setAdding(false); flash(`${c.name} added`) }} />
      {flashNode}
    </>
  )
}

function AddCompany({ open, onClose, onSave }) {
  const [f, setF] = useState({ name: '', domain: '', owner: 'Sara Ali', country: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    onSave({ id: 'co' + Date.now(), name: f.name.trim() || 'New company', domain: f.domain.trim() || '—', contacts: [], health: 'new', status: 'Lead', tickets: 0, owner: f.owner, country: f.country || '—', employees: '—' })
    setF({ name: '', domain: '', owner: 'Sara Ali', country: '' })
  }
  return (
    <Modal open={open} onClose={onClose} title="Add company" width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!f.name.trim()} onClick={save}>Add company</Button></>}>
      <div className="stack">
        <Field label="Name"><Input value={f.name} onChange={set('name')} placeholder="e.g. Brightway" /></Field>
        <Field label="Domain" hint="Contacts with this email domain are grouped under the company"><Input value={f.domain} onChange={set('domain')} placeholder="brightway.com" /></Field>
        <div className="grid g2">
          <Field label="Owner"><Select options={OWNERS} value={f.owner} onChange={set('owner')} /></Field>
          <Field label="Country"><Input value={f.country} onChange={set('country')} /></Field>
        </div>
      </div>
    </Modal>
  )
}

/* ---------------- Deals pipeline ---------------- */

export function Deals() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const open = params.get('id')
  const setOpen = (id) => setParams(id ? { id } : {})
  const [deals, setDeals] = useState(DEALS)
  const [pipeline, setPipeline] = useState(() => DEALS.find((d) => d.id === open)?.pipeline || 'new-business')
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)
  const [lostAsk, setLostAsk] = useState(null)
  const [newOpen, setNewOpen] = useState(false)
  const [flash, flashNode] = useFlash()

  const P = PIPELINES[pipeline]
  const inPipe = deals.filter((d) => d.pipeline === pipeline)
  const openDeals = inPipe.filter((d) => !['won', 'lost'].includes(d.stage))
  const prob = (d) => PIPELINES[d.pipeline].stages.find((s) => s.id === d.stage).prob
  const pipeValue = openDeals.reduce((a, d) => a + d.value, 0)
  const forecast = openDeals.reduce((a, d) => a + (d.value * prob(d)) / 100, 0)
  const won = inPipe.filter((d) => d.stage === 'won').reduce((a, d) => a + d.value, 0)

  const patch = (id, p) => setDeals((ds) => ds.map((d) => (d.id === id ? { ...d, ...p } : d)))
  const move = (id, stage) => {
    const d = deals.find((x) => x.id === id)
    if (!d || d.stage === stage) return
    if (stage === 'lost') { setLostAsk({ id }); return }
    if (stage === 'won') {
      const project = d.project || `${d.company} onboarding`
      patch(id, { stage, project, reason: undefined })
      flash(`Won. Project "${project}" and its board were created`)
      return
    }
    patch(id, { stage, reason: undefined })
    flash(`${d.name} moved to ${PIPELINES[d.pipeline].stages.find((s) => s.id === stage).label}`)
  }
  const deal = deals.find((d) => d.id === open)
  const rec = deal && RECORDINGS.find((r) => r.deal === deal.name)

  return (
    <div className="crm-fill">
      <PageHeader title="Deals" subtitle="Drag a deal to change its stage. Won deals create a delivery project."
        actions={<><Segmented value={pipeline} onChange={setPipeline} items={Object.entries(PIPELINES).map(([id, p]) => ({ id, label: p.label }))} /><Button variant="primary" icon={Plus} onClick={() => setNewOpen(true)}>New deal</Button></>} />
      <KpiRow items={[
        { label: 'Open pipeline', value: money(pipeValue), delta: `${openDeals.length} deals` },
        { label: 'Weighted forecast', value: money(Math.round(forecast)), delta: 'By stage probability' },
        { label: 'Won this month', value: money(won), delta: '+18% vs Oct', trend: 'up' },
        { label: 'Win rate (90 days)', value: '34%', delta: '−2 pts', trend: 'down' },
      ]} />

      <div className="crm-board">
        {P.stages.map((s) => {
          const items = inPipe.filter((d) => d.stage === s.id)
          return (
            <div key={s.id} className={`crm-col ${over === s.id ? 'over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setOver(s.id) }} onDragLeave={() => setOver(null)}
              onDrop={() => { if (drag) move(drag, s.id); setDrag(null); setOver(null) }}>
              <div className="crm-col-head">
                <b className="small strong">{s.label}</b><span className="xs muted ez-mono">{s.prob}%</span>
                <span className="grow" /><span className="xs muted ez-mono">{money(items.reduce((a, d) => a + d.value, 0))}</span>
              </div>
              <div className="crm-col-body">
                {items.length === 0 && <div className="xs muted" style={{ padding: 'var(--space-1-5) var(--space-1)' }}>Drop a deal here</div>}
                {items.map((d) => (
                  <div key={d.id} className="crm-deal" draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', d.id); setDrag(d.id) }} onDragEnd={() => setDrag(null)} onClick={() => setOpen(d.id)}>
                    <div className="small strong">{d.name}</div>
                    <div className="row between" style={{ marginTop: 'var(--space-1-5)' }}>
                      <span className="small ez-mono">{money(d.value)}</span>
                      <Avatar name={d.owner} size={24} />
                    </div>
                    <div className="xs muted" style={{ marginTop: 'var(--space-1)' }}>{d.contact} · {d.product}</div>
                    {d.next && <div className="xs muted row" style={{ marginTop: 'var(--space-1-5)', gap: 4 }}><CalendarClock size={14} strokeWidth={1.8} aria-hidden="true" />{d.next}</div>}
                    {d.stage === 'won' && d.project && <div className="xs ok row" style={{ marginTop: 'var(--space-1-5)', gap: 4 }}><FolderKanban size={14} strokeWidth={1.8} aria-hidden="true" />Project: {d.project}</div>}
                    {d.stage === 'lost' && d.reason && <div className="xs bad" style={{ marginTop: 'var(--space-1-5)' }}>{d.reason}</div>}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <Drawer open={!!deal} onClose={() => setOpen(null)} title={deal?.name}
        footer={deal && !['won', 'lost'].includes(deal.stage) && <><Button onClick={() => move(deal.id, 'lost')}>Mark lost</Button><Button variant="primary" onClick={() => move(deal.id, 'won')}>Mark won</Button></>}>
        {deal && (
          <div className="stack">
            <MiniStats items={[
              { label: 'Value', value: money(deal.value) },
              { label: 'Probability', value: `${prob(deal)}%` },
              { label: 'Close date', value: deal.close },
            ]} />
            <Field label="Stage">
              <select className="select" value={deal.stage} onChange={(e) => move(deal.id, e.target.value)}>
                {PIPELINES[deal.pipeline].stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </Field>
            <dl className="crm-props">
              <dt>Contact</dt><dd><button className="crm-link" onClick={() => navigate(contactHref(deal.contact))}>{deal.contact}</button></dd>
              <dt>Company</dt><dd>{COMPANIES.some((c) => c.name === deal.company) ? <button className="crm-link" onClick={() => navigate(`/crm/companies?id=${COMPANIES.find((c) => c.name === deal.company).id}`)}>{deal.company}</button> : deal.company}</dd>
              <dt>Product</dt><dd>{deal.product}</dd>
              <dt>Owner</dt><dd>{deal.owner}</dd>
              <dt>Next step</dt><dd>{deal.next || '—'}</dd>
              {deal.reason && <><dt>Loss reason</dt><dd>{deal.reason}</dd></>}
            </dl>
            {deal.stage === 'won' && (
              <Alert tone="success" icon={FolderKanban}>Project <b>{deal.project}</b> and board created. Deal and contact are linked on its cards.
                <div style={{ marginTop: 'var(--space-1-5)' }}><button className="crm-link" onClick={() => navigate('/projects/everything')}>Open in Projects</button></div></Alert>
            )}
            <div>
              <div className="crm-sub ez-overline">Activity</div>
              <div className="stack sm small">
                {rec && <div className="row"><span className="crm-date">{rec.date.split(' · ')[0]}</span><Video size={14} strokeWidth={1.8} aria-hidden="true" className="muted" /><button className="crm-link" onClick={() => navigate(recordingHref(rec.id))}>{rec.title} · AI notes</button></div>}
                <div className="row"><span className="crm-date">6 Nov</span>Stage changed by {deal.owner.split(' ')[0]}</div>
                <div className="row"><span className="crm-date">2 Nov</span><Ticket size={14} strokeWidth={1.8} aria-hidden="true" className="muted" />Deal created from chat</div>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <LostModal ask={lostAsk} onClose={() => setLostAsk(null)}
        onSave={(reason) => { patch(lostAsk.id, { stage: 'lost', reason }); setLostAsk(null); flash('Deal marked lost') }} />
      <NewDeal open={newOpen} pipeline={pipeline} onClose={() => setNewOpen(false)}
        onSave={(d) => { setDeals((ds) => [d, ...ds]); DEALS.unshift(d); setPipeline(d.pipeline); setNewOpen(false); flash(`Deal "${d.name}" created`) }} />
      {flashNode}
    </div>
  )
}

function NewDeal({ open, pipeline, onClose, onSave }) {
  const [f, setF] = useState({ contact: CONTACTS[0].name, product: PRODUCTS[0].name, value: '5000', stage: '', close: '31 Dec' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const stages = PIPELINES[pipeline].stages.filter((s) => !['won', 'lost'].includes(s.id))
  const c = CONTACTS.find((x) => x.name === f.contact)
  const company = c.company !== '—' ? c.company : c.name
  return (
    <Modal open={open} onClose={onClose} title={`New deal · ${PIPELINES[pipeline].label}`} width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onSave({
        id: 'd' + Date.now(), pipeline, stage: f.stage || stages[0].id, name: `${company} · ${f.product}`, company, contact: c.name, product: f.product,
        value: Number(f.value) || 0, owner: c.owner, close: f.close, next: 'Discovery call',
      })}>Create deal</Button></>}>
      <div className="stack">
        <Field label="Contact" hint="Company and owner come from the contact"><Select options={CONTACTS.map((x) => x.name)} value={f.contact} onChange={set('contact')} /></Field>
        <div className="grid g2">
          <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={f.product} onChange={set('product')} /></Field>
          <Field label="Stage">
            <select className="select" value={f.stage || stages[0].id} onChange={set('stage')}>{stages.map((s) => <option key={s.id} value={s.id}>{s.label} · {s.prob}%</option>)}</select>
          </Field>
          <Field label="Value (USD)"><Input type="number" value={f.value} onChange={set('value')} /></Field>
          <Field label="Expected close"><Input value={f.close} onChange={set('close')} /></Field>
        </div>
      </div>
    </Modal>
  )
}

function LostModal({ ask, onClose, onSave }) {
  const [reason, setReason] = useState('Went with competitor')
  return (
    <Modal open={!!ask} onClose={onClose} title="Mark deal as lost" width={420}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onSave(reason)}>Mark lost</Button></>}>
      <Field label="Loss reason"><Select value={reason} onChange={(e) => setReason(e.target.value)} options={['Went with competitor', 'No budget', 'No decision', 'Missing feature', 'Timing', 'Other']} /></Field>
    </Modal>
  )
}
