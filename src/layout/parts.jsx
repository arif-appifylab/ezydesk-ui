// Shared shell building blocks: command palette, quick create, notifications, Ask AI, workspace and
// profile menus, dialogs, toast and sign-out. All state is local (no backend): useChrome() owns it and
// <ShellOverlays chrome={...} /> renders the dialogs. Styled with the EzyDesk design system
// (src/styles/ezydesk.css, DESIGN.md); shell-only layout lives in src/designs/d4/shell.css.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, Sparkles, CheckSquare, SquareKanban, Ticket, UserPlus, CalendarPlus, AtSign, CornerDownLeft, Check, Plus,
  CircleCheck, ArrowRight, Contact, FileText, BookOpen, MessageSquare, LogIn, BellOff, X, ExternalLink,
  MoreHorizontal, CheckCheck, Archive, Settings2, Mail, MailOpen, Bookmark, Bell, AlarmClock, Inbox, User, Circle, Moon, Sun, Keyboard, ListChecks, RotateCcw,
} from 'lucide-react'
import { ALL_MODULES, CUSTOMER_VIEWS } from '../menu'
import { ORG, ME, TEAM } from '../data/mock'
import { TaskFields, emptyTask, saveTask } from '../pages/home/TaskForm'
import { assigneeLabel } from '../data/tasks'
import { ROLES, MY_ROLE, usePreviewRole, setPreviewRole } from '../pages/home/role'
import { toast as appToast, createStore, useStore } from '../pages/settings/toast'
import { boardsStore, addCard, cardLink } from '../pages/projects/store'
import { addRequest } from '../pages/tickets/store'
import { addContact, findContact } from '../data/crm'
import { addEvent, dayFields } from '../data/calendarStore'
import { presenceStore, getProducts, sectionSingular, useSectionNames, useSectionSingular } from '../data/workspace'
import { SCHEDULE } from '../pages/team/data'
import { DEMO } from '../data/clock'
import { useAi, aiSourceLine, spendCredits, aiFeatureOn, OUT_OF_CREDITS, ADD_CREDITS_HREF, AI_SETTINGS_HREF } from '../data/aiCredits'
import { statusStore, useMyStatus, setMyStatus, useRouting, routingStore, statusLine, AWAY_REASONS, CLEAR_AFTER } from '../designs/d4/status'
import { useTasks, isMine } from '../data/tasks'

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
/** Select with [value, label] options. */
const Pick = ({ id, options, ...rest }) => (
  <span className="vela-select-wrap"><select id={id} className="vela-input" {...rest}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></span>
)
const Btn = ({ variant = 'secondary', icon: Icon, children, className, ...rest }) => (
  <button type="button" className={cx('vela-btn', `vela-btn--${variant}`, className)} {...rest}>{Icon && <Icon strokeWidth={SW} aria-hidden="true" />}{children}</button>
)

/* ---------- records the shell can point at (they exist on their pages) ---------- */
export const RECORDS = [
  { id: 'priya', icon: Contact, label: 'Priya Mehta', meta: 'Contact · Kite HQ', to: '/crm/contacts?q=priya@kitehq.com' },
  { id: 'WEB-247', icon: SquareKanban, label: 'WEB-247 Login fails with null pointer on Safari 17', meta: 'Card · Web App', to: '/projects/web-app?card=WEB-247' },
  { id: '1041', icon: Ticket, label: '#1041 Login fails on Safari 17', meta: 'Request · Rossi Labs', to: '/tickets/all-open?id=1041' },
  { id: '1042', icon: Ticket, label: '#1042 November invoice $40 too high after plan change', meta: 'Request · SLA at risk', to: '/tickets/all-open?id=1042' },
  { id: 't1', icon: MessageSquare, label: 'Any update on SSO?', meta: 'Conversation · Priya Mehta', to: '/inbox/acme-crm?thread=t1' },
  { id: 'refund', icon: FileText, label: 'Refund policy', meta: 'Doc · Support space', to: '/docs/support?doc=refund-runbook' },
  { id: 'sso', icon: BookOpen, label: 'Setting up SAML SSO', meta: 'Article · Help center', to: '/kb/articles?article=2' },
]
const recordTo = (id) => RECORDS.find((r) => r.id === id)?.to

