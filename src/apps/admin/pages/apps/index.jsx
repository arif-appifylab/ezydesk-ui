import './apps.css'
import { useEffect, useState } from 'react'
import { CircleCheck, CircleX, Search, Plus, Pencil, Eye, EyeOff, TriangleAlert, Trash2 } from 'lucide-react'
import {
  PageHeader, Button, Chip, Panel, KpiRow, Table, Tabs, Input, Select, Field, Textarea, Modal, Drawer, Progress, Empty, ListItem,
} from '../../../../components/ui'
import { ORGS, orgById } from '../../data'

/* ---------- helpers ---------- */
const fmt = (n) => Math.round(n).toLocaleString('en-US')
const initials = (n) => n.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
const orgName = (id) => orgById(id)?.name ?? id
function Org({ id, sub }) {
  const name = orgName(id)
  return <span className="adm-apps-org"><span className="adm-apps-logo">{initials(name)}</span><span><span className="truncate">{name}</span>{sub && <span className="muted xs">{sub}</span>}</span></span>
}
function useToast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(null), 2800); return () => clearTimeout(t) }, [msg])
  return [msg ? <div className="adm-apps-toast" role="status"><CircleCheck />{msg}</div> : null, setMsg]
}
function Confirm({ c, onClose }) {
  const [reason, setReason] = useState('')
  if (!c) return null
  return (
    <Modal open onClose={onClose} title={c.title} width={470}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={c.danger ? 'danger' : 'primary'} disabled={c.reason && !reason.trim()} onClick={() => { c.onYes(reason.trim()); onClose() }}>{c.label}</Button></>}>
      <div className="stack">
        <div style={{ fontSize: 13.5 }}>{c.body}</div>
        {c.reason && <Field label={c.reasonLabel ?? 'Reason'}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} style={{ minHeight: 70 }} placeholder={c.placeholder ?? 'Shown in the audit log'} /></Field>}
      </div>
    </Modal>
  )
}

