import { useEffect, useState } from 'react'
import {
  ChevronRight, Search, SendHorizontal, Megaphone, Package, RotateCcw, Truck, ExternalLink, CircleCheck,
  Smartphone, ShoppingCart, Star, Check,
} from 'lucide-react'
import { Avatar, AvatarStack, cx } from '../../components/ui'
import { ARTICLES, SHOPPER, ITEMS, ORDERS, findOrder, CART } from './data'
import { Bar, NavBar, Help, ArticleView, Conversation, ChannelsCard, lastText, uid, toast } from './shared'

const ORDER_BY = 'Acme Store · order update'

const POST_PURCHASE = [
  { id: 1, kind: 'divider', text: 'Sat 14 Nov' },
  { id: 2, kind: 'bot', by: ORDER_BY, text: `Thanks for your order, ${SHOPPER.first}. Order #4843 is confirmed and ships within 1 business day.`, order: '4843' },
  { id: 3, kind: 'divider', text: 'Mon 16 Nov' },
  { id: 4, kind: 'status', icon: 'order', text: 'Order #4843 shipped · DHL Express' },
  { id: 5, kind: 'divider', text: 'Today' },
  { id: 6, kind: 'bot', by: ORDER_BY, text: 'Your Reader Pro arrives Thursday. Customers who bought it often add a protective case:', products: ['case'] },
]

const NEW_CONV = () => [
  { id: uid(), kind: 'bot', by: 'Acme AI', text: `Hi ${SHOPPER.first}, what can we help with?`, quick: ['Where is my order?', 'Start a return', 'Product question', 'Talk to a person'] },
]

const CART_CONV = () => [
  { id: uid(), kind: 'them', who: 'Sara Ali', text: 'Still deciding on the Reader Mini? Happy to help with setup or anything else.' },
  { id: uid(), kind: 'them', who: 'Sara Ali', text: 'Your cart is saved. Orders over $75 ship free until Sunday.', cart: true, quick: ['Does it work with Acme Pay?', 'Show accessories'] },
]

/* Rule-based answers from the store chatbot (WISMO, returns, product questions) */
function storeBot(t) {
  const s = t.toLowerCase()
  if (/where|track|order|deliver|arriv|ship/.test(s)) {
    const o = ORDERS[0]
    return [
      { id: uid(), kind: 'bot', by: 'Acme AI · from your order', text: `Your latest order #${o.id} is in transit with ${o.carrier}. It should arrive ${o.eta}.`, order: o.id },
      { id: uid(), kind: 'bot', by: 'Acme AI', text: 'Did that answer your question?', quick: ['Yes, thanks', 'Track another order', 'Talk to a person'] },
    ]
  }
  if (/another/.test(s)) return [{ id: uid(), kind: 'bot', by: 'Acme AI', text: 'You can look up any order with your email and order number.', actions: [['Track an order', 'track']] }]
  if (/return|exchange|refund|wrong item/.test(s)) {
    return [{ id: uid(), kind: 'bot', text: 'You can return or exchange unused items within 30 days of delivery. Start a request here and we will email a prepaid label.', article: 's2', actions: [['Start a return', 'return']] }]
  }
  if (/acme pay|work|compat|pair/.test(s)) return [{ id: uid(), kind: 'bot', by: 'Acme AI · from product details', text: 'Yes. Reader Mini and Reader Pro both pair with your Acme Pay account in under 5 minutes.' }]
  if (/accessor|dock|case|charg/.test(s)) return [{ id: uid(), kind: 'bot', by: 'Acme AI · from product catalog', text: 'These accessories fit both readers:', products: ['dock', 'case'] }]
  if (/product|reader|recommend/.test(s)) {
    return [{ id: uid(), kind: 'bot', by: 'Acme AI · from product catalog', text: 'Sure. These are popular this week. Ask about any of them, or type your question.', products: ['mini', 'pro', 'dock'] }]
  }
  if (/^yes|thank/.test(s)) return [{ id: uid(), kind: 'bot', by: 'Acme AI', text: 'Glad to help. Have a good day.' }]
  return [
    { id: uid(), kind: 'status', icon: 'ticket', text: 'Sara from the Morning team will reply shortly' },
    { id: uid(), kind: 'bot', by: 'Acme AI', text: 'I have passed this to the team. You will get a reply here and by email, usually within 3 minutes.' },
  ]
}

