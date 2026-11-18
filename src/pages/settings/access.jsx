// Members & roles, Security
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Ellipsis, UserPlus, Monitor, Smartphone, Laptop, KeyRound, ShieldCheck } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Table, Avatar, AvatarStack, Modal, Drawer, Field, Textarea, Checkbox, Menu, MenuItem, MenuLabel } from '../../components/ui'
import { TEAM, ASSIGN_METHODS, methodLabel } from '../../data/mock'
import { SECTIONS } from '../../nav'
import { SettingsPage, Group, Row, useDirty, emailOf } from './kit'
import { toast, useStore } from './toast'
import { teamsStore, useTeamNames } from './catalog'

/* ---------------- Members & roles ---------------- */
const ROLE_OF = { 'Rafi Hasan': 'Admin', 'Arif Sarkar': 'Admin', 'Lena Kraus': 'Developer', 'Kai Chen': 'Developer', 'Sara Ali': 'Agent', 'Tanvir Ahmed': 'Agent', 'Mina Roy': 'Agent', 'Omar Faruk': 'Agent', 'Leila Noor': 'Manager', 'Joel Martin': 'Agent', 'Ines Duarte': 'Agent' }
const LAST = { 'Rafi Hasan': 'Active now', 'Lena Kraus': 'Active now', 'Tanvir Ahmed': '12 min ago', 'Mina Roy': 'Yesterday', 'Arif Sarkar': 'Active now', 'Kai Chen': '5 min ago', 'Sara Ali': 'Active now', 'Omar Faruk': '2 days ago', 'Leila Noor': 'Active now', 'Joel Martin': '3 min ago', 'Ines Duarte': '1 h ago' }
const NO_2FA = ['Omar Faruk', 'Sara Ali']
const ROLES = [
  { id: 'Admin', desc: 'Full access, including settings and billing contacts.' },
  { id: 'Manager', desc: 'Manage teams, schedules, reports and all work.' },
  { id: 'Agent', desc: 'Chat, requests, CRM contacts and their own tasks.' },
  { id: 'Developer', desc: 'Projects, requests and incidents.' },
  { id: 'Viewer', desc: 'Read-only access to sections they’re added to.' },
]
const INVITES = [
  { id: 1, email: 'nadia@acme.com', role: 'Agent', team: 'Support', sent: '2 days ago', by: 'Rafi Hasan' },
  { id: 2, email: 'leo@acme.com', role: 'Developer', team: 'Engineering', sent: '5 hours ago', by: 'Arif Sarkar' },
]
const GUESTS = [
  { id: 1, name: 'Priya Mehta', email: 'priya@kitehq.com', company: 'Kite HQ', access: 'Project: Web App (view)', expires: '31 Dec 2026' },
  { id: 2, name: 'Dev contractor', email: 'jonas@pixelforge.dev', company: 'Pixelforge', access: 'Project: Mobile App (edit)', expires: '15 Jan 2027' },
  { id: 3, name: 'Ana Lopez', email: 'ana@lopezpartners.mx', company: 'Lopez Partners', access: 'Doc space: Support (view)', expires: 'No expiry' },
]
const PERM_SECTIONS = SECTIONS.filter((s) => !s.external && s.id !== 'home')
const DEFAULT_PERMS = {
  Admin: () => [true, true, true],
  Manager: (id) => [true, true, id !== 'settings'],
  Agent: (id) => [!['settings', 'automations'].includes(id), ['inbox', 'tickets', 'crm', 'kb', 'messages', 'docs', 'calendar'].includes(id), false],
  Developer: (id) => [!['crm', 'settings'].includes(id), ['projects', 'tickets', 'incidents', 'docs', 'messages'].includes(id), id === 'projects'],
  Viewer: (id) => [id !== 'settings', false, false],
}

