import './users.css'
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Search, MoreHorizontal, KeyRound, LogOut, Ban, RotateCcw, Mail, Monitor, Smartphone, ShieldCheck } from 'lucide-react'
import { PageHeader, Button, Chip, Input, Select, Table, KpiRow, Panel, Avatar, Empty, Menu, MenuItem, Drawer, Field } from '../../../../components/ui'
import { ORGS, orgById } from '../../data'
import { OrgName, ConfirmModal } from '../../admin-kit'
import { toast } from '../../Shell'

/* ---------- data ---------- */
const U = (id, name, org, role, twofa, seen, extra = {}) => ({ id, name, email: `${name.split(' ')[0].toLowerCase()}@${orgById(org).domain}`, org, role, twofa, seen, status: 'active', ...extra })
const USERS0 = [
  U('u1', 'Arif Sarkar', 'acme', 'Owner', true, 'Online now', { joined: '12 Feb 2026' }),
  U('u2', 'Lena Kraus', 'acme', 'Admin', true, 'Online now'),
  U('u3', 'Tanvir Ahmed', 'acme', 'Agent', false, '20 min ago'),
  U('u4', 'Marco Rossi', 'rossi', 'Owner', true, '1 h ago'),
  U('u5', 'Giulia Conti', 'rossi', 'Agent', true, 'Today 08:55'),
  U('u6', 'Priya Mehta', 'kite', 'Owner', false, 'Online now'),
  U('u7', 'Yuki Tanaka', 'hoshi', 'Owner', true, '5 min ago'),
  U('u8', 'Kenji Mori', 'hoshi', 'Manager', true, 'Yesterday'),
  U('u9', 'Sam Patel', 'northwind', 'Owner', true, '9 days ago'),
  U('u10', 'Rakib Hasan', 'daraz-mart', 'Owner', true, 'Online now'),
  U('u11', 'Nusrat Jahan', 'daraz-mart', 'Agent', false, 'Online now'),
  U('u12', 'Imran Khan', 'daraz-mart', 'Agent', true, '3 min ago'),
  U('u13', 'Tahmina Akter', 'shikho', 'Owner', true, '40 min ago'),
  U('u14', 'Rafiq Islam', 'shikho', 'Developer', false, 'Today 10:12'),
  U('u15', 'Ana Lopez', 'lopez', 'Owner', true, '6 days ago', { status: 'blocked', blockedReason: 'Organization suspended for WhatsApp spam', blockedBy: 'Farhan Hossain', blockedOn: '11 Nov 2026' }),
  U('u16', 'Diego Reyes', 'lopez', 'Agent', false, '6 days ago', { status: 'blocked', blockedReason: 'Sent bulk messages from purchased contact lists', blockedBy: 'Farhan Hossain', blockedOn: '11 Nov 2026' }),
  U('u17', 'Ingrid Berg', 'fjord', 'Owner', true, '10 Nov'),
  U('u18', 'John Carter', 'carter', 'Owner', false, 'Today 08:40'),
  U('u19', 'Mark Hale', 'acme', 'Agent', false, '14 Nov', { status: 'blocked', blockedReason: '23 failed sign-ins from 4 countries in 1 hour', blockedBy: 'Automatic', blockedOn: '14 Nov 2026' }),
]
const SESSIONS0 = [
  { id: 's1', user: 'u1', device: 'Chrome on macOS', kind: 'desktop', ip: '73.162.10.4', loc: 'Austin, United States', started: 'Today 08:02', last: 'Now' },
  { id: 's2', user: 'u2', device: 'Firefox on Windows', kind: 'desktop', ip: '84.142.77.19', loc: 'Berlin, Germany', started: 'Today 07:45', last: '1 min ago' },
  { id: 's3', user: 'u2', device: 'EzyDesk for iOS', kind: 'mobile', ip: '84.142.77.19', loc: 'Berlin, Germany', started: '15 Nov', last: 'Yesterday' },
  { id: 's4', user: 'u6', device: 'Chrome on Windows', kind: 'desktop', ip: '49.36.12.201', loc: 'Bengaluru, India', started: 'Today 09:30', last: 'Now' },
  { id: 's5', user: 'u10', device: 'Edge on Windows', kind: 'desktop', ip: '103.112.55.8', loc: 'Dhaka, Bangladesh', started: 'Today 09:01', last: 'Now' },
  { id: 's6', user: 'u11', device: 'EzyDesk for Android', kind: 'mobile', ip: '103.112.55.40', loc: 'Dhaka, Bangladesh', started: 'Today 09:05', last: 'Now', flag: 'New device' },
  { id: 's7', user: 'u12', device: 'Chrome on Linux', kind: 'desktop', ip: '45.251.231.7', loc: 'Chattogram, Bangladesh', started: 'Today 08:48', last: '3 min ago' },
  { id: 's8', user: 'u7', device: 'Safari on macOS', kind: 'desktop', ip: '126.75.3.90', loc: 'Osaka, Japan', started: 'Today 10:10', last: '5 min ago' },
  { id: 's9', user: 'u3', device: 'Chrome on Windows', kind: 'desktop', ip: '185.220.101.33', loc: 'Amsterdam, Netherlands', started: 'Today 10:58', last: '20 min ago', flag: 'Unusual location' },
  { id: 's10', user: 'u13', device: 'Chrome on Android', kind: 'mobile', ip: '103.4.145.2', loc: 'Dhaka, Bangladesh', started: 'Today 10:20', last: '40 min ago' },
]

