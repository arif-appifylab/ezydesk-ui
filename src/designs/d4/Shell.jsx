// Dashboard shell (DESIGN.md "Layout" + "Navigation").
// .ez-shell > .ez-sidebar (240px, collapsible to the 64px .ez-rail with .ez-flyout menus)
//           + .ez-main > .ez-topbar (56px) + page tabs + content (.ez-content, or a flush area).
// On phones the sidebar is an off-canvas drawer opened from the topbar.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search, Plus, Sparkles, Bell, BellOff, ChevronRight, ChevronsUpDown, PanelLeftClose, PanelLeftOpen, Menu as MenuIcon, X, ArrowRight, Megaphone, Wrench,
} from 'lucide-react'
import { MODULES, SETTINGS, locate } from '../../menu'
import { findSection } from '../../nav'
import {
  useChrome, ShellOverlays, NotificationsPanel, CreateMenuItems, WorkspaceMenuItems, ProfileMenuItems, usePresence,
  Popover, MenuItem, MenuSep, Av, cx, SHIFT, ORG, ME, MOD, onShiftToday,
} from '../../layout/parts'
import { DEMO } from '../../data/clock'
import { useSectionNames } from '../../data/workspace'
import { useConvUnread } from '../../pages/inbox/unread'
import { useMyStatus } from './status'
import { useBanner, dismissBanner } from '../../data/billing'
import './shell.css'

const SW = 1.8
const STORE_KEY = 'ezy-sidebar-collapsed'
const store = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem(k, v) } catch { /* private mode, blocked storage */ } },
}

function useMedia(query) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const h = () => setOn(mq.matches)
    h(); mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [query])
  return on
}

/* The item you were last in, so a route that sits under two items stays where you came from. */
let lastItemId = null