function MembersTab() {
  const d = useDirty()
  const navigate = useNavigate()
  const [off, setOff] = useState([])
  const [twofa, setTwofa] = useState(NO_2FA)
  const [q, setQ] = useState('')
  const [role, setRole] = useState('All roles')
  const [roles, setRoles] = useState(ROLE_OF)
  const rows = TEAM.filter((m) => (role === 'All roles' || roles[m.name] === role) && m.name.toLowerCase().includes(q.toLowerCase())).map((m) => ({ ...m, id: m.name }))
  return (
    <div className="vela-card settings-card">
      <div className="settings-toolbar">
        <Input icon={Search} placeholder="Search members" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={role} onChange={(e) => setRole(e.target.value)} options={['All roles', ...ROLES.map((r) => r.id)]} />
        <span className="grow" />
        <span className="muted small ez-mono">{rows.length} of {TEAM.length}</span>
      </div>
      <Table rows={rows} columns={[
        { key: 'name', label: 'Member', render: (m) => (
          <span className="row"><Avatar name={m.name} size={32} presence={m.status} />
            <span style={{ minWidth: 0 }}><span className="settings-name">{m.name}{m.name === 'Rafi Hasan' && <span className="muted"> (you)</span>}{off.includes(m.name) && <Chip className="settings-ml6">Deactivated</Chip>}</span><span className="ez-meta">{emailOf(m.name)}</span></span>
          </span>) },
        { key: 'role', label: 'Role', width: 140, render: (m) => (
          <Select value={roles[m.name]} disabled={m.name === 'Rafi Hasan'} onChange={(e) => { d(); setRoles({ ...roles, [m.name]: e.target.value }) }} options={ROLES.map((r) => r.id)} />) },
        { key: 'team', label: 'Team', width: 110, render: (m) => <span className="muted">{m.team}</span> },
        { key: 'shift', label: 'Shift', width: 90, render: (m) => <span className="muted">{m.shift}</span> },
        { key: '2fa', label: '2FA', width: 70, render: (m) => (twofa.includes(m.name) ? <Chip tone="warn">Off</Chip> : <span className="small muted">On</span>) },
        { key: 'last', label: 'Last active', width: 110, render: (m) => <span className="muted small ez-mono">{LAST[m.name]}</span> },
        { key: 'menu', label: '', width: 44, render: (m) => (
          <Menu align="right" width={190} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label={`Actions for ${m.name}`} />}>
            <MenuLabel>{m.name}</MenuLabel>
            <MenuItem onClick={() => navigate('/team/directory')}>View profile</MenuItem>
            <MenuItem onClick={() => { setTwofa((x) => [...new Set([...x, m.name])]); toast(`2FA reset for ${m.name}. They set it up again at next sign-in.`) }}>Reset 2FA</MenuItem>
            <MenuItem onClick={() => toast(`${m.name} was signed out of all sessions`)}>Sign out of all sessions</MenuItem>
            {m.name !== 'Rafi Hasan' && (off.includes(m.name)
              ? <MenuItem onClick={() => { setOff(off.filter((x) => x !== m.name)); toast(`${m.name} reactivated`) }}>Reactivate</MenuItem>
              : <MenuItem danger onClick={() => { setOff([...off, m.name]); toast(`${m.name} deactivated. Their open threads go back to the team.`) }}>Deactivate</MenuItem>)}
          </Menu>) },
      ]} />
    </div>
  )
}