let users = USERS0; let sessions = SESSIONS0
const subs = new Set()
const emit = () => subs.forEach((s) => s())
const subscribe = (s) => { subs.add(s); return () => subs.delete(s) }
const useUsers = () => useSyncExternalStore(subscribe, () => users)
const useSessions = () => useSyncExternalStore(subscribe, () => sessions)
const patchUser = (id, p) => { users = users.map((u) => (u.id === id ? { ...u, ...p } : u)); emit() }
const dropSessions = (pred) => { const n = sessions.filter(pred).length; sessions = sessions.filter((s) => !pred(s)); emit(); return n }

/* ---------- actions ---------- */
function UserActions({ act, close }) {
  if (!act) return null
  const { type, u } = act
  const common = { open: true, onClose: close }
  if (type === 'reset2fa') return (
    <ConfirmModal {...common} title={`Reset two-factor sign-in for ${u.name}`} confirmLabel="Reset 2FA"
      body={<>Their authenticator and backup codes are removed. At next sign-in they must set up 2FA again. Only do this after verifying identity.</>}
      reasonPlaceholder="For example: lost phone, identity verified on video call, ticket #4831"
      onConfirm={() => { patchUser(u.id, { twofa: false }); toast(`2FA reset for ${u.name}. They set it up again at next sign-in.`); close() }} />
  )
  if (type === 'signout') return (
    <ConfirmModal {...common} title={`Sign ${u.name} out everywhere`} confirmLabel="Sign out all sessions"
      body={<>Ends every active session on web and mobile. They can sign in again straight away.</>}
      onConfirm={() => { const n = dropSessions((s) => s.user === u.id); toast(`${u.name} signed out of ${n || 'all'} session${n === 1 ? '' : 's'}`); close() }} />
  )
  if (type === 'block') return (
    <ConfirmModal {...common} danger title={`Block ${u.name}`} confirmLabel="Block user"
      body={<>{u.name} is signed out and cannot sign in to any organization. Their conversations and data stay with {orgById(u.org).name}.</>}
      onConfirm={(reason) => { patchUser(u.id, { status: 'blocked', blockedReason: reason, blockedBy: 'Nadia Karim', blockedOn: '17 Nov 2026' }); dropSessions((s) => s.user === u.id); toast(`${u.name} is blocked`); close() }} />
  )
  if (type === 'unblock') return (
    <ConfirmModal {...common} title={`Unblock ${u.name}`} confirmLabel="Unblock"
      body={<>Blocked on {u.blockedOn} by {u.blockedBy}: <b>{u.blockedReason}</b>.{u.org === 'lopez' && <> Their organization is still suspended, so they cannot sign in until it is reactivated.</>}</>}
      onConfirm={() => { patchUser(u.id, { status: 'active', blockedReason: null }); toast(`${u.name} is unblocked`); close() }} />
  )
  if (type === 'reset') return (
    <ConfirmModal {...common} title={`Send password reset to ${u.name}`} confirmLabel="Send reset link" reason={false}
      body={<>A reset link valid for 60 minutes goes to <b>{u.email}</b>. Their current password keeps working until they change it.</>}
      onConfirm={() => { toast(`Password reset link sent to ${u.email}`); close() }} />
  )
  return null
}

