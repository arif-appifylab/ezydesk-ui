import './users.css'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, MoreHorizontal, KeyRound, LogOut, Ban, RotateCcw, Mail, Monitor, Smartphone, ShieldCheck } from 'lucide-react'
import { PageHeader, Button, Chip, Input, Select, Table, KpiRow, Panel, Avatar, Empty, Menu, MenuItem, Drawer, Field } from '../../../../components/ui'
import { ORG_TOTALS, STAFF_ME } from '../../data'
import { OrgLink, ConfirmModal, useOrgs, fmt } from '../../admin-kit'
import { toast } from '../../Shell'
import { logAudit, findOrg } from '../../store'
import { useUsers, useSessions, patchUser, dropSessions } from './store'

/* ---------- actions ---------- */
function UserActions({ act, close }) {
  if (!act) return null
  const { type, u } = act
  const common = { open: true, onClose: close }
  if (type === 'reset2fa') return (
    <ConfirmModal {...common} title={`Reset two-factor sign-in for ${u.name}`} confirmLabel="Reset 2FA"
      body={<>Their authenticator and backup codes are removed. At next sign-in they must set up 2FA again. Only do this after verifying identity.</>}
      reasonPlaceholder="For example: lost phone, identity verified on video call, ticket #4831"
      onConfirm={(reason) => { patchUser(u.id, { twofa: false }); logAudit({ action: '2FA reset', org: u.org, target: u.name, reason, before: { twofa: 'on' }, after: { twofa: 'off' } }); toast(`2FA reset for ${u.name}. They set it up again at next sign-in.`); close() }} />
  )
  if (type === 'signout') return (
    <ConfirmModal {...common} title={`Sign ${u.name} out everywhere`} confirmLabel="Sign out all sessions"
      body={<>Ends every active session on web and mobile. They can sign in again straight away.</>}
      onConfirm={(reason) => { const n = dropSessions((s) => s.user === u.id); logAudit({ action: 'User signed out', org: u.org, target: u.name, reason, detail: `${n} sessions ended` }); toast(`${u.name} signed out of ${n || 'all'} session${n === 1 ? '' : 's'}`); close() }} />
  )
  if (type === 'block') return (
    <ConfirmModal {...common} danger title={`Block ${u.name}`} confirmLabel="Block user"
      body={<>{u.name} is signed out and cannot sign in to any organization. Their conversations and data stay with {findOrg(u.org).name}.</>}
      onConfirm={(reason) => { patchUser(u.id, { status: 'blocked', blockedReason: reason, blockedBy: STAFF_ME.name, blockedOn: '17 Nov 2026' }); logAudit({ action: 'User blocked', org: u.org, target: u.name, reason, before: { status: 'active' }, after: { status: 'blocked' } }); dropSessions((s) => s.user === u.id); toast(`${u.name} is blocked`); close() }} />
  )
  if (type === 'unblock') return (
    <ConfirmModal {...common} title={`Unblock ${u.name}`} confirmLabel="Unblock"
      body={<>Blocked on {u.blockedOn} by {u.blockedBy}: <b>{u.blockedReason}</b>.{findOrg(u.org).status === 'suspended' && <> Their organization is still suspended, so they cannot sign in until it is reactivated.</>}</>}
      onConfirm={(reason) => { patchUser(u.id, { status: 'active', blockedReason: null }); logAudit({ action: 'User unblocked', org: u.org, target: u.name, reason, before: { status: 'blocked' }, after: { status: 'active' } }); toast(`${u.name} is unblocked`); close() }} />
  )
  if (type === 'reset') return (
    <ConfirmModal {...common} title={`Send password reset to ${u.name}`} confirmLabel="Send reset link" reason={false}
      body={<>A reset link valid for 60 minutes goes to <b>{u.email}</b>. Their current password keeps working until they change it.</>}
      onConfirm={() => { logAudit({ action: 'Password reset sent', org: u.org, target: u.name }); toast(`Password reset link sent to ${u.email}`); close() }} />
  )
  if (type === 'revoke') return (
    <ConfirmModal {...common} title={`End this session for ${u.name}`} confirmLabel="End session"
      body={<>Signs {u.name} out on <b>{act.s.device}</b> ({act.s.loc}). They can sign in again unless you also block them.</>}
      onConfirm={(reason) => { dropSessions((x) => x.id === act.s.id); logAudit({ action: 'Session revoked', org: u.org, target: `${u.name} · ${act.s.device}`, reason, detail: `${act.s.ip}, ${act.s.loc}` }); toast(`Session on ${act.s.device} ended for ${u.name}`); close() }} />
  )
  return null
}