function TeamsTab() {
  const navigate = useNavigate()
  const [teams, setTeams] = useStore(teamsStore)
  const [edit, setEdit] = useState(null)
  const save = (t) => {
    const isNew = !t.id
    const next = isNew ? { ...t, id: `team-${Date.now()}` } : t
    setTeams((ts) => (isNew ? [...ts, next] : ts.map((x) => (x.id === next.id ? next : x))))
    setEdit(null); toast(isNew ? `${next.name} added. Pick it in routing and automations.` : `${next.name} saved`)
  }
  return (
    <div className="vela-card settings-card">
      <div className="settings-toolbar">
        <span className="muted small">Teams receive requests, threads and tasks from routing and automations.</span>
        <span className="grow" />
        <Button size="sm" variant="ghost" onClick={() => navigate('/automations/rules')}>View automations</Button>
        <Button size="sm" icon={Plus} onClick={() => setEdit({ name: '', desc: '', lead: TEAM[0].name, members: [], method: 'round-robin' })}>Add team</Button>
      </div>
      <Table rows={teams} onRowClick={(t) => setEdit(t)} columns={[
        { key: 'name', label: 'Team', render: (t) => <span style={{ minWidth: 0 }}><span className="settings-name">{t.name}</span><span className="ez-meta">{t.desc}</span></span> },
        { key: 'members', label: 'Members', width: 200, render: (t) => (t.members.length ? <span className="row"><AvatarStack names={t.members} size={24} /><span className="small muted ez-mono">{t.members.length}</span></span> : <span className="small muted">No members</span>) },
        { key: 'lead', label: 'Lead', width: 140, render: (t) => <span className="small">{t.lead}</span> },
        { key: 'method', label: 'Assignment', width: 150, render: (t) => <span className="small muted">{methodLabel(t.method)}</span> },
      ]} />
      {edit && <TeamDrawer team={edit} onClose={() => setEdit(null)} onSave={save}
        onDelete={edit.id ? () => { setTeams((ts) => ts.filter((x) => x.id !== edit.id)); setEdit(null); toast(`${edit.name} removed`) } : undefined} />}
    </div>
  )
}

function TeamDrawer({ team, onClose, onSave, onDelete }) {
  const [t, setT] = useState(team)
  const set = (p) => setT((x) => ({ ...x, ...p }))
  const toggle = (name, on) => set({ members: on ? [...t.members, name] : t.members.filter((m) => m !== name) })
  const method = ASSIGN_METHODS.find((m) => m.id === t.method)
  return (
    <Drawer open onClose={onClose} title={team.id ? 'Edit team' : 'Add team'}
      footer={<>
        {onDelete && <Button variant="ghost" className="danger" onClick={onDelete}>Remove team</Button>}
        <div className="grow" />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!t.name.trim() || !t.members.length} onClick={() => onSave({ ...t, name: t.name.trim() })}>{team.id ? 'Save team' : 'Add team'}</Button>
      </>}>
      <div className="stack">
        <Field label="Name"><Input autoFocus={!team.id} value={t.name} placeholder="Finance" onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="What this team handles"><Input value={t.desc} placeholder="Billing, invoices, refunds" onChange={(e) => set({ desc: e.target.value })} /></Field>
        <Field label="Assignment method" hint={method?.desc}>
          <Segmented value={t.method} onChange={(v) => set({ method: v })} items={ASSIGN_METHODS.map((m) => ({ id: m.id, label: m.label }))} />
        </Field>
        <Field label="Lead"><Select value={t.lead} onChange={(e) => set({ lead: e.target.value })} options={TEAM.map((m) => m.name)} /></Field>
        <Field label="Members" hint={t.method === 'round-robin' ? 'Only members on shift get new items.' : 'Everyone below sees new items until one person claims them.'}>
          <div className="stack sm">
            {TEAM.map((m) => (
              <label key={m.name} className="row small">
                <Checkbox checked={t.members.includes(m.name)} onChange={(on) => toggle(m.name, on)} label={m.name} />
                <Avatar name={m.name} size={24} />
                <span className="grow truncate">{m.name}</span>
                <span className="ez-meta">{m.role} · {m.shift}</span>
              </label>
            ))}
          </div>
        </Field>
      </div>
    </Drawer>
  )
}

