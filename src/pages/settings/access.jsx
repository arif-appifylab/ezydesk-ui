// Members & roles, Security. Members, roles (with custom roles), invites and guests live in one store (stores.js accessStore).
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, Ellipsis, UserPlus, Monitor, Smartphone, Laptop, KeyRound, ShieldCheck, Check, Trash2 } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Table, Avatar, AvatarStack, Modal, Drawer, Field, Textarea, Checkbox, Menu, MenuItem, MenuLabel, Confirm, Empty } from '../../components/ui'
import { TEAM, ASSIGN_METHODS, methodLabel } from '../../data/mock'
import { useSectionNames, shiftNames, useShifts } from '../../data/workspace'
import { SettingsPage, Group, Row, KeyField, useDraft, formStore, fields, emailOf } from './kit'
import { toast, toastUndo, useStore } from './toast'
import { teamsStore, useTeamNames } from './catalog'
import { accessStore, useAccess, PERM_ITEMS, EXTRA_RIGHTS, newCustomRole, roleName, logAudit } from './stores'
import { useAi, aiSourceLine, AI_SETTINGS_HREF } from '../../data/aiCredits'
import { useSupportAccess, setSupportAccess, supportAccessStore, ACCESS_DURATIONS, SUPPORT_SESSIONS } from '../../data/billing'

const person = (name) => TEAM.find((m) => m.name === name)

/* ---------------- EzyDesk support access (Zendesk "grant temporary access") ---------------- */
function SupportAccess() {
  const access = useSupportAccess()
  const [dur, setDur] = useState(ACCESS_DURATIONS[0][0])
  const untilOf = (label) => ACCESS_DURATIONS.find(([l]) => l === label)?.[1]
  const turn = (on) => {
    const prev = supportAccessStore.get()
    setSupportAccess(on, untilOf(dur))
    logAudit('Support access', on ? 'Allowed EzyDesk support access' : 'Turned off EzyDesk support access', on ? `Until ${untilOf(dur)}` : 'Access ended', { before: prev.on ? `On until ${prev.until}` : 'Off', after: on ? `On until ${untilOf(dur)}` : 'Off', to: '/settings/security' })
    toastUndo(on ? `EzyDesk support can open your workspace until ${untilOf(dur)}` : 'EzyDesk support access turned off', () => supportAccessStore.set(prev))
  }
  return (
    <Group title="EzyDesk support access" desc="Lets EzyDesk staff open your workspace to help you. Every session shows in the audit log.">
      <Row label="Allow EzyDesk support access" desc={access.on ? `Allowed by ${access.by} on ${access.since}, until ${access.until}` : 'Off. Support can ask you to turn it on.'}>
        <Switch on={access.on} onChange={turn} label="Allow EzyDesk support access" />
      </Row>
      {!access.on && (
        <Row label="When turned on, allow" auto><Select value={dur} onChange={(e) => setDur(e.target.value)} options={ACCESS_DURATIONS.map(([l]) => l)} aria-label="Access duration" /></Row>
      )}
      {SUPPORT_SESSIONS.map((s) => (
        <div key={s.id} className="settings-list-row">
          <Avatar name={s.by} size={24} />
          <div className="grow"><div className="ez-row-title">{s.by} · {s.reason}</div><div className="ez-meta"><span className="ez-mono">{s.start}</span> · {s.length} · {s.access} · ticket <span className="ez-mono">{s.ticket}</span></div></div>
          <Link className="vela-btn vela-btn--ghost vela-btn--sm" to="/settings/audit">Audit log</Link>
        </div>
      ))}
    </Group>
  )
}

