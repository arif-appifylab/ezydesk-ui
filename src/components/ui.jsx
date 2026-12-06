// Shared UI kit, built on the EzyDesk design system (src/styles/ezydesk.css, rules in DESIGN.md).
// Pages import from here; kit-only glue styles live in src/styles/base.css.
// Some elements also carry an old class name (panel, input, select, popover, menu-item…) so page CSS that
// targets them keeps working; the look comes from the vela-* / ez-* classes.
import { cloneElement, isValidElement, useEffect, useRef, useState } from 'react'
import { Check, X, Inbox, Info, CircleCheck, TriangleAlert, CircleAlert } from 'lucide-react'

const cx = (...a) => a.filter(Boolean).join(' ')
export { cx }

const SW = 1.8 // lucide stroke width everywhere
const icon = (Icon, props) => (Icon ? <Icon strokeWidth={SW} aria-hidden="true" {...props} /> : null)

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="ez-kit-head">
      <div className="ez-kit-head__text">
        <h1 className="ez-page-title">{title}</h1>
        {subtitle && <p className="ez-kit-head__sub">{subtitle}</p>}
      </div>
      {actions && <div className="ez-kit-head__actions">{actions}</div>}
    </div>
  )
}

const VARIANT = { primary: 'primary', secondary: 'secondary', default: 'secondary', ghost: 'ghost', danger: 'danger', link: 'link' }

/** variant: primary | secondary (default) | ghost | danger | link ; size: md | sm ; icon: lucide component ; iconOnly */
export function Button({ variant, size, icon: Icon, iconOnly, children, className, ...rest }) {
  const v = VARIANT[variant] ?? 'secondary'
  if (iconOnly) {
    return (
      <button className={cx('vela-iconbtn', size === 'sm' && 'vela-iconbtn--sm',
        v === 'primary' && 'vela-iconbtn--solid', v === 'secondary' && 'vela-iconbtn--outline', v === 'danger' && 'ez-kit-iconbtn--danger', className)}
        title={rest.title ?? rest['aria-label']} {...rest}>
        {icon(Icon)}
      </button>
    )
  }
  return (
    <button className={cx('vela-btn', `vela-btn--${v}`, size === 'sm' && 'vela-btn--sm', className)} {...rest}>
      {icon(Icon)}
      {children}
    </button>
  )
}

/** Badge. tone: ok | warn | bad | info | acc | (neutral). Use only where it matters (SLA, VIP, status…). */
const TONE = { ok: 'success', warn: 'warning', bad: 'danger', info: 'info', acc: 'primary', success: 'success', warning: 'warning', danger: 'danger', primary: 'primary' }
export const Chip = ({ tone, children, className, ...rest }) => (
  <span className={cx('vela-badge', `vela-badge--${TONE[tone] ?? 'neutral'}`, className)} {...rest}>{children}</span>
)
export const Badge = Chip

/** Removable tag. */
export const Tag = ({ children, onRemove, className }) => (
  <span className={cx('vela-tag', className)}>
    {children}
    {onRemove && <button type="button" className="vela-tag__close" aria-label={`Remove ${typeof children === 'string' ? children : 'tag'}`} onClick={onRemove}><X strokeWidth={SW} aria-hidden="true" /></button>}
  </span>
)

export const Count = ({ children }) => <span className="ez-kit-count">{children}</span>
export const Dot = ({ tone }) => <span className={cx('dot', tone)} />

