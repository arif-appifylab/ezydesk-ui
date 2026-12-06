import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Plus, UserPlus, Merge, Zap, CircleCheck, X, Inbox, TimerOff, Clock, Smile, Ticket, Download, ChartColumn } from 'lucide-react'
import { PageHeader, Button, Chip, Avatar, KpiRow, Input, Select, Menu, MenuItem, MenuLabel, Modal, Field, Textarea, Empty, cx, rowKeys } from '../../components/ui'
import ViewMenu from '../inbox/ViewMenu'
import { tagById, PRODUCTS, CUSTOMERS } from '../../data/mock'
import { toast, toastUndo } from '../settings/toast'
import { VIEWS, PRIORITY_TONE, STATUS_TONE, AGENTS, PRIORITIES, isOpenRequest, autoAssignee, macroEffect } from './data'
import { useRequests, setRequests, getRequests, addRequest, findRequest } from './store'
import { useMacros, countMacroUse } from './macros'
import RequestDetail from './RequestDetail'
import { newLabel } from '../../data/workspace'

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

const plural = (n) => `${n} request${n === 1 ? '' : 's'}`
const madeToday = (r) => /^\d\d:\d\d$|^Just now$/.test(r.created ?? '')

export default function RequestList({ page }) {
  const view = VIEWS[page]
  const rows = useRequests()
  const macros = useMacros()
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

  const list = useMemo(() => rows.filter(view.filter)
    .filter((r) => product === 'All products' || r.product === product)
    .filter((r) => priority === 'Any priority' || r.priority === priority)
    .filter((r) => !q || `${r.id} ${r.subject} ${r.contact.name} ${r.contact.company}`.toLowerCase().includes(q.toLowerCase())),
  [rows, view, product, priority, q])
  const inView = rows.filter(view.filter).length

  const picked = rows.filter((r) => selected.includes(r.id))
  const allOn = list.length > 0 && list.every((r) => selected.includes(r.id))
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  /** Change the selected requests, with Undo. change(r) returns the new request. */
  const bulk = (change, msg) => {
    const before = picked
    const ids = before.map((r) => r.id)
    setRequests((rs) => rs.map((r) => (ids.includes(r.id) ? { ...change(r), updated: 'Just now' } : r)))
    setSelected([])
    toastUndo(`${msg} · ${plural(ids.length)}`, () => setRequests((rs) => rs.map((r) => before.find((b) => b.id === r.id) ?? r)))
  }
  const event = (r, text, pub) => [...(r.log ?? []), { kind: 'event', text, at: 'Just now', pub }]
  const applyMacro = (m) => {
    countMacroUse(m.id)
    bulk((r) => {
      const fx = macroEffect(m, r)
      const log = [...(r.log ?? [])]
      if (fx.note) log.push({ kind: 'note', who: 'Rafi Hasan', at: 'Just now', text: fx.text })
      if (fx.reply) log.push({ kind: 'agent', who: 'Rafi Hasan', at: 'Just now', text: fx.text })
      log.push({ kind: 'event', at: 'Just now', text: `Macro "${m.name}" applied by Rafi Hasan${fx.summary ? ` · ${fx.summary}` : ''}`, pub: !!fx.patch.status })
      return { ...r, ...fx.patch, log }
    }, `Macro "${m.name}" applied`)
  }
  const sameContact = picked.length > 1 && picked.every((r) => r.contact.email === picked[0].contact.email)
  const merge = () => {
    const target = picked.reduce((a, b) => (a.id < b.id ? a : b))
    const others = picked.filter((r) => r.id !== target.id)
    bulk((r) => (r.id === target.id
      ? { ...r, log: event(r, `${others.map((o) => `#${o.id}`).join(', ')} merged into this request by Rafi Hasan`) }
      : { ...r, status: 'Closed', log: event(r, `Merged into #${target.id} by Rafi Hasan`) }), `Merged into #${target.id}`)
  }
  const exportCsv = () => toast(`${plural(list.length)} exported as CSV`)

  const open = openId ? findRequest(openId) : null
  // A linked request that is not in this view (e.g. resolved) still opens; an unknown id says so.
  useEffect(() => { if (openId && !findRequest(openId)) toast(`Request #${openId} was not found`) }, [openId])

  const filtered = product !== 'All products' || priority !== 'Any priority' || q
  const resetFilters = () => { setQ(''); setProduct('All products'); setPriority('Any priority') }
  const openRows = rows.filter(isOpenRequest)
  const atRisk = openRows.filter((r) => r.sla?.tone === 'warn' || r.sla?.breached)
  const nextBreach = openRows.find((r) => r.sla?.tone === 'warn')

  return (
    <div className="tickets-page">
      <PageHeader title={<ViewMenu section="tickets" page={page} />} subtitle={view.sub}
        actions={<>
          <Link to="/reports/requests" className="vela-btn vela-btn--ghost"><ChartColumn strokeWidth={1.8} aria-hidden="true" />View report</Link>
          <Button variant="primary" icon={Plus} onClick={() => setNewOpen(true)}>{newLabel('requests')}</Button>
        </>} />

      {page === 'all-open' && (
        <KpiRow items={[
          { label: 'Open', icon: Inbox, value: String(openRows.length), delta: `${openRows.filter(madeToday).length} new today` },
          { label: 'SLA at risk', icon: TimerOff, value: String(atRisk.length), delta: nextBreach ? `Next breach in ${nextBreach.sla.label}` : `${atRisk.filter((r) => r.sla.breached).length} breached`, trend: atRisk.length ? 'down' : undefined },
          { label: 'Avg first reply (30 days)', icon: Clock, value: '38m', delta: '−12% vs last month', trend: 'up' },
          { label: 'CSAT (30 days)', icon: Smile, value: '94%', delta: '+2 pts', trend: 'up' },
        ]} />
      )}

      <div className="ez-table-wrap tickets-list">
        <div className="ez-table-toolbar tickets-toolbar">
          <div className="tickets-search"><Input icon={Search} placeholder="Search ID, subject, contact" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search requests" /></div>
          <div className="tickets-sel"><Select options={['All products', ...PRODUCTS.map((p) => p.name)]} value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Product" /></div>
          <div className="tickets-sel"><Select options={['Any priority', ...PRIORITIES]} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority" /></div>
          {filtered && <Button size="sm" variant="ghost" onClick={resetFilters}>Reset filters</Button>}
          <span className="grow" />
          <Button size="sm" variant="ghost" icon={Download} onClick={exportCsv} disabled={!list.length}>Export</Button>
        </div>

        {list.length === 0 ? (
          <Empty icon={Ticket} title={filtered ? 'No requests match' : 'Nothing here'}
            action={filtered ? <Button size="sm" onClick={resetFilters}>Reset filters</Button> : <Button size="sm" icon={Plus} onClick={() => setNewOpen(true)}>{newLabel('requests')}</Button>}>
            {filtered ? 'No request in this view matches the search and filters.' : 'There are no requests in this view right now.'}
          </Empty>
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
                  <th className="ez-num tickets-hide-md">Updated</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className={cx('clickable', r.id === openId && 'tickets-open-row', r.isNew && 'tickets-new-row')}
                    aria-selected={selected.includes(r.id) || r.id === openId} onClick={() => setOpenId(r.id)} {...rowKeys(() => setOpenId(r.id))}>
                    <td><Tick on={selected.includes(r.id)} onClick={() => toggle(r.id)} label={`Select #${r.id}`} /></td>
                    <td className="tickets-subj-cell">
                      <div className="tickets-subj"><span className="ez-table__id">#{r.id}</span><span className="truncate">{r.subject}</span>{r.tracker && <Chip tone="info" className="tickets-tracker-chip" title={`${rows.filter((x) => x.trackerId === r.id).length} linked requests`}>Tracker</Chip>}{r.isNew && <Chip tone="acc" className="tickets-new">New</Chip>}</div>
                    </td>
                    <td className="tickets-contact tickets-hide-xs"><ContactCell contact={r.contact} /></td>
                    <td className="tickets-hide-md"><ProductTag name={r.product} /></td>
                    <td className="tickets-hide-xs">{PRIORITY_TONE[r.priority] ? <Chip tone={PRIORITY_TONE[r.priority]}>{r.priority}</Chip> : <span className="muted">{r.priority}</span>}</td>
                    <td><Chip tone={STATUS_TONE[r.status]}>{r.status}</Chip></td>
                    <td className="ez-num"><span className={cx('tickets-sla', r.sla.tone)} title={r.sla.kind}>{r.sla.label}</span></td>
                    <td className="tickets-hide-md">{r.card ? <span><span className="ez-mono">{r.card.id}</span> <span className="muted">· {r.card.column}</span></span> : <span className="muted">—</span>}</td>
                    <td>{r.assignee ? <div className="row"><Avatar name={r.assignee} size={24} /><span className="truncate tickets-hide-sm">{r.assignee.split(' ')[0]}</span></div> : <span className="muted">Unassigned</span>}</td>
                    <td className="ez-num tickets-hide-md">{r.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="ez-table-footer tickets-footer">
          {selected.length > 0 ? (
            <>
              <span className="ez-row-title"><span className="ez-mono">{selected.length}</span> selected</span>
              <Menu trigger={<Button size="sm" icon={UserPlus}>Assign</Button>}>
                <MenuLabel>Agents</MenuLabel>
                {AGENTS.map((a) => <MenuItem key={a} onClick={() => bulk((r) => ({ ...r, assignee: a, log: event(r, `Assigned to ${a} by Rafi Hasan`) }), `Assigned to ${a}`)}>{a}</MenuItem>)}
              </Menu>
              <Menu width={240} trigger={<Button size="sm" variant="ghost" icon={Zap}>Apply macro</Button>}>
                {macros.length === 0 && <div className="ez-meta" style={{ padding: '6px 10px' }}>No macros yet.</div>}
                {macros.map((m) => <MenuItem key={m.id} onClick={() => applyMacro(m)}>{m.name}</MenuItem>)}
              </Menu>
              <Button size="sm" variant="ghost" icon={Merge} disabled={!sameContact} onClick={merge}
                title={sameContact ? 'Merge into the oldest selected request' : 'Select two or more requests from the same contact'}>Merge</Button>
              <Button size="sm" variant="ghost" icon={CircleCheck} onClick={() => bulk((r) => ({ ...r, status: 'Resolved', log: event(r, 'Resolved by Rafi Hasan', true) }), 'Resolved')}>Resolve</Button>
              <span className="grow" />
              <Button size="sm" variant="ghost" icon={X} onClick={() => setSelected([])}>Clear selection</Button>
            </>
          ) : (
            <span className="ez-meta">{filtered ? <>Showing <span className="ez-mono">{list.length}</span> of <span className="ez-mono">{inView}</span></> : <><span className="ez-mono">{inView}</span> {inView === 1 ? 'request' : 'requests'}</>}</span>
          )}
        </div>
      </div>

      <RequestDetail request={open} onClose={() => setOpenId(null)} />
      {newOpen && <NewRequest onClose={() => setNewOpen(false)} onCreate={(f) => {
        const r = addRequest({ ...f, isNew: true })
        setNewOpen(false)
        toast(`Request #${r.id} created${r.assignee ? ` and assigned to ${r.assignee}` : ''}`, { label: 'Open', onClick: () => setOpenId(r.id) })
      }} />}
    </div>
  )
}

const PRODUCT_KEY = { 'Acme CRM': 'crm', 'Acme Pay': 'pay', 'Acme Store': 'store' }
const ProductTag = ({ name }) => <span className={`ez-product ez-product--${PRODUCT_KEY[name] ?? 'crm'}`}><span className="ez-product__dot" />{name}</span>

const NEW_CONTACT = 'New contact…'
const CONTACTS = [...CUSTOMERS.map((c) => `${c.name} · ${c.company}`), NEW_CONTACT]
const TEMPLATES = { 'Bug report': { category: 'Bug', tags: ['bug'] }, 'Billing question': { category: 'Billing', tags: ['billing'] }, 'Access request': { category: 'Account', tags: ['access'] } }
const AUTO = 'Auto (agent on shift)'

function NewRequest({ onClose, onCreate }) {
  const [f, setF] = useState({ contact: CONTACTS[0], name: '', email: '', company: '', subject: '', product: 'Acme CRM', priority: 'Normal', assignee: AUTO, body: '', template: 'None' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const isNew = f.contact === NEW_CONTACT
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())
  const ready = f.subject.trim() && (!isNew || (f.name.trim() && emailOk))
  const create = () => {
    const contact = isNew
      ? { name: f.name.trim(), email: f.email.trim(), company: f.company.trim() || '—', country: '', product: f.product, tag: 'visitor' }
      : CUSTOMERS[CONTACTS.indexOf(f.contact)]
    const tpl = TEMPLATES[f.template] ?? {}
    onCreate({
      subject: f.subject.trim(), contact, product: f.product, priority: f.priority,
      assignee: f.assignee === AUTO ? autoAssignee(getRequests()) : f.assignee,
      source: 'Manual', category: tpl.category ?? 'General', tags: tpl.tags ?? [], body: f.body.trim() || undefined,
      sla: { label: f.priority === 'Urgent' ? '30m' : f.priority === 'High' ? '1h' : '4h', kind: 'First reply' },
    })
  }
  return (
    <Modal open onClose={onClose} title="New request" width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ready} onClick={create}>{newLabel('requests', 'Create')}</Button></>}>
      <div className="stack">
        <Field label="Contact"><Select options={CONTACTS} value={f.contact} onChange={set('contact')} /></Field>
        {isNew && (
          <div className="grid g3">
            <Field label="Name"><Input value={f.name} onChange={set('name')} placeholder="Full name" /></Field>
            <Field label="Email" error={f.email && !emailOk ? 'Enter a valid email' : undefined}><Input type="email" value={f.email} onChange={set('email')} placeholder="name@company.com" /></Field>
            <Field label="Company"><Input value={f.company} onChange={set('company')} placeholder="Optional" /></Field>
          </div>
        )}
        <Field label="Subject"><Input placeholder="Short summary" value={f.subject} onChange={set('subject')} autoFocus /></Field>
        <div className="grid g3">
          <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={f.product} onChange={set('product')} /></Field>
          <Field label="Priority"><Select options={PRIORITIES} value={f.priority} onChange={set('priority')} /></Field>
          <Field label="Assignee"><Select options={[AUTO, ...AGENTS]} value={f.assignee} onChange={set('assignee')} /></Field>
        </div>
        <Field label="Description" hint="Shown as the first message. The customer gets an email with this request."><Textarea placeholder="What happened?" value={f.body} onChange={set('body')} /></Field>
        <Field label="Template" hint="Sets the category and tags."><Select options={['None', ...Object.keys(TEMPLATES)]} value={f.template} onChange={set('template')} /></Field>
      </div>
    </Modal>
  )
}
