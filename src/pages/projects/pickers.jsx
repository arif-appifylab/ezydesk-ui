// Small popovers shared by the card dialog, quick edit and the board toolbar.
import { useEffect, useRef, useState } from 'react'
import { Check, Pencil, Plus, ArrowLeft, Image as ImageIcon, Bot } from 'lucide-react'
import { Button, Avatar, Field, Input, Select, cx } from '../../components/ui'
import { COLORS, REMINDERS, saveLabel, deleteLabel } from './store'

const SW = 1.8

/** Popover under its trigger. children: node or (close) => node. Optional controlled `open` / `onOpenChange`. */
export function Pop({ trigger, children, align = 'left', width = 280, open: ctl, onOpenChange, title }) {
  const [inner, setInner] = useState(false)
  const open = ctl ?? inner
  const ref = useRef(null)
  const set = (v) => { setInner(v); onOpenChange?.(v) }
  useEffect(() => {
    if (!open) return
    const h = (e) => { if (!ref.current?.contains(e.target)) set(false) }
    // Capture phase, so Escape closes the popover and not the dialog behind it.
    const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); set(false) } }
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k, true)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k, true) }
  }) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className="ez-kit-menu projects-pop-wrap">
      <span className="ez-kit-menu__trigger" onClick={() => set(!open)}>{trigger}</span>
      {open && (
        <div className="ez-menu ez-kit-pop popover projects-pop" style={{ [align]: 0, width }} role="dialog" aria-label={title}>
          {title && <div className="ez-menu__label">{title}</div>}
          {typeof children === 'function' ? children(() => set(false)) : children}
        </div>
      )}
    </div>
  )
}