// Avatar tint picked from the name, always the same for the same person.
const TINTS = ['indigo', 'cyan', 'green', 'amber', 'red', 'blue', 'gray']
export const tintFor = (name = '?') => TINTS[[...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.length]
const AVATAR_SIZE = { 24: 'xs', 32: 'sm', 36: 'md', 44: 'lg' }
const PRESENCE = { online: 'online', away: 'away', busy: 'busy', offline: 'offline' }

export function Avatar({ name = '?', size = 28, presence, src, className }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const preset = AVATAR_SIZE[size]
  const style = preset ? undefined : { width: size, height: size, fontSize: Math.max(8, Math.round(size * 0.38)) }
  return (
    <span className={cx('vela-avatar', preset && `vela-avatar--${preset}`, !src && `ez-tint-${tintFor(name)}`, 'avatar', className)} title={name} style={style}>
      {src ? <img src={src} alt="" /> : initials}
      {PRESENCE[presence] && <span className={cx('vela-avatar__status', `vela-avatar__status--${PRESENCE[presence]}`)} />}
    </span>
  )
}
export const AvatarStack = ({ names = [], size = 24 }) => (
  <span className="vela-avatar-group">{names.map((n) => <Avatar key={n} name={n} size={size} />)}</span>
)

/** Card. pad={false} renders children straight into the card (tables, lists). */
export function Panel({ title, actions, children, pad = true, className, style }) {
  return (
    <section className={cx('vela-card', 'ez-kit-card', 'panel', className)} style={style}>
      {(title || actions) && (
        <div className="vela-card__header ez-kit-card__head panel-head">
          <h3 className="ez-section-title">{title}</h3>
          {actions && <div className="row">{actions}</div>}
        </div>
      )}
      {pad ? <div className="vela-card__body ez-kit-card__body panel-body">{children}</div> : children}
    </section>
  )
}
export const Card = Panel

/** Stat strip. items: [{label, value, delta, trend:'up'|'down', icon}] */
export const KpiRow = ({ items }) => (
  <div className="ez-stats ez-kit-stats">
    {items.map((k) => (
      <div key={k.label} className="ez-stat-cell">
        <div className="ez-stat-cell__label">{icon(k.icon, { size: 14 })}<span className="truncate">{k.label}</span></div>
        <div className="ez-stat-cell__value">
          <span className="ez-stat">{k.value}</span>
          {k.delta && <span className={k.trend === 'up' ? 'ez-delta-up' : k.trend === 'down' ? 'ez-delta-bad' : 'ez-meta'}>{k.delta}</span>}
        </div>
      </div>
    ))}
  </div>
)

/** Page tabs (underline) or, with variant="chip", mode tabs. Controlled or uncontrolled.
 *  items: string[] | {id,label,icon}[]. Tabs never show counts (DESIGN hard rule 1): a `count` field is ignored. */
export function Tabs({ items, value, onChange, className, variant }) {
  const norm = items.map((t) => (typeof t === 'string' ? { id: t, label: t } : t))
  const [inner, setInner] = useState(norm[0]?.id)
  const cur = value ?? inner
  const chip = variant === 'chip'
  return (
    <div className={cx(chip ? 'ez-chip-tabs' : 'vela-tabs ez-kit-tabs', className)} role="tablist">
      {norm.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={cur === t.id} className={chip ? 'ez-chip-tab' : 'vela-tab'}
          onClick={() => { setInner(t.id); onChange?.(t.id) }}>
          {icon(t.icon)}{t.label}
        </button>
      ))}
    </div>
  )
}

/** Mode switch as chip tabs (single choice). items: string[] | {id,label}[] */
export function Segmented({ items, value, onChange, size }) {
  const norm = items.map((t) => (typeof t === 'string' ? { id: t, label: t } : t))
  const [inner, setInner] = useState(norm[0]?.id)
  const cur = value ?? inner
  return (
    <div className={cx('ez-chip-tabs', 'ez-kit-seg', size === 'sm' && 'ez-chip-tabs--sm')} role="radiogroup">
      {norm.map((t) => (
        <button key={t.id} type="button" role="radio" aria-checked={cur === t.id} className="ez-chip-tab"
          onClick={() => { setInner(t.id); onChange?.(t.id) }}>{t.label}</button>
      ))}
    </div>
  )
}

/**
 * Keyboard access for a clickable row that cannot be a <button> (table rows, list rows):
 * <tr onClick={open} {...rowKeys(open)}>. Enter or Space on the row itself runs the action.
 */
export const rowKeys = (onActivate) => (onActivate ? {
  tabIndex: 0,
  onKeyDown: (e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onActivate(e) } },
} : {})

