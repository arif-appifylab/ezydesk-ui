import './orgs.css'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search, Eye, Ban, RotateCcw, CalendarPlus, Gauge, UserCog, Download, Trash2, Undo2, ArrowLeft, MoreHorizontal,
  ShieldAlert, Clock, ExternalLink, CheckCircle2, Circle, Mail, Phone, Globe, LogOut, Send,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Input, Select, Tabs, Table, KpiRow, Panel, Field, Textarea, Avatar, Progress, Empty,
  Menu, MenuItem, Switch, Checkbox, cx,
} from '../../../../components/ui'
import { STAFF_ME } from '../../data'
import { OrgName, StatusChip, ConfirmModal, Meter, fmt, useOrgs, initials, Health } from '../../admin-kit'
import { useImpersonation, toast } from '../../Shell'
import {
  DEFAULT_LIMITS, ORG_LIMITS, LIMIT_LABELS, LIMIT_UNITS, STORAGE_USED, CHANNELS_USED, membersOf, productsOf, channelsOf,
  MODULES, modulesOf, ORG_FLAGS, NOTES, ACTIVITY, IMP_HISTORY, SETUP_STEPS, SETUP,
} from './org-data'

const now = () => `Today ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
const limitsOf = (o) => ({ ...DEFAULT_LIMITS, ...ORG_LIMITS[o.id], ...o.limits })
const usageOf = (o) => ({ seats: o.seats, products: o.products, channels: CHANNELS_USED[o.id] ?? 1, chats: o.chats30, ai: o.aiActions30, storage: STORAGE_USED[o.id] ?? 1, api: Math.round(o.chats30 / 40) })

/* activity + notes the staff add during this tab */
const extraActivity = {}
const notesStore = { ...NOTES }
const logActivity = (id, text) => { extraActivity[id] = [[now(), text, `EzyDesk staff · ${STAFF_ME.name}`], ...(extraActivity[id] ?? [])] }

const LISTS = {
  all: { title: 'All organizations', sub: 'Every organization on EzyDesk', filter: () => true },
  trials: { title: 'In trial', sub: 'Organizations in their 14-day trial', filter: (o) => o.status === 'trial' },
  'at-risk': { title: 'At risk', sub: 'Health score under 50: falling usage, disconnected channels or no sign-ins', filter: (o) => o.status === 'at-risk' },
  suspended: { title: 'Suspended', sub: 'Members cannot sign in and channels are paused until reactivated', filter: (o) => o.status === 'suspended' },
  deletion: { title: 'Pending deletion', sub: 'Organizations scheduled for permanent deletion', filter: (o) => o.status === 'deletion' },
}

/* ================= action modals ================= */
function useActions() {
  const [action, setAction] = useState(null) // { type, org }
  const open = (type, org) => setAction({ type, org })
  return { action, open, close: () => setAction(null) }
}

function OrgActions({ action, close }) {
  const [, update] = useOrgs()
  const { start } = useImpersonation()
  const [opt, setOpt] = useState({})
  const o = action?.org
  if (!o) return null
  const set = (k) => (e) => setOpt((s) => ({ ...s, [k]: e?.target ? e.target.value : e }))
  const done = (msg, activity) => { if (activity) logActivity(o.id, activity); toast(msg); setOpt({}); close() }
  const common = { open: true, onClose: () => { setOpt({}); close() } }
  const members = membersOf(o)

  switch (action.type) {
    case 'impersonate':
      return (
        <ConfirmModal {...common} title={`Impersonate ${o.name}`} confirmLabel="Start session"
          body={<>You will see EzyDesk as <b>{o.owner}</b> (owner) sees it. Every page you open and every change you make is recorded in the impersonation log{o.status === 'suspended' ? <>. The organization is suspended, so the session is <b>read-only</b></> : null}.</>}
          onConfirm={(reason) => { start(o, reason); done(`Session started for ${o.name}. End it from the banner at the top.`, `Impersonation started: ${reason}`) }}>
          <div className="grid g2">
            <Field label="Session length"><Select value={opt.len ?? '30 minutes'} onChange={set('len')} options={['30 minutes', '1 hour', '2 hours']} /></Field>
            <Field label="Access"><Select value={opt.access ?? (o.status === 'suspended' ? 'Read-only' : 'Read and write')} onChange={set('access')} options={o.status === 'suspended' ? ['Read-only'] : ['Read and write', 'Read-only']} /></Field>
          </div>
          <label className="row small"><Checkbox checked label="Notify owner" /> Email {o.owner} that EzyDesk support accessed the workspace</label>
        </ConfirmModal>
      )
    case 'suspend':
      return (
        <ConfirmModal {...common} danger title={`Suspend ${o.name}`} confirmLabel="Suspend organization"
          body={<>All {o.seats} members are signed out and cannot sign in. Channels stop sending and receiving, the chat widget hides on {o.domain}, and automations and AI agents pause. Data is kept.</>}
          onConfirm={(reason) => { update(o.id, { prevStatus: o.status, status: 'suspended', suspendReason: reason }); done(`${o.name} is suspended`, `Suspended: ${reason}`) }}>
          <Field label="Category"><Select value={opt.cat ?? 'Abuse or spam'} onChange={set('cat')} options={['Abuse or spam', 'Terms of service violation', 'Security concern', 'Owner request', 'Legal request']} /></Field>
          <label className="row small"><Checkbox checked label="Email the owner" /> Email {o.owner} with the reason and how to appeal</label>
        </ConfirmModal>
      )
    case 'reactivate':
      return (
        <ConfirmModal {...common} title={`Reactivate ${o.name}`} confirmLabel="Reactivate"
          body={<>Members can sign in again and channels reconnect. Suspended for: <b>{o.suspendReason ?? 'not recorded'}</b>.</>}
          onConfirm={(reason) => { update(o.id, { status: o.prevStatus && o.prevStatus !== 'suspended' ? o.prevStatus : 'active', suspendReason: null }); done(`${o.name} is active again`, `Reactivated: ${reason}`) }} />
      )
    case 'extend':
      return (
        <ConfirmModal {...common} title={`Extend trial for ${o.name}`} confirmLabel="Extend trial"
          body={<>Trial currently ends on <b>{o.trialEnds}</b>.</>} reasonPlaceholder="For example: waiting on WhatsApp Business verification from Meta"
          onConfirm={(reason) => {
            const days = Number((opt.days ?? '7 days').split(' ')[0]); const [d, m] = o.trialEnds.split(' ')
            const end = new Date(`${d} ${m} 2026`); end.setDate(end.getDate() + days)
            const label = end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
            update(o.id, { trialEnds: label }); done(`Trial for ${o.name} now ends on ${label}`, `Trial extended by ${days} days to ${label}: ${reason}`)
          }}>
          <Field label="Extend by"><Select value={opt.days ?? '7 days'} onChange={set('days')} options={['7 days', '14 days', '30 days']} /></Field>
        </ConfirmModal>
      )
    case 'limits': {
      const cur = limitsOf(o)
      const val = (k) => opt[k] ?? cur[k]
      return (
        <ConfirmModal {...common} title={`Change limits for ${o.name}`} confirmLabel="Save limits"
          body="Changes apply right away. Overrides show in Limits & quotas › Org overrides."
          onConfirm={(reason) => {
            const next = Object.fromEntries(Object.keys(DEFAULT_LIMITS).map((k) => [k, Number(val(k))]))
            update(o.id, { limits: next, limitsExpire: opt.exp ?? '31 Dec 2026' }); done(`Limits updated for ${o.name}`, `Limits changed until ${opt.exp ?? '31 Dec 2026'}: ${reason}`)
          }}>
          <div className="grid g2">
            {Object.keys(DEFAULT_LIMITS).map((k) => (
              <Field key={k} label={`${LIMIT_LABELS[k]}${LIMIT_UNITS[k] ? ' (GB)' : ''}`} hint={`Default ${fmt(DEFAULT_LIMITS[k])}`}>
                <Input type="number" min="0" value={val(k)} onChange={set(k)} />
              </Field>
            ))}
            <Field label="Override expires"><Select value={opt.exp ?? '31 Dec 2026'} onChange={set('exp')} options={['31 Dec 2026', '31 Jan 2027', '31 Mar 2027', 'Never']} /></Field>
          </div>
        </ConfirmModal>
      )
    }
    case 'owner': {
      const others = members.filter((m) => m.role !== 'Owner')
      const pick = opt.to ?? others[0]?.name
      return (
        <ConfirmModal {...common} title={`Reset owner of ${o.name}`} confirmLabel="Change owner"
          body={<>The current owner <b>{o.owner}</b> becomes an admin. The new owner gets an email to confirm and must set up two-factor sign-in.</>}
          reasonPlaceholder="For example: previous owner left the company, verified by video call with the CEO"
          disabled={!pick} onConfirm={(reason) => { update(o.id, { owner: pick }); done(`${pick} is now the owner of ${o.name}`, `Owner changed from ${o.owner} to ${pick}: ${reason}`) }}>
          <Field label="New owner"><Select value={pick} onChange={set('to')} options={others.map((m) => m.name)} /></Field>
        </ConfirmModal>
      )
    }
    case 'export':
      return (
        <ConfirmModal {...common} title={`Export data for ${o.name}`} confirmLabel="Start export"
          body={<>We build a ZIP of JSON and CSV files. When it is ready, a download link valid for 7 days goes to <b>{o.owner}</b> (owner).</>}
          reasonPlaceholder="For example: owner request, ticket #4822"
          onConfirm={(reason) => { update(o.id, { exportState: 'Ready · link sent to owner' }); done(`Export for ${o.name} is ready. Download link emailed to ${o.owner}.`, `Data export created: ${reason}`) }}>
          <div className="adm-orgs-checks">
            {['Conversations and messages', 'Contacts, companies and deals', 'Requests and projects', 'Help center and docs', 'Settings and automations', 'Audit log'].map((x) => (
              <label key={x} className="row small"><Checkbox checked label={x} />{x}</label>
            ))}
          </div>
        </ConfirmModal>
      )
    case 'delete': {
      const ok = (opt.confirm ?? '').trim() === o.name
      return (
        <ConfirmModal {...common} danger title={`Schedule deletion of ${o.name}`} confirmLabel="Schedule deletion" disabled={!ok}
          body={<>The organization is suspended now and <b>permanently deleted</b> at the end of the grace period: all conversations, contacts, files and settings. You can cancel until then.</>}
          onConfirm={(reason) => {
            const days = Number((opt.days ?? '14 days').split(' ')[0]); const d = new Date('2026-11-17'); d.setDate(d.getDate() + days)
            const label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
            update(o.id, { prevStatus: o.status, status: 'deletion', deletionOn: label }); done(`${o.name} will be deleted on ${label}`, `Deletion scheduled for ${label}: ${reason}`)
          }}>
          <Field label="Grace period"><Select value={opt.days ?? '14 days'} onChange={set('days')} options={['7 days', '14 days', '30 days']} /></Field>
          <Field label={<>Type <b>{o.name}</b> to confirm</>}><Input value={opt.confirm ?? ''} onChange={set('confirm')} placeholder={o.name} /></Field>
        </ConfirmModal>
      )
    }
    case 'undelete':
      return (
        <ConfirmModal {...common} title={`Cancel deletion of ${o.name}`} confirmLabel="Cancel deletion"
          body={<>Deletion on <b>{o.deletionOn}</b> is cancelled and the organization becomes active again.</>}
          onConfirm={(reason) => { update(o.id, { status: o.prevStatus && o.prevStatus !== 'deletion' ? o.prevStatus : 'active', deletionOn: null }); done(`Deletion of ${o.name} cancelled`, `Deletion cancelled: ${reason}`) }} />
      )
    default: return null
  }
}

/** Action menu items for one org; used in the list row menu and the detail header. */
function ActionItems({ o, open }) {
  return (<>
    <MenuItem icon={Eye} onClick={() => open('impersonate', o)}>Impersonate…</MenuItem>
    {o.status === 'trial' && <MenuItem icon={CalendarPlus} onClick={() => open('extend', o)}>Extend trial…</MenuItem>}
    <MenuItem icon={Gauge} onClick={() => open('limits', o)}>Change limits…</MenuItem>
    <MenuItem icon={UserCog} onClick={() => open('owner', o)}>Reset owner…</MenuItem>
    <MenuItem icon={Download} onClick={() => open('export', o)}>Export data…</MenuItem>
    <div className="divider" style={{ margin: '6px 0' }} />
    {o.status === 'suspended' ? <MenuItem icon={RotateCcw} onClick={() => open('reactivate', o)}>Reactivate…</MenuItem>
      : o.status !== 'deletion' && <MenuItem icon={Ban} onClick={() => open('suspend', o)}><span className="adm-orgs-danger">Suspend…</span></MenuItem>}
    {o.status === 'deletion' ? <MenuItem icon={Undo2} onClick={() => open('undelete', o)}>Cancel deletion…</MenuItem>
      : <MenuItem icon={Trash2} onClick={() => open('delete', o)}><span className="adm-orgs-danger">Schedule deletion…</span></MenuItem>}
  </>)
}

/* ================= list ================= */
function OrgList({ kind, onOpen, actions }) {
  const [orgs] = useOrgs()
  const [q, setQ] = useState('')
  const [type, setType] = useState('All types')
  const [country, setCountry] = useState('All countries')
  const [status, setStatus] = useState('Any status')
  const [sort, setSort] = useState('Newest first')
  const L = LISTS[kind]
  const base = orgs.filter(L.filter)
  const types = ['All types', ...new Set(orgs.map((o) => o.type))]
  const countries = ['All countries', ...new Set(orgs.map((o) => o.country))].sort((a, b) => (a.startsWith('All') ? -1 : b.startsWith('All') ? 1 : a.localeCompare(b)))
  const statusMap = { Active: 'active', Trial: 'trial', 'At risk': 'at-risk', Suspended: 'suspended', 'Pending deletion': 'deletion' }
  const rows = base
    .filter((o) => !q || `${o.name} ${o.domain} ${o.owner}`.toLowerCase().includes(q.toLowerCase()))
    .filter((o) => type === 'All types' || o.type === type)
    .filter((o) => country === 'All countries' || o.country === country)
    .filter((o) => status === 'Any status' || o.status === statusMap[status])
    .sort((a, b) => sort === 'Most chats' ? b.chats30 - a.chats30 : sort === 'Lowest health' ? a.health - b.health : sort === 'Name A–Z' ? a.name.localeCompare(b.name) : new Date(b.created) - new Date(a.created))

  const quick = (o) => {
    if (o.status === 'trial') return <Button size="sm" onClick={() => actions.open('extend', o)}>Extend trial</Button>
    if (o.status === 'suspended') return <Button size="sm" onClick={() => actions.open('reactivate', o)}>Reactivate</Button>
    if (o.status === 'deletion') return <Button size="sm" onClick={() => actions.open('undelete', o)}>Cancel deletion</Button>
    if (o.status === 'at-risk') return <Button size="sm" icon={Eye} onClick={() => actions.open('impersonate', o)}>Impersonate</Button>
    return null
  }
  const cols = [
    { key: 'name', label: 'Organization', render: (o) => <OrgName org={o} /> },
    { key: 'status', label: 'Status', render: (o) => <StatusChip status={o.status} /> },
    { key: 'owner', label: 'Owner', render: (o) => <span className="row"><Avatar name={o.owner} size={22} /><span className="truncate">{o.owner}</span></span> },
  ]
  if (kind === 'trials') cols.push(
    { key: 'trialEnds', label: 'Trial ends', render: (o) => <span className="row"><Clock size={14} className="faint" />{o.trialEnds}</span> },
    { key: 'setup', label: 'Setup', width: 150, render: (o) => { const s = SETUP[o.id]; const n = s ? s.done.length : 3; return <div className="row"><Progress value={(n / SETUP_STEPS.length) * 100} /><span className="small muted" style={{ flex: 'none' }}>{n}/{SETUP_STEPS.length}</span></div> } },
  )
  else if (kind === 'suspended') cols.push({ key: 'reason', label: 'Reason', render: (o) => <span className="small">{o.suspendReason}</span> })
  else if (kind === 'deletion') cols.push({ key: 'del', label: 'Deleted on', render: (o) => <Chip tone="bad">{o.deletionOn}</Chip> })
  else cols.push(
    { key: 'seats', label: 'Seats', align: 'right' },
    { key: 'chats30', label: 'Chats 30d', align: 'right', render: (o) => fmt(o.chats30) },
    { key: 'aiActions30', label: 'AI actions 30d', align: 'right', render: (o) => fmt(o.aiActions30) },
  )
  cols.push(
    { key: 'health', label: 'Health', width: 110, render: (o) => <Health value={o.health} /> },
    { key: 'created', label: 'Created', render: (o) => <span className="muted small adm-kit-nowrap">{o.created}</span> },
    { key: 'act', label: '', align: 'right', render: (o) => (
      <span className="adm-orgs-rowact" onClick={(e) => e.stopPropagation()}>
        {quick(o)}
        <Menu align="right" width={220} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${o.name}`} />}>
          <ActionItems o={o} open={actions.open} />
        </Menu>
      </span>
    ) },
  )

  const kpis = kind === 'all' ? [
    { label: 'Organizations', value: '128', delta: '+9 this month', trend: 'up' },
    { label: 'Active', value: '105' }, { label: 'In trial', value: '14' }, { label: 'At risk', value: '6' }, { label: 'Suspended or pending deletion', value: '3' },
  ] : null

  return (
    <>
      <PageHeader title={L.title} subtitle={L.sub} actions={<Button icon={Download} onClick={() => toast(`CSV of ${rows.length} organizations downloaded`)}>Export CSV</Button>} />
      {kpis && <KpiRow items={kpis} />}
      <div className="adm-orgs-toolbar">
        <Input icon={Search} placeholder="Search by name, domain or owner" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search organizations" />
        {kind === 'all' && <Select value={status} onChange={(e) => setStatus(e.target.value)} options={['Any status', ...Object.keys(statusMap)]} aria-label="Status" />}
        <Select value={type} onChange={(e) => setType(e.target.value)} options={types} aria-label="Type" />
        <Select value={country} onChange={(e) => setCountry(e.target.value)} options={countries} aria-label="Country" />
        <Select value={sort} onChange={(e) => setSort(e.target.value)} options={['Newest first', 'Most chats', 'Lowest health', 'Name A–Z']} aria-label="Sort" />
      </div>
      <Panel pad={false}>
        {rows.length === 0
          ? <Empty title={base.length === 0 ? `No organizations ${kind === 'all' ? '' : L.title.toLowerCase()}` : 'No organizations match these filters'}>{base.length > 0 && <Button size="sm" variant="ghost" onClick={() => { setQ(''); setType('All types'); setCountry('All countries'); setStatus('Any status') }}>Clear filters</Button>}</Empty>
          : <Table rows={rows} columns={cols} onRowClick={(o) => onOpen(o.id)} />}
        {kind === 'all' && rows.length > 0 && (
          <div className="adm-orgs-foot small muted"><span>Showing 1–{rows.length} of {rows.length === base.length ? 128 : rows.length}</span><span className="row"><Button size="sm" disabled>Previous</Button><Button size="sm" disabled={rows.length !== base.length} onClick={() => toast('Demo data shows the first page only', 'info')}>Next</Button></span></div>
        )}
      </Panel>
    </>
  )
}

