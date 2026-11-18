import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CONTACTS } from '../crm/data'
import { contactHref } from '../crm/links'
import { useFlash, openPortal } from '../crm/flash'
import { Plus, Search, Eye, Upload, CircleCheck, Bell, MoreHorizontal } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Table, Avatar, Input, Select, Switch, Modal, Field, Segmented, Tabs, Menu, MenuItem, cx } from '../../components/ui'
import { ORG, PRODUCTS } from '../../data/mock'
import { findSection } from '../../nav'
import './portal-admin.css'

export default function Page({ page, section }) {
  if (page === 'visibility') return <Visibility section={section} />
  if (page === 'branding') return <Branding section={section} />
  return <Access section={section} />
}

const reqLabel = () => findSection('tickets')?.label || 'Requests'

/* ---------------- Client access ---------------- */
const PEOPLE = [
  { id: 1, name: 'Marco Rossi', email: 'marco@rossilabs.it', company: 'Rossi Labs', role: 'Admin', status: 'Active', last: 'Today, 10:42', via: 'Deal won' },
  { id: 2, name: 'Giulia Bianchi', email: 'giulia@rossilabs.it', company: 'Rossi Labs', role: 'Member', status: 'Active', last: 'Yesterday', via: 'Invited by Marco Rossi' },
  { id: 3, name: 'Luca Ferri', email: 'luca@rossilabs.it', company: 'Rossi Labs', role: 'Member', status: 'Invited', last: '—', via: 'Invited by Marco Rossi' },
  { id: 4, name: 'John Carter', email: 'john@carterco.us', company: 'Carter & Co', role: 'Admin', status: 'Active', last: 'Mon 16 Nov', via: 'Deal won' },
  { id: 5, name: 'Ana Lopez', email: 'ana@lopezpartners.mx', company: 'Lopez Partners', role: 'Admin', status: 'Active', last: 'Fri 13 Nov', via: 'Added by Sara Ali' },
  { id: 6, name: 'Diego Ruiz', email: 'diego@lopezpartners.mx', company: 'Lopez Partners', role: 'Member', status: 'Active', last: '2 Nov', via: 'Invited by Ana Lopez' },
  { id: 7, name: 'Yuki Tanaka', email: 'yuki@hoshi.jp', company: 'Hoshi', role: 'Admin', status: 'Active', last: 'Sun 15 Nov', via: 'Deal won' },
  { id: 8, name: 'Kenji Mori', email: 'kenji@hoshi.jp', company: 'Hoshi', role: 'Member', status: 'Disabled', last: '28 Sep', via: 'Invited by Yuki Tanaka' },
]
const ST = { Active: 'ok', Invited: 'info', Disabled: undefined }

