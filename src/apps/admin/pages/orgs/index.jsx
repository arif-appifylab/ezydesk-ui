import './orgs.css'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search, Eye, Ban, RotateCcw, CalendarPlus, Gauge, UserCog, Download, Trash2, Undo2, ArrowLeft, MoreHorizontal,
  ShieldAlert, Clock, CheckCircle2, Circle, Building2, Phone, Globe, LogOut, Send, Receipt, Sparkles,
} from 'lucide-react'
import {
  PageHeader, Button, Chip, Input, Select, Tabs, Table, KpiRow, Panel, Field, Textarea, Avatar, Progress, Empty,
  Menu, MenuItem, Switch, Checkbox, cx,
} from '../../../../components/ui'
import { STAFF, STAFF_ME } from '../../data'
import { OrgName, StatusChip, ConfirmModal, ImpersonateDialog, Meter, fmt, useOrgs, initials, Health, SelectV, Badge } from '../../admin-kit'
import { useImpersonation, toast, toastUndo } from '../../Shell'
import {
  LIMIT_KEYS, OVERRIDE_KEYS, LIMIT_LABELS, LIMIT_UNITS, CHANNELS_USED, MODULES, useLimits, limitsOf, usageOf, overridesOf, setOrgLimits,
  PLANS, planById, SUB_STATUS, useSubs, priceOf, money, changePlan, cancelSub, undoCancelSub, useInvoices, useRecovery,
  creditsOf, useCreditGrants, useSupportAccess, accessStateOf, requestApproval, pendingApprovalFor,
  useFlags, flagOnFor, flagSource, setFlagForOrg, restoreFlagTargets, useModules, setModule, suspendOrg, reactivateOrg, updateOrg, logAudit,
  addDataRequest, cancelOrgDeletion, useStatusCounts, downloadCsv, nowLabel, useAuditLog, findOrg,
} from '../../store'
import { createStore, useStore } from '../../../../pages/settings/toast'
import { CreditsPanel, GrantCreditsDialog, InvoiceStatus } from '../billing/kit'
import { membersOf, productsOf, channelsOf, NOTES, ACTIVITY, IMP_HISTORY, SETUP_STEPS, SETUP } from './org-data'
import { useUsers } from '../users/store'

/* notes staff add, list filters and success managers: kept while you move around the admin */
const notesStore = createStore({ ...NOTES })
const filtersStore = createStore({})
const csmStore = createStore({})
const ORG_FLAG_KEYS = ['ai-agent-v2', 'wa-flows', 'new-composer', 'co-browse', 'voice-notes']
/** Members shown on the org page: the people in Users first (same names, roles and 2FA), then the rest of the demo list. */
function useMembers(o) {
  const users = useUsers().filter((u) => u.org === o.id)
  const gen = membersOf(o).filter((m) => !users.some((u) => u.name === m.name) && !(m.role === 'Owner' && users.some((u) => u.role === 'Owner')))
  return [...users.map((u) => ({ name: u.name, email: u.email, role: u.role, twofa: u.twofa, seen: u.status === 'blocked' ? 'Blocked' : u.seen })), ...gen].slice(0, Math.max(users.length, Math.min(o.seats, o.id === 'acme' ? 13 : 8)))
}
/** Org activity: seeded events plus what staff did to this org in the audit log this session. */
function useActivity(o) {
  const audit = useAuditLog().filter((a) => a.org === o.id).map((a) => [`Today ${a.t}`, `${a.action}: ${a.target}${a.reason ? ` · ${a.reason}` : ''}`, `EzyDesk staff · ${a.actor}`])
  return [...audit, ...(ACTIVITY[o.id] ?? ACTIVITY.default)]
}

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

const EXPORT_PARTS = ['Conversations and messages', 'Contacts, companies and deals', 'Requests and projects', 'Help center and docs', 'Settings and automations', 'Audit log']

