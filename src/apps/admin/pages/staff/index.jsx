import './staff.css'
import { useState } from 'react'
import { UserPlus, MoreHorizontal, ShieldCheck, ShieldAlert, Lock, Mail, CircleCheck } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Table, Input, Field, Modal, Menu, MenuItem, Tabs, Empty,
} from '../../../../components/ui'
import { STAFF, STAFF_ME } from '../../data'
import { ConfirmModal, SelectV, OrgLink } from '../../admin-kit'
import { toast } from '../../Shell'
import { createStore, useStore } from '../../../../pages/settings/toast'
import { logAudit, impPolicyStore, useImpPolicy, useApprovals, decideApproval, cancelApproval, APPROVAL_KINDS } from '../../store'
import { SaveBar, useForm, Toggle } from '../support/kit'

const staffStore = createStore([
  ...STAFF.map((s) => ({ ...s, twofa: { 'Lina Haque': 'Off', 'Tom Becker': 'Authenticator app' }[s.name] ?? 'Security key', status: 'active' })),
  { name: 'Omar Siddiqui', email: 'omar@ezydesk.app', role: 'Support engineer', twofa: 'Off', last: 'Invite sent 15 Nov', since: '', status: 'invited' },
])

const ROLES = ['Owner', 'Platform lead', 'Support engineer', 'Trust & safety', 'Customer success', 'Read-only']
const EXTRA = {
  'Nadia Karim': { last: 'Now', since: 'Jan 2025' },
  'Tom Becker': { last: '4 min ago', since: 'Apr 2025' },
  'Farhan Hossain': { last: '1 hour ago', since: 'Aug 2025' },
  'Lina Haque': { last: 'Yesterday', since: 'Oct 2026' },
  'Arif Rahman': { last: '2 days ago', since: 'Founder' },
}