/* ---------------- Members ---------------- */
function MembersTab({ d }) {
  const navigate = useNavigate()
  const { members, roles } = d.value
  const [q, setQ] = useState('')
  const [role, setRole] = useState('All roles')
  const [off, setOff] = useState(null)
  const patch = (name, p) => d.commit((s) => ({ ...s, members: s.members.map((m) => (m.name === name ? { ...m, ...p } : m)) }))
  // A role change is an inline edit: it goes to the draft and is applied with the save bar.
  const setRoleOf = (name, id) => d.set((s) => ({ ...s, members: s.members.map((m) => (m.name === name ? { ...m, role: id } : m)) }))
  const rows = members.filter((m) => (role === 'All roles' || roleName(roles, m.role) === role) && m.name.toLowerCase().includes(q.toLowerCase())).map((m) => ({ ...person(m.name), ...m, id: m.name }))
  return (
    <div className="vela-card settings-card">
      <div className="settings-toolbar">
        <Input icon={Search} placeholder="Search members" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search members" />
        <Select value={role} onChange={(e) => setRole(e.target.value)} options={['All roles', ...roles.map((r) => r.name)]} aria-label="Role" />
        <span className="grow" />
        <span className="muted small ez-mono">{rows.length} of {members.length}</span>
      </div>
      {rows.length === 0 ? <Empty title="No members found">Try another name or role.</Empty> : (
        <Table rows={rows} columns={[
          { key: 'name', label: 'Member', render: (m) => (
            <span className="row"><Avatar name={m.name} size={32} presence={m.off ? 'offline' : m.status} />
              <span style={{ minWidth: 0 }}><span className="settings-name">{m.name}{m.name === 'Rafi Hasan' && <span className="muted"> (you)</span>}{m.off && <Chip className="settings-ml6">Deactivated</Chip>}</span><span className="ez-meta">{emailOf(m.name)}</span></span>
            </span>) },
          { key: 'role', label: 'Role', width: 150, render: (m) => (
            <Select value={roleName(roles, m.role)} disabled={m.name === 'Rafi Hasan' || m.off} aria-label={`Role of ${m.name}`}
              onChange={(e) => setRoleOf(m.name, roles.find((r) => r.name === e.target.value).id)} options={roles.map((r) => r.name)} />) },
          { key: 'team', label: 'Department', width: 110, render: (m) => <span className="muted">{m.team}</span> },
          { key: 'shift', label: 'Shift', width: 90, render: (m) => <span className="muted">{m.shift}</span> },
          { key: '2fa', label: '2FA', width: 70, render: (m) => (m.twofa ? <span className="small muted">On</span> : <Chip tone="warn">Off</Chip>) },
          { key: 'last', label: 'Last active', width: 110, render: (m) => <span className="muted small ez-mono">{m.last}</span> },
          { key: 'menu', label: '', width: 44, render: (m) => (
            <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label={`Actions for ${m.name}`} />}>
              <MenuLabel>{m.name}</MenuLabel>
              <MenuItem onClick={() => navigate(`/team/directory?member=${encodeURIComponent(m.name)}`)}>View profile</MenuItem>
              {m.twofa && <MenuItem onClick={() => { patch(m.name, { twofa: false }); toast(`2FA reset for ${m.name}. They set it up again at next sign-in.`) }}>Reset 2FA</MenuItem>}
              <MenuItem onClick={() => { patch(m.name, { last: 'Signed out' }); toast(`${m.name} was signed out of all sessions`) }}>Sign out of all sessions</MenuItem>
              {m.name !== 'Rafi Hasan' && (m.off
                ? <MenuItem onClick={() => { patch(m.name, { off: false }); toast(`${m.name} reactivated`) }}>Reactivate</MenuItem>
                : <MenuItem danger onClick={() => setOff(m)}>Deactivate</MenuItem>)}
            </Menu>) },
        ]} />
      )}
      <Confirm open={!!off} onClose={() => setOff(null)} title={`Deactivate ${off?.name}?`} confirmLabel="Deactivate member" danger
        onConfirm={() => { patch(off.name, { off: true, last: 'Deactivated' }); logAudit('Members', 'Deactivated member', off.name, { to: '/settings/members' }); toast(`${off.name} deactivated`) }}>
        They are signed out and can no longer sign in. Their open conversations and requests go back to their team. You can reactivate them later.
      </Confirm>
    </div>
  )
}

