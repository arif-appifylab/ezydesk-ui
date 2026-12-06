import { useEffect, useRef, useState } from 'react'
import {
  House, MessageCircle, CircleHelp, X, ChevronLeft, ChevronRight, Search, SendHorizontal, Paperclip,
  CalendarDays, Video, Ticket, Bot, ThumbsUp, ThumbsDown, ExternalLink, MessagesSquare, Camera, Mail,
  Phone, Package, ShoppingCart, RotateCcw, Check, QrCode,
} from 'lucide-react'
import { Avatar, cx } from '../../components/ui'
import { useArticles, liveArticles, readMins, findArticle, rateArticle, FEEDBACK_REASONS } from '../../data/articles'
import { toast as appToast, createStore, useStore } from '../settings/toast'
import { spendCredits, aiFeatureOn } from '../../data/aiCredits'
import { useRequests, findRequest, logRequest } from '../tickets/store'
import { requestsOf, portalThread, STATUS } from '../../apps/portal/data'
import { SLOTS, ITEMS, CART, cartTotal, findOrder, CHANNELS } from './data'

let seq = 1000
export const uid = () => ++seq

/* The app's one toast (bottom left). */
export const toast = (text) => appToast(text)

/* ---------- the workspace's AI agent ----------
 * Answers in the messenger come from the workspace's AI agent and run on its AI credits (src/data/aiCredits.js).
 * An answer marked `ai: true` takes one credit; with no credits left the visitor is handed to a person instead,
 * and the preview bar shows "Out of AI credits". */
export const AI_AGENT = 'Acme AI agent'
export const widgetAiStore = createStore({ outOfCredits: false })
export const useWidgetAi = () => useStore(widgetAiStore)[0]
/** Wrap a responder: AI answers spend a credit, or fall back to `handoff` when none are left. */
export const withAi = (answer, handoff) => (t) => {
  const out = answer(t)
  if (!out.some((m) => m.ai)) return out
  if (!aiFeatureOn('customer')) return handoff(t) // AI agent answers turned off in AI › Connections
  if (spendCredits(1, 'Customer AI agent')) return out
  widgetAiStore.set({ outOfCredits: true })
  return handoff(t)
}

export function Bar({ onBack, children, right }) {
  return (
    <div className="widget-bar">
      {onBack ? <button className="widget-icon" onClick={onBack} aria-label="Back"><ChevronLeft size={18} strokeWidth={1.8} /></button> : <span style={{ width: 30 }} />}
      <div className="row grow" style={{ justifyContent: 'center', minWidth: 0 }}>{children}</div>
      {right || <span style={{ width: 30 }} />}
    </div>
  )
}

export function NavBar({ tab, go, requests = true }) {
  const tabs = [['home', 'Home', House], ['messages', 'Messages', MessageCircle], ...(requests ? [['requests', 'Requests', Ticket]] : []), ['help', 'Help', CircleHelp]]
  return (
    <nav className="widget-nav">
      {tabs.map(([id, label, Icon]) => (
        <button key={id} className={cx(tab === id && 'on')} onClick={() => go(id)}>
          <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
        </button>
      ))}
    </nav>
  )
}

export const lastText = (messages) => [...messages].reverse().find((m) => m.text)?.text || ''

/* ---------- channels card (home tab) ---------- */
const CH_ICON = { whatsapp: Phone, messenger: MessagesSquare, instagram: Camera, email: Mail }
const CH_NOTE = {
  whatsapp: 'Opens WhatsApp. Replies come from the same Acme team.',
  messenger: 'Opens Messenger. Your history with us stays in one place.',
  instagram: 'Send us a DM on Instagram.',
  email: 'Write to us. We reply within a few hours.',
}
export function ChannelsCard({ site }) {
  const [pick, setPick] = useState(null)
  const list = CHANNELS[site]
  const sel = list.find((c) => c[0] === pick)
  return (
    <div className="widget-card">
      <div className="widget-card-label">Continue on another channel</div>
      <div className="widget-channels">
        {list.map(([id, label]) => {
          const Icon = CH_ICON[id]
          return (
            <button key={id} className={cx('widget-channel', pick === id && 'on')} onClick={() => setPick(pick === id ? null : id)}>
              <Icon size={16} strokeWidth={1.8} />{label}
            </button>
          )
        })}
      </div>
      {sel && (
        <div className="widget-channel-detail">
          <div className="grow"><b className="small">{sel[2]}</b><div className="xs muted">{CH_NOTE[sel[0]]}</div></div>
          <button className="widget-ghost" onClick={() => toast(`Opened ${sel[1]} in a new tab`)}><ExternalLink size={14} strokeWidth={1.8} />Open</button>
        </div>
      )}
    </div>
  )
}

