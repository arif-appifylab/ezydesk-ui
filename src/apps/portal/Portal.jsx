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
  ThumbsUp, ThumbsDown, X, Check, CalendarClock, Menu as MenuIcon, Inbox,
} from 'lucide-react'
import {
  STATUS, REQUESTS, THREAD_1032, THREAD_1041, THREAD_1047, CARDS, MILESTONES, UPCOMING, PAST, KB_CATS, KB, CHANGELOG, CL_TONE,
  NOTIFS, ME, TEAM, RESCHEDULE_SLOTS, TRANSCRIPTS,
} from './data'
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
  { to: '/requests', label: 'Requests' },
  { to: '/progress', label: 'Project progress' },
  { to: '/meetings', label: 'Meetings' },
  { to: '/help', label: 'Help center' },
  { to: '/changelog', label: 'Changelog' },
]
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
function Toggle({ on: initial, label }) {
  const [on, setOn] = useState(initial)
  return (
    <label className="vela-switch portal-pref">
      <span className="portal-grow">{label}</span>
      <input type="checkbox" checked={on} onChange={() => setOn(!on)} />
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
  useEffect(() => {
    const seg = loc.pathname.split('/')[1]
    document.title = `${TITLES[seg] ?? 'Client portal'} · Acme`
    window.scrollTo(0, 0)
  }, [loc.pathname])

  return (
    <Routes>
      <Route path="/sign-in" element={<SignIn theme={theme} setTheme={setTheme} />} />
      <Route element={<Layout theme={theme} setTheme={setTheme} />}>
        <Route index element={<Navigate to="/requests" replace />} />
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
function Brand({ to = '/requests' }) {
  return (
    <Link to={to} className="portal-brand" aria-label="Acme client portal home">
      <span className="ez-workspace__logo" aria-hidden="true">A</span>
      <span className="portal-brand-name">Acme</span>
      <span className="portal-brand-sub">Client portal</span>
    </Link>
  )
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
  const [requests, setRequests] = useState(REQUESTS)
  const [notifs, setNotifs] = useState(NOTIFS)
  const [upcoming, setUpcoming] = useState(UPCOMING)
  const [invite, setInvite] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const loc = useLocation()
  useEffect(() => setMobileNav(false), [loc.pathname])
  const unread = notifs.filter((n) => n.unread).length

  const ctx = {
    requests, upcoming, setUpcoming, openInvite: () => setInvite(true), theme, setTheme,
    addRequest: (r) => { setRequests((l) => [r, ...l]) },
    updateRequest: (id, patch) => setRequests((l) => l.map((r) => (r.id === id ? { ...r, ...patch } : r))),
    signOut: () => nav('/sign-in'),
  }

  return (
    <div className="portal">
      <header className="portal-head">
        <div className="portal-head-in">
          <button type="button" className="vela-iconbtn portal-burger" aria-label="Menu" aria-expanded={mobileNav} aria-controls="portal-nav" onClick={() => setMobileNav((o) => !o)}>
            {mobileNav ? <X aria-hidden="true" /> : <MenuIcon aria-hidden="true" />}
          </button>
          <Brand />
          <nav id="portal-nav" className={cx('portal-nav', mobileNav && 'portal-nav--open')} aria-label="Portal">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} className="vela-tab portal-nav-link">{n.label}</NavLink>)}
          </nav>
          <div className="portal-head-actions">
            <ThemeToggle theme={theme} setTheme={setTheme} />
            <Pop width={340} label="Notifications" trigger={({ open, toggle }) => (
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
            </Pop>
            <Pop width={248} label="Account" trigger={({ open, toggle }) => (
              <button type="button" className="portal-me" aria-label="Account menu" aria-expanded={open} onClick={toggle}>
                <Avatar name={ME.name} />
                <span className="portal-me-name"><span className="ez-row-title">{ME.name}</span><span className="ez-meta">{ME.company}</span></span>
              </button>
            )}>
              <div className="portal-menu-head ez-meta">{ME.email}</div>
              <button type="button" role="menuitem" data-close className="ez-menu__item" onClick={() => nav('/account')}><UserRound aria-hidden="true" />Account</button>
              <button type="button" role="menuitem" data-close className="ez-menu__item" onClick={() => setInvite(true)}><UserPlus aria-hidden="true" />Invite teammates</button>
              <button type="button" role="menuitem" data-close className="ez-menu__item" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}{theme === 'dark' ? 'Light theme' : 'Dark theme'}
              </button>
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
          <span className="portal-foot-links"><Link to="/help">Help center</Link><Link to="/changelog">Changelog</Link><a href={BOOK_URL()}>Book a call</a></span>
          <span>Powered by EzyDesk</span>
        </div>
      </footer>
      <InviteModal open={invite} onClose={() => setInvite(false)} />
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
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [resent, setResent] = useState(false)
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  return (
    <div className="portal-auth">
      <div className="portal-auth-top"><Brand to="/sign-in" /><ThemeToggle theme={theme} setTheme={setTheme} /></div>
      <div className="vela-card portal-auth-card">
        {!sent ? (
          <form onSubmit={(e) => { e.preventDefault(); if (valid) setSent(true) }} className="portal-stack">
            <div>
              <h1 className="portal-auth-title">Sign in to your client portal</h1>
              <p className="portal-muted">Track your requests, project progress and meetings with Acme.</p>
            </div>
            <div className="vela-field">
              <label className="vela-field__label" htmlFor="portal-email">Work email</label>
              <div className="vela-input-group">
                <span className="vela-input-group__icon"><Mail aria-hidden="true" /></span>
                <input id="portal-email" type="email" className="vela-input vela-input--has-icon" placeholder="you@company.com" value={email} autoFocus onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <button type="submit" className="vela-btn vela-btn--primary vela-btn--full" disabled={!valid}>Email me a sign-in link</button>
            <p className="ez-meta portal-wrap">No password needed. We send a one-time link that expires in 15 minutes.</p>
          </form>
        ) : (
          <div className="portal-stack">
            <div className="ez-empty__icon portal-auth-icon"><Mail size={20} aria-hidden="true" /></div>
            <div>
              <h1 className="portal-auth-title">Check your email</h1>
              <p className="portal-muted">We sent a sign-in link to <b className="portal-strong">{email.trim()}</b>.</p>
            </div>
            <div className="portal-mail">
              <div className="ez-meta">From Acme &lt;portal@acme.com&gt; · just now</div>
              <div className="ez-row-title portal-wrap">Your sign-in link for the Acme client portal</div>
              <p className="portal-muted portal-small">Click the button below to sign in. If you did not ask for this, you can ignore this email.</p>
              <Btn variant="primary" icon={ArrowRight} onClick={() => nav('/requests')}>Sign in to Acme</Btn>
            </div>
            <div className="portal-row portal-between">
              <Btn variant="link" size="sm" onClick={() => { setSent(false); setResent(false) }}>Use a different email</Btn>
              {resent ? <span className="ez-meta portal-row"><Check size={14} aria-hidden="true" />Link sent again</span>
                : <Btn variant="link" size="sm" onClick={() => setResent(true)}>Resend link</Btn>}
            </div>
          </div>
        )}
      </div>
      <div className="ez-meta portal-auth-foot">Need access? Ask your company admin to invite you. · Powered by EzyDesk</div>
    </div>
  )
}

/* ---------- requests ---------- */
function Requests() {
  const { requests, addRequest } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const filter = params.get('view') || 'open'
  const creating = params.get('new') === '1'
  const nav = useNavigate()
  const setFilter = (v) => setParams(v === 'open' ? {} : { view: v }, { replace: true })
  const closeNew = () => { const p = new URLSearchParams(params); p.delete('new'); p.delete('subject'); setParams(p, { replace: true }) }

  const rows = requests.filter((r) => filter === 'all' || (filter === 'open' ? r.status !== 'resolved' : r.status === 'resolved'))
  const waiting = requests.filter((r) => r.status === 'waiting')
  return (
    <>
      <PageTitle title="Requests" sub="Everything you and your team have asked Acme.">
        <Btn variant="primary" icon={Plus} onClick={() => setParams({ ...Object.fromEntries(params), new: '1' })}>New request</Btn>
      </PageTitle>
      {waiting.length > 0 && filter !== 'resolved' && (
        <div className="vela-alert vela-alert--warning portal-callout" role="status">
          <span className="vela-alert__icon"><Clock aria-hidden="true" /></span>
          <span className="portal-grow"><b>#{waiting[0].id} is waiting for your reply.</b> <span className="portal-muted">{waiting[0].by} asked a question {waiting[0].updated.toLowerCase()}.</span></span>
          <Btn variant="secondary" size="sm" to={`/requests/${waiting[0].id}`}>Reply<ChevronRight aria-hidden="true" /></Btn>
        </div>
      )}
      <div className="portal-section">
        <div className="portal-tabbar">
          <Tabs label="Request views" value={filter} onChange={setFilter} items={[{ id: 'open', label: 'Open' }, { id: 'resolved', label: 'Resolved' }, { id: 'all', label: 'All' }]} />
          <span className="ez-meta portal-hide-sm">Requests from {ME.company}</span>
        </div>
        <div className="ez-table-wrap">
          {rows.length ? (
            <>
              <div className="ez-table-scroll portal-req-table">
                <table className="ez-table">
                  <thead><tr><th>Request</th><th>Product</th><th>Status</th><th>Updated by</th><th className="portal-num-th">Last update</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="portal-click" onClick={() => nav(`/requests/${r.id}`)}>
                        <td className="portal-subject-cell"><span className="ez-table__id">#{r.id}</span><Link to={`/requests/${r.id}`} className="portal-subject" onClick={(e) => e.stopPropagation()}>{r.subject}</Link></td>
                        <td><Product name={r.product} /></td>
                        <td><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge></td>
                        <td className="portal-muted">{r.by}</td>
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
                      <div className="ez-meta"><span className="ez-mono">#{r.id}</span> · {r.product} · {r.updated}</div>
                    </div>
                    <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                  </Link>
                ))}
              </div>
            </>
          ) : <Empty title="Nothing here">No requests in this view.</Empty>}
        </div>
      </div>
      <NewRequestModal open={creating} initialSubject={params.get('subject') || ''} onClose={closeNew}
        onCreate={({ subject, product, description }) => {
          const id = Math.max(...requests.map((r) => r.id)) + 1
          addRequest({ id, subject, product, status: 'open', updated: 'Just now', by: 'You', opened: '17 Nov', description })
          nav(`/requests/${id}`)
        }} />
    </>
  )
}