function Members() {
  const [stored, setRows] = useStore(staffStore)
  const rows = stored.map((r) => ({ ...EXTRA[r.name], ...r, twofa: r.twofa }))
  const [act, setAct] = useState(null) // { kind: 'reset2fa' | 'reactivate', email }
  const [inviting, setInviting] = useState(false)
  const [inv, setInv] = useState({ email: '', role: 'Support engineer' })
  const [roleFor, setRoleFor] = useState(null)
  const [newRole, setNewRole] = useState('')
  const [deact, setDeact] = useState(null)
  const patch = (email, p) => setRows((rs) => rs.map((r) => (r.email === email ? { ...r, ...p } : r)))
  const actTarget = rows.find((r) => r.email === act?.email)
  const roleTarget = rows.find((r) => r.email === roleFor)
  const deTarget = rows.find((r) => r.email === deact)
  const no2fa = rows.filter((r) => r.status === 'active' && r.twofa === 'Off')
  const owners = rows.filter((r) => r.role === 'Owner' && r.status === 'active').length

  return (
    <>
      <PageHeader title="Staff members" subtitle="People at EzyDesk who can open this admin"
        actions={<Button variant="primary" icon={UserPlus} onClick={() => setInviting(true)}>Invite staff</Button>} />
      {no2fa.length > 0 && (
        <div className="adm-staff-warn"><ShieldAlert /><span className="grow">{no2fa.map((r) => r.name).join(', ')} {no2fa.length > 1 ? 'have' : 'has'} not set up two-factor and will be blocked at next sign-in, because 2FA is required for staff.</span></div>
      )}
      <Panel pad={false}>
        <Table rows={rows.map((r) => ({ ...r, id: r.email }))} columns={[
          { key: 'name', label: 'Member', render: (r) => <span className="row"><Avatar name={r.name} size={28} /><span><span className="strong" style={{ display: 'block' }}>{r.name}{r.name === STAFF_ME.name && <span className="muted"> (you)</span>}</span><span className="xs muted">{r.email}</span></span></span> },
          { key: 'role', label: 'Role', render: (r) => <Chip tone={r.role === 'Owner' ? 'acc' : undefined}>{r.role}</Chip> },
          { key: 'twofa', label: 'Two-factor', render: (r) => r.twofa === 'Off' ? <Chip tone="bad">Not set up</Chip> : <span className="row small"><ShieldCheck className="adm-staff-ok" />{r.twofa}</span> },
          { key: 'last', label: 'Last active', render: (r) => <span className="muted">{r.last}</span> },
          { key: 'status', label: 'Status', render: (r) => <Chip tone={{ active: 'ok', invited: 'info', deactivated: undefined }[r.status]}>{r.status[0].toUpperCase() + r.status.slice(1)}</Chip> },
          { key: 'a', label: '', align: 'right', width: 50, render: (r) => r.name === STAFF_ME.name ? null : (
            <Menu align="right" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`Actions for ${r.name}`} />}>
              {r.status === 'invited' && <MenuItem icon={Mail} onClick={() => toast(`Invite re-sent to ${r.email}`)}>Resend invite</MenuItem>}
              {r.status !== 'deactivated' && <MenuItem onClick={() => { setRoleFor(r.email); setNewRole(r.role) }}>Change role…</MenuItem>}
              {r.status === 'active' && r.twofa !== 'Off' && <MenuItem onClick={() => setAct({ kind: 'reset2fa', email: r.email })}>Reset two-factor…</MenuItem>}
              {r.status === 'active' && r.twofa === 'Off' && <MenuItem onClick={() => toast(`Reminder sent to ${r.name} to set up 2FA`)}>Remind to set up 2FA</MenuItem>}
              {r.status === 'deactivated'
                ? <MenuItem onClick={() => setAct({ kind: 'reactivate', email: r.email })}>Reactivate…</MenuItem>
                : <MenuItem onClick={() => setDeact(r.email)}>{r.status === 'invited' ? 'Revoke invite' : 'Deactivate'}</MenuItem>}
            </Menu>
          ) },
        ]} />
      </Panel>

      <Modal open={inviting} onClose={() => setInviting(false)} title="Invite staff member" width={440}
        footer={<><Button onClick={() => setInviting(false)}>Cancel</Button><Button variant="primary" disabled={!/^[^@\s]+@ezydesk\.app$/.test(inv.email)} onClick={() => {
          const name = inv.email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
          setRows((rs) => [...rs, { name, email: inv.email, role: inv.role, twofa: 'Off', last: 'Invite sent today', status: 'invited' }])
          logAudit({ action: 'Staff invited', target: inv.email, after: { role: inv.role } })
          setInviting(false); setInv({ email: '', role: 'Support engineer' }); toast(`Invite sent to ${inv.email}`)
        }}>Send invite</Button></>}>
        <div className="stack">
          <Field label="Work email" hint="Only @ezydesk.app addresses can be staff."><Input value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value.trim() })} placeholder="name@ezydesk.app" /></Field>
          <Field label="Role"><SelectV value={inv.role} onChange={(v) => setInv({ ...inv, role: v })} options={ROLES.filter((r) => r !== 'Owner')} /></Field>
          <p className="xs muted">They must set up two-factor before they can open the admin. Invites expire after 72 hours.</p>
        </div>
      </Modal>
      <ConfirmModal open={!!roleTarget} onClose={() => setRoleFor(null)} title={`Change role for ${roleTarget?.name}`} confirmLabel="Save role"
        disabled={newRole === roleTarget?.role || (roleTarget?.role === 'Owner' && owners <= 1)}
        body={roleTarget?.role === 'Owner' && owners <= 1 ? 'This is the only Owner. Make someone else Owner first.' : 'See Roles & permissions for what each role can do.'}
        onConfirm={(reason) => { patch(roleTarget.email, { role: newRole }); logAudit({ action: 'Staff role changed', target: roleTarget.name, reason, before: { role: roleTarget.role }, after: { role: newRole } }); toast(`${roleTarget.name} is now ${newRole}`); setRoleFor(null) }}>
        <Field label="Role"><SelectV value={newRole} onChange={setNewRole} options={ROLES} /></Field>
      </ConfirmModal>
      <ConfirmModal open={act?.kind === 'reset2fa' && !!actTarget} onClose={() => setAct(null)} title={`Reset two-factor for ${actTarget?.name}`} confirmLabel="Reset two-factor"
        body="Their security key or authenticator is removed. They cannot open the admin until they set up two-factor again."
        onConfirm={(reason) => { patch(actTarget.email, { twofa: 'Off' }); logAudit({ action: '2FA reset', target: `${actTarget.name} (staff)`, reason, before: { twofa: actTarget.twofa }, after: { twofa: 'off' } }); toast(`2FA reset for ${actTarget.name}`); setAct(null) }} />
      <ConfirmModal open={act?.kind === 'reactivate' && !!actTarget} onClose={() => setAct(null)} title={`Reactivate ${actTarget?.name}`} confirmLabel="Reactivate"
        body={`${actTarget?.name} can open the admin again with the ${actTarget?.role} role.`}
        onConfirm={(reason) => { patch(actTarget.email, { status: 'active', last: 'Reactivated today' }); logAudit({ action: 'Staff reactivated', target: actTarget.name, reason, before: { status: 'deactivated' }, after: { status: 'active' } }); toast(`${actTarget.name} reactivated`); setAct(null) }} />
      <ConfirmModal open={!!deTarget} onClose={() => setDeact(null)} danger confirmLabel={deTarget?.status === 'invited' ? 'Revoke invite' : 'Deactivate'}
        title={deTarget?.status === 'invited' ? `Revoke invite for ${deTarget?.email}` : `Deactivate ${deTarget?.name}`}
        body={deTarget?.status === 'invited' ? 'The invite link stops working.' : 'All their sessions end now and any active impersonation is closed. Their past actions stay in the audit log.'}
        onConfirm={(reason) => {
          if (deTarget.status === 'invited') setRows((rs) => rs.filter((r) => r.email !== deTarget.email))
          else patch(deTarget.email, { status: 'deactivated', last: 'Deactivated today' })
          logAudit({ action: deTarget.status === 'invited' ? 'Staff invite revoked' : 'Staff deactivated', target: deTarget.name, reason })
          toast(deTarget.status === 'invited' ? 'Invite revoked' : `${deTarget.name} deactivated; sessions ended`); setDeact(null)
        }} />
    </>
  )
}