/** columns: [{key, label, width, align, render(row)}] */
export function Table({ columns, rows, onRowClick }) {
  return (
    <div className="ez-table-scroll table-wrap">
      <table className="ez-table ez-kit-table table">
        <thead><tr>{columns.map((c) => <th key={c.key} style={{ width: c.width, textAlign: c.align }}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i} className={onRowClick ? 'clickable' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined} {...rowKeys(onRowClick && (() => onRowClick(r)))}>
              {columns.map((c) => <td key={c.key} style={{ textAlign: c.align }}>{c.render ? c.render(r) : r[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export const ListItem = ({ lead, title, sub, right, onClick, active }) => (
  <div className={cx('list-item', onClick && 'clickable')} onClick={onClick} aria-current={active ? 'true' : undefined}
    {...(onClick ? { role: 'button', tabIndex: 0, onKeyDown: (e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(e) } } } : {})}>
    {lead}
    <div className="li-main"><div className="li-title">{title}</div>{sub && <div className="li-sub">{sub}</div>}</div>
    {right}
  </div>
)

export const Field = ({ label, hint, error, children }) => (
  <div className="vela-field field">
    {label && <label className="vela-field__label">{label}</label>}
    {children}
    {error ? <div className="vela-field__error">{error}</div> : hint && <div className="vela-field__hint">{hint}</div>}
  </div>
)
export const Input = ({ icon: Icon, className, ...rest }) =>
  Icon
    ? <div className="vela-input-group input-icon"><span className="vela-input-group__icon">{icon(Icon)}</span><input className={cx('vela-input', 'vela-input--has-icon', 'ez-kit-control', 'input', className)} {...rest} /></div>
    : <input className={cx('vela-input', 'ez-kit-control', 'input', className)} {...rest} />
export const Textarea = ({ className, ...props }) => <textarea className={cx('vela-input', 'textarea', className)} {...props} />
export const Select = ({ options = [], className, ...rest }) => (
  <select className={cx('vela-input', 'ez-kit-control', 'ez-kit-select', 'select', className)} {...rest}>{options.map((o) => <option key={o}>{o}</option>)}</select>
)

export function Switch({ on: initial = false, onChange, label }) {
  const [on, setOn] = useState(initial)
  useEffect(() => setOn(initial), [initial])
  return (
    <label className="vela-switch ez-kit-toggle">
      <input type="checkbox" role="switch" checked={on} aria-label={label} onChange={() => { setOn(!on); onChange?.(!on) }} />
      <span className="vela-switch__track" />
    </label>
  )
}
export function Checkbox({ checked: initial = false, onChange, label }) {
  const [on, setOn] = useState(initial)
  useEffect(() => setOn(initial), [initial])
  return (
    <label className="vela-check ez-kit-toggle" onClick={(e) => e.stopPropagation()}>
      <input type="checkbox" checked={on} aria-label={label} onChange={() => { setOn(!on); onChange?.(!on) }} />
      <span className="vela-check__box"><Check strokeWidth={3} aria-hidden="true" /></span>
    </label>
  )
}

const BAR = { ok: 'var(--color-success)', warn: 'var(--color-warning)', bad: 'var(--color-danger)', info: 'var(--color-info)', acc: 'var(--color-primary)' }
export const Progress = ({ value, tone }) => (
  <div className="vela-progress progress"><div className="vela-progress__bar" style={{ width: `${value}%`, background: tone ? (BAR[tone] ?? `var(--${tone})`) : undefined }} /></div>
)

/** Empty state: icon tile, short title, one sentence, one (secondary) action. */
export const Empty = ({ icon: Icon = Inbox, title, children, action }) => (
  <div className="ez-empty empty">
    <span className="ez-empty__icon">{icon(Icon, { size: 22 })}</span>
    {title && <b className="ez-section-title">{title}</b>}
    {children && <div className="ez-kit-empty__text">{children}</div>}
    {action && <div className="ez-kit-empty__action">{action}</div>}
  </div>
)

const ALERT_ICON = { info: Info, success: CircleCheck, warning: TriangleAlert, danger: CircleAlert }
/** Inline alert: 16px icon + one sentence. tone: info | success | warning | danger */
export const Alert = ({ tone = 'info', icon: Icon, children, className }) => (
  <div className={cx('vela-alert', `vela-alert--${tone}`, className)} role="status">
    <span className="vela-alert__icon">{icon(Icon ?? ALERT_ICON[tone])}</span>
    <div className="grow">{children}</div>
  </div>
)

/** Toast, bottom left. action: { label, onClick } (e.g. Undo). */
export const Toast = ({ children, action }) => (
  <div className="ez-toast-region" aria-live="polite">
    <div className="ez-toast" role="status">
      <span>{children}</span>
      {action && <button type="button" className="ez-toast__action" onClick={action.onClick}>{action.label}</button>}
    </div>
  </div>
)

function useEscape(onClose) {
  useEffect(() => {
    if (!onClose) return
    const h = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onClose])
}

const CloseBtn = ({ onClose }) => <Button variant="ghost" iconOnly icon={X} size="sm" onClick={onClose} aria-label="Close" />

export function Modal({ open, onClose, title, children, footer, width }) {
  useEscape(open ? onClose : null)
  if (!open) return null
  return (
    <div className="vela-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="vela-dialog ez-kit-dialog" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
        style={{ maxWidth: `min(${width ?? 560}px, calc(100vw - 32px))` }}>
        {title && <div className="vela-dialog__header ez-kit-dialog__head"><h2 className="vela-dialog__title">{title}</h2><CloseBtn onClose={onClose} /></div>}
        <div className="vela-dialog__body">{children}</div>
        {footer && <div className="vela-dialog__footer">{footer}</div>}
      </div>
    </div>
  )
}

/**
 * The one confirm dialog. Use before anything destructive that cannot be undone
 * (reversible actions use a toast with Undo instead: toastUndo in pages/settings/toast.js).
 * <Confirm open={!!del} title="Delete form?" confirmLabel="Delete form" danger onConfirm={...} onClose={...}>One sentence on what happens.</Confirm>
 */
export function Confirm({ open, onClose, onConfirm, title, children, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger }) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={440}
      footer={<><Button onClick={onClose}>{cancelLabel}</Button><Button variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm?.(); onClose?.() }}>{confirmLabel}</Button></>}>
      {children && <p className="ez-kit-confirm__text">{children}</p>}
    </Modal>
  )
}

/** Side sheet: dialog surfaces, docked right. Sits below modals so a modal opened from it shows on top. */
export function Drawer({ open, onClose, title, children, footer }) {
  useEscape(open ? onClose : null)
  if (!open) return null
  return (
    <>
      <div className="ez-sheet-scrim" onClick={onClose} />
      <aside className="ez-sheet" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}>
        <div className="vela-dialog__header ez-kit-dialog__head ez-kit-sheet__head"><h2 className="vela-dialog__title">{title}</h2><CloseBtn onClose={onClose} /></div>
        <div className="ez-kit-sheet__body">{children}</div>
        {footer && <div className="vela-dialog__footer ez-kit-sheet__foot">{footer}</div>}
      </aside>
    </>
  )
}

/** Click-to-open menu anchored under its trigger. trigger: element; children: MenuItem / MenuLabel / links with class "menu-item" */
export function Menu({ trigger, children, align = 'left', width }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const k = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [open])
  const trig = isValidElement(trigger) ? cloneElement(trigger, { 'aria-expanded': open, 'aria-haspopup': 'menu' }) : trigger
  return (
    <div ref={ref} className="ez-kit-menu">
      <span onClick={() => setOpen((o) => !o)} className="ez-kit-menu__trigger">{trig}</span>
      {open && (
        <div className="ez-menu ez-kit-pop popover" style={{ [align]: 0, width, minWidth: width ? 0 : undefined }}
          onClick={(e) => e.target.closest('.menu-item') && setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  )
}
export const MenuItem = ({ icon: Icon, children, right, danger, className, ...rest }) => (
  <button type="button" className={cx('ez-menu__item', 'menu-item', danger && 'ez-menu__item--danger', className)} {...rest}>
    {icon(Icon)}<span className="grow">{children}</span>{right}
  </button>
)
export const MenuLabel = ({ children }) => <div className="ez-menu__label">{children}</div>
export const MenuSep = () => <div className="ez-menu__sep" role="separator" />
