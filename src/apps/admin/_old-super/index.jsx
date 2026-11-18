import './super.css'
import { useState } from 'react'
import { Plus, Search, Download, Eye, ShieldAlert, Ban, RotateCcw, LogOut } from 'lucide-react'
import {
  PageHeader, Button, Chip, Dot, Input, Select, Switch, Segmented, Tabs, Table, KpiRow, Panel,
  Modal, Drawer, Field, Textarea, Avatar, Progress, Empty,
} from '../../components/ui'

/* ---------------- data ---------------- */
const ORGS = [
  { id: 'acme', name: 'Acme Inc.', domain: 'acme.com', status: 'Active', owner: 'Arif Sarkar', members: 8, products: 2, sections: 'All', chats: 4210, tickets: 612, ai: 1840, storage: 38, created: '14 Mar 2025', last: 'Now' },
  { id: 'kite', name: 'Kite Labs', domain: 'kitelabs.io', status: 'Active', owner: 'Hana Ito', members: 42, products: 3, sections: '14 of 17', chats: 12480, tickets: 1904, ai: 6120, storage: 71, created: '2 Aug 2024', last: '2 min ago' },
  { id: 'northwind', name: 'Northwind', domain: 'northwind.io', status: 'Active', owner: 'Sam Patel', members: 27, products: 1, sections: '11 of 17', chats: 8930, tickets: 1102, ai: 2210, storage: 54, created: '19 Nov 2024', last: '6 min ago' },
  { id: 'hoshi', name: 'Hoshi Studio', domain: 'hoshi.jp', status: 'Active', owner: 'Yuki Tanaka', members: 12, products: 2, sections: '9 of 17', chats: 2140, tickets: 288, ai: 940, storage: 22, created: '7 Jan 2025', last: '1 hour ago' },
  { id: 'rossi', name: 'Rossi Labs', domain: 'rossilabs.it', status: 'Active', owner: 'Marco Rossi', members: 9, products: 1, sections: '8 of 17', chats: 1220, tickets: 154, ai: 310, storage: 11, created: '30 May 2025', last: '3 hours ago' },
  { id: 'nimbus', name: 'Nimbus Apps', domain: 'nimbusapps.co', status: 'Onboarding', owner: 'Ola Bergström', members: 3, products: 1, sections: '4 of 17', chats: 18, tickets: 2, ai: 0, storage: 1, created: '15 Nov 2026', last: 'Yesterday' },
  { id: 'pebble', name: 'Pebble Finance', domain: 'pebble.finance', status: 'Active', owner: 'Grace Okafor', members: 64, products: 4, sections: 'All', chats: 21300, tickets: 3410, ai: 9800, storage: 88, created: '11 Apr 2024', last: 'Now' },
  { id: 'orbit', name: 'Orbit Logistics', domain: 'orbitlog.com', status: 'Active', owner: 'Diego Ruiz', members: 19, products: 2, sections: '10 of 17', chats: 5310, tickets: 720, ai: 1450, storage: 33, created: '23 Sep 2025', last: '25 min ago' },
  { id: 'brightway', name: 'Brightway', domain: 'brightway.co.uk', status: 'Suspended', owner: 'Tom Hale', members: 6, products: 1, sections: 'Chat', chats: 0, tickets: 0, ai: 0, storage: 4, created: '2 Feb 2025', last: '9 days ago', reason: 'Spam reports from widget' },
  { id: 'bluefin', name: 'Bluefin Health', domain: 'bluefinhealth.com', status: 'Onboarding', owner: 'Amara Nwosu', members: 5, products: 1, sections: '6 of 17', chats: 64, tickets: 9, ai: 12, storage: 2, created: '10 Nov 2026', last: '4 hours ago' },
]
const FEATURES = [
  ['Live chat', true], ['Requests', true], ['Projects', true], ['CRM & email', true], ['Calendar & meetings', true], ['Team & shifts', true],
  ['Team Docs', true], ['Messages', true], ['Knowledge Base', true], ['Client portal', true], ['Incidents & status page', true],
  ['Automations', true], ['AI agents & MCP', true], ['Integrations', true], ['Reports', true], ['Meeting recording', true], ['Co-browsing', false],
]
const NOTES = {
  acme: [{ by: 'Nadia Karim', when: '3 Nov 2026', text: 'Moved Night shift to Dhaka timezone with their admin on a call. All good.' }],
  kite: [{ by: 'Tom Becker', when: '28 Oct 2026', text: 'Asked about importing 3 more Jira projects. Import limits raised for this month.' }],
  brightway: [{ by: 'Nadia Karim', when: '8 Nov 2026', text: 'Suspended after repeated spam reports from their widget. Owner contacted by email.' }],
}
const statusTone = { Active: 'ok', Onboarding: 'info', Suspended: 'bad' }
const fmt = (n) => n.toLocaleString('en-US')
const initials = (n) => n.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

