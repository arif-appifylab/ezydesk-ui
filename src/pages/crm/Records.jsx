import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Building2, Globe, FolderKanban, CalendarClock, Video, Download, Pencil, Trash2, MoreHorizontal, Settings2, Timer, UserCog, MoveRight } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, AvatarStack, Table, Tabs, Segmented, Input, Select, Textarea, Switch, Drawer, Field, KpiRow, Modal, Confirm, Empty, Alert,
  Menu, MenuItem, MenuLabel, rowKeys,
} from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { useContacts, useDeals, patchDeal, removeDeal, logDeal, ensureDealBoard, dealBoardHref, patchContact, getContacts, addDeal } from '../../data/crm'
import { useEvents, eventHref } from '../../data/calendarStore'
import { useRequests } from '../tickets/store'
import { toast, toastUndo } from '../settings/toast'
import { PIPELINES, DEAL_FIELDS, money } from './data'
import {
  use, companiesStore, companySettingsStore, pipelineStore, patchIn, companyContacts, companyRequests, linkCompanies, idleDays, isIdle, missingFor,
} from './store'
import { contactHref, dealHref, recordingHref, requestHref } from './links'
import { StatusChip, MiniStats, Pick, DealModal, NotFound, OWNERS, exportCsv, shortDate, isoDate, SelectTable, BulkBar } from './parts'
import { getRecordings } from '../calendar/recStore'
import { useTasks } from '../../data/tasks'

const HEALTH = { good: ['Healthy', 'ok'], watch: ['Watch', 'warn'], risk: ['At risk', 'bad'], new: ['New', 'info'] }
const CLOSED = ['won', 'lost']
const first = (name) => name.split(' ')[0]
const stageOf = (d) => PIPELINES[d.pipeline]?.stages.find((s) => s.id === d.stage)

