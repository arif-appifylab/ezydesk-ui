import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search, Upload, Plus, ArrowLeft, Mail, Video, MessageSquare, Ticket, Handshake, Tag, StickyNote,
  CalendarPlus, Phone, Building2, Globe, PlayCircle, FileText, Check, ChevronDown, Filter, X, Users,
  MessageCircle, Smartphone, MessagesSquare, Camera, ShoppingBag, ShoppingCart, Truck, ExternalLink,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Tabs, Table, Select, Input, Textarea, Field, Checkbox,
  Modal, Menu, MenuItem, MenuLabel, Progress, Empty, Alert,
} from '../../components/ui'
import { PRODUCTS, TEAM } from '../../data/mock'
import { CONTACTS, SEGMENTS, SEGMENT_FIELDS, STATUS, TIMELINE, genericTimeline, TASKS, DEALS, COMPANIES, PIPELINES, TEMPLATES, money } from './data'
import { threadFor, threadHref, requestsFor, requestHref, recordingHref, dealHref } from './links'
import { useFlash } from './flash'
import { EVENTS, MONTH_EVENTS, NOW, TODAY_DATE, dateOf, fmtDay, fmtH } from '../calendar/data'

// First meeting from now on with this person (calendar is the source of truth)
const upcomingMeeting = (name) => [...EVENTS, ...MONTH_EVENTS]
  .filter((e) => e.kind !== 'allday' && (e.contact === name || e.with?.includes(name)))
  .map((e) => ({ ...e, at: +dateOf(e) + e.start * 36e5 }))
  .filter((e) => e.at > +TODAY_DATE + NOW * 36e5)
  .sort((a, b) => a.at - b.at)[0]

/** Product name with its product dot (DESIGN: the dot is always paired with the name). */
export const ProductLabel = ({ p }) => (
  <span className={`ez-product ez-product--${p.id.replace('acme-', '')}`}><span className="ez-product__dot" />{p.name}</span>
)

/** Compact stat strip for cards and sheets. items: [{ label, value, text?, extra? }] (text: value is words, not a number) */
export const MiniStats = ({ items }) => (
  <div className="ez-stats crm-stats">
    {items.map((s) => (
      <div key={s.label} className="ez-stat-cell">
        <div className="ez-stat-cell__label"><span className="truncate">{s.label}</span></div>
        <div className="ez-stat-cell__value"><span className={s.text ? 'crm-stat-text' : 'ez-stat'}>{s.value}</span></div>
        {s.extra}
      </div>
    ))}
  </div>
)

export function StatusChip({ st }) {
  if (!st) return <span className="muted">—</span>
  const s = STATUS[st.s]
  return (
    <Chip tone={s.tone}>
      {s.label}{st.plan && ` · ${st.plan}`}{st.note && <span className="crm-chip-note">{st.note}</span>}
    </Chip>
  )
}

export const ScoreBar = ({ score }) => score == null ? <span className="muted">—</span> : (
  <div className="row" style={{ gap: 6 }}>
    <span className="crm-score" style={{ width: 22, textAlign: 'right' }}>{score}</span>
    <div style={{ width: 48 }}><Progress value={score} tone={score >= 70 ? 'ok' : score >= 50 ? 'warn' : undefined} /></div>
  </div>
)