/* ================= detail ================= */
function KV({ items }) {
  return <dl className="adm-orgs-kv">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}

function OrgDetail({ org: o, onBack, actions }) {
  const [tab, setTab] = useState('overview')
  const { active } = useImpersonation()
  const [notes, setNotes] = useState(notesStore[o.id] ?? [])
  const [draft, setDraft] = useState('')
  const members = membersOf({ ...o })
  const lim = limitsOf(o); const use = usageOf(o)
  const near = Object.keys(lim).filter((k) => use[k] / lim[k] >= 0.8)
  const activity = [...(extraActivity[o.id] ?? []), ...(ACTIVITY[o.id] ?? ACTIVITY.default)]
  const setup = SETUP[o.id] ?? { done: [0, 1, 2, 3, 4, 5, 6] }
  const [modules, setModules] = useState(() => modulesOf(o))
  const imping = active?.org.id === o.id

  const tabs = [
    { id: 'overview', label: 'Overview' }, { id: 'members', label: 'Members' },
    { id: 'products', label: 'Products & channels' }, { id: 'usage', label: 'Usage vs limits' },
    { id: 'flags', label: 'Feature flags' }, { id: 'notes', label: 'Notes' }, { id: 'activity', label: 'Activity' },
  ]
  return (
    <>
      <button className="adm-orgs-back small" onClick={onBack}><ArrowLeft size={14} />Back to list</button>
      <div className="adm-orgs-head">
        <span className="adm-org-logo lg">{initials(o.name)}</span>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row wrap"><h1 className="ez-page-title">{o.name}</h1><StatusChip status={o.status} />{imping && <Chip tone="warn">You are impersonating</Chip>}</div>
          <div className="small muted row wrap" style={{ gap: 12, marginTop: 2 }}>
            <span className="row" style={{ gap: 4 }}><Globe size={13} />{o.domain}</span><span>{o.type}</span><span>{o.country}</span><span>Org ID {o.id}</span>
          </div>
        </div>
        <div className="row">
          <Button variant="primary" icon={Eye} onClick={() => actions.open('impersonate', o)} disabled={imping}>{imping ? 'Session active' : 'Impersonate'}</Button>
          <Menu align="right" width={220} trigger={<Button icon={MoreHorizontal}>Actions</Button>}><ActionItems o={o} open={actions.open} /></Menu>
        </div>
      </div>

      {o.status === 'suspended' && <div className="adm-orgs-banner bad"><ShieldAlert /><span className="grow"><b>Suspended.</b> {o.suspendReason}</span><Button size="sm" onClick={() => actions.open('reactivate', o)}>Reactivate</Button></div>}
      {o.status === 'deletion' && <div className="adm-orgs-banner bad"><Trash2 /><span className="grow"><b>Permanent deletion on {o.deletionOn}.</b> Members are signed out and channels are disconnected.</span><Button size="sm" onClick={() => actions.open('undelete', o)}>Cancel deletion</Button></div>}
      {o.status === 'trial' && <div className="adm-orgs-banner info"><Clock /><span className="grow">Trial ends on <b>{o.trialEnds}</b>. Setup {setup.done.length} of {SETUP_STEPS.length} steps done.</span><Button size="sm" onClick={() => actions.open('extend', o)}>Extend trial</Button></div>}
      {o.status === 'at-risk' && <div className="adm-orgs-banner warn"><ShieldAlert /><span className="grow"><b>Health {o.health}.</b> Chats down 71% in 30 days, email channel disconnected, no agent sign-ins for 9 days.</span><Link className="btn sm" to="/orgs/onboarding">Setup checklist</Link></div>}

      <Tabs value={tab} onChange={setTab} items={tabs} className="adm-orgs-tabs" />

      <div className="adm-orgs-body">
        {tab === 'overview' && (
          <div className="grid g21">
            <div className="stack" style={{ gap: 14 }}>
              <KpiRow items={[
                { label: 'Chats (30 days)', value: fmt(o.chats30) }, { label: 'AI actions (30 days)', value: fmt(o.aiActions30) },
                { label: 'Seats used', value: `${o.seats} / ${lim.seats}` }, { label: 'Health score', value: o.health },
              ]} />
              <Panel title="Organization">
                <KV items={[
                  ['Owner', <span className="row"><Avatar name={o.owner} size={20} />{o.owner}</span>],
                  ['Owner email', members[0].email], ['Created', o.created], ['Products', o.products], ['Channels', CHANNELS_USED[o.id] ?? 1],
                  ['Data region', o.country === 'United States' || o.country === 'Mexico' ? 'US (Virginia)' : o.country === 'Bangladesh' || o.country === 'India' || o.country === 'Japan' ? 'Asia (Singapore)' : 'EU (Frankfurt)'],
                  ['Owner 2FA', <Chip tone="ok">On</Chip>], ['Last data export', o.exportState ?? 'Never'],
                  ['Limit overrides', o.limits || ORG_LIMITS[o.id] ? `Yes, until ${o.limitsExpire ?? '31 Dec 2026'}` : 'Uses defaults'],
                ]} />
              </Panel>
            </div>
            <div className="stack" style={{ gap: 14 }}>
              <Panel title="Setup checklist" actions={<span className="small muted">{setup.done.length}/{SETUP_STEPS.length}</span>}>
                <ul className="adm-orgs-check">
                  {SETUP_STEPS.map((s, i) => <li key={s} className={setup.done.includes(i) ? 'done' : ''}>{setup.done.includes(i) ? <CheckCircle2 /> : <Circle />}{s}</li>)}
                </ul>
              </Panel>
              <Panel title="Recent activity" actions={<button className="small muted" onClick={() => setTab('activity')}>All</button>}>
                <ul className="adm-orgs-feed">{activity.slice(0, 4).map(([w, t], i) => <li key={i}><span>{t}</span><small>{w}</small></li>)}</ul>
              </Panel>
            </div>
          </div>
        )}

        {tab === 'members' && (
          <Panel pad={false} title={`${members.length} of ${o.seats} members shown`} actions={<Link className="small muted" to="/users/all">Manage in Users</Link>}>
            <Table rows={members} columns={[
              { key: 'name', label: 'Name', render: (m) => <span className="row"><Avatar name={m.name} size={26} /><span><b>{m.name}</b><div className="xs muted">{m.email}</div></span></span> },
              { key: 'role', label: 'Role', render: (m) => m.role === 'Owner' ? <Chip tone="acc">Owner</Chip> : m.role },
              { key: 'twofa', label: '2FA', render: (m) => m.twofa ? <Chip tone="ok">On</Chip> : <Chip tone="warn">Off</Chip> },
              { key: 'seen', label: 'Last seen', render: (m) => <span className="muted">{m.seen}</span> },
            ]} />
          </Panel>
        )}

        {tab === 'products' && (
          <div className="grid g2">
            <Panel title="Products" pad={false}>
              {productsOf(o).map(([n, t]) => (
                <div key={n} className="adm-orgs-line"><span className="adm-org-logo sm">{initials(n)}</span><b className="grow">{n}</b><Chip>{t}</Chip></div>
              ))}
            </Panel>
            <Panel title="Channels" pad={false}>
              {channelsOf(o).map((c) => (
                <div key={c.name} className="adm-orgs-line">
                  <span className="grow"><b>{c.name}</b><div className="xs muted">{c.addr}</div></span>
                  <Chip tone={c.status === 'Connected' ? 'ok' : c.status === 'Paused' ? undefined : 'bad'}>{c.status}</Chip>
                </div>
              ))}
            </Panel>
          </div>
        )}

        {tab === 'usage' && (
          <Panel title="Usage this cycle (1–30 Nov)" actions={<Button size="sm" icon={Gauge} onClick={() => actions.open('limits', o)}>Change limits</Button>}>
            <div className="adm-orgs-meters">
              {Object.keys(DEFAULT_LIMITS).map((k) => (
                <div key={k}>
                  <div className="row between small" style={{ marginBottom: 4 }}><b>{LIMIT_LABELS[k]}</b>{lim[k] !== DEFAULT_LIMITS[k] && <Chip tone="acc">Override</Chip>}</div>
                  <Meter used={use[k]} limit={lim[k]} unit={LIMIT_UNITS[k] ?? ''} />
                </div>
              ))}
            </div>
          </Panel>
        )}

        {tab === 'flags' && (
          <div className="grid g2">
            <Panel title="Modules" actions={<span className="small muted">{Object.values(modules).filter(Boolean).length} of {MODULES.length} on</span>}>
              {MODULES.map((m) => (
                <div key={m} className="adm-orgs-toggle"><span>{m}</span><Switch on={modules[m]} label={m} onChange={(v) => { setModules((s) => ({ ...s, [m]: v })); toast(`${m} turned ${v ? 'on' : 'off'} for ${o.name}`); logActivity(o.id, `${m} turned ${v ? 'on' : 'off'}`) }} /></div>
              ))}
            </Panel>
            <Panel title="Feature flags" actions={<Link className="small muted" to="/flags/flags">Flags & rollouts</Link>}>
              {ORG_FLAGS.map(([k, label], i) => (
                <div key={k} className="adm-orgs-toggle">
                  <span><span>{label}</span><div className="xs faint mono">{k}</div></span>
                  <Switch on={(o.health + i * 13) % 3 !== 0} label={label} onChange={(v) => toast(`${label} ${v ? 'enabled' : 'disabled'} for ${o.name}`)} />
                </div>
              ))}
            </Panel>
          </div>
        )}

        {tab === 'notes' && (
          <Panel title="Internal notes" actions={<span className="small muted">Only EzyDesk staff see these</span>}>
            <div className="stack">
              <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Add a note about ${o.name}`} style={{ minHeight: 72 }} />
              <div><Button size="sm" variant="primary" disabled={!draft.trim()} onClick={() => { const next = [{ by: STAFF_ME.name, when: now(), text: draft.trim() }, ...notes]; notesStore[o.id] = next; setNotes(next); setDraft(''); toast('Note added') }}>Add note</Button></div>
              {notes.length === 0 && <div className="small muted">No notes yet.</div>}
              {notes.map((n, i) => (
                <div key={i} className="adm-orgs-note"><div className="row xs muted" style={{ marginBottom: 4 }}><Avatar name={n.by} size={18} /><b className="strong">{n.by}</b>· {n.when}</div>{n.text}</div>
              ))}
            </div>
          </Panel>
        )}

        {tab === 'activity' && (
          <Panel pad={false}>
            <Table rows={activity.map(([when, what, who], i) => ({ id: i, when, what, who }))} columns={[
              { key: 'when', label: 'When', width: 130, render: (r) => <span className="muted small">{r.when}</span> },
              { key: 'what', label: 'Event' },
              { key: 'who', label: 'Area', render: (r) => <Chip tone={r.who.startsWith('EzyDesk') ? 'acc' : undefined}>{r.who}</Chip> },
            ]} />
          </Panel>
        )}
      </div>
    </>
  )
}

/* ================= impersonation log ================= */
function ImpLog({ orgs }) {
  const { log, active, stop } = useImpersonation()
  const byId = Object.fromEntries(orgs.map((o) => [o.id, o]))
  const rows = [
    ...log.map((l) => ({ ...l, orgObj: byId[l.org.id] ?? l.org, pages: l.endedAt ? 3 : null, live: active?.id === l.id })),
    ...IMP_HISTORY.map((h) => ({ ...h, orgObj: byId[h.org] })),
  ]
  return (
    <>
      <PageHeader title="Impersonation log" subtitle="Every time EzyDesk staff viewed an organization as its users. Kept for 2 years and shown to the org owner in their audit log." />
      <KpiRow items={[{ label: 'Sessions (30 days)', value: rows.length + 21 }, { label: 'Active now', value: active ? 1 : 0 }, { label: 'Median length', value: '18 min' }, { label: 'Staff with access', value: 4 }]} />
      <Panel pad={false}>
        <Table rows={rows} columns={[
          { key: 'org', label: 'Organization', render: (r) => <Link to={`/orgs/all?org=${r.orgObj.id}`} onClick={(e) => e.stopPropagation()}><OrgName org={r.orgObj} size="sm" sub={false} /></Link> },
          { key: 'by', label: 'Staff', render: (r) => <span className="row"><Avatar name={r.by} size={22} />{r.by}</span> },
          { key: 'reason', label: 'Reason', render: (r) => <span className="small">{r.reason}</span> },
          { key: 'startedAt', label: 'Started', render: (r) => <span className="small muted" style={{ whiteSpace: 'nowrap' }}>{r.startedAt}</span> },
          { key: 'endedAt', label: 'Ended', render: (r) => r.live ? <Chip tone="warn">Active</Chip> : <span className="small muted" style={{ whiteSpace: 'nowrap' }}>{r.endedAt}</span> },
          { key: 'pages', label: 'Pages viewed', align: 'right', render: (r) => r.live ? '—' : r.pages },
          { key: 'x', label: '', align: 'right', render: (r) => r.live && <Button size="sm" icon={LogOut} onClick={() => { stop(); toast(`Impersonation of ${r.orgObj.name} ended`) }}>End</Button> },
        ]} />
      </Panel>
    </>
  )
}

/* ================= onboarding ================= */
function Onboarding({ orgs, onOpen }) {
  const list = orgs.filter((o) => SETUP[o.id] && o.status !== 'deletion')
  const [assigned, setAssigned] = useState({})
  return (
    <>
      <PageHeader title="Onboarding & setup" subtitle="New organizations and stalled setups. Help them reach their first answered chat." />
      <KpiRow items={[{ label: 'Signed up this month', value: 9 }, { label: 'Finished setup', value: 5 }, { label: 'Stalled (no progress 3+ days)', value: 2 }, { label: 'Median setup time', value: '2.3 days' }]} />
      <div className="stack" style={{ gap: 12 }}>
        {list.map((o) => {
          const s = SETUP[o.id]; const csm = assigned[o.id] ?? s.csm
          return (
            <Panel key={o.id} pad={false}>
              <div className="adm-orgs-onb">
                <div className="adm-orgs-onb-head">
                  <button className="adm-orgs-link" onClick={() => onOpen(o.id)}><OrgName org={o} sub={`${o.type} · signed up ${o.created} · last seen ${s.lastSeen}`} /></button>
                  <StatusChip status={o.status} />
                  <span className="grow" />
                  <span className="small muted">{s.done.length} of {SETUP_STEPS.length} steps</span>
                </div>
                <Progress value={(s.done.length / SETUP_STEPS.length) * 100} tone={s.stuck ? 'warn' : undefined} />
                <div className="adm-orgs-steps">
                  {SETUP_STEPS.map((st, i) => <span key={st} className={cx('adm-orgs-step', s.done.includes(i) && 'done')}>{s.done.includes(i) ? <CheckCircle2 /> : <Circle />}{st}</span>)}
                </div>
                {s.stuck && <div className="small adm-orgs-stuck"><ShieldAlert size={14} />{s.stuck}</div>}
                <div className="row wrap">
                  <Menu width={220} trigger={<Button size="sm">{csm ? <>Success manager: {csm}</> : 'Assign success manager'}</Button>}>
                    {['Lina Haque', 'Tom Becker', 'Nadia Karim'].map((n) => <MenuItem key={n} onClick={() => { setAssigned((a) => ({ ...a, [o.id]: n })); toast(`${n} is now the success manager for ${o.name}`) }}>{n}</MenuItem>)}
                  </Menu>
                  <Button size="sm" icon={Send} onClick={() => toast(`Setup reminder emailed to ${o.owner}`)}>Send setup reminder</Button>
                  <Button size="sm" icon={Phone} onClick={() => toast(`Onboarding call invite sent to ${o.owner}`)}>Offer onboarding call</Button>
                  <Button size="sm" variant="ghost" icon={Mail} onClick={() => onOpen(o.id)}>Open organization</Button>
                </div>
              </div>
            </Panel>
          )
        })}
      </div>
    </>
  )
}

/* ================= page ================= */
export default function Page({ page }) {
  const [orgs] = useOrgs()
  const [params, setParams] = useSearchParams()
  const actions = useActions()
  const openId = params.get('org')
  const org = openId && orgs.find((o) => o.id === openId)
  const onOpen = (id) => setParams({ org: id })
  const onBack = () => setParams({})
  let body
  if (org) body = <OrgDetail key={org.id} org={org} onBack={onBack} actions={actions} />
  else if (page === 'impersonation') body = <ImpLog orgs={orgs} />
  else if (page === 'onboarding') body = <Onboarding orgs={orgs} onOpen={onOpen} />
  else body = <OrgList kind={LISTS[page] ? page : 'all'} onOpen={onOpen} actions={actions} />
  return (<>{body}<OrgActions action={actions.action ? { ...actions.action, org: orgs.find((o) => o.id === actions.action.org.id) } : null} close={actions.close} /></>)
}
