import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Plus, UserPlus, Merge, Zap, CircleCheck, X, ChevronLeft, ChevronRight, Inbox, TimerOff, Clock, Smile, Ticket } from 'lucide-react'
import { PageHeader, Button, Chip, Avatar, KpiRow, Input, Select, Menu, MenuItem, MenuLabel, Modal, Field, Textarea, Empty, Toast, cx } from '../../components/ui'
import ViewMenu from '../inbox/ViewMenu'
import { tagById, PRODUCTS } from '../../data/mock'
import { findPage } from '../../nav'
import { VIEWS, PRIORITY_TONE, STATUS_TONE, AGENTS, MACROS, PRIORITIES } from './data'
import { useRequests, setRequests, patchRequest, addRequest, findRequest } from './store'
import { CUSTOMERS } from '../../data/mock'
import RequestDetail from './RequestDetail'

/** Simple row checkbox (DESIGN: .ez-checkbox). Clicks don't open the row. */
export function Tick({ on, onClick, label }) {
  return (
    <input type="checkbox" className="ez-checkbox" checked={on} aria-label={label}
      onClick={(e) => e.stopPropagation()} onChange={() => onClick()} />
  )
}

export const ContactCell = ({ contact }) => {
  const tag = tagById(contact.tag)
  return (
    <div className="row" style={{ minWidth: 0 }}>
      <Avatar name={contact.name} size={24} />
      <span className="truncate">{contact.name}</span>
      {tag?.id === 'vip' && <Chip tone="acc" className="tickets-hide-sm">VIP</Chip>}
    </div>
  )
}

