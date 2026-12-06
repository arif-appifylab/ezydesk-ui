// Settings building blocks: page column, grouped cards, rows, the save bar and its drafts, code blocks.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { CircleCheck, CircleDot, Copy, Check } from 'lucide-react'
import { PageHeader, Button, cx } from '../../components/ui'
import { createStore } from './toast'

/* ---------- Drafts: the one save model of Settings ----------
 * Every page edits a draft of a module-level store. The draft is module-level too, so unsaved edits are
 * still there (with the save bar) after switching tab or page. Save writes the draft to the store,
 * Discard goes back to the stored value. Drawers and dialogs have their own Cancel / Save and use
 * commit(), which writes straight to the store (and to the draft, so other unsaved edits are kept). */
const drafts = new WeakMap()
function draftOf(store) {
  let d = drafts.get(store)
  if (d) return d
  const draft = createStore(store.get())
  let base = store.get()
  // The store changed somewhere else (another page, another tab): follow it unless there are unsaved edits.
  store.sub(() => { const next = store.get(); if (draft.get() === base) draft.set(next); base = next })
  d = {
    draft,
    dirty: () => draft.get() !== store.get(),
    save: () => { if (draft.get() !== store.get()) store.set(draft.get()) },
    discard: () => draft.set(store.get()),
    commit: (fn) => { const clean = draft.get() === store.get(); store.set(fn); if (!clean) draft.set(fn) },
  }
  drafts.set(store, d)
  return d
}
/** const d = useDraft(store): d.value, d.set(next | fn), d.patch({ … }), d.dirty, d.save(), d.discard(), d.commit(fn). */
export function useDraft(store) {
  const d = draftOf(store)
  const value = useSyncExternalStore(d.draft.sub, d.draft.get)
  const saved = useSyncExternalStore(store.sub, store.get)
  return { value, saved, set: d.draft.set, patch: (p) => d.draft.set((v) => ({ ...v, ...p })), dirty: value !== saved, save: d.save, discard: d.discard, commit: d.commit }
}

/** Plain settings that no other page reads live in one form store per page: formStore('general', { … }). */
const forms = new Map()
export function formStore(id, defaults) {
  if (!forms.has(id)) forms.set(id, createStore(defaults))
  return forms.get(id)
}
/** Field helpers for a draft whose value is a flat object: <Input {...f.text('name')} />, <Switch {...f.sw('on')} />. */
export function fields(d) {
  return {
    v: d.value,
    set: (k, v) => d.patch({ [k]: v }),
    text: (k) => ({ value: d.value[k] ?? '', onChange: (e) => d.patch({ [k]: e.target.value }) }),
    sw: (k) => ({ on: !!d.value[k], onChange: (v) => d.patch({ [k]: v }) }),
    seg: (k) => ({ value: d.value[k], onChange: (v) => d.patch({ [k]: v }) }),
  }
}

/** Kept for older callers: a page without a draft has nothing to mark. */
export const useDirty = () => () => {}

/** Centered settings column. `drafts` (one useDraft() result or a list) drives the sticky save bar. */
export function SettingsPage({ title, subtitle, actions, children, wide, drafts: list, onSaved }) {
  const ds = (Array.isArray(list) ? list : list ? [list] : []).filter(Boolean)
  const dirty = ds.some((d) => d.dirty)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (!saved) return undefined
    const t = setTimeout(() => setSaved(false), 2400)
    return () => clearTimeout(t)
  }, [saved])
  return (
    <div className={cx('settings-col', wide && 'wide')}>
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <div className="settings-stack">{children}</div>
      {(dirty || saved) && (
        <div className="settings-savebar">
          {dirty ? (
            <div>
              <CircleDot strokeWidth={1.8} className="lead warn" aria-hidden="true" />
              <span>Unsaved changes</span>
              <Button size="sm" variant="ghost" onClick={() => ds.forEach((d) => d.discard())}>Discard</Button>
              <Button size="sm" variant="primary" onClick={() => { const changed = ds.filter((d) => d.dirty); changed.forEach((d) => d.save()); setSaved(true); onSaved?.(changed) }}>Save changes</Button>
            </div>
          ) : (
            <div className="settings-savebar__done" role="status"><CircleCheck strokeWidth={1.8} className="lead ok" aria-hidden="true" /><span>Changes saved</span></div>
          )}
        </div>
      )}
    </div>
  )
}

export const Group = ({ title, desc, actions, children, pad, style }) => (
  <section style={style}>
    {(title || actions) && (
      <div className="settings-group-head">
        <div><h2>{title}</h2>{desc && <p>{desc}</p>}</div>
        {actions && <div className="row">{actions}</div>}
      </div>
    )}
    <div className="vela-card settings-card">{pad ? <div className="settings-pad">{children}</div> : children}</div>
  </section>
)

export const Row = ({ label, desc, children, stacked, auto }) => (
  <div className={cx('settings-row', stacked && 'stacked')}>
    <div className="settings-row-label"><b>{label}</b>{desc && <span>{desc}</span>}</div>
    <div className={cx('settings-row-ctrl', auto && 'auto')}>{children}</div>
  </div>
)

export function CopyButton({ text, label = 'Copy', size = 'sm', variant = 'ghost', className }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return undefined
    const t = setTimeout(() => setDone(false), 1500)
    return () => clearTimeout(t)
  }, [done])
  return (
    <Button size={size} variant={variant} className={className} icon={done ? Check : Copy} iconOnly={!label} aria-label="Copy"
      onClick={() => { try { navigator.clipboard?.writeText(text) } catch { /* ignore */ } setDone(true) }}>
      {done ? 'Copied' : label}
    </Button>
  )
}

export const Code = ({ children }) => (
  <div className="settings-code">
    <pre>{children}</pre>
    <CopyButton text={children} className="settings-copy" />
  </div>
)

export const KeyField = ({ value, display }) => (
  <span className="settings-key"><code>{display ?? value}</code><CopyButton text={value} label="" /></span>
)

/** Toggle-able chips (days of the week, shift types…). Controlled with `value`, or uncontrolled with `initial`. */
export function ToggleChips({ items, initial = [], value, onChange }) {
  const [inner, setInner] = useState(initial)
  const on = value ?? inner
  return (
    <div className="settings-days">
      {items.map((d) => (
        <button key={d} type="button" aria-pressed={on.includes(d)} className={on.includes(d) ? 'on' : ''}
          onClick={() => { const n = on.includes(d) ? on.filter((x) => x !== d) : [...on, d]; setInner(n); onChange?.(n) }}>{d}</button>
      ))}
    </div>
  )
}

/** A whole list row that opens something: a real button, so it works from the keyboard. */
export const RowButton = ({ className, children, ...rest }) => (
  <button type="button" className={cx('settings-list-row clickable', className)} {...rest}>{children}</button>
)

export const emailOf = (name) => `${name.split(' ')[0].toLowerCase()}@acme.com`