function Access() {
  const [rows, setRows] = useState(PEOPLE)
  const [tab, setTab] = useState('people')
  const [q, setQ] = useState('')
  const [invite, setInvite] = useState(false)
  const navigate = useNavigate()
  const [flash, flashNode] = useFlash()
  // CRM contacts who are clients or trials and have no portal access yet
  const candidates = CONTACTS.filter((c) => c.company !== '—' && Object.values(c.products).some((p) => ['client', 'trial', 'vip', 'partner'].includes(p.s)) && !rows.some((r) => r.email === c.email))
  const [pick, setPick] = useState('')
  const [role, setRole] = useState('Admin')
  const sendInvite = () => {
    const c = candidates.find((x) => x.id === pick) || candidates[0]
    if (!c) return setInvite(false)
    setRows([...rows, { id: Date.now(), name: c.name, email: c.email, company: c.company, role, status: 'Invited', last: '—', via: 'Invited by Rafi Hasan' }])
    setInvite(false); setPick(''); flash(`Invite sent to ${c.email}`)
  }
  const set = (id, patch) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const list = rows.filter((r) => `${r.name} ${r.email} ${r.company}`.toLowerCase().includes(q.toLowerCase()))
  const companies = [...new Set(rows.map((r) => r.company))].map((c) => {
    const ppl = rows.filter((r) => r.company === c)
    return { id: c, company: c, users: ppl.filter((p) => p.status !== 'Disabled').length, admin: ppl.find((p) => p.role === 'Admin')?.name, last: ppl[0].last }
  })

  return (
    <div>
      <PageHeader title="Client access" subtitle={`portal.acme.com · ${rows.filter((r) => r.status === 'Active').length} active clients across ${companies.length} companies`}
        actions={<Button variant="primary" icon={Plus} onClick={() => setInvite(true)}>Invite client</Button>} />
      <div className="grid g21">
        <div>
          <Tabs value={tab} onChange={setTab} items={[{ id: 'people', label: 'People' }, { id: 'companies', label: 'Companies' }]} />
          <div className="ez-table-wrap">
            {tab === 'people' ? (
              <>
                <div className="ez-table-toolbar"><div className="pa-search-box"><Input icon={Search} placeholder="Search name, email, company" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
                <Table rows={list} columns={[
                  { key: 'name', label: 'Client', render: (r) => <div className="row"><Avatar name={r.name} size={24} /><div style={{ minWidth: 0 }}>{CONTACTS.some((c) => c.email === r.email) ? <button className="pa-link truncate" onClick={() => navigate(contactHref(CONTACTS.find((c) => c.email === r.email).id))}><b>{r.name}</b></button> : <b className="truncate">{r.name}</b>}<div className="ez-meta">{r.email}</div></div></div> },
                  { key: 'company', label: 'Company', render: (r) => <span className="small">{r.company}</span> },
                  { key: 'role', label: 'Role', render: (r) => <select className="select pa-mini" value={r.role} onChange={(e) => set(r.id, { role: e.target.value })}><option>Admin</option><option>Member</option></select> },
                  { key: 'status', label: 'Status', render: (r) => <Chip tone={ST[r.status]}>{r.status}</Chip> },
                  { key: 'last', label: 'Last sign-in', align: 'right', render: (r) => <span className="ez-mono pa-time">{r.last}</span> },
                  { key: 'm', label: '', width: 40, render: (r) => (
                    <Menu align="right" trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More" />}>
                      {r.status === 'Invited' && <MenuItem onClick={() => flash(`Invite sent again to ${r.email}`)}>Resend invite</MenuItem>}
                      {r.status !== 'Disabled' && <MenuItem onClick={() => flash(`Sign-in link sent to ${r.email}`)}>Send sign-in link</MenuItem>}
                      {r.status === 'Disabled'
                        ? <MenuItem onClick={() => { set(r.id, { status: 'Active' }); flash(`${r.name} can sign in again`) }}>Restore access</MenuItem>
                        : <MenuItem onClick={() => { set(r.id, { status: 'Disabled' }); flash(`${r.name} no longer has portal access`) }}>Remove access</MenuItem>}
                    </Menu>
                  ) },
                ]} />
              </>
            ) : (
              <Table rows={companies} columns={[
                { key: 'company', label: 'Company', render: (c) => <b>{c.company}</b> },
                { key: 'users', label: 'Portal users', align: 'right', render: (c) => <span className="ez-mono">{c.users}</span> },
                { key: 'admin', label: 'Company admin' },
                { key: 'last', label: 'Last activity', align: 'right', render: (c) => <span className="ez-mono pa-time">{c.last}</span> },
              ]} />
            )}
          </div>
        </div>

        <div className="stack">
          <Panel title="Sign-in">
            <div className="stack">
              <div className="row between small"><span>Email magic link</span><Switch on /></div>
              <div className="row between small"><span>Email and password</span><Switch on /></div>
              <div className="row between small"><span>Require 2FA for company admins</span><Switch /></div>
              <Field label="Session length"><Select options={['7 days', '30 days', '90 days']} defaultValue="30 days" /></Field>
            </div>
          </Panel>
          <Panel title="Who gets access">
            <div className="stack">
              <div className="row between small"><span>Give portal access when a deal is won</span><Switch on /></div>
              <div className="row between small"><span>Give access to contacts tagged Client</span><Switch on /></div>
              <div className="row between small"><span>Company admins can invite teammates</span><Switch on /></div>
              <Field label="Allowed email domains" hint="Teammates must use their company's domain."><Select options={['Company domain only', 'Any domain']} /></Field>
            </div>
          </Panel>
        </div>
      </div>

      <Modal open={invite} onClose={() => setInvite(false)} title="Invite client" width={500}
        footer={<><Button onClick={() => setInvite(false)}>Cancel</Button><Button variant="primary" disabled={!candidates.length} onClick={sendInvite}>Send invite</Button></>}>
        <div className="stack">
          <Field label="Contact" hint="Picked from CRM clients and trials. Their company is created in the portal if it doesn't exist.">
            {candidates.length ? (
              <select className="select" value={pick || candidates[0].id} onChange={(e) => setPick(e.target.value)}>
                {candidates.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.company}</option>)}
              </select>
            ) : <div className="small muted">Every client contact already has access.</div>}
          </Field>
          <Field label="Role"><Segmented items={['Admin', 'Member']} value={role} onChange={setRole} /></Field>
          <div className="small muted">They get an email from {ORG.name} with a sign-in link to portal.acme.com.</div>
        </div>
      </Modal>
      {flashNode}
    </div>
  )
}