/* ---------- help ---------- */
/** Articles switched on for the chat widget. product(name) picks the products this site covers. */
export const useWidgetArticles = (product) => liveArticles(useArticles(), 'widget').filter((a) => product(a.product))

export function Help({ product, onArticle, onMiss }) {
  const [q, setQ] = useState('')
  const list = useWidgetArticles(product).filter((a) => `${a.title} ${a.category} ${a.body.join(' ')}`.toLowerCase().includes(q.toLowerCase()))
  // Self-service mode: a search with no results unlocks the contact options.
  useEffect(() => { if (q.trim().length > 2 && list.length === 0) onMiss?.() }, [q, list.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const cats = [...new Set(list.map((a) => a.product))]
  return (
    <div className="widget-scroll">
      <div className="widget-bar center"><b>Help</b></div>
      <div style={{ padding: '4px 14px 10px' }}>
        <div className="widget-input"><Search size={16} strokeWidth={1.8} /><input placeholder="Search for help" aria-label="Search for help" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {cats.map((c) => (
        <div key={c} className="widget-group">
          <div className="widget-group-head">{c}</div>
          {list.filter((a) => a.product === c).map((a) => (
            <button key={a.id} className="widget-link row-pad" onClick={() => onArticle(a.id)}>
              <span><span className="block">{a.title}</span><span className="xs muted">{a.category}</span></span><ChevronRight size={16} strokeWidth={1.8} />
            </button>
          ))}
        </div>
      ))}
      {list.length === 0 && <div className="widget-empty">{q ? <>No articles match “{q}”.</> : 'No help articles yet.'} <br />Send us a message and we will help.</div>}
    </div>
  )
}

export function ArticleView({ id, onBack, visitor = 'Website visitor', onContact }) {
  const a = liveArticles(useArticles(), 'widget').find((x) => x.id === id)
  const [rated, setRated] = useState(null) // null | 'down' (asking why) | 'done'
  const [why, setWhy] = useState('')
  const [comment, setComment] = useState('')
  const vote = (yes, withReason) => { rateArticle(a.id, yes, withReason ? { reason: why, comment, from: visitor, surface: 'Chat widget' } : {}); setRated(yes ? 'done' : 'sorry') }
  if (!a) {
    return (
      <div className="widget-col">
        <Bar onBack={onBack}><span className="small muted">Help</span></Bar>
        <div className="widget-empty">This article is no longer available.</div>
      </div>
    )
  }
  return (
    <div className="widget-col">
      <Bar onBack={onBack}><span className="small muted">{a.product} · {a.category}</span></Bar>
      <div className="widget-scroll widget-article">
        <h3>{a.title}</h3>
        <div className="xs muted" style={{ margin: '4px 0 14px' }}><span className="ez-mono">{readMins(a)}</span> min read · Updated {a.updated.toLowerCase()}</div>
        {a.body.map((p, i) => <p key={i}>{p}</p>)}
        <div className={cx('widget-rate', rated === 'down' && 'col')}>
          {rated === 'done' ? <span className="small muted">Thanks for the feedback.</span>
            : rated === 'sorry' ? <><span className="small muted">Thanks. We will improve this article.</span>{onContact && <button className="widget-ghost" onClick={onContact}>Message us</button>}</>
            : rated === 'down' ? (
              <>
                <span className="small">What was wrong?</span>
                <div className="widget-reasons" role="radiogroup" aria-label="Reason">
                  {FEEDBACK_REASONS.map((x) => <button key={x} type="button" role="radio" aria-checked={why === x} className={cx('widget-reason', why === x && 'on')} onClick={() => setWhy(x)}>{x}</button>)}
                </div>
                <textarea className="widget-textarea" rows={2} placeholder="Tell us more (optional)" value={comment} onChange={(e) => setComment(e.target.value)} aria-label="Tell us more" />
                <div className="row between"><button className="xs muted" onClick={() => vote(false, false)}>Skip</button><button className="widget-primary sm" disabled={!why} onClick={() => vote(false, true)}>Send feedback</button></div>
              </>
            ) : (
              <><span className="small">Did this answer your question?</span>
                <div className="row"><button className="widget-icon bordered" onClick={() => vote(true)} aria-label="Yes"><ThumbsUp size={16} strokeWidth={1.8} /></button>
                  <button className="widget-icon bordered" onClick={() => setRated('down')} aria-label="No"><ThumbsDown size={16} strokeWidth={1.8} /></button></div></>
            )}
        </div>
      </div>
    </div>
  )
}

/* ---------- conversation ---------- */
/** respond(text) returns the answer; an entry with `delay` (ms) arrives later (a person replying). closed: no composer. */
export function Conversation({ title, sub, logo, messages, setMessages, onBack, onClose, onArticle, booked, onBook, respond, onAction, footer, closed, onNew }) {
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const ref = useRef(null)
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [messages.length, typing])

  const send = (text) => {
    const t = (text ?? draft).trim(); if (!t) return
    setMessages((m) => [...m, { id: uid(), kind: 'me', text: t }])
    setDraft('')
    if (respond) {
      setTyping(true)
      const out = respond(t)
      setTimeout(() => { setTyping(false); setMessages((m) => [...m, ...out.filter((x) => !x.delay)]) }, 700)
      out.filter((x) => x.delay).forEach((x) => setTimeout(() => setMessages((m) => [...m, { ...x, delay: undefined }]), x.delay))
    }
  }
  const last = messages[messages.length - 1]
  return (
    <div className="widget-col">
      <Bar onBack={onBack} right={onClose ? <button className="widget-icon" onClick={onClose} aria-label="Close messenger"><X size={16} strokeWidth={1.8} /></button> : null}>
        {logo ? <span className="widget-logo">A</span> : <Avatar name={title} size={28} presence="online" />}
        <div style={{ minWidth: 0 }}><b className="truncate block-b">{title}</b><div className="xs muted truncate">{sub}</div></div>
      </Bar>
      <div className="widget-scroll widget-thread" ref={ref}>
        {messages.map((m) => <Msg key={m.id} m={m} onArticle={onArticle} booked={booked} onBook={onBook} onAction={onAction} />)}
        {typing && <div className="widget-typing"><span /><span /><span /></div>}
        {!typing && last?.quick && (
          <div className="widget-quick">
            {last.quick.map((q) => <button key={q} onClick={() => send(q)}>{q}</button>)}
          </div>
        )}
        {footer}
      </div>
      {closed ? (
        <div className="widget-composer widget-closed">
          <span className="small muted grow">This conversation is closed.</span>
          {onNew && <button className="widget-ghost" onClick={onNew}>Send us a message</button>}
        </div>
      ) : <div className="widget-composer">
        <input placeholder="Message…" aria-label="Message" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button className="widget-icon" aria-label="Attach file" onClick={() => setMessages((m) => [...m, { id: uid(), kind: 'me', file: true, text: `photo-${m.filter((x) => x.file).length + 1}.jpg` }])}><Paperclip size={16} strokeWidth={1.8} /></button>
        <button className={cx('widget-icon', draft.trim() && 'widget-accent')} onClick={() => send()} aria-label="Send"><SendHorizontal size={16} strokeWidth={1.8} /></button>
      </div>}
    </div>
  )
}

const STATUS_ICON = { ticket: Ticket, order: Package, return: RotateCcw, cart: ShoppingCart }

function Msg({ m, onArticle, booked, onBook, onAction }) {
  if (m.kind === 'divider') return <div className="widget-divider"><span>{m.text}</span></div>
  if (m.kind === 'status') {
    const Icon = STATUS_ICON[m.icon] || Ticket
    return <div className="widget-status"><Icon size={14} strokeWidth={1.8} />{m.text}</div>
  }
  if (m.kind === 'me') return <div className="widget-msg me"><div className={cx('widget-bubble', m.file && 'widget-file')}>{m.file && <Paperclip size={14} strokeWidth={1.8} />}{m.text}</div></div>
  if (m.kind === 'booking') {
    // booked: the live booking from the shared calendar store, or null.
    return booked && booked.status !== 'cancelled' ? (
      <>
        <div className="widget-status"><CalendarDays size={14} strokeWidth={1.8} />Call booked · {booked.label}</div>
        <div className="widget-msg them">
          <Avatar name="Rafi Hasan" size={26} />
          <div className="widget-bubble widget-meet">
            <b>{booked.type} · 45 min</b>
            <div className="small muted">{booked.label} · Hosted by {booked.host}</div>
            <a className="widget-primary sm" href={booked.joinHref}><Video size={14} strokeWidth={1.8} />Join meeting</a>
            <div className="xs muted"><a className="widget-accent" href={booked.rescheduleHref}>Reschedule</a></div>
          </div>
        </div>
      </>
    ) : (
      <div className="widget-msg them">
        <Avatar name="Rafi Hasan" size={26} />
        <div className="widget-bubble widget-slots">
          {booked?.status === 'cancelled' && <div className="xs muted">Your demo was cancelled. Pick a new time:</div>}
          <b>Product demo · 45 min</b>
          <div className="xs muted">Times in your timezone (GMT+5:30)</div>
          {SLOTS.map((s) => <button key={s.label} className="widget-slot ez-mono" onClick={() => onBook?.(s)}>{s.label}</button>)}
        </div>
      </div>
    )
  }
  const isBot = m.kind === 'bot'
  const hasCards = m.products || m.order || m.cart
  return (
    <div className={cx('widget-msg them', hasCards && 'wide')}>
      {isBot ? <span className="widget-bot"><Bot size={14} strokeWidth={1.8} /></span> : <Avatar name={m.who} size={26} />}
      <div className="stack sm" style={{ minWidth: 0, flex: 1 }}>
        {m.text && (
          <div className="widget-bubble">
            {m.text}
            {m.article && (
              <button className="widget-artcard" onClick={() => onArticle(m.article)}>
                <CircleHelp size={16} strokeWidth={1.8} /><span className="grow">{findArticle(m.article)?.title ?? 'Help article'}</span><ChevronRight size={14} strokeWidth={1.8} />
              </button>
            )}
            {m.actions && (
              <div className="widget-actions">
                {m.actions.map(([label, act]) => <button key={act} className="widget-slot" onClick={() => onAction?.(act)}>{label}</button>)}
              </div>
            )}
          </div>
        )}
        {m.order && <OrderCard order={findOrder(m.order)} onTrack={(id) => onAction?.(`track:${id}`)} />}
        {m.cart && <CartCard />}
        {m.products && <ProductCards ids={m.products} />}
        <div className="xs muted">{m.by || (isBot ? `${AI_AGENT} · from the help center` : m.who)}</div>
      </div>
    </div>
  )
}

/* ---------- commerce cards inside the conversation ---------- */
export function ProductCards({ ids }) {
  const [added, setAdded] = useState([])
  return (
    <div className={cx('widget-products', ids.length > 1 && 'multi')}>
      {ids.map((id) => {
        const p = ITEMS[id]; const Icon = p.icon
        return (
          <div key={id} className="widget-product">
            <div className="widget-thumb"><Icon size={30} strokeWidth={1.8} /></div>
            <div className="widget-product-body">
              <div className="small truncate" style={{ fontWeight: 600 }}>{p.name}</div>
              <div className="small muted ez-mono">${p.price}</div>
              {added.includes(id)
                ? <button className="widget-ghost full" disabled><Check size={12} strokeWidth={1.8} />In your cart</button>
                : <button className="widget-ghost full" onClick={() => { setAdded((a) => [...a, id]); toast(`${p.name} added to your cart`) }}>Add to cart</button>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function OrderCard({ order, onTrack }) {
  const now = order.steps.find((s) => s[2] === 'now')
  return (
    <div className="widget-ocard">
      <div className="row between">
        <b className="small">Order <span className="ez-mono">#{order.id}</span></b>
        <span className={cx('chip', order.tone)}>{order.status}</span>
      </div>
      <div className="xs muted truncate" style={{ marginTop: 4 }}>{order.items.map((i) => ITEMS[i.p].name).join(', ')} · <span className="ez-mono">${order.total}</span></div>
      <div className="xs" style={{ marginTop: 6 }}>{order.eta ? <>Expected <b>{order.eta}</b>{now ? ` · ${now[1].split(' · ').slice(-1)[0]}` : ''}</> : <>Delivered {order.delivered}</>}</div>
      <button className="widget-track" onClick={() => onTrack?.(order.id)}>
        <span>{order.carrier} · <span className="ez-mono">{order.tracking}</span></span><span className="row" style={{ gap: 4 }}>Track <ChevronRight size={12} strokeWidth={1.8} /></span>
      </button>
    </div>
  )
}

export function CartCard() {
  return (
    <div className="widget-ocard">
      <div className="row between"><b className="small">Your cart</b><span className="xs muted"><span className="ez-mono">{CART.length}</span> items</span></div>
      {CART.map((i) => {
        const p = ITEMS[i.p]; const Icon = p.icon
        return (
          <div key={i.p} className="widget-cart-line">
            <span className="widget-thumb sm"><Icon size={16} strokeWidth={1.8} /></span>
            <div className="grow" style={{ minWidth: 0 }}><div className="small truncate">{p.name}</div><div className="xs muted">{i.opt}</div></div>
            <span className="small ez-mono">${p.price}</span>
          </div>
        )
      })}
      <div className="row between small" style={{ marginTop: 8 }}><span className="muted">Subtotal · free shipping</span><b className="ez-mono">${cartTotal}</b></div>
      <button className="widget-primary sm" onClick={() => toast('Checkout opened · your cart is saved')}>Go to checkout</button>
    </div>
  )
}

/* ---------- NPS survey (shown inside the messenger) ---------- */
export function NpsSheet({ product, name, onClose }) {
  const [score, setScore] = useState(null)
  const [why, setWhy] = useState('')
  const [done, setDone] = useState(false)
  return (
    <div className="widget-sheet-wrap">
      <div className="widget-sheet" role="dialog" aria-label="Survey">
        <div className="row between">
          <div className="row"><span className="widget-logo">A</span><span className="small muted">Acme · quick question</span></div>
          <button className="widget-icon" onClick={onClose} aria-label="Dismiss survey"><X size={16} strokeWidth={1.8} /></button>
        </div>
        {done ? (
          <div style={{ padding: '18px 0 6px' }}>
            <b>Thanks, {name}.</b>
            <p className="small muted" style={{ marginTop: 4 }}>Your feedback goes straight to the {product} team.</p>
            <button className="widget-primary sm" onClick={onClose}>Close</button>
          </div>
        ) : score === null ? (
          <>
            <b className="widget-sheet-q">How likely are you to recommend {product} to a friend or colleague?</b>
            <div className="widget-nps">
              {Array.from({ length: 11 }, (_, i) => <button key={i} className="ez-mono" onClick={() => setScore(i)}>{i}</button>)}
            </div>
            <div className="row between xs muted"><span>Not likely</span><span>Very likely</span></div>
          </>
        ) : (
          <>
            <div className="row" style={{ marginTop: 12 }}><span className="xs muted">Your score</span><span className="chip acc ez-mono">{score}</span>
              <button className="xs widget-accent" onClick={() => setScore(null)}>Change</button></div>
            <b className="widget-sheet-q">{score >= 9 ? 'What do you like most?' : 'What could we do better?'}</b>
            <textarea className="widget-textarea" rows={3} placeholder="Optional" value={why} onChange={(e) => setWhy(e.target.value)} />
            <button className="widget-primary sm" onClick={() => setDone(true)}>Send feedback</button>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- Requests space (Intercom "Tickets"): the visitor's requests with their status ---------- */
export function RequestsSpace({ email, onOpen }) {
  const list = requestsOf(useRequests(), email)
  return (
    <div className="widget-scroll">
      <div className="widget-bar center"><b>Requests</b></div>
      {list.map((r) => (
        <button key={r.id} className="widget-conv" onClick={() => onOpen(r.id)}>
          <span className="widget-req-icon"><Ticket size={16} strokeWidth={1.8} /></span>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="row between"><b className="truncate">{r.subject}</b></div>
            <div className="small muted truncate"><span className="ez-mono">#{r.id}</span> · {r.updated}</div>
          </div>
          <span className={cx('chip', STATUS[r.status].tone)}>{STATUS[r.status].label}</span>
        </button>
      ))}
      {list.length === 0 && <div className="widget-empty">No requests yet.<br />When the team turns a conversation into a request, you can follow it here.</div>}
    </div>
  )
}

export function RequestView({ id, me, onBack, onClose }) {
  useRequests() // re-render when the desk changes the request
  const desk = findRequest(id)
  const [draft, setDraft] = useState('')
  if (!desk) return <div className="widget-col"><Bar onBack={onBack}><b>Request</b></Bar><div className="widget-empty">This request is no longer available.</div></div>
  const r = requestsOf([desk], desk.contact.email)[0]
  const msgs = portalThread(desk, me)
  const send = () => { if (!draft.trim()) return; logRequest(id, { kind: 'customer', who: me, text: draft.trim() }, desk.status === 'Pending customer' ? { status: 'Open' } : {}); setDraft('') }
  return (
    <div className="widget-col">
      <Bar onBack={onBack} right={onClose ? <button className="widget-icon" onClick={onClose} aria-label="Close messenger"><X size={16} strokeWidth={1.8} /></button> : null}>
        <div style={{ minWidth: 0 }}><b className="truncate block-b">{r.subject}</b><div className="xs muted"><span className="ez-mono">#{r.id}</span> · {r.product}</div></div>
      </Bar>
      <div className="widget-scroll widget-thread">
        <div className="widget-ocard">
          <div className="row between"><span className="small muted">Status</span><span className={cx('chip', STATUS[r.status].tone)}>{STATUS[r.status].label}</span></div>
          <div className="row between" style={{ marginTop: 6 }}><span className="small muted">Last update</span><span className="small">{r.updated}</span></div>
          {r.agent && <div className="row between" style={{ marginTop: 6 }}><span className="small muted">Handled by</span><span className="small">{r.agent}</span></div>}
        </div>
        {msgs.map((m) => (m.sys
          ? <div key={m.id} className="widget-status"><Ticket size={14} strokeWidth={1.8} />{m.text}</div>
          : m.you ? <div key={m.id} className="widget-msg me"><div className="widget-bubble">{m.text}</div></div>
            : <div key={m.id} className="widget-msg them"><Avatar name={m.who} size={26} /><div className="stack sm" style={{ minWidth: 0, flex: 1 }}><div className="widget-bubble">{m.text}</div><div className="xs muted">{m.who}</div></div></div>))}
      </div>
      {r.status === 'resolved' ? (
        <div className="widget-composer widget-closed"><span className="small muted grow">This request is resolved. Reply in Messages to reopen it.</span></div>
      ) : (
        <div className="widget-composer">
          <input placeholder="Add a comment…" aria-label="Add a comment" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
          <button className={cx('widget-icon', draft.trim() && 'widget-accent')} onClick={send} aria-label="Send"><SendHorizontal size={16} strokeWidth={1.8} /></button>
        </div>
      )}
    </div>
  )
}

/* ---------- WhatsApp switch at the start of a conversation (Intercom), with a QR code on desktop ---------- */
// A fixed, decorative QR-style pattern (finder squares + a hashed fill). Not scannable in the preview.
const QR = (() => {
  const n = 21; const cells = []
  const finder = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (finder(x, y)) {
      const fx = x < 7 ? x : x - (n - 7); const fy = y < 7 ? y : y - (n - 7)
      const ring = Math.max(Math.abs(fx - 3), Math.abs(fy - 3))
      if (ring !== 2) cells.push([x, y])
    } else if (((x * 7 + y * 13 + x * y) % 5) < 2) cells.push([x, y])
  }
  return cells
})()
export function WhatsAppOffer({ site }) {
  const [open, setOpen] = useState(false)
  const number = CHANNELS[site].find((c) => c[0] === 'whatsapp')[2]
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  if (!open) return <button className="widget-wa-offer" onClick={() => setOpen(true)}><Phone size={14} strokeWidth={1.8} />Prefer WhatsApp? Continue there</button>
  return (
    <div className="widget-ocard widget-wa">
      {!touch && (
        <svg viewBox="0 0 21 21" className="widget-qr" role="img" aria-label={`QR code for WhatsApp ${number}`} shapeRendering="crispEdges">
          {QR.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)}
        </svg>
      )}
      <div className="grow" style={{ minWidth: 0 }}>
        <b className="small">{touch ? 'Continue on WhatsApp' : 'Scan to continue on WhatsApp'}</b>
        <div className="xs muted">{number} · the same Acme team replies there, and this chat stays in your history.</div>
        <button className="widget-ghost" style={{ marginTop: 8 }} onClick={() => toast('Opened WhatsApp in a new tab')}><QrCode size={14} strokeWidth={1.8} />Open WhatsApp</button>
      </div>
    </div>
  )
}

/* ---------- forms before chatting: pre-chat email for anonymous visitors, and the offline message form ---------- */
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())
export function PreChat({ onBack, onDone, title = 'Acme Support' }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  return (
    <div className="widget-col">
      <Bar onBack={onBack}><b>{title}</b></Bar>
      <div className="widget-scroll" style={{ padding: 16 }}>
        <div className="widget-msg them"><span className="widget-logo">A</span><div className="widget-bubble">Before we start: where can we reach you if you leave the page?</div></div>
        <label className="widget-label" htmlFor="widget-pre-name">Name (optional)</label>
        <div className="widget-input"><input id="widget-pre-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></div>
        <label className="widget-label" htmlFor="widget-pre-email">Email</label>
        <div className="widget-input"><input id="widget-pre-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></div>
        {email && !emailOk(email) && <div className="widget-err">Enter a valid email.</div>}
        <button className="widget-primary full" style={{ marginTop: 14 }} disabled={!emailOk(email)} onClick={() => onDone({ name: name.trim(), email: email.trim() })}>Start chat</button>
        <div className="xs muted" style={{ marginTop: 8 }}>We only use this to reply to you.</div>
      </div>
    </div>
  )
}

/** Shown instead of a live chat while the team is away (office hours). Creates a request the team answers by email. */
export function OfflineForm({ email: known, back, onBack, onSend }) {
  const [email, setEmail] = useState(known ?? '')
  const [text, setText] = useState('')
  return (
    <div className="widget-col">
      <Bar onBack={onBack}><b>Leave a message</b></Bar>
      <div className="widget-scroll" style={{ padding: 16 }}>
        <div className="widget-away"><span className="widget-away-dot" />We are away right now. We are back {back}, and reply by email.</div>
        {!known && <><label className="widget-label" htmlFor="widget-off-email">Email</label>
          <div className="widget-input"><input id="widget-off-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></div></>}
        <label className="widget-label" htmlFor="widget-off-msg">Message</label>
        <textarea id="widget-off-msg" className="widget-textarea" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="How can we help?" />
        <button className="widget-primary full" style={{ marginTop: 14 }} disabled={!emailOk(email) || !text.trim()} onClick={() => onSend({ email: email.trim(), text: text.trim() })}>Send message</button>
      </div>
    </div>
  )
}
