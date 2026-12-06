import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search, Upload, Plus, ArrowLeft, Mail, Video, MessageSquare, Ticket, Handshake, Tag, StickyNote,
  CalendarPlus, Phone, Building2, Globe, PlayCircle, FileText, Check, ChevronDown, Filter, X, Users,
  MessageCircle, Smartphone, MessagesSquare, Camera, ShoppingBag, ShoppingCart, Truck, Download, MoreHorizontal, Pencil, Trash2, Send,
  UserCog, ListPlus, Mails, Merge, Copy, CopyCheck,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Tabs, Table, Select, Input, Textarea, Field, Checkbox,
  Modal, Confirm, Menu, MenuItem, MenuLabel, MenuSep, Empty, Alert,
} from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { useContacts, useDeals, findContact, addContact, patchContact, removeContact, restoreContact, contactTasks, addContactTask } from '../../data/crm'
import { useTasks, setTaskDone } from '../../data/tasks'
import { useAllEvents as useEvents } from '../../data/calendarStore'
import { useRequests } from '../tickets/store'
import { addThread } from '../inbox/threadStore'
import { toast, toastUndo } from '../settings/toast'
import { SEGMENT_FIELDS, STATUS, PIPELINES, LIST_SEGMENTS, money } from './data'
import {
  use, segmentsStore, companiesStore, timelineStore, templatesStore, scoringStore, sequencesStore, enrollStore, timelineOf, logActivity, removeIn,
  inSegment, segmentLabel, companyOf, companyContacts, companyRequests, linkCompanies, consentOf, CONSENT_CHANNELS, CONSENT_LABEL, scoreParts,
  enrollmentsOf, unenroll, duplicatePairs, dupeReason, mergeContacts,
} from './store'
import { threadFor, threadHref, requestsFor, requestHref, recordingHref, dealHref } from './links'
import { ProductLabel, MiniStats, StatusChip, ScoreBar, Pick, DealModal, NotFound, OWNERS, isEmail, exportCsv, SelectTable, BulkBar, EnrollModal } from './parts'
import { getRecordings } from '../calendar/recStore'
import { NOW, TODAY_DATE, dateOf, fmtDay, fmtH } from '../calendar/data'
import { newLabel } from '../../data/workspace'

// Kept here for the pages that import them from Contacts.
export { ProductLabel, MiniStats, StatusChip, ScoreBar }

const ME = 'Rafi Hasan'
const first = (name) => name.split(' ')[0]

// First meeting from now on with this person (the calendar is the source of truth)
const upcomingMeeting = (events, name) => events
  .filter((e) => e.kind !== 'allday' && (e.contact === name || e.with?.includes(name)))
  .map((e) => ({ ...e, at: +dateOf(e) + e.start * 36e5 }))
  .filter((e) => e.at > +TODAY_DATE + NOW * 36e5)
  .sort((a, b) => a.at - b.at)[0]

/** The status shown in the list: the filtered product, otherwise the contact's first product. */
function mainStatus(c, pid) {
  const ids = Object.keys(c.products)
  const id = pid && c.products[pid] ? pid : ids[0]
  return id ? { st: c.products[id], product: PRODUCTS.find((p) => p.id === id), more: ids.length - 1 } : null
}