/** Colour choices as round swatches. */
export function Swatches({ value, onChange, colors = COLORS, none }) {
  return (
    <div className="projects-swatches" role="radiogroup" aria-label="Colour">
      {none && (
        <button type="button" role="radio" aria-checked={!value || value === 'none'} className="projects-swatch projects-swatch--none" aria-label="No colour" title="No colour" onClick={() => onChange(null)} />
      )}
      {colors.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value === c} className={`projects-swatch projects-c-${c}`} aria-label={c} title={c} onClick={() => onChange(c)}>
          {value === c && <Check size={14} strokeWidth={2.4} aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}

/** Card front: one short colour bar per label. */
export const LabelBars = ({ board, ids = [] }) => {
  const labels = ids.map((id) => board?.labels.find((l) => l.id === id)).filter(Boolean)
  if (!labels.length) return null
  return <div className="projects-bars">{labels.map((l) => <span key={l.id} className={`projects-bar projects-c-${l.color}`} title={l.name}><span className="sr-only">{l.name}</span></span>)}</div>
}
/** Labels with their names (dialog, rows, tables). max: show the first few and "+n". */
export const LabelChips = ({ board, ids = [], max }) => {
  const labels = ids.map((id) => board?.labels.find((l) => l.id === id)).filter(Boolean)
  if (!labels.length) return null
  const shown = max ? labels.slice(0, max) : labels
  return (
    <span className="projects-labels">
      {shown.map((l) => <span key={l.id} className={`projects-label projects-c-${l.color}`}>{l.name || l.color}</span>)}
      {labels.length > shown.length && <span className="xs muted ez-mono">+{labels.length - shown.length}</span>}
    </span>
  )
}

/** Tick labels on and off; create, rename, recolour and delete the board's labels. */
export function LabelPicker({ board, value = [], onToggle }) {
  const [edit, setEdit] = useState(null) // null | { id?, name, color }
  const [q, setQ] = useState('')
  if (edit) {
    return (
      <div className="projects-pop-body">
        <div className="row">
          <Button size="sm" variant="ghost" iconOnly icon={ArrowLeft} aria-label="Back to labels" onClick={() => setEdit(null)} />
          <b className="small strong">{edit.id ? 'Edit label' : 'Create label'}</b>
        </div>
        <Field label="Name"><Input autoFocus className="vela-input--sm" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Label name" /></Field>
        <Field label="Colour"><Swatches value={edit.color} onChange={(color) => setEdit({ ...edit, color })} /></Field>
        <div className="row between">
          {edit.id ? <Button size="sm" variant="ghost" onClick={() => { deleteLabel(board.id, edit.id); setEdit(null) }}>Delete label</Button> : <span />}
          <Button size="sm" variant="primary" disabled={!edit.name.trim()} onClick={() => {
            const id = saveLabel(board.id, { ...edit, name: edit.name.trim() })
            if (!edit.id && onToggle) onToggle(id)
            setEdit(null)
          }}>{edit.id ? 'Save label' : 'Create label'}</Button>
        </div>
      </div>
    )
  }
  const list = board.labels.filter((l) => !q || l.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="projects-pop-body">
      <Input className="vela-input--sm" aria-label="Search labels" placeholder="Search labels" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="projects-pick-list">
        {list.map((l) => (
          <div key={l.id} className="row projects-pick-row">
            <button type="button" className="projects-pick" role="checkbox" aria-checked={value.includes(l.id)} onClick={() => onToggle?.(l.id)}>
              <span className={cx('projects-tick', value.includes(l.id) && 'on')}>{value.includes(l.id) && <Check size={12} strokeWidth={3} aria-hidden="true" />}</span>
              <span className={`projects-label projects-label--wide projects-c-${l.color}`}>{l.name || l.color}</span>
            </button>
            <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Edit label ${l.name}`} onClick={() => setEdit({ ...l })} />
          </div>
        ))}
        {!list.length && <div className="small muted">No labels match.</div>}
      </div>
      <Button size="sm" icon={Plus} onClick={() => setEdit({ name: q, color: 'green' })}>Create a new label</Button>
    </div>
  )
}

/** Tick people on and off. With `agents` (names) and onDelegate, AI agents that can be delegated work are listed
 *  below the people: picking one delegates the card to it; the people stay its owners. */
export function MemberPicker({ options, value = [], onToggle, agents = [], delegate = null, onDelegate }) {
  return (
    <div className="projects-pick-list">
      {options.map((n) => (
        <button key={n} type="button" className="projects-pick" role="checkbox" aria-checked={value.includes(n)} onClick={() => onToggle(n)}>
          <Avatar name={n} size={24} /><span className="grow truncate small">{n}</span>
          {value.includes(n) && <Check size={16} strokeWidth={SW} aria-hidden="true" />}
        </button>
      ))}
      {onDelegate && agents.length > 0 && (<>
        <div className="xs muted projects-pick-h">Delegate to an AI agent</div>
        {agents.map((n) => (
          <button key={n} type="button" className="projects-pick" role="checkbox" aria-checked={delegate === n} onClick={() => onDelegate(delegate === n ? null : n)}>
            <span className="projects-pick-bot" aria-hidden="true"><Bot size={14} strokeWidth={SW} /></span><span className="grow truncate small">{n}</span>
            {delegate === n && <Check size={16} strokeWidth={SW} aria-hidden="true" />}
          </button>
        ))}
      </>)}
    </div>
  )
}

/** Start date, due date and a reminder. onSave({ start, due, reminder }). */
export function DatesForm({ card, onSave, close }) {
  const [f, setF] = useState({ start: card.start ?? '', due: card.due ?? '', reminder: card.reminder ?? 'None' })
  const bad = f.start && f.due && f.start > f.due
  return (
    <div className="projects-pop-body">
      <Field label="Start date"><Input type="date" className="vela-input--sm" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></Field>
      <Field label="Due date" error={bad ? 'Due date is before the start date.' : null}><Input type="date" className="vela-input--sm" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
      <Field label="Reminder" hint={f.due && f.reminder !== 'None' ? 'Members and watchers of the card are reminded.' : null}>
        <Select className="vela-input--sm" value={f.reminder} disabled={!f.due} onChange={(e) => setF({ ...f, reminder: e.target.value })} options={REMINDERS} />
      </Field>
      <div className="row between">
        <Button size="sm" variant="ghost" onClick={() => { onSave({ start: undefined, due: undefined, reminder: 'None' }); close?.() }}>Remove dates</Button>
        <Button size="sm" variant="primary" disabled={bad} onClick={() => { onSave({ start: f.start || undefined, due: f.due || undefined, reminder: f.due ? f.reminder : 'None' }); close?.() }}>Save dates</Button>
      </div>
    </div>
  )
}

/** Cover: a colour, an image placeholder or one of the card's image attachments. */
export function CoverPicker({ card, onChange }) {
  const images = card.attachments.filter((a) => a.url)
  return (
    <div className="projects-pop-body">
      <Field label="Colour"><Swatches value={card.cover?.kind === 'color' ? card.cover.color : null} onChange={(color) => onChange({ kind: 'color', color })} /></Field>
      <Field label="Image">
        <div className="row wrap">
          <button type="button" className="projects-cover-opt" aria-pressed={card.cover?.kind === 'image' && !card.cover.url} onClick={() => onChange({ kind: 'image' })} aria-label="Image placeholder" title="Image placeholder">
            <ImageIcon size={16} strokeWidth={SW} aria-hidden="true" />
          </button>
          {images.map((a) => (
            <button key={a.id} type="button" className="projects-cover-opt" aria-pressed={card.cover?.url === a.url} onClick={() => onChange({ kind: 'image', url: a.url })} aria-label={`Use ${a.name} as cover`} title={a.name}>
              <img src={a.url} alt="" />
            </button>
          ))}
        </div>
      </Field>
      {card.cover && <Button size="sm" variant="ghost" onClick={() => onChange(null)}>Remove cover</Button>}
    </div>
  )
}