export default function RequestList({ page, section }) {
  const view = VIEWS[page]
  const rows = useRequests()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [product, setProduct] = useState('All products')
  const [priority, setPriority] = useState('Any priority')
  const [selected, setSelected] = useState([])
  // Deep link: /tickets/<view>?id=1042 (or ?request=1042, '#' optional) opens that request, in any view
  const linkedId = (params.get('id') ?? params.get('request') ?? '').replace('#', '')
  const openId = linkedId ? Number(linkedId) : null
  const setOpenId = (id) => setParams(id ? { id: String(id) } : {}, { replace: !id })
  const [newOpen, setNewOpen] = useState(false)
  const [toast, setToast] = useState('')

  const list = useMemo(() => rows.filter(view.filter)
    .filter((r) => product === 'All products' || r.product === product)
    .filter((r) => priority === 'Any priority' || r.priority === priority)
    .filter((r) => !q || `${r.id} ${r.subject} ${r.contact.name} ${r.contact.company}`.toLowerCase().includes(q.toLowerCase())),
  [rows, view, product, priority, q])

  const allOn = list.length > 0 && list.every((r) => selected.includes(r.id))
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const flash = (t) => { setToast(t); setTimeout(() => setToast(''), 2400) }
  const bulk = (patch, msg) => {
    setRequests((rs) => rs.map((r) => (selected.includes(r.id) ? { ...r, ...patch, updated: 'Just now' } : r)))
    flash(`${msg} · ${selected.length} request${selected.length > 1 ? 's' : ''}`)
    setSelected([])
  }
  const updateRow = (id, patch) => patchRequest(id, { ...patch, updated: 'Just now' })
  const open = openId ? findRequest(openId) : null
  // A linked request that is not in this view (e.g. resolved) still opens, with a note.
  useEffect(() => { if (openId && !open) flash(`Request #${openId} was not found`) }, [openId]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = product !== 'All products' || priority !== 'Any priority' || q
  const title = findPage(section, page)?.label

  return (
    <div className="tickets-page">
      <div className="tickets-viewbar"><ViewMenu section="tickets" page={page} /></div>
      <PageHeader title={title} subtitle={view.sub}
        actions={<Button variant="primary" icon={Plus} onClick={() => setNewOpen(true)}>New request</Button>} />

      {page === 'all-open' && (
        <KpiRow items={[
          { label: 'Open', icon: Inbox, value: '42', delta: '+6 today', trend: 'down' },
          { label: 'SLA at risk', icon: TimerOff, value: '5', delta: 'Next breach in 25m', trend: 'down' },
          { label: 'Avg first reply', icon: Clock, value: '38m', delta: '−12% vs last week', trend: 'up' },
          { label: 'CSAT (30 days)', icon: Smile, value: '94%', delta: '+2 pts', trend: 'up' },
        ]} />
      )}

      <div className="ez-table-wrap tickets-list">
        <div className="ez-table-toolbar tickets-toolbar">
          {selected.length > 0 ? (
            <>
              <Tick on={allOn} onClick={() => setSelected(allOn ? [] : list.map((r) => r.id))} label="Select all" />
              <span className="ez-row-title"><span className="ez-mono">{selected.length}</span> selected</span>
              <Menu trigger={<Button size="sm" icon={UserPlus}>Assign</Button>}>
                <MenuLabel>Agents on shift</MenuLabel>
                {AGENTS.map((a) => <MenuItem key={a} onClick={() => bulk({ assignee: a }, `Assigned to ${a}`)}>{a}</MenuItem>)}
              </Menu>
              <Menu trigger={<Button size="sm" variant="ghost" icon={Zap}>Apply macro</Button>}>
                {MACROS.map((m) => <MenuItem key={m.id} onClick={() => bulk({}, `Macro "${m.name}" applied`)}>{m.name}</MenuItem>)}
              </Menu>
              <Button size="sm" variant="ghost" icon={Merge} disabled={selected.length < 2} onClick={() => bulk({}, 'Merged into the oldest request')}>Merge</Button>
              <Button size="sm" variant="ghost" icon={CircleCheck} onClick={() => bulk({ status: 'Resolved' }, 'Resolved')}>Resolve</Button>
              <span className="grow" />
              <Button size="sm" variant="ghost" icon={X} onClick={() => setSelected([])}>Clear selection</Button>
            </>
          ) : (
            <>
              <div className="tickets-search"><Input icon={Search} placeholder="Search ID, subject, contact" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search requests" /></div>
              <div className="tickets-sel"><Select options={['All products', ...PRODUCTS.map((p) => p.name)]} value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Product" /></div>
              <div className="tickets-sel"><Select options={['Any priority', ...PRIORITIES]} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority" /></div>
              {filtered && <Button size="sm" variant="ghost" onClick={() => { setQ(''); setProduct('All products'); setPriority('Any priority') }}>Reset</Button>}
            </>
          )}
        </div>

        {list.length === 0 ? (
          <Empty icon={Ticket} title="Nothing here">No requests match this view and filters.</Empty>
        ) : (
          <div className="ez-table-scroll">
            <table className="ez-table tickets-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}><Tick on={allOn} onClick={() => setSelected(allOn ? [] : list.map((r) => r.id))} label="Select all" /></th>
                  <th>Request</th>
                  <th className="tickets-hide-xs">Contact</th>
                  <th className="tickets-hide-md">Product</th>
                  <th className="tickets-hide-xs">Priority</th>
                  <th>Status</th>
                  <th className="ez-num">SLA</th>
                  <th className="tickets-hide-md">Linked card</th>
                  <th>Assignee</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className={cx('clickable', r.id === openId && 'tickets-open-row', r.isNew && 'tickets-new-row')}
                    aria-selected={selected.includes(r.id) || r.id === openId} onClick={() => setOpenId(r.id)}>
                    <td><Tick on={selected.includes(r.id)} onClick={() => toggle(r.id)} label={`Select #${r.id}`} /></td>
                    <td className="tickets-subj-cell">
                      <div className="tickets-subj"><span className="ez-table__id">#{r.id}</span><span className="truncate">{r.subject}</span>{r.isNew && <Chip tone="acc" className="tickets-new">New</Chip>}</div>
                    </td>
                    <td className="tickets-contact tickets-hide-xs"><ContactCell contact={r.contact} /></td>
                    <td className="tickets-hide-md"><ProductTag name={r.product} /></td>
                    <td className="tickets-hide-xs">{PRIORITY_TONE[r.priority] ? <Chip tone={PRIORITY_TONE[r.priority]}>{r.priority}</Chip> : <span className="muted">{r.priority}</span>}</td>
                    <td><Chip tone={STATUS_TONE[r.status]}>{r.status}</Chip></td>
                    <td className="ez-num"><span className={cx('tickets-sla', r.sla.tone)} title={r.sla.kind}>{r.sla.label}</span></td>
                    <td className="tickets-hide-md">{r.card ? <span><span className="ez-mono">{r.card.id}</span> <span className="muted">· {r.card.column}</span></span> : <span className="muted">—</span>}</td>
                    <td>{r.assignee ? <div className="row"><Avatar name={r.assignee} size={24} /><span className="truncate tickets-hide-sm">{r.assignee.split(' ')[0]}</span></div> : <span className="muted">Unassigned</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="ez-table-footer">
          <span className="ez-meta">Showing <span className="ez-mono">{list.length}</span> of <span className="ez-mono">{filtered ? list.length : Math.max(view.total, list.length)}</span></span>
          <span className="grow" />
          <Button size="sm" variant="ghost" iconOnly icon={ChevronLeft} aria-label="Previous page" disabled />
          <Button size="sm" variant="ghost" iconOnly icon={ChevronRight} aria-label="Next page" disabled />
        </div>
      </div>

      <RequestDetail request={open} onClose={() => setOpenId(null)} onChange={(patch) => updateRow(open.id, patch)} flash={flash} />
      {newOpen && <NewRequest onClose={() => setNewOpen(false)} onCreate={(f) => {
        const r = addRequest({ ...f, isNew: true })
        setNewOpen(false)
        flash(`Request #${r.id} created${r.assignee ? ` and assigned to ${r.assignee}` : ''}`)
      }} />}
      {toast && <Toast>{toast}</Toast>}
    </div>
  )
}

const PRODUCT_KEY = { 'Acme CRM': 'crm', 'Acme Pay': 'pay', 'Acme Store': 'store' }
const ProductTag = ({ name }) => <span className={`ez-product ez-product--${PRODUCT_KEY[name] ?? 'crm'}`}><span className="ez-product__dot" />{name}</span>

const CONTACTS = CUSTOMERS.map((c) => `${c.name} · ${c.company}`)
const TEMPLATES = { 'Bug report': { category: 'Bug', tags: ['bug'] }, 'Billing question': { category: 'Billing', tags: ['billing'] }, 'Access request': { category: 'Account', tags: ['access'] } }

function NewRequest({ onClose, onCreate }) {
  const [f, setF] = useState({ contact: CONTACTS[0], subject: '', product: 'Acme CRM', priority: 'Normal', assignee: 'Auto (on shift)', body: '', template: 'None' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const create = () => {
    const contact = CUSTOMERS[CONTACTS.indexOf(f.contact)]
    const tpl = TEMPLATES[f.template] ?? {}
    onCreate({
      subject: f.subject.trim(), contact, product: f.product, priority: f.priority,
      assignee: f.assignee === 'Auto (on shift)' ? 'Rafi Hasan' : f.assignee,
      source: 'Manual', category: tpl.category ?? 'General', tags: tpl.tags ?? [],
      sla: { label: f.priority === 'Urgent' ? '30m' : f.priority === 'High' ? '1h' : '4h', kind: 'First reply' },
    })
  }
  return (
    <Modal open onClose={onClose} title="New request" width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!f.subject.trim()} onClick={create}>Create request</Button></>}>
      <div className="stack">
        <Field label="Contact"><Select options={CONTACTS} value={f.contact} onChange={set('contact')} /></Field>
        <Field label="Subject"><Input placeholder="Short summary" value={f.subject} onChange={set('subject')} autoFocus /></Field>
        <div className="grid g3">
          <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={f.product} onChange={set('product')} /></Field>
          <Field label="Priority"><Select options={PRIORITIES} value={f.priority} onChange={set('priority')} /></Field>
          <Field label="Assignee"><Select options={['Auto (on shift)', ...AGENTS]} value={f.assignee} onChange={set('assignee')} /></Field>
        </div>
        <Field label="Description"><Textarea placeholder="What happened? The customer gets an email with this request." value={f.body} onChange={set('body')} /></Field>
        <Field label="Template" hint="Fills category, fields and tags."><Select options={['None', ...Object.keys(TEMPLATES)]} value={f.template} onChange={set('template')} /></Field>
      </div>
    </Modal>
  )
}