function ActionMenu({ u, open }) {
  return (
    <span className="adm-users-stop" onClick={(e) => e.stopPropagation()}>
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
  const [orgs] = useOrgs()
  const org = orgs.find((o) => o.id === u.org) ?? findOrg(u.org)
  return (
    <Drawer open onClose={onClose} title="User"
      footer={<>
        {u.status === 'blocked' ? <Button icon={RotateCcw} onClick={() => open('unblock', u)} style={{ marginRight: 'auto' }}>Unblock</Button>
          : <Button variant="danger" icon={Ban} onClick={() => open('block', u)} style={{ marginRight: 'auto' }}>Block</Button>}
        <Button icon={LogOut} onClick={() => open('signout', u)}>Force sign-out</Button>
        <Button icon={Mail} onClick={() => open('reset', u)}>Send password reset</Button>
      </>}>
      <div className="stack" style={{ gap: 16 }}>
        <div className="row"><Avatar name={u.name} size={44} /><div className="grow"><span className="ez-row-title">{u.name}</span><div className="small muted">{u.email}</div></div>{u.status === 'blocked' ? <Chip tone="bad">Blocked</Chip> : <Chip tone="ok">Active</Chip>}</div>
        {u.status === 'blocked' && <div className="adm-users-note small">Blocked {u.blockedOn} by {u.blockedBy}: {u.blockedReason}</div>}
        <dl className="adm-users-kv">
          <dt>Organization</dt><dd><OrgLink id={org.id} /></dd>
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
  const [orgs] = useOrgs()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const orgId = params.get('org')
  const org = orgs.find((o) => o.id === orgId)?.name ?? 'All organizations'
  const setOrg = (name) => { const o = orgs.find((x) => x.name === name); setParams(o ? { org: o.id } : {}) }
  const [fa, setFa] = useState('Any 2FA')
  const [role, setRole] = useState('Any role')
  const rows = list.filter((u) => (!q || `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()))
    && (!orgId || u.org === orgId)
    && (fa === 'Any 2FA' || (fa === '2FA on') === u.twofa)
    && (role === 'Any role' || u.role === role))
  const off = list.filter((u) => !u.twofa).length
  return (
    <>
      <PageHeader title="All users" subtitle="Everyone who can sign in to EzyDesk, across all organizations" />
      <KpiRow items={[{ label: 'Users', value: fmt(ORG_TOTALS.users) }, { label: 'Active in 7 days', value: fmt(ORG_TOTALS.activeUsers) }, { label: '2FA on', value: '71%', delta: '+4 pts this month', trend: 'up' }, { label: 'Blocked', value: list.filter((u) => u.status === 'blocked').length }]} />
      <div className="adm-users-toolbar">
        <Input icon={Search} placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
        <Select value={org} onChange={(e) => setOrg(e.target.value)} options={['All organizations', ...orgs.map((o) => o.name)]} aria-label="Organization" />
        <Select value={role} onChange={(e) => setRole(e.target.value)} options={['Any role', 'Owner', 'Admin', 'Manager', 'Agent', 'Developer']} aria-label="Role" />
        <Select value={fa} onChange={(e) => setFa(e.target.value)} options={['Any 2FA', '2FA on', '2FA off']} aria-label="Two-factor" />
        {fa !== '2FA off' && off > 0 && <Button variant="ghost" size="sm" onClick={() => setFa('2FA off')}>Show {off} without 2FA</Button>}
      </div>
      <Panel pad={false}>
        {rows.length === 0 ? <Empty icon={Search} title="No users match">Try another name, organization or filter.</Empty> : (
          <Table rows={rows} onRowClick={(u) => view(u.id)} columns={[
            { key: 'name', label: 'User', render: (u) => <span className="row"><Avatar name={u.name} size={28} /><span style={{ minWidth: 0 }}><b>{u.name}</b><div className="xs muted truncate">{u.email}</div></span></span> },
            { key: 'org', label: 'Organization', render: (u) => <OrgLink id={u.org} /> },
            { key: 'role', label: 'Role', render: (u) => u.role === 'Owner' ? <Chip tone="acc">Owner</Chip> : u.role },
            { key: 'twofa', label: '2FA', render: (u) => u.twofa ? <Chip tone="ok">On</Chip> : <Chip tone="warn">Off</Chip> },
            { key: 'seen', label: 'Last seen', render: (u) => <span className="small muted">{u.seen}</span> },
            { key: 'status', label: 'Status', render: (u) => u.status === 'blocked' ? <Chip tone="bad">Blocked</Chip> : <span className="small muted">Active</span> },
            { key: 'x', label: '', align: 'right', render: (u) => <ActionMenu u={u} open={open} /> },
          ]} />
        )}
        <div className="adm-users-foot small muted">{orgId ? `Showing ${rows.length} users of ${org} in this demo list` : `Showing ${rows.length} of ${fmt(ORG_TOTALS.users)} users · search to find anyone else`}</div>
      </Panel>
    </>
  )
}

function Sessions({ view, open }) {
  const list = useSessions()
  const all = useUsers()
  const byId = Object.fromEntries(all.map((u) => [u.id, u]))
  const [flagOnly, setFlagOnly] = useState(false)
  const rows = list.filter((s) => !flagOnly || s.flag)
  return (
    <>
      <PageHeader title="Active sessions" subtitle="Signed-in sessions on web and mobile right now"
        actions={<Button onClick={() => setFlagOnly((f) => !f)}>{flagOnly ? 'Show all sessions' : 'Show flagged sessions'}</Button>} />
      <KpiRow items={[{ label: 'Sessions now', value: '912' }, { label: 'Web', value: '684' }, { label: 'Mobile apps', value: '228' }, { label: 'Flagged', value: list.filter((s) => s.flag).length }]} />
      <Panel pad={false}>
        {rows.length === 0 ? <Empty icon={ShieldCheck} title="No sessions to show" /> : (
          <Table rows={rows} columns={[
            { key: 'user', label: 'User', render: (s) => <button className="row adm-users-link" onClick={() => view(s.user)}><Avatar name={byId[s.user].name} size={24} /><span><b>{byId[s.user].name}</b><div className="xs muted">{findOrg(byId[s.user].org).name}</div></span></button> },
            { key: 'device', label: 'Device', render: (s) => <span className="row">{s.kind === 'mobile' ? <Smartphone size={15} className="faint" /> : <Monitor size={15} className="faint" />}{s.device}</span> },
            { key: 'loc', label: 'Location', render: (s) => <span><span>{s.loc}</span><div className="xs muted mono">{s.ip}</div></span> },
            { key: 'started', label: 'Started', render: (s) => <span className="small muted">{s.started}</span> },
            { key: 'last', label: 'Last active', render: (s) => <span className="small">{s.last}</span> },
            { key: 'flag', label: '', render: (s) => s.flag && <Chip tone="warn">{s.flag}</Chip> },
            { key: 'x', label: '', align: 'right', render: (s) => <Button size="sm" variant="ghost" onClick={() => open('revoke', byId[s.user], s)}>Revoke session</Button> },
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
            { key: 'org', label: 'Organization', render: (u) => <OrgLink id={u.org} /> },
            { key: 'reason', label: 'Reason', render: (u) => <span className="small">{u.blockedReason}</span> },
            { key: 'by', label: 'Blocked by', render: (u) => <span className="small">{u.blockedBy}<div className="xs muted">{u.blockedOn}</div></span> },
            { key: 'x', label: '', align: 'right', render: (u) => <span onClick={(e) => e.stopPropagation()}><Button size="sm" icon={RotateCcw} onClick={() => open('unblock', u)}>Unblock</Button></span> },
          ]} />
        )}
      </Panel>
      <p className="small muted adm-users-note-foot">Users are blocked automatically after 20 failed sign-ins in an hour, until staff unblock them. Blocking a user does not change their organization.</p>
    </>
  )
}

export default function Page({ page }) {
  const [act, setAct] = useState(null)
  const [viewId, setViewId] = useState(null)
  const all = useUsers()
  const open = (type, u, s) => setAct({ type, u, s })
  const viewing = viewId && all.find((u) => u.id === viewId)
  return (
    <>
      {page === 'sessions' ? <Sessions view={setViewId} open={open} /> : page === 'blocked' ? <Blocked open={open} view={setViewId} /> : <AllUsers open={open} view={setViewId} />}
      {viewing && <UserDrawer u={viewing} onClose={() => setViewId(null)} open={open} />}
      <UserActions act={act && { ...act, u: all.find((u) => u.id === act.u.id) }} close={() => setAct(null)} />
    </>
  )
}