/* ---------- data (shared state lives in Page so pages stay in sync) ---------- */
const CATEGORIES = ['Ecommerce', 'CRM', 'Team communication', 'Developer tools', 'Calendar & meetings', 'Marketing', 'Logistics', 'Analytics']
const SCOPES = ['inbox:read', 'inbox:write', 'contacts:read', 'contacts:write', 'requests:read', 'requests:write', 'orders:read', 'commerce:write', 'calendar:write', 'reports:read', 'webhooks:manage', 'kb:read']
const APPS = [
  { id: 'shopify', name: 'Shopify', color: '#5e8e3e', cat: 'Ecommerce', dev: 'EzyDesk', scopes: ['contacts:read', 'orders:read', 'commerce:write'], status: 'Published', installs: 214, version: '2.3.1', desc: 'Orders in the contact panel, refunds and cancellations from the inbox.' },
  { id: 'woo', name: 'WooCommerce', color: '#7f54b3', cat: 'Ecommerce', dev: 'EzyDesk', scopes: ['contacts:read', 'orders:read', 'commerce:write'], status: 'Published', installs: 96, version: '1.6.0', desc: 'Orders, refunds and order notes for WooCommerce stores.' },
  { id: 'slack', name: 'Slack', color: '#4a154b', cat: 'Team communication', dev: 'EzyDesk', scopes: ['inbox:read', 'requests:read'], status: 'Published', installs: 188, version: '3.0.2', desc: 'Notifications and replies to conversations from Slack.' },
  { id: 'hubspot', name: 'HubSpot', color: '#ff7a59', cat: 'CRM', dev: 'EzyDesk', scopes: ['contacts:read', 'contacts:write'], status: 'Published', installs: 74, version: '1.9.4', desc: 'Two-way contact and company sync.' },
  { id: 'jira', name: 'Jira', color: '#2684ff', cat: 'Developer tools', dev: 'EzyDesk', scopes: ['requests:read', 'requests:write'], status: 'Published', installs: 61, version: '2.1.0', desc: 'Link requests to Jira issues and sync status.' },
  { id: 'linear', name: 'Linear', color: '#5e6ad2', cat: 'Developer tools', dev: 'Linear (partner)', scopes: ['requests:read', 'requests:write'], status: 'Published', installs: 38, version: '1.2.0', desc: 'Create Linear issues from conversations.' },
  { id: 'gcal', name: 'Google Calendar', color: '#1a73e8', cat: 'Calendar & meetings', dev: 'EzyDesk', scopes: ['calendar:write'], status: 'Published', installs: 240, version: '2.0.5', desc: 'Availability and booking sync.' },
  { id: 'zoom', name: 'Zoom', color: '#0b5cff', cat: 'Calendar & meetings', dev: 'EzyDesk', scopes: ['calendar:write'], status: 'Published', installs: 120, version: '1.4.1', desc: 'Zoom links for booked meetings.' },
  { id: 'segment', name: 'Segment', color: '#52bd94', cat: 'Analytics', dev: 'EzyDesk', scopes: ['contacts:write', 'webhooks:manage'], status: 'Published', installs: 33, version: '1.1.0', desc: 'User traits and events into contact attributes.' },
  { id: 'mailchimp', name: 'Mailchimp', color: '#c79a00', cat: 'Marketing', dev: 'Intuit (partner)', scopes: ['contacts:read'], status: 'Unpublished', installs: 12, version: '0.9.2', desc: 'Audience sync. Unpublished 2 Oct: partner API version retired.' },
  { id: 'pathao', name: 'Pathao Courier', color: '#e8262b', cat: 'Logistics', dev: 'Pathao Ltd. (partner)', scopes: ['orders:read', 'contacts:read', 'requests:write'], status: 'In review', installs: 0, version: '1.0.0', desc: 'Parcel tracking for Bangladeshi stores; answers "where is my order".' },
  { id: 'steadfast', name: 'Steadfast Courier', color: '#0f766e', cat: 'Logistics', dev: 'Steadfast (partner)', scopes: ['orders:read'], status: 'Draft', installs: 0, version: '0.3.0', desc: 'Consignment tracking.' },
]
const INSTALLS = {
  acme: ['shopify', 'slack', 'hubspot', 'jira', 'gcal', 'zoom', 'segment'],
  rossi: ['slack', 'linear', 'gcal'],
  kite: ['slack', 'linear'],
  hoshi: ['shopify', 'slack', 'gcal'],
  northwind: ['woo', 'mailchimp'],
  'daraz-mart': ['woo', 'slack', 'gcal', 'zoom'],
  shikho: ['slack', 'hubspot', 'gcal', 'zoom', 'segment'],
  lopez: ['hubspot'],
  fjord: ['shopify'],
  carter: ['gcal'],
}
const REVIEWS = [
  { id: 'r1', app: 'pathao', kind: 'New app', version: '1.0.0', submitted: '14 Nov 2026', by: 'dev@pathao.com', scopesAdded: ['orders:read', 'contacts:read', 'requests:write'],
    checks: [['Privacy policy and terms URLs', true], ['Support contact', true], ['OAuth redirect uses HTTPS', true], ['Test account provided', true], ['3 listing screenshots', false]],
    notes: 'Creates a request when a parcel is marked returned to sender.' },
  { id: 'r2', app: 'shopify', kind: 'Update', version: '2.4.0', submitted: '16 Nov 2026', by: 'integrations@ezydesk.app', scopesAdded: ['commerce:write (discount codes)'],
    checks: [['Changelog provided', true], ['No breaking changes for installed orgs', true], ['Security review for new scope', true], ['Tested on 3 sandbox stores', true]],
    notes: 'Adds "Create discount code" order action. Existing installs are asked to re-approve the new scope.' },
]
const sTone = { Published: 'ok', Unpublished: undefined, 'In review': 'info', Draft: undefined, Rejected: 'bad' }
const Icon = ({ a }) => <span className="adm-apps-icon" style={{ background: a.color }}>{a.name.slice(0, 2)}</span>

/* ---------- edit drawer ---------- */
function AppEditor({ app, onClose, onSave }) {
  const [d, setD] = useState(app)
  const flip = (s) => setD((x) => ({ ...x, scopes: x.scopes.includes(s) ? x.scopes.filter((y) => y !== s) : [...x.scopes, s] }))
  return (
    <Drawer open onClose={onClose} title={app.id ? `Edit ${app.name}` : 'New app'}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!d.name.trim() || d.scopes.length === 0} onClick={() => onSave(d)}>{app.id ? 'Save changes' : 'Create draft'}</Button></>}>
      <div className="stack">
        <Field label="Name"><Input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="For example: RedX Courier" /></Field>
        <div className="grid g2">
          <Field label="Category"><Select value={d.cat} onChange={(e) => setD({ ...d, cat: e.target.value })} options={CATEGORIES} /></Field>
          <Field label="Developer"><Input value={d.dev} onChange={(e) => setD({ ...d, dev: e.target.value })} /></Field>
        </div>
        <Field label="Short description" hint="Shown on the card in Integrations."><Textarea value={d.desc} onChange={(e) => setD({ ...d, desc: e.target.value })} style={{ minHeight: 64 }} /></Field>
        <Field label="Required scopes" hint={`${d.scopes.length} selected. Orgs approve these on install; adding a scope later needs re-approval.`}>
          <div className="adm-apps-pick">{SCOPES.map((s) => <label key={s}><input type="checkbox" checked={d.scopes.includes(s)} onChange={() => flip(s)} />{s}</label>)}</div>
        </Field>
      </div>
    </Drawer>
  )
}