export default function Contacts() {
  const [contacts, setContacts] = useState(CONTACTS)
  // ?id=c1 opens a record (links from Calendar, Deals, Companies, KB…); ?q= pre-fills the search
  // ?q=<email or name> (links from Inbox, Requests, Home) opens the record when exactly one contact matches,
  // otherwise it pre-fills the search so the list is filtered to it.
  const [params, setParams] = useSearchParams()
  const qParam = (params.get('q') || '').trim().toLowerCase()
  const qMatch = qParam ? contacts.filter((c) => c.email.toLowerCase() === qParam || c.name.toLowerCase() === qParam) : []
  const openId = params.get('id') || (qMatch.length === 1 ? qMatch[0].id : null)
  const setOpenId = (id) => setParams(id ? { id } : {})
  const [segment, setSegment] = useState('all')
  const [q, setQ] = useState(() => (qMatch.length === 1 ? '' : params.get('q') || ''))
  const [product, setProduct] = useState('All products')
  const [status, setStatus] = useState('Any status')
  const [owner, setOwner] = useState('Any owner')
  const [importOpen, setImportOpen] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [segOpen, setSegOpen] = useState(false)
  const [segments, setSegments] = useState(SEGMENTS)

  const rows = useMemo(() => contacts.filter((c) => {
    if (segment !== 'all' && !c.segment.includes(segment)) return false
    if (q && !`${c.name} ${c.email} ${c.company}`.toLowerCase().includes(q.toLowerCase())) return false
    const pid = PRODUCTS.find((p) => p.name === product)?.id
    if (pid && !c.products[pid]) return false
    if (status !== 'Any status') {
      const sts = pid ? [c.products[pid]] : Object.values(c.products)
      if (!sts.some((s) => s && STATUS[s.s].label === status)) return false
    }
    if (owner !== 'Any owner' && c.owner !== owner) return false
    return true
  }), [contacts, segment, q, product, status, owner])

  const open = contacts.find((c) => c.id === openId)
  const update = (id, fn) => setContacts((cs) => cs.map((c) => (c.id === id ? fn(c) : c)))

  if (open) return <ContactRecord key={open.id} c={open} onBack={() => setOpenId(null)} onUpdate={(fn) => update(open.id, fn)} />

  const columns = [
    { key: 'name', label: 'Contact', render: (c) => (
      <div className="row" style={{ minWidth: 180 }}>
        <Avatar name={c.name} size={32} />
        <div style={{ minWidth: 0 }}><div className="strong truncate">{c.name}</div><div className="xs muted truncate">{c.email}</div></div>
      </div>
    ) },
    { key: 'company', label: 'Company' },
    ...PRODUCTS.map((p) => ({ key: p.id, label: <ProductLabel p={p} />, render: (c) => <StatusChip st={c.products[p.id]} /> })),
    { key: 'owner', label: 'Owner', render: (c) => <span className="row" style={{ gap: 6 }}><Avatar name={c.owner} size={24} /><span className="small">{c.owner.split(' ')[0]}</span></span> },
    { key: 'score', label: 'Lead score', render: (c) => <ScoreBar score={c.score} /> },
    { key: 'last', label: 'Last activity', render: (c) => <span className="small muted">{c.last}</span> },
    { key: 'country', label: 'Country', render: (c) => <span className="small">{c.country}</span> },
  ]

  return (
    <>
      <PageHeader title="Contacts" subtitle="Email links chats, requests, meetings and deals to one person. Status is kept per product."
        actions={<><Button icon={Upload} onClick={() => setImportOpen(true)}>Import CSV</Button><Button variant="primary" icon={Plus} onClick={() => setNewOpen(true)}>Add contact</Button></>} />

      <div className="crm-list-layout">
        <nav className="crm-segments" aria-label="Segments">
          <div className="ez-overline">Segments</div>
          {segments.map((s) => (
            <button key={s.id} type="button" className="crm-seg" aria-current={segment === s.id ? 'true' : undefined} onClick={() => setSegment(s.id)}>
              <span className="truncate">{s.label}</span>
            </button>
          ))}
          <button type="button" className="crm-seg crm-seg--add" onClick={() => setSegOpen(true)}><Plus strokeWidth={1.8} aria-hidden="true" />New segment</button>
        </nav>

        <div className="ez-table-wrap" style={{ minWidth: 0 }}>
          <div className="ez-table-toolbar">
            <div className="crm-toolbar-search"><Input icon={Search} placeholder="Search name, email, company" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search contacts" /></div>
            <div className="crm-toolbar-sel"><Select options={['All products', ...PRODUCTS.map((p) => p.name)]} value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Product" /></div>
            <div className="crm-toolbar-sel"><Select options={['Any status', ...new Set(Object.values(STATUS).map((s) => s.label))]} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" /></div>
            <div className="crm-toolbar-sel"><Select options={['Any owner', ...TEAM.filter((t) => ['Sales', 'Support', 'Management'].includes(t.team)).map((t) => t.name)]} value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Owner" /></div>
            <span className="crm-table-count">{rows.length} of {contacts.length}</span>
          </div>
          {rows.length ? <Table columns={columns} rows={rows} onRowClick={(r) => setOpenId(r.id)} />
            : segments.find((s) => s.id === segment)?.count != null
              ? <Empty icon={Filter} title="Segment saved">Members are being calculated. This takes a minute for large lists.</Empty>
              : <Empty icon={Filter} title="No contacts match">Try another segment or clear the filters.</Empty>}
        </div>
      </div>

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
      <NewContactModal open={newOpen} onClose={() => setNewOpen(false)} onSave={(c) => { setContacts((cs) => [c, ...cs]); setNewOpen(false) }} />
      <SegmentModal open={segOpen} onClose={() => setSegOpen(false)} onSave={(s) => { setSegments((ss) => [...ss, s]); setSegOpen(false) }} />
    </>
  )
}

/* Segment builder: contact fields, SaaS user attributes & events, ecommerce data */
const OPS = {
  'Plan': [['is', 'is not'], 'Pro'],
  'Signup date': [['more than', 'less than'], '30 days ago'],
  'Last seen': [['more than', 'less than'], '14 days ago'],
  'Seats': [['greater than', 'less than'], '10'],
  'Event performed': [['at least once', 'at least 3 times', 'in last 7 days'], 'Exported report'],
  'Event not performed': [['ever', 'in last 14 days'], 'Connected mailbox'],
  'Orders count': [['greater than', 'equals', 'less than'], '2'],
  'Total spent': [['greater than', 'less than'], '$500'],
  'Last order date': [['within', 'more than'], '30 days'],
  'Abandoned cart': [['in last', 'not in last'], '7 days'],
  'Product purchased': [['includes', 'does not include'], 'Reader Pro'],
  'Lead score': [['greater than', 'less than'], '60'],
  'Channel used': [['includes', 'does not include'], 'WhatsApp'],
}
const opsFor = (f) => OPS[f] || [['is', 'is not'], '']

