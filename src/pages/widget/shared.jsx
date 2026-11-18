import { useEffect, useRef, useState } from 'react'
import {
  House, MessageCircle, CircleHelp, X, ChevronLeft, ChevronRight, Search, SendHorizontal, Paperclip,
  CalendarDays, Video, Ticket, Bot, ThumbsUp, ThumbsDown, ExternalLink, MessagesSquare, Camera, Mail,
  Phone, Package, ShoppingCart, RotateCcw, Check,
} from 'lucide-react'
import { Avatar, cx } from '../../components/ui'
import { ARTICLES, SLOTS, ITEMS, CART, cartTotal, findOrder, CHANNELS } from './data'

let seq = 1000
export const uid = () => ++seq

/* Small confirmation toast inside the demo viewport (external links, cart, checkout). */
export const toast = (text) => window.dispatchEvent(new CustomEvent('widget-toast', { detail: text }))
export function Toast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => {
    let t
    const h = (e) => { setMsg({ text: e.detail, n: Date.now() }); clearTimeout(t); t = setTimeout(() => setMsg(null), 2600) }
    window.addEventListener('widget-toast', h)
    return () => { window.removeEventListener('widget-toast', h); clearTimeout(t) }
  }, [])
  return msg ? <div key={msg.n} className="widget-toast" role="status"><Check size={14} strokeWidth={1.8} />{msg.text}</div> : null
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

export function NavBar({ tab, go }) {
  return (
    <nav className="widget-nav">
      {[['home', 'Home', House], ['messages', 'Messages', MessageCircle], ['help', 'Help', CircleHelp]].map(([id, label, Icon]) => (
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
export function Help({ product, onArticle }) {
  const [q, setQ] = useState('')
  const list = ARTICLES.filter((a) => product(a.product) && (a.title + a.cat).toLowerCase().includes(q.toLowerCase()))
  const cats = [...new Set(list.map((a) => a.product))]
  return (
    <div className="widget-scroll">
      <div className="widget-bar center"><b>Help</b></div>
      <div style={{ padding: '4px 14px 10px' }}>
        <div className="widget-input"><Search size={16} strokeWidth={1.8} /><input placeholder="Search for help" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {cats.map((c) => (
        <div key={c} className="widget-group">
          <div className="widget-group-head">{c} <span className="muted">· <span className="ez-mono">{list.filter((a) => a.product === c).length}</span> articles</span></div>
          {list.filter((a) => a.product === c).map((a) => (
            <button key={a.id} className="widget-link row-pad" onClick={() => onArticle(a.id)}>
              <span><span className="block">{a.title}</span><span className="xs muted">{a.cat}</span></span><ChevronRight size={16} strokeWidth={1.8} />
            </button>
          ))}
        </div>
      ))}
      {list.length === 0 && <div className="widget-empty">No articles match “{q}”. <br />Send us a message and we will help.</div>}
    </div>
  )
}

export function ArticleView({ id, onBack }) {
  const a = ARTICLES.find((x) => x.id === id)
  const [rated, setRated] = useState(null)
  return (
    <div className="widget-col">
      <Bar onBack={onBack}><span className="small muted">{a.product} · {a.cat}</span></Bar>
      <div className="widget-scroll widget-article">
        <h3>{a.title}</h3>
        <div className="xs muted" style={{ margin: '4px 0 14px' }}><span className="ez-mono">{a.mins}</span> min read · Updated 2 weeks ago</div>
        {a.body.map((p, i) => <p key={i}>{p}</p>)}
        <div className="widget-rate">
          {rated ? <span className="small muted">Thanks for the feedback.</span> : (
            <><span className="small">Did this answer your question?</span>
              <div className="row"><button className="widget-icon bordered" onClick={() => setRated('up')} aria-label="Yes"><ThumbsUp size={16} strokeWidth={1.8} /></button>
                <button className="widget-icon bordered" onClick={() => setRated('down')} aria-label="No"><ThumbsDown size={16} strokeWidth={1.8} /></button></div></>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- conversation ---------- */
export function Conversation({ title, sub, logo, messages, setMessages, onBack, onArticle, booked, onBook, respond, onAction, footer }) {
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
      setTimeout(() => { setTyping(false); setMessages((m) => [...m, ...respond(t)]) }, 700)
    }
  }
  const last = messages[messages.length - 1]
  return (
    <div className="widget-col">
      <Bar onBack={onBack} right={<button className="widget-icon" onClick={onBack} aria-label="Close"><X size={16} strokeWidth={1.8} /></button>}>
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
      <div className="widget-composer">
        <input placeholder="Message…" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button className="widget-icon" aria-label="Attach file" onClick={() => setMessages((m) => [...m, { id: uid(), kind: 'me', file: true, text: `photo-${m.filter((x) => x.file).length + 1}.jpg` }])}><Paperclip size={16} strokeWidth={1.8} /></button>
        <button className={cx('widget-icon', draft.trim() && 'widget-accent')} onClick={() => send()} aria-label="Send"><SendHorizontal size={16} strokeWidth={1.8} /></button>
      </div>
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
    return booked ? (
      <>
        <div className="widget-status"><CalendarDays size={14} strokeWidth={1.8} />Call booked · {booked}</div>
        <div className="widget-msg them">
          <Avatar name="Rafi Hasan" size={26} />
          <div className="widget-bubble widget-meet">
            <b>Product demo · 45 min</b>
            <div className="small muted">{booked} · Hosted by Sara Ali</div>
            <a className="widget-primary sm" href={`#/meeting/room?as=guest&when=${encodeURIComponent(booked + ' · GMT+5:30')}`}><Video size={14} strokeWidth={1.8} />Join meeting</a>
            <div className="xs muted">Join link opens 10 minutes before the start · <a className="widget-accent" href="#/booking/demo">Reschedule</a></div>
          </div>
        </div>
      </>
    ) : (
      <div className="widget-msg them">
        <Avatar name="Rafi Hasan" size={26} />
        <div className="widget-bubble widget-slots">
          <b>Product demo · 45 min</b>
          <div className="xs muted">Times in your timezone (GMT+5:30)</div>
          {SLOTS.map((s) => <button key={s} className="widget-slot ez-mono" onClick={() => onBook?.(s)}>{s}</button>)}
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
                <CircleHelp size={16} strokeWidth={1.8} /><span className="grow">{ARTICLES.find((a) => a.id === m.article).title}</span><ChevronRight size={14} strokeWidth={1.8} />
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
        <div className="xs muted">{m.by || (isBot ? 'Acme AI · answered from Help Center' : m.who)}</div>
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
