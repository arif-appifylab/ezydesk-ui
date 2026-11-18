import './staff.css'
import { useState } from 'react'
import { UserPlus, MoreHorizontal, ShieldCheck, ShieldAlert, Lock, Eye, Mail } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, Panel, Table, Input, Field, Modal, Menu, MenuItem, Textarea,
} from '../../../../components/ui'
import { STAFF, STAFF_ME, ORGS, orgById } from '../../data'
import { useToast, Confirm, SaveBar, useForm, Toggle, SelectV } from '../support/kit'

const ROLES = ['Owner', 'Platform lead', 'Support engineer', 'Trust & safety', 'Customer success', 'Read-only']
const EXTRA = {
  'Nadia Karim': { twofa: 'Security key', last: 'Now', since: 'Jan 2025' },
  'Tom Becker': { twofa: 'Authenticator app', last: '4 min ago', since: 'Apr 2025' },
  'Farhan Hossain': { twofa: 'Security key', last: '1 hour ago', since: 'Aug 2025' },
  'Lina Haque': { twofa: 'Off', last: 'Yesterday', since: 'Oct 2026' },
  'Arif Rahman': { twofa: 'Security key', last: '2 days ago', since: 'Founder' },
}

function Members() {
  const [rows, setRows] = useState([
    ...STAFF.map((s) => ({ ...s, ...EXTRA[s.name], status: 'active' })),
    { name: 'Omar Siddiqui', email: 'omar@ezydesk.app', role: 'Support engineer', twofa: 'Off', last: 'Invite sent 15 Nov', since: '', status: 'invited' },
  ])
  const [inviting, setInviting] = useState(false)
  const [inv, setInv] = useState({ email: '', role: 'Support engineer' })
  const [roleFor, setRoleFor] = useState(null)
  const [newRole, setNewRole] = useState('')
  const [deact, setDeact] = useState(null)
  const [toast, toastNode] = useToast()
  const patch = (email, p) => setRows((rs) => rs.map((r) => (r.email === email ? { ...r, ...p } : r)))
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
              {r.status !== 'deactivated' && <MenuItem onClick={() => { setRoleFor(r.email); setNewRole(r.role) }}>Change role</MenuItem>}
              {r.status === 'active' && r.twofa !== 'Off' && <MenuItem onClick={() => { patch(r.email, { twofa: 'Off' }); toast(`2FA reset for ${r.name}; they set it up at next sign-in`) }}>Reset two-factor</MenuItem>}
              {r.status === 'active' && r.twofa === 'Off' && <MenuItem onClick={() => toast(`Reminder sent to ${r.name} to set up 2FA`)}>Remind to set up 2FA</MenuItem>}
              {r.status === 'deactivated'
                ? <MenuItem onClick={() => { patch(r.email, { status: 'active' }); toast(`${r.name} reactivated`) }}>Reactivate</MenuItem>
                : <MenuItem onClick={() => setDeact(r.email)}>{r.status === 'invited' ? 'Revoke invite' : 'Deactivate'}</MenuItem>}
            </Menu>
          ) },
        ]} />
      </Panel>

      <Modal open={inviting} onClose={() => setInviting(false)} title="Invite staff member" width={440}
        footer={<><Button onClick={() => setInviting(false)}>Cancel</Button><Button variant="primary" disabled={!/^[^@\s]+@ezydesk\.app$/.test(inv.email)} onClick={() => {
          const name = inv.email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
          setRows([...rows, { name, email: inv.email, role: inv.role, twofa: 'Off', last: 'Invite sent just now', status: 'invited' }])
          setInviting(false); setInv({ email: '', role: 'Support engineer' }); toast(`Invite sent to ${inv.email}`)
        }}>Send invite</Button></>}>
        <div className="stack">
          <Field label="Work email" hint="Only @ezydesk.app addresses can be staff."><Input value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value.trim() })} placeholder="name@ezydesk.app" /></Field>
          <Field label="Role"><SelectV value={inv.role} onChange={(v) => setInv({ ...inv, role: v })} options={ROLES.filter((r) => r !== 'Owner')} /></Field>
          <p className="xs muted">They must set up two-factor before they can open the admin. Invites expire after 72 hours.</p>
        </div>
      </Modal>
      <Modal open={!!roleTarget} onClose={() => setRoleFor(null)} title={`Change role for ${roleTarget?.name}`} width={420}
        footer={<><Button onClick={() => setRoleFor(null)}>Cancel</Button><Button variant="primary" disabled={newRole === roleTarget?.role || (roleTarget?.role === 'Owner' && owners <= 1)} onClick={() => { patch(roleTarget.email, { role: newRole }); toast(`${roleTarget.name} is now ${newRole}; logged in audit`); setRoleFor(null) }}>Save role</Button></>}>
        <div className="stack">
          <Field label="Role"><SelectV value={newRole} onChange={setNewRole} options={ROLES} /></Field>
          {roleTarget?.role === 'Owner' && owners <= 1 && <p className="small" style={{ color: 'var(--bad)' }}>This is the only Owner. Make someone else Owner first.</p>}
          <p className="xs muted">See Roles & permissions for what each role can do.</p>
        </div>
      </Modal>
      <Confirm open={!!deTarget} onClose={() => setDeact(null)} danger confirmLabel={deTarget?.status === 'invited' ? 'Revoke invite' : 'Deactivate'}
        title={deTarget?.status === 'invited' ? `Revoke invite for ${deTarget?.email}?` : `Deactivate ${deTarget?.name}?`}
        onConfirm={() => {
          if (deTarget.status === 'invited') setRows(rows.filter((r) => r.email !== deTarget.email))
          else patch(deTarget.email, { status: 'deactivated', last: 'Deactivated just now' })
          toast(deTarget.status === 'invited' ? 'Invite revoked' : `${deTarget.name} deactivated; sessions ended`); setDeact(null)
        }}>
        <p className="small">{deTarget?.status === 'invited' ? 'The invite link stops working.' : 'All their sessions end now and any active impersonation is closed. Their past actions stay in the audit log.'}</p>
      </Confirm>
      {toastNode}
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

