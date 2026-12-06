// Small shared pieces for super admin pages (any admin page may import these).
//   OrgName, OrgLink, StatusChip, Badge, STATUS, fmt, ConfirmModal, ImpersonateDialog, useOrgs, BarChart, Meter, Health
// One pattern each, used on every admin page:
//   toast        -> toast / toastUndo from './Shell' (the app toast, .ez-toast bottom left)
//   dialog       -> <ConfirmModal> below (reason field on by default; reason={false} for a plain confirm; confirmText for type-to-confirm)
//   org name     -> <OrgLink id="acme" /> (links to the org page) or <OrgName org={o} /> inside a row that is already a link
//   impersonate  -> <ImpersonateDialog org={o} onClose={...} /> (asks the owner for access when none is granted)
// Built on the design system classes (.vela-badge, .vela-progress, .ez-row-title, .ez-meta, Geist Mono for numbers).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Modal, Button, Field, Textarea, Input, cx } from '../../components/ui'
import { useOrgs, findOrg, useImpPolicy, useSupportAccess, accessStateOf, requestSupportAccess } from './store'
import { useImpersonation, toast } from './Shell'
import './admin-kit.css'

export const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString('en-US'))
export const initials = (n) => n.split(/\s+/).filter((w) => /^[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export const STATUS = {
  active: { label: 'Active', tone: 'ok' },
  trial: { label: 'Trial', tone: 'info' },
  'at-risk': { label: 'At risk', tone: 'warn' },
  suspended: { label: 'Suspended', tone: 'bad' },
  deletion: { label: 'Pending deletion', tone: 'bad' },
}
const BADGE = { ok: 'success', info: 'info', warn: 'warning', bad: 'danger', acc: 'primary' }
/** Badge on the design system (.vela-badge). tone: ok | info | warn | bad | acc | (neutral) */
export const Badge = ({ tone, children, className }) => <span className={cx('vela-badge', `vela-badge--${BADGE[tone] ?? 'neutral'}`, className)}>{children}</span>
export const StatusChip = ({ status }) => <Badge tone={STATUS[status]?.tone}>{STATUS[status]?.label ?? status}</Badge>

/** Thin progress bar (.vela-progress). tone: ok | warn | bad */
const Bar = ({ value, tone }) => (
  <div className={cx('vela-progress', tone === 'bad' && 'vela-progress--danger', tone === 'ok' && 'vela-progress--success', tone === 'warn' && 'adm-kit-progress--warn')}>
    <div className="vela-progress__bar" style={{ width: `${value}%` }} />
  </div>
)

export function OrgName({ org, sub, size }) {
  return (
    <span className="adm-kit-org">
      <span className={cx('adm-org-logo', size)} aria-hidden="true">{initials(org.name)}</span>
      <span className="adm-kit-org-text"><span className="ez-row-title">{org.name}</span>{sub !== false && <span className="ez-meta">{sub ?? org.domain}</span>}</span>
    </span>
  )
}

/** Select with value/label options on the design-system control. options: ['a'] or [{ value, label }]. onChange(value). */
export const SelectV = ({ value, onChange, options, className, ...rest }) => (
  <select className={cx('vela-input', 'ez-kit-control', 'ez-kit-select', 'select', className)} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
    {options.map((o) => (typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
  </select>
)

/** Org name that opens the organization. Pass id or org. Use it wherever an org is named outside the Organizations list. */
export function OrgLink({ id, org, sub = false, size = 'sm' }) {
  const [orgs] = useOrgs()
  const o = orgs.find((x) => x.id === (id ?? org?.id)) ?? org ?? findOrg(id)
  if (!o) return <span className="ez-row-title">{id}</span>
  return <Link className="adm-kit-orglink" to={`/orgs/all?org=${o.id}`} onClick={(e) => e.stopPropagation()} title={`Open ${o.name}`}><OrgName org={o} sub={sub} size={size} /></Link>
}

/* Live org list shared by every admin page (store.js). */
export { useOrgs }

/**
 * The one confirm dialog of the admin. reason: require a written reason (saved to the audit log), on by default.
 * confirmText: the user must type this text. children: extra fields. onConfirm(reason) runs when confirmed; the caller closes the dialog.
 */
export function ConfirmModal({ open, onClose, title, body, children, confirmLabel = 'Confirm', danger, reason = true, reasonLabel = 'Reason (saved to the audit log)', reasonPlaceholder, confirmText, onConfirm, disabled }) {
  const [text, setText] = useState('')
  const [typed, setTyped] = useState('')
  useEffect(() => { if (open) { setText(''); setTyped('') } }, [open])
  if (!open) return null
  const blocked = disabled || (reason && text.trim().length < 4) || (confirmText && typed.trim() !== confirmText)
  return (
    <Modal open onClose={onClose} title={title} width={500}
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} disabled={!!blocked} onClick={() => onConfirm?.(text.trim())}>{confirmLabel}</Button>
      </>}>
      <div className="adm-kit-stack">
        {body && <div className="adm-kit-body">{body}</div>}
        {children}
        {reason && (
          <Field label={reasonLabel}>
            <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={reasonPlaceholder ?? 'For example: support request S-2291, owner asked for help with WhatsApp setup'} style={{ minHeight: 72 }} />
          </Field>
        )}
        {confirmText && <Field label={<>Type <b>{confirmText}</b> to confirm</>}><Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={confirmText} /></Field>}
      </div>
    </Modal>
  )
}

/**
 * The one impersonation prompt (Organizations, Org support, Staff policy preview). It follows the policy set in
 * Staff & roles: the organization must have granted EzyDesk support access (unless it is suspended or pending
 * deletion, which allows a read-only review), a ticket reference and a reason are required, read-only unless the
 * policy allows editing, never longer than the maximum length. Without a grant it asks the owner for access instead.
 * onStarted(session) runs after the session starts.
 */
export function ImpersonateDialog({ org, onClose, onStarted, reasonHint, ticketHint }) {
  const policy = useImpPolicy()
  const access = useSupportAccess()
  const { start } = useImpersonation()
  const [len, setLen] = useState('')
  const [mode0, setAccess] = useState('')
  const [ticket, setTicket] = useState('')
  useEffect(() => { setLen(''); setAccess(''); setTicket(ticketHint ?? '') }, [org?.id, ticketHint])
  if (!org) return null
  const state = accessStateOf(org, access, policy)
  const grant = access.grants[org.id]
  const ticketField = <Field label="Ticket or support request" hint="Saved with the session, for example S-2291"><Input value={ticket} onChange={(e) => setTicket(e.target.value)} placeholder="S-2291" /></Field>
  if (state === 'none' || state === 'requested') {
    const req = access.requests[org.id]
    return (
      <ConfirmModal open onClose={onClose} title={`Request access to ${org.name}`} confirmLabel={req ? 'Send reminder' : 'Request access'} disabled={ticket.trim().length < 3}
        reasonLabel="Reason (sent to the owner and saved to the audit log)" reasonPlaceholder={reasonHint ?? 'For example: reproducing the WhatsApp delay you reported'}
        body={<>{org.name} has not granted EzyDesk support access. We email <b>{org.owner}</b> and the workspace admins; they can allow access for a set time in their dashboard (Settings, Security). You can start a session once they do.{req && <> Already requested by {req.by}, {req.when.replace('Today ', 'today ')}.</>}</>}
        onConfirm={(reason) => { requestSupportAccess(org.id, ticket.trim(), reason); toast(`Access requested from ${org.owner}`); onClose() }}>
        {ticketField}
      </ConfirmModal>
    )
  }
  const lengths = [15, 30, 60, 120].filter((m) => m <= policy.maxMinutes)
  const minutes = Number(len) || Math.min(30, policy.maxMinutes)
  const review = state === 'review'
  const mode = review ? 'Read-only' : mode0 || 'Read-only'
  return (
    <ConfirmModal open onClose={onClose} title={`Impersonate ${org.name}`} confirmLabel="Start session" disabled={ticket.trim().length < 3}
      reasonPlaceholder={reasonHint ?? 'For example: reproducing the WhatsApp delay'}
      body={<>You will see EzyDesk as <b>{org.owner}</b> (owner) sees it. The session ends by itself after the chosen time; start and end go to the impersonation log and the audit log.{' '}
        {review ? <>This organization is {org.status === 'suspended' ? 'suspended' : 'pending deletion'}, so you can open it read-only for a trust and safety review without a grant.</>
          : grant ? <>Support access granted by {grant.by} until <b>{grant.until}</b>.</> : null}</>}
      onConfirm={(reason) => {
        const session = start(org, { reason, ticket: ticket.trim(), minutes, access: mode, notify: policy.notify, basis: review ? 'trust and safety review' : grant ? `granted by ${grant.by}` : 'policy allows' })
        toast(`${mode} session started for ${org.name}. It ends in ${minutes} minutes.`)
        onClose(); onStarted?.(session)
      }}>
      {ticketField}
      <div className="grid g2">
        <Field label="Session length" hint={`Policy maximum: ${policy.maxMinutes} minutes`}>
          <SelectV value={String(minutes)} onChange={setLen} options={lengths.map((m) => ({ value: String(m), label: m === 120 ? '2 hours' : `${m} minutes` }))} />
        </Field>
        <Field label="Access" hint={review ? 'Read-only for a review' : policy.readOnly ? 'Read-only is the default. Edit access is logged separately.' : undefined}>
          <SelectV value={mode} onChange={setAccess} disabled={review} options={review ? ['Read-only'] : ['Read-only', 'Read and write']} />
        </Field>
      </div>
      <p className="ez-meta">{policy.notify ? `${org.owner} is emailed that EzyDesk support opened the workspace, with your reason.` : 'The owner is not notified (policy in Staff & roles).'}</p>
    </ConfirmModal>
  )
}

/** Simple single-series column chart. data: [{ label, value }]. Hover shows the value. */
export function BarChart({ data, height = 140, format = fmt, unit = '', highlightLast }) {
  const max = Math.max(...data.map((d) => d.value)) || 1
  const [hover, setHover] = useState(null)
  return (
    <div className="adm-kit-bars" style={{ height }} role="img" aria-label={`${data[0]?.label} to ${data.at(-1)?.label}: ${data.map((d) => `${d.label} ${format(d.value)}${unit}`).join(', ')}`}>
      <div className="adm-kit-bars-grid" aria-hidden="true"><span>{format(max)}</span><span>{format(Math.round(max / 2))}</span><span>0</span></div>
      <div className="adm-kit-bars-plot">
        {data.map((d, i) => (
          <div key={d.label} className={cx('adm-kit-bar', (hover === i || (highlightLast && i === data.length - 1)) && 'on')} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {hover === i && <div className="adm-kit-tip"><b>{format(d.value)}{unit}</b><span>{d.label}</span></div>}
            <span style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }} />
            <small>{d.label}</small>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Usage meter: used of limit with warning tones at 80% and 100%. */
export function Meter({ used, limit, unit = '', compact }) {
  const unlimited = limit == null
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / limit) * 100))
  const tone = unlimited ? undefined : pct >= 100 ? 'bad' : pct >= 80 ? 'warn' : undefined
  return (
    <div className={cx('adm-kit-meter', compact && 'compact')}>
      <div className="adm-kit-meter-row">
        <span><span className="ez-mono">{fmt(used)}{unit}</span> <span className="adm-kit-muted">of {unlimited ? 'unlimited' : <span className="ez-mono">{fmt(limit)}{unit}</span>}</span></span>
        {!unlimited && <span className={cx('adm-kit-pct', tone)}>{pct}%</span>}
      </div>
      <Bar value={unlimited ? 4 : pct} tone={tone} />
    </div>
  )
}

/** Health score 0–100 as a short bar with the number. */
export const Health = ({ value }) => (
  <span className="adm-kit-health" title={`Health score ${value}`}><Bar value={value} tone={value < 50 ? 'bad' : value < 75 ? 'warn' : 'ok'} /><b>{value}</b></span>
)