function ActionMenu({ u, open }) {
  return (
    <span onClick={(e) => e.stopPropagation()}>
      <Menu align="right" width={220} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${u.name}`} />}>
        <MenuItem icon={Mail} onClick={() => open('reset', u)}>Send password reset…</MenuItem>
        <MenuItem icon={KeyRound} onClick={() => open('reset2fa', u)} disabled={!u.twofa}>Reset 2FA…</MenuItem>
        <MenuItem icon={LogOut} onClick={() => open('signout', u)}>Force sign-out…</MenuItem>
        <div className="divider" style={{ margin: '6px 0' }} />
        {u.status === 'blocked' ? <MenuItem icon={RotateCcw} onClick={() => open('unblock', u)}>Unblock…</MenuItem>
          : <MenuItem icon={Ban} onClick={() => open('block', u)}><span className="adm-users-bad">Block…</span></MenuItem>}
      </Menu>
    </span>
  )
}

function UserDrawer({ u, onClose, open }) {
  const ss = useSessions().filter((s) => s.user === u.id)
  const org = orgById(u.org)
  return (
    <Drawer open onClose={onClose} title="User"
      footer={<>
        {u.status === 'blocked' ? <Button icon={RotateCcw} onClick={() => open('unblock', u)} style={{ marginRight: 'auto' }}>Unblock</Button>
          : <Button variant="danger" icon={Ban} onClick={() => open('block', u)} style={{ marginRight: 'auto' }}>Block</Button>}
        <Button icon={LogOut} onClick={() => open('signout', u)}>Force sign-out</Button>
        <Button icon={Mail} onClick={() => open('reset', u)}>Password reset</Button>
      </>}>
      <div className="stack" style={{ gap: 16 }}>
        <div className="row"><Avatar name={u.name} size={44} /><div className="grow"><b style={{ fontSize: 15 }}>{u.name}</b><div className="small muted">{u.email}</div></div>{u.status === 'blocked' ? <Chip tone="bad">Blocked</Chip> : <Chip tone="ok">Active</Chip>}</div>
        {u.status === 'blocked' && <div className="adm-users-note small">Blocked {u.blockedOn} by {u.blockedBy}: {u.blockedReason}</div>}
        <dl className="adm-users-kv">
          <dt>Organization</dt><dd><Link to={`/orgs/all?org=${org.id}`}>{org.name}</Link></dd>
          <dt>Role</dt><dd>{u.role}</dd>
          <dt>Two-factor sign-in</dt><dd className="row">{u.twofa ? <Chip tone="ok">On · authenticator app</Chip> : <Chip tone="warn">Off</Chip>}{u.twofa && <Button size="sm" variant="ghost" onClick={() => open('reset2fa', u)}>Reset</Button>}</dd>
          <dt>Sign-in method</dt><dd>{u.org === 'acme' ? 'Google' : 'Email and password'}</dd>
          <dt>Last seen</dt><dd>{u.seen}</dd>
          <dt>Joined</dt><dd>{u.joined ?? org.created}</dd>
        </dl>
        <div>
          <div className="small strong" style={{ marginBottom: 6 }}>Active sessions · {ss.length}</div>
          {ss.length === 0 ? <div className="small muted">No active sessions.</div> : ss.map((s) => (
            <div key={s.id} className="adm-users-sess">{s.kind === 'mobile' ? <Smartphone size={16} /> : <Monitor size={16} />}<span className="grow"><span>{s.device}</span><div className="xs muted">{s.loc} · {s.ip} · {s.last}</div></span>{s.flag && <Chip tone="warn">{s.flag}</Chip>}</div>
          ))}
        </div>
      </div>
    </Drawer>
  )
}

/* ---------- pages ---------- */
function AllUsers({ open, view }) {
  const list = useUsers()
  const [q, setQ] = useState('')
  const [org, setOrg] = useState('All organizations')
  const [fa, setFa] = useState('Any 2FA')
  const [role, setRole] = useState('Any role')
  const rows = list.filter((u) => (!q || `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()))
    && (org === 'All organizations' || orgById(u.org).name === org)
    && (fa === 'Any 2FA' || (fa === '2FA on') === u.twofa)
    && (role === 'Any role' || u.role === role))
  const off = list.filter((u) => !u.twofa).length
  return (
    <>
      <PageHeader title="All users" subtitle="Everyone who can sign in to EzyDesk, across all organizations" />
      <KpiRow items={[{ label: 'Users', value: '4,812' }, { label: 'Active in 7 days', value: '3,940' }, { label: '2FA on', value: '71%', delta: '+4 pts this month', trend: 'up' }, { label: 'Blocked', value: list.filter((u) => u.status === 'blocked').length }]} />
      <div className="adm-users-toolbar">
        <Input icon={Search} placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
        <Select value={org} onChange={(e) => setOrg(e.target.value)} options={['All organizations', ...ORGS.map((o) => o.name)]} aria-label="Organization" />
        <Select value={role} onChange={(e) => setRole(e.target.value)} options={['Any role', 'Owner', 'Admin', 'Manager', 'Agent', 'Developer']} aria-label="Role" />
        <Select value={fa} onChange={(e) => setFa(e.target.value)} options={['Any 2FA', '2FA on', '2FA off']} aria-label="Two-factor" />
        {fa !== '2FA off' && <Button variant="ghost" size="sm" onClick={() => setFa('2FA off')}>{off} without 2FA</Button>}
      </div>
      <Panel pad={false}>
        {rows.length === 0 ? <Empty icon={Search} title="No users match">Try another name, organization or filter.</Empty> : (
          <Table rows={rows} onRowClick={(u) => view(u.id)} columns={[
            { key: 'name', label: 'User', render: (u) => <span className="row"><Avatar name={u.name} size={28} /><span style={{ minWidth: 0 }}><b>{u.name}</b><div className="xs muted truncate">{u.email}</div></span></span> },
            { key: 'org', label: 'Organization', render: (u) => <OrgName org={orgById(u.org)} sub={false} size="sm" /> },
            { key: 'role', label: 'Role', render: (u) => u.role === 'Owner' ? <Chip tone="acc">Owner</Chip> : u.role },
            { key: 'twofa', label: '2FA', render: (u) => u.twofa ? <Chip tone="ok">On</Chip> : <Chip tone="warn">Off</Chip> },
            { key: 'seen', label: 'Last seen', render: (u) => <span className="small muted">{u.seen}</span> },
            { key: 'status', label: 'Status', render: (u) => u.status === 'blocked' ? <Chip tone="bad">Blocked</Chip> : <span className="small muted">Active</span> },
            { key: 'x', label: '', align: 'right', render: (u) => <ActionMenu u={u} open={open} /> },
          ]} />
        )}
        <div className="adm-users-foot small muted">Showing {rows.length} of 4,812 users · search to find anyone else</div>
      </Panel>
    </>
  )
}