/* ---------- catalog ---------- */
function Catalog({ apps, setApps, toast, confirm }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All categories')
  const [st, setSt] = useState('all')
  const [edit, setEdit] = useState(null)
  const rows = apps.filter((a) => (cat === 'All categories' || a.cat === cat) && (st === 'all' || a.status === st) && `${a.name} ${a.dev}`.toLowerCase().includes(q.toLowerCase()))
  const setStatus = (a, status) => setApps((all) => all.map((x) => (x.id === a.id ? { ...x, status } : x)))
  return (
    <>
      <KpiRow items={[
        { label: 'Published apps', value: apps.filter((a) => a.status === 'Published').length },
        { label: 'Total installs', value: fmt(apps.reduce((s, a) => s + a.installs, 0)) },
        { label: 'Partner apps', value: apps.filter((a) => a.dev.includes('partner')).length },
        { label: 'In review', value: apps.filter((a) => a.status === 'In review').length },
      ]} />
      <Panel pad={false} className="adm-apps-section">
        <div className="adm-apps-toolbar">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps or developers" />
          <Select value={cat} onChange={(e) => setCat(e.target.value)} options={['All categories', ...CATEGORIES]} />
          <Tabs value={st} onChange={setSt} items={[{ id: 'all', label: 'All' }, { id: 'Published', label: 'Published' }, { id: 'Unpublished', label: 'Unpublished' }, { id: 'Draft', label: 'Draft' }]} />
        </div>
        <Table onRowClick={(a) => setEdit(a)} columns={[
          { key: 'name', label: 'App', render: (a) => <span className="adm-apps-name"><Icon a={a} /><span style={{ minWidth: 0 }}><b style={{ fontWeight: 600 }}>{a.name}</b><div className="xs muted truncate" style={{ maxWidth: 300 }}>{a.desc}</div></span></span> },
          { key: 'cat', label: 'Category', render: (a) => <span className="small">{a.cat}<div className="xs muted">{a.dev}</div></span> },
          { key: 'scopes', label: 'Scopes', render: (a) => <span className="adm-apps-scopes">{a.scopes.map((s) => <Chip key={s}>{s}</Chip>)}</span> },
          { key: 'installs', label: 'Installs', align: 'right', render: (a) => fmt(a.installs) },
          { key: 'status', label: 'Status', render: (a) => <span><Chip tone={sTone[a.status]}>{a.status}</Chip><div className="xs faint">v{a.version}</div></span> },
          { key: 'act', label: '', align: 'right', render: (a) => (
            <div className="row" style={{ justifyContent: 'flex-end' }} onClick={(e) => e.stopPropagation()}>
              <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label="Edit" title="Edit" onClick={() => setEdit(a)} />
              {a.status === 'Published' && <Button size="sm" icon={EyeOff} onClick={() => confirm({ title: `Unpublish ${a.name}`, label: 'Unpublish', danger: true, reason: true, body: <>{a.name} disappears from Integrations for new installs. The {fmt(a.installs)} existing installs keep working; their admins see a notice.</>, onYes: () => { setStatus(a, 'Unpublished'); toast(`${a.name} unpublished`) } })}>Unpublish</Button>}
              {(a.status === 'Unpublished' || a.status === 'Draft') && <Button size="sm" icon={Eye} onClick={() => confirm({ title: `Publish ${a.name}`, label: 'Publish', body: <>{a.name} v{a.version} becomes available to every org in Integrations, under {a.cat}.</>, onYes: () => { setStatus(a, 'Published'); toast(`${a.name} published`) } })}>Publish</Button>}
            </div>
          ) },
        ]} rows={rows} />
        {rows.length === 0 && <Empty title="No apps match" />}
      </Panel>
      {edit && <AppEditor key={edit.id ?? 'new'} app={edit} onClose={() => setEdit(null)} onSave={(d) => {
        if (d.id) setApps((all) => all.map((x) => (x.id === d.id ? d : x)))
        else setApps((all) => [...all, { ...d, id: `app${Date.now()}`, status: 'Draft', installs: 0, version: '0.1.0', color: '#475467' }])
        setEdit(null); toast(d.id ? `${d.name} saved` : `${d.name} created as draft`)
      }} />}
    </>
  )
}
Catalog.newApp = { name: '', cat: CATEGORIES[0], dev: 'EzyDesk', desc: '', scopes: [] }

