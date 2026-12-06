import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CONTACTS, COMPANIES as CRM_COMPANIES } from '../crm/data'
import { contactHref } from '../crm/links'
import { openPortal } from '../crm/flash'
import { Plus, Search, Eye, Upload, Bell, MoreHorizontal, Users } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Table, Avatar, Input, Select, Switch, Modal, Field, Segmented, Tabs, Menu, MenuItem, Empty, cx } from '../../components/ui'
import { ORG } from '../../data/mock'
import { findSection } from '../../nav'
import { toast, toastUndo } from '../settings/toast'
import { useRequests } from '../tickets/store'
import { STATUS, CARDS, UPCOMING, portalRequests } from '../../apps/portal/data'
import { usePortalSettings, patchPortal, setPortalPeople, patchPortalCompany, SECTION_OPTS, BRAND_COLORS, brandColor } from './store'
import './portal-admin.css'

export default function Page({ page, section }) {
  if (page === 'visibility') return <Visibility section={section} />
  if (page === 'branding') return <Branding section={section} />
  return <Access section={section} />
}

const reqLabel = () => findSection('tickets')?.label || 'Requests'
const APPLY_HINT = 'Changes save automatically and show in the portal right away.'
const OpenPortalButton = ({ primary }) => <Button variant={primary ? 'primary' : undefined} icon={Eye} onClick={() => openPortal()} title="Opens the client portal in a new tab, signed in as Marco Rossi (Rossi Labs)">Open the portal</Button>

/* ---------------- Client access ---------------- */
const ST = { Active: 'ok', Invited: 'info', Disabled: undefined }