/* Messenger content for the ecommerce demo site (Acme Store) */
export function StoreMessenger({ entry }) {
  const [tab, setTab] = useState('home')
  const [view, setView] = useState(null) // null | 'track' | 'return' | {conv} | {article}
  const [convs, setConvs] = useState({
    post: { title: 'Acme Store', sub: 'Order updates', logo: true, time: '2h', messages: POST_PURCHASE },
  })
  const [order, setOrder] = useState(['post'])
  const [returnFor, setReturnFor] = useState(null)

  const go = (t) => { setTab(t); setView(null) }
  const openArticle = (id) => setView({ article: id })
  const upsert = (id, conv) => {
    setConvs((c) => ({ ...c, [id]: c[id] && !conv.reset ? c[id] : conv }))
    setOrder((o) => [id, ...o.filter((x) => x !== id)])
    setView({ conv: id })
  }
  const newConv = () => upsert('new', { title: 'Acme Store', sub: 'Morning team online · replies in ~3 min', logo: true, time: 'now', messages: NEW_CONV() })

  useEffect(() => {
    if (entry?.to === 'cart') upsert('cart', { title: 'Sara Ali', sub: 'Acme Store · Morning team', time: 'now', messages: CART_CONV() })
  }, [entry])

  const onAction = (a) => {
    if (a.startsWith('track:')) setView((cur) => ({ track: a.slice(6), from: cur }))
    if (a === 'track') setView('track')
    if (a === 'return') { setReturnFor(null); setView('return') }
  }

  let body
  if (view?.article) body = <ArticleView id={view.article} onBack={() => setView(null)} />
  else if (view?.conv) {
    const c = convs[view.conv]
    body = (
      <Conversation title={c.title} sub={c.sub} logo={c.logo} messages={c.messages}
        setMessages={(fn) => setConvs((all) => ({ ...all, [view.conv]: { ...all[view.conv], messages: fn(all[view.conv].messages), time: 'now' } }))}
        onBack={() => setView(null)} onArticle={openArticle} respond={storeBot} onAction={onAction} />
    )
  }
  else if (view === 'track' || view?.track) body = (
    <TrackOrder key={view?.track || 'lookup'} initial={view?.track} onBack={() => setView(view?.from ?? null)}
      onReturn={(id) => { setReturnFor(id); setView('return') }}
      onMessage={(id) => upsert('new', {
        reset: true, title: 'Acme Store', sub: 'Morning team online · replies in ~3 min', logo: true, time: 'now', messages: [
          { id: uid(), kind: 'me', text: `I have a question about order #${id}.` },
          { id: uid(), kind: 'status', icon: 'order', text: `Order #${id} attached` },
          { id: uid(), kind: 'bot', by: 'Acme AI', text: 'Thanks. Tell us what you need and Sara from the Morning team will reply here.' },
        ],
      })} />
  )
  else if (view === 'return') body = (
    <ReturnForm initial={returnFor} onBack={() => setView(null)}
      onCreated={(r) => upsert('ret', {
        reset: true, title: 'Returns', sub: `Request ${r.ref}`, logo: true, time: 'now', messages: [
          { id: uid(), kind: 'status', icon: 'return', text: `Return request ${r.ref} created · order #${r.order} attached` },
          { id: uid(), kind: 'bot', by: 'Acme Store · returns', text: `We received your request: ${r.summary}. A prepaid return label will be emailed to ${SHOPPER.email} within 1 business day.`, order: r.order },
        ],
      })} />
  )
  else if (tab === 'home') body = (
    <StoreHome recent={convs[order[0]]} onRecent={() => setView({ conv: order[0] })} onNew={newConv}
      onTrack={() => setView('track')} onReturn={() => { setReturnFor(null); setView('return') }}
      onArticle={openArticle} onHelp={() => go('help')} />
  )
  else if (tab === 'messages') body = (
    <div className="widget-scroll">
      <div className="widget-bar center"><b>Messages</b></div>
      {order.map((id) => {
        const c = convs[id]
        return (
          <button key={id} className="widget-conv" onClick={() => setView({ conv: id })}>
            {c.logo ? <span className="widget-logo lg">A</span> : <Avatar name={c.title} size={36} presence="online" />}
            <div className="grow" style={{ minWidth: 0 }}><div className="row between"><b>{c.title}</b><span className="xs muted ez-mono">{c.time}</span></div>
              <div className="small muted truncate">{lastText(c.messages)}</div></div>
          </button>
        )
      })}
      <div className="widget-float"><button className="widget-primary" onClick={newConv}>Send us a message <SendHorizontal size={16} strokeWidth={1.8} /></button></div>
    </div>
  )
  else body = <Help product={(p) => p === 'Acme Store'} onArticle={openArticle} />

  return <>{body}{!view && <NavBar tab={tab} go={go} />}</>
}

