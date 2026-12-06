// Small helpers shared by the trust & ops / support pages (support, security, health, staff, audit, config).
// Toast, confirm dialog, org name and select all come from the admin kit, so these pages look and behave like the rest.
import './kit.css'
import { useState } from 'react'
import { Button } from '../../../../components/ui'
import { ConfirmModal, OrgLink, SelectV as KitSelect } from '../../admin-kit'
import { toast } from '../../Shell'

/** Kept for older call sites: const [toast] = useToast(). It is the one app toast. */
export function useToast() { return [toast, null] }

/** Org name that links to the organization page. */
export function OrgTag({ id, name, sub, lg }) {
  if (!id) return <span className="ez-row-title">{name}</span>
  return <OrgLink id={id} sub={sub ?? false} size={lg ? undefined : 'sm'} />
}

/** The admin confirm dialog (admin-kit ConfirmModal). reason: ask for a reason; confirmText: type-to-confirm. */
export function Confirm({ open, title, children, confirmLabel = 'Confirm', danger, reason = false, reasonLabel, confirmText, onConfirm, onClose }) {
  return (
    <ConfirmModal open={!!open} onClose={onClose} title={title} confirmLabel={confirmLabel} danger={danger} reason={!!reason}
      reasonLabel={reasonLabel ? `${reasonLabel} (saved to the audit log)` : undefined} confirmText={confirmText} onConfirm={(r) => onConfirm?.(r)}>
      {children}
    </ConfirmModal>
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

/** Controlled switch bound to a value. */
export function Toggle({ on, onChange, label }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={on ? 'switch on' : 'switch'} onClick={() => onChange(!on)} />
}

export const SelectV = KitSelect

export const fmt = (n) => n.toLocaleString('en-US')
