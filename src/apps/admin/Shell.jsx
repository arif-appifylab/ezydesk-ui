// Super admin shell on the EzyDesk design system (DESIGN.md, src/styles/ezydesk.css):
// .ez-shell > .ez-sidebar (240px, grouped nav with .ez-nav-item dropdowns) or .ez-rail (64px, .ez-flyout)
// + .ez-main > .ez-topbar (breadcrumb, search Ctrl K, notifications, staff profile) + .ez-content.
// Admin-only pieces live in admin-shell.css (prefix adm-).
//
// Exports for pages:
//   useImpersonation() -> { active, start(org, reason), stop(), log }
//     active: { org, reason, by, startedAt } | null   (org = an ORGS entry from data.js)
//     log: impersonation sessions started in this tab, newest first: { id, org, reason, by, startedAt, endedAt }
//   toast(text, tone?)  -> shows a short confirmation at the bottom left (tone: 'ok' | 'bad' | 'info')
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search, Sun, Moon, ChevronRight, Check, X, ExternalLink, Eye, LogOut, ShieldUser, CornerDownLeft, Bell,
  PanelLeftClose, PanelLeftOpen, Menu as MenuIcon, CircleAlert, Info, TriangleAlert, LifeBuoy, ShieldAlert, CreditCard,
} from 'lucide-react'
import { ADMIN_GROUPS, ADMIN_SECTIONS, findAdminSection, adminPages } from './nav'
import { ORGS, STAFF_ME } from './data'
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
const stamp = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

export function useImpersonation() {
  const s = useSyncExternalStore(impStore.subscribe, impStore.get)
  const start = useCallback((org, reason) => {
    const session = { id: `imp-${Date.now()}`, org, reason: reason?.trim() || 'Support request', by: STAFF_ME.name, startedAt: `Today ${stamp()}`, endedAt: null }
    impStore.set((st) => ({ active: session, log: [session, ...st.log.map((l) => (l.endedAt ? l : { ...l, endedAt: `Today ${stamp()}` }))] }))
  }, [])
  const stop = useCallback(() => {
    impStore.set((st) => ({ active: null, log: st.log.map((l) => (st.active && l.id === st.active.id ? { ...l, endedAt: `Today ${stamp()}` } : l)) }))
  }, [])
  return { active: s.active, log: s.log, start, stop }
}
impStore.subscribe(() => { const s = impStore.get(); ss.set('ezy-admin-imp', s.active); ss.set('ezy-admin-imp-log', s.log) })

const toastStore = createStore([])
export function toast(text, tone = 'ok') {
  const id = Math.random().toString(36).slice(2)
  toastStore.set((t) => [...t.slice(-2), { id, text, tone }])
  setTimeout(() => toastStore.set((t) => t.filter((x) => x.id !== id)), 4200)
}
const TOAST_ICON = { ok: Check, bad: CircleAlert, info: Info }
function Toasts() {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.get)
  return (
    <div className="adm-toasts" role="status" aria-live="polite">
      {items.map((t) => {
        const Icon = TOAST_ICON[t.tone] ?? Check
        return (
          <div key={t.id} className={cx('ez-toast', 'adm-toast', `adm-toast--${t.tone}`)}>
            <Icon size={16} strokeWidth={SW} aria-hidden="true" /><span className="adm-grow">{t.text}</span>
            <button className="adm-toast__close" aria-label="Dismiss" onClick={() => toastStore.set((x) => x.filter((y) => y.id !== t.id))}><X size={14} strokeWidth={SW} /></button>
          </div>
        )
      })}
    </div>
  )
}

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
const COUNT_PAGES = ['dashboard/alerts', 'support/inbox', 'security/abuse']
const sectionCount = (it) => it.pages.filter((p) => COUNT_PAGES.includes(p.key)).reduce((n, p) => n + (p.count ?? 0), 0) || null
const pageCount = (p) => (COUNT_PAGES.includes(p.key) ? p.count : null)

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
      {multi && cur && <span className="vela-breadcrumb__current adm-truncate" aria-current="page">{cur.label}</span>}
    </nav>
  )
}

