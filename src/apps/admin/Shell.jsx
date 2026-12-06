// Super admin shell on the EzyDesk design system (DESIGN.md, src/styles/ezydesk.css):
// .ez-shell > .ez-sidebar (240px, grouped nav with .ez-nav-item dropdowns) or .ez-rail (64px, .ez-flyout)
// + .ez-main > .ez-topbar (breadcrumb, search Ctrl K, notifications, staff profile) + .ez-content.
// Admin-only pieces live in admin-shell.css (prefix adm-).
//
// Exports for pages:
//   useImpersonation() -> { active, start(org, { reason, ticket, minutes, access, notify, basis }), stop(), log }
//     active: { org, reason, ticket, by, startedAt, access, minutes, notify } | null   (org = an ORGS entry from data.js)
//     log: impersonation sessions started in this tab, newest first: { id, org, reason, by, startedAt, endedAt, access, minutes }
//     Start sessions through <ImpersonateDialog> (admin-kit.jsx) so every page asks the same questions.
//   toast(text, action?)  -> the one app toast (pages/settings/toast.js, .ez-toast bottom left).
//     action: { label, onClick } adds a button; a tone string from older calls is accepted and ignored.
//   toastUndo(text, undo) -> toast with an Undo button, for reversible actions.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search, Sun, Moon, ChevronRight, X, ExternalLink, Eye, LogOut, ShieldUser, CornerDownLeft, Bell,
  PanelLeftClose, PanelLeftOpen, Menu as MenuIcon, TriangleAlert, LifeBuoy, ShieldAlert, CreditCard, Receipt,
} from 'lucide-react'
import { ADMIN_GROUPS, ADMIN_SECTIONS, findAdminSection, adminPages } from './nav'
import { STAFF_ME } from './data'
import { toast as appToast, toastUndo as appToastUndo } from '../../pages/settings/toast'
import { useOrgs, useNavCounts, logAudit, nowLabel, impPolicyStore } from './store'
import { cx } from '../../components/ui'
import './admin-shell.css'

const SW = 1.8 // icon stroke width (DESIGN.md)

/* ================= shared stores (module level: survive page changes) ================= */
function createStore(initial) {
  let state = initial
  const subs = new Set()
  return {
    get: () => state,
    set: (fn) => { state = typeof fn === 'function' ? fn(state) : fn; subs.forEach((s) => s()) },
    subscribe: (s) => { subs.add(s); return () => subs.delete(s) },
  }
}
const ss = {
  get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)) } catch { return null } },
  set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)) } catch { /* ignore */ } },
}
const ls = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem(k, v) } catch { /* ignore */ } },
}

const impStore = createStore({ active: ss.get('ezy-admin-imp'), log: ss.get('ezy-admin-imp-log') ?? [] })
const minutesLeft = (session) => Math.max(0, Math.ceil(session.minutes - (Date.now() - session.startedMs) / 60000))

function startSession(org, opts) {
  const o = typeof opts === 'string' ? { reason: opts } : (opts ?? {})
  const policy = impPolicyStore.get()
  const minutes = Math.min(Number(o.minutes) || 30, policy.maxMinutes)
  const access = org.status === 'suspended' ? 'Read-only' : (o.access ?? (policy.readOnly ? 'Read-only' : 'Read and write'))
  const session = { id: `imp-${Date.now()}`, org: { id: org.id, name: org.name, domain: org.domain, owner: org.owner }, reason: o.reason?.trim() || 'Support request', ticket: o.ticket?.trim() || null, by: STAFF_ME.name,
    startedAt: nowLabel(), startedMs: Date.now(), endedAt: null, access, minutes, notify: o.notify ?? policy.notify }
  impStore.set((st) => ({ active: session, log: [session, ...st.log.map((l) => (l.endedAt ? l : { ...l, endedAt: nowLabel() }))] }))
  logAudit({ action: 'Impersonated', org: org.id, target: `${org.owner} (owner)`, reason: session.ticket ? `${session.ticket} · ${session.reason}` : session.reason,
    after: { ticket: session.ticket ?? 'none', mode: access.toLowerCase(), max_length: `${minutes} min`, access: o.basis ?? 'customer grant', owner_notified: session.notify ? 'yes' : 'no' } })
  return session
}
function stopSession(why = 'ended by staff') {
  const cur = impStore.get().active
  if (!cur) return
  impStore.set((st) => ({ active: null, log: st.log.map((l) => (l.id === cur.id ? { ...l, endedAt: nowLabel() } : l)) }))
  logAudit({ action: 'Impersonation ended', org: cur.org.id, target: `${cur.org.owner} (owner)`, reason: cur.reason, detail: `Session ${why}` })
}
export function useImpersonation() {
  const s = useSyncExternalStore(impStore.subscribe, impStore.get)
  return { active: s.active, log: s.log, start: startSession, stop: stopSession }
}
impStore.subscribe(() => { const s = impStore.get(); ss.set('ezy-admin-imp', s.active); ss.set('ezy-admin-imp-log', s.log) })