function SegmentModal({ open, onClose, onSave }) {
  const [name, setName] = useState('High-value repeat buyers')
  const [conds, setConds] = useState([{ id: 1, f: 'Total spent', op: 'greater than', v: '$500' }, { id: 2, f: 'Last order date', op: 'within', v: '30 days' }])
  const [match, setMatch] = useState('all')
  const set = (id, p) => setConds((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)))
  const count = Math.max(4, 214 - conds.length * 61)
  return (
    <Modal open={open} onClose={onClose} title="New segment" width={620}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onSave({ id: 'seg' + Date.now(), label: name || 'Untitled segment', count })}>Save segment</Button></>}>
      <div className="stack">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="row small">Contacts matching
          <select className="select crm-match" value={match} onChange={(e) => setMatch(e.target.value)}><option value="all">all</option><option value="any">any</option></select>
          of these conditions</div>
        <div className="stack sm">
          {conds.map((c) => (
            <div key={c.id} className="crm-cond">
              <select className="select" value={c.f} aria-label="Field" onChange={(e) => { const [ops, v] = opsFor(e.target.value); set(c.id, { f: e.target.value, op: ops[0], v }) }}>
                {SEGMENT_FIELDS.map((g) => <optgroup key={g.group} label={g.group}>{g.fields.map((f) => <option key={f}>{f}</option>)}</optgroup>)}
              </select>
              <Select options={opsFor(c.f)[0]} value={c.op} aria-label="Operator" onChange={(e) => set(c.id, { op: e.target.value })} />
              <Input value={c.v} aria-label="Value" onChange={(e) => set(c.id, { v: e.target.value })} />
              <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove condition" onClick={() => setConds((cs) => cs.filter((x) => x.id !== c.id))} />
            </div>
          ))}
          <div><Button size="sm" icon={Plus} onClick={() => setConds((cs) => [...cs, { id: Date.now(), f: 'Event performed', op: 'at least once', v: 'Exported report' }])}>Add condition</Button></div>
        </div>
        <div className="xs muted">User attributes and events come from the identify call in your app. Order data comes from the connected Shopify store.</div>
        <div className="small muted row" style={{ gap: 6 }}><Users size={14} strokeWidth={1.8} aria-hidden="true" />About <span className="ez-mono">{count}</span> contacts match · updates automatically</div>
      </div>
    </Modal>
  )
}

function ImportModal({ open, onClose }) {
  const [step, setStep] = useState(1)
  const close = () => { setStep(1); onClose() }
  const map = [['Full name', 'Name'], ['Email', 'Email'], ['Company', 'Company'], ['Country', 'Country'], ['Product', 'Product'], ['Status', 'Status (per product)'], ['Owner email', 'Owner']]
  return (
    <Modal open={open} onClose={close} title="Import contacts" width={560}
      footer={step === 1
        ? <><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={() => setStep(2)}>Continue</Button></>
        : step === 2 ? <><Button onClick={() => setStep(1)}>Back</Button><Button variant="primary" onClick={() => setStep(3)}>Import 214 contacts</Button></>
        : <Button variant="primary" onClick={close}>Done</Button>}>
      {step === 1 && (
        <div className="stack">
          <div className="crm-drop"><Upload strokeWidth={1.8} aria-hidden="true" /><b className="strong">contacts-export.csv</b><span className="small muted"><span className="ez-mono">214</span> rows · <span className="ez-mono">7</span> columns</span></div>
          <Field label="If the email already exists"><Select options={['Update existing contact', 'Skip row', 'Create duplicate']} /></Field>
          <Field label="Default product for rows without one"><Select options={PRODUCTS.map((p) => p.name)} /></Field>
        </div>
      )}
      {step === 2 && (
        <div className="stack sm">
          <div className="small muted" style={{ marginBottom: 4 }}>Match CSV columns to contact fields.</div>
          {map.map(([a, b]) => (
            <div key={a} className="crm-map-row"><span className="small strong">{a}</span><span className="muted" aria-hidden="true">→</span><Select options={[b, 'Custom field', 'Do not import']} /></div>
          ))}
        </div>
      )}
      {step === 3 && (
        <div className="stack sm">
          <div className="row"><Check className="ok" size={16} strokeWidth={1.8} aria-hidden="true" /><b className="strong">Import finished</b></div>
          <div className="small muted"><span className="ez-mono">186</span> created · <span className="ez-mono">25</span> updated · <span className="ez-mono">3</span> skipped (invalid email)</div>
          <div className="small muted">Contacts with an existing chat thread were linked to it by email.</div>
        </div>
      )}
    </Modal>
  )
}