function RequestDetail() {
  const { id } = useParams()
  const { requests, updateRequest } = useOutletContext()
  const r = requests.find((x) => String(x.id) === id)
  if (!r) return <NotFound what="request" back="/requests" backLabel="all requests" />
  return <RequestThread key={r.id} r={r} update={(patch) => updateRequest(r.id, patch)} />
}

function RequestThread({ r, update }) {
  const base = r.id === 1041 ? THREAD_1041 : r.id === 1047 ? THREAD_1047 : r.id === 1032 ? THREAD_1032 : [
    { id: 1, who: ME.name, you: true, time: r.updated === 'Just now' ? 'Just now' : `${r.opened}, 09:12`, text: r.description || `${r.subject}. Details are in the attached screenshot.` },
    ...(r.status === 'resolved' ? [{ id: 2, who: r.agent, role: 'Acme Support', time: r.updated, text: 'This is done on our side. Let us know if anything else comes up.' }, { id: 3, sys: true, time: r.updated, text: 'Request marked as resolved' }] : []),
  ]
  const [msgs, setMsgs] = useState(base)
  const [draft, setDraft] = useState('')
  const [files, setFiles] = useState([])
  const [closing, setClosing] = useState(false)
  const send = () => {
    if (!draft.trim() && !files.length) return
    setMsgs((m) => [...m, { id: Date.now(), who: ME.name, you: true, time: 'Just now', text: draft.trim(), files }])
    setDraft(''); setFiles([])
    update({ updated: 'Just now', by: 'You', ...(r.status === 'waiting' ? { status: 'open' } : {}) })
  }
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
              <Btn size="sm" onClick={() => { update({ status: 'open', updated: 'Just now', by: 'You' }); setMsgs((m) => [...m, { id: Date.now(), sys: true, time: 'Just now', text: 'You reopened this request' }]) }}>Reopen request</Btn>
            </div>
          )}
        </section>
        <div className="portal-stack">
          <Card title="Details">
            <dl className="ez-facts">
              <dt>Status</dt><dd><Badge tone={st.tone}>{st.label}</Badge></dd>
              <dt>Product</dt><dd><Product name={r.product} /></dd>
              <dt>Requester</dt><dd>{ME.name}</dd>
              <dt>Handled by</dt><dd>{r.agent || 'Acme Support team'}</dd>
              <dt>Opened</dt><dd className="ez-mono">{r.opened}</dd>
            </dl>
            {r.status !== 'resolved' && <div className="portal-card-action"><Btn size="sm" icon={CircleCheck} onClick={() => setClosing(true)}>Mark as resolved</Btn></div>}
          </Card>
          {r.card && (
            <Card title="Linked work">
              <p className="ez-meta portal-wrap portal-gap-b">Acme’s engineering progress on this request</p>
              <ol className="portal-steps">
                {['Planned', 'In progress', 'In review', 'Done'].map((s, i, arr) => {
                  const cur = arr.indexOf(r.card)
                  const done = i < cur || (cur === arr.length - 1 && i === cur)
                  return <li key={s} className={cx('portal-step', done && 'done', i === cur && 'cur')} aria-current={i === cur ? 'step' : undefined}><span aria-hidden="true" />{s}</li>
                })}
              </ol>
              <Btn variant="link" size="sm" to="/progress" className="portal-gap-t">See project board<ChevronRight aria-hidden="true" /></Btn>
            </Card>
          )}
        </div>
      </div>
      <Dialog open={closing} onClose={() => setClosing(false)} title="Mark as resolved?" size="sm"
        desc={`Acme will close #${r.id}. You can reopen it within 7 days if anything comes up again.`}
        footer={<>
          <Btn onClick={() => setClosing(false)}>Keep open</Btn>
          <Btn variant="primary" onClick={() => { update({ status: 'resolved', updated: 'Just now', by: 'You' }); setMsgs((m) => [...m, { id: Date.now(), sys: true, time: 'Just now', text: 'You marked this request as resolved' }]); setClosing(false) }}>Mark as resolved</Btn>
        </>} />
    </>
  )
}