function InvitesTab({ invites, setInvites }) {
  return (
    <div className="vela-card settings-card">
      {invites.length === 0 ? <div className="settings-pad muted small">No pending invites.</div> : (
        <Table rows={invites} columns={[
          { key: 'email', label: 'Email', render: (r) => <span className="settings-b">{r.email}</span> },
          { key: 'role', label: 'Role', width: 110 },
          { key: 'team', label: 'Team', width: 120, render: (r) => <span className="muted">{r.team}</span> },
          { key: 'sent', label: 'Sent', width: 170, render: (r) => <span className="muted small">{r.sent} by {r.by.split(' ')[0]}</span> },
          { key: 'a', label: '', width: 170, align: 'right', render: (r) => (
            <span className="row settings-end"><Button size="sm" variant="ghost" onClick={() => toast(`Invite sent again to ${r.email}`)}>Resend</Button><Button size="sm" variant="ghost" className="danger" onClick={() => setInvites(invites.filter((x) => x.id !== r.id))}>Revoke</Button></span>) },
        ]} />
      )}
    </div>
  )
}

function RolesTab() {
  const d = useDirty()
  const [roles, setRoles] = useState(ROLES)
  const [sel, setSel] = useState('Agent')
  const perms = DEFAULT_PERMS[sel] ?? DEFAULT_PERMS.Viewer
  return (
    <div className="settings-roles">
      <div className="vela-card settings-roles-list">
        {roles.map((r) => (
          <button key={r.id} type="button" className="settings-role" aria-current={sel === r.id ? 'true' : undefined} onClick={() => setSel(r.id)}>
            <span className="settings-b">{r.id}</span>
          </button>
        ))}
        <div className="divider settings-divider-tight" />
        <button className="settings-role muted" onClick={() => { const id = `Custom role ${roles.length - ROLES.length + 1}`; d(); setRoles([...roles, { id, desc: 'Starts with Viewer access. Tick what this role can do.' }]); setSel(id) }}><span className="row"><Plus strokeWidth={1.8} size={14} aria-hidden="true" />Custom role</span></button>
      </div>
      <div className="stack" key={sel}>
        <div className="vela-card settings-card">
          <div className="panel-head"><div><h3>{sel}</h3><div className="muted small settings-mt2">{roles.find((r) => r.id === sel).desc}</div></div></div>
          <Table rows={PERM_SECTIONS.map((s) => ({ ...s }))} columns={[
            { key: 'label', label: 'Section', render: (s) => <span className="row"><s.icon strokeWidth={1.8} size={16} className="faint" aria-hidden="true" />{s.label}</span> },
            ...['View', 'Edit', 'Manage'].map((c, ci) => ({
              key: c, label: c, width: 80, align: 'center',
              render: (s) => <span className="settings-inline"><Checkbox checked={perms(s.id)[ci]} label={`${c} ${s.label}`} onChange={d} /></span>,
            })),
          ]} />
        </div>
        <div className="vela-card settings-card">
          <div className="panel-head"><h3>AI & MCP</h3></div>
          <Row label="Connect AI clients via MCP" desc="Members can connect Claude, Cursor and others to EzyDesk. Changes run with the member’s permissions."><Switch on={sel !== 'Viewer'} onChange={d} label="MCP access" /></Row>
          <Row label="Assign work to AI agents" desc="Assign cards and requests to AI agents."><Switch on={['Admin', 'Manager', 'Developer'].includes(sel)} onChange={d} label="AI agents" /></Row>
          <Row label="Approve AI agent actions"><Switch on={['Admin', 'Manager'].includes(sel)} onChange={d} label="Approve AI" /></Row>
        </div>
      </div>
    </div>
  )
}