export function Companies() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const companies = use(companiesStore)
  const contacts = useContacts()
  const deals = useDeals()
  const requests = useRequests()
  const [q, setQ] = useState('')
  const [health, setHealth] = useState('all')
  const [editing, setEditing] = useState(null) // null | {} (new) | company
  const [del, setDel] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const open = params.get('id')
  const setOpen = (id) => setParams(id ? { id } : {})
  const rows = companies.filter((c) => (health === 'all' || c.health === health) && `${c.name} ${c.domain}`.toLowerCase().includes(q.trim().toLowerCase()))
  const people = (c) => companyContacts(c, contacts)
  const columns = [
    { key: 'name', label: 'Company', render: (c) => <span className="row crm-cell-name"><span className="crm-co-logo crm-co-logo--sm"><Building2 strokeWidth={1.8} aria-hidden="true" /></span><span className="strong truncate">{c.name}</span></span> },
    { key: 'domain', label: 'Domain', render: (c) => <span className="small muted">{c.domain}</span> },
    { key: 'status', label: 'Status', render: (c) => <span className="small">{c.status}</span> },
    { key: 'health', label: 'Health', render: (c) => <Chip tone={HEALTH[c.health][1]}>{HEALTH[c.health][0]}</Chip> },
    { key: 'contacts', label: 'Contacts', render: (c) => { const p = people(c); return p.length ? <span className="row crm-gap-sm"><AvatarStack names={p.map((x) => x.name)} size={24} /><span className="xs muted ez-mono">{p.length}</span></span> : <span className="muted">—</span> } },
    { key: 'tickets', label: 'Open requests', align: 'right', render: (c) => { const n = companyRequests(c, requests).length; return <span className={`ez-mono small ${n > 2 ? 'bad' : n ? '' : 'muted'}`}>{n}</span> } },
    { key: 'owner', label: 'Owner', render: (c) => <span className="row crm-gap-sm"><Avatar name={c.owner} size={24} /><span className="small">{first(c.owner)}</span></span> },
  ]
  const co = companies.find((c) => c.id === open)
  const coPeople = co ? people(co) : []
  const coDeals = co ? deals.filter((d) => d.company === co.name) : []
  const coReqs = co ? companyRequests(co, requests) : []
  const exportRows = () => {
    exportCsv('companies.csv', [['Company', (c) => c.name], ['Domain', (c) => c.domain], ['Status', (c) => c.status], ['Health', (c) => HEALTH[c.health][0]], ['Contacts', (c) => people(c).length], ['Owner', (c) => c.owner], ['Country', (c) => c.country]], rows)
    toast(`Exported ${rows.length} companies to companies.csv`)
  }
  const save = (c) => {
    if (companies.some((x) => x.id === c.id)) { patchIn(companiesStore, c.id, c); toast('Company saved') }
    else {
      companiesStore.set((cs) => [c, ...cs])
      // Contacts on its domain that have no company yet are attached to it.
      const dom = (c.domain || '').toLowerCase()
      contacts.filter((x) => dom && dom !== '—' && x.company === '—' && x.email.toLowerCase().endsWith(`@${dom}`)).forEach((x) => patchContact(x.id, { company: c.name }))
      const n = companyContacts(c, getContacts()).length
      toast(n ? `${c.name} added · ${n} ${n === 1 ? 'contact' : 'contacts'} matched by email domain` : `${c.name} added`)
      setOpen(c.id)
    }
    setEditing(null)
  }
  const remove = () => {
    companiesStore.set((cs) => cs.filter((x) => x.id !== del.id))
    toast(`${del.name} deleted`)
    setOpen(null)
  }

  return (
    <>
      <PageHeader title="Companies" subtitle="Accounts group contacts by company name and email domain."
        actions={(
          <>
            <Button variant="primary" icon={Plus} onClick={() => setEditing({})}>Add company</Button>
            <Menu align="right" width={210} trigger={<Button variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More actions" />}>
              <MenuItem icon={Settings2} onClick={() => setSettingsOpen(true)}>Company settings</MenuItem>
            </Menu>
          </>
        )} />
      {open && !co ? <NotFound what="Company" all="companies" onBack={() => setOpen(null)} /> : (
        <>
          <Tabs value={health} onChange={setHealth} items={[{ id: 'all', label: 'All' }, { id: 'good', label: 'Healthy' }, { id: 'watch', label: 'Watch' }, { id: 'risk', label: 'At risk' }, { id: 'new', label: 'New' }]} />
          <div className="ez-table-wrap">
            <div className="ez-table-toolbar">
              <div className="crm-toolbar-search"><Input icon={Search} placeholder="Search companies" aria-label="Search companies" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <span className="crm-table-count">{rows.length} of {companies.length}</span>
              <Button size="sm" variant="ghost" icon={Download} disabled={!rows.length} onClick={exportRows}>Export</Button>
            </div>
            {rows.length ? <Table columns={columns} rows={rows} onRowClick={(r) => setOpen(r.id)} />
              : <Empty icon={Building2} title="No companies match" action={<Button onClick={() => { setQ(''); setHealth('all') }}>Clear filters</Button>}>Try another search or health filter.</Empty>}
          </div>
        </>
      )}

      <Drawer open={!!co} onClose={() => setOpen(null)} title={co?.name}
        footer={co && <><Button variant="ghost" icon={Trash2} onClick={() => setDel(co)}>Delete company</Button><Button icon={Pencil} onClick={() => setEditing(co)}>Edit company</Button></>}>
        {co && (
          <div className="stack">
            <div className="row"><span className="crm-co-logo crm-co-logo--lg"><Building2 strokeWidth={1.8} aria-hidden="true" /></span>
              <div><b className="strong">{co.name}</b><div className="small muted row crm-gap-xs"><Globe size={14} strokeWidth={1.8} aria-hidden="true" />{[co.domain, co.country !== '—' && co.country, co.employees !== '—' && `${co.employees} employees`].filter(Boolean).join(' · ')}</div></div>
              <span className="grow" /><Chip tone={HEALTH[co.health][1]}>{HEALTH[co.health][0]}</Chip>
            </div>
            <MiniStats items={[
              { label: 'Open requests', value: coReqs.length },
              { label: 'Open deals', value: coDeals.filter((d) => !CLOSED.includes(d.stage)).length },
              { label: 'Owner', value: co.owner, text: true },
            ]} />
            <div>
              <div className="crm-sub ez-overline">Contacts</div>
              {coPeople.length === 0 && <div className="small muted">No contacts yet. Contacts with an @{co.domain} email are added automatically.</div>}
              {coPeople.map((c) => (
                <div key={c.id} className="row between crm-line">
                  <span className="row"><Avatar name={c.name} size={24} /><span><button type="button" className="crm-link small strong" onClick={() => navigate(contactHref(c.id))}>{c.name}</button><div className="xs muted">{c.role}</div></span></span>
                  <span className="row crm-gap-xs">{Object.entries(c.products).slice(0, 2).map(([pid, st]) => <StatusChip key={pid} st={{ s: st.s }} />)}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="crm-sub ez-overline">Open requests</div>
              {coReqs.length === 0 && <div className="small muted">No open requests.</div>}
              {coReqs.map((r) => (
                <div key={r.id} className="row between crm-line"><button type="button" className="crm-link small truncate" onClick={() => navigate(requestHref(r.id))}><span className="ez-mono">#{r.id}</span> · {r.subject}</button><span className="xs muted crm-nowrap">{r.status}</span></div>
              ))}
            </div>
            <div>
              <div className="crm-sub ez-overline">Deals</div>
              {coDeals.map((d) => (
                <div key={d.id} className="row between crm-line"><button type="button" className="crm-link small" onClick={() => navigate(dealHref(d.id))}>{d.name}</button><span className="row"><Chip>{stageOf(d)?.label ?? d.stage}</Chip><span className="small ez-mono">{money(d.value)}</span></span></div>
              ))}
              {coDeals.length === 0 && <div className="small muted">No deals.</div>}
            </div>
          </div>
        )}
      </Drawer>

      {settingsOpen && <CompanySettingsModal onClose={() => setSettingsOpen(false)} />}
      <CompanyModal open={!!editing} company={editing?.id ? editing : null} companies={companies} onClose={() => setEditing(null)} onSave={save} />
      <Confirm open={!!del} title="Delete company?" confirmLabel="Delete company" danger onConfirm={remove} onClose={() => setDel(null)}>
        {del?.name} is removed from Companies. Its contacts, deals and requests stay.
      </Confirm>
    </>
  )
}

/** HubSpot: automatically create and associate companies with contacts, by email domain. */
function CompanySettingsModal({ onClose }) {
  const [cfg, setCfg] = useState(() => companySettingsStore.get())
  const [domains, setDomains] = useState(cfg.excluded.join('\n'))
  const [existing, setExisting] = useState(false)
  const contacts = useContacts()
  const list = domains.split(/[\s,]+/).map((d) => d.trim().toLowerCase()).filter(Boolean)
  const waiting = contacts.filter((c) => c.company === '—' && !list.includes((c.email.split('@')[1] || '').toLowerCase())).length
  const save = () => {
    companySettingsStore.set({ auto: cfg.auto, excluded: list })
    const undo = cfg.auto && existing ? linkCompanies() : null
    onClose()
    if (undo) toastUndo(`Settings saved. ${undo.counts.contacts} ${undo.counts.contacts === 1 ? 'contact' : 'contacts'} linked, ${undo.counts.companies} ${undo.counts.companies === 1 ? 'company' : 'companies'} created.`, undo)
    else toast('Company settings saved')
  }
  return (
    <Modal open onClose={onClose} title="Company settings" width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save settings</Button></>}>
      <div className="stack">
        <div className="row between crm-top"><div><div className="small strong">Create companies from email domains</div><div className="xs muted">A new contact with a work email gets the company of its domain, created if needed.</div></div><Switch on={cfg.auto} onChange={(v) => setCfg((x) => ({ ...x, auto: v }))} label="Create companies from email domains" /></div>
        {cfg.auto && (
          <>
            <Field label="Never create companies for these domains" hint="One domain per line. Personal email providers belong here."><Textarea rows={4} value={domains} onChange={(e) => setDomains(e.target.value)} /></Field>
            <label className="row small crm-gap-sm"><input type="checkbox" className="ez-checkbox" checked={existing} onChange={(e) => setExisting(e.target.checked)} />Also apply to existing contacts<span className="xs muted">({waiting} with a work email and no company)</span></label>
          </>
        )}
      </div>
    </Modal>
  )
}

function CompanyModal({ open, company, companies, onClose, onSave }) {
  const blank = () => (company ? { ...company, country: company.country === '—' ? '' : company.country, employees: company.employees === '—' ? '' : company.employees }
    : { name: '', domain: '', owner: 'Sara Ali', country: '', employees: '', health: 'new', status: 'Lead' })
  const [f, setF] = useState(blank)
  useEffect(() => { if (open) setF(blank()) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const domain = f.domain.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/.*$/, '')
  const taken = f.name.trim() && companies.some((c) => c.id !== company?.id && c.name.toLowerCase() === f.name.trim().toLowerCase())
  const badDomain = domain && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)
  const valid = f.name.trim() && !taken && !badDomain
  const save = () => onSave({ ...f, id: company?.id ?? 'co' + Date.now(), name: f.name.trim(), domain: domain || '—', country: f.country.trim() || '—', employees: f.employees.trim() || '—' })
  return (
    <Modal open={open} onClose={onClose} title={company ? 'Edit company' : 'Add company'} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={save}>{company ? 'Save company' : 'Add company'}</Button></>}>
      <div className="stack">
        <Field label="Name" error={taken ? 'A company with this name already exists' : undefined}><Input value={f.name} onChange={set('name')} placeholder="e.g. Brightway" /></Field>
        <Field label="Domain" hint="Contacts with an email on this domain show under the company" error={badDomain ? 'Enter a domain like brightway.com' : undefined}><Input value={f.domain === '—' ? '' : f.domain} onChange={set('domain')} placeholder="brightway.com" /></Field>
        <div className="grid g2">
          <Field label="Owner"><Select options={OWNERS} value={f.owner} onChange={set('owner')} /></Field>
          <Field label="Country"><Input value={f.country} onChange={set('country')} /></Field>
          <Field label="Employees"><Input value={f.employees} onChange={set('employees')} placeholder="10–50" /></Field>
          <Field label="Health"><Pick options={Object.entries(HEALTH).map(([id, h]) => [id, h[0]])} value={f.health} onChange={set('health')} /></Field>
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
  const deals = useDeals()
  const companies = use(companiesStore)
  const events = useEvents()
  const allTasks = useTasks()
  const deal = deals.find((d) => d.id === open)
  const dealTasks = deal ? allTasks.filter((t) => t.dealId === deal.id) : []
  const [pipeline, setPipeline] = useState(deal?.pipeline || 'new-business')
  // A link to a deal in the other pipeline switches the board to it.
  useEffect(() => { if (deal && deal.pipeline !== pipeline) setPipeline(deal.pipeline) }, [deal?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)
  const [lostAsk, setLostAsk] = useState(null)
  const [newOpen, setNewOpen] = useState(false)
  const [del, setDel] = useState(null)
  const [view, setView] = useState('board')
  const [need, setNeed] = useState(null) // { id, stage, fields } : required fields before a stage move
  const [rulesOpen, setRulesOpen] = useState(false)
  const [selected, setSelected] = useState([])
  const [bulkDel, setBulkDel] = useState(false)
  const [q, setQ] = useState('')
  const [ownerF, setOwnerF] = useState('Any owner')
  const rules = use(pipelineStore)

  const P = PIPELINES[pipeline]
  const inPipe = deals.filter((d) => d.pipeline === pipeline)
  const openDeals = inPipe.filter((d) => !CLOSED.includes(d.stage))
  const prob = (d) => stageOf(d)?.prob ?? 0
  const pipeValue = openDeals.reduce((a, d) => a + d.value, 0)
  const forecast = openDeals.reduce((a, d) => a + (d.value * prob(d)) / 100, 0)
  const wonAll = inPipe.filter((d) => d.stage === 'won')
  const wonNov = wonAll.filter((d) => (d.wonAt || '').includes('Nov'))
  const lostAll = inPipe.filter((d) => d.stage === 'lost')
  const closed = wonAll.length + lostAll.length

  const label = (d, stage) => PIPELINES[d.pipeline].stages.find((s) => s.id === stage)?.label ?? stage
  // Close date is set to today when a deal is won or lost (HubSpot default deal properties).
  const TODAY_CLOSE = { close: '17 Nov', closeKey: '2026-11-17' }
  const move = (id, stage, { quiet } = {}) => {
    const d = deals.find((x) => x.id === id)
    if (!d || d.stage === stage || !PIPELINES[d.pipeline].stages.some((s) => s.id === stage)) return false
    // Stage requirements: ask for the missing fields first (HubSpot required properties per stage).
    const miss = missingFor(d, stage, rules)
    if (miss.length) { if (!quiet) setNeed({ id, stage, fields: miss }); return false }
    if (stage === 'lost') { setLostAsk({ id }); return true }
    const before = { stage: d.stage, reason: d.reason, wonAt: d.wonAt, activity: d.activity, close: d.close, closeKey: d.closeKey }
    if (stage === 'won') {
      patchDeal(id, { stage, reason: undefined, wonAt: '17 Nov', next: '', ...TODAY_CLOSE })
      const boardId = ensureDealBoard(id, { cards: rules.boardCards })
      const name = `${d.company || d.name} onboarding`
      logDeal(id, `Won · board "${d.project || name}" created`)
      const href = dealBoardHref({ boardId })
      if (!quiet) toast(`Deal won. Board "${d.project || name}" created.`, href ? { label: 'Open board', onClick: () => navigate(href) } : undefined)
      return true
    }
    patchDeal(id, { stage, reason: undefined, wonAt: undefined })
    logDeal(id, `Moved from ${label(d, d.stage)} to ${label(d, stage)} by Rafi`)
    if (!quiet) toastUndo(`${d.name} moved to ${label(d, stage)}`, () => patchDeal(id, before))
    return true
  }
  const fillAndMove = (vals) => {
    const { id, stage } = need
    patchDeal(id, vals)
    logDeal(id, `${Object.keys(vals).map((k) => DEAL_FIELDS[k]).join(', ')} filled in to move to ${label(deals.find((x) => x.id === id), stage)}`)
    setNeed(null)
    // The store is updated synchronously; read the fresh deal through the next render.
    setTimeout(() => moveRef.current(id, stage))
  }
  const moveRef = useRef(move)
  moveRef.current = move
  // Table view: search, owner filter and bulk edit.
  const tableRows = inPipe.filter((d) => (ownerF === 'Any owner' || d.owner === ownerF) && `${d.name} ${d.contact} ${d.company}`.toLowerCase().includes(q.trim().toLowerCase()))
  const picked = deals.filter((d) => selected.includes(d.id) && d.pipeline === pipeline)
  const bulkOwner = (owner) => {
    const before = picked.map((d) => [d.id, d.owner])
    picked.forEach((d) => { patchDeal(d.id, { owner }); logDeal(d.id, `Owner changed to ${owner} by Rafi`) })
    toastUndo(`${picked.length} ${picked.length === 1 ? 'deal' : 'deals'} assigned to ${owner}`, () => before.forEach(([id, o]) => patchDeal(id, { owner: o })))
  }
  const bulkStage = (stage) => {
    const before = picked.map((d) => ({ id: d.id, stage: d.stage, wonAt: d.wonAt, activity: d.activity, close: d.close, closeKey: d.closeKey }))
    const moved = picked.filter((d) => d.stage !== stage && move(d.id, stage, { quiet: true }))
    const blocked = picked.filter((d) => d.stage !== stage && missingFor(d, stage, rules).length)
    const msg = `${moved.length} moved to ${P.stages.find((s) => s.id === stage).label}${blocked.length ? `. ${blocked.length} need fields first: open ${blocked.length === 1 ? 'it' : 'them'} to fill in` : ''}`
    if (moved.length) toastUndo(msg, () => before.forEach(({ id, ...b }) => patchDeal(id, b))); else toast(msg)
  }
  const bulkDelete = () => {
    const gone = [...picked]
    gone.forEach((d) => removeDeal(d.id))
    setSelected([])
    toastUndo(`${gone.length} ${gone.length === 1 ? 'deal' : 'deals'} deleted`, () => gone.forEach((d) => addDeal(d)))
  }
  const tableCols = [
    { key: 'name', label: 'Deal', render: (d) => <span className="strong">{d.name}</span> },
    { key: 'stage', label: 'Stage', render: (d) => <Chip tone={d.stage === 'won' ? 'ok' : d.stage === 'lost' ? 'bad' : undefined}>{stageOf(d)?.label ?? d.stage}</Chip> },
    { key: 'value', label: 'Value', align: 'right', render: (d) => <span className="ez-mono small">{money(d.value)}</span> },
    { key: 'close', label: 'Close', render: (d) => <span className="ez-mono small">{d.close || '—'}</span> },
    { key: 'contact', label: 'Contact', render: (d) => <span className="small">{d.contact}</span> },
    { key: 'owner', label: 'Owner', render: (d) => <span className="row crm-gap-sm"><Avatar name={d.owner} size={24} /><span className="small">{first(d.owner)}</span></span> },
    { key: 'idle', label: 'Last activity', align: 'right', render: (d) => <span className={`ez-mono small ${!CLOSED.includes(d.stage) && isIdle(d, rules) ? 'bad' : 'muted'}`}>{idleDays(d) === 0 ? 'Today' : `${idleDays(d)}d ago`}</span> },
  ]
  const markLost = (reason) => {
    const d = deals.find((x) => x.id === lostAsk.id)
    const before = { stage: d.stage, reason: d.reason, wonAt: d.wonAt, activity: d.activity, close: d.close, closeKey: d.closeKey }
    patchDeal(d.id, { stage: 'lost', reason, wonAt: undefined, ...TODAY_CLOSE })
    logDeal(d.id, `Marked lost by Rafi · ${reason}`)
    setLostAsk(null)
    toastUndo('Deal marked lost', () => patchDeal(d.id, before))
  }
  const remove = () => { removeDeal(del.id); toast(`Deal "${del.name}" deleted`); setOpen(null) }
  const idleCount = openDeals.filter((d) => isIdle(d, rules)).length
  const edit = (k) => (e) => patchDeal(deal.id, { [k]: e.target.value })
  const rec = deal && getRecordings().find((r) => r.deal === deal.name)
  const event = deal?.event && events.find((e) => e.id === deal.event)
  const company = deal && companies.find((c) => c.name === deal.company)
  const boardHref = deal && dealBoardHref(deal)

  return (
    <div className="crm-fill">
      <PageHeader title="Deals" subtitle="Drag a deal to another stage, or open it and pick the stage. A won deal gets a delivery board."
        actions={(
          <>
            <Button variant="primary" icon={Plus} onClick={() => setNewOpen(true)}>Add deal</Button>
            <Menu align="right" width={210} trigger={<Button variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More actions" />}>
              <MenuItem icon={Settings2} onClick={() => setRulesOpen(true)}>Pipeline settings</MenuItem>
            </Menu>
          </>
        )} />
      <div className="crm-tabs-row">
        <Tabs value={pipeline} onChange={(p) => { setPipeline(p); setSelected([]) }} items={Object.entries(PIPELINES).map(([id, p]) => ({ id, label: p.label }))} />
        <Segmented size="sm" value={view} onChange={setView} items={[{ id: 'board', label: 'Board' }, { id: 'table', label: 'Table' }]} />
      </div>
      <KpiRow items={[
        { label: 'Open pipeline', value: money(pipeValue), delta: `${openDeals.length} ${openDeals.length === 1 ? 'deal' : 'deals'}${idleCount ? ` · ${idleCount} idle` : ''}` },
        { label: 'Weighted forecast', value: money(Math.round(forecast)), delta: 'By stage probability' },
        { label: 'Won in November', value: money(wonNov.reduce((a, d) => a + d.value, 0)), delta: `${wonNov.length} ${wonNov.length === 1 ? 'deal' : 'deals'}` },
        { label: 'Win rate', value: closed ? `${Math.round((wonAll.length / closed) * 100)}%` : '—', delta: closed ? `${wonAll.length} won · ${lostAll.length} lost` : 'No closed deals yet' },
      ]} />

      {open && !deal ? <NotFound what="Deal" all="deals" onBack={() => setOpen(null)} /> : view === 'table' ? (
        <div className="ez-table-wrap">
          <div className="ez-table-toolbar">
            <div className="crm-toolbar-search"><Input icon={Search} placeholder="Search deals" aria-label="Search deals" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="crm-toolbar-sel"><Select options={['Any owner', ...OWNERS]} value={ownerF} onChange={(e) => setOwnerF(e.target.value)} aria-label="Owner" /></div>
            <span className="crm-table-count">{tableRows.length} of {inPipe.length}</span>
          </div>
          {tableRows.length ? <SelectTable columns={tableCols} rows={tableRows} selected={selected} onSelect={setSelected} onRowClick={(d) => setOpen(d.id)} />
            : <Empty icon={Search} title="No deals match" action={<Button onClick={() => { setQ(''); setOwnerF('Any owner') }}>Clear filters</Button>}>Try another search or owner.</Empty>}
          <BulkBar count={picked.length} onClear={() => setSelected([])}>
            <Menu width={200} trigger={<Button size="sm" variant="ghost" icon={UserCog}>Change owner</Button>}>
              {OWNERS.map((o) => <MenuItem key={o} onClick={() => bulkOwner(o)}>{o}</MenuItem>)}
            </Menu>
            <Menu width={200} trigger={<Button size="sm" variant="ghost" icon={MoveRight}>Move to stage</Button>}>
              <MenuLabel>{P.label}</MenuLabel>
              {P.stages.filter((s) => s.id !== 'lost').map((s) => <MenuItem key={s.id} onClick={() => bulkStage(s.id)}>{s.label}</MenuItem>)}
            </Menu>
            <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setBulkDel(true)}>Delete</Button>
          </BulkBar>
        </div>
      ) : (
        <div className="crm-board">
          {P.stages.map((s) => {
            const items = inPipe.filter((d) => d.stage === s.id)
            return (
              <div key={s.id} className={`crm-col ${over === s.id ? 'over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setOver(s.id) }} onDragLeave={() => setOver(null)}
                onDrop={() => { if (drag) move(drag, s.id); setDrag(null); setOver(null) }}>
                <div className="crm-col-head" title={rules[pipeline]?.rot?.[s.id] ? `Deals here show as idle after ${rules[pipeline].rot[s.id]} days without activity` : undefined}>
                  <b className="small strong">{s.label}</b><span className="xs muted ez-mono">{s.prob}%</span>
                  <span className="grow" /><span className="xs muted ez-mono">{money(items.reduce((a, d) => a + d.value, 0))}</span>
                </div>
                <div className="crm-col-body">
                  {items.length === 0 && <div className="xs muted crm-col-empty">No deals in this stage</div>}
                  {items.map((d) => (
                    <div key={d.id} className={`crm-deal ${isIdle(d, rules) ? 'crm-deal--idle' : ''}`} role="button" aria-label={`Open deal ${d.name}`} draggable
                      onDragStart={(e) => { e.dataTransfer.setData('text/plain', d.id); setDrag(d.id) }} onDragEnd={() => setDrag(null)}
                      onClick={() => setOpen(d.id)} {...rowKeys(() => setOpen(d.id))}>
                      <div className="small strong">{d.name}</div>
                      <div className="row between crm-pad-t-sm">
                        <span className="small ez-mono">{money(d.value)}</span>
                        <Avatar name={d.owner} size={24} />
                      </div>
                      <div className="xs muted crm-pad-t-sm">{d.contact} · {d.product}</div>
                      {d.next && <div className="xs muted row crm-gap-xs crm-pad-t-sm"><CalendarClock size={14} strokeWidth={1.8} aria-hidden="true" />{d.next}</div>}
                      {d.stage === 'won' && d.project && <div className="xs ok row crm-gap-xs crm-pad-t-sm"><FolderKanban size={14} strokeWidth={1.8} aria-hidden="true" />Board: {d.project}</div>}
                      {d.stage === 'lost' && d.reason && <div className="xs bad crm-pad-t-sm">{d.reason}</div>}
                      {isIdle(d, rules) && <div className="xs bad row crm-gap-xs crm-pad-t-sm"><Timer size={14} strokeWidth={1.8} aria-hidden="true" />Idle {idleDays(d)} days</div>}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Drawer open={!!deal} onClose={() => setOpen(null)} title={deal?.name}
        footer={deal && (
          <>
            <Button variant="ghost" icon={Trash2} className="crm-foot-left" onClick={() => setDel(deal)}>Delete deal</Button>
            {CLOSED.includes(deal.stage)
              ? <Button onClick={() => move(deal.id, PIPELINES[deal.pipeline].stages[0].id)}>Reopen deal</Button>
              : <><Button onClick={() => move(deal.id, 'lost')}>Mark lost</Button><Button variant="primary" onClick={() => move(deal.id, 'won')}>Mark won</Button></>}
          </>
        )}>
        {deal && (
          <div className="stack">
            <MiniStats items={[
              { label: 'Value', value: money(deal.value) },
              { label: 'Probability', value: `${prob(deal)}%` },
              { label: 'Close date', value: deal.close || '—' },
            ]} />
            {!CLOSED.includes(deal.stage) && isIdle(deal, rules) && <Alert tone="warning" icon={Timer}>No activity for {idleDays(deal)} days. Deals in {stageOf(deal)?.label} go idle after {rules[deal.pipeline].rot[deal.stage]} days.</Alert>}
            {deal.stage === 'won' && (
              <Alert tone="success" icon={FolderKanban}>Won{deal.wonAt ? ` on ${deal.wonAt}` : ''}. Delivery runs on the board <b>{deal.project}</b>.
                {boardHref && <div className="crm-pad-t-sm"><button type="button" className="crm-link" onClick={() => navigate(boardHref)}>Open board</button></div>}</Alert>
            )}
            <Field label="Deal name"><Input value={deal.name} onChange={edit('name')} /></Field>
            <div className="grid g2">
              <Field label="Stage"><Pick options={PIPELINES[deal.pipeline].stages.map((s) => [s.id, s.label])} value={deal.stage} onChange={(e) => move(deal.id, e.target.value)} /></Field>
              <Field label="Value (USD)"><Input type="number" min="0" value={deal.value} onChange={(e) => patchDeal(deal.id, { value: Math.max(0, Number(e.target.value) || 0) })} /></Field>
              <Field label="Close date"><Input type="date" value={deal.closeKey ?? isoDate(deal.close)} onChange={(e) => patchDeal(deal.id, { closeKey: e.target.value, close: shortDate(e.target.value) })} /></Field>
              <Field label="Owner"><Select options={OWNERS} value={deal.owner} onChange={edit('owner')} /></Field>
              <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={deal.product} onChange={edit('product')} /></Field>
              <Field label="Next step"><Input value={deal.next} onChange={edit('next')} placeholder="e.g. Send proposal" /></Field>
            </div>
            <dl className="crm-props">
              <dt>Contact</dt><dd><button type="button" className="crm-link" onClick={() => navigate(contactHref(deal.contact))}>{deal.contact}</button></dd>
              <dt>Company</dt><dd>{company ? <button type="button" className="crm-link" onClick={() => navigate(`/crm/companies?id=${company.id}`)}>{deal.company}</button> : deal.company || '—'}</dd>
              {event && <><dt>Meeting</dt><dd><button type="button" className="crm-link" onClick={() => navigate(eventHref(event.id))}>{event.title}</button></dd></>}
              {deal.reason && <><dt>Loss reason</dt><dd>{deal.reason}</dd></>}
            </dl>
            {dealTasks.length > 0 && (
              <div>
                <div className="crm-sub ez-overline">Tasks</div>
                <div className="stack sm small">
                  {dealTasks.map((t) => (
                    <div key={t.id} className="row crm-top">
                      <span className="crm-date">{t.done ? 'Done' : t.due}</span>
                      <button type="button" className={`crm-link${t.done ? ' muted' : ''}`} onClick={() => navigate(`/home/my-work?tab=${t.done ? 'done' : t.bucket}&task=${t.id}`)}>{t.title}</button>
                      <span className="muted">· {t.assignee}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div>
              <div className="crm-sub ez-overline">Activity</div>
              <div className="stack sm small">
                {rec && <div className="row"><span className="crm-date">{rec.date.split(' · ')[0]}</span><Video size={14} strokeWidth={1.8} aria-hidden="true" className="muted" /><button type="button" className="crm-link" onClick={() => navigate(recordingHref(rec.id))}>{rec.title} · AI notes</button></div>}
                {(deal.activity || []).map(([when, text], i) => <div key={i} className="row crm-top"><span className="crm-date">{when}</span><span>{text}</span></div>)}
              </div>
            </div>
            <div className="xs muted">Changes save as you type.</div>
          </div>
        )}
      </Drawer>

      <LostModal ask={lostAsk} onClose={() => setLostAsk(null)} onSave={markLost} />
      {need && <RequiredModal need={need} deal={deals.find((x) => x.id === need.id)} stageLabel={label(deals.find((x) => x.id === need.id), need.stage)} onClose={() => setNeed(null)} onSave={fillAndMove} />}
      {rulesOpen && <PipelineSettings onClose={() => setRulesOpen(false)} />}
      <Confirm open={bulkDel} title={`Delete ${picked.length} ${picked.length === 1 ? 'deal' : 'deals'}?`} confirmLabel="Delete deals" danger onConfirm={bulkDelete} onClose={() => setBulkDel(false)}>
        The deals and their activity are removed from the pipeline. Contacts and companies stay.
      </Confirm>
      <DealModal open={newOpen} pipeline={pipeline} onClose={() => setNewOpen(false)}
        onSaved={(d) => { setPipeline(d.pipeline); setNewOpen(false); toast(`Deal "${d.name}" added`, { label: 'Open deal', onClick: () => navigate(dealHref(d.id)) }) }} />
      <Confirm open={!!del} title="Delete deal?" confirmLabel="Delete deal" danger onConfirm={remove} onClose={() => setDel(null)}>
        “{del?.name}” and its activity are removed from the pipeline. The contact and company stay.
      </Confirm>
    </div>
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

/** A stage needs fields the deal does not have yet: fill them in, then the move goes ahead. */
function RequiredModal({ need, deal, stageLabel, onClose, onSave }) {
  const [v, setV] = useState(() => ({ value: deal?.value || '', close: deal?.closeKey ?? isoDate(deal?.close), next: deal?.next || '' }))
  const ok = need.fields.every((k) => (k === 'value' ? Number(v.value) > 0 : String(v[k] || '').trim()))
  const save = () => onSave(Object.fromEntries(need.fields.map((k) => (k === 'value' ? ['value', Number(v.value)] : k === 'close' ? ['close', shortDate(v.close)] : [k, v[k].trim()])).concat(need.fields.includes('close') ? [['closeKey', v.close]] : [])))
  return (
    <Modal open onClose={onClose} title={`Fill in to move to ${stageLabel}`} width={440}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ok} onClick={save}>Save and move</Button></>}>
      <div className="stack">
        <div className="small muted">Deals in {stageLabel} need {need.fields.map((k) => DEAL_FIELDS[k].toLowerCase()).join(', ')}. You can change what each stage needs in Pipeline settings.</div>
        {need.fields.includes('value') && <Field label="Value (USD)"><Input type="number" min="1" value={v.value} onChange={(e) => setV((x) => ({ ...x, value: e.target.value }))} /></Field>}
        {need.fields.includes('close') && <Field label="Close date"><Input type="date" min="2026-11-17" value={v.close} onChange={(e) => setV((x) => ({ ...x, close: e.target.value }))} /></Field>}
        {need.fields.includes('next') && <Field label="Next step"><Input value={v.next} onChange={(e) => setV((x) => ({ ...x, next: e.target.value }))} placeholder="e.g. Send revised terms" /></Field>}
      </div>
    </Modal>
  )
}

/** Per stage: idle limit (Pipedrive rotting) and required fields; the delivery board a won deal starts with. */
function PipelineSettings({ onClose }) {
  const [r, setR] = useState(() => pipelineStore.get())
  const [pipe, setPipe] = useState('new-business')
  const [cards, setCards] = useState(r.boardCards.join('\n'))
  const stages = PIPELINES[pipe].stages.filter((s) => !['lost'].includes(s.id))
  const setRot = (id, days) => setR((x) => ({ ...x, [pipe]: { ...x[pipe], rot: { ...x[pipe].rot, [id]: days } } }))
  const toggleReq = (id, k) => setR((x) => {
    const cur = x[pipe].required?.[id] || []
    return { ...x, [pipe]: { ...x[pipe], required: { ...x[pipe].required, [id]: cur.includes(k) ? cur.filter((y) => y !== k) : [...cur, k] } } }
  })
  const save = () => { pipelineStore.set({ ...r, boardCards: cards.split('\n').map((l) => l.trim()).filter(Boolean) }); toast('Pipeline settings saved'); onClose() }
  return (
    <Modal open onClose={onClose} title="Pipeline settings" width={640}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save settings</Button></>}>
      <div className="stack">
        <Tabs value={pipe} onChange={setPipe} items={Object.entries(PIPELINES).map(([id, p]) => ({ id, label: p.label }))} />
        <div className="ez-table-scroll">
          <table className="ez-table">
            <thead><tr><th>Stage</th><th>Idle after</th>{Object.values(DEAL_FIELDS).map((l) => <th key={l}>Needs {l.toLowerCase()}</th>)}</tr></thead>
            <tbody>
              {stages.map((s) => (
                <tr key={s.id}>
                  <td className="small strong">{s.label}</td>
                  <td>{s.id === 'won' ? <span className="xs muted">—</span> : <span className="row crm-gap-sm"><input type="number" min="0" className="vela-input ez-kit-control crm-pts" value={r[pipe].rot?.[s.id] ?? ''} placeholder="Off" onChange={(e) => setRot(s.id, e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)))} aria-label={`Idle days for ${s.label}`} /><span className="xs muted">days</span></span>}</td>
                  {Object.keys(DEAL_FIELDS).map((k) => (
                    <td key={k}><input type="checkbox" className="ez-checkbox" checked={(r[pipe].required?.[s.id] || []).includes(k)} onChange={() => toggleReq(s.id, k)} aria-label={`${s.label} needs ${DEAL_FIELDS[k].toLowerCase()}`} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="xs muted">Won and lost deals get today as their close date.</div>
        <Field label="Delivery board for a won deal" hint="One card per line. {contact} is replaced by the deal's contact."><Textarea rows={4} value={cards} onChange={(e) => setCards(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}