/* ---------------- Organizations ---------------- */
function OrgDrawer({ org, onClose, onImpersonate, onSuspend }) {
  const [tab, setTab] = useState('overview')
  const [notes, setNotes] = useState(NOTES[org.id] ?? [])
  const [draft, setDraft] = useState('')
  return (
    <Drawer open onClose={onClose} title="Organization"
      footer={<>
        {org.status === 'Suspended'
          ? <Button icon={RotateCcw} onClick={() => onSuspend(org)} style={{ marginRight: 'auto' }}>Reactivate</Button>
          : <Button variant="danger" icon={Ban} onClick={() => onSuspend(org)} style={{ marginRight: 'auto' }}>Suspend</Button>}
        <Button variant="primary" icon={Eye} disabled={org.status === 'Suspended'} onClick={() => onImpersonate(org)}>Impersonate</Button>
      </>}>
      <div className="stack" style={{ gap: 16 }}>
        <div className="super-org">
          <span className="super-org-logo lg">{initials(org.name)}</span>
          <div className="grow"><div className="row"><b style={{ fontSize: 15 }}>{org.name}</b><Chip tone={statusTone[org.status]}>{org.status}</Chip></div><div className="muted small">{org.domain} · created {org.created}</div></div>
        </div>
        <Tabs value={tab} onChange={setTab} items={[{ id: 'overview', label: 'Overview' }, { id: 'features', label: 'Features' }, { id: 'notes', label: 'Notes', count: notes.length }]} />
        {tab === 'overview' && (
          <>
            {org.reason && <div className="super-banner" style={{ marginBottom: 0, color: 'var(--bad)', background: 'var(--bad-soft)' }}><ShieldAlert />Suspended: {org.reason}</div>}
            <dl className="super-kv">
              <dt>Owner</dt><dd className="row"><Avatar name={org.owner} size={20} />{org.owner}</dd>
              <dt>Members</dt><dd>{org.members}</dd>
              <dt>Products</dt><dd>{org.products}</dd>
              <dt>Sections on</dt><dd>{org.sections}</dd>
              <dt>Last active</dt><dd>{org.last}</dd>
            </dl>
            <div className="super-mini">
              <div><small>Chats (30d)</small><b>{fmt(org.chats)}</b></div>
              <div><small>Requests (30d)</small><b>{fmt(org.tickets)}</b></div>
              <div><small>AI agent actions (30d)</small><b>{fmt(org.ai)}</b></div>
              <div><small>Storage</small><b>{org.storage} GB</b><div style={{ marginTop: 6 }}><Progress value={org.storage} tone={org.storage > 80 ? 'warn' : undefined} /></div></div>
            </div>
          </>
        )}
        {tab === 'features' && (
          <div>
            <div className="muted small" style={{ marginBottom: 6 }}>Turn sections and features on or off for this organization.</div>
            {FEATURES.map(([f, on]) => (
              <div key={f} className="super-feature"><span>{f}</span><Switch on={org.id === 'brightway' ? f === 'Live chat' : on} label={f} /></div>
            ))}
          </div>
        )}
        {tab === 'notes' && (
          <div className="stack">
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add an internal note. Only platform staff see this." style={{ minHeight: 70 }} />
            <div><Button size="sm" variant="primary" disabled={!draft.trim()} onClick={() => { setNotes([{ by: 'Tom Becker', when: 'Just now', text: draft.trim() }, ...notes]); setDraft('') }}>Add note</Button></div>
            {notes.length === 0 && <div className="muted small">No notes yet.</div>}
            {notes.map((n, i) => (
              <div key={i} className="super-note"><div className="row xs muted" style={{ marginBottom: 4 }}><b style={{ color: 'var(--fg)' }}>{n.by}</b>· {n.when}</div>{n.text}</div>
            ))}
          </div>
        )}
      </div>
    </Drawer>
  )
}