/* The one toast (shared with the dashboard): .ez-toast, bottom left. */
export const toast = (text, action) => appToast(text, action && typeof action === 'object' ? action : undefined)
export const toastUndo = appToastUndo

/* ================= navigation model ================= */
const SECTIONS = ADMIN_GROUPS.map((g) => ({
  ...g,
  items: g.sections.map((id) => {
    const s = findAdminSection(id)
    const pages = adminPages(s).map((p) => ({ ...p, key: `${s.id}/${p.slug}`, to: `/${s.id}/${p.slug}` }))
    return { ...s, pages, to: pages[0].to }
  }),
}))
const ALL_ITEMS = SECTIONS.flatMap((g) => g.items)
const groupOf = (sid) => SECTIONS.find((g) => g.sections.includes(sid)) ?? SECTIONS[0]

/* Sidebar counts stay quiet: only the queues someone has to work today. */
const COUNT_PAGES = ['dashboard/alerts', 'support/inbox', 'security/abuse', 'staff/approvals']
const sectionCountIn = (counts) => (it) => it.pages.filter((p) => COUNT_PAGES.includes(p.key)).reduce((n, p) => n + (counts[p.key] ?? 0), 0) || null
const pageCountIn = (counts) => (p) => (COUNT_PAGES.includes(p.key) ? counts[p.key] || null : null)

function useMedia(query) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query); const h = () => setOn(mq.matches)
    h(); mq.addEventListener('change', h); return () => mq.removeEventListener('change', h)
  }, [query])
  return on
}

/** Click-outside / Escape popover state. */
function usePop() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const down = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const key = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])
  return { open, setOpen, ref }
}

/* ================= sidebar (open) ================= */
function Brand({ compact }) {
  return (
    <Link to="/dashboard/home" className={cx('ez-workspace', 'adm-brand', compact && 'adm-brand--compact')} aria-label="EzyDesk admin home">
      <span className="ez-workspace__logo" aria-hidden="true">Ez</span>
      {!compact && <span className="ez-workspace__name">EzyDesk</span>}
      {!compact && <span className="vela-badge vela-badge--neutral" title="EzyDesk super admin">Super admin</span>}
    </Link>
  )
}

