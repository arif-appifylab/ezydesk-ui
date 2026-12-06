// Acme client portal: what an org's logged-in customers see (Marco Rossi from Rossi Labs).
// Own app with its own hash routes; customer-facing booking and meeting pages live in the dashboard app.
// Built directly on the EzyDesk design system (DESIGN.md, src/styles/ezydesk.css) so it does not depend on
// the dashboard shell or the shared kit's styling. Portal-only layout lives in portal.css (prefix portal-).
import { cloneElement, isValidElement, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Routes, Route, Navigate, NavLink, Link, Outlet, useNavigate, useParams, useLocation,
  useOutletContext, useSearchParams,
} from 'react-router-dom'
import {
  Bell, Plus, Search, ChevronLeft, ChevronRight, Video, CalendarDays, Play, Paperclip, UserPlus, LogOut,
  CircleCheck, Circle, Clock, FileText, SquareKanban, Milestone, Sun, Moon, UserRound, Mail, ArrowRight,
  ThumbsUp, ThumbsDown, X, Check, CalendarClock, Menu as MenuIcon, Inbox, Pause, ArrowLeft, Users, ShieldCheck,
} from 'lucide-react'
import {
  STATUS, CARDS, MILESTONES, UPCOMING, PAST, CHANGELOG, CL_TONE,
  NOTIFS, ME, RESCHEDULE_SLOTS, TRANSCRIPTS, portalRequests, portalThread,
} from './data'
import { CUSTOMERS } from '../../data/mock'
import { useArticles, liveArticles, readMins, rateArticle, FEEDBACK_REASONS } from '../../data/articles'
import { useRequests, addRequest as addDeskRequest, findRequest, logRequest, patchRequest } from '../../pages/tickets/store'
import { useForms, formsOn, fieldShown, optsOf, patchForm, FORM_GROUPS } from '../../pages/tickets/forms'
import { usePortalSettings, setPortalPeople, brandColor } from '../../pages/portal-admin/store'
import { toast, toastUndo } from '../../pages/settings/toast'
import './portal.css'

const cx = (...a) => a.filter(Boolean).join(' ')

/* Customer views (booking page, meeting room) are served by the dashboard app (index.html). */
function dashUrl(hash) {
  const u = new URL('index.html', window.location.href.split('#')[0])
  u.hash = hash
  return u.href
}
const BOOK_URL = () => dashUrl('/booking/demo?from=portal')
const JOIN_URL = (room) => dashUrl(`/meeting/room?as=guest&m=${room}`)

const NAV = [
  { to: '/requests', label: 'Requests', key: 'req' },
  { to: '/progress', label: 'Project progress', key: 'proj' },
  { to: '/meetings', label: 'Meetings', key: 'meet' },
  { to: '/help', label: 'Help center', key: 'kb' },
  { to: '/changelog', label: 'Changelog', key: 'log' },
]
/** Which sections this client sees: the admin's switches for everyone, then the settings for their company (Client portal › What clients see). */
function accessFor(settings) {
  const co = settings.companies.find((c) => c.company === ME.company) ?? {}
  const on = settings.sections
  return {
    req: on.req, proj: on.proj && co.board !== 'Hidden', board: co.board !== 'Milestones only', boardName: co.boardName ?? `${ME.company} rollout`,
    meet: on.meet, recordings: on.meet && co.meet !== false, kb: on.kb, log: on.log && co.log !== false, notif: on.notif, opts: settings.opts,
  }
}
// The articles this portal shows: switched on for the client portal, for the products Rossi Labs can use.
const PORTAL_PRODUCTS = ['Acme CRM', 'Acme Pay']
const usePortalArticles = () => liveArticles(useArticles(), 'portal').filter((a) => PORTAL_PRODUCTS.includes(a.product))
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
const rowKeys = (fn) => ({ tabIndex: 0, onKeyDown: (e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fn() } } })
const TITLES = { requests: 'Requests', progress: 'Project progress', meetings: 'Meetings', help: 'Help center', changelog: 'Changelog', account: 'Account', 'sign-in': 'Sign in' }

/* ================= design-system building blocks ================= */
const BADGE = { ok: 'success', info: 'info', warn: 'warning', bad: 'danger', acc: 'primary' }
const Badge = ({ tone, children, className }) => <span className={cx('vela-badge', `vela-badge--${BADGE[tone] ?? 'neutral'}`, className)}>{children}</span>

/** variant: primary | secondary | ghost | danger | link. Renders <a href>, <Link to> or <button>. */
function Btn({ variant = 'secondary', size, icon: Icon, children, className, ...rest }) {
  const cls = cx('vela-btn', `vela-btn--${variant}`, size === 'sm' && 'vela-btn--sm', className)
  const body = <>{Icon && <Icon aria-hidden="true" />}{children}</>
  if (rest.href) return <a className={cls} {...rest}>{body}</a>
  if (rest.to) return <Link className={cls} {...rest}>{body}</Link>
  return <button type="button" className={cls} {...rest}>{body}</button>
}

function Card({ title, actions, children, pad = true, className }) {
  return (
    <section className={cx('vela-card', className)}>
      {(title || actions) && <header className="vela-card__header portal-card-head"><h2 className="ez-section-title">{title}</h2>{actions}</header>}
      {pad ? <div className="vela-card__body">{children}</div> : children}
    </section>
  )
}

function Field({ label, hint, children }) {
  const id = useId()
  return (
    <div className="vela-field">
      <label className="vela-field__label" htmlFor={id}>{label}</label>
      {isValidElement(children) ? cloneElement(children, { id }) : children}
      {hint && <div className="vela-field__hint">{hint}</div>}
    </div>
  )
}
const Input = ({ className, ...rest }) => <input className={cx('vela-input', className)} {...rest} />
const Textarea = ({ className, ...rest }) => <textarea className={cx('vela-input', className)} {...rest} />
const Select = ({ options, id, ...rest }) => (
  <span className="vela-select-wrap"><select id={id} className="vela-input" {...rest}>{options.map((o) => <option key={o}>{o}</option>)}</select></span>
)
function Toggle({ on, onChange, label }) {
  return (
    <label className="vela-switch portal-pref">
      <span className="portal-grow">{label}</span>
      <input type="checkbox" checked={on} onChange={() => onChange(!on)} />
      <span className="vela-switch__track" aria-hidden="true" />
    </label>
  )
}

/** Page tabs (underline). No counts. */
function Tabs({ items, value, onChange, label }) {
  return (
    <div className="vela-tabs portal-tabs" role="tablist" aria-label={label}>
      {items.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className="vela-tab" onClick={() => onChange(t.id)}>{t.label}</button>
      ))}
    </div>
  )
}

const TINTS = ['indigo', 'cyan', 'green', 'amber', 'blue', 'gray']
const initialsOf = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
function Avatar({ name, size = 'sm' }) {
  const tint = TINTS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length]
  return <span className={cx('vela-avatar', `vela-avatar--${size}`, `ez-tint-${tint}`)} title={name} aria-hidden="true">{initialsOf(name)}</span>
}

function Empty({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="ez-empty">
      <div className="ez-empty__icon"><Icon size={20} aria-hidden="true" /></div>
      <div className="ez-section-title">{title}</div>
      <p className="portal-muted">{children}</p>
      {action}
    </div>
  )
}

function useEscape(on, fn) {
  useEffect(() => {
    if (!on) return
    const h = (e) => e.key === 'Escape' && fn()
    document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h)
  }, [on, fn])
}

function Dialog({ open, onClose, title, desc, children, footer, size }) {
  const id = useId()
  useEscape(open, onClose)
  if (!open) return null
  return (
    <div className="vela-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={cx('vela-dialog', size && `vela-dialog--${size}`)} role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="vela-dialog__header portal-dialog-head">
          <div className="portal-grow"><h2 className="vela-dialog__title" id={id}>{title}</h2>{desc && <p className="vela-dialog__desc">{desc}</p>}</div>
          <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label="Close" onClick={onClose}><X aria-hidden="true" /></button>
        </div>
        <div className="vela-dialog__body">{children}</div>
        {footer && <div className="vela-dialog__footer">{footer}</div>}
      </div>
    </div>
  )
}

function Panel({ open, onClose, title, children }) {
  const id = useId()
  useEscape(open, onClose)
  if (!open) return null
  return (
    <>
      <div className="portal-scrim" onClick={onClose} />
      <aside className="portal-drawer" role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="portal-drawer-head"><h2 className="ez-section-title portal-grow" id={id}>{title}</h2><button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label="Close" onClick={onClose}><X aria-hidden="true" /></button></div>
        <div className="portal-drawer-body">{children}</div>
      </aside>
    </>
  )
}

/** Popover menu anchored under its trigger (click outside or Escape closes). */
function Pop({ trigger, children, width, label }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const down = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const key = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div className="portal-pop" ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div className="ez-menu portal-pop-menu" style={{ width }} role="menu" aria-label={label}
          onClick={(e) => e.target.closest('[data-close]') && setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  )
}