/* ---------------- Teams ---------------- */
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
  const remove = (t) => {
    const at = teams.findIndex((x) => x.id === t.id)
    setTeams((ts) => ts.filter((x) => x.id !== t.id)); setEdit(null)
    toastUndo(`${t.name} removed`, () => setTeams((ts) => [...ts.slice(0, at), t, ...ts.slice(at)]))
  }
  return (
    <div className="vela-card settings-card">
      <div className="settings-toolbar">
        <span className="muted small">Teams receive requests, conversations and tasks from routing and automations. Who counts as available: <Link to="/team/on-now?rules=1">status rules</Link>.</span>
        <span className="grow" />
        <Button size="sm" variant="ghost" onClick={() => navigate('/automations/rules')}>View automations</Button>
        <Button size="sm" icon={Plus} onClick={() => setEdit({ name: '', desc: '', lead: TEAM[0].name, members: [], method: 'round-robin' })}>Add team</Button>
      </div>
      {teams.length === 0 ? <Empty title="No teams yet">Add a team to route conversations and requests to it.</Empty> : (
        <Table rows={teams} onRowClick={(t) => setEdit(t)} columns={[
          { key: 'name', label: 'Team', render: (t) => <span style={{ minWidth: 0 }}><span className="settings-name">{t.name}</span><span className="ez-meta">{t.desc}</span></span> },
          { key: 'members', label: 'Members', width: 200, render: (t) => (t.members.length ? <span className="row"><AvatarStack names={t.members} size={24} /><span className="small muted ez-mono">{t.members.length}</span></span> : <span className="small muted">No members</span>) },
          { key: 'lead', label: 'Lead', width: 140, render: (t) => <span className="small">{t.lead}</span> },
          { key: 'method', label: 'Assignment', width: 150, render: (t) => <span className="small muted">{methodLabel(t.method)}</span> },
        ]} />
      )}
      {edit && <TeamDrawer team={edit} onClose={() => setEdit(null)} onSave={save} onDelete={edit.id ? () => remove(edit) : undefined} />}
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

/* ---------------- Invites ---------------- */
function InvitesTab({ d, onInvite }) {
  const { invites, roles } = d.value
  const revoke = (r) => {
    d.commit((s) => ({ ...s, invites: s.invites.filter((x) => x.id !== r.id) }))
    toastUndo(`Invite to ${r.email} revoked`, () => d.commit((s) => ({ ...s, invites: [r, ...s.invites] })))
  }
  return (
    <div className="vela-card settings-card">
      {invites.length === 0 ? <Empty title="No pending invites" action={<Button size="sm" onClick={onInvite}>Invite people</Button>}>Everyone you invited has joined.</Empty> : (
        <Table rows={invites} columns={[
          { key: 'email', label: 'Email', render: (r) => <span className="settings-b">{r.email}</span> },
          { key: 'role', label: 'Role', width: 120, render: (r) => roleName(roles, r.role) },
          { key: 'team', label: 'Team', width: 140, render: (r) => <span className="muted">{r.team}</span> },
          { key: 'shift', label: 'Shift', width: 110, render: (r) => <span className="muted">{r.shift}</span> },
          { key: 'sent', label: 'Sent', width: 170, render: (r) => <span className="muted small">{r.sent} by {r.by.split(' ')[0]}</span> },
          { key: 'a', label: '', width: 170, align: 'right', render: (r) => (
            <span className="row settings-end"><Button size="sm" variant="ghost" onClick={() => { d.commit((s) => ({ ...s, invites: s.invites.map((x) => (x.id === r.id ? { ...x, sent: 'Just now', by: 'Rafi Hasan' } : x)) })); toast(`Invite sent again to ${r.email}`) }}>Resend</Button><Button size="sm" variant="ghost" className="danger" onClick={() => revoke(r)}>Revoke</Button></span>) },
        ]} />
      )}
    </div>
  )
}

/* ---------------- Roles ---------------- */
function RolesTab({ d }) {
  const { roles, members } = d.value
  const names = useSectionNames()
  const [sel, setSel] = useState('Agent')
  const [del, setDel] = useState(null)
  const role = roles.find((r) => r.id === sel) ?? roles[0]
  const locked = role.id === 'Admin'
  const setRole = (p) => d.set((s) => ({ ...s, roles: s.roles.map((r) => (r.id === role.id ? { ...r, ...p } : r)) }))
  const setPerm = (id, ci, on) => {
    const cur = [...role.perms[id]]
    cur[ci] = on
    // Edit needs View, Manage needs Edit; removing a lower right removes the higher ones.
    if (on) for (let i = 0; i < ci; i += 1) cur[i] = true
    else for (let i = ci + 1; i < 3; i += 1) cur[i] = false
    setRole({ perms: { ...role.perms, [id]: cur } })
  }
  const used = members.filter((m) => m.role === role.id).length
  const [ai] = useAi()
  const extra = role.extra ?? {}
  // Export and drill-in need report access; removing report access removes them.
  const setExtra = (id, on) => {
    const next = { ...extra, [id]: on }
    const r = EXTRA_RIGHTS.find((x) => x.id === id)
    if (on && r.needs) next[r.needs] = true
    if (!on) EXTRA_RIGHTS.filter((x) => x.needs === id).forEach((x) => { next[x.id] = false })
    setRole({ extra: next })
  }
  const add = () => {
    const n = roles.filter((r) => r.custom).length + 1
    const r = newCustomRole(`Custom role ${n}`)
    d.set((s) => ({ ...s, roles: [...s.roles, r] })); setSel(r.id)
  }
  return (
    <div className="settings-roles">
      <div className="vela-card settings-roles-list">
        {roles.map((r) => (
          <button key={r.id} type="button" className="settings-role" aria-current={role.id === r.id ? 'true' : undefined} onClick={() => setSel(r.id)}>
            <span className="settings-b">{r.name}</span>
          </button>
        ))}
        <div className="divider settings-divider-tight" />
        <button type="button" className="settings-role muted" onClick={add}><span className="row"><Plus strokeWidth={1.8} size={14} aria-hidden="true" />Add custom role</span></button>
      </div>
      <div className="stack" key={role.id}>
        <div className="vela-card settings-card">
          <div className="panel-head">
            {role.custom ? (
              <div className="grow stack sm">
                <Input value={role.name} onChange={(e) => setRole({ name: e.target.value })} aria-label="Role name" />
                <Input value={role.desc} onChange={(e) => setRole({ desc: e.target.value })} aria-label="Role description" />
              </div>
            ) : <div><h3>{role.name}</h3><div className="muted small settings-mt2">{role.desc}{locked ? ' Admin rights cannot be reduced.' : ''}</div></div>}
            {role.custom && <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Delete role" onClick={() => setDel(role)} />}
          </div>
          <Table rows={PERM_ITEMS.map((s) => ({ ...s, shown: names[s.id]?.trim() || s.label }))} columns={[
            { key: 'label', label: 'Section', render: (s) => <span>{s.shown} <span className="muted xs">{s.group !== s.shown ? s.group : ''}</span></span> },
            ...['View', 'Edit', 'Manage'].map((c, ci) => ({
              key: c, label: c, width: 80, align: 'center',
              render: (s) => (locked ? <Check strokeWidth={1.8} size={16} className="faint" aria-label={`${c}: always on`} />
                : <span className="settings-inline"><Checkbox checked={role.perms[s.id]?.[ci]} label={`${c} ${s.shown}`} onChange={(on) => setPerm(s.id, ci, on)} /></span>),
            })),
          ]} />
        </div>
        <div className="vela-card settings-card">
          <div className="panel-head"><h3>Reports and audit</h3></div>
          {EXTRA_RIGHTS.map((r) => (
            <Row key={r.id} label={r.label} desc={r.desc}>
              {locked ? <Check strokeWidth={1.8} size={16} className="faint" aria-label="Always on" /> : <Switch on={!!extra[r.id]} onChange={(v) => setExtra(r.id, v)} label={r.label} />}
            </Row>
          ))}
        </div>
        <div className="vela-card settings-card">
          <div className="panel-head"><h3>AI</h3></div>
          <Row label="Use EzyDesk AI" desc={<>Reply drafts, summaries and Ask AI. {aiSourceLine(ai)}. <Link to={AI_SETTINGS_HREF}>Manage credits</Link></>}>{locked ? <Check strokeWidth={1.8} size={16} className="faint" aria-label="Always on" /> : <Switch on={role.ai.use !== false} onChange={(v) => setRole({ ai: { ...role.ai, use: v } })} label="Use EzyDesk AI" />}</Row>
          <Row label="Assign work to AI agents" desc="Assign cards and requests to AI agents. Their steps use workspace AI credits.">{locked ? <Check strokeWidth={1.8} size={16} className="faint" aria-label="Always on" /> : <Switch on={role.ai.assign} onChange={(v) => setRole({ ai: { ...role.ai, assign: v } })} label="AI agents" />}</Row>
          <Row label="Approve AI agent actions">{locked ? <Check strokeWidth={1.8} size={16} className="faint" aria-label="Always on" /> : <Switch on={role.ai.approve} onChange={(v) => setRole({ ai: { ...role.ai, approve: v } })} label="Approve AI" />}</Row>
          <Row label="Connect their own AI app" desc="Optional. Members can work in EzyDesk from their own Claude, Codex or Cursor through the EzyDesk MCP server, on their own AI subscription and with their own permissions.">{locked ? <Check strokeWidth={1.8} size={16} className="faint" aria-label="Always on" /> : <Switch on={role.ai.mcp} onChange={(v) => setRole({ ai: { ...role.ai, mcp: v } })} label="MCP access" />}</Row>
        </div>
      </div>
      <Confirm open={!!del} onClose={() => setDel(null)} title={`Delete the role “${del?.name}”?`} confirmLabel="Delete role" danger
        onConfirm={() => { d.commit((s) => ({ ...s, roles: s.roles.filter((r) => r.id !== del.id), members: s.members.map((m) => (m.role === del.id ? { ...m, role: 'Viewer' } : m)), invites: s.invites.map((i) => (i.role === del.id ? { ...i, role: 'Viewer' } : i)) })); setSel('Agent'); toast(`Role “${del.name}” deleted`) }}>
        {used ? `${used} member${used === 1 ? '' : 's'} with this role become${used === 1 ? 's' : ''} Viewer.` : 'No member has this role.'} This can’t be undone.
      </Confirm>
    </div>
  )
}

/* ---------------- Guests ---------------- */
const GUEST_ACCESS = ['Board: Web App (view)', 'Board: Web App (edit)', 'Board: Mobile App (view)', 'Board: Mobile App (edit)', 'Board: Billing board (view)', 'Doc space: Support (view)', 'Doc space: Engineering (view)']
function GuestsTab({ d, onAdd }) {
  const { guests } = d.value
  const remove = (g) => {
    d.commit((s) => ({ ...s, guests: s.guests.filter((x) => x.id !== g.id) }))
    toastUndo(`${g.name} no longer has guest access`, () => d.commit((s) => ({ ...s, guests: [...s.guests, g] })))
  }
  return (
    <div className="vela-card settings-card">
      <div className="settings-toolbar">
        <span className="muted small">Guests see only what they are added to. They do not use a member seat.</span>
        <span className="grow" />
        <Button size="sm" icon={Plus} onClick={onAdd}>Add guest</Button>
      </div>
      {guests.length === 0 ? <Empty title="No guests">Add a client or contractor to one board or doc space.</Empty> : <Table rows={guests} columns={[
        { key: 'name', label: 'Guest', render: (g) => <span className="row"><Avatar name={g.name} size={24} /><span><span className="settings-name">{g.name}</span><span className="ez-meta">{g.email}</span></span></span> },
        { key: 'company', label: 'Company', width: 140, render: (g) => <span className="muted">{g.company}</span> },
        { key: 'access', label: 'Access', render: (g) => <span className="small">{g.access}</span> },
        { key: 'expires', label: 'Expires', width: 110, render: (g) => <span className="muted small">{g.expires}</span> },
        { key: 'a', label: '', width: 90, align: 'right', render: (g) => <Button size="sm" variant="ghost" className="danger" onClick={() => remove(g)}>Remove</Button> },
      ]} />}
    </div>
  )
}

const TABS = [{ id: 'members', label: 'Members' }, { id: 'teams', label: 'Teams' }, { id: 'invites', label: 'Invites' }, { id: 'roles', label: 'Roles and permissions' }, { id: 'guests', label: 'Guests' }]

export function Members() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'members'
  const setTab = (t) => setParams(t === 'members' ? {} : { tab: t }, { replace: true })
  const d = useDraft(accessStore)
  const { members, roles, invites, guests } = d.value
  const teamNames = useTeamNames()
  useShifts()
  const shifts = [...shiftNames(), 'Not on a shift']
  const blank = { emails: '', role: 'Agent', team: teamNames[0] ?? 'Support', shift: shifts[0] }
  const [inv, setInv] = useState(null)
  const [guest, setGuest] = useState(null)
  const send = () => {
    const list = [...new Set(inv.emails.split(/[\s,;]+/).filter((e) => /.+@.+\..+/.test(e)))]
    d.commit((s) => ({ ...s, invites: [...list.map((e, i) => ({ id: Date.now() + i, email: e, role: inv.role, team: inv.team, shift: inv.shift, sent: 'Just now', by: 'Rafi Hasan' })), ...s.invites] }))
    list.forEach((e) => logAudit('Members', 'Invited member', `${e} · ${roleName(roles, inv.role)}`, { after: 'Invite sent', to: '/settings/members?tab=invites' }))
    setInv(null); setTab('invites'); toast(`${list.length} invite${list.length === 1 ? '' : 's'} sent`)
  }
  const addGuest = () => {
    d.commit((s) => ({ ...s, guests: [...s.guests, { ...guest, id: Date.now(), name: guest.name.trim(), email: guest.email.trim(), company: guest.company.trim() || '—' }] }))
    toast(`${guest.name.trim()} added as a guest`); setGuest(null); setTab('guests')
  }
  const active = members.filter((m) => !m.off).length
  return (
    <SettingsPage wide title="Members & roles" drafts={d}
      subtitle={`${active} members · ${invites.length} pending invite${invites.length === 1 ? '' : 's'} · ${guests.length} guest${guests.length === 1 ? '' : 's'}`}
      onSaved={() => logAudit('Members', 'Changed roles and permissions', 'Members & roles', { to: '/settings/members' })}
      actions={<Button variant="primary" icon={UserPlus} onClick={() => setInv(blank)}>Invite people</Button>}>
      <div>
        <Tabs value={tab} onChange={setTab} items={TABS} />
        {tab === 'members' && <MembersTab d={d} />}
        {tab === 'teams' && <TeamsTab />}
        {tab === 'invites' && <InvitesTab d={d} onInvite={() => setInv(blank)} />}
        {tab === 'roles' && <RolesTab d={d} />}
        {tab === 'guests' && <GuestsTab d={d} onAdd={() => setGuest({ name: '', email: '', company: '', access: GUEST_ACCESS[0], expires: '15 Feb 2027' })} />}
      </div>
      <Modal open={!!inv} onClose={() => setInv(null)} title="Invite people" width={480}
        footer={<><Button onClick={() => setInv(null)}>Cancel</Button><Button variant="primary" disabled={!/.+@.+\..+/.test(inv?.emails ?? '')} onClick={send}>Send invites</Button></>}>
        {inv && (
          <div className="stack">
            <Field label="Email addresses" hint="Separate with commas or new lines."><Textarea value={inv.emails} onChange={(e) => setInv({ ...inv, emails: e.target.value })} placeholder="name@acme.com" autoFocus /></Field>
            <div className="grid g2">
              <Field label="Role"><Select value={roleName(roles, inv.role)} onChange={(e) => setInv({ ...inv, role: roles.find((r) => r.name === e.target.value).id })} options={roles.map((r) => r.name)} /></Field>
              <Field label="Team"><Select value={inv.team} onChange={(e) => setInv({ ...inv, team: e.target.value })} options={teamNames} /></Field>
            </div>
            <Field label="Shift" hint="Clients and contractors are added as guests on the Guests tab."><Select value={inv.shift} onChange={(e) => setInv({ ...inv, shift: e.target.value })} options={shifts} /></Field>
          </div>
        )}
      </Modal>
      <Modal open={!!guest} onClose={() => setGuest(null)} title="Add guest" width={480}
        footer={<><Button onClick={() => setGuest(null)}>Cancel</Button><Button variant="primary" disabled={!guest?.name.trim() || !/.+@.+\..+/.test(guest?.email ?? '')} onClick={addGuest}>Add guest</Button></>}>
        {guest && (
          <div className="stack">
            <div className="grid g2">
              <Field label="Name"><Input value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} autoFocus /></Field>
              <Field label="Company"><Input value={guest.company} onChange={(e) => setGuest({ ...guest, company: e.target.value })} /></Field>
            </div>
            <Field label="Email"><Input value={guest.email} onChange={(e) => setGuest({ ...guest, email: e.target.value })} placeholder="name@company.com" /></Field>
            <div className="grid g2">
              <Field label="Access"><Select value={guest.access} onChange={(e) => setGuest({ ...guest, access: e.target.value })} options={GUEST_ACCESS} /></Field>
              <Field label="Expires"><Select value={guest.expires} onChange={(e) => setGuest({ ...guest, expires: e.target.value })} options={['17 Dec 2026', '15 Feb 2027', '17 Nov 2027', 'No expiry']} /></Field>
            </div>
          </div>
        )}
      </Modal>
    </SettingsPage>
  )
}