function NewContactModal({ open, onClose, onSave }) {
  const [f, setF] = useState({ name: '', email: '', company: '', product: 'acme-crm', s: 'visitor', owner: 'Sara Ali' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => onSave({
    id: 'n' + Date.now(), name: f.name || 'New contact', email: f.email || '—', company: f.company || '—', country: '—', owner: f.owner, score: 10,
    products: { [f.product]: { s: f.s } }, last: 'Created just now', segment: [], phone: '—', role: '—', source: 'Manual', created: '17 Nov 2026', seats: '—',
  })
  return (
    <Modal open={open} onClose={onClose} title="Add contact"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Add contact</Button></>}>
      <div className="stack">
        <div className="grid g2">
          <Field label="Full name"><Input value={f.name} onChange={set('name')} placeholder="Jane Doe" /></Field>
          <Field label="Email" hint="Links chats and emails to this contact"><Input value={f.email} onChange={set('email')} placeholder="jane@company.com" /></Field>
        </div>
        <Field label="Company"><Input value={f.company} onChange={set('company')} /></Field>
        <div className="grid g3">
          <Field label="Product">
            <select className="select" value={f.product} onChange={set('product')}>{PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </Field>
          <Field label="Status">
            <select className="select" value={f.s} onChange={set('s')}>{Object.entries(STATUS).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}</select>
          </Field>
          <Field label="Owner"><Select options={['Sara Ali', 'Rafi Hasan', 'Tanvir Ahmed', 'Arif Sarkar']} value={f.owner} onChange={set('owner')} /></Field>
        </div>
      </div>
    </Modal>
  )
}

/* ---------------- Contact record ---------------- */

const KIND = {
  chat: { icon: MessageSquare, label: 'Chats' },
  email: { icon: Mail, label: 'Emails' },
  meeting: { icon: Video, label: 'Meetings' },
  request: { icon: Ticket, label: 'Requests' },
  deal: { icon: Handshake, label: 'Deals' },
  tag: { icon: Tag, label: 'Status' },
  note: { icon: StickyNote, label: 'Notes' },
}

function ContactRecord({ c, onBack, onUpdate }) {
  const navigate = useNavigate()
  const [timeline, setTimeline] = useState(TIMELINE[c.id] || genericTimeline(c))
  const [kind, setKind] = useState('all')
  const [note, setNote] = useState('')
  const [tasks, setTasks] = useState(TASKS.filter((t) => t.contact === c.id))
  const [newTask, setNewTask] = useState('')
  const [deals, setDeals] = useState(() => DEALS.filter((d) => d.contact === c.name))
  const [emailOpen, setEmailOpen] = useState(false)
  const [dealOpen, setDealOpen] = useState(false)
  const [flash, flashNode] = useFlash()
  const company = COMPANIES.find((co) => co.name === c.company)
  const thread = threadFor(c)
  const requests = requestsFor(c)
  const first = c.name.split(' ')[0]
  const next = upcomingMeeting(c.name)
  const log = (item) => setTimeline((t) => [{ id: 'x' + Date.now(), when: 'Just now', who: 'Rafi Hasan', ...item }, ...t])

  const sendBookingLink = (type) => {
    log({ kind: 'email', title: `Booking link sent · ${type}`, body: `acme.ezydesk.com/book/${type === 'Product demo' ? 'demo' : 'support'} · sent from rafi@acme.com` })
    flash(`${type} booking link emailed to ${c.email}`)
  }
  const openTarget = (t) => {
    if (t.rec) return navigate(recordingHref(t.rec))
    if (t.req) return navigate(requestHref(t.req))
    if (t.deal) return navigate(dealHref(t.deal))
    if (t.thread && thread) return navigate(threadHref(thread))
    return null
  }
  const linkLabel = (t) => (t.rec ? null : t.req ? 'Open request' : t.deal ? 'Open deal' : t.thread && thread ? 'Open thread' : null)

  const shown = kind === 'all' ? timeline : timeline.filter((t) => t.kind === kind)

  const addNote = () => {
    if (!note.trim()) return
    setTimeline([{ id: 'n' + Date.now(), kind: 'note', when: 'Just now', title: 'Note', body: note, who: 'Rafi Hasan' }, ...timeline])
    setNote('')
  }
  const setStatus = (pid, s) => {
    onUpdate((x) => ({ ...x, products: { ...x.products, [pid]: { ...(x.products[pid] || {}), s } } }))
    const pname = PRODUCTS.find((p) => p.id === pid).name
    setTimeline((t) => [{ id: 's' + Date.now(), kind: 'tag', when: 'Just now', title: `Status changed on ${pname}`, body: `${STATUS[c.products[pid]?.s]?.label || 'None'} → ${STATUS[s].label}`, who: 'Rafi Hasan' }, ...t])
  }

  return (
    <>
      <div className="row" style={{ marginBottom: 'var(--space-3)' }}>
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={onBack}>Contacts</Button>
      </div>

      <div className="crm-record-head">
        <Avatar name={c.name} size={44} />
        <div className="grow">
          <h1 className="ez-page-title">{c.name}</h1>
          <div className="muted small">{[c.role, c.company, c.email].filter((x) => x && x !== '—').join(' · ')}</div>
        </div>
        <div className="row wrap">
          <Button icon={Mail} onClick={() => setEmailOpen(true)}>Email</Button>
          <Button icon={MessageSquare} disabled={!thread} title={thread ? undefined : 'No chat thread yet'} onClick={() => navigate(threadHref(thread))}>Open chat</Button>
          <Menu align="right" width={240} trigger={<Button icon={CalendarPlus}>Meeting <ChevronDown size={16} strokeWidth={1.8} aria-hidden="true" /></Button>}>
            <MenuLabel>Send booking link</MenuLabel>
            <MenuItem icon={CalendarPlus} onClick={() => sendBookingLink('Product demo')}>Product demo · 45 min</MenuItem>
            <MenuItem icon={CalendarPlus} onClick={() => sendBookingLink('Support call')}>Support call · 30 min</MenuItem>
            <MenuLabel>Meet now or later</MenuLabel>
            <MenuItem icon={Video} onClick={() => navigate('/meeting/room')}>Start EzyDesk meeting now</MenuItem>
            <MenuItem icon={Video} onClick={() => navigate(`/calendar/week?new=1&with=${encodeURIComponent(c.name)}&where=meet`)}>Schedule with Google Meet</MenuItem>
          </Menu>
          <Button variant="primary" icon={Plus} onClick={() => setDealOpen(true)}>Create deal</Button>
        </div>
      </div>

      <div className="crm-record">
        {/* Left: properties */}
        <div className="stack">
          <Panel title="Status by product">
            <div className="stack sm">
              {PRODUCTS.map((p) => (
                <div key={p.id} className="row between">
                  <ProductLabel p={p} />
                  <Menu align="right" width={180} trigger={<button type="button" className="crm-chip-btn" aria-label={`Status on ${p.name}`}><StatusChip st={c.products[p.id]} /><ChevronDown size={12} strokeWidth={1.8} aria-hidden="true" /></button>}>
                    <MenuLabel>Set status</MenuLabel>
                    {Object.entries(STATUS).map(([id, s]) => (
                      <MenuItem key={id} onClick={() => setStatus(p.id, id)} right={c.products[p.id]?.s === id ? <Check size={16} strokeWidth={1.8} aria-hidden="true" /> : null}>{s.label}</MenuItem>
                    ))}
                  </Menu>
                </div>
              ))}
            </div>
            <div className="xs muted" style={{ marginTop: 'var(--space-2-5)' }}>Status decides the inbox section, routing and sidebar for this person's chats.</div>
          </Panel>

          <Panel title="About">
            <dl className="crm-props">
              <dt>Owner</dt><dd><span className="row" style={{ gap: 6 }}><Avatar name={c.owner} size={24} />{c.owner}</span></dd>
              <dt>Company</dt><dd>{c.company}</dd>
              <dt>Country</dt><dd>{c.country}</dd>
              <dt>Phone</dt><dd className="ez-mono">{c.phone}</dd>
              <dt>Lead score</dt><dd><ScoreBar score={c.score} /></dd>
              <dt>Source</dt><dd>{c.source}</dd>
              <dt>Created</dt><dd className="ez-mono">{c.created}</dd>
            </dl>
            <div className="divider" />
            <div className="ez-overline" style={{ marginBottom: 'var(--space-2)' }}>Custom fields</div>
            <dl className="crm-props">
              <dt>Seats</dt><dd className="ez-mono">{c.seats}</dd>
              <dt>Use case</dt><dd>{c.id === 'c1' ? 'Sales pipeline + support' : '—'}</dd>
              <dt>Timezone</dt><dd className="ez-mono">{c.country === 'India' ? 'GMT+5:30' : '—'}</dd>
            </dl>
            {c.attrs && (
              <>
                <div className="divider" />
                <div className="ez-overline" style={{ marginBottom: 'var(--space-2)' }}>User attributes · from your app</div>
                <dl className="crm-props">
                  <dt>Plan</dt><dd>{c.attrs.plan}</dd>
                  <dt>Signed up</dt><dd className="ez-mono">{c.attrs.signup}</dd>
                  <dt>Last seen</dt><dd className="ez-mono">{c.attrs.seen}</dd>
                  <dt>Events</dt><dd>{c.attrs.events.length ? c.attrs.events.join(', ') : <span className="muted">None in 30 days</span>}</dd>
                </dl>
              </>
            )}
          </Panel>
        </div>

        {/* Center: timeline */}
        <div style={{ minWidth: 0 }}>
          <Panel pad={false}>
            <div className="crm-composer">
              <Textarea rows={2} placeholder={`Add a note about ${c.name.split(' ')[0]}…`} value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 60 }} />
              <div className="row between" style={{ marginTop: 'var(--space-2)' }}>
                <span className="xs muted">Notes are internal. Agents also see them in the chat thread.</span>
                <Button size="sm" variant="primary" onClick={addNote} disabled={!note.trim()}>Save note</Button>
              </div>
            </div>
            <div className="crm-tl-tabs">
              <Tabs value={kind} onChange={setKind} items={[{ id: 'all', label: 'All activity' }, ...['chat', 'email', 'meeting', 'request', 'deal', 'note'].map((k) => ({ id: k, label: KIND[k].label }))]} />
            </div>
            <div className="crm-timeline">
              {shown.length === 0 && <Empty title="Nothing here yet" />}
              {shown.map((t) => {
                const K = KIND[t.kind].icon
                return (
                  <div key={t.id} className="crm-tl-item">
                    <span className={`crm-tl-icon crm-k-${t.kind}`}><K strokeWidth={1.8} aria-hidden="true" /></span>
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="row between" style={{ alignItems: 'flex-start' }}>
                        <b className="small strong">{t.title}</b>
                        <span className="ez-row__time">{t.when}</span>
                      </div>
                      <div className={`small ${t.kind === 'note' ? 'crm-note' : 'muted'}`} style={{ marginTop: 'var(--space-1)', whiteSpace: 'pre-wrap' }}>{t.body}</div>
                      {t.rec && (
                        <div className="row wrap" style={{ marginTop: 'var(--space-2)' }}>
                          <Button size="sm" icon={PlayCircle} onClick={() => navigate(recordingHref(t.rec))}>Recording</Button>
                          <Button size="sm" variant="ghost" icon={FileText} onClick={() => navigate(`${recordingHref(t.rec)}&tab=transcript`)}>Transcript</Button>
                          <span className="xs muted">AI summary saved</span>
                        </div>
                      )}
                      {linkLabel(t) && <button className="crm-link xs" style={{ marginTop: 'var(--space-1-5)' }} onClick={() => openTarget(t)}>{linkLabel(t)}</button>}
                      <div className="xs muted" style={{ marginTop: 'var(--space-1)' }}>{t.who}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>

        {/* Right: deals, company, tasks */}
        <div className="stack crm-record-side">
          {c.orders && <OrdersPanel o={c.orders} />}

          <Panel title="Deals">
            {deals.length === 0 ? <div className="small muted">No deals yet.</div> : (
              <div className="stack sm">
                {deals.map((d) => {
                  const st = PIPELINES[d.pipeline].stages.find((s) => s.id === d.stage)
                  return (
                    <div key={d.id} className="crm-mini-card clickable" role="link" tabIndex={0} onClick={() => navigate(dealHref(d.id))} onKeyDown={(e) => e.key === 'Enter' && navigate(dealHref(d.id))}>
                      <div className="row between"><b className="small strong truncate">{d.name}</b><span className="small ez-mono">{money(d.value)}</span></div>
                      <div className="row between" style={{ marginTop: 'var(--space-1)' }}>
                        <Chip tone={d.stage === 'won' ? 'ok' : d.stage === 'lost' ? 'bad' : 'acc'}>{st.label}</Chip>
                        <span className="xs muted">Close <span className="ez-mono">{d.close}</span></span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Panel>

          {company && (
            <Panel title="Company" actions={<button className="crm-link xs" onClick={() => navigate(`/crm/companies?id=${company.id}`)}>Open</button>}>
              <div className="row"><span className="crm-co-logo"><Building2 strokeWidth={1.8} aria-hidden="true" /></span><div><b className="small strong">{company.name}</b><div className="xs muted row" style={{ gap: 4 }}><Globe size={14} strokeWidth={1.8} aria-hidden="true" />{company.domain}</div></div></div>
              <div className="xs muted" style={{ marginTop: 'var(--space-2)' }}><span className="ez-mono">{company.contacts.length}</span> contacts · <span className="ez-mono">{company.tickets}</span> open requests · <span className="ez-mono">{company.employees}</span> employees</div>
            </Panel>
          )}

          <Panel title="Follow-up tasks">
            <div className="stack sm">
              {tasks.map((t) => (
                <div key={t.id} className="row" style={{ alignItems: 'flex-start' }}>
                  <Checkbox checked={t.done} label={t.title} onChange={(v) => setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, done: v } : x)))} />
                  <div className="grow">
                    <div className={`small ${t.done ? 'muted' : 'strong'}`} style={{ fontWeight: 'var(--weight-regular)', textDecoration: t.done ? 'line-through' : undefined }}>{t.title}</div>
                    <div className={`xs ${t.due.startsWith('Overdue') ? 'bad' : 'muted'}`}>{t.due} · {t.owner.split(' ')[0]} · {t.from}</div>
                  </div>
                </div>
              ))}
              <div className="row" style={{ marginTop: 'var(--space-1)' }}>
                <Input placeholder="Add a task" aria-label="Add a task" value={newTask} onChange={(e) => setNewTask(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && newTask.trim()) { setTasks([...tasks, { id: 'k' + Date.now(), title: newTask, due: 'Tomorrow', owner: 'Rafi Hasan', from: 'Manual', done: false }]); setNewTask('') } }} />
              </div>
              <div className="xs muted">Tasks also show in each owner's My work.</div>
            </div>
          </Panel>

          <Panel title="Channels used">
            {c.channels.length === 0 ? <div className="small muted">No conversations yet.</div> : (
              <div className="stack sm">
                {c.channels.map(([ch, when]) => {
                  const I = CH_ICON[ch] || MessageSquare
                  return <div key={ch} className="row small"><I size={16} strokeWidth={1.8} aria-hidden="true" className="muted" /><span className="grow">{ch}</span><span className="ez-row__time">{when}</span></div>
                })}
              </div>
            )}
            <div className="xs muted" style={{ marginTop: 'var(--space-2-5)' }}>One contact across channels. Each message shows where it came from.</div>
          </Panel>

          <Panel title="Linked">
            <div className="stack sm small">
              <div className="row"><MessageSquare size={16} strokeWidth={1.8} aria-hidden="true" className="muted" />
                {thread ? <button className="crm-link truncate" onClick={() => navigate(threadHref(thread))}>Chat thread · {thread.subject || thread.snippet.slice(0, 34) + '…'}</button> : <span className="muted">No chat thread yet</span>}
              </div>
              {requests.length === 0 && <div className="row"><Ticket size={16} strokeWidth={1.8} aria-hidden="true" className="muted" /><span className="muted">No requests</span></div>}
              {requests.slice(0, 3).map((r) => (
                <div key={r.id} className="row"><Ticket size={16} strokeWidth={1.8} aria-hidden="true" className="muted" /><button className="crm-link truncate" onClick={() => navigate(requestHref(r.id))}><span className="ez-mono">#{r.id}</span> · {r.subject}</button><span className="xs muted" style={{ whiteSpace: 'nowrap' }}>{r.status}</span></div>
              ))}
              <div className="row"><Phone size={16} strokeWidth={1.8} aria-hidden="true" className="muted" />{next ? <button className="crm-link" onClick={() => navigate(`/calendar/week?event=${next.id}`)}>Next meeting · <span className="ez-mono">{fmtDay(dateOf(next))} {fmtH(next.start)}</span></button> : <span className="muted">No upcoming meeting</span>}</div>
            </div>
          </Panel>
        </div>
      </div>

      <EmailModal open={emailOpen} c={c} onClose={() => setEmailOpen(false)}
        onSend={(subject) => { log({ kind: 'email', title: `Email sent · "${subject}"`, body: 'Sent from rafi@acme.com · lands in your Sent folder · replies come back to the inbox' }); setEmailOpen(false); flash(`Email sent to ${c.email}`) }} />
      <DealModal open={dealOpen} c={c} onClose={() => setDealOpen(false)}
        onSave={(d) => {
          setDeals((ds) => [d, ...ds])
          DEALS.unshift(d) // keep it for the Deals board in this session
          log({ kind: 'deal', title: `Deal created · ${d.name}`, body: `${PIPELINES[d.pipeline].label} · ${PIPELINES[d.pipeline].stages.find((s) => s.id === d.stage).label} · ${money(d.value)}` })
          setDealOpen(false); flash(`Deal "${d.name}" added to the pipeline`)
        }} />
      {flashNode}
    </>
  )
}

function EmailModal({ open, c, onClose, onSend }) {
  const [tpl, setTpl] = useState('Blank')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const first = c.name.split(' ')[0]
  const pick = (name) => {
    setTpl(name)
    const t = TEMPLATES.find((x) => x.name === name)
    const fill = (s) => s.replace(/{{first_name}}/g, first).replace(/{{company}}/g, c.company).replace(/{{sender_name}}/g, 'Rafi Hasan').replace(/{{booking_link}}/g, 'acme.ezydesk.com/rafi')
    setSubject(t ? fill(t.subject) : ''); setBody(t ? fill(t.body) : '')
  }
  return (
    <Modal open={open} onClose={onClose} title={`Email ${c.name}`} width={600}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Mail} disabled={!subject.trim()} onClick={() => onSend(subject.trim())}>Send</Button></>}>
      <div className="stack">
        <div className="grid g2">
          <Field label="From"><Select options={['Rafi Hasan <rafi@acme.com>', 'Acme Support <support@acme.com>']} /></Field>
          <Field label="To"><Input value={c.email} readOnly /></Field>
        </div>
        <Field label="Template"><Select options={['Blank', ...TEMPLATES.map((t) => t.name)]} value={tpl} onChange={(e) => pick(e.target.value)} /></Field>
        <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={`e.g. Following up, ${first}`} /></Field>
        <Field label="Message"><Textarea rows={7} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
        <div className="xs muted">Sent from your connected company mailbox. Opens and replies are tracked on this timeline.</div>
      </div>
    </Modal>
  )
}

function DealModal({ open, c, onClose, onSave }) {
  const [pipeline, setPipeline] = useState('new-business')
  const [stage, setStage] = useState('qualified')
  const [value, setValue] = useState('5000')
  const [product, setProduct] = useState(PRODUCTS[0].name)
  const name = `${c.company && c.company !== '—' ? c.company : c.name} · ${product}`
  return (
    <Modal open={open} onClose={onClose} title="Create deal" width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onSave({ id: 'd' + Date.now(), pipeline, stage, name, company: c.company, contact: c.name, product, value: Number(value) || 0, owner: c.owner, close: '31 Dec', next: 'Discovery call' })}>Create deal</Button></>}>
      <div className="stack">
        <Field label="Deal name"><Input value={name} readOnly /></Field>
        <div className="grid g2">
          <Field label="Pipeline">
            <select className="select" value={pipeline} onChange={(e) => { setPipeline(e.target.value); setStage(PIPELINES[e.target.value].stages[0].id) }}>
              {Object.entries(PIPELINES).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </Field>
          <Field label="Stage">
            <select className="select" value={stage} onChange={(e) => setStage(e.target.value)}>
              {PIPELINES[pipeline].stages.filter((s) => !['won', 'lost'].includes(s.id)).map((s) => <option key={s.id} value={s.id}>{s.label} · {s.prob}%</option>)}
            </select>
          </Field>
          <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={product} onChange={(e) => setProduct(e.target.value)} /></Field>
          <Field label="Value (USD)"><Input type="number" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
        </div>
        <div className="xs muted">Owner: {c.owner}. The deal is linked to this contact and shows on the Deals board.</div>
      </div>
    </Modal>
  )
}

const CH_ICON = {
  'Website chat': MessageSquare, Email: Mail, WhatsApp: MessageCircle, SMS: Smartphone, Messenger: MessagesSquare, 'Instagram DM': Camera,
}
const FUL_TONE = { Delivered: 'ok', Shipped: 'info', Unfulfilled: 'warn', Returned: undefined }

function OrdersPanel({ o }) {
  return (
    <Panel title="Orders" actions={<span className="xs muted row" style={{ gap: 4 }}><ShoppingBag size={14} strokeWidth={1.8} aria-hidden="true" />{o.store}</span>}>
      <div style={{ marginBottom: 'var(--space-2-5)' }}>
        <MiniStats items={[
          { label: 'Orders', value: o.count },
          { label: 'Total spent', value: money(o.ltv) },
          { label: 'Last order', value: <span className="ez-mono">{o.last}</span>, text: true },
        ]} />
      </div>
      {o.cart && (
        <Alert tone="warning" icon={ShoppingCart} className="crm-alert">
          <b>Abandoned cart · <span className="ez-mono">{money(o.cart.value)}</span></b><div className="xs muted">{o.cart.items} · {o.cart.when}</div>
        </Alert>
      )}
      {o.recent.length === 0 ? <div className="small muted">No orders yet.</div> : (
        <div className="stack sm">
          {o.recent.map((r) => (
            <div key={r.n} className="crm-mini-card">
              <div className="row between"><b className="small strong ez-mono">{r.n}</b><span className="small ez-mono">{money(r.total)}</span></div>
              <div className="xs muted truncate" style={{ marginTop: 2 }}>{r.date} · {r.items}</div>
              <div className="row wrap" style={{ marginTop: 'var(--space-1-5)', gap: 4 }}>
                {r.pay !== 'Paid' && <Chip>{r.pay}</Chip>}
                <Chip tone={FUL_TONE[r.ful]}>{r.ful}</Chip>
                {r.track && <span className="xs muted row" style={{ gap: 4 }}><Truck size={14} strokeWidth={1.8} aria-hidden="true" /><span className="ez-mono">{r.track}</span><ExternalLink size={12} strokeWidth={1.8} aria-hidden="true" /></span>}
              </div>
            </div>
          ))}
        </div>
      )}
      {o.count > 0 && <div className="xs muted" style={{ marginTop: 'var(--space-2-5)' }}>Average order <span className="ez-mono">{money(o.aov)}</span>. Refunds, cancels and address changes are done from the inbox.</div>}
    </Panel>
  )
}