/* ---------- installs ---------- */
function Installs({ apps, installs, setInstalls, toast, confirm }) {
  const [org, setOrg] = useState('acme')
  const byApp = apps.filter((a) => a.installs > 0).sort((a, b) => b.installs - a.installs)
  const max = byApp[0]?.installs ?? 1
  const orgApps = (installs[org] ?? []).map((id) => apps.find((a) => a.id === id)).filter(Boolean)
  return (
    <div className="grid g21">
      <Panel title="Installs by app" pad={false}>
        <Table columns={[
          { key: 'name', label: 'App', render: (a) => <span className="adm-apps-name"><Icon a={a} />{a.name}</span> },
          { key: 'bar', label: '', width: '30%', render: (a) => <Progress value={(a.installs / max) * 100} /> },
          { key: 'installs', label: 'Installs', align: 'right', render: (a) => fmt(a.installs) },
          { key: 'new', label: 'New 30d', align: 'right', render: (a) => <span style={{ color: 'var(--ok)' }}>+{Math.max(1, Math.round(a.installs * 0.08))}</span> },
          { key: 'un', label: 'Removed 30d', align: 'right', render: (a) => <span className="muted">{Math.round(a.installs * 0.02)}</span> },
        ]} rows={byApp} />
      </Panel>
      <Panel title="By organization" pad={false}>
        <div className="adm-apps-toolbar"><Select value={orgName(org)} onChange={(e) => setOrg(ORGS.find((o) => o.name === e.target.value).id)} options={ORGS.map((o) => o.name)} /><span className="muted small">{orgApps.length} installed</span></div>
        {orgApps.length === 0 && <Empty title="No apps installed" />}
        {orgApps.map((a) => (
          <ListItem key={a.id} lead={<Icon a={a} />} title={a.name} sub={`${a.cat} · v${a.version}`}
            right={<Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Uninstall" title="Uninstall for this org" onClick={() => confirm({
              title: `Uninstall ${a.name}`, label: 'Uninstall', danger: true, reason: true,
              body: <>Removes {a.name} from <b>{orgName(org)}</b> and revokes its token. Synced data already in EzyDesk stays. Org admins are notified.</>,
              onYes: () => { setInstalls((all) => ({ ...all, [org]: all[org].filter((x) => x !== a.id) })); toast(`${a.name} uninstalled from ${orgName(org)}`) },
            })} />} />
        ))}
      </Panel>
    </div>
  )
}