/* ---------------- Security ---------------- */
const SESSION_ICON = { laptop: Laptop, phone: Smartphone, desktop: Monitor }
const securityStore = formStore('security', {
  twofa: 'admins', password: true, google: true, microsoft: false, sso: null, // sso: { provider, url, issuer, cert, domains }
  scim: null, // scim: { tail, since, deactivate, lastSync } — needs SSO first (Intercom with Okta)
  idle: '7 days', guestExpiry: '90 days',
})
const sessionsStore = formStore('sessions', [
  { id: 1, icon: 'laptop', device: 'Chrome on Windows', where: 'Dhaka, Bangladesh', when: 'Current session', current: true },
  { id: 2, icon: 'phone', device: 'EzyDesk for iOS', where: 'Dhaka, Bangladesh', when: '2 hours ago' },
  { id: 3, icon: 'desktop', device: 'Safari on macOS', where: 'Dhaka, Bangladesh', when: 'Yesterday, 18:42' },
])
const ACS = 'https://acme.ezydesk.app/sso/saml/acs'
const ENTITY = 'https://acme.ezydesk.app/sso/saml/metadata'
const SCIM_URL = 'https://api.ezydesk.app/scim/v2/acme'

export function Security() {
  const d = useDraft(securityStore)
  const f = fields(d)
  const { members } = useAccess()
  const [sessions, setSessions] = useStore(sessionsStore)
  const [sso, setSso] = useState(null)
  const [scim, setScim] = useState(null) // { token (shown once), deactivate }
  const [scimOff, setScimOff] = useState(false)
  const [guard, setGuard] = useState(0)
  const without = members.filter((m) => !m.off && !m.twofa).map((m) => m.name)
  const active = members.filter((m) => !m.off).length
  const others = f.v.google || f.v.microsoft || f.v.sso
  // Never leave the workspace with no way to sign in.
  const setMethod = (k, v) => {
    const next = { ...f.v, [k]: v }
    if (!next.password && !next.google && !next.microsoft && !next.sso) { setGuard((g) => g + 1); toast('Keep at least one sign-in method on'); return }
    f.set(k, v)
  }
  const ssoOk = sso && /^https:\/\/.+/.test(sso.url.trim()) && sso.issuer.trim() && sso.cert.trim() && sso.domains.trim()
  return (
    <SettingsPage title="Security" subtitle="Sign-in, two-factor authentication and sessions" drafts={d}
      onSaved={() => logAudit('Security', 'Changed security settings', 'Sign-in and 2FA', { to: '/settings/security' })}>
      <Group title="Two-factor authentication">
        <Row label="Require 2FA for" desc="Members without 2FA are asked to set it up at next sign-in." auto>
          <Segmented items={[{ id: 'off', label: 'Nobody' }, { id: 'admins', label: 'Admins' }, { id: 'all', label: 'Everyone' }]} {...f.seg('twofa')} />
        </Row>
        <Row label="Members without 2FA" desc="Follows the Members tab." auto>
          {without.length ? <span className="row"><Chip tone="warn"><span className="ez-mono">{without.length} of {active}</span></Chip><span className="muted small">{without.join(', ')}</span></span>
            : <span className="small muted">Everyone has 2FA on</span>}
        </Row>
      </Group>

      <Group title="Sign-in methods" desc="At least one method stays on.">
        <Row label="Email and password" desc={others ? undefined : 'Turn on another method before switching this off.'}><Switch key={`p${guard}`} on={f.v.password} onChange={(v) => setMethod('password', v)} label="Email and password" /></Row>
        <Row label="Google"><Switch key={`g${guard}`} on={f.v.google} onChange={(v) => setMethod('google', v)} label="Google" /></Row>
        <Row label="Microsoft"><Switch key={`m${guard}`} on={f.v.microsoft} onChange={(v) => setMethod('microsoft', v)} label="Microsoft" /></Row>
        <Row label="SAML single sign-on" desc="Okta, Azure AD, Google Workspace or any SAML 2.0 provider." auto>
          {f.v.sso ? <Chip tone="ok">{f.v.sso.provider} · tested</Chip> : <Chip>Not set up</Chip>}
          <Button size="sm" icon={KeyRound} onClick={() => setSso(f.v.sso ?? { provider: 'Okta', url: '', issuer: '', cert: '', domains: 'acme.com' })}>{f.v.sso ? 'Edit SSO' : 'Set up SSO'}</Button>
        </Row>
        <Row label="SCIM provisioning" desc={f.v.sso ? `Add, update and deactivate members from ${f.v.sso.provider}.` : 'Set up SAML SSO first.'} auto>
          {f.v.scim ? <Chip tone="ok">On · synced <span className="ez-mono">{f.v.scim.lastSync}</span></Chip> : <Chip>Off</Chip>}
          <Button size="sm" disabled={!f.v.sso} onClick={() => setScim({ token: null, deactivate: f.v.scim?.deactivate ?? true })}>{f.v.scim ? 'Manage SCIM' : 'Set up SCIM'}</Button>
        </Row>
      </Group>

      <Group title="Sessions">
        <Row label="Sign out idle members after"><Select {...f.text('idle')} options={['1 day', '7 days', '30 days', 'Never']} /></Row>
        <Row label="Guest access expires after"><Select {...f.text('guestExpiry')} options={['30 days', '90 days', '1 year', 'Never']} /></Row>
      </Group>

      <SupportAccess />

      <Group title="Your sessions" desc="Only you see this list. To sign a member out everywhere, use Members."
        actions={sessions.length > 1 && <Button size="sm" variant="ghost" onClick={() => { setSessions(sessions.filter((s) => s.current)); toast('Signed out of your other sessions') }}>Sign out other sessions</Button>}>
        {sessions.map((s) => {
          const Ic = SESSION_ICON[s.icon]
          return (
            <div key={s.id} className="settings-list-row">
              <Ic strokeWidth={1.8} size={18} className="faint" aria-hidden="true" />
              <div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title">{s.device}</div><div className="ez-meta">{s.where} · <span className="ez-mono">{s.when}</span></div></div>
              {s.current ? <Chip tone="ok">This device</Chip> : <Button size="sm" variant="ghost" onClick={() => { setSessions(sessions.filter((x) => x.id !== s.id)); toast(`Signed out of ${s.device}`) }}>Sign out</Button>}
            </div>
          )
        })}
      </Group>

      <Modal open={!!scim} onClose={() => setScim(null)} title="SCIM provisioning" width={520}
        footer={<>
          {f.v.scim && <Button variant="ghost" className="danger" style={{ marginRight: 'auto' }} onClick={() => { setScim(null); setScimOff(true) }}>Turn off SCIM</Button>}
          {f.v.scim && <Button onClick={() => { const token = `scim_${Math.random().toString(36).slice(2, 14)}${Math.random().toString(36).slice(2, 10)}`; setScim({ ...scim, token }); d.commit((v) => ({ ...v, scim: { ...v.scim, tail: token.slice(-4) } })); logAudit('Security', 'Regenerated SCIM token', f.v.sso?.provider ?? 'SCIM', { to: '/settings/security' }); toast('New SCIM token created. The old one stops working now.') }}>Regenerate token</Button>}
          <Button onClick={() => setScim(null)}>{scim?.token ? 'Done' : 'Cancel'}</Button>
          {!f.v.scim && !scim?.token && <Button variant="primary" onClick={() => {
            const token = `scim_${Math.random().toString(36).slice(2, 14)}${Math.random().toString(36).slice(2, 10)}`
            d.commit((v) => ({ ...v, scim: { tail: token.slice(-4), since: '17 Nov 2026', deactivate: scim.deactivate, lastSync: 'Not yet' } }))
            logAudit('Security', 'Turned on SCIM provisioning', f.v.sso.provider, { to: '/settings/security' })
            setScim({ ...scim, token })
          }}>Create token</Button>}
          {f.v.scim && !scim?.token && <Button variant="primary" onClick={() => { d.commit((v) => ({ ...v, scim: { ...v.scim, deactivate: scim.deactivate } })); setScim(null); toast('SCIM settings saved') }}>Save SCIM</Button>}
        </>}>
        {scim && (
          <div className="stack">
            <div className="small muted">Paste these in the SCIM settings of your {f.v.sso?.provider ?? 'identity provider'} app. Members assigned there are created here; changes to name, email and team are synced.</div>
            <Field label="SCIM base URL"><KeyField value={SCIM_URL} /></Field>
            <Field label="Bearer token" hint={scim.token ? 'You won’t see this token again. Store it in your identity provider now.' : f.v.scim ? `Token ending in ${f.v.scim.tail}. Regenerate to get a new one.` : 'Created in the next step and shown once.'}>
              {scim.token ? <KeyField value={scim.token} /> : <span className="mono muted small">{f.v.scim ? `scim_••••••••${f.v.scim.tail}` : '—'}</span>}
            </Field>
            <div className="row between small"><span>Deactivate members who are unassigned in {f.v.sso?.provider ?? 'the identity provider'}</span><Switch on={scim.deactivate} onChange={(v) => setScim({ ...scim, deactivate: v })} label="Deactivate unassigned members" /></div>
            <div className="xs muted">New members get the Agent role. Change it on the Members tab; SCIM does not overwrite roles.</div>
          </div>
        )}
      </Modal>
      <Confirm open={scimOff} onClose={() => setScimOff(false)} title="Turn off SCIM?" confirmLabel="Turn off SCIM" danger
        onConfirm={() => { d.commit((v) => ({ ...v, scim: null })); logAudit('Security', 'Turned off SCIM provisioning', f.v.sso?.provider ?? 'SCIM', { to: '/settings/security' }); toast('SCIM turned off. Members stay as they are.') }}>
        The token stops working. Members are no longer added or deactivated from {f.v.sso?.provider ?? 'your identity provider'}; existing members stay.
      </Confirm>

      <Modal open={!!sso} onClose={() => setSso(null)} title="Set up SAML SSO" width={520}
        footer={<>
          {f.v.sso && <Button variant="ghost" className="danger" style={{ marginRight: 'auto' }} onClick={() => { if (!f.v.password && !f.v.google && !f.v.microsoft) { toast('Turn on another sign-in method first'); return } d.commit((v) => ({ ...v, sso: null, scim: null })); setSso(null); toast(f.v.scim ? 'SSO and SCIM turned off' : 'SSO turned off') }}>Turn off SSO</Button>}
          <Button onClick={() => setSso(null)}>Cancel</Button>
          <Button variant="primary" icon={ShieldCheck} disabled={!ssoOk} onClick={() => { d.commit((v) => ({ ...v, sso })); logAudit('Security', 'Set up SSO', sso.provider, { to: '/settings/security' }); toast(`SSO saved. Test sign-in with ${sso.provider} succeeded.`); setSso(null) }}>Save and test</Button>
        </>}>
        {sso && (
          <div className="stack">
            <Field label="Identity provider"><Select value={sso.provider} onChange={(e) => setSso({ ...sso, provider: e.target.value })} options={['Okta', 'Azure AD', 'Google Workspace', 'Other SAML 2.0']} /></Field>
            <Field label="Give these to your identity provider">
              <div className="stack sm">
                <span className="row small"><span className="muted settings-w120">ACS URL</span><KeyField value={ACS} /></span>
                <span className="row small"><span className="muted settings-w120">Entity ID</span><KeyField value={ENTITY} /></span>
              </div>
            </Field>
            <Field label="Sign-in URL"><Input value={sso.url} onChange={(e) => setSso({ ...sso, url: e.target.value })} placeholder="https://acme.okta.com/app/.../sso/saml" className="mono" /></Field>
            <Field label="Issuer"><Input value={sso.issuer} onChange={(e) => setSso({ ...sso, issuer: e.target.value })} placeholder="http://www.okta.com/exk..." className="mono" /></Field>
            <Field label="X.509 certificate"><Textarea value={sso.cert} onChange={(e) => setSso({ ...sso, cert: e.target.value })} placeholder="-----BEGIN CERTIFICATE-----" className="textarea mono" /></Field>
            <Field label="Allowed email domains" hint="Members with these domains sign in with SSO."><Input value={sso.domains} onChange={(e) => setSso({ ...sso, domains: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </SettingsPage>
  )
}