export default function Contacts() {
  const contacts = useContacts()
  const segments = use(segmentsStore)
  const { hot } = use(scoringStore)
  // ?id=c1 opens a record (links from Calendar, Deals, Companies, KB…).
  // ?q=<email or name> (links from Conversations, Requests, Home) opens the record when exactly one contact matches,
  // otherwise it pre-fills the search so the list is filtered to it.
  const [params, setParams] = useSearchParams()
  const qParam = (params.get('q') || '').trim().toLowerCase()
  const qMatch = qParam ? contacts.filter((c) => c.email.toLowerCase() === qParam || c.name.toLowerCase() === qParam) : []
  const idParam = params.get('id')
  const openId = idParam || (qMatch.length === 1 ? qMatch[0].id : null)
  const setOpenId = (id) => setParams(id ? { id } : {})
  const [segment, setSegment] = useState('all')
  const [q, setQ] = useState(() => (qMatch.length === 1 ? '' : params.get('q') || ''))
  const [product, setProduct] = useState('All products')
  const [status, setStatus] = useState('Any status')
  const [owner, setOwner] = useState('Any owner')
  const [importOpen, setImportOpen] = useState(false)
  const [editing, setEditing] = useState(null) // null | {} (new, maybe prefilled)
  const [segOpen, setSegOpen] = useState(null) // null | {} (new) | { segment, copy? }
  const [selected, setSelected] = useState([])
  const [bulkDel, setBulkDel] = useState(false)
  const [enrollIds, setEnrollIds] = useState(null)
  const [merge, setMerge] = useState(null) // [a, b?]
  const [dupesOpen, setDupesOpen] = useState(false)

  const seg = segments.find((s) => s.id === segment) ?? segments[0]
  const pid = PRODUCTS.find((p) => p.name === product)?.id
  const rows = useMemo(() => contacts.filter((c) => {
    if (!inSegment(c, seg, hot)) return false
    if (q && !`${c.name} ${c.email} ${c.company}`.toLowerCase().includes(q.trim().toLowerCase())) return false
    if (pid && !c.products[pid]) return false
    if (status !== 'Any status') {
      const sts = pid ? [c.products[pid]] : Object.values(c.products)
      if (!sts.some((s) => s && STATUS[s.s]?.label === status)) return false
    }
    if (owner !== 'Any owner' && c.owner !== owner) return false
    return true
  }), [contacts, seg, hot, q, pid, status, owner])

  const open = contacts.find((c) => c.id === openId)
  if (open) return <ContactRecord key={open.id} c={open} onBack={() => setOpenId(null)} />
  if (idParam) return <NotFound what="Contact" all="contacts" onBack={() => setOpenId(null)} />

  const filtered = q || pid || status !== 'Any status' || owner !== 'Any owner'
  const clear = () => { setQ(''); setProduct('All products'); setStatus('Any status'); setOwner('Any owner') }
  const removeSegment = (s) => {
    const undo = removeIn(segmentsStore, s.id)
    if (segment === s.id) setSegment('all')
    toastUndo(`Segment "${s.label}" deleted`, undo)
  }
  const saveSegment = (s, isNew) => {
    segmentsStore.set((ss) => (isNew ? [...ss, s] : ss.map((x) => (x.id === s.id ? s : x))))
    setSegment(s.id); setSegOpen(null)
    toast(isNew ? `Segment "${s.label}" saved` : 'Segment saved')
  }
  // Bulk actions on the selected rows (HubSpot: bulk edit, add to list, enroll, delete, export).
  const picked = contacts.filter((c) => selected.includes(c.id))
  const bulkOwner = (owner) => {
    const before = picked.map((c) => [c.id, c.owner])
    picked.forEach((c) => patchContact(c.id, { owner }))
    toastUndo(`${picked.length} ${picked.length === 1 ? 'contact' : 'contacts'} assigned to ${owner}`, () => before.forEach(([id, o]) => patchContact(id, { owner: o })))
  }
  const bulkSegment = (seg) => {
    const add = picked.filter((c) => !(c.segment || []).includes(seg.id))
    add.forEach((c) => patchContact(c.id, { segment: [...(c.segment || []), seg.id] }))
    toastUndo(`${add.length} added to "${seg.label}"`, () => add.forEach((c) => patchContact(c.id, { segment: c.segment })))
  }
  const bulkDelete = () => {
    const all = contacts
    const gone = picked.map((c) => [c, all.indexOf(c)])
    gone.forEach(([c]) => removeContact(c.id))
    setSelected([])
    toastUndo(`${gone.length} ${gone.length === 1 ? 'contact' : 'contacts'} deleted`, () => gone.forEach(([c, i]) => restoreContact(c, i)))
  }

  const columns = [
    { key: 'name', label: 'Contact', render: (c) => <span className="row crm-cell-name"><Avatar name={c.name} size={24} /><span className="strong truncate">{c.name}</span></span> },
    { key: 'email', label: 'Email', render: (c) => <span className="small muted">{c.email}</span> },
    { key: 'company', label: 'Company' },
    { key: 'status', label: 'Status', render: (c) => {
      const m = mainStatus(c, pid)
      return m ? <span className="row crm-gap-sm"><StatusChip st={{ s: m.st.s }} /><span className="small muted crm-nowrap">{m.product?.name}{m.more > 0 && ` +${m.more}`}</span></span> : <span className="muted">—</span>
    } },
    { key: 'owner', label: 'Owner', render: (c) => <span className="row crm-gap-sm"><Avatar name={c.owner} size={24} /><span className="small">{first(c.owner)}</span></span> },
    { key: 'score', label: 'Lead score', render: (c) => <ScoreBar score={c.score} /> },
    { key: 'last', label: 'Last activity', render: (c) => <span className="small muted crm-nowrap">{c.last}</span> },
  ]
  const exportRows = (list = rows) => {
    exportCsv('contacts.csv', [['Name', (c) => c.name], ['Email', (c) => c.email], ['Company', (c) => c.company], ['Country', (c) => c.country], ['Owner', (c) => c.owner],
      ['Status', (c) => Object.entries(c.products).map(([id, p]) => `${PRODUCTS.find((x) => x.id === id)?.name}: ${STATUS[p.s]?.label}`).join('; ')], ['Lead score', (c) => c.score ?? '']], list)
    toast(`Exported ${list.length} contacts to contacts.csv`)
  }

  return (
    <>
      <PageHeader title="Contacts" subtitle="Email links chats, requests, meetings and deals to one person. Status is kept per product."
        actions={(
          <>
            <Button icon={Upload} onClick={() => setImportOpen(true)}>Import CSV</Button>
            <Button variant="primary" icon={Plus} onClick={() => setEditing({})}>{newLabel('contacts', 'Add')}</Button>
            <Menu align="right" width={210} trigger={<Button variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More actions" />}>
              <MenuItem icon={CopyCheck} onClick={() => setDupesOpen(true)}>Manage duplicates</MenuItem>
            </Menu>
          </>
        )} />

      <div className="crm-list-layout">
        <nav className="crm-segments" aria-label="Segments">
          <div className="ez-overline">Segments</div>
          {segments.map((s) => (
            <div key={s.id} className="crm-seg-row">
              <button type="button" className="crm-seg" aria-current={segment === s.id ? 'true' : undefined} onClick={() => setSegment(s.id)}>
                <span className="truncate">{segmentLabel(s, hot)}</span>
              </button>
              {s.conds && (
                <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for segment ${s.label}`} />}>
                  {s.owner === ME
                    ? <MenuItem icon={Pencil} onClick={() => setSegOpen({ segment: s })}>Edit segment</MenuItem>
                    : <MenuLabel>Created by {s.owner}</MenuLabel>}
                  <MenuItem icon={Copy} onClick={() => setSegOpen({ segment: s, copy: true })}>{s.owner === ME ? 'Save a copy' : 'Edit a copy'}</MenuItem>
                  {s.owner === ME && <><MenuSep /><MenuItem icon={Trash2} danger onClick={() => removeSegment(s)}>Delete segment</MenuItem></>}
                </Menu>
              )}
            </div>
          ))}
          <button type="button" className="crm-seg crm-seg--add" onClick={() => setSegOpen({})}><Plus strokeWidth={1.8} aria-hidden="true" />Create segment</button>
        </nav>

        <div className="ez-table-wrap crm-contacts-table">
          <div className="ez-table-toolbar">
            {/* On small screens the segment rail becomes this one select */}
            <div className="crm-toolbar-sel crm-seg-select"><Pick options={segments.map((s) => [s.id, segmentLabel(s, hot)])} value={segment} onChange={(e) => setSegment(e.target.value)} aria-label="Segment" /></div>
            <div className="crm-toolbar-search"><Input icon={Search} placeholder="Search name, email, company" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search contacts" /></div>
            <div className="crm-toolbar-sel"><Select options={['All products', ...PRODUCTS.map((p) => p.name)]} value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Product" /></div>
            <div className="crm-toolbar-sel"><Select options={['Any status', ...new Set(Object.values(STATUS).map((s) => s.label))]} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" /></div>
            <div className="crm-toolbar-sel"><Select options={['Any owner', ...OWNERS]} value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Owner" /></div>
            <span className="crm-table-count">{rows.length} of {contacts.length}</span>
            <Button size="sm" variant="ghost" icon={Download} disabled={!rows.length} onClick={() => exportRows()}>Export view</Button>
          </div>
          {rows.length ? <SelectTable columns={columns} rows={rows} selected={selected} onSelect={setSelected} onRowClick={(r) => setOpenId(r.id)} />
            : q.trim() && !contacts.some((c) => `${c.name} ${c.email}`.toLowerCase().includes(q.trim().toLowerCase()))
              ? <Empty icon={Filter} title="No contact for this search" action={<Button icon={Plus} onClick={() => setEditing(isEmail(q) ? { email: q.trim() } : { name: q.trim() })}>Add this contact</Button>}>Nobody in Contacts matches “{q.trim()}”.</Empty>
              : <Empty icon={Filter} title="No contacts match" action={filtered ? <Button onClick={clear}>Clear filters</Button> : undefined}>{seg.conds ? 'No contact meets the conditions of this segment yet. It fills on its own when one does.' : 'Try another segment or clear the filters.'}</Empty>}
          <BulkBar count={picked.length} onClear={() => setSelected([])}>
            <Menu width={200} trigger={<Button size="sm" variant="ghost" icon={UserCog}>Assign owner</Button>}>
              {OWNERS.map((o) => <MenuItem key={o} onClick={() => bulkOwner(o)}>{o}</MenuItem>)}
            </Menu>
            <Menu width={240} trigger={<Button size="sm" variant="ghost" icon={ListPlus}>Add to segment</Button>}>
              <MenuLabel>Segments you add people to</MenuLabel>
              {segments.filter((x) => LIST_SEGMENTS.includes(x.id)).map((x) => <MenuItem key={x.id} onClick={() => bulkSegment(x)}>{x.label}</MenuItem>)}
            </Menu>
            <Button size="sm" variant="ghost" icon={Mails} onClick={() => setEnrollIds(selected)}>Enroll in sequence</Button>
            {picked.length === 2 && <Button size="sm" variant="ghost" icon={Merge} onClick={() => setMerge(picked)}>Merge</Button>}
            <Button size="sm" variant="ghost" icon={Download} onClick={() => exportRows(picked)}>Export</Button>
            <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setBulkDel(true)}>Delete</Button>
          </BulkBar>
        </div>
      </div>

      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
      <ContactModal open={!!editing} prefill={editing} onClose={() => setEditing(null)} onSaved={(c) => { setEditing(null); setParams({ id: c.id }) }} />
      <SegmentModal open={!!segOpen} edit={segOpen?.copy ? null : segOpen?.segment} from={segOpen?.segment} onClose={() => setSegOpen(null)} onSave={saveSegment} />
      <EnrollModal open={!!enrollIds} ids={enrollIds || []} onClose={() => setEnrollIds(null)} onDone={() => setSelected([])} />
      {merge && <MergeModal pair={merge} onClose={() => setMerge(null)} onMerged={(keep) => { setMerge(null); setSelected([]); setDupesOpen(false); setParams({ id: keep.id }) }} />}
      {dupesOpen && <DuplicatesModal onClose={() => setDupesOpen(false)} onReview={(pair) => { setDupesOpen(false); setMerge(pair) }} />}
      <Confirm open={bulkDel} title={`Delete ${picked.length} ${picked.length === 1 ? 'contact' : 'contacts'}?`} confirmLabel="Delete contacts" danger onConfirm={bulkDelete} onClose={() => setBulkDel(false)}>
        Their notes and timelines are removed. Conversations, requests and deals stay where they are.
      </Confirm>
    </>
  )
}

/* Segment builder: every condition is checked against the contacts, so the count and the saved list are real. */
const OPS = {
  'Status on product': [['is', 'is not'], 'Trial'],
  'Owner': [['is', 'is not'], 'Sara Ali'],
  'Country': [['is', 'is not'], 'United Kingdom'],
  'Lead score': [['greater than', 'less than'], '60'],
  'Channel used': [['includes', 'does not include'], 'WhatsApp'],
  'Plan': [['is', 'is not'], 'Business'],
  'Seats': [['greater than', 'less than'], '10'],
  'Event performed': [['includes', 'does not include'], 'Exported report'],
  'Orders count': [['greater than', 'equals', 'less than'], '2'],
  'Total spent': [['greater than', 'less than'], '$100'],
  'Abandoned cart': [['is'], 'Yes'],
  'Product purchased': [['includes', 'does not include'], 'Reader Pro'],
}
const opsFor = (f) => OPS[f] || [['is', 'is not'], '']
const cond = (f, id = Date.now()) => ({ id, f, op: opsFor(f)[0][0], v: opsFor(f)[1] })

/** edit: a segment you own (saved in place). from: a segment to start from (saved as a new one, e.g. someone else's). */
function SegmentModal({ open, edit, from, onClose, onSave }) {
  const contacts = useContacts()
  const [name, setName] = useState('')
  const [conds, setConds] = useState([cond('Status on product', 1)])
  const [match, setMatch] = useState('all')
  useEffect(() => {
    if (!open) return
    const base = edit || from
    setName(base ? (edit ? base.label : `${base.label} (copy)`) : '')
    setConds(base ? base.conds.map((c) => ({ ...c })) : [cond('Status on product', 1)])
    setMatch(base?.match ?? 'all')
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (id, p) => setConds((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)))
  const seg = { id: 'preview', conds, match }
  const count = contacts.filter((c) => inSegment(c, seg)).length
  const valid = name.trim() && conds.length > 0
  return (
    <Modal open={open} onClose={onClose} title={edit ? 'Edit segment' : from ? 'Save a copy of the segment' : 'Create segment'} width={620}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={() => onSave({ id: edit?.id ?? 'seg' + Date.now(), owner: ME, label: name.trim(), conds, match }, !edit)}>{edit ? 'Save segment' : from ? 'Save copy' : 'Save segment'}</Button></>}>
      <div className="stack">
        {from && !edit && from.owner !== ME && <Alert tone="info">Created by {from.owner}. Only they can change it, so your changes are saved as a new segment.</Alert>}
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. UK trials on Business" /></Field>
        <div className="row small">Contacts matching
          <Pick className="crm-match" options={[['all', 'all'], ['any', 'any']]} value={match} onChange={(e) => setMatch(e.target.value)} aria-label="Match all or any" />
          of these conditions</div>
        <div className="stack sm">
          {conds.map((c) => (
            <div key={c.id} className="crm-cond">
              <Pick aria-label="Field" value={c.f} options={SEGMENT_FIELDS.map((g) => ({ group: g.group, options: g.fields.map((f) => [f]) }))}
                onChange={(e) => set(c.id, cond(e.target.value, c.id))} />
              <Select options={opsFor(c.f)[0]} value={c.op} aria-label="Operator" onChange={(e) => set(c.id, { op: e.target.value })} />
              <Input value={c.v} aria-label="Value" onChange={(e) => set(c.id, { v: e.target.value })} />
              <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove condition" disabled={conds.length === 1} onClick={() => setConds((cs) => cs.filter((x) => x.id !== c.id))} />
            </div>
          ))}
          <div><Button size="sm" icon={Plus} onClick={() => setConds((cs) => [...cs, cond('Lead score')])}>Add condition</Button></div>
        </div>
        <div className="xs muted">User attributes and events come from the identify call in your app. Order data comes from the connected Shopify store.</div>
        <div className="small muted row crm-gap-sm"><Users size={14} strokeWidth={1.8} aria-hidden="true" /><span><span className="ez-mono">{count}</span> of <span className="ez-mono">{contacts.length}</span> contacts match now. The segment updates on its own.</span></div>
      </div>
    </Modal>
  )
}

/* Import: reads the chosen CSV file in the browser, maps its columns and adds or updates contacts by email. */
const IMPORT_FIELDS = ['Name', 'Email', 'Company', 'Country', 'Phone', 'Role', 'Do not import']
const KEY = { Name: 'name', Email: 'email', Company: 'company', Country: 'country', Phone: 'phone', Role: 'role' }
const guess = (h) => IMPORT_FIELDS.find((f) => h.toLowerCase().includes(f.toLowerCase())) ?? (/(mail)/i.test(h) ? 'Email' : /(org|account)/i.test(h) ? 'Company' : /(title|job)/i.test(h) ? 'Role' : 'Do not import')
function parseCsv(text) {
  const rows = []
  let row = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') quoted = false; else cell += ch }
    else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((x) => x.trim()))
}

function ImportModal({ open, onClose }) {
  const [step, setStep] = useState(1)
  const [file, setFile] = useState(null) // { name, head, rows }
  const [map, setMap] = useState([])
  const [dupes, setDupes] = useState('Update existing contact')
  const [product, setProduct] = useState(PRODUCTS[0].name)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const input = useRef(null)
  const close = () => { setStep(1); setFile(null); setResult(null); setError(''); onClose() }
  const pick = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => {
      const [head, ...rows] = parseCsv(String(reader.result))
      if (!head || !rows.length) { setError('This file has no rows. The first line must be the column names.'); setFile(null); return }
      setError(''); setFile({ name: f.name, head, rows }); setMap(head.map(guess))
    }
    reader.readAsText(f)
    e.target.value = ''
  }
  const hasEmail = map.includes('Email')
  const run = () => {
    const pid = PRODUCTS.find((p) => p.name === product).id
    const res = { created: 0, updated: 0, skipped: 0 }
    const made = []
    file.rows.forEach((r) => {
      const rec = {}
      map.forEach((f, i) => { if (KEY[f] && r[i]?.trim()) rec[KEY[f]] = r[i].trim() })
      if (!isEmail(rec.email)) { res.skipped++; return }
      const old = findContact(rec.email)
      if (old) { if (dupes === 'Skip row') res.skipped++; else { patchContact(old.id, { ...rec, last: 'Updated by import · just now' }); res.updated++ } return }
      made.push(addContact({ name: rec.name || rec.email.split('@')[0], ...rec, products: { [pid]: { s: 'visitor' } }, source: 'Import (CSV)', last: 'Imported · just now' }).id)
      res.created++
    })
    if (made.length) linkCompanies(made)
    setResult(res); setStep(3)
  }
  const sample = () => exportCsv('contacts-sample.csv', [['Full name', (r) => r[0]], ['Email', (r) => r[1]], ['Company', (r) => r[2]], ['Country', (r) => r[3]]], [['Jane Doe', 'jane@example.com', 'Example Ltd', 'Canada']])
  return (
    <Modal open={open} onClose={close} title="Import contacts" width={560}
      footer={step === 1
        ? <><Button onClick={close}>Cancel</Button><Button variant="primary" disabled={!file} onClick={() => setStep(2)}>Map columns</Button></>
        : step === 2 ? <><Button onClick={() => setStep(1)}>Back</Button><Button variant="primary" disabled={!hasEmail} onClick={run}>Import {file.rows.length} rows</Button></>
        : <Button variant="primary" onClick={close}>Close</Button>}>
      {step === 1 && (
        <div className="stack">
          <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={pick} />
          <div className="crm-drop">
            <Upload strokeWidth={1.8} aria-hidden="true" />
            {file ? <><b className="strong">{file.name}</b><span className="small muted"><span className="ez-mono">{file.rows.length}</span> rows · <span className="ez-mono">{file.head.length}</span> columns</span></>
              : <span className="small muted">A CSV file with one contact per row and the column names on the first line.</span>}
            <div className="row"><Button size="sm" onClick={() => input.current?.click()}>{file ? 'Choose another file' : 'Choose CSV file'}</Button><Button size="sm" variant="ghost" icon={Download} onClick={sample}>Download sample</Button></div>
          </div>
          {error && <Alert tone="danger">{error}</Alert>}
          <div className="grid g2">
            <Field label="If the email already exists"><Select options={['Update existing contact', 'Skip row']} value={dupes} onChange={(e) => setDupes(e.target.value)} /></Field>
            <Field label="Product for new contacts" hint="They start as leads on it"><Select options={PRODUCTS.map((p) => p.name)} value={product} onChange={(e) => setProduct(e.target.value)} /></Field>
          </div>
        </div>
      )}
      {step === 2 && (
        <div className="stack sm">
          <div className="small muted crm-pad-b">Match the columns of {file.name} to contact fields.</div>
          {file.head.map((h, i) => (
            <div key={i} className="crm-map-row"><span className="small strong truncate">{h}</span><span className="muted" aria-hidden="true">→</span>
              <Select options={IMPORT_FIELDS} value={map[i]} aria-label={`Field for ${h}`} onChange={(e) => setMap((m) => m.map((x, j) => (j === i ? e.target.value : x)))} /></div>
          ))}
          {!hasEmail && <Alert tone="warning">Map one column to Email. Contacts are matched by email.</Alert>}
        </div>
      )}
      {step === 3 && result && (
        <div className="stack sm">
          <div className="row"><Check className="ok" size={16} strokeWidth={1.8} aria-hidden="true" /><b className="strong">Import finished</b></div>
          <div className="small muted"><span className="ez-mono">{result.created}</span> created · <span className="ez-mono">{result.updated}</span> updated · <span className="ez-mono">{result.skipped}</span> skipped{result.skipped ? ' (no valid email, or already a contact)' : ''}</div>
          <div className="small muted">New contacts are in the list now, with source “Import (CSV)”.</div>
        </div>
      )}
    </Modal>
  )
}

/** Add a contact, or edit one (contact given). prefill: { name?, email? } for a new one. */
function ContactModal({ open, contact, prefill, onClose, onSaved }) {
  const blank = () => contact
    ? { name: contact.name, email: contact.email, company: contact.company === '—' ? '' : contact.company, role: contact.role === '—' ? '' : contact.role, phone: contact.phone === '—' ? '' : contact.phone, country: contact.country === '—' ? '' : contact.country, owner: contact.owner, seats: contact.seats === '—' ? '' : contact.seats }
    : { name: '', email: '', company: '', product: 'acme-crm', s: 'visitor', owner: 'Sara Ali', ...prefill }
  const [f, setF] = useState(blank)
  const [tried, setTried] = useState(false)
  useEffect(() => { if (open) { setF(blank()); setTried(false) } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const dupe = isEmail(f.email) && findContact(f.email.trim())
  const taken = dupe && dupe.id !== contact?.id
  const errName = tried && !f.name.trim() ? 'Enter a name' : undefined
  const errEmail = taken ? `${dupe.name} already has this email` : tried && !isEmail(f.email) ? 'Enter a valid email' : undefined
  const save = () => {
    setTried(true)
    if (!f.name.trim() || !isEmail(f.email) || taken) return
    const dash = (v) => (v || '').trim() || '—'
    if (contact) {
      patchContact(contact.id, { name: f.name.trim(), email: f.email.trim(), company: dash(f.company), role: dash(f.role), phone: dash(f.phone), country: dash(f.country), owner: f.owner, seats: dash(f.seats) })
      toast('Contact saved'); onSaved?.(contact)
    } else {
      // Scoring applies to leads and trials only
      const c = addContact({ name: f.name.trim(), email: f.email.trim(), company: dash(f.company), owner: f.owner, score: ['visitor', 'trial'].includes(f.s) ? 0 : null, products: { [f.product]: { s: f.s } } })
      // With "create companies from email domains" on, a work email without a company gets its company.
      const linked = dash(f.company) === '—' && linkCompanies([c.id])
      toast(linked ? `${c.name} added to Contacts and linked to a company by email domain` : `${c.name} added to Contacts`); onSaved?.(c)
    }
  }
  return (
    <Modal open={open} onClose={onClose} title={contact ? 'Edit contact' : 'Add contact'}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{contact ? 'Save contact' : 'Add contact'}</Button></>}>
      <div className="stack">
        <div className="grid g2">
          <Field label="Full name" error={errName}><Input value={f.name} onChange={set('name')} placeholder="Jane Doe" /></Field>
          <Field label="Email" hint="Links chats and emails to this contact" error={errEmail}><Input type="email" value={f.email} onChange={set('email')} placeholder="jane@company.com" /></Field>
        </div>
        <Field label="Company"><Input value={f.company} onChange={set('company')} /></Field>
        {contact ? (
          <>
            <div className="grid g2">
              <Field label="Role"><Input value={f.role} onChange={set('role')} /></Field>
              <Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field>
              <Field label="Country"><Input value={f.country} onChange={set('country')} /></Field>
              <Field label="Seats"><Input value={f.seats} onChange={set('seats')} /></Field>
            </div>
            <Field label="Owner"><Select options={OWNERS} value={f.owner} onChange={set('owner')} /></Field>
          </>
        ) : (
          <div className="grid g3">
            <Field label="Product"><Pick options={PRODUCTS.map((p) => [p.id, p.name])} value={f.product} onChange={set('product')} /></Field>
            <Field label="Status"><Pick options={Object.entries(STATUS).map(([id, s]) => [id, s.label])} value={f.s} onChange={set('s')} /></Field>
            <Field label="Owner"><Select options={OWNERS} value={f.owner} onChange={set('owner')} /></Field>
          </div>
        )}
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
const BOOKING = {
  'Product demo': { slug: 'demo', mins: 45 },
  'Support call': { slug: 'support', mins: 30 },
}

function ContactRecord({ c, onBack }) {
  const navigate = useNavigate()
  const timeline = timelineOf(use(timelineStore), c)
  const allTasks = useTasks()
  const tasks = contactTasks(allTasks, c.id)
  const deals = useDeals().filter((d) => d.contact === c.name)
  const companies = use(companiesStore)
  const contacts = useContacts()
  const requestsAll = useRequests()
  const events = useEvents()
  const [kind, setKind] = useState('all')
  const [scoreAll, setScoreAll] = useState(false)
  const { hot } = use(scoringStore)
  const [note, setNote] = useState('')
  const [newTask, setNewTask] = useState('')
  const [email, setEmail] = useState(null) // null | { subject?, body? }
  const [dealOpen, setDealOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const [enrollOpen, setEnrollOpen] = useState(false)
  const [mergeOpen, setMergeOpen] = useState(false)
  const seqs = use(sequencesStore)
  const enrolled = enrollmentsOf(use(enrollStore), seqs, c.id)
  const company = companyOf(c, companies)
  const thread = threadFor(c)
  const requests = requestsFor(c)
  const next = upcomingMeeting(events, c.name)
  const log = (item) => logActivity(c, item)

  const bookingEmail = (type) => setEmail({
    subject: `Pick a time for your ${type.toLowerCase()}`,
    body: `Hi ${first(c.name)},\n\nPick a time that works for you (${BOOKING[type].mins} minutes):\nacme.ezydesk.com/book/${BOOKING[type].slug}\n\n${ME}`,
  })
  const target = (t) => (t.href ? [t.linkLabel || 'Open', t.href] : t.req ? ['Open request', requestHref(t.req)] : t.deal ? ['Open deal', dealHref(t.deal)] : t.thread && thread ? ['Open conversation', threadHref(thread)] : null)
  const shown = kind === 'all' ? timeline : timeline.filter((t) => t.kind === kind)

  const addNote = () => {
    if (!note.trim()) return
    log({ kind: 'note', title: 'Note', body: note.trim() })
    setNote('')
  }
  const setStatus = (pid, s) => {
    if (c.products[pid]?.s === s) return
    const pname = PRODUCTS.find((p) => p.id === pid).name
    log({ kind: 'tag', title: `Status changed on ${pname}`, body: `${STATUS[c.products[pid]?.s]?.label || 'None'} → ${STATUS[s].label}` })
    patchContact(c.id, { products: { ...c.products, [pid]: { ...(c.products[pid] || {}), s, note: s === 'trial' ? c.products[pid]?.note : undefined } }, last: 'Status changed · just now' })
  }
  const addTask = () => {
    if (!newTask.trim()) return
    addContactTask(c, newTask.trim())
    setNewTask('')
    toast('Task added. It is also in My work.', { label: 'Open My work', onClick: () => navigate('/home/my-work') })
  }
  const sendEmail = ({ subject, body, from }) => {
    const pid = Object.keys(c.products)[0] || 'acme-crm'
    const tag = c.products[pid]?.s || 'visitor'
    const href = addThread({
      id: `crm-${Date.now()}`, name: c.name, product: pid, tag, snippet: body.split('\n').find((l) => l.trim()) || subject, channel: 'email', subject,
      contact: { email: c.email, company: c.company !== '—' ? c.company : null, country: c.country, avatarName: c.name, tags: { [pid]: [tag] }, confidence: { level: 'Verified', how: 'CRM contact' } },
      messages: [
        { k: 'sys', vis: 'agent', icon: 'user', text: `Email sent from the contact record by ${ME}`, at: 'Just now' },
        { k: 'out', by: ME, text: body, at: 'Just now' },
      ],
    })
    log({ kind: 'email', title: `Email sent · "${subject}"`, body: `From ${from}. The reply will land in this conversation.`, href, linkLabel: 'Open conversation' })
    patchContact(c.id, { last: 'Email sent · just now' })
    setEmail(null)
    toast(`Email sent to ${c.email}`, { label: 'Open conversation', onClick: () => navigate(href) })
  }
  const remove = () => {
    removeContact(c.id)
    toast(`${c.name} deleted`)
    onBack()
  }
  const setConsent = (ch, st, label) => {
    const was = consentOf(c, ch)
    if (was.s === st) return
    patchContact(c.id, { consent: { ...(c.consent || {}), [ch]: { s: st, when: '17 Nov 2026', how: st === 'subscribed' ? `Added by ${first(ME)} with the contact's permission` : `Unsubscribed by ${first(ME)}` } } })
    log({ kind: 'tag', title: `${label} consent changed`, body: `${CONSENT_LABEL[was.s][0]} → ${CONSENT_LABEL[st][0]}` })
  }
  const stopSequence = (seq) => {
    const undo = unenroll(seq.id, c.id)
    log({ kind: 'email', title: `Unenrolled from "${seq.name}"`, body: 'No more emails from this sequence.' })
    toastUndo(`${c.name} unenrolled from "${seq.name}"`, undo)
  }
  const parts = c.score != null ? scoreParts(c) : null

  return (
    <>
      <div className="row crm-back">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={onBack}>Back to contacts</Button>
      </div>

      <div className="crm-record-head">
        <Avatar name={c.name} size={44} />
        <div className="grow">
          <h1 className="ez-page-title">{c.name}</h1>
          <div className="muted small">{[c.role, c.company, c.email].filter((x) => x && x !== '—').join(' · ')}</div>
        </div>
        <div className="row wrap">
          <Button icon={Mail} onClick={() => setEmail({})}>Send email</Button>
          <Button icon={MessageSquare} disabled={!thread} title={thread ? undefined : 'No conversation yet'} onClick={() => navigate(threadHref(thread))}>Open conversation</Button>
          <Menu align="right" width={250} trigger={<Button icon={CalendarPlus}>Book meeting <ChevronDown size={16} strokeWidth={1.8} aria-hidden="true" /></Button>}>
            <MenuLabel>Email a booking link</MenuLabel>
            <MenuItem icon={Send} onClick={() => bookingEmail('Product demo')}>Product demo · 45 min</MenuItem>
            <MenuItem icon={Send} onClick={() => bookingEmail('Support call')}>Support call · 30 min</MenuItem>
            <MenuLabel>Meet now or later</MenuLabel>
            <MenuItem icon={Video} onClick={() => navigate(`/meeting/room?with=${encodeURIComponent(c.name)}&title=${encodeURIComponent(`Call with ${c.name}`)}`)}>Start meeting now</MenuItem>
            <MenuItem icon={CalendarPlus} onClick={() => navigate(`/calendar/week?new=1&with=${encodeURIComponent(c.name)}`)}>Schedule in the calendar</MenuItem>
          </Menu>
          <Button variant="primary" icon={Plus} onClick={() => setDealOpen(true)}>{newLabel('deals', 'Add')}</Button>
          <Menu align="right" width={220} trigger={<Button variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More actions" />}>
            <MenuItem icon={Pencil} onClick={() => setEditOpen(true)}>Edit contact</MenuItem>
            <MenuItem icon={Mails} onClick={() => setEnrollOpen(true)}>Enroll in sequence</MenuItem>
            <MenuItem icon={Merge} onClick={() => setMergeOpen(true)}>Merge with another contact</MenuItem>
            <MenuSep />
            <MenuItem icon={Trash2} danger onClick={() => setDelOpen(true)}>Delete contact</MenuItem>
          </Menu>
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
            <div className="xs muted crm-pad-t">Status decides the inbox section, routing and sidebar for this person's chats.</div>
          </Panel>

          <Panel title="Marketing consent">
            <div className="stack sm">
              {CONSENT_CHANNELS.map(([ch, label]) => {
                const k = consentOf(c, ch)
                const [text, tone] = CONSENT_LABEL[k.s]
                return (
                  <div key={ch}>
                    <div className="row between">
                      <span className="small">{label}</span>
                      <Menu align="right" width={190} trigger={<button type="button" className="crm-chip-btn" aria-label={`${label} consent`}><Chip tone={tone}>{text}</Chip><ChevronDown size={12} strokeWidth={1.8} aria-hidden="true" /></button>}>
                        <MenuLabel>{label} marketing</MenuLabel>
                        <MenuItem onClick={() => setConsent(ch, 'subscribed', label)} right={k.s === 'subscribed' ? <Check size={16} strokeWidth={1.8} aria-hidden="true" /> : null}>Subscribed</MenuItem>
                        <MenuItem onClick={() => setConsent(ch, 'unsubscribed', label)} right={k.s === 'unsubscribed' ? <Check size={16} strokeWidth={1.8} aria-hidden="true" /> : null}>Unsubscribed</MenuItem>
                      </Menu>
                    </div>
                    {k.when && <div className="xs muted">{k.when} · {k.how}</div>}
                  </div>
                )
              })}
            </div>
            <div className="xs muted crm-pad-t">Campaigns only reach a channel the contact subscribed to.</div>
          </Panel>

          {parts && (
            <Panel title="Lead score">
              <div className="row between crm-pad-b"><ScoreBar score={c.score} />{c.score >= hot && <Chip tone="warn">Hot lead</Chip>}</div>
              <MiniStats items={[{ label: 'Fit', value: parts.fit }, { label: 'Engagement', value: parts.eng }]} />
              <div className="crm-sub ez-overline crm-pad-t">What changed it</div>
              <div className="stack sm small">
                {parts.history.slice(0, scoreAll ? undefined : 4).map(([when, label, pts], i) => (
                  <div key={i} className="row crm-top"><span className="crm-date">{when}</span><span className="grow">{label}</span><span className={`ez-mono ${pts < 0 ? 'bad' : ''}`}>{pts > 0 ? `+${pts}` : pts}</span></div>
                ))}
              </div>
              {parts.history.length > 4 && <button type="button" className="crm-link xs crm-pad-t" onClick={() => setScoreAll((x) => !x)}>{scoreAll ? 'Show less' : `Show all ${parts.history.length}`}</button>}
            </Panel>
          )}

          <Panel title="About" actions={<button type="button" className="crm-link xs" onClick={() => setEditOpen(true)}>Edit</button>}>
            <dl className="crm-props">
              <dt>Owner</dt><dd><span className="row crm-gap-sm"><Avatar name={c.owner} size={24} />{c.owner}</span></dd>
              <dt>Company</dt><dd>{c.company}</dd>
              <dt>Country</dt><dd>{c.country}</dd>
              <dt>Phone</dt><dd className="ez-mono">{c.phone}</dd>
              {c.emails?.length > 0 && <><dt>Other emails</dt><dd>{c.emails.join(', ')}</dd></>}
              <dt>Source</dt><dd>{c.source}</dd>
              <dt>Created</dt><dd className="ez-mono">{c.created}</dd>
            </dl>
            <div className="divider" />
            <div className="ez-overline crm-sub">Custom fields</div>
            <dl className="crm-props">
              <dt>Seats</dt><dd className="ez-mono">{c.seats}</dd>
              <dt>Use case</dt><dd>{c.useCase || '—'}</dd>
              <dt>Timezone</dt><dd className="ez-mono">{c.tz || '—'}</dd>
            </dl>
            {c.attrs && (
              <>
                <div className="divider" />
                <div className="ez-overline crm-sub">User attributes · from your app</div>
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
        <div className="crm-min0">
          <Panel pad={false}>
            <div className="crm-composer">
              <Textarea rows={2} placeholder={`Add a note about ${first(c.name)}…`} value={note} onChange={(e) => setNote(e.target.value)} className="crm-note-input" />
              <div className="row between crm-pad-t">
                <span className="xs muted">Notes are internal. They stay on this contact's timeline.</span>
                <Button size="sm" onClick={addNote} disabled={!note.trim()}>Save note</Button>
              </div>
            </div>
            <div className="crm-tl-tabs">
              <Tabs value={kind} onChange={setKind} items={[{ id: 'all', label: 'All activity' }, ...['chat', 'email', 'meeting', 'request', 'deal', 'note'].map((k) => ({ id: k, label: KIND[k].label }))]} />
            </div>
            <div className="crm-timeline">
              {shown.length === 0 && <Empty title={`No ${kind === 'all' ? 'activity' : KIND[kind].label.toLowerCase()} yet`}>{kind === 'note' ? 'Write the first note above.' : `What happens with ${first(c.name)} shows here as it happens.`}</Empty>}
              {shown.map((t) => {
                const K = KIND[t.kind].icon
                const link = target(t)
                return (
                  <div key={t.id} className="crm-tl-item">
                    <span className={`crm-tl-icon crm-k-${t.kind}`}><K strokeWidth={1.8} aria-hidden="true" /></span>
                    <div className="grow">
                      <div className="row between crm-top">
                        <b className="small strong">{t.title}</b>
                        <span className="ez-row__time">{t.when}</span>
                      </div>
                      <div className={`small crm-tl-body ${t.kind === 'note' ? 'crm-note' : 'muted'}`}>{t.body}</div>
                      {t.rec && (
                        <div className="row wrap crm-pad-t">
                          <Button size="sm" icon={PlayCircle} onClick={() => navigate(recordingHref(t.rec))}>Play recording</Button>
                          <Button size="sm" variant="ghost" icon={FileText} onClick={() => navigate(`${recordingHref(t.rec)}&tab=transcript`)}>Read transcript</Button>
                        </div>
                      )}
                      {link && <button type="button" className="crm-link xs crm-tl-link" onClick={() => navigate(link[1])}>{link[0]}</button>}
                      <div className="xs muted crm-tl-who">{t.who}</div>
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
                  const st = PIPELINES[d.pipeline]?.stages.find((s) => s.id === d.stage)
                  return (
                    <button key={d.id} type="button" className="crm-mini-card clickable" onClick={() => navigate(dealHref(d.id))}>
                      <span className="row between"><b className="small strong truncate">{d.name}</b><span className="small ez-mono">{money(d.value)}</span></span>
                      <span className="row between crm-pad-t-sm">
                        <Chip tone={d.stage === 'won' ? 'ok' : d.stage === 'lost' ? 'bad' : 'acc'}>{st?.label ?? d.stage}</Chip>
                        <span className="xs muted">Close <span className="ez-mono">{d.close}</span></span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </Panel>

          {enrolled.length > 0 && (
            <Panel title="Sequences">
              <div className="stack sm">
                {enrolled.map(({ seq, row }) => (
                  <div key={row.id} className="row between crm-top">
                    <div className="crm-min0">
                      <button type="button" className="crm-link small strong" onClick={() => navigate(`/crm/sequences?id=${seq.id}`)}>{seq.name}</button>
                      <div className="xs muted">{row.st === 'Active' ? `${row.step} · next ${row.next}` : `${row.st} · ${row.step}`}</div>
                    </div>
                    {row.st === 'Active' && <Button size="sm" variant="ghost" onClick={() => stopSequence(seq)}>Unenroll</Button>}
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {company && (
            <Panel title="Company" actions={<button type="button" className="crm-link xs" onClick={() => navigate(`/crm/companies?id=${company.id}`)}>Open company</button>}>
              <div className="row"><span className="crm-co-logo"><Building2 strokeWidth={1.8} aria-hidden="true" /></span><div><b className="small strong">{company.name}</b><div className="xs muted row crm-gap-xs"><Globe size={14} strokeWidth={1.8} aria-hidden="true" />{company.domain}</div></div></div>
              <div className="xs muted crm-pad-t"><span className="ez-mono">{companyContacts(company, contacts).length}</span> contacts · <span className="ez-mono">{companyRequests(company, requestsAll).length}</span> open requests{company.employees !== '—' && <> · <span className="ez-mono">{company.employees}</span> employees</>}</div>
            </Panel>
          )}

          <Panel title="Follow-up tasks">
            <div className="stack sm">
              {tasks.length === 0 && <div className="small muted">No tasks for {first(c.name)} yet.</div>}
              {tasks.map((t) => (
                <div key={t.id} className="row crm-top">
                  <Checkbox checked={t.done} label={t.title} onChange={(v) => setTaskDone(t.id, v)} />
                  <div className="grow">
                    <div className={`small ${t.done ? 'muted crm-done' : 'crm-task'}`}>{t.title}</div>
                    <div className={`xs ${t.bucket === 'overdue' && !t.done ? 'bad' : 'muted'}`}>{t.bucket === 'overdue' && !t.done ? 'Overdue · ' : ''}{t.due} · {first(t.assignee)}</div>
                  </div>
                </div>
              ))}
              <div className="row crm-pad-t-sm">
                <Input placeholder="Add a task" aria-label="Add a task" value={newTask} onChange={(e) => setNewTask(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addTask() }} />
                <Button size="sm" disabled={!newTask.trim()} onClick={addTask}>Add task</Button>
              </div>
              <div className="xs muted">These are real tasks: each one is also in its owner's My work.</div>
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
          </Panel>

          <Panel title="Linked">
            <div className="stack sm small">
              <div className="row"><MessageSquare size={16} strokeWidth={1.8} aria-hidden="true" className="muted" />
                {thread ? <button type="button" className="crm-link truncate" onClick={() => navigate(threadHref(thread))}>Conversation · {thread.subject || (thread.snippet || '').slice(0, 34) + '…'}</button> : <span className="muted">No conversation yet</span>}
              </div>
              {requests.length === 0 && <div className="row"><Ticket size={16} strokeWidth={1.8} aria-hidden="true" className="muted" /><span className="muted">No requests</span></div>}
              {requests.slice(0, 3).map((r) => (
                <div key={r.id} className="row"><Ticket size={16} strokeWidth={1.8} aria-hidden="true" className="muted" /><button type="button" className="crm-link truncate" onClick={() => navigate(requestHref(r.id))}><span className="ez-mono">#{r.id}</span> · {r.subject}</button><span className="xs muted crm-nowrap">{r.status}</span></div>
              ))}
              <div className="row"><Phone size={16} strokeWidth={1.8} aria-hidden="true" className="muted" />{next ? <button type="button" className="crm-link" onClick={() => navigate(`/calendar/week?event=${next.id}`)}>Next meeting · <span className="ez-mono">{fmtDay(dateOf(next))} {fmtH(next.start)}</span></button> : <span className="muted">No upcoming meeting</span>}</div>
            </div>
          </Panel>
        </div>
      </div>

      {email && <EmailModal c={c} preset={email} onClose={() => setEmail(null)} onSend={sendEmail} />}
      <DealModal open={dealOpen} contact={c} onClose={() => setDealOpen(false)}
        onSaved={(d) => {
          log({ kind: 'deal', title: `Deal added · ${d.name}`, body: `${PIPELINES[d.pipeline].label} · ${PIPELINES[d.pipeline].stages.find((s) => s.id === d.stage).label} · ${money(d.value)}`, deal: d.id })
          setDealOpen(false)
          toast(`Deal "${d.name}" added to the pipeline`, { label: 'Open deal', onClick: () => navigate(dealHref(d.id)) })
        }} />
      <ContactModal open={editOpen} contact={c} onClose={() => setEditOpen(false)} onSaved={() => setEditOpen(false)} />
      <EnrollModal open={enrollOpen} ids={[c.id]} onClose={() => setEnrollOpen(false)} onDone={(s, done) => { if (done.length) log({ kind: 'email', title: `Enrolled in "${s.name}"`, body: `First step: ${s.steps[0]?.label ?? '—'}` }) }} />
      {mergeOpen && <MergeModal pair={[c]} onClose={() => setMergeOpen(false)} onMerged={(keep) => { setMergeOpen(false); if (keep.id !== c.id) navigate(`/crm/contacts?id=${keep.id}`) }} />}
      <Confirm open={delOpen} title="Delete contact?" confirmLabel="Delete contact" danger onConfirm={remove} onClose={() => setDelOpen(false)}>
        {c.name}, the notes and the timeline are removed. Conversations, requests and deals stay where they are.
      </Confirm>
    </>
  )
}

function EmailModal({ c, preset, onClose, onSend }) {
  const templates = use(templatesStore)
  const [tpl, setTpl] = useState('Blank')
  const [from, setFrom] = useState('Rafi Hasan <rafi@acme.com>')
  const [subject, setSubject] = useState(preset.subject || '')
  const [body, setBody] = useState(preset.body || '')
  const rec = getRecordings().find((r) => r.contact === c.name)
  // Every merge field is filled before the email is shown, so no raw {{token}} can be sent.
  const fill = (s) => s
    .replace(/{{first_name}}/g, first(c.name)).replace(/{{company}}/g, c.company !== '—' ? c.company : 'your team').replace(/{{sender_name}}/g, ME)
    .replace(/{{booking_link}}/g, 'acme.ezydesk.com/book/support')
    .replace(/{{meeting_recording}}/g, rec ? `acme.ezydesk.com/r/${rec.id}` : '[no recorded meeting yet]')
    .replace(/{{meeting_action_items}}/g, rec ? rec.actions.map((a) => `- ${a.text}`).join('\n') : '[no action items yet]')
  const pick = (name) => {
    setTpl(name)
    const t = templates.find((x) => x.name === name)
    setSubject(t ? fill(t.subject) : ''); setBody(t ? fill(t.body) : '')
  }
  const valid = subject.trim() && body.trim()
  return (
    <Modal open onClose={onClose} title={`Email ${c.name}`} width={600}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Send} disabled={!valid} onClick={() => onSend({ subject: subject.trim(), body: body.trim(), from })}>Send email</Button></>}>
      <div className="stack">
        <div className="grid g2">
          <Field label="From"><Select options={['Rafi Hasan <rafi@acme.com>', 'Acme Support <support@acme.com>']} value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><div className="crm-static ez-mono">{c.email}</div></Field>
        </div>
        <Field label="Template"><Select options={['Blank', ...templates.map((t) => t.name)]} value={tpl} onChange={(e) => pick(e.target.value)} /></Field>
        <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={`e.g. Following up, ${first(c.name)}`} /></Field>
        <Field label="Message"><Textarea rows={7} value={body} onChange={(e) => setBody(e.target.value)} /></Field>
        <div className="xs muted">The email opens a conversation in Conversations, assigned to you. The reply lands there.</div>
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
    <Panel title="Orders" actions={<span className="xs muted row crm-gap-xs"><ShoppingBag size={14} strokeWidth={1.8} aria-hidden="true" />{o.store}</span>}>
      <div className="crm-pad-b">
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
              <div className="xs muted truncate crm-pad-t-sm">{r.date} · {r.items}</div>
              <div className="row wrap crm-gap-xs crm-pad-t-sm">
                {r.pay !== 'Paid' && <Chip>{r.pay}</Chip>}
                <Chip tone={FUL_TONE[r.ful]}>{r.ful}</Chip>
                {r.track && <span className="xs muted row crm-gap-xs"><Truck size={14} strokeWidth={1.8} aria-hidden="true" /><span className="ez-mono">{r.track}</span></span>}
              </div>
            </div>
          ))}
        </div>
      )}
      {o.count > 0 && <div className="xs muted crm-pad-t">Average order <span className="ez-mono">{money(o.aov)}</span>. Refunds, cancels and address changes are done from the conversation with the customer.</div>}
    </Panel>
  )
}

/* ---------------- Merge and duplicates (HubSpot: manage duplicate records) ---------------- */
const MERGE_ROWS = [['Email', (c) => c.email], ['Company', (c) => c.company], ['Owner', (c) => c.owner], ['Phone', (c) => c.phone], ['Source', (c) => c.source], ['Created', (c) => c.created]]

/** pair: [a] (pick the other one) or [a, b]. The primary record's values are kept; empty ones are filled from the other. */
function MergeModal({ pair, onClose, onMerged }) {
  const contacts = useContacts()
  const [otherId, setOtherId] = useState(pair[1]?.id ?? '')
  const a = contacts.find((x) => x.id === pair[0].id)
  const b = contacts.find((x) => x.id === otherId)
  const [keepId, setKeepId] = useState(a?.id)
  if (!a) return null
  const keep = keepId === b?.id ? b : a
  const other = keep === a ? b : a
  const go = () => {
    mergeContacts(keep, other)
    toast(`${other.name} merged into ${keep.name}`)
    onMerged(keep)
  }
  const options = contacts.filter((x) => x.id !== a.id).sort((x, y) => (dupeReason(a, y) ? 1 : 0) - (dupeReason(a, x) ? 1 : 0))
  return (
    <Modal open onClose={onClose} title="Merge contacts" width={620}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" icon={Merge} disabled={!b} onClick={go}>Merge contacts</Button></>}>
      <div className="stack">
        {!pair[1] && (
          <Field label="Merge with" hint={b && dupeReason(a, b) ? `${dupeReason(a, b)} as ${a.name}` : 'Look-alike contacts are listed first'}>
            <Pick options={[['', 'Choose a contact'], ...options.map((x) => [x.id, `${x.name} · ${x.email}`])]} value={otherId} onChange={(e) => setOtherId(e.target.value)} />
          </Field>
        )}
        {b && (
          <>
            <div className="small">Choose the primary record. Its values are kept; empty ones are filled from the other record.</div>
            <div className="crm-merge" role="radiogroup" aria-label="Primary record">
              {[a, b].map((x) => (
                <button key={x.id} type="button" role="radio" aria-checked={keep.id === x.id} className={`crm-ch-card ${keep.id === x.id ? 'on' : ''}`} onClick={() => setKeepId(x.id)}>
                  <span className="row crm-gap-sm"><Avatar name={x.name} size={24} /><b className="small strong truncate">{x.name}</b></span>
                  {MERGE_ROWS.map(([l, get]) => <span key={l} className="xs crm-merge-line"><span className="muted">{l}</span><span className="truncate">{get(x)}</span></span>)}
                </button>
              ))}
            </div>
            <Alert tone="warning">{other.name} is deleted after the merge, and this cannot be undone. Its email ({other.email}), timeline, deals, tasks and sequences move to {keep.name}.</Alert>
          </>
        )}
      </div>
    </Modal>
  )
}

function DuplicatesModal({ onClose, onReview }) {
  const contacts = useContacts()
  const [dismissed, setDismissed] = useState([])
  const pairs = duplicatePairs(contacts).filter(([a, b]) => !dismissed.includes(`${a.id}-${b.id}`))
  return (
    <Modal open onClose={onClose} title="Manage duplicates" width={620} footer={<Button onClick={onClose}>Close</Button>}>
      {pairs.length === 0 ? <Empty icon={CopyCheck} title="No duplicates found">Contacts are compared by name, phone number and email.</Empty> : (
        <div className="stack sm">
          <div className="small muted">Contacts that may be the same person, found by name, phone number and email.</div>
          {pairs.map(([a, b, why]) => (
            <div key={`${a.id}-${b.id}`} className="crm-field-row">
              <div className="grow crm-min0">
                <div className="small strong truncate">{a.name} · {b.name}</div>
                <div className="xs muted truncate">{why} · {a.email} · {b.email}</div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setDismissed((d) => [...d, `${a.id}-${b.id}`])}>Not a duplicate</Button>
              <Button size="sm" onClick={() => onReview([a, b])}>Review</Button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}