function GuestsTab() {
  const [guests, setGuests] = useState(GUESTS)
  return (
    <div className="vela-card settings-card">
      {guests.length === 0 ? <div className="settings-pad muted small">No guests.</div> : <Table rows={guests} columns={[
        { key: 'name', label: 'Guest', render: (g) => <span className="row"><Avatar name={g.name} size={24} /><span><span className="settings-name">{g.name}</span><span className="ez-meta">{g.email}</span></span></span> },
        { key: 'company', label: 'Company', width: 140, render: (g) => <span className="muted">{g.company}</span> },
        { key: 'access', label: 'Access', render: (g) => <span className="small">{g.access}</span> },
        { key: 'expires', label: 'Expires', width: 110, render: (g) => <span className="muted small">{g.expires}</span> },
        { key: 'a', label: '', width: 90, align: 'right', render: (g) => <Button size="sm" variant="ghost" className="danger" onClick={() => { setGuests(guests.filter((x) => x.id !== g.id)); toast(`${g.name} no longer has guest access`) }}>Remove</Button> },
      ]} />}
    </div>
  )
}

export function Members() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('tab') === 'teams' ? 'teams' : 'members')
  const [invites, setInvites] = useState(INVITES)
  const [inviting, setInviting] = useState(false)
  const [emails, setEmails] = useState('')
  const [inviteRole, setInviteRole] = useState('Agent')
  const teamNames = useTeamNames()
  const send = () => {
    const list = emails.split(/[\s,]+/).filter((e) => e.includes('@'))
    setInvites([...list.map((e, i) => ({ id: Date.now() + i, email: e, role: inviteRole, team: 'Support', sent: 'Just now', by: 'Rafi Hasan' })), ...invites])
    setInviting(false); setEmails(''); setTab('invites'); toast(`${list.length} invite${list.length === 1 ? '' : 's'} sent`)
  }
  return (
    <SettingsPage wide title="Members & roles" subtitle={`${TEAM.length} members · ${invites.length} pending invites · ${GUESTS.length} guests`}
      actions={<Button variant="primary" icon={UserPlus} onClick={() => setInviting(true)}>Invite people</Button>}>
      <div>
        <Tabs value={tab} onChange={setTab} items={[{ id: 'members', label: 'Members' }, { id: 'teams', label: 'Teams' }, { id: 'invites', label: 'Invites' }, { id: 'roles', label: 'Roles and permissions' }, { id: 'guests', label: 'Guests' }]} />
        {tab === 'members' && <MembersTab />}
        {tab === 'teams' && <TeamsTab />}
        {tab === 'invites' && <InvitesTab invites={invites} setInvites={setInvites} />}
        {tab === 'roles' && <RolesTab />}
        {tab === 'guests' && <GuestsTab />}
      </div>
      <Modal open={inviting} onClose={() => setInviting(false)} title="Invite people" width={480}
        footer={<><Button onClick={() => setInviting(false)}>Cancel</Button><Button variant="primary" disabled={!emails.includes('@')} onClick={send}>Send invites</Button></>}>
        <div className="stack">
          <Field label="Email addresses" hint="Separate with commas or new lines."><Textarea value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="name@acme.com" autoFocus /></Field>
          <div className="grid g2">
            <Field label="Role"><Select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} options={[...ROLES.map((r) => r.id), 'Guest']} /></Field>
            <Field label="Team"><Select options={teamNames} /></Field>
          </div>
          <Field label="Shift"><Select options={['Morning', 'Evening', 'Night', 'Not on a shift']} /></Field>
        </div>
      </Modal>
    </SettingsPage>
  )
}

/* ---------------- Security ---------------- */
const SESSIONS = [
  { id: 1, icon: Laptop, device: 'Chrome on Windows', where: 'Dhaka, Bangladesh', when: 'Current session', current: true },
  { id: 2, icon: Smartphone, device: 'EzyDesk for iOS', where: 'Dhaka, Bangladesh', when: '2 hours ago' },
  { id: 3, icon: Monitor, device: 'Safari on macOS', where: 'Dhaka, Bangladesh', when: 'Yesterday, 18:42' },
]