function OrgActions({ action, close }) {
  const [opt, setOpt] = useState({})
  const o = action?.org
  const members = useMembers(o ?? { id: '', seats: 0, domain: '', owner: '', name: '', status: '' })
  const subs = useSubs()
  const subOf0 = (id) => subs[id]
  if (!o) return null
  const set = (k) => (e) => setOpt((s) => ({ ...s, [k]: e?.target ? e.target.value : e }))
  const done = (msg) => { toast(msg); setOpt({}); close() }
  const common = { open: true, onClose: () => { setOpt({}); close() } }

  switch (action.type) {
    case 'impersonate':
      return <ImpersonateDialog org={o} onClose={common.onClose} />
    case 'suspend':
      return (
        <ConfirmModal {...common} danger title={`Suspend ${o.name}`} confirmLabel="Suspend organization"
          body={<>All {o.seats} members are signed out and cannot sign in. Channels stop sending and receiving, the chat widget hides on {o.domain}, and automations and AI agents pause. Data is kept. {o.owner} (owner) is emailed the reason and how to appeal.</>}
          onConfirm={(reason) => { suspendOrg(o.id, reason, opt.cat ?? 'Abuse or spam'); done(`${o.name} is suspended`) }}>
          <Field label="Category"><Select value={opt.cat ?? 'Abuse or spam'} onChange={set('cat')} options={['Abuse or spam', 'Terms of service violation', 'Security concern', 'Owner request', 'Legal request']} /></Field>
        </ConfirmModal>
      )
    case 'reactivate':
      return (
        <ConfirmModal {...common} title={`Reactivate ${o.name}`} confirmLabel="Reactivate"
          body={<>Members can sign in again and channels reconnect. Suspended for: <b>{o.suspendReason ?? 'not recorded'}</b>.</>}
          onConfirm={(reason) => { reactivateOrg(o.id, reason); done(`${o.name} is active again`) }} />
      )
    case 'extend':
      return (
        <ConfirmModal {...common} title={`Extend trial for ${o.name}`} confirmLabel="Extend trial"
          body={<>Trial currently ends on <b>{o.trialEnds}</b>.</>} reasonPlaceholder="For example: waiting on WhatsApp Business verification from Meta"
          onConfirm={(reason) => {
            const days = Number((opt.days ?? '7 days').split(' ')[0]); const [d, m] = o.trialEnds.split(' ')
            const end = new Date(`${d} ${m} 2026`); end.setDate(end.getDate() + days)
            const label = end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
            updateOrg(o.id, { trialEnds: label })
            logAudit({ action: 'Trial extended', org: o.id, target: o.name, reason, before: { trial_ends: o.trialEnds }, after: { trial_ends: label } })
            done(`Trial for ${o.name} now ends on ${label}`)
          }}>
          <Field label="Extend by"><Select value={opt.days ?? '7 days'} onChange={set('days')} options={['7 days', '14 days', '30 days']} /></Field>
        </ConfirmModal>
      )
    case 'limits': {
      const cur = limitsOf(o)
      const val = (k) => opt[k] ?? cur[k]
      const exp = opt.exp ?? '31 Dec 2026'
      return (
        <ConfirmModal {...common} title={`Change limits for ${o.name}`} confirmLabel="Save limits"
          body={<>Values different from the {o.status === 'trial' ? 'trial' : `${planById(subOf0(o.id)?.plan).name} plan`} become overrides and show in Limits & quotas, Org overrides. To give more AI, grant AI credits instead.</>}
          onConfirm={(reason) => {
            const n = setOrgLimits(o.id, Object.fromEntries(OVERRIDE_KEYS.map((k) => [k, Number(val(k))])), exp, reason)
            done(n ? `Limits updated for ${o.name}` : 'No limits changed')
          }}>
          <div className="grid g2">
            {OVERRIDE_KEYS.map((k) => (
              <Field key={k} label={`${LIMIT_LABELS[k]}${LIMIT_UNITS[k] ? ' (GB)' : ''}`} hint={`Now ${fmt(cur[k])}`}>
                <Input type="number" min="0" value={val(k)} onChange={set(k)} />
              </Field>
            ))}
            <Field label="Override expires"><Select value={exp} onChange={set('exp')} options={['31 Dec 2026', '31 Jan 2027', '31 Mar 2027', 'Never']} /></Field>
          </div>
        </ConfirmModal>
      )
    }
    case 'owner': {
      const others = members.filter((m) => m.role !== 'Owner')
      const pick = opt.to ?? others[0]?.name
      return (
        <ConfirmModal {...common} title={`Transfer ownership of ${o.name}`} confirmLabel="Send transfer request"
          body={<>The current owner <b>{o.owner}</b> stays owner until the new owner confirms by email and sets up two-factor sign-in. Then {o.owner} becomes an admin.</>}
          reasonPlaceholder="For example: previous owner left the company, verified by video call with the CEO"
          disabled={!pick} onConfirm={(reason) => {
            updateOrg(o.id, { pendingOwner: pick })
            logAudit({ action: 'Ownership transfer requested', org: o.id, target: o.name, reason, before: { owner: o.owner }, after: { owner: `${pick} (waiting for confirmation)` } })
            done(`Transfer sent. ${pick} becomes owner after confirming by email.`)
          }}>
          <Field label="New owner"><Select value={pick} onChange={set('to')} options={others.map((m) => m.name)} /></Field>
        </ConfirmModal>
      )
    }
    case 'export': {
      const parts = opt.parts ?? EXPORT_PARTS
      const toggle = (x) => (on) => setOpt((s) => { const cur = s.parts ?? EXPORT_PARTS; return { ...s, parts: on ? [...cur, x] : cur.filter((y) => y !== x) } })
      return (
        <ConfirmModal {...common} title={`Export data for ${o.name}`} confirmLabel="Start export" disabled={parts.length === 0}
          body={<>We build a ZIP of JSON and CSV files. When it is ready, a download link valid for 7 days goes to <b>{o.owner}</b> (owner). It shows in Security, Data requests.</>}
          reasonPlaceholder="For example: owner request, support request S-2291"
          onConfirm={(reason) => {
            const r = addDataRequest({ org: o.id, type: 'export', subject: parts.length === EXPORT_PARTS.length ? 'Whole workspace' : parts.join(', '), by: `${STAFF_ME.name} (EzyDesk staff)`, status: 'processing', progress: 5, note: reason })
            updateOrg(o.id, { exportState: `${r.id} · building` })
            logAudit({ action: 'Data export started', org: o.id, target: `${r.id} · ${r.subject}`, reason })
            done(`Export ${r.id} started for ${o.name}. The owner gets the link when it is ready.`)
          }}>
          <div className="adm-orgs-checks">
            {EXPORT_PARTS.map((x) => <div key={x} className="row small"><Checkbox checked={parts.includes(x)} label={x} onChange={toggle(x)} /><span>{x}</span></div>)}
          </div>
        </ConfirmModal>
      )
    }
    case 'delete': {
      const pending = pendingApprovalFor(`delete:${o.id}`)
      return (
        <ConfirmModal {...common} danger title={`Schedule deletion of ${o.name}`} confirmLabel="Request approval" confirmText={o.name} disabled={!!pending}
          body={pending ? <>{pending.by} already asked for this on {pending.when.replace('Today ', 'today ')}. It is waiting in Staff & roles, Approvals.</>
            : <>Deletion needs a second staff member to approve. Once approved, the organization is suspended and <b>permanently deleted</b> at the end of the grace period: all conversations, contacts, files and settings. It can be cancelled until then.</>}
          onConfirm={(reason) => {
            const days = Number((opt.days ?? '14 days').split(' ')[0]); const d = new Date(2026, 10, 17); d.setDate(d.getDate() + days)
            const label = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
            requestApproval({ kind: 'deletion', title: `Delete ${o.name} on ${label}`, org: o.id, ref: `delete:${o.id}`, reason, changes: [`Suspended now, permanently deleted on ${label} (${days}-day grace period)`],
              apply: (approver) => {
                const cur = findOrg(o.id)
                const r = addDataRequest({ org: o.id, type: 'delete', by: `${STAFF_ME.name} (EzyDesk staff)`, status: 'scheduled', due: label, note: reason })
                updateOrg(o.id, { prevStatus: cur.status, status: 'deletion', deletionOn: label, deletionRequest: r.id })
                logAudit({ action: 'Deletion scheduled', org: o.id, target: o.name, reason, detail: `Approved by ${approver}`, before: { status: cur.status }, after: { status: 'deletion', deletes_on: label } })
              } })
            done(`Deletion of ${o.name} sent for approval`)
          }}>
          <Field label="Grace period"><Select value={opt.days ?? '14 days'} onChange={set('days')} options={['7 days', '14 days', '30 days']} /></Field>
        </ConfirmModal>
      )
    }
    case 'plan': {
      const sub = subOf0(o.id)
      const plan = opt.plan ?? sub.plan; const period = opt.period ?? sub.period; const when = opt.when ?? 'now'
      const same = plan === sub.plan && period === sub.period
      return (
        <ConfirmModal {...common} title={`Change plan for ${o.name}`} confirmLabel="Change plan" disabled={same}
          body={<>Now on <b>{planById(sub.plan).name}, {sub.period}</b> ({money(priceOf(sub))}). Limits and included AI credits follow the new plan. {o.owner} gets an email with the change.</>}
          reasonPlaceholder="For example: owner asked to move to Business for SSO, support request S-2302"
          onConfirm={(reason) => { changePlan(o.id, { plan, period, when }, reason); done(when === 'now' ? `${o.name} moved to ${planById(plan).name}` : `${o.name} moves to ${planById(plan).name} at renewal`) }}>
          <div className="grid g2">
            <Field label="Plan"><SelectV value={plan} onChange={(v) => setOpt((s) => ({ ...s, plan: v }))} options={PLANS.map((p) => ({ value: p.id, label: `${p.name} · ${money(p[period])}` }))} /></Field>
            <Field label="Billing period"><SelectV value={period} onChange={(v) => setOpt((s) => ({ ...s, period: v }))} options={[{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]} /></Field>
          </div>
          {sub.status !== 'trialing' && <Field label="Takes effect"><SelectV value={when} onChange={(v) => setOpt((s) => ({ ...s, when: v }))} options={[{ value: 'now', label: 'Now, prorated on the next invoice' }, { value: 'renewal', label: `At renewal${sub.renews ? ` (${sub.renews})` : ''}` }]} /></Field>}
        </ConfirmModal>
      )
    }
    case 'cancel-sub': {
      const sub = subOf0(o.id)
      return (
        <ConfirmModal {...common} danger title={`Cancel subscription for ${o.name}`} confirmLabel="Cancel subscription"
          body={<>The {planById(sub.plan).name} plan stays active until <b>{sub.renews ?? 'the end of the period'}</b>, then the workspace moves to read-only. No refund is made. {o.owner} is emailed.</>}
          onConfirm={(reason) => { cancelSub(o.id, reason); setOpt({}); close(); toastUndo(`Subscription for ${o.name} cancels on ${sub.renews ?? 'the end of the period'}`, () => undoCancelSub(o.id)) }} />
      )
    }
    case 'credits':
      return <GrantCreditsDialog org={o} onClose={common.onClose} />
    case 'undelete':
      return (
        <ConfirmModal {...common} title={`Cancel deletion of ${o.name}`} confirmLabel="Cancel deletion"
          body={<>Deletion on <b>{o.deletionOn}</b> is cancelled and the organization becomes active again.</>}
          onConfirm={(reason) => { cancelOrgDeletion(o.id, reason); done(`Deletion of ${o.name} cancelled`) }} />
      )
    default: return null
  }
}

/** Action menu items for one org; used in the list row menu and the detail header. */
function ActionItems({ o, open }) {
  return (<>
    <MenuItem icon={Eye} onClick={() => open('impersonate', o)}>Impersonate…</MenuItem>
    {o.status === 'trial' && <MenuItem icon={CalendarPlus} onClick={() => open('extend', o)}>Extend trial…</MenuItem>}
    <MenuItem icon={Receipt} onClick={() => open('plan', o)}>Change plan…</MenuItem>
    <MenuItem icon={Gauge} onClick={() => open('limits', o)}>Change limits…</MenuItem>
    <MenuItem icon={Sparkles} onClick={() => open('credits', o)}>Grant AI credits…</MenuItem>
    <MenuItem icon={UserCog} onClick={() => open('owner', o)}>Transfer ownership…</MenuItem>
    <MenuItem icon={Download} onClick={() => open('export', o)}>Export data…</MenuItem>
    <div className="ez-menu__sep" />
    {o.status === 'suspended' ? <MenuItem icon={RotateCcw} onClick={() => open('reactivate', o)}>Reactivate…</MenuItem>
      : o.status !== 'deletion' && <MenuItem icon={Ban} onClick={() => open('suspend', o)}><span className="adm-orgs-danger">Suspend…</span></MenuItem>}
    {o.status === 'deletion' ? <MenuItem icon={Undo2} onClick={() => open('undelete', o)}>Cancel deletion…</MenuItem>
      : <MenuItem icon={Trash2} onClick={() => open('delete', o)}><span className="adm-orgs-danger">Schedule deletion…</span></MenuItem>}
  </>)
}

/* ================= list ================= */
function OrgList({ kind, onOpen, actions }) {
  const [orgs] = useOrgs()
  const subs = useSubs()
  const [allFilters, setFilters] = useStore(filtersStore)
  const f = { q: '', type: 'All types', country: 'All countries', status: 'Any status', sort: 'Newest first', ...allFilters[kind] }
  const put = (k) => (v) => setFilters((s) => ({ ...s, [kind]: { ...f, [k]: v } }))
  const { q, type, country, status, sort } = f
  const [setQ, setType, setCountry, setStatus, setSort] = ['q', 'type', 'country', 'status', 'sort'].map(put)
  const counts = useStatusCounts()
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
    { key: 'plan', label: 'Plan', render: (o) => <span className="small">{planById(subs[o.id]?.plan).name}{subs[o.id]?.status === 'past_due' && <> <Badge tone="bad">Past due</Badge></>}</span> },
    { key: 'seats', label: 'Seats', align: 'right' },
    { key: 'chats30', label: 'Chats 30d', align: 'right', render: (o) => fmt(o.chats30) },
    { key: 'aiActions30', label: 'AI actions', align: 'right', render: (o) => fmt(o.aiActions30) },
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
    { label: 'Active', value: counts.active }, { label: 'In trial', value: counts.trial }, { label: 'At risk', value: counts['at-risk'] }, { label: 'Suspended or pending deletion', value: counts.suspended + counts.deletion },
  ] : null
  const exportCsv = () => {
    downloadCsv(`organizations-${kind}.csv`, [['Organization', (o) => o.name], ['Domain', (o) => o.domain], ['Status', (o) => o.status], ['Owner', (o) => o.owner], ['Plan', (o) => planById(subs[o.id]?.plan).name], ['Billing', (o) => SUB_STATUS[subs[o.id]?.status]?.[0] ?? ''], ['Seats', (o) => o.seats], ['Chats 30d', (o) => o.chats30], ['AI actions this month', (o) => o.aiActions30], ['Health', (o) => o.health], ['Created', (o) => o.created]], rows)
    logAudit({ action: 'Data exported', target: `Organization list (${rows.length} rows)` })
    toast(`CSV of ${rows.length} organizations downloaded`)
  }

  return (
    <>
      <PageHeader title={L.title} subtitle={L.sub} actions={<Button variant="ghost" icon={Download} onClick={exportCsv} disabled={rows.length === 0}>Export CSV</Button>} />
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
          <div className="adm-orgs-foot small muted"><span>{rows.length === base.length ? `Showing the ${rows.length} demo organizations of 128` : `${rows.length} of ${base.length} demo organizations match`}</span></div>
        )}
      </Panel>
    </>
  )
}