function Orgs() {
  const [orgs, setOrgs] = useState(ORGS)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const [suspend, setSuspend] = useState(null)
  const [imp, setImp] = useState(null)
  const [active, setActive] = useState(null)
  const [creating, setCreating] = useState(false)
  const count = (s) => orgs.filter((o) => o.status === s).length
  const rows = orgs.filter((o) => (filter === 'all' || o.status === filter) && `${o.name} ${o.domain} ${o.owner}`.toLowerCase().includes(q.toLowerCase()))
  const toggleSuspend = (o) => {
    const status = o.status === 'Suspended' ? 'Active' : 'Suspended'
    const next = { ...o, status, reason: status === 'Suspended' ? 'Suspended by platform admin' : undefined }
    setOrgs(orgs.map((x) => (x.id === o.id ? next : x)))
    setOpen((cur) => (cur?.id === o.id ? next : cur))
    setSuspend(null)
  }
  return (
    <>
      <PageHeader title="Organizations" subtitle="All organizations on EzyDesk" actions={<Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>New organization</Button>} />
      {active && (
        <div className="super-banner"><Eye /><span className="grow">Impersonating <b>{active.name}</b> as {active.owner}. Every action is logged.</span><Button size="sm" icon={LogOut} onClick={() => setActive(null)}>End session</Button></div>
      )}
      <KpiRow items={[
        { label: 'Organizations', value: '128', delta: '+6 this month', trend: 'up' },
        { label: 'Active members', value: '3,940', delta: '+212 this month', trend: 'up' },
        { label: 'Onboarding', value: String(count('Onboarding') + 4), delta: 'set up in the last 14 days' },
        { label: 'Suspended', value: String(count('Suspended') + 2) },
      ]} />
      <div className="panel">
        <div className="super-toolbar">
          <Tabs value={filter} onChange={setFilter} items={[{ id: 'all', label: 'All' }, { id: 'Active', label: 'Active' }, { id: 'Onboarding', label: 'Onboarding' }, { id: 'Suspended', label: 'Suspended' }]} />
          <span className="grow" />
          <Input icon={Search} placeholder="Search name, domain or owner" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {rows.length ? (
          <Table rows={rows} onRowClick={setOpen} columns={[
            { key: 'name', label: 'Organization', render: (o) => (
              <span className="super-org"><span className="super-org-logo">{initials(o.name)}</span><span style={{ minWidth: 0 }}><span style={{ display: 'block', fontWeight: 500 }}>{o.name}</span><span className="muted xs">{o.domain}</span></span></span>) },
            { key: 'status', label: 'Status', width: 110, render: (o) => <Chip tone={statusTone[o.status]}>{o.status}</Chip> },
            { key: 'owner', label: 'Owner', width: 150, render: (o) => <span className="muted">{o.owner}</span> },
            { key: 'members', label: 'Members', width: 90, align: 'right' },
            { key: 'chats', label: 'Chats (30d)', width: 110, align: 'right', render: (o) => fmt(o.chats) },
            { key: 'sections', label: 'Sections on', width: 110, render: (o) => <span className="muted">{o.sections}</span> },
            { key: 'last', label: 'Last active', width: 110, render: (o) => <span className="muted small">{o.last}</span> },
          ]} />
        ) : <Empty title="No organizations found">Try a different search.</Empty>}
      </div>

      {open && <OrgDrawer key={open.id + open.status} org={open} onClose={() => setOpen(null)} onImpersonate={(o) => setImp(o)} onSuspend={(o) => (o.status === 'Suspended' ? toggleSuspend(o) : setSuspend(o))} />}

      <Modal open={!!suspend} onClose={() => setSuspend(null)} title={`Suspend ${suspend?.name ?? ''}`} width={460}
        footer={<><Button onClick={() => setSuspend(null)}>Cancel</Button><Button variant="primary" onClick={() => toggleSuspend(suspend)}>Suspend organization</Button></>}>
        <div className="stack">
          <p className="muted">Members are signed out and the chat widget stops loading. Data is kept and the organization can be reactivated.</p>
          <Field label="Reason"><Select options={['Abuse or spam', 'Owner request', 'Security concern', 'Other']} /></Field>
          <Field label="Note to owner (optional)"><Textarea placeholder="Sent to the owner by email" style={{ minHeight: 64 }} /></Field>
        </div>
      </Modal>

      <Modal open={!!imp} onClose={() => setImp(null)} title={`Impersonate ${imp?.name ?? ''}`} width={460}
        footer={<><Button onClick={() => setImp(null)}>Cancel</Button><Button variant="primary" icon={Eye} onClick={() => { setActive(imp); setImp(null); setOpen(null) }}>Start session</Button></>}>
        <div className="stack">
          <p className="muted">You’ll see the workspace as its owner, {imp?.owner}. The session is logged and the org’s admins can see it in their audit log.</p>
          <Field label="Reason"><Input placeholder="e.g. Support ticket #4821" /></Field>
          <Field label="Session length"><Select options={['30 minutes', '1 hour', '4 hours']} /></Field>
        </div>
      </Modal>

      <Modal open={creating} onClose={() => setCreating(false)} title="New organization" width={460}
        footer={<><Button onClick={() => setCreating(false)}>Cancel</Button><Button variant="primary" onClick={() => {
          setOrgs([{ id: `o${Date.now()}`, name: 'Lumen Studio', domain: 'lumen.studio', status: 'Onboarding', owner: 'Invite pending', members: 1, products: 0, sections: '—', chats: 0, tickets: 0, ai: 0, storage: 0, created: '17 Nov 2026', last: 'Never' }, ...orgs])
          setCreating(false)
        }}>Create and invite owner</Button></>}>
        <div className="stack">
          <Field label="Organization name"><Input defaultValue="Lumen Studio" /></Field>
          <Field label="Domain"><Input defaultValue="lumen.studio" /></Field>
          <Field label="Owner email" hint="They get an invite to finish setup."><Input defaultValue="owner@lumen.studio" /></Field>
        </div>
      </Modal>
    </>
  )
}