function Sessions({ view }) {
  const list = useSessions()
  const all = useUsers()
  const byId = Object.fromEntries(all.map((u) => [u.id, u]))
  const [flagOnly, setFlagOnly] = useState(false)
  const rows = list.filter((s) => !flagOnly || s.flag)
  return (
    <>
      <PageHeader title="Active sessions" subtitle="Signed-in sessions on web and mobile right now"
        actions={<Button onClick={() => setFlagOnly((f) => !f)}>{flagOnly ? 'Show all sessions' : `Show flagged (${list.filter((s) => s.flag).length})`}</Button>} />
      <KpiRow items={[{ label: 'Sessions now', value: '2,316' }, { label: 'Web', value: '1,742' }, { label: 'Mobile apps', value: '574' }, { label: 'Flagged', value: list.filter((s) => s.flag).length }]} />
      <Panel pad={false}>
        {rows.length === 0 ? <Empty icon={ShieldCheck} title="No sessions to show" /> : (
          <Table rows={rows} columns={[
            { key: 'user', label: 'User', render: (s) => <button className="row adm-users-link" onClick={() => view(s.user)}><Avatar name={byId[s.user].name} size={24} /><span><b>{byId[s.user].name}</b><div className="xs muted">{orgById(byId[s.user].org).name}</div></span></button> },
            { key: 'device', label: 'Device', render: (s) => <span className="row">{s.kind === 'mobile' ? <Smartphone size={15} className="faint" /> : <Monitor size={15} className="faint" />}{s.device}</span> },
            { key: 'loc', label: 'Location', render: (s) => <span><span>{s.loc}</span><div className="xs muted mono">{s.ip}</div></span> },
            { key: 'started', label: 'Started', render: (s) => <span className="small muted">{s.started}</span> },
            { key: 'last', label: 'Last active', render: (s) => <span className="small">{s.last}</span> },
            { key: 'flag', label: '', render: (s) => s.flag && <Chip tone="warn">{s.flag}</Chip> },
            { key: 'x', label: '', align: 'right', render: (s) => <Button size="sm" onClick={() => { dropSessions((x) => x.id === s.id); toast(`Session on ${s.device} ended for ${byId[s.user].name}`) }}>Revoke</Button> },
          ]} />
        )}
      </Panel>
    </>
  )
}