function Access() {
  const { people: rows, signin, access } = usePortalSettings()
  const [tab, setTab] = useState('people')
  const [q, setQ] = useState('')
  const [invite, setInvite] = useState(false)
  const navigate = useNavigate()
  // CRM contacts who are clients or trials and have no portal access yet
  const candidates = CONTACTS.filter((c) => c.company !== '—' && Object.values(c.products).some((p) => ['client', 'trial', 'vip', 'partner'].includes(p.s)) && !rows.some((r) => r.email === c.email))
  const [pick, setPick] = useState('')
  const [role, setRole] = useState('Admin')
  const sendInvite = () => {
    const c = candidates.find((x) => x.id === pick) || candidates[0]
    if (!c) return setInvite(false)
    setPortalPeople((rs) => [...rs, { id: Date.now(), name: c.name, email: c.email, company: c.company, role, status: 'Invited', last: '—', via: 'Invited by Rafi Hasan' }])
    setInvite(false); setPick(''); toast(`Invite sent to ${c.email}`)
  }
  const set = (id, patch) => setPortalPeople((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const setAccess = (r, status) => {
    const before = r.status
    set(r.id, { status })
    toastUndo(status === 'Disabled' ? `${r.name} no longer has portal access` : `${r.name} can sign in again`, () => set(r.id, { status: before }))
  }
  const list = rows.filter((r) => `${r.name} ${r.email} ${r.company}`.toLowerCase().includes(q.toLowerCase()))
  const companies = [...new Set(rows.map((r) => r.company))].map((c) => {
    const ppl = rows.filter((r) => r.company === c)
    return { id: c, company: c, crm: CRM_COMPANIES.find((x) => x.name === c)?.id, users: ppl.filter((p) => p.status !== 'Disabled').length, admin: ppl.find((p) => p.role === 'Admin')?.name ?? '—', last: ppl[0].last }
  })

  return (
    <div>
      <PageHeader title="Client access" subtitle={`portal.acme.com · ${rows.filter((r) => r.status === 'Active').length} active clients across ${companies.length} companies. ${APPLY_HINT}`}
        actions={<Button variant="primary" icon={Plus} onClick={() => setInvite(true)}>Invite client</Button>} />
      <div className="grid g21">
        <div>
          <Tabs value={tab} onChange={setTab} items={[{ id: 'people', label: 'People' }, { id: 'companies', label: 'Companies' }]} />
          <div className="ez-table-wrap">
            {tab === 'people' ? (
              <>
                <div className="ez-table-toolbar"><div className="pa-search-box"><Input icon={Search} placeholder="Search name, email, company" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search clients" /></div></div>
                {list.length === 0 ? (
                  <Empty icon={Users} title={q ? 'No clients match' : 'No clients yet'} action={q ? <Button size="sm" onClick={() => setQ('')}>Clear search</Button> : <Button size="sm" icon={Plus} onClick={() => setInvite(true)}>Invite client</Button>}>
                    {q ? 'Try another name, email or company.' : 'Invite a client from your CRM contacts.'}
                  </Empty>
                ) : (
                  <Table rows={list} columns={[
                    { key: 'name', label: 'Client', render: (r) => <div className="row"><Avatar name={r.name} size={24} /><div style={{ minWidth: 0 }}>{CONTACTS.some((c) => c.email === r.email) ? <button type="button" className="pa-link truncate" onClick={() => navigate(contactHref(CONTACTS.find((c) => c.email === r.email).id))}><b>{r.name}</b></button> : <b className="truncate">{r.name}</b>}<div className="ez-meta">{r.email}</div></div></div> },
                    { key: 'company', label: 'Company', render: (r) => <span className="small">{r.company}</span> },
                    { key: 'role', label: 'Role', render: (r) => <select className="vela-input ez-kit-control ez-kit-select pa-mini" aria-label={`Role of ${r.name}`} value={r.role} onChange={(e) => { set(r.id, { role: e.target.value }); toast(`${r.name} is now ${e.target.value === 'Admin' ? 'an admin' : 'a member'}`) }}><option>Admin</option><option>Member</option></select> },
                    { key: 'status', label: 'Status', render: (r) => <Chip tone={ST[r.status]}>{r.status}</Chip> },
                    { key: 'last', label: 'Last sign-in', align: 'right', render: (r) => <span className="ez-mono pa-time">{r.last}</span> },
                    { key: 'm', label: '', width: 40, render: (r) => (
                      <Menu align="right" trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More actions for ${r.name}`} />}>
                        {r.status === 'Invited' && <MenuItem onClick={() => toast(`Invite sent again to ${r.email}`)}>Resend invite</MenuItem>}
                        {r.status === 'Active' && signin.magic && <MenuItem onClick={() => toast(`Sign-in link sent to ${r.email}`)}>Send sign-in link</MenuItem>}
                        {r.status === 'Disabled'
                          ? <MenuItem onClick={() => setAccess(r, 'Active')}>Restore access</MenuItem>
                          : <MenuItem danger onClick={() => setAccess(r, 'Disabled')}>Remove access</MenuItem>}
                      </Menu>
                    ) },
                  ]} />
                )}
              </>
            ) : (
              <Table rows={companies} columns={[
                { key: 'company', label: 'Company', render: (c) => (c.crm ? <Link to={`/crm/companies?id=${c.crm}`} className="pa-link" title="Open the company in CRM"><b>{c.company}</b></Link> : <b>{c.company}</b>) },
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
              <div className="row between small"><span>Email magic link</span><Switch on={signin.magic} label="Email magic link" onChange={(v) => (!v && !signin.password ? toast('Keep at least one way to sign in') : patchPortal('signin', { magic: v }))} key={`m${signin.magic}`} /></div>
              <div className="row between small"><span>Email and password</span><Switch on={signin.password} label="Email and password" onChange={(v) => (!v && !signin.magic ? toast('Keep at least one way to sign in') : patchPortal('signin', { password: v }))} key={`p${signin.password}`} /></div>
              <div className="row between small"><span>Require 2FA for company admins</span><Switch on={signin.twofa} label="Require 2FA for company admins" onChange={(v) => patchPortal('signin', { twofa: v })} /></div>
              <Field label="Session length"><Select options={['7 days', '30 days', '90 days']} value={signin.session} onChange={(e) => patchPortal('signin', { session: e.target.value })} /></Field>
            </div>
          </Panel>
          <Panel title="Who gets access">
            <div className="stack">
              <div className="row between small"><span>Give portal access when a deal is won</span><Switch on={access.dealWon} label="Give portal access when a deal is won" onChange={(v) => patchPortal('access', { dealWon: v })} /></div>
              <div className="row between small"><span>Give access to contacts tagged Client</span><Switch on={access.clientTag} label="Give access to contacts tagged Client" onChange={(v) => patchPortal('access', { clientTag: v })} /></div>
              <div className="row between small"><span>Company admins can invite teammates</span><Switch on={access.adminsInvite} label="Company admins can invite teammates" onChange={(v) => patchPortal('access', { adminsInvite: v })} /></div>
              <Field label="Allowed email domains" hint={access.domains === 'Any domain' ? 'Teammates can be invited with any email address.' : "Teammates must use their company's domain."}><Select options={['Company domain only', 'Any domain']} value={access.domains} onChange={(e) => patchPortal('access', { domains: e.target.value })} /></Field>
            </div>
          </Panel>
        </div>
      </div>

      <Modal open={invite} onClose={() => setInvite(false)} title="Invite client" width={500}
        footer={<><Button onClick={() => setInvite(false)}>Cancel</Button><Button variant="primary" disabled={!candidates.length} onClick={sendInvite}>Send invite</Button></>}>
        <div className="stack">
          <Field label="Contact" hint="Picked from CRM clients and trials. Their company is created in the portal if it doesn't exist.">
            {candidates.length ? (
              <select className="vela-input ez-kit-control ez-kit-select" value={pick || candidates[0].id} onChange={(e) => setPick(e.target.value)}>
                {candidates.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.company}</option>)}
              </select>
            ) : <div className="small muted">Every client contact already has access.</div>}
          </Field>
          <Field label="Role"><Segmented items={['Admin', 'Member']} value={role} onChange={setRole} /></Field>
          <div className="small muted">They get an email from {ORG.name} with a sign-in link to portal.acme.com.</div>
        </div>
      </Modal>
    </div>
  )
}

/* ---------------- What clients see ---------------- */
const MODULES = () => [
  { id: 'req', name: reqLabel(), desc: 'List, detail and replies for their company' },
  { id: 'proj', name: 'Project progress', desc: 'Read-only board and milestones' },
  { id: 'meet', name: 'Meetings', desc: 'Upcoming calls and shared meeting recordings' },
  { id: 'kb', name: 'Help center', desc: 'Articles switched on for the client portal' },
  { id: 'log', name: 'Changelog', desc: 'Release notes from deployed versions' },
  { id: 'notif', name: 'Notifications', desc: 'Status changes, replies and new releases' },
]

function Visibility() {
  const mods = MODULES()
  const { sections: on, opts, companies } = usePortalSettings()
  const requests = portalRequests(useRequests(), 'Rossi Labs').filter((r) => r.status !== 'resolved').slice(0, 2)
  const rossi = companies.find((c) => c.id === 'rossi')
  const done = CARDS.filter((c) => c.col === 'Done').length
  const showProj = on.proj && rossi?.board !== 'Hidden'
  const shown = (m) => on[m.id] && m.id !== 'notif' && (m.id !== 'proj' || showProj) && (m.id !== 'log' || rossi?.log)
  return (
    <div>
      <PageHeader title="What clients see" subtitle={`Turn portal sections on or off for everyone, then adjust per company. ${APPLY_HINT}`}
        actions={<OpenPortalButton primary />} />
      <div className="grid g21">
        <Panel pad={false} title="Portal sections">
          {mods.map((m) => (
            <div key={m.id} className="pa-mod">
              <div className="row between">
                <div className="grow"><div className="ez-row-title">{m.name}</div><div className="ez-meta">{m.desc}</div></div>
                <Switch on={on[m.id]} onChange={(v) => patchPortal('sections', { [m.id]: v })} label={m.name} />
              </div>
              {on[m.id] && SECTION_OPTS[m.id].length > 0 && (
                <div className="pa-opts">
                  {SECTION_OPTS[m.id].map(([k, label]) => <div key={k} className="row between small"><span className="muted">{label}</span><Switch on={opts[k]} label={label} onChange={(v) => patchPortal('opts', { [k]: v })} /></div>)}
                </div>
              )}
            </div>
          ))}
        </Panel>
        <Panel title="Client sees">
          <div className="pa-preview">
            <div className="pa-preview-top"><span className="pa-logo">A</span><b className="small">Acme</b><span className="grow" />{on.notif && <Bell strokeWidth={1.8} size={14} className="faint" aria-hidden="true" />}<Avatar name="Marco Rossi" size={24} /></div>
            <div className="pa-preview-nav">
              {mods.filter(shown).map((m, i) => <span key={m.id} className={cx(i === 0 && 'on')}>{m.name}</span>)}
            </div>
            <div className="pa-preview-body">
              {on.req && requests.map((r) => <div key={r.id} className="pa-pv-row"><span className="truncate"><span className="ez-mono">#{r.id}</span> {r.subject}</span><Chip tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Chip></div>)}
              {showProj && <div className="pa-pv-row"><span>{rossi.boardName} · <span className="ez-mono">{done} of {CARDS.length}</span> cards done</span><span className="xs muted ez-mono">{Math.round(done / CARDS.length * 100)}%</span></div>}
              {!on.req && !showProj && <div className="xs muted">{mods.some(shown) ? `Clients see: ${mods.filter(shown).map((m) => m.name).join(', ')}.` : 'Every section is off. Clients see an empty portal.'}</div>}
            </div>
          </div>
          <div className="xs muted pa-note">Shown as Marco Rossi (Rossi Labs). Internal notes and agent-only events are never shown.</div>
        </Panel>
      </div>

      <Panel pad={false} title="Per company" className="pa-gap">
        <Table rows={companies} columns={[
          { key: 'company', label: 'Company', render: (c) => <div><div className="ez-row-title">{c.company}</div><div className="ez-meta">{c.product}</div></div> },
          { key: 'req', label: reqLabel(), render: () => <Chip tone={on.req ? 'ok' : undefined}>{on.req ? 'On' : 'Off'}</Chip> },
          { key: 'board', label: 'Project progress', render: (c) => (
            <select className="vela-input ez-kit-control ez-kit-select pa-mini pa-board" aria-label={`Project progress for ${c.company}`} value={c.board} disabled={!on.proj} onChange={(e) => patchPortalCompany(c.id, { board: e.target.value })}>
              <option>{c.boardName}</option><option>Milestones only</option><option>Hidden</option>
            </select>
          ) },
          { key: 'meet', label: 'Recordings', render: (c) => <Switch on={c.meet && on.meet} label={`Recordings for ${c.company}`} onChange={(v) => (on.meet ? patchPortalCompany(c.id, { meet: v }) : toast('Turn on Meetings for everyone first'))} key={`${c.id}${on.meet}${c.meet}`} /> },
          { key: 'log', label: 'Changelog', render: (c) => <Switch on={c.log && on.log} label={`Changelog for ${c.company}`} onChange={(v) => (on.log ? patchPortalCompany(c.id, { log: v }) : toast('Turn on Changelog for everyone first'))} key={`${c.id}${on.log}${c.log}`} /> },
        ]} />
      </Panel>
    </div>
  )
}

/* ---------------- Branding ---------------- */
function Branding() {
  const { brand, sections } = usePortalSettings()
  const requests = portalRequests(useRequests(), 'Rossi Labs').filter((r) => r.status !== 'resolved')
  const file = useRef(null)
  const set = (patch) => patchPortal('brand', patch)
  const color = brandColor(brand) ?? 'var(--color-primary)'
  const onLogo = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (!/^image\/(png|svg\+xml|jpeg)$/.test(f.type)) return toast('Choose an SVG, PNG or JPG file')
    const reader = new FileReader()
    reader.onload = () => { set({ logo: reader.result }); toast('Logo replaced') }
    reader.readAsDataURL(f)
  }
  const Logo = ({ lg }) => (brand.logo
    ? <img src={brand.logo} alt="" className={cx('pa-logo', lg && 'lg')} style={{ objectFit: 'contain', background: 'none' }} />
    : <span className={cx('pa-logo', lg && 'lg')} style={{ background: color }}>A</span>)

  return (
    <div>
      <PageHeader title="Portal branding" subtitle={`How the portal looks to your clients. ${APPLY_HINT}`} actions={<OpenPortalButton primary />} />
      <div className="grid g2">
        <div className="stack">
          <Panel title="Identity">
            <div className="stack">
              <div className="row"><Logo lg /><div className="grow"><div className="small strong">Logo</div><div className="xs muted">SVG or PNG, at least 128 px</div></div>
                {brand.logo && <Button size="sm" variant="ghost" onClick={() => set({ logo: null })}>Remove</Button>}
                <Button size="sm" icon={Upload} onClick={() => file.current?.click()}>Replace logo</Button>
                <input ref={file} type="file" accept="image/png,image/svg+xml,image/jpeg" hidden onChange={onLogo} />
              </div>
              <Field label="Portal name"><Input value={brand.name} onChange={(e) => set({ name: e.target.value })} /></Field>
              <Field label="Welcome text" hint="Shown on the sign-in page."><Input value={brand.welcome} onChange={(e) => set({ welcome: e.target.value })} /></Field>
              <Field label="Brand color">
                <div className="row wrap">
                  {Object.entries(BRAND_COLORS).map(([k, c]) => (
                    <button key={k} type="button" aria-label={c.label} aria-pressed={brand.color === k} title={c.label} className={cx('pa-swatch', brand.color === k && 'on')} style={{ background: c.value ?? 'var(--color-primary)' }} onClick={() => set({ color: k })} />
                  ))}
                  <label className={cx('pa-swatch pa-swatch--custom', brand.color === 'custom' && 'on')} style={{ background: brand.custom }} title="Custom color">
                    <input type="color" aria-label="Custom color" value={brand.custom} onChange={(e) => set({ color: 'custom', custom: e.target.value })} />
                  </label>
                  <span className="xs muted">{brand.color === 'custom' ? <>Custom <span className="ez-mono">{brand.custom}</span></> : BRAND_COLORS[brand.color]?.label}</span>
                </div>
              </Field>
            </div>
          </Panel>
          <Panel title="Domain and email">
            <div className="stack">
              <Field label="Custom domain"><Input value={brand.domain} onChange={(e) => set({ domain: e.target.value })} /></Field>
              <Field label="Emails sent from" hint="Invites, sign-in links and notifications."><Input value={brand.from} onChange={(e) => set({ from: e.target.value })} /></Field>
              <div className="row between small"><span>Hide "Powered by EzyDesk"</span><Switch on={brand.hidePowered} label="Hide Powered by EzyDesk" onChange={(v) => set({ hidePowered: v })} /></div>
            </div>
          </Panel>
        </div>
        <Panel title="Preview" actions={<span className="ez-meta">{brand.domain}</span>}>
          <div className="pa-preview" style={{ '--pa-brand': color }}>
            <div className="pa-preview-top"><Logo /><b className="small truncate">{brand.name || 'Client portal'}</b><span className="grow" /><Avatar name="Marco Rossi" size={24} /></div>
            <div className="pa-hero">
              <div className="strong">{reqLabel()}</div>
              <div className="small muted">Everything Rossi Labs has asked Acme.</div>
            </div>
            <div className="pa-preview-body">
              {sections.req && <div className="pa-pv-row"><span>Open {reqLabel().toLowerCase()}</span><b className="ez-mono">{requests.length}</b></div>}
              {sections.meet && <div className="pa-pv-row"><span>Next meeting</span><span className="xs muted ez-mono">{UPCOMING[0].when.replace(/–[\d:]+/, '')}</span></div>}
              <div className="pa-btn" style={{ background: 'var(--pa-brand)' }}>New {reqLabel().toLowerCase().replace(/s$/, '')}</div>
              {!brand.hidePowered && <div className="xs muted">Powered by EzyDesk</div>}
            </div>
          </div>
          <div className="xs muted pa-note">Sign-in page: "{brand.welcome}"</div>
        </Panel>
      </div>
    </div>
  )
}