const PERMS = [
  { group: 'Organizations', items: [['view', 'View organizations and usage'], ['impersonate', 'Impersonate org members'], ['suspend', 'Suspend and reactivate orgs'], ['delete', 'Delete organizations']] },
  { group: 'Data', items: [['export', 'Run data exports'], ['erase', 'Confirm data deletion'], ['retention', 'Change retention defaults']] },
  { group: 'Platform', items: [['limits', 'Change limits and quotas'], ['flags', 'Edit feature flags'], ['gateways', 'Manage payment gateways'], ['channels', 'Manage channel providers'], ['comms', 'Send announcements and emails']] },
  { group: 'Support & safety', items: [['support', 'Reply in support inbox'], ['abuse', 'Act on abuse reports'], ['incidents', 'Declare and update incidents']] },
  { group: 'Admin', items: [['staff', 'Invite staff and change roles'], ['access', 'Edit IP and access rules'], ['audit', 'View audit log'], ['config', 'Edit platform settings']] },
]
const ALL = PERMS.flatMap((g) => g.items.map((i) => i[0]))
const GRANT = {
  Owner: ALL,
  'Platform lead': ALL.filter((p) => p !== 'delete'),
  'Support engineer': ['view', 'impersonate', 'export', 'support', 'incidents', 'audit', 'limits'],
  'Trust & safety': ['view', 'impersonate', 'suspend', 'export', 'erase', 'abuse', 'audit', 'access'],
  'Customer success': ['view', 'impersonate', 'support', 'comms', 'flags'],
  'Read-only': ['view', 'audit'],
}