/* ---------- review queue ---------- */
function Review({ apps, setApps, reviews, setReviews, toast, confirm }) {
  const pending = reviews.filter((r) => !r.decision)
  const [sel, setSel] = useState(pending[0]?.id)
  const r = reviews.find((x) => x.id === sel) ?? pending[0]
  const app = r && apps.find((a) => a.id === r.app)
  const decide = (decision, note) => {
    setReviews((all) => all.map((x) => (x.id === r.id ? { ...x, decision, note } : x)))
    if (decision === 'Approved') setApps((all) => all.map((a) => (a.id === r.app ? { ...a, status: 'Published', version: r.version, scopes: r.kind === 'Update' ? [...new Set([...a.scopes, 'commerce:write'])] : a.scopes } : a)))
    if (decision === 'Rejected') setApps((all) => all.map((a) => (a.id === r.app && r.kind === 'New app' ? { ...a, status: 'Rejected' } : a)))
    const next = reviews.find((x) => !x.decision && x.id !== r.id)
    setSel(next?.id ?? r.id)
  }
  const failing = r?.checks.filter(([, ok]) => !ok).length ?? 0
  return (
    <div className="adm-apps-queue">
      <Panel title="Submissions" pad={false}>
        {reviews.map((x) => {
          const a = apps.find((y) => y.id === x.app)
          return <ListItem key={x.id} active={x.id === r?.id} onClick={() => setSel(x.id)} lead={<Icon a={a} />} title={`${a.name} ${x.version}`} sub={`${x.kind} · ${x.submitted}`}
            right={x.decision ? <Chip tone={{ Approved: 'ok', Rejected: 'bad', 'Changes requested': 'warn' }[x.decision]}>{x.decision}</Chip> : <Chip tone="info">Pending</Chip>} />
        })}
      </Panel>
      {r && app ? (
        <Panel title={`${app.name} ${r.version}`} actions={<Chip tone={r.kind === 'Update' ? 'acc' : 'info'}>{r.kind}</Chip>}>
          <div className="stack" style={{ gap: 16 }}>
            <dl className="adm-apps-kv">
              <dt>Developer</dt><dd>{app.dev}</dd>
              <dt>Submitted</dt><dd>{r.submitted} by <span className="mono">{r.by}</span></dd>
              <dt>Category</dt><dd>{app.cat}</dd>
              <dt>What it does</dt><dd>{app.desc} {r.notes}</dd>
            </dl>
            <div>
              <h3 style={{ fontSize: 13.5, marginBottom: 8 }}>{r.kind === 'Update' ? 'Scope changes' : 'Requested scopes'}</h3>
              <div className="adm-apps-diff">
                {r.kind === 'Update' && app.scopes.filter((s) => s !== 'commerce:write').map((s) => <span key={s} className="muted">  {s}</span>)}
                {r.scopesAdded.map((s) => <span key={s} className="add">+ {s}</span>)}
              </div>
            </div>
            <div>
              <h3 style={{ fontSize: 13.5, marginBottom: 4 }}>Checklist</h3>
              {r.checks.map(([l, ok]) => <div key={l} className="adm-apps-check">{ok ? <CircleCheck style={{ color: 'var(--ok)' }} /> : <CircleX style={{ color: 'var(--bad)' }} />}{l}</div>)}
            </div>
            {failing > 0 && !r.decision && <div className="adm-apps-banner" style={{ marginBottom: 0 }}><TriangleAlert />{failing} checklist item not met. Request changes or approve with a note.</div>}
            {r.decision ? (
              <div className="adm-apps-banner" style={{ marginBottom: 0, background: 'var(--panel-2)', color: 'var(--fg)' }}><span><b>{r.decision}</b> by Nadia Karim{r.note && ` · ${r.note}`}</span></div>
            ) : (
              <div className="row wrap">
                <Button variant="primary" icon={CircleCheck} onClick={() => confirm({ title: `Approve ${app.name} ${r.version}`, label: 'Approve & publish', body: r.kind === 'Update' ? <>{app.installs} orgs get the update; admins are asked to approve the new scope before it is used.</> : <>{app.name} is listed in Integrations for all orgs under {app.cat}.</>, onYes: () => { decide('Approved'); toast(`${app.name} ${r.version} approved and published`) } })}>Approve & publish</Button>
                <Button onClick={() => confirm({ title: 'Request changes', label: 'Send to developer', reason: true, reasonLabel: 'What needs to change', placeholder: 'For example: add the third listing screenshot', body: <>The developer is emailed at <span className="mono">{r.by}</span> and can resubmit.</>, onYes: (n) => { decide('Changes requested', n); toast('Changes requested') } })}>Request changes</Button>
                <Button variant="ghost" onClick={() => confirm({ title: `Reject ${app.name} ${r.version}`, label: 'Reject', danger: true, reason: true, body: 'The submission is closed. The developer gets the reason by email.', onYes: (n) => { decide('Rejected', n); toast('Submission rejected') } })}>Reject</Button>
              </div>
            )}
          </div>
        </Panel>
      ) : <Panel><Empty icon={CircleCheck} title="Queue is empty" /></Panel>}
    </div>
  )
}

const HEAD = {
  catalog: ['Catalog', 'Apps orgs can install from Integrations'],
  installs: ['Installs', 'Where each app is installed'],
  review: ['Review queue', 'New apps and updates waiting for approval'],
}
export default function Page({ page }) {
  const [toastNode, toast] = useToast()
  const [c, confirm] = useState(null)
  const [apps, setApps] = useState(APPS)
  const [installs, setInstalls] = useState(INSTALLS)
  const [reviews, setReviews] = useState(REVIEWS)
  const [creating, setCreating] = useState(false)
  const [t, s] = HEAD[page] ?? HEAD.catalog
  const props = { apps, setApps, installs, setInstalls, reviews, setReviews, toast, confirm }
  return (
    <>
      <PageHeader title={t} subtitle={s} actions={page === 'catalog' && <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New app</Button>} />
      {page === 'installs' ? <Installs {...props} /> : page === 'review' ? <Review {...props} /> : <Catalog {...props} />}
      {creating && <AppEditor app={Catalog.newApp} onClose={() => setCreating(false)} onSave={(d) => {
        setApps((all) => [...all, { ...d, id: `app${Date.now()}`, status: 'Draft', installs: 0, version: '0.1.0', color: '#475467' }])
        setCreating(false); toast(`${d.name} created as draft`)
      }} />}
      <div className="adm-apps-layer"><Confirm key={c?.title} c={c} onClose={() => confirm(null)} /></div>
      {toastNode}
    </>
  )
}