/* Search: admin pages and organizations by name or domain. Ctrl K focuses it. */
const PAGE_INDEX = ADMIN_SECTIONS.flatMap((s) => adminPages(s).map((p) => ({ kind: 'page', label: p.label, sub: s.label, to: `/${s.id}/${p.slug}`, icon: s.icon })))
const initials = (n) => n.split(/\s+/).filter((w) => /^[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

function AdminSearch({ compact }) {
  const navigate = useNavigate()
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
  }, [q])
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

const NOTIFS = [
  { id: 'a1', icon: TriangleAlert, text: 'Northwind health dropped to 38', time: '12m', to: '/orgs/at-risk' },
  { id: 'a2', icon: CreditCard, text: 'SSLCommerz IPN callbacks delayed', time: '40m', to: '/payments/gateways' },
  { id: 'a3', icon: ShieldAlert, text: '3 abuse reports need review', time: '1h', to: '/security/abuse' },
  { id: 'a4', icon: LifeBuoy, text: '7 orgs waiting in the support inbox', time: '2h', to: '/support/inbox' },
]
function Notifications() {
  const navigate = useNavigate()
  const pop = usePop()
  const [unread, setUnread] = useState(() => new Set(NOTIFS.slice(0, 3).map((n) => n.id)))
  return (
    <div className="adm-pop" ref={pop.ref}>
      <button className="vela-iconbtn adm-bell" aria-label={unread.size ? `Notifications, ${unread.size} unread` : 'Notifications'} aria-expanded={pop.open} onClick={() => pop.setOpen((o) => !o)}>
        <Bell strokeWidth={SW} />{unread.size > 0 && <span className="ez-unread-dot adm-bell__dot" aria-hidden="true" />}
      </button>
      {pop.open && (
        <div className="ez-menu adm-pop__menu adm-notifs">
          <div className="adm-notifs__head">
            <span className="ez-section-title">Notifications</span>
            <button className="vela-btn vela-btn--link vela-btn--sm" disabled={!unread.size} onClick={() => setUnread(new Set())}>Mark all read</button>
          </div>
          {NOTIFS.map((n) => {
            const Icon = n.icon
            return (
              <button key={n.id} className={cx('ez-menu__item', 'adm-notif', unread.has(n.id) && 'adm-notif--unread')}
                onClick={() => { setUnread((s) => { const x = new Set(s); x.delete(n.id); return x }); pop.setOpen(false); navigate(n.to) }}>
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
          <div className="ez-menu__sep" />
          <button className="ez-menu__item" onClick={() => toast('Signed out of the demo. Nothing was changed.', 'info')}><LogOut strokeWidth={SW} aria-hidden="true" />Sign out</button>
        </div>
      )}
    </div>
  )
}

function ImpersonationBanner() {
  const { active, stop } = useImpersonation()
  if (!active) return null
  return (
    <div className="adm-imp" role="region" aria-label="Impersonation session">
      <Eye className="adm-imp__icon" size={16} strokeWidth={SW} aria-hidden="true" />
      <span className="adm-imp__text">
        <span>Viewing as <b>{active.org.name}</b></span>
        <span className="adm-imp__reason adm-truncate">· {active.reason}</span>
        <span className="adm-imp__meta">· started <span className="ez-mono">{active.startedAt.replace('Today ', '')}</span> by {active.by.split(' ')[0]} · every action is logged</span>
      </span>
      <a className="vela-btn vela-btn--ghost vela-btn--sm adm-imp__open" href="index.html" target="_blank" rel="noreferrer">Open their workspace<ExternalLink strokeWidth={SW} aria-hidden="true" /></a>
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
          <main className="ez-content adm-content" id="adm-main" tabIndex={-1} key={activeKey}>{children}</main>
        </div>

        {mobile && drawer && (<>
          <div className="adm-scrim" onClick={() => setDrawer(false)} />
          <div className="adm-drawer" role="dialog" aria-modal="true" aria-label="Menu">
            <Sidebar sectionId={section.id} activeKey={activeKey} onClose={() => setDrawer(false)} onNavigate={() => setDrawer(false)} theme={theme} onToggleTheme={onToggleTheme} />
          </div>
        </>)}
      </div>
      <Toasts />
    </div>
  )
}