/* ---------- notifications ---------- */
// kind: mention | assigned (to me) | byme (about work I assigned to others).
// Each item can be read / unread, saved, archived or snoozed. A snoozed item comes back at its time, or sooner when
// there is new activity on it (Linear). snoozeUntil is minutes from 00:00 today on the demo clock (can pass midnight).
const LOADED = Date.now()
/** Minutes since 00:00 on the demo day: 10:40 plus however long the page has been open. */
export const demoNow = () => DEMO.minutes + Math.floor((Date.now() - LOADED) / 60000)
const hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const NOTIFS = [
  { id: 'n1', who: 'Lena Kraus', text: 'mentioned you on WEB-247 “Login fails with null pointer on Safari 17”', time: '5m', unread: true, kind: 'mention', to: '/projects/web-app?card=WEB-247' },
  { id: 'n2', who: 'System', text: 'Request #1042 from John Carter “November invoice $40 too high after plan change” will breach SLA in 25 minutes', time: '12m', unread: true, kind: 'assigned', to: '/tickets/all-open?id=1042' },
  { id: 'n3', who: 'Tanvir Ahmed', text: 'asked to swap his Friday shift with Jay’s Saturday shift. Needs your approval', time: '40m', unread: true, kind: 'assigned', to: '/team/swaps' },
  { id: 'n4', who: 'Priya Mehta', text: 'replied in Acme Support · “Any update on SSO?”', time: '1h', unread: false, kind: 'assigned', to: '/inbox/mine?thread=t1' },
  { id: 'n9', who: 'System', text: 'paused the rule “Outage webhook → system-issue card” after 3 failed runs in a row', time: '1h', unread: true, kind: 'assigned', to: '/automations/failures' },
  { id: 'n6', who: 'Tanvir Ahmed', text: 'commented on a task you assigned, “Send the Q4 SLA summary draft”: “Sending it after the evening check”', time: '2h', unread: false, kind: 'byme', to: '/home/my-work?view=assigned&tab=overdue' },
  { id: 'n10', who: 'System', text: 'Verification expired 15 Nov on Escalation SOP, a doc you own. Review it to verify it again', time: '2h', unread: false, kind: 'assigned', to: '/docs/support?doc=escalation-sop' },
  { id: 'n5', who: 'Arif Sarkar', text: 'mentioned @Support in an announcement: New refund policy from 1 Dec', time: '3h', unread: false, kind: 'mention', to: '/team/announcements?id=a1' },
  // Snoozed earlier this morning: n7 comes back at 10:42, n8 comes back early when Yuki writes again.
  { id: 'n7', who: 'Marco Rossi', text: 'replied on #1041 “Login fails on Safari 17”', time: '2h', unread: false, kind: 'assigned', to: '/tickets/all-open?id=1041', snoozeUntil: DEMO.minutes + 2, snoozeLabel: hm(DEMO.minutes + 2) },
  { id: 'n8', who: 'Yuki Tanaka', text: 'replied on #1036 “Webhook retries returning 502”', time: '1h', unread: false, kind: 'assigned', to: '/tickets/all-open?id=1036', snoozeUntil: 24 * 60 + 9 * 60, snoozeLabel: 'Tomorrow 09:00', activity: { after: 90, text: 'replied again on #1036 “Webhook retries returning 502”: “Still seeing 502s on retries”' } },
]
export const notifStore = createStore(NOTIFS)
const inInbox = (n) => !n.archived && n.snoozeUntil == null
/** Unread items in the inbox (what the bell dot counts). */
export const unreadCount = (list) => list.filter((n) => inInbox(n) && n.unread).length
const SNOOZE = [
  ['In 1 hour', () => [demoNow() + 60, hm(demoNow() + 60)]],
  ['Later today', () => [Math.max(16 * 60, demoNow() + 60), hm(Math.max(16 * 60, demoNow() + 60))]],
  ['Tomorrow', () => [24 * 60 + 9 * 60, 'Tomorrow 09:00']],
  ['Next week', () => [6 * 24 * 60 + 9 * 60, 'Mon 23 Nov 09:00']],
]
/** Bring snoozed items back when their time has come or when there was new activity. Returns the items that came back. */
export function wakeSnoozed() {
  const now = demoNow(), secs = (Date.now() - LOADED) / 1000
  const back = []
  notifStore.set((l) => l.map((n) => {
    if (n.snoozeUntil == null) return n
    if (n.activity && secs >= n.activity.after) { back.push(n); return { ...n, snoozeUntil: null, snoozeLabel: null, unread: true, time: 'now', text: n.activity.text, activity: null } }
    if (now >= n.snoozeUntil) { back.push(n); return { ...n, snoozeUntil: null, snoozeLabel: null, unread: true } }
    return n
  }))
  return back
}
const NOTIF_TABS = [['all', 'All'], ['mention', 'Mentions'], ['assigned', 'Assigned to me'], ['unread', 'Unread']]
const NOTIF_VIEWS = [['inbox', 'Inbox'], ['byme', 'Assigned by me'], ['saved', 'Saved'], ['snoozed', 'Snoozed'], ['archived', 'Archived']]