function StoreHome({ recent, onRecent, onNew, onTrack, onReturn, onArticle, onHelp }) {
  const latest = ORDERS[0]
  return (
    <div className="widget-scroll">
      <div className="widget-hero">
        <div className="row between">
          <span className="widget-logo lg">A</span>
          <AvatarStack names={['Sara Ali', 'Arif Sarkar', 'Rafi Hasan']} size={28} />
        </div>
        <h2>Hi {SHOPPER.first}</h2>
        <p>How can we help?</p>
      </div>
      <div className="widget-cards">
        <button className="widget-card" onClick={onRecent}>
          <div className="widget-card-label">Recent message</div>
          <div className="row">
            {recent.logo ? <span className="widget-logo">A</span> : <Avatar name={recent.title} size={32} presence="online" />}
            <div className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
              <div className="truncate">{lastText(recent.messages)}</div>
              <div className="xs muted">{recent.title} · {recent.time === 'now' ? 'just now' : `${recent.time} ago`}</div>
            </div>
            <ChevronRight size={16} className="faint" strokeWidth={1.8} />
          </div>
        </button>

        <div className="widget-card">
          <div className="widget-card-label">Your orders</div>
          <button className="widget-link" onClick={onTrack}>
            <span className="row"><Truck size={16} className="widget-accent" strokeWidth={1.8} /><span>
              <span className="block">Track my order</span>
              <span className="xs muted"><span className="ez-mono">#{latest.id}</span> · {latest.status} · arriving {latest.eta}</span></span></span>
            <ChevronRight size={16} strokeWidth={1.8} />
          </button>
          <button className="widget-link" onClick={onReturn}>
            <span className="row"><RotateCcw size={16} className="widget-accent" strokeWidth={1.8} /><span>
              <span className="block">Return or exchange an item</span>
              <span className="xs muted">Free within 30 days of delivery</span></span></span>
            <ChevronRight size={16} strokeWidth={1.8} />
          </button>
        </div>

        <button className="widget-card widget-send" onClick={onNew}>
          <div style={{ textAlign: 'left' }}>
            <b>Send us a message</b>
            <div className="small muted">We typically reply in 3 minutes</div>
          </div>
          <SendHorizontal size={18} className="widget-accent" strokeWidth={1.8} />
        </button>

        <div className="widget-card">
          <button className="widget-search" onClick={onHelp}><span>Search for help</span><Search size={16} strokeWidth={1.8} /></button>
          {ARTICLES.filter((a) => a.product === 'Acme Store').slice(0, 3).map((a) => (
            <button key={a.id} className="widget-link" onClick={() => onArticle(a.id)}><span>{a.title}</span><ChevronRight size={16} strokeWidth={1.8} /></button>
          ))}
        </div>

        <ChannelsCard site="store" />

        <div className="widget-card">
          <div className="widget-card-label row"><Megaphone size={14} strokeWidth={1.8} />Announcement</div>
          <b>Free returns now 30 days</b>
          <p className="small muted" style={{ marginTop: 4 }}>Return or exchange any unused item within 30 days of delivery, straight from this messenger.</p>
          <div className="xs muted" style={{ marginTop: 6 }}><span className="ez-mono">12 Nov</span> · Acme Store</div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Track my order: email + order number -> timeline ---------- */
function TrackOrder({ initial, onBack, onReturn, onMessage }) {
  const [email, setEmail] = useState(SHOPPER.email)
  const [num, setNum] = useState(initial || '')
  const [err, setErr] = useState('')
  const [result, setResult] = useState(initial ? findOrder(initial) : null)

  const lookup = (n = num) => {
    const o = findOrder(n)
    if (!n.trim() || !email.trim()) { setErr('Enter your email and order number.'); return }
    if (!o || email.trim().toLowerCase() !== SHOPPER.email) { setErr('We could not find an order with that email and number. Check your confirmation email.'); return }
    setErr(''); setResult(o)
  }

  if (result) {
    const o = result
    return (
      <div className="widget-col">
        <Bar onBack={() => (initial ? onBack() : setResult(null))}><b>Order <span className="ez-mono">#{o.id}</span></b></Bar>
        <div className="widget-scroll" style={{ padding: 16 }}>
          <div className="row between">
            <div><div className="xs muted">{o.eta ? 'Expected delivery' : 'Delivered'}</div>
              <div className="widget-eta ez-mono">{o.eta || o.delivered}</div></div>
            <span className={cx('chip', o.tone)}>{o.status}</span>
          </div>

          <ol className="widget-timeline">
            {o.steps.map(([label, when, st]) => (
              <li key={label} className={st}>
                <span className="widget-tl-dot">{st === 'done' && <Check size={10} strokeWidth={3} />}</span>
                <div><div className="small" style={{ fontWeight: st === 'now' ? 600 : 500 }}>{label}</div>{when && <div className="xs muted ez-mono">{when}</div>}</div>
              </li>
            ))}
          </ol>

          <div className="widget-ocard">
            <div className="row between"><span className="small"><b>{o.carrier}</b></span><span className="xs muted">Tracking</span></div>
            <div className="row between" style={{ marginTop: 4 }}><span className="small ez-mono">{o.tracking}</span>
              <button className="widget-ghost" onClick={() => toast(`Opened DHL tracking for ${o.tracking}`)}>Track on DHL <ExternalLink size={12} strokeWidth={1.8} /></button></div>
          </div>

          <div className="widget-section-label">Items · placed {o.date}</div>
          {o.items.map((i) => {
            const p = ITEMS[i.p]; const Icon = p.icon
            return (
              <div key={i.p} className="widget-cart-line">
                <span className="widget-thumb sm"><Icon size={16} strokeWidth={1.8} /></span>
                <div className="grow" style={{ minWidth: 0 }}><div className="small truncate">{p.name}</div><div className="xs muted">{i.opt} · Qty 1</div></div>
                <span className="small ez-mono">${p.price}</span>
              </div>
            )
          })}
          <div className="row between small" style={{ margin: '8px 0 4px' }}><span className="muted">Total · shipping free</span><b className="ez-mono">${o.total}</b></div>
          <div className="xs muted">Ship to {SHOPPER.name}, {SHOPPER.address}</div>

          <div className="widget-section-label">Need help with this order?</div>
          <div className="stack sm">
            {o.returnable
              ? <button className="widget-choice" onClick={() => onReturn(o.id)}><RotateCcw size={16} strokeWidth={1.8} /><span className="grow">Return or exchange</span><span className="xs muted">{o.returnNote}</span></button>
              : <div className="widget-choice disabled"><RotateCcw size={16} strokeWidth={1.8} /><span className="grow">Return or exchange</span><span className="xs muted">{o.returnNote}</span></div>}
            <button className="widget-choice" onClick={() => onMessage(o.id)}><SendHorizontal size={16} strokeWidth={1.8} /><span className="grow">Message us about this order</span></button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="widget-col">
      <Bar onBack={onBack}><b>Track my order</b></Bar>
      <div className="widget-scroll" style={{ padding: 16 }}>
        <div className="row" style={{ gap: 10, marginBottom: 14 }}>
          <span className="widget-bot"><Package size={14} strokeWidth={1.8} /></span>
          <p className="small muted">Enter the email you ordered with and the order number from your confirmation email.</p>
        </div>
        <label className="widget-label">Email</label>
        <div className="widget-input"><input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <label className="widget-label">Order number</label>
        <div className="widget-input"><span className="muted ez-mono">#</span><input placeholder="e.g. 4843" value={num}
          className="ez-mono" onChange={(e) => setNum(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && lookup()} /></div>
        {err && <div className="widget-err">{err}</div>}
        <button className="widget-primary full" style={{ marginTop: 14 }} onClick={() => lookup()}>Find my order</button>

        <div className="widget-section-label">Your recent orders</div>
        {ORDERS.map((o) => (
          <button key={o.id} className="widget-link" onClick={() => { setNum(o.id); lookup(o.id) }}>
            <span><span className="block"><span className="ez-mono">#{o.id}</span> · {o.date}</span><span className="xs muted"><span className="ez-mono">{o.items.length}</span> items · <span className="ez-mono">${o.total}</span></span></span>
            <span className="row" style={{ gap: 6 }}><span className={cx('chip', o.tone)}>{o.status}</span><ChevronRight size={16} strokeWidth={1.8} /></span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------- Returns / exchange request ---------- */
const REASONS = ['Too small', 'Too big', 'Not as described', 'Arrived damaged', 'Changed my mind', 'Other']

function ReturnForm({ initial, onBack, onCreated }) {
  const [oid, setOid] = useState(initial)
  const [item, setItem] = useState(null)
  const [type, setType] = useState('refund')
  const [swap, setSwap] = useState('')
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [created, setCreated] = useState(null)

  const o = oid && findOrder(oid)
  const it = o && item ? o.items.find((i) => i.p === item) : null
  const ready = o && it && reason && (type === 'refund' || swap)

  const submit = () => {
    const p = ITEMS[it.p]
    const summary = type === 'refund' ? `return ${p.name} for a refund of $${p.price}` : `exchange ${p.name} (${it.opt} → ${swap})`
    setCreated({ ref: 'R-2043', order: o.id, summary, p, it })
  }

  if (created) {
    return (
      <div className="widget-col">
        <Bar onBack={onBack}><b>Return request</b></Bar>
        <div className="widget-scroll" style={{ padding: 20, textAlign: 'center' }}>
          <CircleCheck size={36} className="widget-ok" style={{ margin: '12px auto 10px' }} strokeWidth={1.8} />
          <b>Request <span className="ez-mono">{created.ref}</span> created</b>
          <p className="small muted" style={{ margin: '6px 0 16px' }}>Order <span className="ez-mono">#{created.order}</span> · {created.p.name}<br />{type === 'refund' ? `Refund $${created.p.price} to original payment method` : `Exchange for ${swap}`}</p>
          <div className="widget-ocard" style={{ textAlign: 'left' }}>
            <div className="small" style={{ fontWeight: 600, marginBottom: 6 }}>What happens next</div>
            <div className="xs muted">1. We email a prepaid DHL label to {SHOPPER.email} within 1 business day.</div>
            <div className="xs muted">2. Pack the item unused, with its tags, and drop it at any DHL point.</div>
            <div className="xs muted">3. {type === 'refund' ? 'Refund within 5 business days of it arriving.' : 'We ship the replacement as soon as it is scanned.'}</div>
          </div>
          <button className="widget-primary full" style={{ marginTop: 16 }} onClick={() => onCreated(created)}>View in Messages</button>
        </div>
      </div>
    )
  }

  return (
    <div className="widget-col">
      <Bar onBack={onBack}><b>Return or exchange</b></Bar>
      <div className="widget-scroll" style={{ padding: 16 }}>
        <div className="widget-section-label first">1. Order</div>
        <div className="stack sm">
          {ORDERS.map((x) => (
            <button key={x.id} disabled={!x.returnable} className={cx('widget-choice', oid === x.id && 'on', !x.returnable && 'disabled')}
              onClick={() => { setOid(x.id); setItem(null); setSwap('') }}>
              <span className={cx('widget-radio', oid === x.id && 'on')} />
              <span className="grow"><span className="block-b"><span className="ez-mono">#{x.id}</span> · {x.date}</span><span className="xs muted">{x.items.map((i) => ITEMS[i.p].name).join(', ')}</span></span>
              <span className="xs muted">{x.returnNote}</span>
            </button>
          ))}
        </div>

        {o && (
          <>
            <div className="widget-section-label">2. Item</div>
            <div className="stack sm">
              {o.items.map((i) => {
                const p = ITEMS[i.p]; const Icon = p.icon
                return (
                  <button key={i.p} className={cx('widget-choice', item === i.p && 'on')} onClick={() => { setItem(i.p); setSwap('') }}>
                    <span className={cx('widget-radio', item === i.p && 'on')} />
                    <span className="widget-thumb sm"><Icon size={16} strokeWidth={1.8} /></span>
                    <span className="grow"><span className="block-b">{p.name}</span><span className="xs muted">{i.opt}</span></span>
                    <span className="small ez-mono">${p.price}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}

        {it && (
          <>
            <div className="widget-section-label">3. What would you like?</div>
            <div className="ez-chip-tabs widget-seg" role="radiogroup" aria-label="Refund or exchange">
              <button type="button" role="radio" aria-checked={type === 'refund'} className="ez-chip-tab" onClick={() => setType('refund')}>Refund</button>
              <button type="button" role="radio" aria-checked={type === 'exchange'} className="ez-chip-tab" onClick={() => setType('exchange')}>Exchange</button>
            </div>
            {type === 'exchange' && (
              <select className="widget-select" value={swap} onChange={(e) => setSwap(e.target.value)}>
                <option value="">Exchange for…</option>
                {(ITEMS[it.p].swaps || []).map((s) => <option key={s}>{s}</option>)}
              </select>
            )}

            <div className="widget-section-label">4. Reason</div>
            <select className="widget-select" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">Choose a reason</option>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
            <textarea className="widget-textarea" rows={2} placeholder="Anything else we should know? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          </>
        )}
      </div>
      <div className="widget-composer" style={{ padding: 10 }}>
        <button className="widget-primary full" disabled={!ready} onClick={submit}>Send request</button>
      </div>
    </div>
  )
}

/* ---------- background: ecommerce product page ---------- */
export function StoreSite({ banner }) {
  const [colour, setColour] = useState('Charcoal')
  const [inCart, setInCart] = useState(CART.length)
  return (
    <div className="widget-site">
      {banner}
      <header className="widget-site-head">
        <div className="row"><span className="widget-logo">A</span><b>Acme Store</b></div>
        <nav className="row widget-site-links"><span>Card readers</span><span>Accessories</span><span>Compare</span><span>Help</span></nav>
        <div className="row"><Search size={16} className="muted" strokeWidth={1.8} /><span className="muted">Account</span>
          <span className="row widget-site-cart"><ShoppingCart size={16} strokeWidth={1.8} />Cart (<span className="ez-mono">{inCart}</span>)</span></div>
      </header>
      <div className="widget-site-body">
        <div className="muted small">Card readers / Reader Mini</div>
        <div className="widget-pdp">
          <div>
            <div className="widget-pdp-img"><Smartphone size={84} strokeWidth={1.8} /></div>
            <div className="widget-pdp-thumbs">{[0, 1, 2, 3].map((i) => <span key={i} className={cx(i === 0 && 'on')} />)}</div>
          </div>
          <div>
            <h1>Reader Mini</h1>
            <div className="row small muted"><Star size={14} className="widget-accent" strokeWidth={1.8} /><span className="ez-mono">4.7</span> · <span className="ez-mono">312</span> reviews</div>
            <div className="widget-site-price ez-mono">$49</div>
            <div className="small" style={{ margin: '14px 0 6px' }}>Colour: <b>{colour}</b></div>
            <div className="row">{['Charcoal', 'Sage'].map((c) => <button key={c} className={cx('widget-swatch', colour === c && 'on')} aria-pressed={colour === c} onClick={() => setColour(c)}>{c}</button>)}</div>
            <button className="widget-site-cta block" onClick={() => { setInCart((n) => n + 1); toast(`Reader Mini · ${colour} added to your cart`) }}>Add to cart</button>
            <div className="small muted">Free shipping over $75 · Free 30-day returns</div>
            <div className="widget-site-line" /><div className="widget-site-line short" /><div className="widget-site-line" />
          </div>
        </div>
      </div>
    </div>
  )
}