/* ---------------- What clients see ---------------- */
const MODULES = () => [
  { id: 'req', name: reqLabel(), desc: 'List, detail and replies for their company', opts: ['Clients can open new ' + reqLabel().toLowerCase(), 'Show assignee name', 'Show linked card status', 'Clients see their whole company’s ' + reqLabel().toLowerCase()] },
  { id: 'proj', name: 'Project progress', desc: 'Read-only cards and roadmap', opts: ['Show card comments marked visible to customer', 'Show roadmap'] },
  { id: 'meet', name: 'Appointments & recordings', desc: 'Upcoming calls and shared meeting recordings', opts: ['Show AI meeting summary', 'Clients can reschedule'] },
  { id: 'kb', name: 'Help center', desc: 'Public articles plus clients-only categories', opts: [] },
  { id: 'log', name: 'Changelog', desc: 'Release notes from deployed versions', opts: [] },
  { id: 'notif', name: 'Notifications', desc: 'Status changes, replies and new releases', opts: ['Email digest'] },
]
const COMPANIES = [
  { id: 'rossi', company: 'Rossi Labs', product: 'Acme CRM', board: 'Rossi rollout', meet: true, log: true },
  { id: 'carter', company: 'Carter & Co', product: 'Acme Pay', board: 'Hidden', meet: true, log: true },
  { id: 'lopez', company: 'Lopez Partners', product: 'Acme CRM', board: 'Roadmap only', meet: false, log: true },
  { id: 'hoshi', company: 'Hoshi', product: 'Acme Pay', board: 'Hidden', meet: true, log: false },
]

