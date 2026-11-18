// Small helpers shared by the trust & ops / support pages (support, security, health, staff, audit, config).
import './kit.css'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal, Button, Field, Textarea } from '../../../../components/ui'
import { orgById } from '../../data'

export function useToast() {
  const [msg, setMsg] = useState(null)
  const t = useRef()
  useEffect(() => () => clearTimeout(t.current), [])
  const toast = useCallback((m) => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(null), 2800) }, [])
  const node = msg ? <div className="adm-support-toast" role="status">{msg}</div> : null
  return [toast, node]
}

const initials = (n = '') => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export function OrgTag({ id, name, sub, lg }) {
  const o = id ? orgById(id) : null
  const label = name ?? o?.name ?? id
  return (
    <span className="adm-support-org">
      <span className={lg ? 'adm-support-logo lg' : 'adm-support-logo'}>{initials(label)}</span>
      <span className="grow" style={{ minWidth: 0 }}>
        <span className="truncate" style={{ display: 'block' }}>{label}</span>
        {sub && <span className="muted xs truncate" style={{ display: 'block' }}>{sub}</span>}
      </span>
    </span>
  )
}

/** Confirm modal. reason: show a required reason textarea; confirmText: type-to-confirm string */
export function Confirm({ open, title, children, confirmLabel = 'Confirm', danger, reason, reasonLabel = 'Reason', confirmText, onConfirm, onClose }) {
  const [r, setR] = useState('')
  const [typed, setTyped] = useState('')
  useEffect(() => { if (open) { setR(''); setTyped('') } }, [open])
  const ok = (!reason || r.trim().length > 2) && (!confirmText || typed === confirmText)
  return (
    <Modal open={open} onClose={onClose} title={title} width={460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} disabled={!ok} onClick={() => onConfirm?.(r.trim())}>{confirmLabel}</Button></>}>
      <div className="stack">
        {children}
        {reason && <Field label={reasonLabel} hint="Saved to the platform audit log."><Textarea value={r} onChange={(e) => setR(e.target.value)} placeholder="Why are you doing this?" style={{ minHeight: 70 }} /></Field>}
        {confirmText && <Field label={<>Type <b className="mono">{confirmText}</b> to confirm</>}><input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} /></Field>}
      </div>
    </Modal>
  )
}

/** Sticky save bar shown when a settings form is dirty */
export function SaveBar({ dirty, onSave, onReset }) {
  if (!dirty) return null
  return (
    <div className="adm-support-savebar">
      <span className="grow">You have unsaved changes</span>
      <Button size="sm" onClick={onReset}>Discard</Button>
      <Button size="sm" variant="primary" onClick={onSave}>Save changes</Button>
    </div>
  )
}

/** Simple form state with dirty tracking */
export function useForm(initial) {
  const [saved, setSaved] = useState(initial)
  const [v, setV] = useState(initial)
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }))
  const dirty = JSON.stringify(v) !== JSON.stringify(saved)
  return { v, set, setV, dirty, save: () => setSaved(v), reset: () => setV(saved) }
}

/** Uncontrolled-safe switch bound to a value (ui Switch keeps its own state; key forces resync) */
export function Toggle({ on, onChange, label }) {
  return <button role="switch" aria-checked={on} aria-label={label} className={on ? 'switch on' : 'switch'} onClick={() => onChange(!on)} />
}

export const SelectV = ({ value, onChange, options, style }) => (
  <select className="select" value={value} onChange={(e) => onChange(e.target.value)} style={style}>
    {options.map((o) => (typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
  </select>
)

export const fmt = (n) => n.toLocaleString('en-US')