const productClass = (p = '') => (/pay/i.test(p) ? 'pay' : /store/i.test(p) ? 'store' : 'crm')
const Product = ({ name }) => <span className={cx('ez-product', `ez-product--${productClass(name)}`)}><span className="ez-product__dot" aria-hidden="true" />{name}</span>

/* ================= app ================= */
function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('ezy-portal-theme', theme) } catch { /* storage unavailable */ }
  }, [theme])
  return [theme, setTheme]
}

export default function Portal() {
  const [theme, setTheme] = useTheme()
  const loc = useLocation()
  const { brand } = usePortalSettings()
  useEffect(() => {
    const seg = loc.pathname.split('/')[1]
    document.title = `${TITLES[seg] ?? 'Client portal'} · ${brand.name || 'Acme'}`
  }, [loc.pathname, brand.name])
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  // Brand colour from Client portal › Branding.
  const color = brandColor(brand)
  useEffect(() => {
    const root = document.documentElement
    if (color) { root.style.setProperty('--color-primary', color); root.style.setProperty('--color-primary-hover', color); root.style.setProperty('--text-link', color) }
    else ['--color-primary', '--color-primary-hover', '--text-link'].forEach((v) => root.style.removeProperty(v))
  }, [color])

  return (
    <Routes>
      <Route path="/sign-in" element={<SignIn theme={theme} setTheme={setTheme} />} />
      <Route element={<Layout theme={theme} setTheme={setTheme} />}>
        <Route index element={<Home />} />
        <Route path="requests" element={<Requests />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="progress" element={<ProjectProgress />} />
        <Route path="meetings" element={<Meetings />} />
        <Route path="help" element={<HelpCenter />} />
        <Route path="help/:articleId" element={<Article />} />
        <Route path="changelog" element={<Changelog />} />
        <Route path="account" element={<Account />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

/* ---------- shell ---------- */
function Brand({ to = '/' }) {
  const { brand } = usePortalSettings()
  return (
    <Link to={to} className="portal-brand" aria-label={`${brand.name || 'Client portal'} home`}>
      {brand.logo ? <img src={brand.logo} alt="" className="ez-workspace__logo portal-brand-logo" /> : <span className="ez-workspace__logo" aria-hidden="true">A</span>}
      <span className="portal-brand-name">{brand.name || 'Client portal'}</span>
    </Link>
  )
}

/** Shown to the agent who opened the portal from the dashboard. The link goes back to the portal settings. */
function PreviewBar() {
  return (
    <div className="portal-preview-bar">
      <a href={dashUrl('/portal-admin/access')}><ArrowLeft size={14} aria-hidden="true" />Back to dashboard</a>
      <span>Preview as {ME.name} · {ME.company}</span>
    </div>
  )
}
const PoweredBy = () => (usePortalSettings().brand.hidePowered ? null : <span>Powered by EzyDesk</span>)

/** "/" goes to the first section the client can see. */
function Home() {
  const { access } = useOutletContext()
  const first = NAV.find((n) => access[n.key])
  return <Navigate to={first ? first.to : '/account'} replace />
}
function Unavailable({ what }) {
  return <div className="vela-card"><Empty icon={Inbox} title={`${what} is not available`} action={<Btn to="/">Back to the portal</Btn>}>Acme has not switched this section on for {ME.company}.</Empty></div>
}

function ThemeToggle({ theme, setTheme }) {
  const dark = theme === 'dark'
  return (
    <button type="button" className="vela-iconbtn" onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}>
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </button>
  )
}

function Layout({ theme, setTheme }) {
  const nav = useNavigate()
  const settings = usePortalSettings()
  const access = accessFor(settings)
  const rows = useRequests()
  // Same requests as the desk (shared store). "Whole company" off: only the signed-in person's own.
  const requests = portalRequests(rows, ME.company).filter((r) => access.opts.company || r.requester === ME.name || r.participants.includes(ME.name))
  const [notifs, setNotifs] = useState(NOTIFS)
  const [upcoming, setUpcoming] = useState(UPCOMING)
  const [prefs, setPrefs] = useState({ replies: true, status: true, meetings: true, releases: false })
  const [invite, setInvite] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const loc = useLocation()
  useEffect(() => setMobileNav(false), [loc.pathname])
  const unread = notifs.filter((n) => n.unread).length
  const team = settings.people.filter((p) => p.company === ME.company && p.status !== 'Disabled')
  const canInvite = settings.access.adminsInvite

  const ctx = {
    requests, access, team, canInvite, upcoming, setUpcoming, prefs, setPrefs, openInvite: () => setInvite(true), theme, setTheme,
    signOut: () => nav('/sign-in'),
  }
  const links = NAV.filter((n) => access[n.key])

  return (
    <div className="portal">
      <PreviewBar />
      <header className="portal-head">
        <div className="portal-head-in">
          <button type="button" className="vela-iconbtn portal-burger" aria-label="Menu" aria-expanded={mobileNav} aria-controls="portal-nav" onClick={() => setMobileNav((o) => !o)}>
            {mobileNav ? <X aria-hidden="true" /> : <MenuIcon aria-hidden="true" />}
          </button>
          <Brand />
          <nav id="portal-nav" className={cx('portal-nav', mobileNav && 'portal-nav--open')} aria-label="Portal">
            {links.map((n) => <NavLink key={n.to} to={n.to} className="vela-tab portal-nav-link">{n.label}</NavLink>)}
          </nav>
          <div className="portal-head-actions">
            <ThemeToggle theme={theme} setTheme={setTheme} />
            {access.notif && <Pop width={340} label="Notifications" trigger={({ open, toggle }) => (
              <button type="button" className="vela-iconbtn portal-bell" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} aria-expanded={open} onClick={toggle}>
                <Bell aria-hidden="true" />{unread > 0 && <span className="ez-unread-dot portal-bell-dot" aria-hidden="true" />}
              </button>
            )}>
              <div className="portal-menu-head">
                <span className="ez-section-title">Notifications</span>
                {unread > 0 && <button type="button" className="vela-btn vela-btn--link vela-btn--sm" onClick={() => setNotifs((l) => l.map((n) => ({ ...n, unread: false })))}>Mark all as read</button>}
              </div>
              {notifs.map((n) => (
                <button key={n.id} type="button" role="menuitem" data-close className={cx('ez-menu__item', 'portal-notif', n.unread && 'portal-notif--unread')}
                  onClick={() => { setNotifs((l) => l.map((x) => (x.id === n.id ? { ...x, unread: false } : x))); nav(n.to) }}>
                  {n.unread ? <span className="ez-unread-dot" aria-label="Unread" /> : <span className="portal-dot-space" aria-hidden="true" />}
                  <span className="portal-grow portal-notif-text">{n.text}</span>
                  <span className="ez-row__time">{n.time}</span>
                </button>
              ))}
              {notifs.length === 0 && <div className="portal-menu-head ez-meta">No notifications yet.</div>}
            </Pop>}
            <Pop width={248} label="Account" trigger={({ open, toggle }) => (
              <button type="button" className="portal-me" aria-label="Account menu" aria-expanded={open} onClick={toggle}>
                <Avatar name={ME.name} />
                <span className="portal-me-name"><span className="ez-row-title">{ME.name}</span><span className="ez-meta">{ME.company}</span></span>
              </button>
            )}>
              <div className="portal-menu-head ez-meta">{ME.email}</div>
              <button type="button" role="menuitem" data-close className="ez-menu__item" onClick={() => nav('/account')}><UserRound aria-hidden="true" />Account</button>
              {canInvite && <button type="button" role="menuitem" data-close className="ez-menu__item" onClick={() => setInvite(true)}><UserPlus aria-hidden="true" />Invite teammates</button>}
              <div className="ez-menu__sep" />
              <button type="button" role="menuitem" data-close className="ez-menu__item" onClick={ctx.signOut}><LogOut aria-hidden="true" />Sign out</button>
            </Pop>
          </div>
        </div>
      </header>
      <main className="ez-content portal-main">
        <Outlet context={ctx} />
      </main>
      <footer className="portal-foot">
        <div className="portal-foot-in">
          <span>© 2026 Acme Inc.</span>
          <span className="portal-foot-links">{access.kb && <Link to="/help">Help center</Link>}{access.log && <Link to="/changelog">Changelog</Link>}{access.meet && <a href={BOOK_URL()}>Book a call</a>}</span>
          <PoweredBy />
        </div>
      </footer>
      <InviteModal open={invite} onClose={() => setInvite(false)} team={team} domains={settings.access.domains} />
    </div>
  )
}

function PageTitle({ title, sub, children }) {
  return (
    <div className="portal-title">
      <div className="portal-grow"><h1 className="ez-page-title">{title}</h1>{sub && <p className="portal-muted portal-title-sub">{sub}</p>}</div>
      {children && <div className="portal-title-actions">{children}</div>}
    </div>
  )
}

/* ---------- sign in (magic link) ---------- */
function SignIn({ theme, setTheme }) {
  const nav = useNavigate()
  const { brand, signin } = usePortalSettings()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Which way to sign in follows Client portal › Client access › Sign-in.
  const [way, setWay] = useState('magic')
  const mode = !signin.magic ? 'password' : !signin.password ? 'magic' : way
  const [sent, setSent] = useState(false)
  const [resent, setResent] = useState(false)
  const valid = emailOk(email.trim()) && (mode === 'magic' || password.length > 0)
  const submit = (e) => { e.preventDefault(); if (!valid) return; if (mode === 'magic') setSent(true); else nav('/') }
  return (
    <div className="portal-auth">
      <div className="portal-auth-top"><Brand to="/sign-in" /><ThemeToggle theme={theme} setTheme={setTheme} /></div>
      <div className="vela-card portal-auth-card">
        {!sent ? (
          <form onSubmit={submit} className="portal-stack">
            <div>
              <h1 className="portal-auth-title">Sign in to {brand.name || 'your client portal'}</h1>
              <p className="portal-muted">{brand.welcome}</p>
            </div>
            <div className="vela-field">
              <label className="vela-field__label" htmlFor="portal-email">Work email</label>
              <div className="vela-input-group">
                <span className="vela-input-group__icon"><Mail aria-hidden="true" /></span>
                <input id="portal-email" type="email" className="vela-input vela-input--has-icon" placeholder="you@company.com" value={email} autoFocus onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            {mode === 'password' && (
              <div className="vela-field">
                <label className="vela-field__label" htmlFor="portal-password">Password</label>
                <input id="portal-password" type="password" className="vela-input" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            )}
            <button type="submit" className="vela-btn vela-btn--primary vela-btn--full" disabled={!valid}>{mode === 'magic' ? 'Email me a sign-in link' : 'Sign in'}</button>
            {mode === 'magic'
              ? <p className="ez-meta portal-wrap">No password needed. We send a one-time link that expires in 15 minutes.</p>
              : signin.twofa && <p className="ez-meta portal-wrap">Company admins are asked for a 6-digit code after the password.</p>}
            {signin.magic && signin.password && <Btn variant="link" size="sm" onClick={() => setWay(mode === 'magic' ? 'password' : 'magic')}>{mode === 'magic' ? 'Sign in with a password instead' : 'Email me a sign-in link instead'}</Btn>}
          </form>
        ) : (
          <div className="portal-stack">
            <div className="ez-empty__icon portal-auth-icon"><Mail size={20} aria-hidden="true" /></div>
            <div>
              <h1 className="portal-auth-title">Check your email</h1>
              <p className="portal-muted">We sent a sign-in link to <b className="portal-strong">{email.trim()}</b>.</p>
            </div>
            <div className="portal-mail">
              <div className="ez-meta">From Acme &lt;{brand.from}&gt; · just now</div>
              <div className="ez-row-title portal-wrap">Your sign-in link for {brand.name || 'the client portal'}</div>
              <p className="portal-muted portal-small">Click the button below to sign in. If you did not ask for this, you can ignore this email.</p>
              <Btn variant="primary" icon={ArrowRight} onClick={() => nav('/')}>Sign in to Acme</Btn>
            </div>
            <div className="portal-row portal-between">
              <Btn variant="link" size="sm" onClick={() => { setSent(false); setResent(false) }}>Use a different email</Btn>
              {resent ? <span className="ez-meta portal-row"><Check size={14} aria-hidden="true" />Link sent again</span>
                : <Btn variant="link" size="sm" onClick={() => setResent(true)}>Resend link</Btn>}
            </div>
          </div>
        )}
      </div>
      <div className="ez-meta portal-auth-foot">Need access? Ask your company admin to invite you.{!brand.hidePowered && ' · Powered by EzyDesk'}</div>
    </div>
  )
}

/* ---------- requests ---------- */
const SCOPES = [{ id: 'mine', label: 'My requests' }, { id: 'cc', label: 'Requests I’m CC’d on' }, { id: 'org', label: 'Organization requests' }]
const STATUS_FILTER = ['Open requests', 'Resolved requests', 'Any status']
const STATUS_KEYS = ['open', 'resolved', 'any']

function Requests() {
  const { requests, access } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const scopes = SCOPES.filter((t) => t.id !== 'org' || access.opts.company)
  const scope = scopes.some((t) => t.id === params.get('scope')) ? params.get('scope') : 'mine'
  // ?view=resolved|all still works (older links).
  const status = params.get('status') || (params.get('view') === 'resolved' ? 'resolved' : params.get('view') === 'all' ? 'any' : 'open')
  const creating = params.get('new') === '1'
  const nav = useNavigate()
  const setQuery = (patch) => {
    const p = new URLSearchParams(params); p.delete('view')
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    setParams(p, { replace: true })
  }
  const closeNew = () => setQuery({ new: null, subject: null })

  const inScope = requests.filter((r) => (scope === 'mine' ? r.requester === ME.name : scope === 'cc' ? r.participants.includes(ME.name) : true))
  const rows = inScope.filter((r) => status === 'any' || (status === 'open' ? r.status !== 'resolved' : r.status === 'resolved'))
  const waiting = requests.filter((r) => r.status === 'waiting' && (r.requester === ME.name || r.participants.includes(ME.name)))
  const canCreate = access.opts.newRequests
  const statusLabel = STATUS_FILTER[Math.max(0, STATUS_KEYS.indexOf(status))]
  if (!access.req) return <Unavailable what="Requests" />
  return (
    <>
      <PageTitle title="Requests" sub={access.opts.company ? `Everything ${ME.company} has asked Acme.` : 'Everything you have asked Acme.'}>
        {canCreate && <Btn variant="primary" icon={Plus} onClick={() => setQuery({ new: '1' })}>New request</Btn>}
      </PageTitle>
      {waiting.length > 0 && status !== 'resolved' && (
        <div className="vela-alert vela-alert--warning portal-callout" role="status">
          <span className="vela-alert__icon"><Clock aria-hidden="true" /></span>
          <span className="portal-grow"><b>#{waiting[0].id} is waiting for your reply.</b> <span className="portal-muted">{waiting[0].by} asked a question {waiting[0].updated.toLowerCase()}.</span></span>
          <Btn variant="secondary" size="sm" to={`/requests/${waiting[0].id}`}>Reply<ChevronRight aria-hidden="true" /></Btn>
        </div>
      )}
      <div className="portal-section">
        <div className="portal-tabbar">
          <Tabs label="Whose requests" value={scope} onChange={(v) => setQuery({ scope: v === 'mine' ? null : v })} items={scopes} />
          <div className="portal-status-sel"><Select aria-label="Status" options={STATUS_FILTER} value={statusLabel} onChange={(e) => { const k = STATUS_KEYS[STATUS_FILTER.indexOf(e.target.value)]; setQuery({ status: k === 'open' ? null : k }) }} /></div>
        </div>
        <div className="ez-table-wrap">
          {rows.length ? (
            <>
              <div className="ez-table-scroll portal-req-table">
                <table className="ez-table">
                  <thead><tr><th>Request</th>{scope !== 'mine' && <th>Requester</th>}<th>Product</th><th>Status</th><th>Last reply by</th><th className="portal-num-th">Last update</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="portal-click" onClick={() => nav(`/requests/${r.id}`)} {...rowKeys(() => nav(`/requests/${r.id}`))}>
                        <td className="portal-subject-cell"><span className="ez-table__id">#{r.id}</span><Link to={`/requests/${r.id}`} className="portal-subject" tabIndex={-1} onClick={(e) => e.stopPropagation()}>{r.subject}</Link></td>
                        {scope !== 'mine' && <td className="portal-muted">{r.requester === ME.name ? 'You' : r.requester}</td>}
                        <td><Product name={r.product} /></td>
                        <td><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge></td>
                        <td className="portal-muted">{r.by === ME.name ? 'You' : r.by}</td>
                        <td className="ez-num">{r.updated}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="portal-req-list">
                {rows.map((r) => (
                  <Link key={r.id} to={`/requests/${r.id}`} className="ez-row portal-req-row">
                    <div className="ez-row__body">
                      <div className="ez-row-title">{r.subject}</div>
                      <div className="ez-meta"><span className="ez-mono">#{r.id}</span> · {scope !== 'mine' ? `${r.requester === ME.name ? 'You' : r.requester} · ` : ''}{r.updated}</div>
                    </div>
                    <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                  </Link>
                ))}
              </div>
            </>
          ) : <Empty title={scope === 'cc' ? 'Nobody has copied you in yet' : status === 'resolved' ? 'No resolved requests' : 'No open requests'}
            action={canCreate && scope !== 'cc' ? <Btn icon={Plus} onClick={() => setQuery({ new: '1' })}>New request</Btn> : undefined}>
            {scope === 'cc' ? 'Requests a teammate adds you to show here.' : status === 'resolved' ? 'Requests you or Acme mark as resolved show here.' : 'Ask the Acme team anything. They reply here and by email.'}</Empty>}
        </div>
      </div>
      <NewRequestModal open={creating && canCreate} initialSubject={params.get('subject') || ''} onClose={closeNew}
        onCreate={({ subject, product, description, priority, files, form, facts }) => {
          // Goes to the desk's request list (shared store): same number there and here.
          const r = addDeskRequest({
            subject, product: form?.product ?? product, priority, category: form?.category ?? 'General', contact: CUSTOMERS.find((c) => c.email === ME.email), assignee: null, source: form ? `Portal · ${form.name}` : 'Portal', isNew: true,
            body: description || undefined, files: files.length ? files : undefined, facts: facts.length ? facts : undefined,
            approval: form?.approval?.on ? { by: form.approval.by, state: 'Waiting', form: form.name } : undefined,
            sla: { label: priority === 'Urgent' ? '30m' : priority === 'High' ? '1h' : '4h', kind: 'First reply' },
          })
          if (form) patchForm(form.id, { subs: (form.subs ?? 0) + 1 })
          nav(`/requests/${r.id}`)
        }} />
    </>
  )
}

function RequestDetail() {
  const { id } = useParams()
  const { requests, access } = useOutletContext()
  const r = requests.find((x) => String(x.id) === id)
  if (!access.req) return <Unavailable what="Requests" />
  if (!r) return <NotFound what="request" back="/requests" backLabel="all requests" />
  return <RequestThread key={r.id} r={r} access={access} />
}

function RequestThread({ r, access }) {
  // The conversation is the desk's (shared store): replies from either side show on both.
  const desk = findRequest(r.id)
  const msgs = portalThread(desk, ME.name)
  const { team } = useOutletContext()
  const [draft, setDraft] = useState('')
  const [files, setFiles] = useState([])
  const [closing, setClosing] = useState(false)
  const [adding, setAdding] = useState(false)
  const [csatNote, setCsatNote] = useState(r.csatComment ?? '')
  // Participants (Jira Service Management): teammates the client adds to one request. They see it and get its emails.
  const people = [r.requester, ...r.participants]
  const addable = team.filter((p) => p.status === 'Active' && !people.includes(p.name))
  const addPerson = (name) => { logRequest(r.id, { kind: 'event', pub: true, text: `${ME.name} added ${name} to this request` }, { participants: [...r.participants, name] }); setAdding(false) }
  const removePerson = (name) => {
    const before = r.participants
    logRequest(r.id, { kind: 'event', pub: true, text: `${ME.name} removed ${name} from this request` }, { participants: before.filter((x) => x !== name) })
    toastUndo(`${name} removed from #${r.id}`, () => patchRequest(r.id, { participants: before }))
  }
  // Satisfaction rating on the desk's scale (Good / Bad), changeable until the request is closed.
  const rate = (csat) => { logRequest(r.id, { kind: 'event', text: `${ME.name} rated this request ${csat}` }, { csat, csatBy: ME.name }); toast(csat === 'Good' ? 'Thanks for rating us' : 'Thanks. Tell us what went wrong below.') }
  const saveCsatNote = () => { patchRequest(r.id, { csatComment: csatNote.trim() || undefined }); toast('Comment sent to the Acme team') }
  const send = () => {
    if (!draft.trim() && !files.length) return
    logRequest(r.id, { kind: 'customer', who: ME.name, text: draft.trim(), files: files.length ? files : undefined },
      desk.status === 'Pending customer' ? { status: 'Open', sla: { label: '4h', kind: 'Next reply' } } : {})
    setDraft(''); setFiles([])
  }
  const resolve = () => { logRequest(r.id, { kind: 'event', pub: true, text: `Marked as resolved by ${ME.name}` }, { status: 'Resolved', sla: { label: 'Met', tone: 'ok', kind: 'Resolution' } }); setClosing(false) }
  const reopen = () => logRequest(r.id, { kind: 'event', pub: true, text: `Reopened by ${ME.name}` }, { status: 'Open', sla: { label: '4h', kind: 'Next reply' } })
  const st = STATUS[r.status]
  return (
    <>
      <div className="portal-detail-head">
        <Btn variant="ghost" size="sm" icon={ChevronLeft} to="/requests" className="portal-back">All requests</Btn>
        <div className="ez-overline"><span>#{r.id}</span> · {r.product}</div>
        <h1 className="ez-page-title portal-wrap">{r.subject}</h1>
      </div>
      <div className="portal-detail">
        <section className="vela-card portal-thread-card" aria-label="Conversation">
          <div className="portal-thread">
            {msgs.length === 0 && <p className="portal-muted portal-small">No messages yet.</p>}
            {msgs.map((m) => m.sys ? (
              <div key={m.id} className="ez-event"><SquareKanban aria-hidden="true" />{m.text}<span className="ez-mono">· {m.time}</span></div>
            ) : (
              <div key={m.id} className={cx('portal-msg', m.you && 'portal-msg--you')}>
                {!m.you && <Avatar name={m.who} />}
                <div className="portal-msg-col">
                  <div className={cx('ez-bubble', m.you ? 'ez-bubble--agent' : 'ez-bubble--customer', 'portal-bubble')}>
                    {m.text && <p>{m.text}</p>}
                    {m.files?.length > 0 && <div className="portal-files">{m.files.map((f) => <span key={f} className="vela-tag"><Paperclip size={12} aria-hidden="true" />{f}</span>)}</div>}
                  </div>
                  <div className="ez-bubble__meta">{m.you ? 'You' : m.who}{m.role && ` · ${m.role}`} · <span className="ez-mono">{m.time}</span></div>
                </div>
              </div>
            ))}
          </div>
          {r.status !== 'resolved' ? (
            <div className="portal-reply">
              <label className="portal-sr" htmlFor="portal-reply">Reply</label>
              <Textarea id="portal-reply" placeholder={r.status === 'waiting' ? `Reply to ${r.by}…` : 'Write a reply…'} value={draft} onChange={(e) => setDraft(e.target.value)} />
              {files.length > 0 && (
                <div className="portal-files">
                  {files.map((f) => <span key={f} className="vela-tag"><Paperclip size={12} aria-hidden="true" />{f}<button type="button" className="vela-tag__close" aria-label={`Remove ${f}`} onClick={() => setFiles((l) => l.filter((x) => x !== f))}><X aria-hidden="true" /></button></span>)}
                </div>
              )}
              <div className="portal-row portal-between">
                <Btn variant="ghost" size="sm" icon={Paperclip} onClick={() => setFiles((l) => [...l, `screenshot-${l.length + 1}.png`])}>Attach</Btn>
                <Btn variant="primary" size="sm" onClick={send} disabled={!draft.trim() && !files.length}>Send reply</Btn>
              </div>
            </div>
          ) : (
            <div className="portal-reply portal-row portal-between">
              <span className="portal-muted portal-small">This request is resolved. You can reopen it within 7 days.</span>
              <Btn size="sm" onClick={reopen}>Reopen request</Btn>
            </div>
          )}
        </section>
        <div className="portal-stack">
          <Card title="Details">
            <dl className="ez-facts">
              <dt>Status</dt><dd><Badge tone={st.tone}>{st.label}</Badge></dd>
              <dt>Product</dt><dd><Product name={r.product} /></dd>
              <dt>Requester</dt><dd>{r.requester === ME.name ? `${r.requester} (you)` : r.requester}</dd>
              <dt>Handled by</dt><dd>{(access.opts.assignee && r.agent) || 'Acme Support team'}</dd>
              <dt>Opened</dt><dd className="ez-mono">{r.opened}</dd>
            </dl>
            {r.status === 'approval' && <p className="ez-meta portal-wrap portal-gap-t portal-note"><ShieldCheck size={14} aria-hidden="true" />Waiting for approval from Acme ({r.approval.by}). Work starts once it is approved.</p>}
            {r.status !== 'resolved' && <div className="portal-card-action"><Btn size="sm" icon={CircleCheck} onClick={() => setClosing(true)}>Mark as resolved</Btn></div>}
          </Card>
          {access.opts.participants !== false && (
            <Card title="People on this request">
              <ul className="portal-people">
                {people.map((n) => (
                  <li key={n} className="portal-row"><Avatar name={n} /><span className="portal-grow">{n === ME.name ? `${n} (you)` : n}{n === r.requester && <span className="ez-meta"> · requester</span>}</span>
                    {n !== r.requester && r.status !== 'resolved' && <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label={`Remove ${n}`} onClick={() => removePerson(n)}><X aria-hidden="true" /></button>}</li>
                ))}
              </ul>
              {r.status !== 'resolved' && (adding ? (
                <div className="portal-stack portal-gap-t">
                  {addable.length ? addable.map((p) => <Btn key={p.name} size="sm" variant="ghost" icon={UserPlus} onClick={() => addPerson(p.name)} className="portal-start">{p.name}</Btn>)
                    : <p className="ez-meta portal-wrap">Everyone on your team is already here.</p>}
                  <Btn size="sm" variant="link" onClick={() => setAdding(false)}>Cancel</Btn>
                </div>
              ) : <div className="portal-card-action"><Btn size="sm" icon={Users} onClick={() => setAdding(true)}>Add people</Btn></div>)}
            </Card>
          )}
          {r.status === 'resolved' && access.opts.csat !== false && (
            <Card title="How did we do?">
              <div className="portal-row">
                <Btn size="sm" icon={ThumbsUp} variant={r.csat === 'Good' ? 'primary' : 'secondary'} aria-pressed={r.csat === 'Good'} disabled={r.closed} onClick={() => rate('Good')}>Good</Btn>
                <Btn size="sm" icon={ThumbsDown} variant={r.csat === 'Bad' ? 'primary' : 'secondary'} aria-pressed={r.csat === 'Bad'} disabled={r.closed} onClick={() => rate('Bad')}>Bad</Btn>
              </div>
              {r.csat && !r.closed && (
                <div className="portal-stack portal-gap-t">
                  <Field label="Comment (optional)"><Textarea value={csatNote} onChange={(e) => setCsatNote(e.target.value)} placeholder={r.csat === 'Good' ? 'What went well?' : 'What could we do better?'} /></Field>
                  <Btn size="sm" onClick={saveCsatNote} disabled={(csatNote.trim() || undefined) === r.csatComment}>Send comment</Btn>
                </div>
              )}
              <p className="ez-meta portal-wrap portal-gap-t">{r.closed ? 'This request is closed, so the rating can no longer change.' : 'You can change your rating until the request is closed.'}</p>
            </Card>
          )}
          {r.card && access.opts.card && (
            <Card title="Linked work">
              <p className="ez-meta portal-wrap portal-gap-b">Acme’s engineering progress on this request</p>
              <ol className="portal-steps">
                {['Planned', 'In progress', 'In review', 'Done'].map((s, i, arr) => {
                  const cur = arr.indexOf(r.card)
                  const done = i < cur || (cur === arr.length - 1 && i === cur)
                  return <li key={s} className={cx('portal-step', done && 'done', i === cur && 'cur')} aria-current={i === cur ? 'step' : undefined}><span aria-hidden="true" />{s}</li>
                })}
              </ol>
              {access.proj && <Btn variant="link" size="sm" to="/progress" className="portal-gap-t">See project progress<ChevronRight aria-hidden="true" /></Btn>}
            </Card>
          )}
        </div>
      </div>
      <Dialog open={closing} onClose={() => setClosing(false)} title="Mark as resolved?" size="sm"
        desc={`Acme will close #${r.id}. You can reopen it within 7 days if anything comes up again.`}
        footer={<>
          <Btn onClick={() => setClosing(false)}>Keep open</Btn>
          <Btn variant="primary" onClick={resolve}>Mark as resolved</Btn>
        </>} />
    </>
  )
}

/** The request type picker: live forms for the client portal, grouped (Requests › Forms). */
function FormSelect({ id, forms, value, onChange }) {
  return (
    <span className="vela-select-wrap">
      <select id={id} className="vela-input" value={value} onChange={(e) => onChange(e.target.value)}>
        {FORM_GROUPS.map((g) => {
          const list = forms.filter((f) => f.group === g)
          return list.length ? <optgroup key={g} label={g}>{list.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</optgroup> : null
        })}
        {forms.filter((f) => !FORM_GROUPS.includes(f.group)).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
    </span>
  )
}

const Choice = ({ id, options, value, onChange }) => (
  <span className="vela-select-wrap"><select id={id} className="vela-input" value={value} onChange={(e) => onChange(e.target.value)}><option value="">Choose…</option>{options.map((o) => <option key={o}>{o}</option>)}</select></span>
)
const STOP = ['with', 'that', 'this', 'from', 'have', 'what', 'when', 'your', 'does', 'about', 'into', 'after', 'there', 'they', 'them', 'need', 'help', 'please', 'acme', 'some', 'cannot']
const words = (t) => t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.includes(w))

function NewRequestModal({ open, onClose, onCreate, initialSubject }) {
  const forms = formsOn(useForms(), 'Client portal')
  const articles = usePortalArticles()
  const [formId, setFormId] = useState('')
  const [subject, setSubject] = useState(initialSubject)
  const [product, setProduct] = useState('Acme CRM')
  const [priority, setPriority] = useState('Normal')
  const [description, setDescription] = useState('')
  const [answers, setAnswers] = useState({})
  const [files, setFiles] = useState([])
  useEffect(() => { if (open) { setSubject(initialSubject); setFormId((id) => id || forms[0]?.id || '') } }, [open, initialSubject]) // eslint-disable-line react-hooks/exhaustive-deps
  const form = forms.find((f) => f.id === formId) ?? forms[0]
  useEffect(() => { if (form) setPriority(form.priority === 'Low' ? 'Normal' : form.priority) }, [form?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // Signed in: the email field is known, so it is not asked. Conditional fields show only when their condition is met.
  const shown = form ? form.fields.filter((fl) => fl.type !== 'Email' && fieldShown(fl, answers)) : []
  const missing = shown.some((fl) => fl.req && fl.type !== 'File upload' && !String(answers[fl.label] ?? '').trim())
  const answer = (label, v) => setAnswers((x) => ({ ...x, [label]: v }))
  // Suggested articles while typing the subject (Freshdesk / Zendesk).
  const q = words(subject)
  const suggestions = q.length ? articles.map((a) => ({ a, n: q.filter((w) => `${a.title} ${a.body.join(' ')}`.toLowerCase().includes(w)).length })).filter((x) => x.n).sort((x, y) => y.n - x.n).slice(0, 3).map((x) => x.a) : []
  const reset = () => { setSubject(''); setDescription(''); setFiles([]); setPriority('Normal'); setAnswers({}) }
  const submit = () => {
    const long = shown.find((fl) => fl.type === 'Long text' && answers[fl.label]?.trim())
    const facts = shown.filter((fl) => fl !== long && fl.type !== 'File upload' && String(answers[fl.label] ?? '').trim()).map((fl) => [fl.label, String(answers[fl.label]).trim()])
    // With no long answer, the first message lists the answers (never invented text).
    const body = form ? (long ? answers[long.label].trim() : facts.map(([k, v]) => `${k}: ${v}`).join('\n') || subject.trim()) : description.trim() || subject.trim()
    onCreate({ subject: subject.trim(), product, priority, description: body, files, form, facts })
    reset()
  }
  const attach = () => setFiles((l) => [...l, `screenshot-${l.length + 1}.png`])
  const FilesRow = ({ label }) => (
    <div className="portal-files">
      {files.map((f) => <span key={f} className="vela-tag"><Paperclip size={12} aria-hidden="true" />{f}<button type="button" className="vela-tag__close" aria-label={`Remove ${f}`} onClick={() => setFiles((l) => l.filter((x) => x !== f))}><X aria-hidden="true" /></button></span>)}
      <Btn variant="ghost" size="sm" icon={Paperclip} onClick={attach}>{label}</Btn>
    </div>
  )
  return (
    <Dialog open={open} onClose={onClose} title="New request" desc="The Acme team replies here and by email." footer={<>
      <Btn onClick={onClose}>Cancel</Btn>
      <Btn variant="primary" disabled={!subject.trim() || missing} onClick={submit}>Create request</Btn>
    </>}>
      <div className="portal-stack">
        {form ? (
          <Field label="What do you need help with?" hint={`${form.desc || form.name}${form.approval?.on ? ' · Acme approves these before work starts.' : ''}`}>
            <FormSelect forms={forms} value={form.id} onChange={(id) => { setFormId(id); setAnswers({}) }} />
          </Field>
        ) : (
          <div className="portal-form-grid">
            <Field label="Product"><Select options={PORTAL_PRODUCTS} value={product} onChange={(e) => setProduct(e.target.value)} /></Field>
            <Field label="Priority"><Select options={['Normal', 'High', 'Urgent']} value={priority} onChange={(e) => setPriority(e.target.value)} /></Field>
          </div>
        )}
        <Field label="Subject"><Input placeholder="Short summary" value={subject} autoFocus onChange={(e) => setSubject(e.target.value)} /></Field>
        {suggestions.length > 0 && (
          <div className="portal-suggest" aria-live="polite">
            <div className="ez-meta">These articles might answer it</div>
            {suggestions.map((a) => <Link key={a.id} to={`/help/${a.id}`} className="portal-related-link"><FileText size={14} aria-hidden="true" />{a.title}</Link>)}
          </div>
        )}
        {form ? (
          <>
            {shown.map((fl) => {
              const v = answers[fl.label] ?? ''
              const label = `${fl.label}${fl.req ? '' : ' (optional)'}`
              if (fl.type === 'File upload') return <div key={fl.label} className="vela-field"><span className="vela-field__label">{label}</span><FilesRow label="Attach file" /></div>
              if (fl.type === 'Long text') return <Field key={fl.label} label={label}><Textarea value={v} onChange={(e) => answer(fl.label, e.target.value)} /></Field>
              if (fl.type === 'Dropdown' || fl.type === 'Yes / No') {
                const opts = fl.type === 'Dropdown' ? optsOf(fl) : ['Yes', 'No']
                return <Field key={fl.label} label={label}><Choice options={opts} value={v} onChange={(x) => answer(fl.label, x)} /></Field>
              }
              return <Field key={fl.label} label={label}><Input type={fl.type === 'Number' ? 'number' : 'text'} value={v} onChange={(e) => answer(fl.label, e.target.value)} /></Field>
            })}
            <Field label="Priority"><Select options={['Normal', 'High', 'Urgent']} value={priority} onChange={(e) => setPriority(e.target.value)} /></Field>
          </>
        ) : (
          <>
            <Field label="Description" hint="Steps to reproduce, screenshots and links help us answer faster."><Textarea placeholder="What happened?" value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
            <FilesRow label="Attach screenshot" />
          </>
        )}
      </div>
    </Dialog>
  )
}

/* ---------- project progress ---------- */
function ProjectProgress() {
  const cols = ['Planned', 'In progress', 'In review', 'Done']
  const done = CARDS.filter((c) => c.col === 'Done').length
  const pct = Math.round((done / CARDS.length) * 100)
  const { access } = useOutletContext()
  if (!access.proj) return <Unavailable what="Project progress" />
  return (
    <>
      <PageTitle title="Project progress" sub={`${access.boardName} · a read-only view of the work Acme is doing for you.`}>
        <span className="ez-meta portal-row"><CalendarDays size={14} aria-hidden="true" />Go-live target <span className="ez-mono">Fri 11 Dec</span></span>
      </PageTitle>
      {access.opts.roadmap && <div className="portal-milestones">
        {MILESTONES.map((m) => (
          <div key={m.name} className={cx('vela-card', 'portal-ms', m.state === 'current' && 'portal-ms--current')} aria-current={m.state === 'current' ? 'step' : undefined}>
            <div className="portal-row">
              {m.state === 'done' ? <CircleCheck size={16} className="portal-ok" aria-hidden="true" /> : m.state === 'current' ? <Milestone size={16} className="portal-acc" aria-hidden="true" /> : <Circle size={16} className="portal-subtle" aria-hidden="true" />}
              <span className="ez-row-title portal-grow">{m.name}</span>
              {m.state === 'current' && <Badge tone="acc">Current</Badge>}
            </div>
            <div className="ez-meta">{m.state === 'done' ? 'Completed' : 'Target'} <span className="ez-mono">{m.date}</span></div>
            {m.progress && (
              <div className="portal-ms-progress">
                <div className="vela-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Phase 2 progress"><div className="vela-progress__bar" style={{ width: `${pct}%` }} /></div>
                <div className="ez-meta"><span className="ez-mono">{pct}%</span> · {done} of {CARDS.length} cards done</div>
              </div>
            )}
          </div>
        ))}
      </div>}
      {access.board && <div className="portal-section">
        <div className="portal-row portal-between">
          <h2 className="ez-section-title">Phase 2 board</h2>
          <span className="ez-meta"><span className="ez-mono">{done}</span> of <span className="ez-mono">{CARDS.length}</span> cards done</span>
        </div>
        <div className="portal-board">
          {cols.map((c) => (
            <div key={c} className="portal-col" role="group" aria-label={c}>
              <div className="portal-col-head"><span>{c}</span><span className="ez-mono portal-muted">{CARDS.filter((x) => x.col === c).length}</span></div>
              {CARDS.filter((x) => x.col === c).map((x) => {
                const link = x.meta.match(/#(\d+)/)
                return (
                  <div key={x.title} className="portal-card">
                    <div className="portal-card-title">{x.title}</div>
                    <div className="portal-row portal-between">
                      {link && access.req ? <Link to={`/requests/${link[1]}`} className="portal-small">{x.meta}</Link> : <span className="ez-meta">{x.meta}</span>}
                      {x.assignee && <span className="vela-avatar vela-avatar--xs ez-tint-gray" title={x.assignee} aria-label={x.assignee}>{initialsOf(x.assignee)}</span>}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>}
      {!access.board && !access.opts.roadmap && <div className="vela-card"><Empty icon={SquareKanban} title="Nothing shared yet">Acme has not shared the board or milestones for this project.</Empty></div>}
    </>
  )
}

/* ---------- meetings ---------- */
const ROOMS = { u1: 'checkin', u2: 'training' }

function Meetings() {
  const { upcoming, setUpcoming, access } = useOutletContext()
  const [rec, setRec] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [cancel, setCancel] = useState(null)
  const [resched, setResched] = useState(null)
  const [slot, setSlot] = useState(null)
  const [transcript, setTranscript] = useState(false)
  const cancelMeeting = () => {
    const m = cancel
    const index = upcoming.findIndex((x) => x.id === m.id)
    setUpcoming((u) => u.filter((x) => x.id !== m.id)); setCancel(null)
    toastUndo(`${m.title} cancelled. ${m.with} was told.`, () => setUpcoming((u) => { const next = u.filter((x) => x.id !== m.id); next.splice(index, 0, m); return next }))
  }
  if (!access.meet) return <Unavailable what="Meetings" />
  return (
    <>
      <PageTitle title="Meetings" sub={access.recordings ? 'Your appointments with Acme and shared recordings.' : 'Your appointments with Acme.'}>
        <Btn variant="primary" icon={CalendarDays} href={BOOK_URL()}>Book a meeting</Btn>
      </PageTitle>
      <section className="portal-section" aria-labelledby="portal-upcoming">
        <h2 className="ez-section-title" id="portal-upcoming">Upcoming</h2>
        <div className="vela-card portal-list">
          {upcoming.length === 0 && <Empty icon={CalendarDays} title="No upcoming meetings" action={<Btn href={BOOK_URL()}>Book a meeting</Btn>}>Book a call with the Acme team any time.</Empty>}
          {upcoming.map((m) => (
            <div key={m.id} className="ez-row portal-meet">
              <div className="portal-date" aria-hidden="true"><span>{m.when.slice(0, 3)}</span><b>{m.when.split(' ')[1]}</b></div>
              <div className="ez-row__body">
                <div className="ez-row-title">{m.title}{m.moved && <Badge tone="info" className="portal-inline-badge">Rescheduled</Badge>}</div>
                <div className="ez-meta"><span className="ez-mono">{m.when}</span> · with {m.with}</div>
              </div>
              <div className="portal-row portal-meet-actions">
                {access.opts.reschedule && <Btn size="sm" variant="ghost" onClick={() => { setResched(m); setSlot(null) }}>Reschedule</Btn>}
                <Btn size="sm" variant="ghost" onClick={() => setCancel(m)}>Cancel</Btn>
                <Btn size="sm" variant="secondary" icon={Video} href={JOIN_URL(ROOMS[m.id] || 'checkin')}>Join</Btn>
              </div>
            </div>
          ))}
        </div>
      </section>
      {access.recordings && <section className="portal-section" aria-labelledby="portal-past">
        <h2 className="ez-section-title" id="portal-past">Past meetings</h2>
        <div className="vela-card portal-list">
          {PAST.map((m) => (
            <button key={m.id} type="button" className="ez-row portal-row-btn" onClick={() => { setRec(m); setTranscript(false); setPlaying(false) }}>
              <span className="ez-row__icon"><Play aria-hidden="true" /></span>
              <span className="ez-row__body">
                <span className="ez-row-title portal-block">{m.title}</span>
                <span className="ez-meta portal-block"><span className="ez-mono">{m.date}</span> · with {m.with} · <span className="ez-mono">{m.len}</span></span>
              </span>
              <span className="ez-meta portal-hide-sm">Recording and notes</span>
              <ChevronRight size={16} className="portal-subtle" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>}

      <Panel open={!!rec} onClose={() => setRec(null)} title={rec?.title}>
        {rec && (
          <div className="portal-stack">
            <button type="button" className={cx('portal-player', playing && 'is-playing')} aria-pressed={playing} aria-label={playing ? 'Pause recording' : 'Play recording'} onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause size={22} aria-hidden="true" /> : <Play size={22} aria-hidden="true" />}
              <span className="ez-mono portal-small">{playing ? `Playing · ${rec.len}` : rec.len}</span>
            </button>
            <div className="ez-meta portal-wrap"><span className="ez-mono">{rec.date}</span> · with {rec.with} · shared by Acme</div>
            {access.opts.summary && <div><h3 className="portal-h3">Summary</h3><p>{rec.summary}</p></div>}
            <div><h3 className="portal-h3">Action items</h3><ul className="portal-ul">{rec.actions.map((a) => <li key={a}>{a}</li>)}</ul></div>
            <div><Btn icon={FileText} onClick={() => setTranscript((t) => !t)}>{transcript ? 'Hide transcript' : 'View transcript'}</Btn></div>
            {transcript && (
              <div className="portal-transcript">
                {(TRANSCRIPTS[rec.id] || []).map(([who, t, text]) => (
                  <div key={t}><div className="portal-row"><span className="ez-row-title portal-small">{who}</span><span className="ez-row__time">{t}</span></div><div className="portal-small">{text}</div></div>
                ))}
              </div>
            )}
          </div>
        )}
      </Panel>
      <Dialog open={!!cancel} onClose={() => setCancel(null)} title="Cancel meeting" desc={cancel ? `${cancel.title} · ${cancel.when} · with ${cancel.with}` : ''} footer={<>
        <Btn onClick={() => setCancel(null)}>Keep meeting</Btn>
        <Btn variant="danger" onClick={cancelMeeting}>Cancel meeting</Btn>
      </>}>
        {cancel && <Field label="Reason (optional)"><Textarea placeholder="Let Acme know why" /></Field>}
      </Dialog>
      <Dialog open={!!resched} onClose={() => setResched(null)} title="Reschedule meeting" desc={resched ? `${resched.title} with ${resched.with}. Now: ${resched.when}` : ''} footer={<>
        <Btn onClick={() => setResched(null)}>Keep current time</Btn>
        <Btn variant="primary" disabled={!slot} onClick={() => { setUpcoming((u) => u.map((x) => (x.id === resched.id ? { ...x, when: slot, moved: true } : x))); toast(`${resched.title} moved to ${slot}`); setResched(null) }}>Confirm new time</Btn>
      </>}>
        {resched && (
          <div className="portal-stack">
            <div className="vela-field__label">Pick a new time · Europe/Rome</div>
            <div className="portal-slots" role="radiogroup" aria-label="New time">
              {RESCHEDULE_SLOTS.filter((s) => s !== resched.when).map((s) => (
                <button key={s} type="button" role="radio" aria-checked={slot === s} className={cx('portal-slot', slot === s && 'on')} onClick={() => setSlot(s)}><CalendarClock size={14} aria-hidden="true" /><span className="ez-mono">{s}</span></button>
              ))}
            </div>
            <span className="ez-meta portal-wrap">{resched.with} gets an updated invite. Need a different time? <a href={BOOK_URL()}>See all times</a></span>
          </div>
        )}
      </Dialog>
    </>
  )
}

/* ---------- help center ---------- */
function HelpCenter() {
  const { access } = useOutletContext()
  const articles = usePortalArticles()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const cat = params.get('cat')
  const set = (patch) => {
    const p = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    setParams(p, { replace: true })
  }
  if (!access.kb) return <Unavailable what="The help center" />
  // Categories and their counts come from the articles themselves.
  const cats = [...new Set(articles.map((a) => a.category))].map((name) => ({ name, n: articles.filter((a) => a.category === name).length }))
  const list = articles.filter((k) => (!cat || k.category === cat) && (k.title + ' ' + k.body.join(' ')).toLowerCase().includes(q.toLowerCase()))
  const shown = cat || q ? list : [...list].sort((a, b) => b.views - a.views).slice(0, 6)
  const ask = access.req && access.opts.newRequests
  return (
    <>
      <div className="vela-card portal-hero">
        <h1 className="ez-page-title">How can we help?</h1>
        <p className="portal-muted">Guides for {PORTAL_PRODUCTS.join(' and ')}, written by the Acme team.</p>
        <div className="vela-input-group portal-hero-search">
          <span className="vela-input-group__icon"><Search aria-hidden="true" /></span>
          <input className="vela-input vela-input--has-icon" placeholder="Search articles" value={q} onChange={(e) => set({ q: e.target.value })} aria-label="Search articles" />
        </div>
      </div>
      <div className="portal-cats">
        {cats.map((c) => (
          <button key={c.name} type="button" className={cx('portal-cat', cat === c.name && 'on')} aria-pressed={cat === c.name} onClick={() => set({ cat: cat === c.name ? null : c.name })}>
            <span className="ez-row-title">{c.name}</span><span className="ez-meta"><span className="ez-mono">{c.n}</span> {c.n === 1 ? 'article' : 'articles'}</span>
          </button>
        ))}
      </div>
      <section className="portal-section">
        <div className="portal-row portal-between">
          <h2 className="ez-section-title">{cat ?? (q ? 'Results' : 'Popular articles')}</h2>
          {(cat || q) && <Btn variant="link" size="sm" onClick={() => setParams({}, { replace: true })}>Clear filters</Btn>}
        </div>
        <div className="vela-card portal-list">
          {shown.length ? shown.map((a) => (
            <Link key={a.id} to={`/help/${a.id}`} className="ez-row portal-link-row">
              <span className="ez-row__icon"><FileText aria-hidden="true" /></span>
              <span className="ez-row__body"><span className="ez-row-title portal-block">{a.title}</span><span className="ez-meta portal-block">{a.product} · {a.category}</span></span>
              <ChevronRight size={16} className="portal-subtle" aria-hidden="true" />
            </Link>
          )) : <Empty icon={Search} title="No articles found" action={ask ? <Btn to={`/requests?new=1${q ? `&subject=${encodeURIComponent(q)}` : ''}`}>Open a request</Btn> : undefined}>{ask ? 'Try another word, or ask the Acme team.' : 'Try another word.'}</Empty>}
        </div>
      </section>
    </>
  )
}

function Article() {
  const { articleId } = useParams()
  const { access } = useOutletContext()
  const articles = usePortalArticles()
  const a = articles.find((k) => String(k.id) === articleId)
  const [rated, setRated] = useState(null) // null | 'down' (asking why) | 'done'
  const [why, setWhy] = useState('')
  const [comment, setComment] = useState('')
  if (!access.kb) return <Unavailable what="The help center" />
  if (!a) return <NotFound what="article" back="/help" backLabel="Help center" />
  const vote = (yes, withReason) => { rateArticle(a.id, yes, withReason ? { reason: why, comment, from: ME.name, surface: 'Client portal' } : {}); setRated('done') }
  const related = articles.filter((k) => k.id !== a.id && k.category === a.category).concat(articles.filter((k) => k.id !== a.id && k.category !== a.category && k.product === a.product)).slice(0, 3)
  return (
    <div className="portal-article-wrap">
      <article className="vela-card portal-article">
        <Btn variant="ghost" size="sm" icon={ChevronLeft} to="/help" className="portal-back">Help center</Btn>
        <Link to={`/help?cat=${encodeURIComponent(a.category)}`} className="portal-small">{a.category}</Link>
        <h1 className="ez-page-title portal-wrap">{a.title}</h1>
        <div className="ez-meta">Updated {a.updated.toLowerCase()} · {a.product} · <span className="ez-mono">{readMins(a)}</span> min read</div>
        <div className="portal-article-body">{a.body.map((p) => <p key={p}>{p}</p>)}</div>
        <div className="portal-rate">
          {rated === 'done' ? <span className="ez-meta portal-row"><Check size={14} aria-hidden="true" />Thanks for the feedback.</span> : rated === 'down' ? (
            <div className="portal-stack portal-grow">
              <span className="portal-small">Sorry about that. What was wrong?</span>
              <div className="ez-chip-tabs portal-reasons" role="radiogroup" aria-label="Reason">
                {FEEDBACK_REASONS.map((x) => <button key={x} type="button" role="radio" aria-checked={why === x} className="ez-chip-tab" onClick={() => setWhy(x)}>{x}</button>)}
              </div>
              <Field label="Tell us more (optional)"><Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What were you looking for?" /></Field>
              <div className="portal-row"><Btn size="sm" variant="primary" disabled={!why} onClick={() => vote(false, true)}>Send feedback</Btn><Btn size="sm" variant="ghost" onClick={() => vote(false, false)}>Skip</Btn></div>
            </div>
          ) : (
            <><span className="portal-small">Was this article helpful?</span>
              <div className="portal-row"><Btn size="sm" icon={ThumbsUp} onClick={() => vote(true)}>Yes</Btn><Btn size="sm" icon={ThumbsDown} onClick={() => setRated('down')}>No</Btn></div></>
          )}
        </div>
        {access.req && access.opts.newRequests && (
          <div className="portal-still">
            <div><div className="ez-row-title">Still need help?</div><div className="ez-meta portal-wrap">Open a request and the Acme team will reply here.</div></div>
            <Btn variant="primary" size="sm" icon={Plus} to={`/requests?new=1&subject=${encodeURIComponent(`Question about: ${a.title}`)}`}>New request</Btn>
          </div>
        )}
      </article>
      {related.length > 0 && (
        <aside className="portal-related" aria-labelledby="portal-related">
          <h2 className="ez-section-title" id="portal-related">Related articles</h2>
          {related.map((k) => <Link key={k.id} to={`/help/${k.id}`} className="portal-related-link"><FileText size={14} aria-hidden="true" />{k.title}</Link>)}
        </aside>
      )}
    </div>
  )
}

/* ---------- changelog ---------- */
function Changelog() {
  const [kind, setKind] = useState('All')
  const { access, prefs, setPrefs } = useOutletContext()
  // The same setting as Account › Email notifications › New releases.
  const subscribed = prefs.releases
  if (!access.log) return <Unavailable what="The changelog" />
  return (
    <>
      <PageTitle title="Changelog" sub="What’s new in Acme CRM.">
        <Btn icon={subscribed ? Check : Mail} aria-pressed={subscribed} onClick={() => { setPrefs((p) => ({ ...p, releases: !subscribed })); toast(subscribed ? 'You no longer get release emails' : `Release emails go to ${ME.email}`) }}>{subscribed ? 'Subscribed by email' : 'Get updates by email'}</Btn>
      </PageTitle>
      <section className="portal-section">
        <Tabs label="Change types" value={kind} onChange={setKind} items={['All', 'New', 'Improved', 'Fixed'].map((k) => ({ id: k, label: k }))} />
        <div className="vela-card portal-log">
          {CHANGELOG.map((r) => {
            const items = r.items.filter(([k]) => kind === 'All' || k === kind)
            if (!items.length) return null
            return (
              <div key={r.v} className="portal-log-row">
                <div className="portal-log-meta"><span className="ez-mono portal-log-v">{r.v}</span><span className="ez-meta ez-mono">{r.date}</span>{r.upcoming && <Badge tone="warn"><Clock aria-hidden="true" />Scheduled</Badge>}</div>
                <div className="portal-log-body">
                  {items.map(([k, t]) => (
                    <div key={t} className="portal-log-item">
                      <Badge tone={CL_TONE[k]} className="portal-log-chip">{k}</Badge><span>{t}{t.includes('Safari 17') && access.req && <> · <Link to="/requests/1041">your request #1041</Link></>}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}

/* ---------- account ---------- */
const ACCESS_LABEL = { Admin: 'Admin', Member: 'Member' }
const PREFS = [['replies', 'Acme replies to one of my requests'], ['status', 'A request changes status'], ['meetings', 'Meeting reminders, 1 hour before'], ['releases', 'New releases in the changelog']]

function Account() {
  const { openInvite, signOut, team, canInvite, prefs, setPrefs } = useOutletContext()
  const { signin } = usePortalSettings()
  const [form, setForm] = useState({ name: ME.name, role: ME.role, zone: ME.zone })
  const [saved, setSaved] = useState(true)
  const edit = (patch) => { setForm((f) => ({ ...f, ...patch })); setSaved(false) }
  const isAdmin = team.find((t) => t.email === ME.email)?.role === 'Admin'
  const setRole = (t, role) => { setPortalPeople((l) => l.map((x) => (x.id === t.id ? { ...x, role } : x))); toast(`${t.name} is now ${role === 'Admin' ? 'an admin' : 'a member'}`) }
  const removeMate = (t) => {
    setPortalPeople((l) => l.map((x) => (x.id === t.id ? { ...x, status: 'Disabled' } : x)))
    toastUndo(`${t.name} no longer has access`, () => setPortalPeople((l) => l.map((x) => (x.id === t.id ? { ...x, status: t.status } : x))))
  }
  return (
    <>
      <PageTitle title="Account" sub={`Your profile and preferences for the ${ME.company} portal.`} />
      <div className="portal-account">
        <Card title="Profile">
          <div className="portal-stack">
            <div className="portal-row"><Avatar name={form.name || ME.name} size="lg" /><div className="portal-grow"><div className="ez-row-title">{form.name}</div><div className="ez-meta">{ME.company}</div></div></div>
            <div className="portal-form-grid">
              <Field label="Name"><Input value={form.name} onChange={(e) => edit({ name: e.target.value })} /></Field>
              <Field label="Job title"><Input value={form.role} onChange={(e) => edit({ role: e.target.value })} /></Field>
              <Field label="Email" hint="Ask Acme to change the email you sign in with."><Input value={ME.email} disabled /></Field>
              <Field label="Time zone"><Select options={['Europe/Rome (GMT+1)', 'Europe/London (GMT+0)', 'Asia/Dubai (GMT+4)']} value={form.zone} onChange={(e) => edit({ zone: e.target.value })} /></Field>
            </div>
            <div className="portal-row portal-end">
              {saved ? <span className="ez-meta portal-row"><Check size={14} aria-hidden="true" />Saved</span> : <Btn variant="primary" disabled={!form.name.trim()} onClick={() => { setSaved(true); toast('Profile saved') }}>Save changes</Btn>}
            </div>
          </div>
        </Card>
        <Card title="Email notifications">
          <div className="portal-stack portal-stack--sm">
            {PREFS.map(([k, label]) => <Toggle key={k} label={label} on={prefs[k]} onChange={(v) => setPrefs((p) => ({ ...p, [k]: v }))} />)}
            <span className="ez-meta">Changes save automatically.</span>
          </div>
        </Card>
        <Card title="People with access" actions={canInvite && isAdmin ? <Btn size="sm" icon={UserPlus} onClick={openInvite}>Invite</Btn> : undefined}>
          <div className="portal-stack portal-stack--sm">
            {team.map((t) => (
              <div key={t.id} className="portal-row">
                <Avatar name={t.name} />
                <div className="portal-grow"><div className="ez-row-title">{t.name}{t.email === ME.email && <span className="portal-muted"> (you)</span>}{t.status === 'Invited' && <Badge tone="info" className="portal-inline-badge">Invited</Badge>}</div><div className="ez-meta">{t.email}</div></div>
                {isAdmin && t.email !== ME.email ? (
                  <>
                    <span className="vela-select-wrap portal-role"><select className="vela-input" aria-label={`Role of ${t.name}`} value={t.role} onChange={(e) => setRole(t, e.target.value)}><option>Admin</option><option>Member</option></select></span>
                    <button type="button" className="vela-iconbtn vela-iconbtn--sm" aria-label={`Remove ${t.name}`} title="Remove access" onClick={() => removeMate(t)}><X aria-hidden="true" /></button>
                  </>
                ) : <span className="ez-meta">{ACCESS_LABEL[t.role] ?? t.role}</span>}
              </div>
            ))}
          </div>
        </Card>
        <Card title="Sign-in">
          <div className="portal-stack">
            <p className="portal-muted portal-small">{signin.magic ? `You sign in with a one-time link sent to ${ME.email}.` : `You sign in with ${ME.email} and your password.`} Signed in on this browser since 9 Nov. Sessions last {signin.session}.</p>
            <div className="portal-row portal-wrap-row"><Btn icon={LogOut} onClick={signOut}>Sign out</Btn></div>
          </div>
        </Card>
      </div>
    </>
  )
}

/* ---------- misc ---------- */
function NotFound({ what = 'page', back = '/requests', backLabel = 'requests' }) {
  return (
    <div className="vela-card">
      <Empty icon={Search} title={`This ${what} could not be found`} action={<Btn icon={ChevronLeft} to={back}>Back to {backLabel}</Btn>}>
        It may have been moved, or the link is out of date.
      </Empty>
    </div>
  )
}

function InviteModal({ open, onClose, team, domains }) {
  const [sent, setSent] = useState(0)
  const [emails, setEmails] = useState('')
  const [role, setRole] = useState('Member')
  const domain = ME.email.split('@')[1]
  const list = useMemo(() => [...new Set(emails.split(/[,;\s]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))], [emails])
  const problem = list.find((e) => !emailOk(e)) ? 'Check the addresses: one of them is not a valid email.'
    : domains !== 'Any domain' && list.find((e) => !e.endsWith(`@${domain}`)) ? `Teammates must use an @${domain} address.`
      : list.find((e) => team.some((t) => t.email === e)) ? 'One of these people already has access.' : null
  const close = () => { setSent(0); setEmails(''); onClose() }
  const send = () => {
    // Shows in the admin's Client access list too (shared portal settings).
    setPortalPeople((l) => [...l, ...list.map((email, i) => ({ id: Date.now() + i, name: email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), email, company: ME.company, role, status: 'Invited', last: '—', via: `Invited by ${ME.name}` }))])
    setSent(list.length)
  }
  return (
    <Dialog open={open} onClose={close} title="Invite teammates" desc={sent ? undefined : `They get an email to join the ${ME.company} portal.`} footer={sent
      ? <Btn variant="primary" onClick={close}>Done</Btn>
      : <><Btn onClick={close}>Cancel</Btn><Btn variant="primary" disabled={!list.length || !!problem} onClick={send}>{list.length > 1 ? `Send ${list.length} invites` : 'Send invite'}</Btn></>}>
      {sent ? <p>{sent > 1 ? `${sent} invites sent.` : 'Invite sent.'} They show as Invited under People with access until they sign in.</p> : (
        <div className="portal-stack">
          <Field label="Email addresses" hint={list.length && problem ? problem : 'Separate with commas'}><Input placeholder={`name@${domain}`} value={emails} autoFocus onChange={(e) => setEmails(e.target.value)} /></Field>
          <Field label="Access" hint="Members can view and create requests. Admins can also invite and remove people."><Select options={['Member', 'Admin']} value={role} onChange={(e) => setRole(e.target.value)} /></Field>
        </div>
      )}
    </Dialog>
  )
}