/* ================= detail ================= */
function KV({ items }) {
  return <dl className="adm-orgs-kv">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}

function OrgDetail({ org: o, onBack, actions, tab, setTab }) {
  const { active } = useImpersonation()
  const [allNotes, setAllNotes] = useStore(notesStore)
  const notes = allNotes[o.id] ?? []
  const [draft, setDraft] = useState('')
  const members = useMembers(o)
  const owner = members.find((m) => m.role === 'Owner')
  const limits = useLimits()
  const lim = limitsOf(o, limits); const use = usageOf(o)
  const ovr = overridesOf(o.id, limits)
  const sub = useSubs()[o.id]
  const access = useSupportAccess()
  const accessState = accessStateOf(o, access)
  const grants = useCreditGrants()
  const credits = creditsOf(o, limits, grants)
  const activity = useActivity(o)
  const setup = SETUP[o.id] ?? { done: [0, 1, 2, 3, 4, 5, 6] }
  const modules = useModules()[o.id] ?? {}
  const flags = useFlags().filter((f) => ORG_FLAG_KEYS.includes(f.key))
  const imping = active?.org.id === o.id
  const toggleModule = (m, v) => { setModule(o.id, m, v); toastUndo(`${m} turned ${v ? 'on' : 'off'} for ${o.name}`, () => setModule(o.id, m, !v)) }
  const toggleFlag = (f, v) => {
    const prev = { include: f.include, exclude: f.exclude }
    setFlagForOrg(f.key, o.id, v)
    toastUndo(`${f.name} ${v ? 'on' : 'off'} for ${o.name}`, () => restoreFlagTargets(f.key, prev))
  }

  const tabs = [
    { id: 'overview', label: 'Overview' }, { id: 'members', label: 'Members' },
    { id: 'products', label: 'Products & channels' }, { id: 'billing', label: 'Plan & billing' }, { id: 'usage', label: 'Usage vs limits' },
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
          <Menu align="right" width={220} trigger={<Button icon={MoreHorizontal}>More actions</Button>}><ActionItems o={o} open={actions.open} /></Menu>
        </div>
      </div>

      {o.status === 'suspended' && <div className="adm-orgs-banner bad"><ShieldAlert /><span className="grow"><b>Suspended.</b> {o.suspendReason}</span><Button size="sm" onClick={() => actions.open('reactivate', o)}>Reactivate</Button></div>}
      {o.status === 'deletion' && <div className="adm-orgs-banner bad"><Trash2 /><span className="grow"><b>Permanent deletion on {o.deletionOn}.</b> Members are signed out and channels are disconnected.</span><Button size="sm" onClick={() => actions.open('undelete', o)}>Cancel deletion</Button></div>}
      {o.status === 'trial' && <div className="adm-orgs-banner info"><Clock /><span className="grow">Trial ends on <b>{o.trialEnds}</b>. Setup {setup.done.length} of {SETUP_STEPS.length} steps done.</span><Button size="sm" onClick={() => actions.open('extend', o)}>Extend trial</Button></div>}
      {o.status === 'at-risk' && <div className="adm-orgs-banner warn"><ShieldAlert /><span className="grow"><b>Health {o.health}.</b> Chats down 71% in 30 days, email channel disconnected, no agent sign-ins for 9 days.</span><Link className="vela-btn vela-btn--secondary vela-btn--sm" to="/orgs/onboarding">Open setup checklist</Link></div>}

      <Tabs value={tab} onChange={setTab} items={tabs} className="adm-orgs-tabs" />

      <div className="adm-orgs-body">
        {tab === 'overview' && (
          <div className="grid g21">
            <div className="stack" style={{ gap: 14 }}>
              <KpiRow items={[
                { label: 'Chats (30 days)', value: fmt(o.chats30) }, credits.ownKey ? { label: 'AI actions (own key)', value: fmt(o.aiActions30) } : { label: 'AI credits left', value: fmt(credits.left) },
                { label: 'Seats used', value: `${o.seats} / ${lim.seats}` }, { label: 'Health score', value: o.health },
              ]} />
              <Panel title="Organization">
                <KV items={[
                  ['Owner', <span className="row"><Avatar name={o.owner} size={20} />{o.owner}{o.pendingOwner && <span className="muted small">· transfer to {o.pendingOwner} waiting for confirmation</span>}</span>],
                  ['Owner email', owner?.email ?? '—'],
                  ['Plan', <button className="vela-btn vela-btn--link vela-btn--sm adm-orgs-inline" onClick={() => setTab('billing')}>{planById(sub.plan).name} · {sub.period} · {SUB_STATUS[sub.status][0].toLowerCase()}</button>],
                  ['Support access', accessState === 'granted' ? `Granted by ${access.grants[o.id].by} until ${access.grants[o.id].until}` : accessState === 'requested' ? `Requested ${access.requests[o.id].when.replace('Today ', 'today ')}, waiting for the owner` : accessState === 'review' ? 'Not granted · read-only review allowed' : accessState === 'not-required' ? 'Not required by policy' : 'Not granted'],
                  ['Created', o.created], ['Products', o.products], ['Channels', CHANNELS_USED[o.id] ?? 1],
                  ['Data region', o.country === 'United States' || o.country === 'Mexico' ? 'US (Virginia)' : o.country === 'Bangladesh' || o.country === 'India' || o.country === 'Japan' ? 'Asia (Singapore)' : 'EU (Frankfurt)'],
                  ['Owner 2FA', owner?.twofa ? <Chip tone="ok">On</Chip> : <Chip tone="warn">Off</Chip>], ['Last data export', o.exportState ?? (o.id === 'fjord' ? 'DR-208 · built 16 Nov' : o.id === 'northwind' ? 'DR-196 · completed' : 'Never')],
                  ['Limit overrides', ovr.length ? <Link to={`/limits/overrides?org=${o.id}`}>{ovr.length} {ovr.length === 1 ? 'override' : 'overrides'}</Link> : (o.status === 'trial' ? 'Trial limits' : `${planById(sub.plan).name} plan limits`)],
                ]} />
              </Panel>
            </div>
            <div className="stack" style={{ gap: 14 }}>
              <Panel title="Setup checklist" actions={<span className="small muted">{setup.done.length}/{SETUP_STEPS.length}</span>}>
                <ul className="adm-orgs-check">
                  {SETUP_STEPS.map((s, i) => <li key={s} className={setup.done.includes(i) ? 'done' : ''}>{setup.done.includes(i) ? <CheckCircle2 /> : <Circle />}{s}</li>)}
                </ul>
              </Panel>
              <Panel title="Recent activity" actions={<Button size="sm" variant="ghost" onClick={() => setTab('activity')}>View all activity</Button>}>
                <ul className="adm-orgs-feed">{activity.slice(0, 4).map(([w, t], i) => <li key={i}><span>{t}</span><small>{w}</small></li>)}</ul>
              </Panel>
            </div>
          </div>
        )}

        {tab === 'members' && (
          <Panel pad={false} title={`${members.length} of ${o.seats} members shown`} actions={<Link className="small muted" to={`/users/all?org=${o.id}`}>Manage in Users</Link>}>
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
                <div key={c.name + c.addr} className="adm-orgs-line">
                  <span className="grow"><b>{c.name}</b><div className="xs muted">{c.addr}</div></span>
                  <Chip tone={c.status === 'Connected' ? 'ok' : c.status === 'Paused' ? undefined : c.status === 'Token expires soon' ? 'warn' : 'bad'}>{c.status}</Chip>
                </div>
              ))}
            </Panel>
          </div>
        )}

        {tab === 'billing' && <PlanTab o={o} sub={sub} credits={credits} grants={grants.filter((g) => g.org === o.id)} actions={actions} />}

        {tab === 'usage' && (
          <Panel title="Usage this cycle (1–30 Nov)" actions={<Button size="sm" icon={Gauge} onClick={() => actions.open('limits', o)}>Change limits</Button>}>
            <div className="adm-orgs-meters">
              {LIMIT_KEYS.map((k) => (
                <div key={k}>
                  <div className="row between small adm-orgs-meter-head"><b>{k === 'ai' ? 'AI credits (included + added)' : LIMIT_LABELS[k]}</b>{ovr.some((r) => r.res === k) && <Chip tone="acc">Override</Chip>}{k === 'ai' && credits.ownKey && <Chip>Own {credits.provider} key</Chip>}</div>
                  {k === 'ai' && credits.ownKey ? <div className="small muted">{fmt(credits.actions)} AI actions on their own key; credits are not used.</div>
                    : <Meter used={k === 'ai' ? credits.used : use[k]} limit={k === 'ai' ? credits.included + credits.added : lim[k]} unit={LIMIT_UNITS[k] ?? ''} />}
                </div>
              ))}
            </div>
          </Panel>
        )}

        {tab === 'flags' && (
          <div className="grid g2">
            <Panel title="Modules" actions={<span className="small muted">{Object.values(modules).filter(Boolean).length} of {MODULES.length} on</span>}>
              {MODULES.map((m) => (
                <div key={m} className="adm-orgs-toggle"><span>{m}</span><Switch on={!!modules[m]} label={`${m} for ${o.name}`} onChange={(v) => toggleModule(m, v)} /></div>
              ))}
            </Panel>
            <Panel title="Feature flags" actions={<Link className="small muted" to="/flags/flags">Flags & rollouts</Link>}>
              {flags.map((f) => (
                <div key={f.key} className="adm-orgs-toggle">
                  <span><span>{f.name}</span><div className="xs muted">{f.key} · {flagSource(f, o.id)}</div></span>
                  <Switch on={flagOnFor(f, o.id)} label={`${f.name} for ${o.name}`} onChange={(v) => toggleFlag(f, v)} />
                </div>
              ))}
            </Panel>
          </div>
        )}

        {tab === 'notes' && (
          <Panel title="Internal notes" actions={<span className="small muted">Only EzyDesk staff see these</span>}>
            <div className="stack">
              <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Add a note about ${o.name}`} style={{ minHeight: 72 }} />
              <div><Button size="sm" variant="primary" disabled={!draft.trim()} onClick={() => { setAllNotes((all) => ({ ...all, [o.id]: [{ by: STAFF_ME.name, when: nowLabel(), text: draft.trim() }, ...(all[o.id] ?? [])] })); setDraft(''); toast('Note added') }}>Add note</Button></div>
              {notes.length === 0 && <Empty title="No notes yet">Notes are seen only by EzyDesk staff.</Empty>}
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

/* ================= plan & billing tab ================= */
function PlanTab({ o, sub, credits, grants, actions }) {
  const invoices = useInvoices().filter((i) => i.org === o.id)
  const rec = useRecovery().cases[o.id]
  const plan = planById(sub.plan)
  const navigate = useNavigate()
  return (
    <div className="grid g2">
      <div className="stack" style={{ gap: 14 }}>
        <Panel title="Subscription" actions={<Button size="sm" icon={Receipt} onClick={() => actions.open('plan', o)}>Change plan</Button>}>
          <KV items={[
            ['Plan', <span className="row"><b>{plan.name}</b><span className="muted">· {money(priceOf(sub))} {sub.period === 'yearly' ? 'a year' : 'a month'}</span></span>],
            ['Status', <span className="row"><Badge tone={SUB_STATUS[sub.status][1]}>{SUB_STATUS[sub.status][0]}</Badge>{sub.cancelAt && <span className="small muted">cancels on {sub.cancelAt}</span>}</span>],
            ...(sub.status === 'trialing' ? [['Trial ends', o.trialEnds ?? '—']] : [['Renews', sub.renews ?? '—']]),
            ...(sub.pendingPlan ? [['Scheduled change', `${planById(sub.pendingPlan.plan).name} · ${sub.pendingPlan.period} at renewal`]] : []),
            ['Payment method', sub.card ?? 'None yet'],
            ['Customer since', sub.since],
            ...(sub.note ? [['Note', sub.note]] : []),
          ]} />
          {rec && <div className="adm-orgs-banner bad adm-orgs-banner--inset"><ShieldAlert /><span className="grow">Payment failed on {rec.attempts[0][0]}: {rec.attempts.at(-1)[1].toLowerCase()}. Next try {rec.next}.</span><Link className="vela-btn vela-btn--secondary vela-btn--sm" to={`/billing/recovery?org=${o.id}`}>Open recovery</Link></div>}
          {!sub.cancelAt && (sub.status === 'active' || sub.status === 'past_due') && <div className="adm-orgs-plan-foot"><Button size="sm" variant="ghost" onClick={() => actions.open('cancel-sub', o)}>Cancel subscription</Button></div>}
        </Panel>
        <Panel title="Invoices" pad={false} actions={<Link className="small muted" to={`/billing/invoices?org=${o.id}`}>All invoices</Link>}>
          {invoices.length === 0 ? <Empty title="No invoices yet">{sub.status === 'trialing' ? 'The first invoice is made when the trial ends.' : 'Invoices show here.'}</Empty> : (
            <Table rows={invoices} onRowClick={(i) => navigate(`/billing/invoices?invoice=${i.id}`)} columns={[
              { key: 'id', label: 'Invoice', render: (i) => <span className="ez-table__id">{i.id}</span> },
              { key: 'date', label: 'Date', render: (i) => <span className="muted small">{i.date}</span> },
              { key: 'amount', label: 'Amount', align: 'right', render: (i) => <span className="ez-mono">{money(i.amount)}</span> },
              { key: 'status', label: 'Status', render: (i) => <InvoiceStatus status={i.status} /> },
            ]} />
          )}
        </Panel>
      </div>
      <CreditsPanel org={o} credits={credits} grants={grants} onGrant={() => actions.open('credits', o)} />
    </div>
  )
}

/* ================= impersonation log ================= */
function ImpLog({ orgs }) {
  const { log, active, stop } = useImpersonation()
  const byId = Object.fromEntries(orgs.map((o) => [o.id, o]))
  const rows = [
    ...log.map((l) => ({ ...l, orgObj: byId[l.org.id] ?? l.org, live: active?.id === l.id, length: `max ${l.minutes ?? 30} min` })),
    ...IMP_HISTORY.map((h) => ({ ...h, orgObj: byId[h.org] })),
  ]
  const withAccess = STAFF.length
  return (
    <>
      <PageHeader title="Impersonation log" subtitle="Every time EzyDesk staff viewed an organization as its users, with the reason. Each start and end is also in the platform audit log." />
      <KpiRow items={[{ label: 'Sessions (30 days)', value: rows.length }, { label: 'Active now', value: active ? 1 : 0 }, { label: 'Median length', value: '18 min' }, { label: 'Staff who can impersonate', value: withAccess }]} />
      <Panel pad={false}>
        {rows.length === 0 ? <Empty title="No impersonation sessions">Sessions started from an organization show here.</Empty> : <Table rows={rows} columns={[
          { key: 'org', label: 'Organization', render: (r) => <Link to={`/orgs/all?org=${r.orgObj.id}`} onClick={(e) => e.stopPropagation()}><OrgName org={r.orgObj} size="sm" sub={false} /></Link> },
          { key: 'by', label: 'Staff', render: (r) => <span className="row"><Avatar name={r.by} size={22} />{r.by}</span> },
          { key: 'reason', label: 'Reason', render: (r) => <span className="small">{r.ticket ? `${r.ticket} · ` : ''}{r.reason}</span> },
          { key: 'startedAt', label: 'Started', render: (r) => <span className="small muted" style={{ whiteSpace: 'nowrap' }}>{r.startedAt}</span> },
          { key: 'endedAt', label: 'Ended', render: (r) => r.live ? <Chip tone="warn">Active</Chip> : <span className="small muted" style={{ whiteSpace: 'nowrap' }}>{r.endedAt}</span> },
          { key: 'access', label: 'Access', render: (r) => <span className="small">{r.access ?? 'Read-only'}</span> },
          { key: 'length', label: 'Length', align: 'right', render: (r) => <span className="small muted adm-kit-nowrap">{r.live ? 'In progress' : r.length}</span> },
          { key: 'x', label: '', align: 'right', render: (r) => r.live && <Button size="sm" icon={LogOut} onClick={() => { stop(); toast(`Impersonation of ${r.orgObj.name} ended`) }}>End session</Button> },
        ]} />}
      </Panel>
    </>
  )
}

/* ================= onboarding ================= */
function Onboarding({ orgs, onOpen }) {
  const list = orgs.filter((o) => SETUP[o.id] && o.status !== 'deletion')
  const [assigned, setAssigned] = useStore(csmStore)
  return (
    <>
      <PageHeader title="Onboarding & setup" subtitle="New organizations and stalled setups. Help them reach their first answered chat." />
      <KpiRow items={[{ label: 'Signed up this month', value: 9 }, { label: 'Finished setup', value: 5 }, { label: 'Stalled (no progress 3+ days)', value: 2 }, { label: 'Median setup time', value: '2.3 days' }]} />
      <div className="stack adm-orgs-onb-list">
        {list.length === 0 && <Panel><Empty title="No setups to follow">New organizations and stalled setups show here.</Empty></Panel>}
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
                  <Menu width={220} trigger={<Button size="sm">{csm ? <>Change success manager ({csm})</> : 'Assign success manager'}</Button>}>
                    {['Lina Haque', 'Tom Becker', 'Nadia Karim'].map((n) => <MenuItem key={n} onClick={() => { const prev = assigned[o.id]; setAssigned((a) => ({ ...a, [o.id]: n })); toastUndo(`${n} is now the success manager for ${o.name}`, () => setAssigned((a) => ({ ...a, [o.id]: prev }))) }}>{n}</MenuItem>)}
                  </Menu>
                  <Button size="sm" icon={Send} onClick={() => toast(`Setup reminder emailed to ${o.owner}`)}>Send setup reminder</Button>
                  <Button size="sm" icon={Phone} onClick={() => toast(`Onboarding call invite sent to ${o.owner}`)}>Offer onboarding call</Button>
                  <Button size="sm" variant="ghost" icon={Building2} onClick={() => onOpen(o.id)}>Open organization</Button>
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
  const tab = params.get('tab') ?? 'overview'
  const setTab = (t) => setParams(t === 'overview' ? { org: openId } : { org: openId, tab: t })
  const onOpen = (id) => setParams({ org: id })
  const onBack = () => setParams({})
  let body
  if (openId && !org) body = <Empty title="Organization not found">There is no organization with the ID {openId}.<div><Button size="sm" onClick={onBack}>Back to list</Button></div></Empty>
  else if (org) body = <OrgDetail key={org.id} org={org} onBack={onBack} actions={actions} tab={tab} setTab={setTab} />
  else if (page === 'impersonation') body = <ImpLog orgs={orgs} />
  else if (page === 'onboarding') body = <Onboarding orgs={orgs} onOpen={onOpen} />
  else body = <OrgList kind={LISTS[page] ? page : 'all'} onOpen={onOpen} actions={actions} />
  return (<>{body}<OrgActions action={actions.action ? { ...actions.action, org: orgs.find((o) => o.id === actions.action.org.id) } : null} close={actions.close} /></>)
}