/* ---------------- Usage ---------------- */
const DAYS30 = Array.from({ length: 30 }, (_, i) => {
  const date = new Date(2026, 9, 19 + i) // 19 Oct → 17 Nov 2026
  const wk = date.getDay() === 0 || date.getDay() === 6
  const base = 19800 + i * 95 + ((i * 37) % 7) * 420
  return { label: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), wk, v: Math.round(wk ? base * 0.55 : base) }
})
const SERVICES = [
  { name: 'Dashboard & API', up: '99.99%', p95: '182 ms', tone: 'ok' },
  { name: 'Chat realtime', up: '99.97%', p95: '64 ms', tone: 'ok' },
  { name: 'Chat widget CDN', up: '100%', p95: '41 ms', tone: 'ok' },
  { name: 'Email delivery', up: '99.82%', p95: '2.1 s', tone: 'warn', note: 'Delays to Outlook.com' },
  { name: 'Video meetings', up: '99.95%', p95: '—', tone: 'ok' },
  { name: 'MCP server', up: '99.93%', p95: '240 ms', tone: 'ok' },
  { name: 'Webhooks', up: '99.90%', p95: '310 ms', tone: 'ok' },
]

function Usage() {
  const [range, setRange] = useState('30d')
  const max = Math.max(...DAYS30.map((d) => d.v))
  const top = [...ORGS].sort((a, b) => b.chats - a.chats).slice(0, 6)
  return (
    <>
      <PageHeader title="Usage" subtitle="Platform usage and health"
        actions={<><Segmented value={range} onChange={setRange} items={[{ id: '7d', label: '7 days' }, { id: '30d', label: '30 days' }, { id: '90d', label: '90 days' }]} /><Button icon={Download}>Export</Button></>} />
      <KpiRow items={[
        { label: 'Active organizations', value: '121', delta: '+4.3%', trend: 'up' },
        { label: 'Active members', value: '3,940', delta: '+5.7%', trend: 'up' },
        { label: 'Chats', value: '618,240', delta: '+8.1%', trend: 'up' },
        { label: 'AI agent actions', value: '184,902', delta: '+21%', trend: 'up' },
      ]} />
      <div className="grid g21" style={{ marginBottom: 14 }}>
        <Panel title="Chats per day" actions={<span className="muted small">All organizations · weekends lighter</span>} pad={false}>
          <div className="super-chart">
            <div className="super-bars">
              {DAYS30.map((d) => (
                <div key={d.label} className={d.wk ? 'weekend' : ''}>
                  <span style={{ height: `${(d.v / max) * 100}%` }} />
                  <span className="tip">{d.label} · {fmt(d.v)} chats</span>
                </div>
              ))}
            </div>
            <div className="super-axis"><span>{DAYS30[0].label}</span><span>{DAYS30[15].label}</span><span>Today</span></div>
          </div>
        </Panel>
        <Panel title="Platform health" actions={<Chip tone="warn">1 degraded</Chip>} pad={false}>
          {SERVICES.map((s) => (
            <div key={s.name} className="super-health">
              <Dot tone={s.tone} />
              <div className="grow" style={{ minWidth: 0 }}><div className="truncate">{s.name}</div><div className="muted xs truncate">{s.note ?? `${s.up} uptime · p95 ${s.p95}`}</div></div>
              <div className="super-uptime" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} className={s.tone === 'warn' && i === 13 ? 'warn' : ''} />)}</div>
            </div>
          ))}
        </Panel>
      </div>
      <Panel title="Top organizations" actions={<span className="muted small">Last 30 days</span>} pad={false}>
        <Table rows={top} columns={[
          { key: 'name', label: 'Organization', render: (o) => <span className="super-org"><span className="super-org-logo">{initials(o.name)}</span><span style={{ fontWeight: 500 }}>{o.name}</span></span> },
          { key: 'members', label: 'Members', width: 90, align: 'right' },
          { key: 'chats', label: 'Chats', width: 100, align: 'right', render: (o) => fmt(o.chats) },
          { key: 'tickets', label: 'Requests', width: 100, align: 'right', render: (o) => fmt(o.tickets) },
          { key: 'ai', label: 'AI actions', width: 100, align: 'right', render: (o) => fmt(o.ai) },
          { key: 'storage', label: 'Storage', width: 170, render: (o) => <span className="row"><span className="grow"><Progress value={o.storage} tone={o.storage > 80 ? 'warn' : undefined} /></span><span className="muted small" style={{ width: 44, textAlign: 'right' }}>{o.storage} GB</span></span> },
        ]} />
      </Panel>
    </>
  )
}