function Roles() {
  const m = useForm(Object.fromEntries(ROLES.map((r) => [r, GRANT[r]])))
  const pol = useForm({ reason: true, notify: true, maxLen: '60 minutes', readOnly: true })
  const [preview, setPreview] = useState(false)
  const [imp, setImp] = useState({ org: 'acme', reason: '', ticket: '' })
  const [toast, toastNode] = useToast()
  const toggle = (role, p) => m.set(role, m.v[role].includes(p) ? m.v[role].filter((x) => x !== p) : [...m.v[role], p])
  const counts = Object.fromEntries(ROLES.map((r) => [r, STAFF.filter((s) => s.role === r).length]))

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
      <div style={{ height: 14 }} />
      <Panel title="Impersonation policy" pad={false} actions={<Button size="sm" icon={Eye} onClick={() => setPreview(true)}>Preview prompt</Button>}>
        <div className="adm-support-setrow"><div><b>Require a reason</b><small>Staff pick an org and write why before the session starts.</small></div><span className="row small muted"><Lock style={{ width: 14 }} />Always on</span></div>
        <div className="adm-support-setrow"><div><b>Log every session</b><small>Start, end, pages opened and actions taken go to the audit log.</small></div><span className="row small muted"><Lock style={{ width: 14 }} />Always on</span></div>
        <div className="adm-support-setrow"><div><b>Show in the org's own audit log</b><small>Org admins see who from EzyDesk signed in and why.</small></div><Toggle on={pol.v.notify} onChange={(v) => pol.set('notify', v)} label="Show to org" /></div>
        <div className="adm-support-setrow"><div><b>Read-only by default</b><small>Staff must switch to edit mode, which is logged separately.</small></div><Toggle on={pol.v.readOnly} onChange={(v) => pol.set('readOnly', v)} label="Read-only default" /></div>
        <div className="adm-support-setrow"><div><b>Maximum session length</b><small>Sessions end automatically after this.</small></div><SelectV value={pol.v.maxLen} onChange={(v) => pol.set('maxLen', v)} options={['15 minutes', '30 minutes', '60 minutes', '2 hours']} /></div>
      </Panel>
      <SaveBar dirty={m.dirty || pol.dirty} onReset={() => { m.reset(); pol.reset() }} onSave={() => { m.save(); pol.save(); toast('Permissions saved; changes logged to audit') }} />

      <Modal open={preview} onClose={() => setPreview(false)} title="Start impersonation" width={460}
        footer={<><Button onClick={() => setPreview(false)}>Cancel</Button><Button variant="primary" icon={Eye} disabled={imp.reason.trim().length < 10} onClick={() => { setPreview(false); toast(`Preview only: session for ${orgById(imp.org).name} would be logged with your reason`); setImp({ org: 'acme', reason: '', ticket: '' }) }}>Start session</Button></>}>
        <div className="stack">
          <p className="small muted">This is what staff see before signing in as an org member. Sessions are {pol.v.readOnly ? 'read-only' : 'editable'} and end after {pol.v.maxLen}.</p>
          <Field label="Organization"><SelectV value={imp.org} onChange={(v) => setImp({ ...imp, org: v })} options={ORGS.filter((o) => o.status !== 'suspended').map((o) => ({ value: o.id, label: o.name }))} /></Field>
          <Field label="Reason" hint="At least 10 characters. Visible to the org's admins."><Textarea value={imp.reason} onChange={(e) => setImp({ ...imp, reason: e.target.value })} placeholder="Reproducing the widget issue from S-2284" style={{ minHeight: 70 }} /></Field>
          <Field label="Support request (optional)"><Input value={imp.ticket} onChange={(e) => setImp({ ...imp, ticket: e.target.value })} placeholder="S-2284" /></Field>
        </div>
      </Modal>
      {toastNode}
    </>
  )
}

export default function StaffPage({ page }) {
  if (page === 'roles') return <Roles />
  return <Members />
}