const grantStore = createStore(Object.fromEntries(ROLES.map((r) => [r, GRANT[r]])))
const LEN = { 15: '15 minutes', 30: '30 minutes', 60: '60 minutes', 120: '2 hours' }
function Roles() {
  const [grants, setGrants] = useStore(grantStore)
  const [staff] = useStore(staffStore)
  const policy = useImpPolicy()
  const m = useForm(grants)
  const pol = useForm({ notify: policy.notify, maxLen: LEN[policy.maxMinutes], readOnly: policy.readOnly, requireGrant: policy.requireGrant })
  const [ask, setAsk] = useState(false)
  const toggle = (role, p) => m.set(role, m.v[role].includes(p) ? m.v[role].filter((x) => x !== p) : [...m.v[role], p])
  const counts = Object.fromEntries(ROLES.map((r) => [r, staff.filter((s) => s.role === r && s.status === 'active').length]))
  const save = (reason) => {
    const changedRoles = ROLES.filter((r) => JSON.stringify(m.v[r]) !== JSON.stringify(grants[r]))
    const minutes = Number(Object.keys(LEN).find((k) => LEN[k] === pol.v.maxLen))
    if (changedRoles.length) logAudit({ action: 'Role permissions changed', target: changedRoles.join(', '), reason, before: Object.fromEntries(changedRoles.map((r) => [r, `${grants[r].length} permissions`])), after: Object.fromEntries(changedRoles.map((r) => [r, `${m.v[r].length} permissions`])) })
    if (pol.dirty) logAudit({ action: 'Impersonation policy changed', target: 'Impersonation policy', reason, before: { customer_grant_required: String(policy.requireGrant), read_only_default: String(policy.readOnly), max_length: `${policy.maxMinutes} min`, email_owner: String(policy.notify) }, after: { customer_grant_required: String(pol.v.requireGrant), read_only_default: String(pol.v.readOnly), max_length: `${minutes} min`, email_owner: String(pol.v.notify) } })
    setGrants(m.v); impPolicyStore.set({ notify: pol.v.notify, readOnly: pol.v.readOnly, maxMinutes: minutes, requireGrant: pol.v.requireGrant })
    m.save(); pol.save(); setAsk(false); toast('Permissions saved')
  }

  return (
    <>
      <PageHeader title="Roles & permissions" subtitle="What each staff role can do. Owner always has every permission." />
      <Panel pad={false}>
        <div className="ez-table-scroll">
          <table className="ez-table adm-staff-matrix">
            <thead><tr><th>Permission</th>{ROLES.map((r) => <th key={r} style={{ textAlign: 'center' }}>{r}<div className="xs faint" style={{ fontWeight: 400 }}>{counts[r]} {counts[r] === 1 ? 'person' : 'people'}</div></th>)}</tr></thead>
            <tbody>
              {PERMS.map((g) => [
                <tr key={g.group} className="adm-staff-group"><td colSpan={ROLES.length + 1}>{g.group}</td></tr>,
                ...g.items.map(([id, label]) => (
                  <tr key={id}>
                    <td>{label}{id === 'impersonate' && <div className="xs muted">Reason required, always logged</div>}</td>
                    {ROLES.map((r) => (
                      <td key={r} style={{ textAlign: 'center' }}>
                        {r === 'Owner'
                          ? <span className="adm-staff-lock" title="Owner has every permission"><Lock /></span>
                          : <button role="checkbox" aria-checked={m.v[r].includes(id)} aria-label={`${r}: ${label}`} className={m.v[r].includes(id) ? 'check on' : 'check'} onClick={() => toggle(r, id)}>{m.v[r].includes(id) && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M20 6 9 17l-5-5" /></svg>}</button>}
                      </td>
                    ))}
                  </tr>
                )),
              ])}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Impersonation policy" pad={false} className="adm-staff-policy">
        <div className="adm-support-setrow"><div><b>Require customer-granted access</b><small>Staff can open an organization only while its admins allow EzyDesk support access (Settings, Security in their dashboard). Otherwise the prompt asks the owner for access. Suspended organizations can still be reviewed read-only.</small></div><Toggle on={pol.v.requireGrant} onChange={(v) => pol.set('requireGrant', v)} label="Require customer-granted access" /></div>
        <div className="adm-support-setrow"><div><b>Require a ticket and a reason</b><small>The impersonation prompt asks for the support request and why before the session starts.</small></div><span className="row small muted"><Lock size={14} aria-hidden="true" />Always on</span></div>
        <div className="adm-support-setrow"><div><b>Log every session</b><small>Start and end go to the impersonation log and the platform audit log.</small></div><span className="row small muted"><Lock size={14} aria-hidden="true" />Always on</span></div>
        <div className="adm-support-setrow"><div><b>Email the owner</b><small>The organization owner gets an email with who from EzyDesk opened the workspace and why.</small></div><Toggle on={pol.v.notify} onChange={(v) => pol.set('notify', v)} label="Email the owner" /></div>
        <div className="adm-support-setrow"><div><b>Read-only by default</b><small>Staff must pick edit access in the prompt; it is logged with the session.</small></div><Toggle on={pol.v.readOnly} onChange={(v) => pol.set('readOnly', v)} label="Read-only default" /></div>
        <div className="adm-support-setrow"><div><b>Maximum session length</b><small>Sessions end automatically after this.</small></div><SelectV value={pol.v.maxLen} onChange={(v) => pol.set('maxLen', v)} options={['15 minutes', '30 minutes', '60 minutes', '2 hours']} /></div>
      </Panel>
      <SaveBar dirty={m.dirty || pol.dirty} onReset={() => { m.reset(); pol.reset() }} onSave={() => setAsk(true)} />
      <ConfirmModal open={ask} onClose={() => setAsk(false)} title="Save roles and policy" confirmLabel="Save changes"
        body="Changes apply to every staff member at their next action." onConfirm={save} />

    </>
  )
}

/* ---------------- approvals (second person for the riskiest actions) ---------------- */
const AP_STATUS = { pending: ['Waiting', 'warn'], approved: ['Approved', 'ok'], rejected: ['Rejected', 'bad'], cancelled: ['Cancelled', undefined] }
function Approvals() {
  const list = useApprovals()
  const [view, setView] = useState('pending')
  const [decide, setDecide] = useState(null) // { id, approve }
  const rows = list.filter((a) => (view === 'pending' ? a.status === 'pending' : a.status !== 'pending'))
  const cur = list.find((a) => a.id === decide?.id)
  return (
    <>
      <PageHeader title="Approvals" subtitle="The riskiest actions need a second staff member: scheduling an organization's deletion, confirming a data deletion, plan limits, retention defaults and rollout changes on feature flags. You cannot approve your own request." />
      <Panel pad={false}>
        <div className="adm-support-toolbar"><Tabs value={view} onChange={setView} items={[{ id: 'pending', label: 'Waiting' }, { id: 'done', label: 'Decided' }]} /></div>
        {rows.length === 0 ? <Empty icon={CircleCheck} title={view === 'pending' ? 'Nothing waiting' : 'No decisions yet'}>{view === 'pending' ? 'Requests from other staff show here.' : 'Approved and rejected requests show here.'}</Empty> : (
          <div className="adm-staff-approvals">
            {rows.map((a) => {
              const mine = a.by === STAFF_ME.name
              return (
                <div key={a.id} className="adm-staff-approval">
                  <div className="row wrap">
                    <span className="ez-table__id">{a.id}</span><b className="strong grow">{a.title}</b>
                    <Chip tone={AP_STATUS[a.status][1]}>{AP_STATUS[a.status][0]}</Chip>
                  </div>
                  <div className="row wrap small muted"><Avatar name={a.by} size={20} /><span>{mine ? 'You' : a.by} · {a.when} · {APPROVAL_KINDS[a.kind]}</span>{a.org && <OrgLink id={a.org} />}</div>
                  {a.changes.length > 0 && <ul className="adm-staff-changes">{a.changes.map((c) => <li key={c}>{c}</li>)}</ul>}
                  {a.reason && <div className="small"><span className="muted">Reason: </span>{a.reason}</div>}
                  {a.status !== 'pending' && a.decidedBy && <div className="small muted">{AP_STATUS[a.status][0]} by {a.decidedBy} · {a.decidedAt}{a.note ? ` · ${a.note}` : ''}</div>}
                  {a.status === 'pending' && (
                    <div className="row">
                      {mine ? <><span className="small muted grow">Waiting for another staff member</span><Button size="sm" variant="ghost" onClick={() => { cancelApproval(a.id); toast('Request cancelled') }}>Cancel request</Button></>
                        : <><span className="grow" /><Button size="sm" variant="ghost" onClick={() => setDecide({ id: a.id, approve: false })}>Reject</Button><Button size="sm" onClick={() => setDecide({ id: a.id, approve: true })}>Approve</Button></>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Panel>
      <ConfirmModal open={!!cur} onClose={() => setDecide(null)} danger={decide?.approve && (cur?.kind === 'deletion' || cur?.kind === 'data-delete')}
        title={cur ? `${decide.approve ? 'Approve' : 'Reject'} ${cur.id}` : ''} confirmLabel={decide?.approve ? 'Approve and apply' : 'Reject request'}
        reasonLabel={decide?.approve ? 'Note (saved to the audit log)' : 'Why not? (sent to the requester and saved to the audit log)'}
        reasonPlaceholder={decide?.approve ? 'For example: checked the details with the requester' : 'For example: wait until the incident is closed'}
        body={cur && <>{cur.title}. {decide.approve ? 'It is applied as soon as you approve.' : `${cur.by} is told it was rejected.`}</>}
        onConfirm={(note) => { const ok = decideApproval(cur.id, decide.approve, note); toast(ok ? (decide.approve ? `${cur.id} approved and applied` : `${cur.id} rejected`) : 'You cannot approve your own request'); setDecide(null) }} />
    </>
  )
}

export default function StaffPage({ page }) {
  if (page === 'approvals') return <Approvals />
  if (page === 'roles') return <Roles />
  return <Members />
}
