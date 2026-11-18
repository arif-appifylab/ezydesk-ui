// Shared shell building blocks: command palette, quick create, notifications, Ask AI, workspace and
// profile menus, dialogs, toast and sign-out. All state is local (no backend): useChrome() owns it and
// <ShellOverlays chrome={...} /> renders the dialogs. Styled with the EzyDesk design system
// (src/styles/ezydesk.css, DESIGN.md); shell-only layout lives in src/designs/d4/shell.css.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, Sparkles, CheckSquare, SquareKanban, Ticket, UserPlus, CalendarPlus, AtSign, CornerDownLeft, Check, Plus,
  CircleCheck, ArrowRight, Contact, FileText, BookOpen, MessageSquare, LogIn, BellOff, X, ExternalLink,
} from 'lucide-react'
import { ALL_MODULES, CUSTOMER_VIEWS } from '../menu'
import { ORG, ME, TEAM } from '../data/mock'
import { TaskFields, emptyTask, saveTask } from '../pages/home/TaskForm'
import { assigneeLabel } from '../data/tasks'
import { ROLES, MY_ROLE, usePreviewRole, setPreviewRole } from '../pages/home/role'

export const cx = (...a) => a.filter(Boolean).join(' ')
export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
export const MOD = isMac ? '⌘' : 'Ctrl'
const SW = 1.8 // icon stroke width (DESIGN.md)

/* ---------- small primitives ---------- */
const TINTS = ['indigo', 'cyan', 'green', 'amber', 'red', 'blue', 'gray']
export const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
/** Avatar: initials on a tint (.vela-avatar + .ez-tint-*). size: xs | sm | md | lg */
export function Av({ name, size = 'sm', status }) {
  const tint = TINTS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length]
  return (
    <span className={cx('vela-avatar', `vela-avatar--${size}`, `ez-tint-${tint}`)} aria-hidden="true">
      {initials(name)}
      {status && <span className={cx('vela-avatar__status', `sh-status--${status}`)} />}
    </span>
  )
}

/** Controlled popover with menu styling. Closes on outside click and Escape. */
export function Popover({ open, setOpen, trigger, children, align = 'left', place = 'down', width, className, anchorClassName, label, role = 'menu' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const down = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const key = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      ref.current?.querySelector('[aria-haspopup]')?.focus()
    }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open, setOpen])
  return (
    <div ref={ref} className={cx('sh-pop-anchor', anchorClassName)}>
      {trigger}
      {open && (
        <div className={cx('ez-menu', 'sh-pop', `sh-pop--${align}`, `sh-pop--${place}`, className)} style={width ? { width } : undefined}
          role={role} aria-label={label}
          onClick={(e) => { if (e.target.closest('.ez-menu__item:not([data-keep])')) setOpen(false) }}>
          {children}
        </div>
      )}
    </div>
  )
}
/** Uncontrolled wrapper around Popover. `trigger` gets aria-expanded/onClick added. */
export function MenuButton({ trigger, children, ...rest }) {
  const [open, setOpen] = useState(false)
  const t = typeof trigger === 'function' ? trigger({ open, toggle: () => setOpen((o) => !o) }) : trigger
  return <Popover open={open} setOpen={setOpen} trigger={t} {...rest}>{children}</Popover>
}
export const MenuSep = () => <div className="ez-menu__sep" role="separator" />
export const MenuLabel = ({ children }) => <div className="ez-menu__label">{children}</div>
export function MenuItem({ icon: Icon, children, right, danger, className, ...rest }) {
  return (
    <button type="button" role="menuitem" className={cx('ez-menu__item', danger && 'ez-menu__item--danger', className)} {...rest}>
      {Icon && <Icon strokeWidth={SW} aria-hidden="true" />}<span className="sh-grow">{children}</span>{right}
    </button>
  )
}

function useEscape(on, onClose) {
  useEffect(() => {
    if (!on) return
    const h = (e) => { if (e.key === 'Escape') onClose?.() }
    document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h)
  }, [on, onClose])
}

/** .vela-overlay > .vela-dialog. Title, one-sentence description, body, footer. */
export function Dialog({ open, onClose, title, desc, children, footer, size, className, bare }) {
  const id = useId()
  useEscape(open, onClose)
  if (!open) return null
  return (
    <div className="vela-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.() }}>
      <div className={cx('vela-dialog', size && `vela-dialog--${size}`, className)} role="dialog" aria-modal="true"
        aria-labelledby={title ? `${id}-t` : undefined} aria-label={title ? undefined : 'Dialog'}>
        {bare ? children : (<>
          {title && (
            <div className="vela-dialog__header sh-dialog-head">
              <div className="sh-grow">
                <h2 className="vela-dialog__title" id={`${id}-t`}>{title}</h2>
                {desc && <p className="vela-dialog__desc">{desc}</p>}
              </div>
              <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label="Close" onClick={onClose}><X strokeWidth={SW} /></button>
            </div>
          )}
          <div className="vela-dialog__body">{children}</div>
          {footer && <div className="vela-dialog__footer">{footer}</div>}
        </>)}
      </div>
    </div>
  )
}