function SecurityBody({ onSso, sso }) {
  const d = useDirty()
  const [sessions, setSessions] = useState(SESSIONS)
  const [twofa, setTwofa] = useState('admins')
  return (
    <>
      <Group title="Two-factor authentication">
        <Row label="Require 2FA for" desc="Members without 2FA are asked to set it up at next sign-in." auto>
          <Segmented items={[{ id: 'off', label: 'Nobody' }, { id: 'admins', label: 'Admins' }, { id: 'all', label: 'Everyone' }]} value={twofa} onChange={(v) => { d(); setTwofa(v) }} />
        </Row>
        <Row label="Members without 2FA" auto><span className="row"><Chip tone="warn"><span className="ez-mono">2 of {TEAM.length}</span></Chip><span className="muted small">Omar Faruk, Sara Ali</span></span></Row>
      </Group>

      <Group title="Sign-in methods">
        <Row label="Email and password"><Switch on onChange={d} label="Email and password" /></Row>
        <Row label="Google"><Switch on onChange={d} label="Google" /></Row>
        <Row label="Microsoft"><Switch onChange={d} label="Microsoft" /></Row>
        <Row label="SAML single sign-on" desc="Okta, Azure AD, Google Workspace or any SAML 2.0 provider." auto>
          {sso ? <Chip tone="ok">Okta · tested</Chip> : <Chip>Not set up</Chip>}<Button size="sm" icon={KeyRound} onClick={onSso}>{sso ? 'Edit SSO' : 'Set up SSO'}</Button>
        </Row>
      </Group>

      <Group title="Sessions">
        <Row label="Sign out idle members after"><Select defaultValue="7 days" onChange={d} options={['1 day', '7 days', '30 days', 'Never']} /></Row>
        <Row label="Guest access expires after"><Select defaultValue="90 days" onChange={d} options={['30 days', '90 days', '1 year', 'Never']} /></Row>
      </Group>

      <Group title="Your active sessions" actions={sessions.length > 1 && <Button size="sm" variant="ghost" onClick={() => { setSessions(sessions.filter((s) => s.current)); toast('Signed out of other sessions') }}>Sign out other sessions</Button>}>
        {sessions.map((s) => (
          <div key={s.id} className="settings-list-row">
            <s.icon strokeWidth={1.8} size={18} className="faint" aria-hidden="true" />
            <div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title">{s.device}</div><div className="ez-meta">{s.where} · <span className="ez-mono">{s.when}</span></div></div>
            {s.current ? <Chip tone="ok">This device</Chip> : <Button size="sm" variant="ghost" onClick={() => setSessions(sessions.filter((x) => x.id !== s.id))}>Revoke</Button>}
          </div>
        ))}
      </Group>
    </>
  )
}

export function Security() {
  const [sso, setSso] = useState(false)
  const [ssoOn, setSsoOn] = useState(false)
  return (
    <SettingsPage title="Security" subtitle="Sign-in, two-factor authentication and sessions">
      <SecurityBody onSso={() => setSso(true)} sso={ssoOn} />
      <Modal open={sso} onClose={() => setSso(false)} title="Set up SAML SSO" width={520}
        footer={<><Button onClick={() => setSso(false)}>Cancel</Button><Button variant="primary" icon={ShieldCheck} onClick={() => { setSso(false); setSsoOn(true); toast('SSO saved. Test sign-in with Okta succeeded.') }}>Save and test</Button></>}>
        <div className="stack">
          <Field label="Identity provider"><Select options={['Okta', 'Azure AD', 'Google Workspace', 'Other SAML 2.0']} /></Field>
          <Field label="Sign-in URL"><Input placeholder="https://acme.okta.com/app/.../sso/saml" className="mono" /></Field>
          <Field label="Entity ID / issuer"><Input placeholder="http://www.okta.com/exk..." className="mono" /></Field>
          <Field label="X.509 certificate"><Textarea placeholder="-----BEGIN CERTIFICATE-----" className="textarea mono" /></Field>
          <Field label="Allowed email domains" hint="Members with these domains sign in with SSO."><Input defaultValue="acme.com" /></Field>
        </div>
      </Modal>
    </SettingsPage>
  )
}