function Blocked({ open, view }) {
  const list = useUsers().filter((u) => u.status === 'blocked')
  return (
    <>
      <PageHeader title="Blocked users" subtitle="People who cannot sign in to any organization" />
      <Panel pad={false}>
        {list.length === 0 ? <Empty icon={ShieldCheck} title="No blocked users" /> : (
          <Table rows={list} onRowClick={(u) => view(u.id)} columns={[
            { key: 'name', label: 'User', render: (u) => <span className="row"><Avatar name={u.name} size={28} /><span><b>{u.name}</b><div className="xs muted">{u.email}</div></span></span> },
            { key: 'org', label: 'Organization', render: (u) => orgById(u.org).name },
            { key: 'reason', label: 'Reason', render: (u) => <span className="small">{u.blockedReason}</span> },
            { key: 'by', label: 'Blocked by', render: (u) => <span className="small">{u.blockedBy}<div className="xs muted">{u.blockedOn}</div></span> },
            { key: 'x', label: '', align: 'right', render: (u) => <span onClick={(e) => e.stopPropagation()}><Button size="sm" icon={RotateCcw} onClick={() => open('unblock', u)}>Unblock</Button></span> },
          ]} />
        )}
      </Panel>
      <p className="small muted" style={{ marginTop: 10 }}>Users are blocked automatically after 20 failed sign-ins in an hour. Blocking a user does not change their organization.</p>
    </>
  )
}

export default function Page({ page }) {
  const [act, setAct] = useState(null)
  const [viewId, setViewId] = useState(null)
  const all = useUsers()
  const open = (type, u) => setAct({ type, u })
  const viewing = viewId && all.find((u) => u.id === viewId)
  return (
    <>
      {page === 'sessions' ? <Sessions view={setViewId} /> : page === 'blocked' ? <Blocked open={open} view={setViewId} /> : <AllUsers open={open} view={setViewId} />}
      {viewing && <UserDrawer u={viewing} onClose={() => setViewId(null)} open={open} />}
      <UserActions act={act && { ...act, u: all.find((u) => u.id === act.u.id) }} close={() => setAct(null)} />
    </>
  )
}