/* ---------- shift ---------- */
const mins = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`)
/* The demo clock (data/clock.js): every page shows the same moment, Tue 17 Nov 10:40. */
function useShift() {
  const start = mins(SHIFT.hours.split('–')[0]); const end = mins(SHIFT.endsAt)
  const change = mins((SHIFT.next.match(/\d\d:\d\d/) || [SHIFT.endsAt])[0])
  const cur = DEMO.minutes
  return { left: dur(end - cur), elapsed: dur(cur - start), pct: (cur - start) / (end - start), toChange: dur(change - cur) }
}
/* A sidebar item's name: the org's own (Settings › Section names) or the default. */
function useItemName() {
  const names = useSectionNames()
  return (it) => names[it.id]?.trim() || it.label
}

/* Small ring that fills as the shift goes on (the "loading" timer in the pill). */
function ShiftRing({ pct }) {
  const r = 7, c = 2 * Math.PI * r, p = Math.min(1, Math.max(0, pct))
  return (
    <svg className="sh-shift-ring" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r={r} className="sh-shift-ring__track" />
      <circle cx="9" cy="9" r={r} className="sh-shift-ring__fill" strokeDasharray={c} strokeDashoffset={c * (1 - p)} />
    </svg>
  )
}

function ShiftPill() {
  const s = useShift()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const on = onShiftToday('M').map((name) => ({ name }))
  const next = onShiftToday('E').map((name) => ({ name }))
  return (
    <Popover open={open} setOpen={setOpen} align="right" width={300} label="Shift" trigger={
      <button type="button" className="ez-shift-pill" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        aria-label={`${SHIFT.name} shift, ${s.left} left. Shift details`}>
        <ShiftRing pct={s.pct} />
        <span className="sh-shift-name">{SHIFT.name}</span>
        <span className="ez-shift-pill__time">{s.left}<span className="sh-shift-left"> left</span></span>
      </button>
    }>
      <div className="sh-shiftpop">
        <div>
          <div className="ez-section-title">{SHIFT.name} shift</div>
          <div className="ez-meta"><span className="ez-mono">{SHIFT.hours}</span> · {SHIFT.team}</div>
        </div>
        <div className="vela-progress vela-progress--success" role="img" aria-label={`${s.elapsed} in, ${s.left} left`}>
          <div className="vela-progress__bar" style={{ width: `${Math.round(s.pct * 100)}%` }} />
        </div>
        <div className="sh-row ez-meta"><span className="ez-mono sh-grow">{s.elapsed} in</span><span className="ez-mono">{s.left} left</span></div>
        <div className="sh-shiftpop__sec">
          <div className="ez-overline">On now</div>
          <div className="sh-row">
            <span className="vela-avatar-group">{on.slice(0, 5).map((t) => <Av key={t.name} name={t.name} size="xs" />)}</span>
            <span className="ez-meta sh-grow">{on.slice(0, 2).map((t) => t.name.split(' ')[0]).join(', ')} and {on.length - 2} more</span>
          </div>
        </div>
        <div className="sh-shiftpop__sec">
          <div className="ez-overline">Next change</div>
          <div className="sh-row">
            <span className="vela-avatar-group">{next.map((t) => <Av key={t.name} name={t.name} size="xs" />)}</span>
            <span className="ez-meta sh-grow">{next.map((t) => t.name.split(' ')[0]).join(', ')} · {SHIFT.next} · in <span className="ez-mono">{s.toChange}</span></span>
          </div>
        </div>
      </div>
      <MenuSep />
      <MenuItem onClick={() => navigate('/team/on-now')} right={<ArrowRight size={14} strokeWidth={SW} aria-hidden="true" />}>Who’s on now</MenuItem>
      <MenuItem onClick={() => navigate('/team/schedule')} right={<ArrowRight size={14} strokeWidth={SW} aria-hidden="true" />}>Schedule</MenuItem>
      <MenuItem onClick={() => navigate('/team/handover')} right={<ArrowRight size={14} strokeWidth={SW} aria-hidden="true" />}>Handover notes</MenuItem>
    </Popover>
  )
}

/* ---------- workspace + user ---------- */
function WorkspaceSwitcher({ chrome, compact }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} setOpen={setOpen} width={260} place={compact ? 'right' : 'down'} label="Workspace" anchorClassName={compact ? undefined : 'sh-grow'} trigger={
      compact
        ? <button type="button" className="ez-rail__item sh-rail-logo" aria-haspopup="menu" aria-expanded={open} aria-label={`${ORG.name}. Switch workspace`} title={ORG.name} onClick={() => setOpen((o) => !o)}>
            <span className="ez-workspace__logo">{ORG.initials}</span>
          </button>
        : <button type="button" className="ez-workspace" aria-haspopup="menu" aria-expanded={open} aria-label={`${ORG.name}. Switch workspace`} onClick={() => setOpen((o) => !o)}>
            <span className="ez-workspace__logo">{ORG.initials}</span>
            <span className="ez-workspace__name">{ORG.name}</span>
            <ChevronsUpDown className="sh-ws-chev" size={16} strokeWidth={SW} aria-hidden="true" />
          </button>
    }>
      <WorkspaceMenuItems chrome={chrome} />
    </Popover>
  )
}

const PRESENCE_STATUS = { online: 'online', away: 'away', meeting: 'meeting', dnd: 'dnd' }
function UserMenu({ chrome, presence, setPresence, theme, onToggleTheme, compact }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} setOpen={setOpen} width={248} place={compact ? 'right-up' : 'up'} label="Profile" trigger={
      compact
        ? <button type="button" className="ez-rail__item" aria-haspopup="menu" aria-expanded={open} aria-label={`${ME.name}. Status and profile`} title={ME.name} onClick={() => setOpen((o) => !o)}>
            <Av name={ME.name} size="sm" status={PRESENCE_STATUS[presence]} />
          </button>
        : <button type="button" className="ez-nav-item sh-me" aria-haspopup="menu" aria-expanded={open} aria-label={`${ME.name}. Status and profile`} onClick={() => setOpen((o) => !o)}>
            <Av name={ME.name} size="xs" status={PRESENCE_STATUS[presence]} />
            <span className="sh-me__text"><span className="sh-me__name">{ME.name}</span><span className="ez-meta">{ME.role}</span></span>
            <ChevronsUpDown className="sh-ws-chev" size={16} strokeWidth={SW} aria-hidden="true" />
          </button>
    }>
      <ProfileMenuItems presence={presence} setPresence={setPresence} chrome={chrome} theme={theme} onToggleTheme={onToggleTheme} />
    </Popover>
  )
}

/* ---------- sidebar (open) ---------- */
function Sidebar({ active, openMods, toggleMod, onNavigate, headAction, user, chrome }) {
  const live = useConvUnread()
  const nm = useItemName()
  const cnt = (it) => (it.live ? live ?? it.count : it.count)
  return (
    <aside className="ez-sidebar sh-sidebar">
      <div className="ez-sidebar__head">
        <WorkspaceSwitcher chrome={chrome} />
        {headAction}
      </div>
      <nav className="ez-sidebar__nav" aria-label="Main">
        {MODULES.map((m) => {
          const Icon = m.icon
          const here = active.module.id === m.id
          if (m.link) return (
            <Link key={m.id} className="ez-nav-item" to={m.to} onClick={onNavigate} aria-current={here ? 'page' : undefined}>
              <Icon strokeWidth={SW} aria-hidden="true" /><span className="sh-grow">{m.label}</span>
              {m.count > 0 && <span className="ez-nav-item__count" aria-label={`${m.count} unread`}>{m.count}</span>}
            </Link>
          )
          const open = openMods.includes(m.id)
          return (
            <div key={m.id}>
              <button type="button" className={cx('ez-nav-item', here && 'sh-has-current')} aria-expanded={open} aria-controls={`subnav-${m.id}`} onClick={() => toggleMod(m.id)}>
                <Icon strokeWidth={SW} aria-hidden="true" /><span className="sh-grow">{m.label}</span>
                {!open && m.items.some((it) => it.live && cnt(it) > 0) && <span className="ez-nav-item__count" aria-label={`${cnt(m.items.find((it) => it.live))} unread`}>{cnt(m.items.find((it) => it.live))}</span>}
                <ChevronRight className="ez-nav-item__chev" strokeWidth={SW} aria-hidden="true" />
              </button>
              <div className="ez-subnav" id={`subnav-${m.id}`} hidden={!open}>
                {m.items.map((it) => (
                  <Link key={it.id} className="ez-subnav__item" to={it.to} onClick={onNavigate} aria-current={active.item.id === it.id ? 'page' : undefined}>
                    <span className="sh-grow">{nm(it)}</span>
                    {cnt(it) > 0 && <span className="ez-nav-item__count" aria-label={`${cnt(it)} unread`}>{cnt(it)}</span>}
                  </Link>
                ))}
              </div>
            </div>
          )
        })}
      </nav>
      <div className="ez-sidebar__foot">
        <Link className="ez-nav-item" to={SETTINGS.to} onClick={onNavigate} aria-current={active.module.id === SETTINGS.id ? 'page' : undefined}>
          <SETTINGS.icon strokeWidth={SW} aria-hidden="true" /><span>{SETTINGS.label}</span>
        </Link>
        {user}
      </div>
    </aside>
  )
}

/* ---------- sidebar (collapsed rail) ---------- */
function Rail({ active, onExpand, user, chrome }) {
  const [fly, setFly] = useState(null) // { id, sticky }
  const live = useConvUnread()
  const nm = useItemName()
  const cnt = (it) => (it.live ? live ?? it.count : it.count)
  const timer = useRef(0)
  const ref = useRef(null)
  const focusFirst = useRef(false)
  const close = useCallback(() => { clearTimeout(timer.current); setFly(null) }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!fly) return
    const down = (e) => { if (!ref.current?.contains(e.target)) close() }
    const key = (e) => {
      if (e.key !== 'Escape') return
      ref.current?.querySelector(`[data-mod="${fly.id}"]`)?.focus(); close()
    }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [fly, close])
  useEffect(() => {
    if (fly && focusFirst.current) { focusFirst.current = false; ref.current?.querySelector('.ez-flyout a')?.focus() }
  }, [fly])
  useEffect(() => { close() }, [active.page?.key, close])

  const enter = (id) => { clearTimeout(timer.current); timer.current = setTimeout(() => setFly((f) => (f?.sticky && f.id === id ? f : { id, sticky: false })), fly ? 0 : 120) }
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setFly((f) => (f?.sticky ? f : null)), 220) }

  return (
    <nav className="ez-rail sh-rail" aria-label="Main" ref={ref}>
      <div className="sh-rail__head"><WorkspaceSwitcher chrome={chrome} compact /></div>
      <div className="sh-rail__nav">
        {MODULES.map((m) => {
          const Icon = m.icon
          const here = active.module.id === m.id
          if (m.link) return (
            <Link key={m.id} className="ez-rail__item" to={m.to} aria-current={here ? 'page' : undefined} aria-label={m.count ? `${m.label}, ${m.count} unread` : m.label} title={m.label}>
              <Icon strokeWidth={SW} aria-hidden="true" />
              {m.count > 0 && <span className="ez-rail__count" aria-hidden="true">{m.count}</span>}
            </Link>
          )
          const open = fly?.id === m.id
          return (
            <div key={m.id} className="sh-rail__slot" onMouseEnter={() => enter(m.id)} onMouseLeave={leave}>
              <button type="button" className={cx('ez-rail__item', here && 'sh-rail-current')} data-mod={m.id} aria-label={m.label}
                aria-haspopup="true" aria-expanded={open} aria-controls={`flyout-${m.id}`}
                onClick={(e) => {
                  clearTimeout(timer.current)
                  if (open && fly.sticky) { setFly(null); return }
                  if (e.detail === 0) focusFirst.current = true // opened from the keyboard
                  setFly({ id: m.id, sticky: true })
                }}>
                <Icon strokeWidth={SW} aria-hidden="true" />
                {m.items.some((it) => it.live && cnt(it) > 0) && <span className="ez-rail__count" aria-hidden="true">{cnt(m.items.find((it) => it.live))}</span>}
              </button>
              {open && (
                <div className="ez-flyout" id={`flyout-${m.id}`} role="group" aria-label={m.label}>
                  <div className="ez-flyout__title">{m.label}</div>
                  {m.items.map((it) => (
                    <Link key={it.id} className="ez-menu__item" to={it.to} aria-current={active.item.id === it.id ? 'page' : undefined} onClick={close}>
                      <span className="sh-grow">{nm(it)}</span>
                      {cnt(it) > 0 && <span className="ez-nav-item__count" aria-label={`${cnt(it)} unread`}>{cnt(it)}</span>}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="sh-rail__foot">
        <button type="button" className="ez-rail__item" aria-label="Expand sidebar" title="Expand sidebar" onClick={onExpand}><PanelLeftOpen strokeWidth={SW} aria-hidden="true" /></button>
        <Link className="ez-rail__item" to={SETTINGS.to} aria-current={active.module.id === SETTINGS.id ? 'page' : undefined} aria-label={SETTINGS.label} title={SETTINGS.label}>
          <SETTINGS.icon strokeWidth={SW} aria-hidden="true" />
        </Link>
        {user}
      </div>
    </nav>
  )
}

/* ---------- topbar pieces ---------- */
function Breadcrumb({ active }) {
  const { module: m, item, page } = active
  const nm = useItemName()
  const crumbs = [{ label: m.label, to: m.link ? m.to : m.items[0].to }]
  if (item.label !== m.label) crumbs.push({ label: nm(item), to: item.to })
  if (page && page.label !== item.label) crumbs.push({ label: page.label, to: page.to })
  return (
    <nav className="sh-crumb" aria-label="Breadcrumb">
      <ol className="vela-breadcrumb">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <li key={c.label} className={cx('sh-crumb__item', !last && 'sh-crumb__parent')}>
              {i > 0 && <span className="vela-breadcrumb__sep" aria-hidden="true"><ChevronRight strokeWidth={SW} /></span>}
              {last ? <span className="vela-breadcrumb__current" aria-current="page">{c.label}</span> : <Link to={c.to}>{c.label}</Link>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/* One platform message from EzyDesk at a time (maintenance first, then the live announcement), under the top bar. */
function PlatformBanner() {
  const b = useBanner()
  const navigate = useNavigate()
  if (!b) return null
  const Ic = b.kind === 'maintenance' ? Wrench : Megaphone
  const external = /^https?:/.test(b.cta?.url ?? '')
  return (
    <div className="sh-banner" role="region" aria-label="Message from EzyDesk">
      <Ic strokeWidth={SW} size={16} aria-hidden="true" className="sh-banner__icon" />
      <span className="sh-banner__text">{b.text}</span>
      {b.cta && (external
        ? <a className="sh-banner__cta" href={b.cta.url} target="_blank" rel="noreferrer">{b.cta.label}</a>
        : <button type="button" className="sh-banner__cta" onClick={() => navigate(b.cta.url)}>{b.cta.label}</button>)}
      {b.dismiss !== 'sticky' && (
        <button type="button" className="vela-iconbtn vela-iconbtn--sm sh-banner__close" aria-label="Dismiss" title="Dismiss" onClick={() => dismissBanner(b.id)}>
          <X strokeWidth={SW} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

function CreateButton({ chrome }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} setOpen={setOpen} align="right" width={220} label="Create" trigger={
      <button type="button" className="vela-btn vela-btn--primary vela-btn--sm sh-create" aria-haspopup="menu" aria-expanded={open} aria-label="Create" onClick={() => setOpen((o) => !o)}>
        <Plus strokeWidth={SW} aria-hidden="true" /><span className="sh-create__label">Create</span>
      </button>
    }>
      <CreateMenuItems onCreate={chrome.openCreate} />
    </Popover>
  )
}

function Notifications({ chrome }) {
  const [open, setOpen] = useState(false)
  const paused = useMyStatus().pause
  const Icon = paused ? BellOff : Bell
  return (
    <Popover open={open} setOpen={setOpen} align="right" className="sh-notif-pop" role="dialog" label="Notifications" trigger={
      <button type="button" className="vela-iconbtn sh-bell" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        aria-label={`${paused ? 'Notifications paused' : 'Notifications'}${chrome.unread ? `, ${chrome.unread} unread` : ''}`} title={paused ? 'Notifications paused' : 'Notifications'}>
        <Icon strokeWidth={SW} aria-hidden="true" />{chrome.unread > 0 && !paused && <span className="ez-unread-dot sh-bell__dot" aria-hidden="true" />}
      </button>
    }>
      <NotificationsPanel onDone={() => setOpen(false)} onPrefs={() => chrome.openDialog('prefs')} />
    </Popover>
  )
}

function PageTabs({ item, activeKey, flush }) {
  return (
    <nav className={cx('sh-tabs', flush && 'sh-tabs--flush')} aria-label={`${item.label} pages`}>
      <div className="vela-tabs" role="tablist">
        {item.pages.map((p) => (
          <Link key={p.key} to={p.to} role="tab" className="vela-tab" aria-selected={p.key === activeKey}>{p.label}</Link>
        ))}
      </div>
    </nav>
  )
}

/* Settings: the pages as a vertical list on the left, grouped like nav.js (Integrations last). */
function SideTabs({ item, activeKey, children }) {
  const groupOf = (key) => {
    const [sid, slug] = key.split('/')
    if (sid === 'integrations') return 'Integrations'
    return findSection(sid)?.pages.find((g) => g.items.some((i) => i.slug === slug))?.group ?? 'Other'
  }
  const groups = []
  for (const p of item.pages) {
    const g = groupOf(p.key)
    const last = groups[groups.length - 1]
    if (last && last.label === g) last.pages.push(p); else groups.push({ label: g, pages: [p] })
  }
  return (
    <div className="sh-sidetabs">
      <nav className="sh-sidetabs__nav" aria-label={`${item.label} pages`}>
        {groups.map((g) => (
          <div key={g.label} className="sh-sidetabs__group">
            <div className="ez-overline sh-sidetabs__label">{g.label}</div>
            {g.pages.map((p) => (
              <Link key={p.key} to={p.to} className="sh-sidetabs__item" aria-current={p.key === activeKey ? 'page' : undefined}>{p.label}</Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="sh-sidetabs__body">{children}</div>
    </div>
  )
}

/* ---------- shell ---------- */
export default function Shell({ section, page, theme, onToggleTheme, children }) {
  const activeKey = `${section.id}/${page}`
  const active = locate(section.id, page, lastItemId)
  useEffect(() => { lastItemId = active.item.id })
  const chrome = useChrome({ where: active.page ? [active.item.label, active.page.label].filter((x, i, a) => a.indexOf(x) === i).join(' › ') : section.label, theme, onToggleTheme })
  const { presence, setPresence } = usePresence()

  const mobile = useMedia('(max-width: 899px)')
  const [collapsed, setCollapsed] = useState(() => store.get(STORE_KEY, '0') === '1')
  useEffect(() => { store.set(STORE_KEY, collapsed ? '1' : '0') }, [collapsed])

  /* open dropdowns: the module holding the current page opens itself when you arrive */
  const [openMods, setOpenMods] = useState(() => [active.module.id])
  useEffect(() => { setOpenMods((l) => (l.includes(active.module.id) ? l : [...l, active.module.id])) }, [active.module.id])
  const toggleMod = (id) => setOpenMods((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))

  /* phone: off-canvas drawer */
  const [drawer, setDrawer] = useState(false)
  const drawerRef = useRef(null)
  const menuBtnRef = useRef(null)
  useEffect(() => { setDrawer(false) }, [activeKey, mobile])
  useEffect(() => {
    if (!drawer) return
    drawerRef.current?.querySelector('[aria-current="page"], .ez-nav-item')?.focus()
    const key = (e) => { if (e.key === 'Escape' && !document.querySelector('.sh-pop')) { setDrawer(false); menuBtnRef.current?.focus() } }
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key)
  }, [drawer])

  const user = (compact) => <UserMenu chrome={chrome} presence={presence} setPresence={setPresence} theme={theme} onToggleTheme={onToggleTheme} compact={compact} />
  const sidebar = (extra) => (
    <Sidebar active={active} openMods={openMods} toggleMod={toggleMod} chrome={chrome} user={user(false)} {...extra} />
  )
  const showTabs = active.page && active.item.tabs !== false && active.item.pages.length > 1
  const flush = !!section.flush

  return (
    <div className="ez-shell sh-shell">
      <a className="sh-skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>

      {!mobile && (collapsed
        ? <Rail active={active} chrome={chrome} user={user(true)} onExpand={() => setCollapsed(false)} />
        : sidebar({ headAction: (
            <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label="Collapse sidebar" title="Collapse sidebar" onClick={() => setCollapsed(true)}>
              <PanelLeftClose strokeWidth={SW} aria-hidden="true" />
            </button>
          ) }))}

      <div className="ez-main sh-main">
        <header className="ez-topbar sh-topbar">
          <div className="sh-topbar__start">
            {mobile && (
              <button type="button" ref={menuBtnRef} className="vela-iconbtn" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}>
                <MenuIcon strokeWidth={SW} aria-hidden="true" />
              </button>
            )}
            <Breadcrumb active={active} />
          </div>
          <button type="button" className="sh-search" onClick={chrome.openSearch} aria-label={`Search (${MOD} K)`} aria-keyshortcuts={MOD === 'Ctrl' ? 'Control+K' : 'Meta+K'}>
            <Search strokeWidth={SW} aria-hidden="true" /><span className="sh-search__text">Search</span><kbd>{MOD} K</kbd>
          </button>
          <div className="sh-topbar__end">
            <CreateButton chrome={chrome} />
            <button type="button" className="vela-iconbtn sh-ask" aria-label="Ask AI" title="Ask AI" onClick={chrome.openAI}><Sparkles strokeWidth={SW} aria-hidden="true" /></button>
            <Notifications chrome={chrome} />
            <ShiftPill />
          </div>
        </header>

        <PlatformBanner />

        <div className={cx('sh-stage', flush && 'sh-stage--flush')} id="main" tabIndex={-1}>
          {flush ? (<>
            {showTabs && <PageTabs item={active.item} activeKey={activeKey} flush />}
            <main className="sh-flush" key={activeKey}>{children}</main>
          </>) : (
            <main className="ez-content" key={activeKey}>
              {showTabs && active.item.id === 'settings'
                ? <SideTabs item={active.item} activeKey={activeKey}>{children}</SideTabs>
                : <>{showTabs && <PageTabs item={active.item} activeKey={activeKey} />}{children}</>}
            </main>
          )}
        </div>
      </div>

      {mobile && drawer && (<>
        <div className="sh-drawer-scrim" onClick={() => setDrawer(false)} />
        <div className="sh-drawer" role="dialog" aria-modal="true" aria-label="Menu" ref={drawerRef}>
          {sidebar({
            onNavigate: () => setDrawer(false),
            headAction: (
              <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label="Close menu" onClick={() => { setDrawer(false); menuBtnRef.current?.focus() }}>
                <X strokeWidth={SW} aria-hidden="true" />
              </button>
            ),
          })}
        </div>
      </>)}

      <ShellOverlays chrome={chrome} />
    </div>
  )
}