/** Side sheet (Ask AI): .ez-sheet with dialog header, body and footer. */
export function Drawer({ open, onClose, title, children, footer }) {
  const id = useId()
  useEscape(open, onClose)
  if (!open) return null
  return (<>
    <div className="ez-sheet-scrim" onClick={onClose} />
    <aside className="ez-sheet" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`}>
      <div className="vela-dialog__header sh-dialog-head">
        <h2 className="vela-dialog__title sh-grow" id={`${id}-t`}>{title}</h2>
        <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label="Close" onClick={onClose}><X strokeWidth={SW} /></button>
      </div>
      <div className="vela-dialog__body sh-sheet-body">{children}</div>
      {footer && <div className="vela-dialog__footer sh-sheet-foot">{footer}</div>}
    </aside>
  </>)
}

function Field({ label, hint, children }) {
  const id = useId()
  return (
    <div className="vela-field">
      <label className="vela-field__label" htmlFor={id}>{label}</label>
      {typeof children === 'function' ? children(id) : children}
      {hint && <div className="vela-field__hint">{hint}</div>}
    </div>
  )
}
const Input = ({ id, ...rest }) => <input id={id} className="vela-input" {...rest} />
const Select = ({ id, options, ...rest }) => (
  <span className="vela-select-wrap"><select id={id} className="vela-input" {...rest}>{options.map((o) => <option key={o}>{o}</option>)}</select></span>
)
const Btn = ({ variant = 'secondary', icon: Icon, children, className, ...rest }) => (
  <button type="button" className={cx('vela-btn', `vela-btn--${variant}`, className)} {...rest}>{Icon && <Icon strokeWidth={SW} aria-hidden="true" />}{children}</button>
)

/* ---------- records the shell can point at (they exist on their pages) ---------- */
export const RECORDS = [
  { id: 'priya', icon: Contact, label: 'Priya Mehta', meta: 'Contact · Kite HQ', to: '/crm/contacts?q=priya@kitehq.com' },
  { id: 'WEB-247', icon: SquareKanban, label: 'WEB-247 Login fails with null pointer on Safari 17', meta: 'Card · Web App', to: '/projects/web-app?card=WEB-247' },
  { id: '1041', icon: Ticket, label: '#1041 Login fails on Safari 17', meta: 'Request · Rossi Labs', to: '/tickets/all-open?id=1041' },
  { id: '1042', icon: Ticket, label: '#1042 Proration applied twice on plan change', meta: 'Request · SLA at risk', to: '/tickets/all-open?id=1042' },
  { id: 't1', icon: MessageSquare, label: 'Any update on SSO?', meta: 'Conversation · Priya Mehta', to: '/inbox/acme-crm?thread=t1' },
  { id: 'refund', icon: FileText, label: 'Refund policy', meta: 'Doc · Support space', to: '/docs/support' },
  { id: 'reset', icon: BookOpen, label: 'How to reset your password', meta: 'Article · Help center', to: '/kb/articles' },
]
const recordTo = (id) => RECORDS.find((r) => r.id === id)?.to

/* ---------- notifications ---------- */
export const NOTIFS = [
  { id: 'n1', who: 'Lena Kraus', text: 'mentioned you on WEB-247 “Login fails with null pointer on Safari 17”', time: '5m', unread: true, kind: 'mention', to: '/projects/web-app?card=WEB-247' },
  { id: 'n2', who: 'System', text: 'Request #1042 from John Carter “Proration applied twice on plan change” will breach SLA in 25 minutes', time: '12m', unread: true, kind: 'assigned', to: '/tickets/all-open?id=1042' },
  { id: 'n3', who: 'Tanvir Ahmed', text: 'asked to swap his Friday shift with Jay’s Saturday shift. Needs your approval', time: '40m', unread: true, kind: 'assigned', to: '/team/swaps' },
  { id: 'n4', who: 'Priya Mehta', text: 'replied in Acme Support · “Any update on SSO?”', time: '1h', unread: false, kind: 'assigned', to: '/inbox/mine?thread=t1' },
  { id: 'n5', who: 'Arif Sarkar', text: 'mentioned @Support in an announcement: New refund policy from 1 Dec', time: '3h', unread: false, kind: 'mention', to: '/team/announcements' },
]
const NOTIF_TABS = [['all', 'All'], ['mention', 'Mentions'], ['assigned', 'Assigned to me'], ['unread', 'Unread']]

/** Body of the notifications popover (no trigger). `onDone` closes the popover after navigating. Tabs carry no counts. */
export function NotificationsPanel({ notifs, setNotifs, onDone }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState('all')
  const [snoozed, setSnoozed] = useState(null) // { item, index }
  useEffect(() => { if (!snoozed) return; const t = setTimeout(() => setSnoozed(null), 5000); return () => clearTimeout(t) }, [snoozed])
  const unread = notifs.filter((n) => n.unread).length
  const shown = notifs.filter((n) => tab === 'all' || (tab === 'unread' ? n.unread : n.kind === tab))
  const open = (n) => { setNotifs((l) => l.map((x) => (x.id === n.id ? { ...x, unread: false } : x))); navigate(n.to); onDone?.() }
  const snooze = (n) => { setSnoozed({ item: n, index: notifs.indexOf(n) }); setNotifs((l) => l.filter((x) => x.id !== n.id)) }
  const undo = () => { const { item, index } = snoozed; setNotifs((l) => [...l.slice(0, index), item, ...l.slice(index)]); setSnoozed(null) }
  return (
    <div className="sh-notif">
      <div className="sh-notif__head">
        <h2 className="ez-section-title sh-grow">Notifications</h2>
        <button type="button" className="vela-btn vela-btn--link" disabled={!unread} onClick={() => setNotifs((l) => l.map((n) => ({ ...n, unread: false })))}>Mark all read</button>
      </div>
      <div className="vela-tabs sh-notif__tabs" role="tablist" aria-label="Filter notifications">
        {NOTIF_TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" className="vela-tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {snoozed && (
        <div className="sh-notif__snoozed" role="status">
          <BellOff size={14} strokeWidth={SW} aria-hidden="true" />
          <span className="sh-grow">Snoozed until {new Date(Date.now() + 3600e3).toTimeString().slice(0, 5)}</span>
          <button type="button" className="vela-btn vela-btn--link" onClick={undo}>Undo</button>
        </div>
      )}
      <div className="sh-notif__list">
        {shown.length === 0 && <div className="ez-empty"><p className="ez-meta">{tab === 'unread' ? 'You’re all caught up.' : 'Nothing here right now.'}</p></div>}
        {shown.map((n) => (
          <div key={n.id} className="sh-notif__item" data-unread={n.unread || undefined}>
            <button type="button" className="sh-notif__open" onClick={() => open(n)}>
              {n.who === 'System'
                ? <span className="vela-avatar vela-avatar--sm ez-tint-gray" aria-hidden="true"><AtSign size={14} strokeWidth={SW} /></span>
                : <Av name={n.who} size="sm" />}
              <span className="sh-grow sh-notif__text"><b>{n.who}</b> {n.text}<span className="sh-notif__meta ez-mono">{n.time}</span></span>
              {n.unread && <span className="ez-unread-dot" role="img" aria-label="Unread" />}
            </button>
            <button type="button" className="vela-btn vela-btn--ghost vela-btn--sm sh-notif__snooze" onClick={() => snooze(n)} aria-label={`Snooze notification from ${n.who}`}>Snooze</button>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- quick create ---------- */
/** [Icon, label, list route, list name] */
export const CREATE = [
  [CheckSquare, 'Task', '/home/my-work', 'My work'], [SquareKanban, 'Card', '/projects/web-app', 'Web App board'], [Ticket, 'Request', '/tickets/all-open', 'All open requests'],
  [UserPlus, 'Contact', '/crm/contacts', 'Contacts'], [CalendarPlus, 'Meeting', '/calendar/week', 'Calendar'],
]
const PEOPLE = TEAM.map((t) => t.name)
const fmtDate = (v) => (v ? new Date(`${v}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '')
const SPACES = { 'Web App': ['web-app', 'WEB'], 'Mobile App': ['mobile-app', 'MOB'], 'Billing board': ['billing-board', 'BIL'] }

/** Create › Task: the same form as My work › Add task, saved to the shared task store. */
function CreateTask({ onClose, toast }) {
  const navigate = useNavigate()
  const [form, setForm] = useState(() => emptyTask())
  const [done, setDone] = useState(null)
  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    const res = saveTask(form)
    if (res.message) toast?.(res.message)
    setDone(res)
  }
  if (done) {
    const { task, mine } = done
    const who = mine ? 'My work' : `${assigneeLabel(task.assignee)}’s work`
    return (
      <Dialog open onClose={onClose} title="Task created" desc={`Added to ${who}.`}
        footer={<><Btn onClick={() => { setDone(null); setForm(emptyTask()) }}>Create another</Btn><Btn variant="primary" onClick={() => { navigate(`/home/my-work?tab=${task.bucket}${mine ? '' : '&view=assigned'}`); onClose() }}>Open My work<ArrowRight strokeWidth={SW} aria-hidden="true" /></Btn></>}>
        <div className="vela-alert vela-alert--success" role="status">
          <span className="vela-alert__icon"><CircleCheck strokeWidth={SW} aria-hidden="true" /></span>
          <div><div className="ez-row-title">{task.title}</div><div className="ez-meta">Due {task.due} · {assigneeLabel(task.assignee) === ME.name ? 'You' : assigneeLabel(task.assignee)}</div></div>
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog open onClose={onClose} title="New task"
      footer={<><Btn onClick={onClose}>Cancel</Btn><button type="submit" form="shell-create" className="vela-btn vela-btn--primary" disabled={!form.title.trim()}>Create task</button></>}>
      <form id="shell-create" onSubmit={submit}>
        <TaskFields form={form} setForm={setForm} />
        <button type="submit" hidden />
      </form>
    </Dialog>
  )
}

function CreateForm({ kind, onClose, toast }) {
  if (kind === 'Task') return <CreateTask onClose={onClose} toast={toast} />
  return <CreateRecord kind={kind} onClose={onClose} />
}

function CreateRecord({ kind, onClose }) {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [extra, setExtra] = useState({})
  const [done, setDone] = useState(null)
  const set = (k) => (e) => setExtra((x) => ({ ...x, [k]: e.target.value }))
  const def = CREATE.find((c) => c[1] === kind)
  const label = kind.toLowerCase()
  const titleLabel = { Card:'Card title', Request: 'Subject', Contact: 'Full name', Meeting: 'Meeting title' }[kind]
  const ph = { Card: 'Export times out on large CSVs', Request: 'Customer was charged twice on upgrade', Contact: 'Jordan Blake', Meeting: 'Kite HQ onboarding call' }[kind]
  const valid = title.trim() && (kind !== 'Contact' || /\S+@\S+\.\S+/.test(extra.email || '')) && (kind !== 'Request' || /\S+@\S+\.\S+/.test(extra.from || ''))

  const submit = (e) => {
    e.preventDefault()
    if (!valid) return
    const space = extra.space || 'Web App'
    const id = { Card: `${SPACES[space][1]}-262`, Request: '#1057', Contact: null, Meeting: null }[kind]
    const to = kind === 'Card' ? `/projects/${SPACES[space][0]}` : def[2]
    const where = kind === 'Card' ? `${space} board` : def[3]
    const detail = {
      Card: `${extra.list || 'Backlog'} · ${extra.owner || 'Unassigned'}`,
      Request: `${extra.priority || 'Normal'} priority · ${extra.from}`,
      Contact: `${extra.email}${extra.company ? ` · ${extra.company}` : ''}`,
      Meeting: `${fmtDate(extra.date) || 'Tomorrow'} at ${extra.time || '10:00'} · ${extra.length || '30 min'}`,
    }[kind]
    setDone({ id, to, where, detail })
  }

  if (done) return (
    <Dialog open onClose={onClose} title={`${kind} created${done.id ? ` · ${done.id}` : ''}`} desc={`Added to ${done.where}.`}
      footer={<><Btn onClick={() => { setDone(null); setTitle(''); setExtra({}) }}>Create another</Btn><Btn variant="primary" onClick={() => { navigate(done.to); onClose() }}>Open {done.where}<ArrowRight strokeWidth={SW} aria-hidden="true" /></Btn></>}>
      <div className="vela-alert vela-alert--success" role="status">
        <span className="vela-alert__icon"><CircleCheck strokeWidth={SW} aria-hidden="true" /></span>
        <div><div className="ez-row-title">{title}</div><div className="ez-meta">{done.detail}</div></div>
      </div>
    </Dialog>
  )

  return (
    <Dialog open onClose={onClose} title={`New ${label}`}
      footer={<><Btn onClick={onClose}>Cancel</Btn><button type="submit" form="shell-create" className="vela-btn vela-btn--primary" disabled={!valid}>Create {label}</button></>}>
      <form id="shell-create" className="sh-form" onSubmit={submit}>
        <Field label={titleLabel}>{(id) => <Input id={id} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={ph} />}</Field>
        {kind === 'Card' && (<div className="sh-form-grid">
          <Field label="Space">{(id) => <Select id={id} options={Object.keys(SPACES)} onChange={set('space')} />}</Field>
          <Field label="List">{(id) => <Select id={id} options={['Backlog', 'To do', 'In progress', 'In review']} onChange={set('list')} />}</Field>
          <Field label="Assignee">{(id) => <Select id={id} options={['Unassigned', ...PEOPLE]} onChange={set('owner')} />}</Field>
          <Field label="Label">{(id) => <Select id={id} options={['Bug', 'Feature', 'Improvement', 'Chore']} />}</Field>
        </div>)}
        {kind === 'Request' && (<>
          <div className="sh-form-grid">
            <Field label="Requester email">{(id) => <Input id={id} type="email" placeholder="john@carterandco.com" onChange={set('from')} />}</Field>
            <Field label="Product">{(id) => <Select id={id} options={['Acme Pay', 'Acme CRM']} />}</Field>
            <Field label="Priority">{(id) => <Select id={id} options={['Normal', 'High', 'Urgent', 'Low']} onChange={set('priority')} />}</Field>
            <Field label="Assign to">{(id) => <Select id={id} options={['Support queue', ...PEOPLE]} />}</Field>
          </div>
          <Field label="Description">{(id) => <textarea id={id} className="vela-input" rows={3} placeholder="What happened, and what the customer expects" />}</Field>
        </>)}
        {kind === 'Contact' && (<div className="sh-form-grid">
          <Field label="Email">{(id) => <Input id={id} type="email" placeholder="jordan@northwind.io" onChange={set('email')} />}</Field>
          <Field label="Company">{(id) => <Input id={id} placeholder="Northwind" onChange={set('company')} />}</Field>
          <Field label="Phone">{(id) => <Input id={id} placeholder="+1 415 555 0134" />}</Field>
          <Field label="Owner">{(id) => <Select id={id} options={PEOPLE} />}</Field>
        </div>)}
        {kind === 'Meeting' && (<>
          <div className="sh-form-grid">
            <Field label="Date">{(id) => <Input id={id} type="date" onChange={set('date')} />}</Field>
            <Field label="Time">{(id) => <Input id={id} type="time" defaultValue="10:00" onChange={set('time')} />}</Field>
            <Field label="Length">{(id) => <Select id={id} options={['30 min', '15 min', '45 min', '60 min']} onChange={set('length')} />}</Field>
            <Field label="Location">{(id) => <Select id={id} options={['EzyDesk meeting room', 'Google Meet', 'Zoom', 'Phone call']} />}</Field>
          </div>
          <Field label="Guests" hint="Team members or contact emails, comma separated">{(id) => <Input id={id} placeholder="Lena Kraus, priya@kitehq.com" />}</Field>
        </>)}
      </form>
    </Dialog>
  )
}

/** Menu content: quick create. Use inside a Popover. */
export function CreateMenuItems({ onCreate }) {
  return (<><MenuLabel>Create</MenuLabel>{CREATE.map(([I, l]) => <MenuItem key={l} icon={I} onClick={() => onCreate(l)}>{l}</MenuItem>)}</>)
}

/* ---------- command palette ---------- */
const norm = (s) => s.toLowerCase()
/** Every page, labelled the way the sidebar shows it: Module › Item › Page. */
function buildPages() {
  const out = []
  for (const m of ALL_MODULES) for (const it of m.items) for (const p of it.pages) {
    const parts = [it.label !== m.label && it.label, p.label !== it.label && p.label].filter(Boolean)
    out.push({
      group: m.label, icon: m.icon, to: p.to, key: p.key,
      label: parts.length ? parts.join(' › ') : m.label,
      hay: norm(`${m.label} ${it.label} ${p.label} ${p.key.replace(/[-/]/g, ' ')}`),
    })
  }
  return out.filter((p, i, a) => a.findIndex((x) => x.key === p.key) === i)
}
const PAGES = buildPages()
const DEFAULT_GO = ['home/my-work', 'inbox/mine', 'tickets/all-open', 'projects/web-app', 'crm/contacts', 'team/on-now']

export function CommandPalette({ open, onClose, onCreate, onAsk }) {
  const [q, setQ] = useState('')
  const [act, setAct] = useState(0)
  const navigate = useNavigate()
  const listRef = useRef(null)
  useEffect(() => { if (open) { setQ(''); setAct(0) } }, [open])

  const sections = useMemo(() => {
    const terms = norm(q).split(/\s+/).filter(Boolean)
    const hit = (hay) => terms.every((t) => hay.includes(t))
    const out = []
    if (!terms.length) out.push({ title: 'Create', items: CREATE.map(([I, l]) => ({ id: `c-${l}`, icon: I, label: `New ${l.toLowerCase()}`, run: () => onCreate(l) })) })
    const recs = RECORDS.filter((r) => hit(norm(`${r.label} ${r.meta}`)))
    if (recs.length) out.push({ title: terms.length ? 'Records' : 'Recent', items: recs.map((r) => ({ id: r.id, icon: r.icon, label: r.label, meta: r.meta, run: () => navigate(r.to) })) })
    if (terms.length) {
      const byGroup = {}
      PAGES.filter((p) => hit(p.hay)).forEach((p) => { (byGroup[p.group] ??= []).push({ id: p.key, icon: p.icon, label: p.label, run: () => navigate(p.to) }) })
      Object.entries(byGroup).forEach(([g, items]) => out.push({ title: g, items }))
      const views = CUSTOMER_VIEWS.filter((v) => hit(norm(`open as a customer preview ${v.label}`)))
      if (views.length) out.push({ title: 'Open as a customer', items: views.map((v) => ({ id: v.key, icon: ExternalLink, label: v.label, run: () => window.open(`#${v.to}`, '_blank', 'noopener') })) })
      out.push({ title: 'Ask', items: [{ id: 'ask', icon: Sparkles, label: `Ask AI “${q.trim()}”`, run: () => onAsk(q.trim()) }] })
    } else {
      out.push({ title: 'Go to', items: DEFAULT_GO.map((k) => PAGES.find((p) => p.key === k)).filter(Boolean).map((p) => ({ id: p.key, icon: p.icon, label: p.label === p.group ? p.group : `${p.group} › ${p.label}`, run: () => navigate(p.to) })) })
    }
    return out
  }, [q, navigate, onCreate, onAsk])
  const flat = sections.flatMap((s) => s.items)
  const cur = Math.min(act, flat.length - 1)

  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [cur, q])
  const run = (it) => { onClose(); it.run() }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAct((cur + 1) % flat.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAct((cur - 1 + flat.length) % flat.length) }
    else if (e.key === 'Enter' && flat[cur]) { e.preventDefault(); run(flat[cur]) }
  }
  let i = -1
  return (
    <Dialog open={open} onClose={onClose} size="lg" className="sh-cmdk" bare>
      <div className="sh-cmdk__input">
        <Search strokeWidth={SW} aria-hidden="true" />
        <input autoFocus placeholder="Search pages and records, or ask AI" value={q} aria-label="Search" role="combobox" aria-expanded="true"
          aria-controls="cmdk-list" aria-activedescendant={flat[cur] ? `cmdk-${cur}` : undefined}
          onChange={(e) => { setQ(e.target.value); setAct(0) }} onKeyDown={onKey} />
        <kbd>Esc</kbd>
      </div>
      <div className="sh-cmdk__list" id="cmdk-list" role="listbox" aria-label="Results" ref={listRef}>
        {sections.map((s) => (
          <div key={s.title} role="group" aria-label={s.title}>
            <MenuLabel>{s.title}</MenuLabel>
            {s.items.map((it) => {
              i += 1; const idx = i
              const Icon = it.icon
              return (
                <div key={it.id} id={`cmdk-${idx}`} role="option" aria-selected={idx === cur} className="ez-menu__item sh-cmdk__opt"
                  onMouseMove={() => idx !== cur && setAct(idx)} onClick={() => run(it)}>
                  {Icon && <Icon strokeWidth={SW} aria-hidden="true" />}
                  <span className="sh-cmdk__label">{it.label}</span>
                  {it.meta && <span className="sh-cmdk__meta">{it.meta}</span>}
                  {idx === cur && <CornerDownLeft className="sh-cmdk__enter" strokeWidth={SW} aria-hidden="true" />}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div className="sh-cmdk__foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
    </Dialog>
  )
}

/* ---------- Ask AI ---------- */
const SUGGEST = ['What’s blocking release 2.4?', 'Which requests are close to breaching SLA?', 'Summarise Priya Mehta’s account', 'Who is on shift this evening?']
function answer(q, where) {
  const s = norm(q)
  if (/release|block|safari|login|bug|card/.test(s)) return {
    read: 'read 14 cards and 3 requests',
    text: 'Release 2.4.2 has one blocker: WEB-247 “Login fails with null pointer on Safari 17” is in code review with Lena Kraus. It is linked to request #1041 from Marco Rossi at Rossi Labs, who asked for a workaround. Everything else in the sprint is done or in QA.',
    refs: ['WEB-247', '1041'],
  }
  if (/sla|breach|request|ticket|urgent|refund|charge|proration/.test(s)) return {
    read: 'read 42 open requests',
    text: '#1042 from John Carter (“Proration applied twice on plan change”) breaches SLA in about 25 minutes and has no reply yet. One more request in SLA breached is already past due. I’d reply to #1042 first; the refund policy doc covers the double charge.',
    refs: ['1042', 'refund'],
  }
  if (/priya|kite|sso|contact|account|customer/.test(s)) return {
    read: 'read the contact, 6 conversations and 2 deals',
    text: 'Priya Mehta (Kite HQ) is on an Acme CRM Business trial that ends on 20 Nov. She has been waiting since yesterday for an answer on SAML SSO; Lena confirmed it works on Business trials, so the reply can go out now. A product demo is booked for Thu 19 Nov at 11:00.',
    refs: ['priya', 't1'],
  }
  if (/shift|evening|swap|who|on now|schedule/.test(s)) return {
    read: 'read today’s schedule and 1 swap request',
    text: 'The evening shift starts at 14:00 with Tanvir Ahmed. Tanvir has also asked to swap his Friday shift with Jay’s Saturday shift; it needs your approval in Shift swaps.',
    refs: [],
    link: ['Shift swaps', '/team/swaps'],
  }
  return {
    read: 'searched chats, requests, cards, CRM and docs',
    text: `I looked across the workspace with ${where} as context. The most relevant items right now are #1042 (SLA at risk) and WEB-247 (release blocker). Ask about a customer, a request, a card or the schedule for a more specific answer.`,
    refs: ['1042', 'WEB-247'],
  }
}

export function AskAI({ open, onClose, where, seed }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [log, setLog] = useState([]) // [{ q, a?: answer }]
  const thinking = log.length > 0 && !log[log.length - 1].a
  const endRef = useRef(null)
  const timer = useRef(0)
  const ask = useCallback((text) => {
    const t = text.trim(); if (!t) return
    setQ('')
    setLog((l) => [...l, { q: t }])
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setLog((l) => l.map((m, i) => (i === l.length - 1 ? { ...m, a: answer(t, where) } : m))), 1100)
  }, [where])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (open && seed?.text) ask(seed.text) }, [seed]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [log, open])
  const go = (to) => { navigate(to); onClose() }
  return (
    <Drawer open={open} onClose={onClose} title="Ask AI"
      footer={<div className="sh-ai__compose">
        <textarea className="vela-input" rows={2} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about chats, requests, cards, CRM and docs" aria-label="Your question"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!thinking) ask(q) } }} />
        <div className="sh-row"><span className="ez-meta sh-grow">Uses your connected Claude via EzyDesk MCP</span><Btn variant="primary" className="vela-btn--sm" disabled={!q.trim() || thinking} onClick={() => ask(q)}>Ask</Btn></div>
      </div>}>
      <div className="sh-ai">
        {log.length === 0 && (
          <p className="sh-ai__intro">Ask about anything in {ORG.name}. Answers link to the records they used. Current page: {where}.</p>
        )}
        {log.map((m, i) => (
          <div key={i} className="sh-ai__turn">
            <div className="ez-bubble ez-bubble--agent">{m.q}</div>
            <div className="vela-card vela-card--flat"><div className="vela-card__body sh-ai__answer">
              {m.a ? (<>
                <div className="ez-meta sh-row"><Sparkles size={14} strokeWidth={SW} aria-hidden="true" />Claude via EzyDesk MCP · {m.a.read}</div>
                <p>{m.a.text}</p>
                {(m.a.refs.length > 0 || m.a.link) && (
                  <div className="sh-row sh-wrap">
                    {m.a.refs.map((r) => { const rec = RECORDS.find((x) => x.id === r); return <Btn key={r} className="vela-btn--sm" onClick={() => go(recordTo(r))}>{/^\d+$/.test(rec.id) ? `#${rec.id}` : rec.id === 'WEB-247' ? 'WEB-247' : rec.label}</Btn> })}
                    {m.a.link && <Btn className="vela-btn--sm" onClick={() => go(m.a.link[1])}>{m.a.link[0]}</Btn>}
                  </div>
                )}
              </>) : (
                <div role="status" aria-label="Thinking" className="sh-ai__thinking">
                  <div className="ez-skeleton" /><div className="ez-skeleton" /><div className="ez-skeleton" />
                </div>
              )}
            </div></div>
          </div>
        ))}
        <div>
          <div className="ez-overline sh-ai__label">{log.length ? 'Ask next' : 'Try asking'}</div>
          <div className="sh-row sh-wrap">{SUGGEST.map((s) => <Btn key={s} className="vela-btn--sm" disabled={thinking} onClick={() => ask(s)}>{s}</Btn>)}</div>
        </div>
        <div ref={endRef} />
      </div>
    </Drawer>
  )
}

/* ---------- workspace + profile menus ---------- */
/** Menu content: workspace switcher + customer views. Use inside a Popover. */
export function WorkspaceMenuItems({ chrome }) {
  return (<>
    <MenuLabel>Workspaces</MenuLabel>
    <MenuItem right={<Check size={16} strokeWidth={SW} aria-label="Current" />} aria-current="true">{ORG.name}</MenuItem>
    <MenuItem onClick={() => chrome.openDialog('switch')}>Rossi Labs (guest)</MenuItem>
    <MenuItem icon={Plus} onClick={() => chrome.openDialog('workspace')}>Create workspace</MenuItem>
    <MenuSep />
    <MenuLabel>Open as a customer</MenuLabel>
    {CUSTOMER_VIEWS.map((v) => (
      <a key={v.key} role="menuitem" className="ez-menu__item sh-menu-link" href={`#${v.to}`} target="_blank" rel="noreferrer">
        <span className="sh-grow">{v.label}</span><ExternalLink strokeWidth={SW} aria-label="Opens in a new tab" />
      </a>
    ))}
  </>)
}

/** [id, label, status class] */
export const PRESENCE = [['online', 'Online', 'online'], ['away', 'Away', 'away'], ['meeting', 'In a meeting', 'meeting'], ['dnd', 'Do not disturb', 'dnd']]

/** Current shift facts for the shift pill */
export const SHIFT = { name: 'Morning', hours: '09:00–17:00', onNow: 6, endsAt: '17:00', next: 'Evening starts 14:00', team: 'Support' }

export { ORG, ME }

/** Menu content: presence + profile + theme. Use inside a Popover. */
export function ProfileMenuItems({ presence, setPresence, chrome, theme, onToggleTheme }) {
  const navigate = useNavigate()
  return (<>
    <MenuLabel>Status</MenuLabel>
    {PRESENCE.map(([id, label, cls]) => (
      <MenuItem key={id} role="menuitemradio" aria-checked={presence === id} onClick={() => setPresence(id)} right={presence === id && <Check size={16} strokeWidth={SW} aria-hidden="true" />}>
        <span className="sh-row"><span className={cx('sh-dot', `sh-status--${cls}`)} aria-hidden="true" />{label}</span>
      </MenuItem>
    ))}
    <MenuSep />
    <MenuItem onClick={() => navigate('/team/directory')}>My profile</MenuItem>
    <MenuItem onClick={() => chrome.openDialog('prefs')}>Notification preferences</MenuItem>
    <MenuItem onClick={() => chrome.openDialog('keys')} right={<kbd>?</kbd>}>Keyboard shortcuts</MenuItem>
    {onToggleTheme && <MenuItem onClick={onToggleTheme}>{theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}</MenuItem>}
    <MenuSep />
    <PreviewRoleItems />
    <MenuSep />
    <MenuItem onClick={chrome.signOut}>Log out</MenuItem>
  </>)
}
/** Demo only: see My work's numbers as another role would. Your own role is the default. */
const PREVIEW_ROLES = ['support', 'developer', 'sales', 'manager']
function PreviewRoleItems() {
  const navigate = useNavigate()
  const preview = usePreviewRole()
  const cur = preview ?? MY_ROLE
  return (<>
    <MenuLabel>Preview My work as</MenuLabel>
    {PREVIEW_ROLES.map((r) => (
      <MenuItem key={r} role="menuitemradio" aria-checked={cur === r} onClick={() => { setPreviewRole(r); navigate('/home/my-work') }}
        right={cur === r && <Check size={16} strokeWidth={SW} aria-hidden="true" />}>
        {ROLES[r].label}{r === MY_ROLE && <span className="ez-meta"> · your role</span>}
      </MenuItem>
    ))}
  </>)
}

export function usePresence() {
  const [presence, setPresence] = useState('online')
  return { presence, setPresence }
}

/** Shortcuts that exist in the shell. Keep in sync with useChrome() and the sidebar. */
export const SHORTCUTS = [
  ['General', [[[MOD, 'K'], 'Open search and commands'], [['?'], 'Show keyboard shortcuts'], [['Esc'], 'Close a dialog, menu or panel']]],
  ['In search', [[['↑', '↓'], 'Move through results'], [['Enter'], 'Open the highlighted result']]],
  ['Ask AI', [[['Enter'], 'Send your question'], [['Shift', 'Enter'], 'New line']]],
]

const PREF_ROWS = ['Mentions', 'Assigned to me', 'SLA warnings', 'Shift swaps and handovers', 'Announcements']
function Dialogs({ chrome }) {
  const { dialog, closeDialog, toast } = chrome
  const [wsName, setWsName] = useState('')
  useEffect(() => { if (dialog === 'workspace') setWsName('') }, [dialog])
  if (dialog === 'switch') return (
    <Dialog open onClose={closeDialog} title="Switch to Rossi Labs?" desc="You’re a guest there: you see the shared project and the conversations they invited you to."
      footer={<><Btn onClick={closeDialog}>Stay in {ORG.name}</Btn><Btn variant="primary" onClick={() => { closeDialog(); toast('In the product you’d now be in Rossi Labs as a guest. This preview keeps you in Acme Inc.') }}>Switch workspace</Btn></>}>
      <p className="ez-meta sh-wraptext">Your {ORG.name} inbox, drafts and status stay as they are. Switch back from this menu at any time.</p>
    </Dialog>
  )
  if (dialog === 'workspace') return (
    <Dialog open onClose={closeDialog} title="Create workspace" desc="A separate workspace with its own inbox, team and settings."
      footer={<><Btn onClick={closeDialog}>Cancel</Btn><button type="submit" form="shell-ws" className="vela-btn vela-btn--primary" disabled={!wsName.trim()}>Create workspace</button></>}>
      <form id="shell-ws" className="sh-form" onSubmit={(e) => { e.preventDefault(); if (!wsName.trim()) return; closeDialog(); toast(`Workspace “${wsName.trim()}” created. ${ORG.name} stays open here.`) }}>
        <Field label="Workspace name">{(id) => <Input id={id} autoFocus value={wsName} onChange={(e) => setWsName(e.target.value)} placeholder="Northwind Support" />}</Field>
        <Field label="Address" hint="You can add a custom domain later">{(id) => <Input id={id} readOnly className="vela-input ez-mono" value={`${(wsName.trim() || 'northwind-support').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.ezydesk.app`} />}</Field>
        <Field label="Team size">{(id) => <Select id={id} options={['1–5', '6–20', '21–50', '51–200', '200+']} />}</Field>
      </form>
    </Dialog>
  )
  if (dialog === 'prefs') return (
    <Dialog open onClose={closeDialog} size="lg" title="Notification preferences" desc="Choose where each kind of notification reaches you."
      footer={<><Btn onClick={closeDialog}>Cancel</Btn><Btn variant="primary" onClick={() => { closeDialog(); toast('Notification preferences saved') }}>Save preferences</Btn></>}>
      <div className="sh-form">
        <div className="ez-table-wrap"><div className="ez-table-scroll">
          <table className="ez-table sh-prefs">
            <thead><tr><th scope="col">Notification</th><th scope="col">In app</th><th scope="col">Email</th><th scope="col">Desktop</th></tr></thead>
            <tbody>{PREF_ROWS.map((r, i) => (
              <tr key={r}><td>{r}</td>
                <td><input type="checkbox" className="ez-checkbox" defaultChecked aria-label={`${r} in app`} /></td>
                <td><input type="checkbox" className="ez-checkbox" defaultChecked={i < 3} aria-label={`${r} by email`} /></td>
                <td><input type="checkbox" className="ez-checkbox" defaultChecked={i < 2} aria-label={`${r} on desktop`} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div></div>
        <div className="sh-form-grid">
          <Field label="Email digest">{(id) => <Select id={id} options={['Every hour', 'Daily at 08:00', 'Off']} />}</Field>
          <Field label="Quiet hours" hint="Only SLA warnings come through">{(id) => <Select id={id} options={['Outside my shift', '22:00–07:00', 'Off']} />}</Field>
        </div>
      </div>
    </Dialog>
  )
  if (dialog === 'keys') return (
    <Dialog open onClose={closeDialog} title="Keyboard shortcuts">
      <div className="sh-form">
        {SHORTCUTS.map(([group, rows]) => (
          <div key={group}>
            <div className="ez-overline sh-keys-label">{group}</div>
            {rows.map(([keys, label]) => (
              <div key={label} className="sh-keys-row"><span className="sh-grow">{label}</span><span className="sh-row sh-tight">{keys.map((k) => <kbd key={k}>{k}</kbd>)}</span></div>
            ))}
          </div>
        ))}
      </div>
    </Dialog>
  )
  return null
}

function SignedOut({ onSignIn }) {
  return (
    <div className="sh-signedout" role="dialog" aria-modal="true" aria-labelledby="so-title">
      <div className="vela-card sh-signedout__card"><div className="vela-card__body sh-signedout__body">
        <span className="ez-workspace__logo">{ORG.initials}</span>
        <h2 className="ez-section-title" id="so-title">You’ve signed out</h2>
        <p className="ez-meta sh-wraptext">You were signed in to {ORG.name} as {ME.name}. Your status was set to offline.</p>
        <Btn variant="primary" icon={LogIn} autoFocus onClick={onSignIn}>Sign in again</Btn>
      </div></div>
    </div>
  )
}

/** All shell state: palette, Ask AI, quick create, dialogs, notifications, toast, sign-out. Ctrl/Cmd+K and ? wired. */
export function useChrome({ where = 'this page' } = {}) {
  const [cmdk, setCmdk] = useState(false)
  const [ai, setAi] = useState(false)
  const [seed, setSeed] = useState(null)
  const [create, setCreate] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [notifs, setNotifs] = useState(NOTIFS)
  const [toastMsg, setToastMsg] = useState(null)
  const [signedOut, setSignedOut] = useState(false)
  useEffect(() => {
    const h = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdk(true); return }
      const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]')
      if (e.key === '?' && !typing && !e.metaKey && !e.ctrlKey && !document.querySelector('.vela-overlay, .ez-sheet, .overlay, .drawer')) { e.preventDefault(); setDialog('keys') }
    }
    document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h)
  }, [])
  useEffect(() => { if (!toastMsg) return; const t = setTimeout(() => setToastMsg(null), 4500); return () => clearTimeout(t) }, [toastMsg])
  return {
    cmdk, ai, seed, create, dialog, notifs, setNotifs, toastMsg, signedOut, where,
    unread: notifs.filter((n) => n.unread).length,
    openSearch: useCallback(() => setCmdk(true), []), closeSearch: useCallback(() => setCmdk(false), []),
    openAI: useCallback(() => setAi(true), []), closeAI: useCallback(() => setAi(false), []),
    askAI: useCallback((text) => { setAi(true); setSeed({ text, n: Date.now() }) }, []),
    openCreate: useCallback((kind) => setCreate(kind), []), closeCreate: useCallback(() => setCreate(null), []),
    openDialog: useCallback((d) => setDialog(d), []), closeDialog: useCallback(() => setDialog(null), []),
    toast: useCallback((m) => setToastMsg({ m, n: Date.now() }), []),
    signOut: useCallback(() => setSignedOut(true), []), signIn: useCallback(() => setSignedOut(false), []),
  }
}
export function ShellOverlays({ chrome }) {
  return (<>
    <CommandPalette open={chrome.cmdk} onClose={chrome.closeSearch} onCreate={chrome.openCreate} onAsk={chrome.askAI} />
    <AskAI open={chrome.ai} onClose={chrome.closeAI} where={chrome.where} seed={chrome.seed} />
    {chrome.create && <CreateForm key={chrome.create} kind={chrome.create} onClose={chrome.closeCreate} toast={chrome.toast} />}
    <Dialogs chrome={chrome} />
    <div className="ez-toast-region" aria-live="polite">
      {chrome.toastMsg && <div className="ez-toast" role="status" key={chrome.toastMsg.n}><CircleCheck size={16} strokeWidth={SW} aria-hidden="true" /><span>{chrome.toastMsg.m}</span></div>}
    </div>
    {chrome.signedOut && <SignedOut onSignIn={chrome.signIn} />}
  </>)
}

/**
 * The page area for the separate admin app (src/apps/admin), which still uses the old `.content` contract
 * from frame.css. The dashboard shell renders its own `.ez-content` / flush area instead.
 */
export function Content({ section, page, children, className = '' }) {
  return <main className={`content ${section.flush ? 'flush' : ''} ${className}`} key={`${section.id}/${page}`}>{children}</main>
}