function NewRequestModal({ open, onClose, onCreate, initialSubject }) {
  const [subject, setSubject] = useState(initialSubject)
  const [product, setProduct] = useState('Acme CRM')
  const [description, setDescription] = useState('')
  useEffect(() => { if (open) setSubject(initialSubject) }, [open, initialSubject])
  const submit = () => { onCreate({ subject: subject.trim(), product, description: description.trim() }); setSubject(''); setDescription('') }
  return (
    <Dialog open={open} onClose={onClose} title="New request" desc="The Acme team replies here and by email." footer={<>
      <Btn onClick={onClose}>Cancel</Btn>
      <Btn variant="primary" disabled={!subject.trim()} onClick={submit}>Create request</Btn>
    </>}>
      <div className="portal-stack">
        <Field label="Product"><Select options={['Acme CRM', 'Acme Pay']} value={product} onChange={(e) => setProduct(e.target.value)} /></Field>
        <Field label="Subject"><Input placeholder="Short summary" value={subject} autoFocus onChange={(e) => setSubject(e.target.value)} /></Field>
        <Field label="Description" hint="Steps to reproduce, screenshots and links help us answer faster."><Textarea placeholder="What happened?" value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <Field label="Priority"><Select options={['Normal', 'High', 'Urgent']} /></Field>
      </div>
    </Dialog>
  )
}