/* ---------------- Audit ---------------- */
const AUDIT = [
  { id: 1, t: 'Today 11:10', actor: 'Nadia Karim', action: 'Impersonated', org: 'Kite Labs', detail: 'As Hana Ito · reason: Support ticket #4821 · 22 min', ip: '91.204.12.8' },
  { id: 2, t: 'Today 09:44', actor: 'Tom Becker', action: 'Turned feature on', org: 'Pebble Finance', detail: 'Co-browsing', ip: '91.204.12.3' },
  { id: 3, t: 'Yesterday 17:20', actor: 'Tom Becker', action: 'Created organization', org: 'Nimbus Apps', detail: 'Owner invite sent to ola@nimbusapps.co', ip: '91.204.12.3' },
  { id: 4, t: 'Yesterday 15:02', actor: 'System', action: 'Raised alert', org: '—', detail: 'Email delivery p95 above 2 s', ip: '—' },
  { id: 5, t: '15 Nov 10:31', actor: 'Nadia Karim', action: 'Added note', org: 'Acme Inc.', detail: 'Night shift timezone call', ip: '91.204.12.8' },
  { id: 6, t: '10 Nov 12:15', actor: 'Tom Becker', action: 'Created organization', org: 'Bluefin Health', detail: 'Owner invite sent to amara@bluefinhealth.com', ip: '91.204.12.3' },
  { id: 7, t: '8 Nov 16:48', actor: 'Nadia Karim', action: 'Suspended organization', org: 'Brightway', detail: 'Reason: Abuse or spam', ip: '91.204.12.8' },
  { id: 8, t: '6 Nov 09:05', actor: 'Tom Becker', action: 'Turned feature off', org: 'Brightway', detail: 'Automations, AI agents & MCP', ip: '91.204.12.3' },
  { id: 9, t: '3 Nov 14:22', actor: 'Nadia Karim', action: 'Impersonated', org: 'Acme Inc.', detail: 'As Arif Sarkar · reason: Shift setup help · 35 min', ip: '91.204.12.8' },
  { id: 10, t: '28 Oct 11:40', actor: 'Tom Becker', action: 'Changed limit', org: 'Kite Labs', detail: 'Monthly import items 5,000 → 20,000', ip: '91.204.12.3' },
]
const actionTone = (a) => (a.startsWith('Suspended') ? 'bad' : a === 'Impersonated' ? 'warn' : a.startsWith('Created') ? 'ok' : undefined)