function Sidebar({ sectionId, activeKey, onNavigate, onCollapse, onClose, theme, onToggleTheme, className }) {
  const counts = useNavCounts()
  const sectionCount = sectionCountIn(counts); const pageCount = pageCountIn(counts)
  const [expanded, setExpanded] = useState(() => new Set([sectionId]))
  useEffect(() => { setExpanded((s) => (s.has(sectionId) ? s : new Set(s).add(sectionId))) }, [sectionId])
  const toggle = (id) => setExpanded((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  return (
    <aside className={cx('ez-sidebar', 'adm-sidebar', className)} aria-label="Admin navigation">
      <div className="ez-sidebar__head">
        <Brand />
        {onCollapse && <button className="vela-iconbtn vela-iconbtn--sm" aria-label="Collapse sidebar" title="Collapse sidebar" onClick={onCollapse}><PanelLeftClose strokeWidth={SW} /></button>}
        {onClose && <button className="vela-iconbtn vela-iconbtn--sm" aria-label="Close menu" onClick={onClose}><X strokeWidth={SW} /></button>}
      </div>
      <nav className="ez-sidebar__nav" aria-label="Admin">
        {SECTIONS.map((g) => (
          <div key={g.id} className="adm-nav-group" role="group" aria-labelledby={g.items.length > 1 ? `adm-g-${g.id}` : undefined}>
            {g.items.length > 1 && <div className="ez-overline adm-nav-label" id={`adm-g-${g.id}`}>{g.label}</div>}
            {g.items.map((it) => {
              const Icon = it.icon
              const count = sectionCount(it)
              if (it.pages.length === 1) {
                const on = it.id === sectionId
                return (
                  <Link key={it.id} to={it.to} className="ez-nav-item" aria-current={on ? 'page' : undefined} onClick={onNavigate}>
                    <Icon strokeWidth={SW} aria-hidden="true" /><span className="adm-grow adm-truncate">{it.label}</span>
                    {count && <span className="ez-nav-item__count">{count}</span>}
                  </Link>
                )
              }
              const open = expanded.has(it.id)
              return (
                <div key={it.id}>
                  <button className="ez-nav-item" aria-expanded={open} aria-controls={`adm-sub-${it.id}`} onClick={() => toggle(it.id)}>
                    <Icon strokeWidth={SW} aria-hidden="true" /><span className="adm-grow adm-truncate">{it.label}</span>
                    {count && !open && <span className="ez-nav-item__count">{count}</span>}
                    <ChevronRight className="ez-nav-item__chev" strokeWidth={SW} aria-hidden="true" />
                  </button>
                  {open && (
                    <div className="ez-subnav" id={`adm-sub-${it.id}`}>
                      {it.pages.map((p) => (
                        <Link key={p.key} to={p.to} className="ez-subnav__item" aria-current={p.key === activeKey ? 'page' : undefined} onClick={onNavigate}>
                          <span className="adm-grow adm-truncate">{p.label}</span>
                          {pageCount(p) && <span className="ez-nav-item__count">{pageCount(p)}</span>}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="ez-sidebar__foot">
        <a className="ez-nav-item" href="index.html" target="_blank" rel="noreferrer">
          <ExternalLink strokeWidth={SW} aria-hidden="true" /><span className="adm-grow">Open EzyDesk dashboard</span>
        </a>
        <button className="ez-nav-item" onClick={onToggleTheme}>
          {theme === 'dark' ? <Sun strokeWidth={SW} aria-hidden="true" /> : <Moon strokeWidth={SW} aria-hidden="true" />}
          <span className="adm-grow">{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
        </button>
      </div>
    </aside>
  )
}

/* ================= sidebar (collapsed rail) ================= */
function Rail({ sectionId, activeKey, onExpand }) {
  const counts = useNavCounts()
  const sectionCount = sectionCountIn(counts); const pageCount = pageCountIn(counts)
  const [fly, setFly] = useState(null) // { id, top, left, sticky }
  const timer = useRef(0)
  const flyRef = useRef(null)
  const close = useCallback(() => { clearTimeout(timer.current); setFly(null) }, [])
  const openFor = (id, el, sticky) => {
    clearTimeout(timer.current)
    const r = el.getBoundingClientRect()
    setFly({ id, top: Math.max(8, Math.min(r.top - 8, window.innerHeight - 320)), left: r.right + 8, sticky })
  }
  const hoverIn = (id, el) => { clearTimeout(timer.current); timer.current = setTimeout(() => openFor(id, el, false), 120) }
  const hoverOut = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setFly((f) => (f?.sticky ? f : null)), 220) }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { close() }, [activeKey, close])
  useEffect(() => {
    if (!fly) return
    const down = (e) => { if (!flyRef.current?.contains(e.target) && !e.target.closest?.('.adm-rail')) close() }
    const key = (e) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [fly, close])
  const flyItem = fly && ALL_ITEMS.find((i) => i.id === fly.id)

  return (
    <nav className="ez-rail adm-rail" aria-label="Admin">
      <div className="adm-rail__head"><Brand compact /></div>
      <div className="adm-rail__nav">
        {SECTIONS.map((g, gi) => (
          <div key={g.id} className="adm-rail__group" role="group" aria-label={g.label}>
            {gi > 0 && <span className="adm-rail__sep" aria-hidden="true" />}
            {g.items.map((it) => {
              const Icon = it.icon
              const on = it.id === sectionId
              const count = sectionCount(it)
              const body = <><Icon strokeWidth={SW} aria-hidden="true" />{count && <span className="ez-rail__count">{count}</span>}</>
              if (it.pages.length === 1) {
                return <Link key={it.id} to={it.to} className="ez-rail__item" aria-current={on ? 'page' : undefined} aria-label={it.label} title={it.label}>{body}</Link>
              }
              return (
                <button key={it.id} className="ez-rail__item" aria-current={on ? 'page' : undefined} aria-label={`${it.label} pages`} aria-expanded={fly?.id === it.id}
                  onMouseEnter={(e) => hoverIn(it.id, e.currentTarget)} onMouseLeave={hoverOut}
                  onClick={(e) => (fly?.id === it.id && fly.sticky ? close() : openFor(it.id, e.currentTarget, true))}>{body}</button>
              )
            })}
          </div>
        ))}
      </div>
      <div className="adm-rail__foot">
        <button className="ez-rail__item" aria-label="Expand sidebar" title="Expand sidebar" onClick={onExpand}><PanelLeftOpen strokeWidth={SW} /></button>
      </div>
      {flyItem && (
        <div ref={flyRef} className="ez-flyout adm-flyout" style={{ top: fly.top, left: fly.left }} role="menu" aria-label={flyItem.label}
          onMouseEnter={() => clearTimeout(timer.current)} onMouseLeave={hoverOut}>
          <div className="ez-flyout__title">{flyItem.label}</div>
          {flyItem.pages.map((p) => (
            <Link key={p.key} to={p.to} role="menuitem" className="ez-subnav__item adm-flyout__item" aria-current={p.key === activeKey ? 'page' : undefined} onClick={close}>
              <span className="adm-grow adm-truncate">{p.label}</span>
              {pageCount(p) && <span className="ez-nav-item__count">{pageCount(p)}</span>}
            </Link>
          ))}
        </div>
      )}
    </nav>
  )
}

/* ================= topbar pieces ================= */
function Crumb({ section, page }) {
  const [orgs] = useOrgs()
  const [params] = useSearchParams()
  const openOrg = section.id === 'orgs' && orgs.find((o) => o.id === params.get('org'))
  const item = ALL_ITEMS.find((i) => i.id === section.id)
  const cur = item.pages.find((p) => p.slug === page)
  const group = groupOf(section.id)
  const multi = item.pages.length > 1
  return (
    <nav className="vela-breadcrumb adm-crumb" aria-label="Breadcrumb">
      {group.items.length > 1 && <span className="adm-crumb__group">{group.label}</span>}
      {group.items.length > 1 && <span className="vela-breadcrumb__sep adm-crumb__group" aria-hidden="true"><ChevronRight strokeWidth={SW} /></span>}
      {multi ? <Link to={item.to} className="adm-crumb__section adm-truncate">{item.label}</Link> : <span className="vela-breadcrumb__current adm-truncate" aria-current="page">{item.label}</span>}
      {multi && cur && <span className="vela-breadcrumb__sep adm-crumb__section" aria-hidden="true"><ChevronRight strokeWidth={SW} /></span>}
      {multi && cur && (openOrg ? <Link to={cur.to} className="adm-crumb__section adm-truncate">{cur.label}</Link> : <span className="vela-breadcrumb__current adm-truncate" aria-current="page">{cur.label}</span>)}
      {openOrg && <span className="vela-breadcrumb__sep" aria-hidden="true"><ChevronRight strokeWidth={SW} /></span>}
      {openOrg && <span className="vela-breadcrumb__current adm-truncate" aria-current="page">{openOrg.name}</span>}
    </nav>
  )
}

/* Search: admin pages and organizations by name or domain. Ctrl K focuses it. */
const PAGE_INDEX = ADMIN_SECTIONS.flatMap((s) => adminPages(s).map((p) => ({ kind: 'page', label: p.label, sub: s.label, to: `/${s.id}/${p.slug}`, icon: s.icon })))
const initials = (n) => n.split(/\s+/).filter((w) => /^[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

function AdminSearch({ compact }) {
  const navigate = useNavigate()
  const [ORGS] = useOrgs()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [cur, setCur] = useState(0)
  const box = useRef(null)
  const input = useRef(null)
  const focus = () => { setOpen(true); setTimeout(() => input.current?.focus(), 0) }
  useEffect(() => {
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); focus() } }
    const down = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('keydown', k); document.addEventListener('mousedown', down)
    return () => { document.removeEventListener('keydown', k); document.removeEventListener('mousedown', down) }
  }, [])
  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const orgs = ORGS.filter((o) => !s || `${o.name} ${o.domain} ${o.owner}`.toLowerCase().includes(s)).slice(0, s ? 6 : 4)
      .map((o) => ({ kind: 'org', label: o.name, sub: o.domain, to: `/orgs/all?org=${o.id}` }))
    const pages = PAGE_INDEX.filter((p) => !s || `${p.label} ${p.sub}`.toLowerCase().includes(s)).slice(0, s ? 8 : 4)
    return [...orgs, ...pages]
  }, [q, ORGS])
  useEffect(() => setCur(0), [q])
  const go = (r) => { navigate(r.to); setOpen(false); setQ(''); input.current?.blur() }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCur((c) => Math.min(c + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCur((c) => Math.max(c - 1, 0)) }
    else if (e.key === 'Enter' && results[cur]) go(results[cur])
    else if (e.key === 'Escape') { setOpen(false); input.current?.blur() }
  }
  const orgs = results.filter((r) => r.kind === 'org')
  const pages = results.filter((r) => r.kind === 'page')
  const row = (r) => {
    const i = results.indexOf(r)
    const Icon = r.icon
    return (
      <button key={r.to} id={`adm-sr-${i}`} role="option" aria-selected={i === cur} className={cx('ez-menu__item', 'adm-sr', i === cur && 'adm-sr--on')} onMouseEnter={() => setCur(i)} onClick={() => go(r)}>
        {r.kind === 'org' ? <span className="adm-org-logo sm" aria-hidden="true">{initials(r.label)}</span> : <Icon strokeWidth={SW} aria-hidden="true" />}
        <span className="adm-grow adm-truncate"><span className="adm-sr__label">{r.label}</span> <span className="adm-sr__sub">{r.sub}</span></span>
        {i === cur && <CornerDownLeft size={14} strokeWidth={SW} aria-hidden="true" className="adm-sr__enter" />}
      </button>
    )
  }
  return (
    <div className={cx('adm-search', compact && 'adm-search--compact', open && 'adm-search--open')} ref={box}>
      {compact && !open && <button className="vela-iconbtn" aria-label="Search organizations and admin pages" onClick={focus}><Search strokeWidth={SW} /></button>}
      {(!compact || open) && (
        <div className="vela-input-group">
          <span className="vela-input-group__icon"><Search strokeWidth={SW} aria-hidden="true" /></span>
          <input ref={input} className="vela-input vela-input--sm vela-input--has-icon adm-search__input" value={q} placeholder="Search organizations and pages" aria-label="Search organizations and admin pages"
            role="combobox" aria-expanded={open} aria-controls="adm-search-list" aria-activedescendant={open && results.length ? `adm-sr-${cur}` : undefined}
            onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onKeyDown={onKey} />
          {!compact && <kbd className="adm-search__kbd">Ctrl K</kbd>}
        </div>
      )}
      {open && (
        <div className="ez-menu adm-search__pop" id="adm-search-list" role="listbox" aria-label="Search results">
          {results.length === 0 && <div className="adm-search__empty">Nothing matches “{q}”. Try an organization name, domain or page.</div>}
          {orgs.length > 0 && <div className="ez-overline adm-menu-label">Organizations</div>}
          {orgs.map(row)}
          {pages.length > 0 && <div className="ez-overline adm-menu-label">Admin pages</div>}
          {pages.map(row)}
        </div>
      )}
    </div>
  )
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const notifsFor = (counts) => [
  { id: 'a1', icon: TriangleAlert, text: 'Northwind health dropped to 38', time: '12m', to: '/orgs/all?org=northwind' },
  { id: 'a2', icon: CreditCard, text: 'SSLCommerz IPN callbacks delayed', time: '40m', to: '/payments/gateways' },
  { id: 'a5', icon: Receipt, text: 'Hoshi payment failed: card expired', time: '2d', to: '/billing/recovery' },
  counts['security/abuse'] > 0 && { id: 'a3', icon: ShieldAlert, text: `${plural(counts['security/abuse'], 'abuse report needs', 'abuse reports need')} review`, time: '1h', to: '/security/abuse' },
  counts['support/inbox'] > 0 && { id: 'a4', icon: LifeBuoy, text: `${plural(counts['support/inbox'], 'support request is', 'support requests are')} waiting`, time: '2h', to: '/support/inbox' },
].filter(Boolean)
function Notifications() {
  const navigate = useNavigate()
  const pop = usePop()
  const NOTIFS = notifsFor(useNavCounts())
  const [read, setRead] = useState(() => new Set(['a4']))
  const unread = new Set(NOTIFS.filter((n) => !read.has(n.id)).map((n) => n.id))
  const markRead = (ids) => setRead((r) => new Set([...r, ...ids]))
  return (
    <div className="adm-pop" ref={pop.ref}>
      <button className="vela-iconbtn adm-bell" aria-label={unread.size ? `Notifications, ${unread.size} unread` : 'Notifications'} aria-expanded={pop.open} onClick={() => pop.setOpen((o) => !o)}>
        <Bell strokeWidth={SW} />{unread.size > 0 && <span className="ez-unread-dot adm-bell__dot" aria-hidden="true" />}
      </button>
      {pop.open && (
        <div className="ez-menu adm-pop__menu adm-notifs">
          <div className="adm-notifs__head">
            <span className="ez-section-title">Notifications</span>
            <button className="vela-btn vela-btn--link vela-btn--sm" disabled={!unread.size} onClick={() => markRead(NOTIFS.map((n) => n.id))}>Mark all read</button>
          </div>
          {NOTIFS.map((n) => {
            const Icon = n.icon
            return (
              <button key={n.id} className={cx('ez-menu__item', 'adm-notif', unread.has(n.id) && 'adm-notif--unread')}
                onClick={() => { markRead([n.id]); pop.setOpen(false); navigate(n.to) }}>
                <Icon strokeWidth={SW} aria-hidden="true" />
                <span className="adm-grow adm-truncate">{n.text}</span>
                <span className="ez-row__time">{n.time}</span>
                {unread.has(n.id) ? <span className="ez-unread-dot" aria-label="Unread" /> : <span className="adm-notif__dot-space" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function StaffMenu({ theme, onToggleTheme }) {
  const pop = usePop()
  const me = initials(STAFF_ME.name)
  return (
    <div className="adm-pop" ref={pop.ref}>
      <button className="adm-me" aria-label={`${STAFF_ME.name}, account menu`} aria-expanded={pop.open} onClick={() => pop.setOpen((o) => !o)}>
        <span className="vela-avatar vela-avatar--sm ez-tint-indigo" aria-hidden="true">{me}</span>
      </button>
      {pop.open && (
        <div className="ez-menu adm-pop__menu adm-me__menu" onClick={(e) => e.target.closest('.ez-menu__item') && pop.setOpen(false)}>
          <div className="adm-me__head">
            <span className="vela-avatar vela-avatar--md ez-tint-indigo" aria-hidden="true">{me}</span>
            <div className="adm-grow"><div className="ez-row-title">{STAFF_ME.name}</div><div className="ez-meta">{STAFF_ME.role} · EzyDesk staff</div></div>
          </div>
          <div className="ez-menu__sep" />
          <Link className="ez-menu__item" to="/staff/members"><ShieldUser strokeWidth={SW} aria-hidden="true" />My staff profile</Link>
          <button className="ez-menu__item" onClick={onToggleTheme}>{theme === 'dark' ? <Sun strokeWidth={SW} aria-hidden="true" /> : <Moon strokeWidth={SW} aria-hidden="true" />}{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
          <a className="ez-menu__item" href="index.html" target="_blank" rel="noreferrer"><ExternalLink strokeWidth={SW} aria-hidden="true" />Open EzyDesk dashboard</a>
        </div>
      )}
    </div>
  )
}

function ImpersonationBanner() {
  const { active, stop } = useImpersonation()
  const [, tick] = useState(0)
  useEffect(() => {
    if (!active) return
    const check = () => {
      if (minutesLeft(active) <= 0) { stop('ended automatically at the time limit'); toast(`Impersonation of ${active.org.name} ended: time limit reached`) } else tick((n) => n + 1)
    }
    const id = setInterval(check, 15000); check()
    return () => clearInterval(id)
  }, [active, stop])
  if (!active) return null
  const left = minutesLeft(active)
  return (
    <div className="adm-imp" role="region" aria-label="Impersonation session">
      <Eye className="adm-imp__icon" size={16} strokeWidth={SW} aria-hidden="true" />
      <span className="adm-imp__text">
        <span>Viewing as <b>{active.org.name}</b> · {active.access ?? 'Read-only'}</span>
        <span className="adm-imp__reason adm-truncate">· {active.ticket ? `${active.ticket} · ` : ''}{active.reason}</span>
        <span className="adm-imp__meta">· started <span className="ez-mono">{active.startedAt.replace('Today ', '')}</span> by {active.by.split(' ')[0]} · ends in <span className="ez-mono">{left} min</span> · logged</span>
      </span>
      {active.org.id === 'acme' && <a className="vela-btn vela-btn--ghost vela-btn--sm adm-imp__open" href="index.html" target="_blank" rel="noreferrer">Open their workspace<ExternalLink strokeWidth={SW} aria-hidden="true" /></a>}
      <button className="vela-btn vela-btn--secondary vela-btn--sm" onClick={() => { stop(); toast(`Impersonation of ${active.org.name} ended`) }}><LogOut strokeWidth={SW} aria-hidden="true" />End session</button>
    </div>
  )
}

/* ================= shell ================= */
export default function Shell({ section, page, theme, onToggleTheme, children }) {
  const activeKey = `${section.id}/${page}`
  const mobile = useMedia('(max-width: 899px)')
  const [collapsed, setCollapsed] = useState(() => ls.get('ezy-admin-rail', '0') === '1')
  useEffect(() => { ls.set('ezy-admin-rail', collapsed ? '1' : '0') }, [collapsed])

  const [drawer, setDrawer] = useState(false)
  useEffect(() => { setDrawer(false) }, [activeKey, mobile])
  useEffect(() => {
    if (!drawer) return
    const key = (e) => { if (e.key === 'Escape') setDrawer(false) }
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key)
  }, [drawer])

  const mainRef = useRef(null)
  useEffect(() => { mainRef.current?.scrollTo?.(0, 0) }, [activeKey])

  return (
    <div className="adm-app">
      <a className="adm-skip vela-btn vela-btn--secondary vela-btn--sm" href="#adm-main" onClick={(e) => { e.preventDefault(); document.getElementById('adm-main')?.focus() }}>Skip to content</a>
      <ImpersonationBanner />
      <div className="ez-shell adm-shell">
        {!mobile && (collapsed
          ? <Rail sectionId={section.id} activeKey={activeKey} onExpand={() => setCollapsed(false)} />
          : <Sidebar sectionId={section.id} activeKey={activeKey} onCollapse={() => setCollapsed(true)} theme={theme} onToggleTheme={onToggleTheme} />)}

        <div className="ez-main adm-main" ref={mainRef}>
          <header className="ez-topbar adm-topbar">
            {mobile && <button className="vela-iconbtn" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}><MenuIcon strokeWidth={SW} /></button>}
            <div className="adm-topbar__left"><Crumb section={section} page={page} /></div>
            <AdminSearch compact={mobile} />
            <div className="adm-topbar__right">
              <Notifications />
              <StaffMenu theme={theme} onToggleTheme={onToggleTheme} />
            </div>
          </header>
          <main className="ez-content adm-content" id="adm-main" tabIndex={-1}>{children}</main>
        </div>

        {mobile && drawer && (<>
          <div className="adm-scrim" onClick={() => setDrawer(false)} />
          <div className="adm-drawer" role="dialog" aria-modal="true" aria-label="Menu">
            <Sidebar sectionId={section.id} activeKey={activeKey} onClose={() => setDrawer(false)} onNavigate={() => setDrawer(false)} theme={theme} onToggleTheme={onToggleTheme} />
          </div>
        </>)}
      </div>
    </div>
  )
}
