// Small shared pieces for super admin pages (any admin page may import these).
//   OrgName, StatusChip, Badge, STATUS, fmt, ConfirmModal, useOrgs, BarChart, Meter, Health
// Built on the design system classes (.vela-badge, .vela-progress, .ez-row-title, .ez-meta, Geist Mono for numbers).
import { useState, useSyncExternalStore } from 'react'
import { Modal, Button, Field, Textarea, cx } from '../../components/ui'
import { ORGS } from './data'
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

/* Live org list shared by admin pages in this tab (status changes made on one page show on the others). */
let orgState = ORGS.map((o) => ({ ...o }))
const orgSubs = new Set()
export function useOrgs() {
  const orgs = useSyncExternalStore((s) => { orgSubs.add(s); return () => orgSubs.delete(s) }, () => orgState)
  const update = (id, patch) => { orgState = orgState.map((o) => (o.id === id ? { ...o, ...(typeof patch === 'function' ? patch(o) : patch) } : o)); orgSubs.forEach((s) => s()) }
  return [orgs, update]
}

/**
 * Confirm modal. reason: require a written reason (logged to the audit log).
 * children: extra fields. onConfirm(reason) runs when confirmed.
 */
export function ConfirmModal({ open, onClose, title, body, children, confirmLabel = 'Confirm', danger, reason = true, reasonLabel = 'Reason (saved to the audit log)', reasonPlaceholder, onConfirm, disabled }) {
  const [text, setText] = useState('')
  if (!open) return null
  const close = () => { setText(''); onClose() }
  return (
    <Modal open onClose={close} title={title} width={500}
      footer={<>
        <Button onClick={close}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'}
          disabled={disabled || (reason && text.trim().length < 4)} onClick={() => { onConfirm(text.trim()); setText('') }}>{confirmLabel}</Button>
      </>}>
      <div className="adm-kit-stack">
        {body && <div className="adm-kit-body">{body}</div>}
        {children}
        {reason && (
          <Field label={reasonLabel}>
            <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={reasonPlaceholder ?? 'For example: ticket #4821, owner asked for help with WhatsApp setup'} style={{ minHeight: 72 }} />
          </Field>
        )}
      </div>
    </Modal>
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