/** Body of the notifications popover (no trigger). `onDone` closes the popover after navigating. Tabs carry no counts. */
export function NotificationsPanel({ onDone, onPrefs }) {
  const navigate = useNavigate()
  const [notifs, setNotifs] = useStore(notifStore)
  const status = useMyStatus()
  const [tab, setTab] = useState('all')
  const [view, setView] = useState('inbox')
  const [menuFor, setMenuFor] = useState(null)
  const [headMenu, setHeadMenu] = useState(false)
  useEffect(() => {
    if (!menuFor && !headMenu) return
    const close = (e) => { if (!e.target.closest?.('.sh-notif__menu, .sh-notif__more')) { setMenuFor(null); setHeadMenu(false) } }
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setMenuFor(null); setHeadMenu(false) } }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc, true)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc, true) }
  }, [menuFor, headMenu])
  const patch = (id, p) => setNotifs((l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const undoable = (text, before) => appToast(text, { label: 'Undo', onClick: () => setNotifs(before) })
  const unread = unreadCount(notifs)
  const inView = notifs.filter((n) => (
    view === 'inbox' ? inInbox(n) && n.kind !== 'byme'
      : view === 'byme' ? inInbox(n) && n.kind === 'byme'
        : view === 'saved' ? n.saved && !n.archived
          : view === 'snoozed' ? n.snoozeUntil != null && !n.archived
            : n.archived))
  const shown = view === 'inbox' ? inView.filter((n) => tab === 'all' || (tab === 'unread' ? n.unread : n.kind === tab)) : inView
  const open = (n) => { patch(n.id, { unread: false }); navigate(n.to); onDone?.() }
  const act = (n, what, arg) => {
    const before = notifs
    setMenuFor(null)
    if (what === 'read') patch(n.id, { unread: !n.unread })
    if (what === 'save') { patch(n.id, { saved: !n.saved }); appToast(n.saved ? 'Removed from saved' : 'Saved · find it under Saved') }
    if (what === 'archive') { patch(n.id, { archived: !n.archived, unread: false }); undoable(n.archived ? 'Moved to inbox' : 'Archived', before) }
    if (what === 'unsnooze') { patch(n.id, { snoozeUntil: null, snoozeLabel: null }); appToast('Back in your inbox') }
    if (what === 'snooze') { const [until, label] = arg(); patch(n.id, { snoozeUntil: until, snoozeLabel: label }); undoable(`Snoozed until ${label} · back sooner if there is new activity`, before) }
  }
  const markAll = () => { const before = notifs; setHeadMenu(false); setNotifs((l) => l.map((n) => (inInbox(n) ? { ...n, unread: false } : n))); undoable('Marked all as read', before) }
  const archiveAll = () => { const before = notifs; setHeadMenu(false); setNotifs((l) => l.map((n) => (inInbox(n) && !n.saved ? { ...n, archived: true, unread: false } : n))); undoable('Archived everything in your inbox (saved items stay)', before) }
  const empty = {
    inbox: tab === 'unread' ? ['All caught up', 'You have read everything.'] : ['No notifications', 'Nothing in this filter right now.'],
    byme: ['Nothing yet', 'Updates on work you assigned to others show here.'],
    saved: ['Nothing saved', 'Save a notification to keep it handy.'],
    snoozed: ['Nothing snoozed', 'Snoozed notifications wait here until their time.'],
    archived: ['Nothing archived', 'Archived notifications stay here.'],
  }[view]
  return (
    <div className="sh-notif">
      <div className="sh-notif__head">
        <h2 className="ez-section-title sh-grow">Notifications</h2>
        <select className="vela-input sh-notif__view" aria-label="Show" value={view} onChange={(e) => setView(e.target.value)}>
          {NOTIF_VIEWS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
        </select>
        <span className="sh-notif__headmenu">
          <button type="button" className="vela-iconbtn vela-iconbtn--sm sh-notif__more" aria-label="Notification actions" aria-haspopup="menu" aria-expanded={headMenu} onClick={() => setHeadMenu((o) => !o)}>
            <MoreHorizontal strokeWidth={SW} aria-hidden="true" />
          </button>
          {headMenu && (
            <div className="ez-menu sh-notif__menu sh-notif__menu--head" role="menu">
              <MenuItem data-keep icon={CheckCheck} disabled={!unread} onClick={markAll}>Mark all as read</MenuItem>
              <MenuItem data-keep icon={Archive} onClick={archiveAll}>Archive all</MenuItem>
              <MenuSep />
              <MenuItem icon={Settings2} onClick={() => { setHeadMenu(false); onDone?.(); onPrefs?.() }}>Notification preferences</MenuItem>
            </div>
          )}
        </span>
      </div>
      {status.pause && (
        <div className="sh-notif__snoozed" role="status">
          <BellOff size={14} strokeWidth={SW} aria-hidden="true" />
          <span className="sh-grow">Notifications paused{status.clearAt ? ` until ${status.clearAt}` : ''}. They still collect here.</span>
          <button type="button" className="vela-btn vela-btn--link" onClick={() => statusStore.set((s) => ({ ...s, pause: false }))}>Resume</button>
        </div>
      )}
      {view === 'inbox' && (
        <div className="vela-tabs sh-notif__tabs" role="tablist" aria-label="Filter notifications">
          {NOTIF_TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" className="vela-tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
      )}
      <div className="sh-notif__list">
        {shown.length === 0 && (
          <div className="ez-empty">
            <span className="ez-empty__icon" aria-hidden="true"><BellOff size={18} strokeWidth={SW} /></span>
            <b className="ez-section-title">{empty[0]}</b>
            <p className="ez-meta">{empty[1]}</p>
            {(view !== 'inbox' || tab !== 'all') && <button type="button" className="vela-btn vela-btn--secondary vela-btn--sm" onClick={() => { setView('inbox'); setTab('all') }}>Show inbox</button>}
          </div>
        )}
        {shown.map((n) => (
          <div key={n.id} className="sh-notif__item" data-unread={(n.unread && !n.archived) || undefined}>
            <button type="button" className="sh-notif__open" onClick={() => open(n)}>
              {n.who === 'System'
                ? <span className="vela-avatar vela-avatar--sm ez-tint-gray" aria-hidden="true"><AtSign size={14} strokeWidth={SW} /></span>
                : <Av name={n.who} size="sm" />}
              <span className="sh-grow sh-notif__text"><b>{n.who}</b> {n.text}
                <span className="sh-notif__meta ez-mono">{n.snoozeLabel ? `Snoozed until ${n.snoozeLabel}` : n.time}{n.saved ? ' · Saved' : ''}</span>
              </span>
              {n.unread && !n.archived && <span className="ez-unread-dot" role="img" aria-label="Unread" />}
            </button>
            <button type="button" className="vela-iconbtn vela-iconbtn--sm sh-notif__more sh-notif__snooze" aria-label={`Actions for notification from ${n.who}`} aria-haspopup="menu" aria-expanded={menuFor === n.id}
              onClick={() => setMenuFor((m) => (m === n.id ? null : n.id))}>
              <MoreHorizontal strokeWidth={SW} aria-hidden="true" />
            </button>
            {menuFor === n.id && (
              <div className="ez-menu sh-notif__menu" role="menu">
                {!n.archived && <MenuItem data-keep icon={n.unread ? MailOpen : Mail} onClick={() => act(n, 'read')}>{n.unread ? 'Mark as read' : 'Mark as unread'}</MenuItem>}
                <MenuItem data-keep icon={Bookmark} onClick={() => act(n, 'save')}>{n.saved ? 'Remove from saved' : 'Save'}</MenuItem>
                {n.snoozeUntil != null
                  ? <MenuItem data-keep icon={Bell} onClick={() => act(n, 'unsnooze')}>Unsnooze</MenuItem>
                  : !n.archived && <><MenuSep /><MenuLabel>Snooze</MenuLabel>{SNOOZE.map(([l, fn]) => <MenuItem data-keep key={l} icon={AlarmClock} onClick={() => act(n, 'snooze', fn)}>{l}</MenuItem>)}</>}
                <MenuSep />
                <MenuItem data-keep icon={n.archived ? Inbox : Archive} onClick={() => act(n, 'archive')}>{n.archived ? 'Move to inbox' : 'Archive'}</MenuItem>
              </div>
            )}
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
/** Sidebar item each Create kind belongs to, so a renamed section's singular shows ("New case"). */
const CREATE_ITEM = { Task: 'my-work', Card: 'boards', Request: 'requests', Contact: 'contacts', Meeting: 'meetings' }
/** The name shown for a Create kind: Settings › Section names singular, else the kind. */
export const createName = (kind) => sectionSingular(CREATE_ITEM[kind] ?? '', kind) || kind
/** Re-render when section names or singulars change. */
const useCreateNames = () => { useSectionNames(); useSectionSingular() }
const PEOPLE = TEAM.map((t) => t.name)
const fmtDate = (v) => (v ? new Date(`${v}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '')

/** Create › Task: the same form as My work › Add task, saved to the shared task store. */
function CreateTask({ onClose, toast, prefill }) {
  const navigate = useNavigate()
  const [form, setForm] = useState(() => ({ ...emptyTask(), ...prefill }))
  const [done, setDone] = useState(null)
  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    const res = saveTask(form)
    setDone(res)
  }
  if (done) {
    const { task, mine } = done
    const who = mine ? 'My work' : `${assigneeLabel(task.assignee)}’s work`
    return (
      <Dialog open onClose={onClose} title={`${createName('Task')} created`} desc={`Added to ${who}.`}
        footer={<><Btn onClick={() => { setDone(null); setForm(emptyTask()) }}>Create another</Btn><Btn variant="primary" onClick={() => { navigate(`/home/my-work?tab=${task.bucket}${mine ? '' : '&view=assigned'}`); onClose() }}>Open My work<ArrowRight strokeWidth={SW} aria-hidden="true" /></Btn></>}>
        <div className="vela-alert vela-alert--success" role="status">
          <span className="vela-alert__icon"><CircleCheck strokeWidth={SW} aria-hidden="true" /></span>
          <div><div className="ez-row-title">{task.title}</div><div className="ez-meta">Due {task.due} · {assigneeLabel(task.assignee) === ME.name ? 'You' : assigneeLabel(task.assignee)}</div></div>
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog open onClose={onClose} title={`New ${createName('Task').toLowerCase()}`}
      footer={<><Btn onClick={onClose}>Cancel</Btn><button type="submit" form="shell-create" className="vela-btn vela-btn--primary" disabled={!form.title.trim()}>Create {createName('Task').toLowerCase()}</button></>}>
      <form id="shell-create" onSubmit={submit}>
        <TaskFields form={form} setForm={setForm} />
        <button type="submit" hidden />
      </form>
    </Dialog>
  )
}

function CreateForm({ kind, onClose, toast, prefill }) {
  if (kind === 'Task') return <CreateTask onClose={onClose} toast={toast} prefill={prefill} />
  return <CreateRecord kind={kind} onClose={onClose} />
}

const LENGTHS = { '15 min': 0.25, '30 min': 0.5, '45 min': 0.75, '60 min': 1 }
const PLACES = { 'EzyDesk meeting room': 'native', 'Google Meet': 'meet', 'Phone call': 'none' }
const TOMORROW = '2026-11-18'

/** Create › Card, Request, Contact, Meeting: each one is written to the store its section reads. */
function CreateRecord({ kind, onClose }) {
  const navigate = useNavigate()
  const [{ boards }] = useStore(boardsStore)
  const openBoards = boards.filter((b) => !b.archived)
  const products = getProducts().map((p) => p.name)
  const blank = () => ({ board: openBoards[0]?.id, priority: 'Normal', product: products[0], assignee: ME.name, owner: ME.name, date: TOMORROW, time: '10:00', length: '30 min', place: 'EzyDesk meeting room' })
  const [title, setTitle] = useState('')
  const [f, setF] = useState(blank)
  const [done, setDone] = useState(null)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  useCreateNames()
  const name1 = createName(kind)
  const label = name1.toLowerCase()
  const titleLabel = { Card: `${name1} title`, Request: 'Subject', Contact: 'Full name', Meeting: `${name1} title` }[kind]
  const ph = { Card: 'Export times out on large CSVs', Request: 'Customer was charged twice on upgrade', Contact: 'Jordan Blake', Meeting: 'Kite HQ onboarding call' }[kind]
  const email = (v) => /\S+@\S+\.\S+/.test(v || '')
  const board = openBoards.find((b) => b.id === f.board) ?? openBoards[0]
  const lists = board?.lists.filter((l) => !l.archived) ?? []
  const dupe = kind === 'Contact' && email(f.email) && findContact(f.email)
  const valid = title.trim() && (kind !== 'Contact' || (email(f.email) && !dupe)) && (kind !== 'Request' || email(f.from)) && (kind !== 'Card' || board) && (kind !== 'Meeting' || (f.date && f.time))

  const submit = (e) => {
    e.preventDefault()
    if (!valid) return
    const name = title.trim()
    if (kind === 'Card') {
      const list = lists.find((l) => l.id === f.list) ?? lists[0]
      const id = addCard(board.id, list?.id, name, { members: f.owner && f.owner !== 'Unassigned' ? [f.owner] : [], labels: f.label ? [f.label] : [] })
      setDone({ id, to: cardLink(id), where: `${board.name} board`, open: `Open ${label}`, detail: `${list?.name ?? 'First list'} · ${f.owner === 'Unassigned' ? 'Unassigned' : f.owner}` })
    } else if (kind === 'Request') {
      const known = findContact(f.from)
      const r = addRequest({
        subject: name, product: f.product, priority: f.priority, assignee: f.assignee === 'Unassigned' ? null : f.assignee, source: 'Agent', description: f.desc ?? '', isNew: true,
        contact: known ? { name: known.name, email: known.email, company: known.company } : { name: f.from.split('@')[0], email: f.from, company: '—' },
      })
      setDone({ id: `#${r.id}`, to: `/tickets/all-open?id=${r.id}`, where: 'All open requests', open: `Open ${label}`, detail: `${f.priority} priority · ${f.from}` })
    } else if (kind === 'Contact') {
      const c = addContact({ name, email: f.email.trim(), company: f.company?.trim() || '—', phone: f.phone?.trim() || '—', owner: f.owner })
      // CRM › Companies setting "create companies from email domain" applies here too (loaded on demand).
      import('../pages/crm/store').then((m) => m.linkCompanies([c.id])).catch(() => {})
      setDone({ to: `/crm/contacts?id=${c.id}`, where: 'Contacts', open: `Open ${label}`, detail: `${c.email}${c.company !== '—' ? ` · ${c.company}` : ''}` })
    } else {
      const [h, m] = f.time.split(':').map(Number)
      const guests = (f.guests ?? '').split(',').map((g) => g.trim()).filter(Boolean).map((g) => findContact(g)?.name ?? g)
      const contact = guests.map((g) => findContact(g)).find(Boolean)
      const ev = addEvent({ title: name, ...dayFields(f.date), start: h + m / 60, dur: LENGTHS[f.length], where: PLACES[f.place], with: guests, contact: contact?.name, kind: contact ? 'booked' : 'internal' })
      setDone({ to: `/calendar/week?event=${ev.id}`, where: 'Calendar', open: `Open ${label}`, detail: `${fmtDate(f.date)} at ${f.time} · ${f.length}` })
    }
  }

  if (done) return (
    <Dialog open onClose={onClose} title={`${name1} created${done.id ? ` · ${done.id}` : ''}`} desc={`Added to ${done.where}.`}
      footer={<><Btn onClick={() => { setDone(null); setTitle(''); setF(blank()) }}>Create another</Btn><Btn variant="primary" onClick={() => { navigate(done.to); onClose() }}>{done.open}<ArrowRight strokeWidth={SW} aria-hidden="true" /></Btn></>}>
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
          <Field label="Board">{(id) => <Pick id={id} value={board?.id} onChange={(e) => setF((x) => ({ ...x, board: e.target.value, list: undefined, label: '' }))} options={openBoards.map((b) => [b.id, b.name])} />}</Field>
          <Field label="List">{(id) => <Pick id={id} value={f.list ?? lists[0]?.id} onChange={set('list')} options={lists.map((l) => [l.id, l.name])} />}</Field>
          <Field label="Assignee">{(id) => <Select id={id} value={f.owner} options={['Unassigned', ...PEOPLE]} onChange={set('owner')} />}</Field>
          <Field label="Label">{(id) => <Pick id={id} value={f.label ?? ''} onChange={set('label')} options={[['', 'No label'], ...(board?.labels ?? []).map((l) => [l.id, l.name])]} />}</Field>
        </div>)}
        {kind === 'Request' && (<>
          <div className="sh-form-grid">
            <Field label="Requester email">{(id) => <Input id={id} type="email" placeholder="john@carterco.us" value={f.from ?? ''} onChange={set('from')} />}</Field>
            <Field label="Product">{(id) => <Select id={id} value={f.product} options={products} onChange={set('product')} />}</Field>
            <Field label="Priority">{(id) => <Select id={id} value={f.priority} options={['Normal', 'High', 'Urgent', 'Low']} onChange={set('priority')} />}</Field>
            <Field label="Assign to">{(id) => <Select id={id} value={f.assignee} options={['Unassigned', ...PEOPLE]} onChange={set('assignee')} />}</Field>
          </div>
          <Field label="Description">{(id) => <textarea id={id} className="vela-input" rows={3} placeholder="What happened, and what the customer expects" value={f.desc ?? ''} onChange={set('desc')} />}</Field>
        </>)}
        {kind === 'Contact' && (<div className="sh-form-grid">
          <Field label="Email" hint={dupe ? `${dupe.name} already has this email.` : undefined}>{(id) => <Input id={id} type="email" placeholder="jordan@northwind.io" value={f.email ?? ''} onChange={set('email')} />}</Field>
          <Field label="Company">{(id) => <Input id={id} placeholder="Northwind" value={f.company ?? ''} onChange={set('company')} />}</Field>
          <Field label="Phone">{(id) => <Input id={id} placeholder="+1 415 555 0134" value={f.phone ?? ''} onChange={set('phone')} />}</Field>
          <Field label="Owner">{(id) => <Select id={id} value={f.owner} options={PEOPLE} onChange={set('owner')} />}</Field>
        </div>)}
        {kind === 'Meeting' && (<>
          <div className="sh-form-grid">
            <Field label="Date">{(id) => <Input id={id} type="date" min={DEMO.dateKey} value={f.date} onChange={set('date')} />}</Field>
            <Field label="Time">{(id) => <Input id={id} type="time" min="08:00" max="19:30" value={f.time} onChange={set('time')} />}</Field>
            <Field label="Length">{(id) => <Select id={id} value={f.length} options={Object.keys(LENGTHS)} onChange={set('length')} />}</Field>
            <Field label="Location">{(id) => <Select id={id} value={f.place} options={Object.keys(PLACES)} onChange={set('place')} />}</Field>
          </div>
          <Field label="Guests" hint="Team members or contacts, comma separated">{(id) => <Input id={id} placeholder="Lena Kraus, priya@kitehq.com" value={f.guests ?? ''} onChange={set('guests')} />}</Field>
        </>)}
      </form>
    </Dialog>
  )
}

/** Menu content: quick create. Use inside a Popover. */
export function CreateMenuItems({ onCreate }) {
  useCreateNames()
  return (<><MenuLabel>Create</MenuLabel>{CREATE.map(([I, l]) => <MenuItem key={l} icon={I} onClick={() => onCreate(l)}>{createName(l)}</MenuItem>)}</>)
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

const STATUS_CMDS = [['online', 'Online'], ['away', 'Away'], ['meeting', 'In a meeting'], ['dnd', 'Do not disturb']]
const first = (n) => n.split(' ')[0]

export function CommandPalette({ open, onClose, onCreate, onAsk, chrome }) {
  const tasks = useTasks()
  const [q, setQ] = useState('')
  const [act, setAct] = useState(0)
  const navigate = useNavigate()
  const listRef = useRef(null)
  useEffect(() => { if (open) { setQ(''); setAct(0) } }, [open])

  const sections = useMemo(() => {
    const terms = norm(q).split(/\s+/).filter(Boolean)
    const hit = (hay) => terms.every((t) => hay.includes(t))
    const out = []
    if (!terms.length) out.push({ title: 'Create', items: CREATE.map(([I, l]) => ({ id: `c-${l}`, icon: I, label: `New ${createName(l).toLowerCase()}`, run: () => onCreate(l) })) })
    const recs = RECORDS.filter((r) => hit(norm(`${r.label} ${r.meta}`)))
    if (recs.length) out.push({ title: terms.length ? 'Records' : 'Recent', items: recs.map((r) => ({ id: r.id, icon: r.icon, label: r.label, meta: r.meta, run: () => navigate(r.to) })) })
    if (terms.length) {
      // People: open the profile; commands to message them or give them a task (Slack quick switcher, Linear).
      const people = TEAM.filter((p) => p.name !== ME.name && hit(norm(`${p.name} ${p.role} ${p.team} person people profile`))).slice(0, 4)
      if (people.length) out.push({ title: 'People', items: people.map((p) => ({ id: `p-${p.name}`, icon: User, label: p.name, meta: `${p.role} · ${p.team}`, run: () => navigate(`/team/directory?member=${encodeURIComponent(p.name)}`) })) })
      const mine = tasks.filter((t) => isMine(t) && !t.done && hit(norm(`${t.title} ${t.source} task`))).slice(0, 5)
      if (mine.length) out.push({ title: 'My tasks', items: mine.map((t) => ({ id: `t-${t.id}`, icon: ListChecks, label: t.title, meta: `Due ${t.due}`, run: () => navigate(`/home/my-work?task=${t.id}`) })) })
      const cmds = [
        ...STATUS_CMDS.map(([id, l]) => ({ id: `st-${id}`, icon: Circle, label: `Set status: ${l}`, hay: `set status ${l} ${id === 'away' ? 'lunch break' : ''}`, run: () => (id === 'away' ? chrome.openDialog('status') : setMyStatus(id)) })),
        { id: 'pause', icon: BellOff, label: 'Pause notifications for 1 hour', hay: 'pause notifications mute snooze quiet', run: () => { statusStore.set((st) => ({ ...st, pause: true, clearAt: hm(demoNow() + 60) })); appToast(`Notifications paused until ${hm(demoNow() + 60)}`) } },
        { id: 'theme', icon: chrome?.theme === 'dark' ? Sun : Moon, label: chrome?.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', hay: 'switch theme dark light mode appearance', run: () => chrome?.toggleTheme?.() },
        { id: 'markread', icon: CheckCheck, label: 'Mark all notifications as read', hay: 'mark all notifications read', run: () => notifStore.set((l) => l.map((n) => ({ ...n, unread: false }))) },
        { id: 'prefs', icon: Settings2, label: 'Notification preferences', hay: 'notification preferences settings email digest', run: () => chrome.openDialog('prefs') },
        { id: 'keys', icon: Keyboard, label: 'Keyboard shortcuts', hay: 'keyboard shortcuts keys help', run: () => chrome.openDialog('keys') },
        ...people.flatMap((p) => [
          { id: `dm-${p.name}`, icon: MessageSquare, label: `Message ${p.name}`, hay: `message dm chat ${p.name}`, run: () => navigate(`/messages/chat?dm=${encodeURIComponent(p.name)}`) },
          { id: `as-${p.name}`, icon: CheckSquare, label: `Assign a task to ${first(p.name)}`, hay: `assign task give ${p.name}`, run: () => onCreate('Task', { assignee: p.name }) },
        ]),
      ].filter((c) => (c.id.startsWith('dm-') || c.id.startsWith('as-')) ? true : hit(norm(`${c.label} ${c.hay}`)))
      if (cmds.length) out.push({ title: 'Commands', items: cmds.slice(0, 8) })
      const byGroup = {}
      PAGES.filter((p) => hit(p.hay)).forEach((p) => { (byGroup[p.group] ??= []).push({ id: p.key, icon: p.icon, label: p.label, run: () => navigate(p.to) }) })
      Object.entries(byGroup).forEach(([g, items]) => out.push({ title: g, items }))
      const views = CUSTOMER_VIEWS.filter((v) => hit(norm(`open as a customer preview ${v.label}`)))
      if (views.length) out.push({ title: 'Open as a customer', items: views.map((v) => ({ id: v.key, icon: ExternalLink, label: v.label, run: () => window.open(`#${v.to}`, '_blank', 'noopener') })) })
      if (aiFeatureOn('ask')) out.push({ title: 'Ask', items: [{ id: 'ask', icon: Sparkles, label: `Ask AI “${q.trim()}”`, run: () => onAsk(q.trim()) }] })
    } else {
      out.push({ title: 'Go to', items: DEFAULT_GO.map((k) => PAGES.find((p) => p.key === k)).filter(Boolean).map((p) => ({ id: p.key, icon: p.icon, label: p.label === p.group ? p.group : `${p.group} › ${p.label}`, run: () => navigate(p.to) })) })
    }
    return out
  }, [q, navigate, onCreate, onAsk, tasks, chrome])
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
        <input autoFocus placeholder="Search pages, records, people and commands" value={q} aria-label="Search" role="combobox" aria-expanded="true"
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
    text: '#1042 from John Carter (“November invoice $40 too high after plan change”) breaches SLA in about 25 minutes and has no reply yet. One more request is already past its SLA. I’d reply to #1042 first; the refund policy doc covers the overcharge.',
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
  const [ai] = useAi()
  const thinking = log.length > 0 && !log[log.length - 1].a && !log[log.length - 1].out
  const endRef = useRef(null)
  const timer = useRef(0)
  const on = aiFeatureOn('ask', ai)
  const ask = useCallback((text) => {
    const t = text.trim(); if (!t) return
    setQ('')
    // Each answer uses 1 AI credit (or the workspace's own API key). No credits left: say so, do not answer.
    if (!spendCredits(1, 'Ask AI')) { setLog((l) => [...l, { q: t, out: true }]); return }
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
        <textarea className="vela-input" rows={2} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about chats, requests, cards, CRM and docs" aria-label="Your question" disabled={!on}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!thinking) ask(q) } }} />
        <div className="sh-row"><span className="ez-meta sh-grow">{aiSourceLine(ai)} · <button type="button" className="vela-btn vela-btn--link sh-ai__settings" onClick={() => go(AI_SETTINGS_HREF)}>AI settings</button></span><Btn variant="primary" className="vela-btn--sm" disabled={!on || !q.trim() || thinking} onClick={() => ask(q)}>Ask</Btn></div>
      </div>}>
      <div className="sh-ai">
        {!on && (
          <div className="vela-alert vela-alert--info" role="status"><span className="ez-meta sh-wraptext">Ask AI is turned off for this workspace. An owner or admin can turn it on in AI settings.</span></div>
        )}
        {on && log.length === 0 && (
          <p className="sh-ai__intro">Ask about anything in {ORG.name}. Answers link to the records they used. Current page: {where}.</p>
        )}
        {log.map((m, i) => (
          <div key={i} className="sh-ai__turn">
            <div className="ez-bubble ez-bubble--agent">{m.q}</div>
            {m.out ? (
              <div className="vela-alert vela-alert--warning" role="status">
                <span className="ez-meta sh-wraptext">{OUT_OF_CREDITS}. This question was not answered. <button type="button" className="vela-btn vela-btn--link" onClick={() => go(ADD_CREDITS_HREF)}>Add credits</button></span>
              </div>
            ) : <div className="vela-card vela-card--flat"><div className="vela-card__body sh-ai__answer">
              {m.a ? (<>
                <div className="ez-meta sh-row"><Sparkles size={14} strokeWidth={SW} aria-hidden="true" />EzyDesk AI · {m.a.read}</div>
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
            </div></div>}
          </div>
        ))}
        {on && <div>
          <div className="sh-row"><span className="ez-overline sh-ai__label sh-grow">{log.length ? 'Ask next' : 'Try asking'}</span>
            {log.length > 0 && <Btn variant="ghost" icon={RotateCcw} className="vela-btn--sm" disabled={thinking} onClick={() => { clearTimeout(timer.current); setLog([]) }}>New conversation</Btn>}</div>
          <div className="sh-row sh-wrap">{SUGGEST.map((s) => <Btn key={s} className="vela-btn--sm" disabled={thinking} onClick={() => ask(s)}>{s}</Btn>)}</div>
        </div>}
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
/** Who has the shift code (M, E, N) on the demo day, from Team › Schedule. */
export const onShiftToday = (code) => Object.keys(SCHEDULE).filter((n) => SCHEDULE[n][DEMO.dayIndex]?.includes(code))
export const SHIFT = { name: 'Morning', hours: '09:00–17:00', onNow: onShiftToday('M').length, endsAt: '17:00', next: 'Evening starts 14:00', team: 'Support' }

export { ORG, ME }

/** Menu content: presence + profile + theme. Use inside a Popover. */
export function ProfileMenuItems({ presence, setPresence, chrome, theme, onToggleTheme }) {
  const navigate = useNavigate()
  const st = useMyStatus()
  const routing = useRouting()
  // Away asks for a reason when the workspace requires one (Zendesk custom statuses); the others apply at once.
  const pick = (id) => (id === 'away' && routing.requireReason ? chrome.openDialog('status-away') : setPresence(id))
  const extra = st.reason || st.clearAt || st.pause || st.auto
  return (<>
    <MenuLabel>Status</MenuLabel>
    {extra && <div className="ez-meta sh-status-line">{statusLine(presence, st)}{st.pause ? ' · notifications paused' : ''}</div>}
    {PRESENCE.map(([id, label, cls]) => (
      <MenuItem key={id} role="menuitemradio" aria-checked={presence === id} onClick={() => pick(id)} right={presence === id && <Check size={16} strokeWidth={SW} aria-hidden="true" />}>
        <span className="sh-row"><span className={cx('sh-dot', `sh-status--${cls}`)} aria-hidden="true" />{label}{id === 'away' && routing.requireReason ? '…' : ''}</span>
      </MenuItem>
    ))}
    <MenuItem icon={AlarmClock} onClick={() => chrome.openDialog('status')}>Clear after and pause…</MenuItem>
    <MenuSep />
    <MenuItem onClick={() => navigate(`/team/directory?member=${encodeURIComponent(ME.name)}`)}>My profile</MenuItem>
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

/** My status. Shared (data/workspace presenceStore) so the inbox operators list and Team pages show it too. */
export function usePresence() {
  const [presence] = useStore(presenceStore)
  return { presence, setPresence: (p) => setMyStatus(p) }
}

const STATUS_LABEL = Object.fromEntries(PRESENCE.map(([id, l]) => [id, l]))
/** Set status with a reason, "clear after" and "pause notifications" (Slack, Intercom, Zendesk). */
function StatusDialog({ initial, onClose }) {
  const navigate = useNavigate()
  const st = statusStore.get()
  const routing = useRouting()
  const [p, setP] = useState(initial ?? presenceStore.get())
  const [reason, setReason] = useState(st.reason && st.reason !== 'Inactive' ? st.reason : '')
  const [clear, setClear] = useState(st.clearLabel && st.clearLabel !== "Don't clear" ? st.clearLabel : p === 'online' ? "Don't clear" : '30 minutes')
  const [pause, setPause] = useState(!!st.pause)
  const needReason = p === 'away' && routing.requireReason && !reason
  const save = () => {
    if (needReason) return
    setMyStatus(p, { reason: reason || null, clear, pause })
    const row = statusStore.get()
    onClose()
    appToast(`Status set to ${STATUS_LABEL[p]}${row.reason ? ` · ${row.reason}` : ''}${row.clearAt ? ` until ${row.clearAt}` : ''}${row.pause ? ' · notifications paused' : ''}`)
  }
  const blocked = p !== 'online' && routing.awayStopsAssign
  return (
    <Dialog open onClose={onClose} title="Set your status" desc="Your team sees it in Team chat, Who's on now and the inbox."
      footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={needReason} onClick={save}>Set status</Btn></>}>
      <form className="sh-form" onSubmit={(e) => { e.preventDefault(); save() }}>
        <fieldset className="sh-status-pick">
          <legend className="vela-field__label">Status</legend>
          {PRESENCE.map(([id, label, cls]) => (
            <label key={id} className="vela-check vela-check--radio">
              <input type="radio" name="sh-status" value={id} checked={p === id} onChange={() => { setP(id); if (id === 'online') { setClear("Don't clear"); setPause(false) } }} />
              <span className="vela-check__box" />
              <span className="sh-row"><span className={cx('sh-dot', `sh-status--${cls}`)} aria-hidden="true" />{label}</span>
            </label>
          ))}
        </fieldset>
        {p === 'away' && (
          <Field label="Reason" hint={routing.requireReason ? 'Required. Shown to your team and in attendance.' : 'Optional. Shown to your team.'}>
            {(id) => <Pick id={id} value={reason} onChange={(e) => setReason(e.target.value)} options={[['', 'Choose a reason'], ...AWAY_REASONS.map((r) => [r, r])]} />}
          </Field>
        )}
        {p !== 'online' && (<>
          <Field label="Clear after" hint="Your status goes back to Online then.">
            {(id) => <Select id={id} value={clear} onChange={(e) => setClear(e.target.value)} options={CLEAR_AFTER.map(([l]) => l)} />}
          </Field>
          <label className="vela-check">
            <input type="checkbox" checked={pause} onChange={(e) => setPause(e.target.checked)} />
            <span className="vela-check__box" />
            <span>Pause notifications until then <span className="ez-meta">(SLA breaches still come through)</span></span>
          </label>
        </>)}
        {blocked && (
          <div className="vela-alert vela-alert--info" role="status">
            <span className="ez-meta sh-wraptext">
              You get no new conversations or round-robin tasks while you are {STATUS_LABEL[p].toLowerCase()}.
              {p === 'away' && routing.reassignAtShiftEnd ? ' Your open conversations go back to your team.' : ''}{' '}
              <button type="button" className="vela-btn vela-btn--link" onClick={() => { onClose(); navigate('/team/on-now?rules=1') }}>Status rules</button>
            </span>
          </div>
        )}
      </form>
    </Dialog>
  )
}

/** Shortcuts that exist in the shell. Keep in sync with useChrome() and the sidebar. */
export const SHORTCUTS = [
  ['General', [[[MOD, 'K'], 'Open search and commands'], [['?'], 'Show keyboard shortcuts'], [['Esc'], 'Close a dialog, menu or panel']]],
  ['In search', [[['↑', '↓'], 'Move through results'], [['Enter'], 'Open the highlighted result']]],
  ['Ask AI', [[['Enter'], 'Send your question'], [['Shift', 'Enter'], 'New line']]],
]

const PREF_ROWS = ['Mentions', 'Assigned to me', 'SLA warnings', 'Shift swaps and handovers', 'Announcements']
const prefsStore = createStore({ rows: PREF_ROWS.map((_, i) => [true, i < 3, i < 2]), digest: 'Every hour', quiet: 'Outside my shift' })
function Prefs({ onClose }) {
  const [saved, save] = useStore(prefsStore)
  const [p, setP] = useState(saved)
  const flip = (r, c) => setP((x) => ({ ...x, rows: x.rows.map((row, i) => (i === r ? row.map((v, k) => (k === c ? !v : v)) : row)) }))
  const dirty = JSON.stringify(p) !== JSON.stringify(saved)
  return (
    <Dialog open onClose={onClose} size="lg" title="Notification preferences" desc="Choose where each kind of notification reaches you."
      footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={!dirty} onClick={() => { save(p); onClose(); appToast('Notification preferences saved') }}>Save preferences</Btn></>}>
      <div className="sh-form">
        <div className="ez-table-wrap"><div className="ez-table-scroll">
          <table className="ez-table sh-prefs">
            <thead><tr><th scope="col">Notification</th><th scope="col">In app</th><th scope="col">Email</th><th scope="col">Desktop</th></tr></thead>
            <tbody>{PREF_ROWS.map((r, i) => (
              <tr key={r}><td>{r}</td>
                {['in app', 'by email', 'on desktop'].map((w, c) => <td key={w}><input type="checkbox" className="ez-checkbox" checked={p.rows[i][c]} onChange={() => flip(i, c)} aria-label={`${r} ${w}`} /></td>)}
              </tr>
            ))}</tbody>
          </table>
        </div></div>
        <div className="sh-form-grid">
          <Field label="Email digest">{(id) => <Select id={id} value={p.digest} onChange={(e) => setP((x) => ({ ...x, digest: e.target.value }))} options={['Every hour', 'Daily at 08:00', 'Off']} />}</Field>
          <Field label="Quiet hours" hint="Only SLA warnings come through">{(id) => <Select id={id} value={p.quiet} onChange={(e) => setP((x) => ({ ...x, quiet: e.target.value }))} options={['Outside my shift', '22:00–07:00', 'Off']} />}</Field>
        </div>
      </div>
    </Dialog>
  )
}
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
  if (dialog === 'prefs') return <Prefs onClose={closeDialog} />
  if (dialog === 'status' || dialog === 'status-away') return <StatusDialog initial={dialog === 'status-away' ? 'away' : undefined} onClose={closeDialog} />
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

/**
 * The shell's timers: snoozed notifications come back, a status with "clear after" clears itself, and automatic away
 * sets Away after the workspace's inactivity limit (and back to Online on the next activity).
 */
function useStatusClock() {
  const last = useRef(Date.now())
  useEffect(() => {
    const active = () => {
      last.current = Date.now()
      const st = statusStore.get()
      if (st.auto && presenceStore.get() === 'away') { setMyStatus('online'); appToast('Welcome back · your status is Online again') }
    }
    const tick = () => {
      const back = wakeSnoozed()
      if (back.length === 1) appToast(`Snoozed notification is back: ${back[0].who}`)
      else if (back.length > 1) appToast(`${back.length} snoozed notifications are back`)
      const st = statusStore.get()
      if (st.clearAt) {
        const [h, m] = st.clearAt.split(':').map(Number)
        if (demoNow() >= h * 60 + m) { setMyStatus('online'); appToast(`Status cleared at ${st.clearAt} · you are Online`) }
      }
      const mins = routingStore.get().autoAwayMins
      if (mins && presenceStore.get() === 'online' && Date.now() - last.current > mins * 60000) {
        setMyStatus('away', { reason: 'Inactive', auto: true })
        appToast(`No activity for ${mins} minutes · status set to Away`)
      }
    }
    const evs = ['pointerdown', 'keydown', 'mousemove']
    let throttle = 0
    const onAct = () => { const n = Date.now(); if (n - throttle > 5000) { throttle = n; active() } }
    evs.forEach((e) => document.addEventListener(e, onAct, { passive: true }))
    const id = setInterval(tick, 15000)
    return () => { clearInterval(id); evs.forEach((e) => document.removeEventListener(e, onAct)) }
  }, [])
}

/** All shell state: palette, Ask AI, quick create, dialogs, notifications, toast, sign-out. Ctrl/Cmd+K and ? wired. */
export function useChrome({ where = 'this page', theme, onToggleTheme } = {}) {
  const [cmdk, setCmdk] = useState(false)
  const [ai, setAi] = useState(false)
  const [seed, setSeed] = useState(null)
  const [create, setCreate] = useState(null)
  const [prefill, setPrefill] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [notifs, setNotifs] = useStore(notifStore)
  const [signedOut, setSignedOut] = useState(false)
  useStatusClock()
  useEffect(() => {
    const h = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdk(true); return }
      const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]')
      if (e.key === '?' && !typing && !e.metaKey && !e.ctrlKey && !document.querySelector('.vela-overlay, .ez-sheet, .overlay, .drawer')) { e.preventDefault(); setDialog('keys') }
    }
    document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h)
  }, [])
  return {
    cmdk, ai, seed, create, prefill, dialog, notifs, setNotifs, signedOut, where, theme, toggleTheme: onToggleTheme,
    unread: unreadCount(notifs),
    openSearch: useCallback(() => setCmdk(true), []), closeSearch: useCallback(() => setCmdk(false), []),
    openAI: useCallback(() => setAi(true), []), closeAI: useCallback(() => setAi(false), []),
    askAI: useCallback((text) => { setAi(true); setSeed({ text, n: Date.now() }) }, []),
    openCreate: useCallback((kind, fields = null) => { setPrefill(fields); setCreate(kind) }, []), closeCreate: useCallback(() => setCreate(null), []),
    openDialog: useCallback((d) => setDialog(d), []), closeDialog: useCallback(() => setDialog(null), []),
    toast: appToast,
    signOut: useCallback(() => setSignedOut(true), []), signIn: useCallback(() => setSignedOut(false), []),
  }
}
export function ShellOverlays({ chrome }) {
  return (<>
    <CommandPalette open={chrome.cmdk} onClose={chrome.closeSearch} onCreate={chrome.openCreate} onAsk={chrome.askAI} chrome={chrome} />
    <AskAI open={chrome.ai} onClose={chrome.closeAI} where={chrome.where} seed={chrome.seed} />
    {chrome.create && <CreateForm key={chrome.create} kind={chrome.create} prefill={chrome.prefill} onClose={chrome.closeCreate} toast={chrome.toast} />}
    <Dialogs chrome={chrome} />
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