function Audit() {
  const [q, setQ] = useState('')
  const [actor, setActor] = useState('Anyone')
  const [action, setAction] = useState('All actions')
  const [open, setOpen] = useState(null)
  const rows = AUDIT.filter((r) => (actor === 'Anyone' || r.actor === actor) && (action === 'All actions' || r.action === action)
    && `${r.org} ${r.detail}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHeader title="Audit" subtitle="Actions by platform staff and the system" actions={<Button icon={Download}>Export CSV</Button>} />
      <div className="panel">
        <div className="super-toolbar">
          <Input icon={Search} placeholder="Search organization or detail" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select value={actor} onChange={(e) => setActor(e.target.value)} options={['Anyone', 'Nadia Karim', 'Tom Becker', 'System']} />
          <Select value={action} onChange={(e) => setAction(e.target.value)} options={['All actions', ...new Set(AUDIT.map((a) => a.action))]} />
          <span className="grow" />
          <Segmented items={['30 days', '90 days', 'All time']} />
        </div>
        {rows.length ? (
          <Table rows={rows} onRowClick={setOpen} columns={[
            { key: 't', label: 'Time', width: 130, render: (r) => <span className="muted small">{r.t}</span> },
            { key: 'actor', label: 'Actor', width: 150, render: (r) => <span className="row">{r.actor === 'System' ? <span className="super-org-logo" style={{ width: 22, height: 22, fontSize: 9 }}>SYS</span> : <Avatar name={r.actor} size={22} />}{r.actor}</span> },
            { key: 'action', label: 'Action', width: 190, render: (r) => <Chip tone={actionTone(r.action)}>{r.action}</Chip> },
            { key: 'org', label: 'Organization', width: 150 },
            { key: 'detail', label: 'Detail', render: (r) => <span className="muted truncate" style={{ display: 'block', maxWidth: 340 }}>{r.detail}</span> },
          ]} />
        ) : <Empty title="No matching events">Try another filter.</Empty>}
      </div>
      {open && (
        <Drawer open onClose={() => setOpen(null)} title={open.action}>
          <dl className="super-kv">
            <dt>When</dt><dd>{open.t} UTC</dd>
            <dt>Actor</dt><dd>{open.actor}</dd>
            <dt>Organization</dt><dd>{open.org}</dd>
            <dt>Detail</dt><dd>{open.detail}</dd>
            <dt>IP address</dt><dd className="mono">{open.ip}</dd>
          </dl>
          {open.action === 'Impersonated' && <div className="muted small" style={{ marginTop: 16 }}>Also recorded in {open.org}’s own audit log.</div>}
        </Drawer>
      )}
    </>
  )
}

export default function Page({ page }) {
  if (page === 'usage') return <Usage />
  if (page === 'audit') return <Audit />
  return <Orgs />
}
