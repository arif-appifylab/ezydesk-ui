// Settings building blocks: page column, grouped cards, rows, save bar, code blocks.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { CircleCheck, CircleDot, Copy, Check } from 'lucide-react'
import { PageHeader, Button, cx } from '../../components/ui'

const DirtyCtx = createContext(() => {})
/** Returns a function to call from any onChange to show the save bar. */
export const useDirty = () => useContext(DirtyCtx)

/** Centered settings column. `form` adds a sticky save bar that appears after any change. */
export function SettingsPage({ title, subtitle, actions, children, wide, form = true }) {
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)
  const [ver, setVer] = useState(0)
  const mark = useCallback(() => { setDirty(true); setSaved(false) }, [])
  useEffect(() => {
    if (!saved) return
    const t = setTimeout(() => setSaved(false), 2400)
    return () => clearTimeout(t)
  }, [saved])
  return (
    <div className={cx('settings-col', wide && 'wide')}>
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <DirtyCtx.Provider value={mark}>
        <div key={ver} className="settings-stack">{children}</div>
      </DirtyCtx.Provider>
      {form && (dirty || saved) && (
        <div className="settings-savebar">
          {dirty ? (
            <div>
              <CircleDot strokeWidth={1.8} className="lead warn" aria-hidden="true" />
              <span>Unsaved changes</span>
              <Button size="sm" variant="ghost" onClick={() => { setDirty(false); setVer((v) => v + 1) }}>Discard</Button>
              <Button size="sm" variant="primary" onClick={() => { setDirty(false); setSaved(true) }}>Save changes</Button>
            </div>
          ) : (
            <div className="settings-savebar__done"><CircleCheck strokeWidth={1.8} className="lead ok" aria-hidden="true" /><span>Changes saved</span></div>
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
    if (!done) return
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

/** Toggle-able chips used for days of week, shift types etc. */
export function ToggleChips({ items, initial = [], onChange }) {
  const [on, setOn] = useState(initial)
  return (
    <div className="settings-days">
      {items.map((d) => (
        <button key={d} className={on.includes(d) ? 'on' : ''}
          onClick={() => { const n = on.includes(d) ? on.filter((x) => x !== d) : [...on, d]; setOn(n); onChange?.(n) }}>{d}</button>
      ))}
    </div>
  )
}

export const emailOf = (name) => `${name.split(' ')[0].toLowerCase()}@acme.com`