function Visibility() {
  const mods = MODULES()
  const [on, setOn] = useState({ req: true, proj: true, meet: true, kb: true, log: true, notif: true })
  return (
    <div>
      <PageHeader title="What clients see" subtitle="Turn portal sections on or off for everyone, then adjust per company."
        actions={<Button variant="primary" icon={Eye} onClick={() => openPortal()}>Preview as client</Button>} />
      <div className="grid g21">
        <Panel pad={false} title="Portal sections">
          {mods.map((m) => (
            <div key={m.id} className="pa-mod">
              <div className="row between">
                <div className="grow"><div className="ez-row-title">{m.name}</div><div className="ez-meta">{m.desc}</div></div>
                <Switch on={on[m.id]} onChange={(v) => setOn({ ...on, [m.id]: v })} label={m.name} />
              </div>
              {on[m.id] && m.opts.length > 0 && (
                <div className="pa-opts">
                  {m.opts.map((o, i) => <div key={o} className="row between small"><span className="muted">{o}</span><Switch on={i < 2} /></div>)}
                </div>
              )}
            </div>
          ))}
        </Panel>
        <Panel title="Client sees">
          <div className="pa-preview">
            <div className="pa-preview-top"><span className="pa-logo">A</span><b className="small">Acme</b><span className="grow" /><Bell strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /><Avatar name="Marco Rossi" size={24} /></div>
            <div className="pa-preview-nav">
              {mods.filter((m) => on[m.id] && m.id !== 'notif').map((m) => <span key={m.id} className={cx(m.id === 'req' && 'on')}>{m.name}</span>)}
            </div>
            <div className="pa-preview-body">
              {on.req && <div className="pa-pv-row"><span><span className="ez-mono">#1041</span> Login fails on Safari 17</span><Chip tone="info">In review</Chip></div>}
              {on.req && <div className="pa-pv-row"><span><span className="ez-mono">#1047</span> Webhook retries for deal updates</span><Chip tone="warn">Waiting on you</Chip></div>}
              {on.proj && <div className="pa-pv-row"><span>Rossi rollout · <span className="ez-mono">7 of 10</span> done</span><span className="xs muted ez-mono">70%</span></div>}
              {!on.req && !on.proj && <div className="xs muted">Only the help center is visible.</div>}
            </div>
          </div>
          <div className="xs muted pa-note">Shown as Marco Rossi (Rossi Labs). Internal notes and agent-only events are never shown.</div>
        </Panel>
      </div>

      <Panel pad={false} title="Per company" className="pa-gap">
        <Table rows={COMPANIES} columns={[
          { key: 'company', label: 'Company', render: (c) => <div><div className="ez-row-title">{c.company}</div><div className="ez-meta">{c.product}</div></div> },
          { key: 'req', label: reqLabel(), render: () => <Chip tone={on.req ? 'ok' : undefined}>{on.req ? 'On' : 'Off'}</Chip> },
          { key: 'board', label: 'Project progress', render: (c) => <select className="select pa-mini" defaultValue={c.board} disabled={!on.proj}>
            <option>Rossi rollout</option><option>Carter onboarding</option><option>Roadmap only</option><option>Hidden</option></select> },
          { key: 'meet', label: 'Recordings', render: (c) => <Switch key={String(on.meet)} on={c.meet && on.meet} /> },
          { key: 'log', label: 'Changelog', render: (c) => <Switch key={String(on.log)} on={c.log && on.log} /> },
        ]} />
      </Panel>
    </div>
  )
}

/* ---------------- Branding ---------------- */
function Branding() {
  const [name, setName] = useState('Acme Customer Portal')
  const [welcome, setWelcome] = useState('Track your requests, project progress and meetings in one place.')
  const [color, setColor] = useState('accent')
  const [saved, setSaved] = useState(false)
  const [flash, flashNode] = useFlash()
  const swatch = { accent: 'var(--color-primary)', crm: PRODUCTS[0].color, pay: PRODUCTS[1].color }

  return (
    <div>
      <PageHeader title="Portal branding" subtitle="How the portal looks to your clients. Uses your workspace logo by default."
        actions={<Button variant="primary" icon={saved ? CircleCheck : undefined} onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 1800) }}>{saved ? 'Saved' : 'Save changes'}</Button>} />
      <div className="grid g2">
        <div className="stack">
          <Panel title="Identity">
            <div className="stack">
              <div className="row"><span className="pa-logo lg">A</span><div className="grow"><div className="small strong">Logo</div><div className="xs muted">SVG or PNG, at least 128 px</div></div><Button size="sm" icon={Upload} onClick={() => flash('Choose an SVG or PNG. The new logo shows in the portal, emails and sign-in page.')}>Replace</Button></div>
              <Field label="Portal name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Welcome text"><Input value={welcome} onChange={(e) => setWelcome(e.target.value)} /></Field>
              <Field label="Brand color">
                <div className="row">
                  {Object.entries(swatch).map(([k, v]) => (
                    <button key={k} aria-label={k} className={cx('pa-swatch', color === k && 'on')} style={{ background: v }} onClick={() => setColor(k)} />
                  ))}
                  <span className="xs muted">{color === 'accent' ? 'Workspace accent' : color === 'crm' ? 'Acme CRM' : 'Acme Pay'}</span>
                </div>
              </Field>
            </div>
          </Panel>
          <Panel title="Domain and email">
            <div className="stack">
              <Field label="Custom domain"><Input defaultValue="portal.acme.com" /></Field>
              <Field label="Emails sent from" hint="Invites, sign-in links and notifications."><Input defaultValue="support@acme.com" /></Field>
              <div className="row between small"><span>Hide "Powered by EzyDesk"</span><Switch on /></div>
            </div>
          </Panel>
        </div>
        <Panel title="Preview" actions={<span className="ez-meta">portal.acme.com</span>}>
          <div className="pa-preview" style={{ '--pa-brand': swatch[color] }}>
            <div className="pa-preview-top"><span className="pa-logo" style={{ background: 'var(--pa-brand)' }}>A</span><b className="small truncate">{name}</b><span className="grow" /><Avatar name="Marco Rossi" size={24} /></div>
            <div className="pa-hero">
              <div className="strong">Welcome back, Marco</div>
              <div className="small muted">{welcome}</div>
              <div className="pa-search"><Search strokeWidth={1.8} size={14} aria-hidden="true" />Search help articles</div>
            </div>
            <div className="pa-preview-body">
              <div className="pa-pv-row"><span>Open {reqLabel().toLowerCase()}</span><b className="ez-mono">3</b></div>
              <div className="pa-pv-row"><span>Next meeting</span><span className="xs muted ez-mono">Thu 19 Nov, 15:00 CET</span></div>
              <div className="pa-btn" style={{ background: 'var(--pa-brand)' }}>New {reqLabel().toLowerCase().replace(/s$/, '')}</div>
            </div>
          </div>
          <div className="row pa-note"><Button size="sm" icon={Eye} onClick={() => openPortal()}>Open the portal</Button></div>
        </Panel>
      </div>
      {flashNode}
    </div>
  )
}