/* ---------- project progress ---------- */
function ProjectProgress() {
  const cols = ['Planned', 'In progress', 'In review', 'Done']
  const done = CARDS.filter((c) => c.col === 'Done').length
  const pct = Math.round((done / CARDS.length) * 100)
  return (
    <>
      <PageTitle title="Rossi Labs rollout" sub="Read-only view of the work Acme is doing for you. Updated live.">
        <span className="ez-meta portal-row"><CalendarDays size={14} aria-hidden="true" />Go-live target <span className="ez-mono">Fri 11 Dec</span></span>
      </PageTitle>
      <div className="portal-milestones">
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
      </div>
      <div className="portal-section">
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
                      {link ? <Link to={`/requests/${link[1]}`} className="portal-small">{x.meta}</Link> : <span className="ez-meta">{x.meta}</span>}
                      {x.assignee && <span className="vela-avatar vela-avatar--xs ez-tint-gray" title={x.assignee} aria-label={x.assignee}>{initialsOf(x.assignee)}</span>}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------- meetings ---------- */
const ROOMS = { u1: 'checkin', u2: 'training' }

function Meetings() {
  const { upcoming, setUpcoming } = useOutletContext()
  const [rec, setRec] = useState(null)
  const [cancel, setCancel] = useState(null)
  const [resched, setResched] = useState(null)
  const [slot, setSlot] = useState(null)
  const [transcript, setTranscript] = useState(false)
  return (
    <>
      <PageTitle title="Meetings" sub="Your appointments with Acme and shared recordings.">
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
                <Btn size="sm" variant="ghost" onClick={() => { setResched(m); setSlot(null) }}>Reschedule</Btn>
                <Btn size="sm" variant="ghost" onClick={() => setCancel(m)}>Cancel</Btn>
                <Btn size="sm" variant="secondary" icon={Video} href={JOIN_URL(ROOMS[m.id] || 'checkin')}>Join</Btn>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="portal-section" aria-labelledby="portal-past">
        <h2 className="ez-section-title" id="portal-past">Past meetings</h2>
        <div className="vela-card portal-list">
          {PAST.map((m) => (
            <button key={m.id} type="button" className="ez-row portal-row-btn" onClick={() => { setRec(m); setTranscript(false) }}>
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
      </section>

      <Panel open={!!rec} onClose={() => setRec(null)} title={rec?.title}>
        {rec && (
          <div className="portal-stack">
            <div className="portal-player"><Play size={22} aria-hidden="true" /><span className="ez-mono portal-small">{rec.len}</span></div>
            <div className="ez-meta portal-wrap"><span className="ez-mono">{rec.date}</span> · with {rec.with} · shared by Acme</div>
            <div><h3 className="portal-h3">Summary</h3><p>{rec.summary}</p></div>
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
        <Btn variant="danger" onClick={() => { setUpcoming((u) => u.filter((x) => x.id !== cancel.id)); setCancel(null) }}>Cancel meeting</Btn>
      </>}>
        {cancel && <Field label="Reason (optional)"><Textarea placeholder="Let Acme know why" /></Field>}
      </Dialog>
      <Dialog open={!!resched} onClose={() => setResched(null)} title="Reschedule meeting" desc={resched ? `${resched.title} with ${resched.with}. Now: ${resched.when}` : ''} footer={<>
        <Btn onClick={() => setResched(null)}>Keep current time</Btn>
        <Btn variant="primary" disabled={!slot} onClick={() => { setUpcoming((u) => u.map((x) => (x.id === resched.id ? { ...x, when: slot, moved: true } : x))); setResched(null) }}>Confirm new time</Btn>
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
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const cat = params.get('cat')
  const set = (patch) => {
    const p = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    setParams(p, { replace: true })
  }
  const list = KB.filter((k) => (!cat || k.cat === cat) && (k.title + ' ' + k.body.join(' ')).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <div className="vela-card portal-hero">
        <h1 className="ez-page-title">How can we help?</h1>
        <p className="portal-muted">Guides for Acme CRM and Acme Pay, written by the Acme team.</p>
        <div className="vela-input-group portal-hero-search">
          <span className="vela-input-group__icon"><Search aria-hidden="true" /></span>
          <input className="vela-input vela-input--has-icon" placeholder="Search articles" value={q} onChange={(e) => set({ q: e.target.value })} aria-label="Search articles" />
        </div>
      </div>
      <div className="portal-cats">
        {KB_CATS.map((c) => (
          <button key={c.name} type="button" className={cx('portal-cat', cat === c.name && 'on')} aria-pressed={cat === c.name} onClick={() => set({ cat: cat === c.name ? null : c.name })}>
            <span className="ez-row-title">{c.name}</span><span className="ez-meta"><span className="ez-mono">{c.n}</span> articles</span>
          </button>
        ))}
      </div>
      <section className="portal-section">
        <div className="portal-row portal-between">
          <h2 className="ez-section-title">{cat ?? (q ? 'Results' : 'Popular articles')}</h2>
          {(cat || q) && <Btn variant="link" size="sm" onClick={() => setParams({}, { replace: true })}>Clear filters</Btn>}
        </div>
        <div className="vela-card portal-list">
          {list.length ? list.map((a) => (
            <Link key={a.id} to={`/help/${a.id}`} className="ez-row portal-link-row">
              <span className="ez-row__icon"><FileText aria-hidden="true" /></span>
              <span className="ez-row__body"><span className="ez-row-title portal-block">{a.title}</span><span className="ez-meta portal-block">{a.cat}</span></span>
              <ChevronRight size={16} className="portal-subtle" aria-hidden="true" />
            </Link>
          )) : <Empty icon={Search} title="No articles found" action={<Btn to={`/requests?new=1${q ? `&subject=${encodeURIComponent(q)}` : ''}`}>Open a request</Btn>}>Try another word, or ask the Acme team.</Empty>}
        </div>
      </section>
    </>
  )
}

function Article() {
  const { articleId } = useParams()
  const a = KB.find((k) => k.id === articleId)
  const [rated, setRated] = useState(null)
  if (!a) return <NotFound what="article" back="/help" backLabel="Help center" />
  const related = KB.filter((k) => k.id !== a.id && k.cat === a.cat).concat(KB.filter((k) => k.id !== a.id && k.cat !== a.cat)).slice(0, 3)
  return (
    <div className="portal-article-wrap">
      <article className="vela-card portal-article">
        <Btn variant="ghost" size="sm" icon={ChevronLeft} to="/help" className="portal-back">Help center</Btn>
        <Link to={`/help?cat=${encodeURIComponent(a.cat)}`} className="portal-small">{a.cat}</Link>
        <h1 className="ez-page-title portal-wrap">{a.title}</h1>
        <div className="ez-meta">Updated 2 weeks ago · Acme CRM</div>
        <ol className="portal-article-body">{a.body.map((p) => <li key={p}>{p}</li>)}</ol>
        <div className="portal-rate">
          {rated ? <span className="ez-meta portal-row"><Check size={14} aria-hidden="true" />Thanks for the feedback.</span> : (
            <><span className="portal-small">Was this article helpful?</span>
              <div className="portal-row"><Btn size="sm" icon={ThumbsUp} onClick={() => setRated('up')}>Yes</Btn><Btn size="sm" icon={ThumbsDown} onClick={() => setRated('down')}>No</Btn></div></>
          )}
        </div>
        <div className="portal-still">
          <div><div className="ez-row-title">Still need help?</div><div className="ez-meta portal-wrap">Open a request and the Acme team will reply here.</div></div>
          <Btn variant="primary" size="sm" icon={Plus} to={`/requests?new=1&subject=${encodeURIComponent(`Question about: ${a.title}`)}`}>New request</Btn>
        </div>
      </article>
      <aside className="portal-related" aria-labelledby="portal-related">
        <h2 className="ez-section-title" id="portal-related">Related articles</h2>
        {related.map((k) => <Link key={k.id} to={`/help/${k.id}`} className="portal-related-link"><FileText size={14} aria-hidden="true" />{k.title}</Link>)}
      </aside>
    </div>
  )
}

/* ---------- changelog ---------- */
function Changelog() {
  const [kind, setKind] = useState('All')
  const [subscribed, setSubscribed] = useState(false)
  return (
    <>
      <PageTitle title="Changelog" sub="What’s new in Acme CRM.">
        <Btn icon={subscribed ? Check : Mail} onClick={() => setSubscribed((s) => !s)}>{subscribed ? 'Subscribed by email' : 'Get updates by email'}</Btn>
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
                      <Badge tone={CL_TONE[k]} className="portal-log-chip">{k}</Badge><span>{t}{t.includes('Safari 17') && <> · <Link to="/requests/1041">your request #1041</Link></>}</span>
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
function Account() {
  const { theme, setTheme, openInvite, signOut } = useOutletContext()
  const [form, setForm] = useState({ name: ME.name, role: ME.role, zone: ME.zone })
  const [saved, setSaved] = useState(true)
  const edit = (patch) => { setForm((f) => ({ ...f, ...patch })); setSaved(false) }
  const prefs = [
    ['Acme replies to one of my requests', true], ['A request changes status', true],
    ['Meeting reminders, 1 hour before', true], ['New releases in the changelog', false],
  ]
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
              {saved ? <span className="ez-meta portal-row"><Check size={14} aria-hidden="true" />Saved</span> : <Btn variant="primary" disabled={!form.name.trim()} onClick={() => setSaved(true)}>Save changes</Btn>}
            </div>
          </div>
        </Card>
        <div className="portal-stack">
          <Card title="Email notifications">
            <div className="portal-stack portal-stack--sm">
              {prefs.map(([label, on]) => <Toggle key={label} label={label} on={on} />)}
            </div>
          </Card>
          <Card title="Appearance">
            <div className="portal-row portal-between"><span>Theme</span>
              <div className="ez-chip-tabs" role="tablist" aria-label="Theme">
                {[['light', 'Light'], ['dark', 'Dark']].map(([id, l]) => <button key={id} type="button" role="tab" aria-selected={theme === id} className="ez-chip-tab" onClick={() => setTheme(id)}>{l}</button>)}
              </div>
            </div>
          </Card>
        </div>
        <Card title="People with access" actions={<Btn size="sm" icon={UserPlus} onClick={openInvite}>Invite</Btn>}>
          <div className="portal-stack portal-stack--sm">
            {TEAM.map((t) => (
              <div key={t.email} className="portal-row">
                <Avatar name={t.name} />
                <div className="portal-grow"><div className="ez-row-title">{t.name}{t.name === ME.name && <span className="portal-muted"> (you)</span>}</div><div className="ez-meta">{t.email}</div></div>
                <span className="ez-meta portal-hide-sm">{t.access}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Sign-in">
          <div className="portal-stack">
            <p className="portal-muted portal-small">You sign in with a one-time link sent to {ME.email}. Signed in on this browser since 9 Nov.</p>
            <div className="portal-row portal-wrap-row"><Btn icon={LogOut} onClick={signOut}>Sign out</Btn><Btn variant="ghost" onClick={signOut}>Sign out of all devices</Btn></div>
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

function InviteModal({ open, onClose }) {
  const [sent, setSent] = useState(false)
  const [emails, setEmails] = useState('')
  const count = useMemo(() => emails.split(',').map((e) => e.trim()).filter((e) => e.includes('@')).length, [emails])
  const close = () => { setSent(false); setEmails(''); onClose() }
  return (
    <Dialog open={open} onClose={close} title="Invite teammates" desc={sent ? undefined : `They get an email to join the ${ME.company} portal.`} footer={sent
      ? <Btn variant="primary" onClick={close}>Done</Btn>
      : <><Btn onClick={close}>Cancel</Btn><Btn variant="primary" disabled={!count} onClick={() => setSent(true)}>{count > 1 ? `Send ${count} invites` : 'Send invite'}</Btn></>}>
      {sent ? <p>{count > 1 ? `${count} invites sent.` : 'Invite sent.'} Your teammates get an email to join the {ME.company} portal.</p> : (
        <div className="portal-stack">
          <Field label="Email addresses" hint="Separate with commas"><Input placeholder="name@rossilabs.it" value={emails} autoFocus onChange={(e) => setEmails(e.target.value)} /></Field>
          <Field label="Access"><Select options={['Can view and create requests', 'View only']} /></Field>
          <div>
            <div className="vela-field__label portal-gap-b">People with access</div>
            {TEAM.map((t) => (
              <div key={t.email} className="portal-row portal-team-row"><Avatar name={t.name} size="xs" /><span className="portal-grow">{t.name}</span><span className="ez-meta">{t.access === 'Can view and create requests' ? 'Member' : t.access}</span></div>
            ))}
          </div>
        </div>
      )}
    </Dialog>
  )
}
