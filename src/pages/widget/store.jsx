import { useEffect, useState } from 'react'
import {
  ChevronRight, Search, SendHorizontal, Megaphone, Package, RotateCcw, Truck, ExternalLink, CircleCheck,
  Smartphone, ShoppingCart, Star, Check, XCircle, TriangleAlert, Camera,
} from 'lucide-react'
import { Avatar, AvatarStack, cx } from '../../components/ui'
import { SHOPPER, ITEMS, ORDERS, findOrder as findSeedOrder, CART } from './data'
import { Bar, NavBar, Help, ArticleView, Conversation, ChannelsCard, lastText, uid, toast, useWidgetArticles, AI_AGENT, withAi, RequestsSpace, RequestView, WhatsAppOffer, PreChat, OfflineForm } from './shared'
import { BACK_AT } from './saas'
import { addRequest } from '../tickets/store'
import { createStore, useStore } from '../settings/toast'

// Orders cancelled in this session (kept at module level so switching demo sites keeps them).
const cancelledStore = createStore([])
const asSeen = (o, cancelled) => (o && cancelled.includes(o.id)
  ? { ...o, status: 'Cancelled', tone: 'bad', cancellable: false, eta: null, delivered: null, returnNote: 'Cancelled', steps: [o.steps[0], ['Cancelled', 'Today · refund on its way', 'done']] }
  : o)
const useOrders = () => { const [cancelled] = useStore(cancelledStore); return ORDERS.map((o) => asSeen(o, cancelled)) }
const findOrder = (id) => asSeen(findSeedOrder(id), cancelledStore.get())

const STORE = (p) => p === 'Acme Store'
const RETURNS_ARTICLE = 13 // "Returns and exchanges" in the article list

const ORDER_BY = 'Acme Store · order update'

const POST_PURCHASE = [
  { id: 1, kind: 'divider', text: 'Sat 14 Nov' },
  { id: 2, kind: 'bot', by: ORDER_BY, text: `Thanks for your order, ${SHOPPER.first}. Order #4843 is confirmed and ships within 1 business day.`, order: '4843' },
  { id: 3, kind: 'divider', text: 'Mon 16 Nov' },
  { id: 4, kind: 'status', icon: 'order', text: 'Order #4843 shipped · DHL Express' },
  { id: 5, kind: 'divider', text: 'Today' },
  { id: 6, kind: 'bot', by: ORDER_BY, text: 'Your Reader Pro arrives Thursday. Customers who bought it often add a protective case:', products: ['case'] },
]

const NEW_CONV = (first = SHOPPER.first) => [
  { id: uid(), kind: 'bot', by: AI_AGENT, text: `Hi ${first}, what can we help with?`, quick: ['Where is my order?', 'Start a return', 'Cancel an order', 'Report a problem', 'Talk to a person'] },
]
const HANDOFF = () => [
  { id: uid(), kind: 'status', icon: 'ticket', text: 'Passed to Sara from the Acme Store team' },
  { id: uid(), kind: 'them', who: 'Sara Ali', text: `Hi ${SHOPPER.first}, Sara here. I have read your message and I am looking into it now.`, delay: 3000 },
]

const CART_CONV = () => [
  { id: uid(), kind: 'them', who: 'Sara Ali', text: 'Still deciding on the Reader Mini? Happy to help with setup or anything else.' },
  { id: uid(), kind: 'them', who: 'Sara Ali', text: 'Your cart is saved. Orders over $75 ship free until Sunday.', cart: true, quick: ['Does it work with Acme Pay?', 'Show accessories'] },
]

/* Answers from the workspace's AI agent (orders, returns, product questions). Each answer marked ai takes one AI credit. */
const AI = (text, extra = {}) => ({ id: uid(), kind: 'bot', ai: true, by: AI_AGENT, text, ...extra })
function storeBot(t) {
  const s = t.toLowerCase()
  if (/person|human|someone|talk to/.test(s)) return HANDOFF()
  if (/another/.test(s)) return [AI('Pick an order from your list, or look one up by its number.', { actions: [['Show my orders', 'track']] })]
  if (/cancel/.test(s)) return [AI('Orders can be cancelled until they are packed. Order #4851 has not been packed yet.', { by: `${AI_AGENT} · from your orders`, actions: [['Cancel an order', 'cancel']] })]
  if (/problem|issue|damag|missing|broken|wrong/.test(s)) return [AI('Sorry about that. Tell us what went wrong with your order and we will sort it out.', { actions: [['Report a problem', 'issue']] })]
  if (/where|track|order|deliver|arriv|ship/.test(s)) {
    const o = ORDERS.find((x) => x.status === 'In transit')
    return [
      AI(`Your order #${o.id} is in transit with ${o.carrier}. It should arrive ${o.eta}.`, { by: `${AI_AGENT} · from your order`, order: o.id }),
      AI('Did that answer your question?', { quick: ['Yes, thanks', 'Track another order', 'Talk to a person'] }),
    ]
  }
  if (/return|exchange|refund/.test(s)) {
    return [AI('You can return or exchange unused items within 30 days of delivery. Start a request here and we will email a prepaid label.', { by: undefined, article: RETURNS_ARTICLE, actions: [['Start a return', 'return']] })]
  }
  if (/acme pay|work|compat|pair/.test(s)) return [AI('Yes. Reader Mini and Reader Pro both pair with your Acme Pay account in under 5 minutes.', { by: `${AI_AGENT} · from product details` })]
  if (/accessor|dock|case|charg/.test(s)) return [AI('These accessories fit both readers:', { by: `${AI_AGENT} · from product catalog`, products: ['dock', 'case'] })]
  if (/product|reader|recommend/.test(s)) {
    return [AI('Sure. These are popular this week. Ask about any of them, or type your question.', { by: `${AI_AGENT} · from product catalog`, products: ['mini', 'pro', 'dock'] })]
  }
  if (/^yes|thank/.test(s)) return [AI('Glad to help. Have a good day.')]
  return HANDOFF()
}

/* Messenger content for the ecommerce demo site (Acme Store). prefs: see SaasMessenger. */
export function StoreMessenger({ entry, onClose, prefs = {} }) {
  const [tab, setTab] = useState('home')
  const [view, setView] = useState(null) // null | 'track' | 'return' | 'cancel' | 'issue' | 'prechat' | 'offline' | {conv} | {article} | {request}
  const [convs, setConvs] = useState({
    post: { title: 'Acme Store', sub: 'Order updates', logo: true, time: '2h', messages: POST_PURCHASE },
  })
  const [order, setOrder] = useState(['post'])
  const [returnFor, setReturnFor] = useState(null)
  const [actFor, setActFor] = useState(null) // order picked for cancel / report a problem
  const [who, setWho] = useState(null)
  const [unlocked, setUnlocked] = useState(false)
  const { away, anon, selfService } = prefs
  const first = anon ? (who?.name?.split(' ')[0] || 'there') : SHOPPER.first
  const canContact = !selfService || unlocked

  const go = (t) => { setTab(t); setView(null) }
  const openArticle = (id) => { setUnlocked(true); setView({ article: id }) }
  const upsert = (id, conv) => {
    setConvs((c) => ({ ...c, [id]: c[id] && !conv.reset ? c[id] : conv }))
    setOrder((o) => [id, ...o.filter((x) => x !== id)])
    setView({ conv: id })
  }
  const newConv = () => {
    if (anon && !who) { setView('prechat'); return }
    if (away) { setView('offline'); return }
    upsert('new', { title: 'Acme Store', sub: 'Team online · replies in ~3 min', logo: true, time: 'now', messages: NEW_CONV(first), reset: !convs.new })
  }
  const sendOffline = ({ email, text }) => {
    const r = addRequest({
      subject: text.split(/[.?!\n]/)[0].slice(0, 60) || 'Message from the chat widget', product: 'Acme Store', source: 'Chat widget · offline', isNew: true, assignee: null, body: text,
      contact: anon ? { name: who?.name || 'Website visitor', email, company: '—', country: '', product: 'Acme Store', tag: 'visitor' } : { name: SHOPPER.name, email: SHOPPER.email, company: '—', country: 'India', product: 'Acme Store', tag: 'client' },
      sla: { label: '4h', kind: 'First reply' },
    })
    upsert('offline', { reset: true, title: 'Acme Store', sub: 'Away · we reply by email', logo: true, time: 'now', messages: [
      { id: uid(), kind: 'me', text },
      { id: uid(), kind: 'status', icon: 'ticket', text: `Request #${r.id} created` },
      { id: uid(), kind: 'bot', by: 'Acme Store · auto-reply', text: `Thanks. The team is away right now and will reply to ${email} from ${BACK_AT}.` },
    ] })
  }

  useEffect(() => {
    if (entry?.to === 'cart') upsert('cart', { title: 'Sara Ali', sub: 'Acme Store · online', time: 'now', messages: CART_CONV() })
  }, [entry])

  const onAction = (a) => {
    if (a.startsWith('track:')) setView((cur) => ({ track: a.slice(6), from: cur }))
    if (a === 'track') setView('track')
    if (a === 'return') { setReturnFor(null); setView('return') }
    if (a === 'cancel') { setActFor(ORDERS.find((o) => o.cancellable)?.id ?? null); setView('cancel') }
    if (a === 'issue') { setActFor(null); setView('issue') }
  }
  const respond = withAi(storeBot, HANDOFF)
  // An anonymous visitor sees only the conversations started in this visit, never the shopper's orders.
  const visible = anon ? order.filter((id) => id === 'new' || id === 'offline') : order

  let body
  if (view?.article) body = <ArticleView id={view.article} visitor={anon ? who?.name || 'Website visitor' : SHOPPER.name} onBack={() => setView(null)} onContact={newConv} />
  else if (view?.request) body = <RequestView id={view.request} me={SHOPPER.name} onBack={() => setView(null)} onClose={onClose} />
  else if (view === 'prechat') body = <PreChat title="Acme Store" onBack={() => setView(null)} onDone={(w) => { setWho(w); setView(null); setTimeout(() => (away ? setView('offline') : upsert('new', { title: 'Acme Store', sub: 'Team online · replies in ~3 min', logo: true, time: 'now', messages: NEW_CONV(w.name.split(' ')[0] || 'there'), reset: true })), 0) }} />
  else if (view === 'offline') body = <OfflineForm email={anon ? who?.email : SHOPPER.email} back={BACK_AT} onBack={() => setView(null)} onSend={sendOffline} />
  else if (view?.conv) {
    const c = convs[view.conv]
    const fresh = view.conv === 'new' && c.messages.length <= 1
    body = (
      <Conversation title={c.title} sub={away && view.conv === 'new' ? 'Away · we reply by email' : c.sub} logo={c.logo} messages={c.messages}
        setMessages={(fn) => setConvs((all) => ({ ...all, [view.conv]: { ...all[view.conv], messages: fn(all[view.conv].messages), time: 'now' } }))}
        onBack={() => setView(null)} onClose={onClose} onArticle={openArticle} respond={respond} onAction={onAction}
        footer={fresh ? <WhatsAppOffer site="store" /> : null} />
    )
  }
  else if (view === 'track' || view?.track) body = (
    <TrackOrder key={view?.track || 'lookup'} initial={view?.track} onBack={() => setView(view?.from ?? null)}
      onReturn={(id) => { setReturnFor(id); setView('return') }}
      onCancel={(id) => { setActFor(id); setView('cancel') }}
      onIssue={(id) => { setActFor(id); setView('issue') }}
      onMessage={(id) => upsert('new', {
        reset: true, title: 'Acme Store', sub: 'Team online · replies in ~3 min', logo: true, time: 'now', messages: [
          { id: uid(), kind: 'me', text: `I have a question about order #${id}.` },
          { id: uid(), kind: 'status', icon: 'order', text: `Order #${id} attached` },
          { id: uid(), kind: 'bot', by: AI_AGENT, text: 'Thanks. Tell us what you need and Sara from the team will reply here.' },
        ],
      })} />
  )
  else if (view === 'return') body = (
    <ReturnForm initial={returnFor} onBack={() => setView(null)}
      onCreated={(r) => upsert('ret', {
        reset: true, title: 'Returns', sub: `Request #${r.id}`, logo: true, time: 'now', messages: [
          { id: uid(), kind: 'status', icon: 'return', text: `Request #${r.id} created · order #${r.order} attached` },
          { id: uid(), kind: 'bot', by: 'Acme Store · returns', text: `We received your request: ${r.summary}. A prepaid return label will be emailed to ${SHOPPER.email} within 1 business day.`, order: r.order },
        ],
      })} />
  )
  else if (view === 'cancel') body = (
    <CancelForm initial={actFor} onBack={() => setView(null)}
      onDone={(r) => upsert('cancel', {
        reset: true, title: 'Acme Store', sub: `Order #${r.order}`, logo: true, time: 'now', messages: [
          { id: uid(), kind: 'status', icon: 'order', text: `Order #${r.order} cancelled · request #${r.id}` },
          { id: uid(), kind: 'bot', by: 'Acme Store · orders', text: `Your order #${r.order} is cancelled. $${r.total} goes back to your original payment method within 5 business days.` },
        ],
      })} />
  )
  else if (view === 'issue') body = (
    <IssueForm initial={actFor} onBack={() => setView(null)} onCancel={(id) => { setActFor(id); setView('cancel') }}
      onDone={(r) => upsert('issue', {
        reset: true, title: 'Acme Store', sub: `Request #${r.id}`, logo: true, time: 'now', messages: [
          { id: uid(), kind: 'status', icon: 'ticket', text: `Request #${r.id} created · order #${r.order} attached` },
          { id: uid(), kind: 'bot', by: 'Acme Store · orders', text: `Thanks for letting us know: ${r.summary}. Sara from the team will reply here and by email, usually within 3 minutes.` },
        ],
      })} />
  )
  else if (tab === 'home') body = (
    <StoreHome first={first} anon={anon} recent={anon ? (visible[0] && convs[visible[0]]) : convs[order[0]]} onRecent={() => setView({ conv: anon ? visible[0] : order[0] })} onNew={newConv}
      onTrack={() => setView('track')} onReturn={() => { setReturnFor(null); setView('return') }} onProblem={() => onAction('issue')}
      onArticle={openArticle} onHelp={() => go('help')} away={away} canContact={canContact} />
  )
  else if (tab === 'messages') body = (
    <div className="widget-scroll">
      <div className="widget-bar center"><b>Messages</b></div>
      {visible.map((id) => {
        const c = convs[id]
        return (
          <button key={id} className="widget-conv" onClick={() => setView({ conv: id })}>
            {c.logo ? <span className="widget-logo lg">A</span> : <Avatar name={c.title} size={36} presence="online" />}
            <div className="grow" style={{ minWidth: 0 }}><div className="row between"><b>{c.title}</b><span className="xs muted ez-mono">{c.time}</span></div>
              <div className="small muted truncate">{lastText(c.messages)}</div></div>
          </button>
        )
      })}
      {canContact
        ? <div className="widget-float"><button className="widget-primary" onClick={newConv}>{away ? 'Leave us a message' : 'Send us a message'} <SendHorizontal size={16} strokeWidth={1.8} /></button></div>
        : <div className="widget-empty">Search Help first. If no article answers it, you can message us.</div>}
    </div>
  )
  else if (tab === 'requests' && !anon) body = <RequestsSpace email={SHOPPER.email} onOpen={(id) => setView({ request: id })} />
  else body = <Help product={STORE} onArticle={openArticle} onMiss={() => setUnlocked(true)} />

  return <>{body}{!view && <NavBar tab={tab} go={go} requests={!anon} />}</>
}

function StoreHome({ first, anon, recent, onRecent, onNew, onTrack, onReturn, onProblem, onArticle, onHelp, away, canContact }) {
  const latest = useOrders()[0]
  const top = [...useWidgetArticles(STORE)].sort((a, b) => b.views - a.views).slice(0, 3)
  return (
    <div className="widget-scroll">
      <div className="widget-hero">
        <div className="row between">
          <span className="widget-logo lg">A</span>
          <AvatarStack names={['Sara Ali', 'Arif Sarkar', 'Rafi Hasan']} size={28} />
        </div>
        <h2>Hi {first}</h2>
        <p>{away ? 'We are away right now. Leave a message and we reply by email.' : 'How can we help?'}</p>
      </div>
      <div className="widget-cards">
        {recent && <button className="widget-card" onClick={onRecent}>
          <div className="widget-card-label">Recent message</div>
          <div className="row">
            {recent.logo ? <span className="widget-logo">A</span> : <Avatar name={recent.title} size={32} presence="online" />}
            <div className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
              <div className="truncate">{lastText(recent.messages)}</div>
              <div className="xs muted">{recent.title} · {recent.time === 'now' ? 'just now' : `${recent.time} ago`}</div>
            </div>
            <ChevronRight size={16} className="faint" strokeWidth={1.8} />
          </div>
        </button>}

        {!anon && <div className="widget-card">
          <div className="widget-card-label">Your orders</div>
          <button className="widget-link" onClick={onTrack}>
            <span className="row"><Truck size={16} className="widget-accent" strokeWidth={1.8} /><span>
              <span className="block">Track my order</span>
              <span className="xs muted"><span className="ez-mono">#{latest.id}</span> · {latest.status}{latest.eta ? ` · arriving ${latest.eta}` : ''}</span></span></span>
            <ChevronRight size={16} strokeWidth={1.8} />
          </button>
          <button className="widget-link" onClick={onReturn}>
            <span className="row"><RotateCcw size={16} className="widget-accent" strokeWidth={1.8} /><span>
              <span className="block">Return or exchange an item</span>
              <span className="xs muted">Free within 30 days of delivery</span></span></span>
            <ChevronRight size={16} strokeWidth={1.8} />
          </button>
          <button className="widget-link" onClick={onProblem}>
            <span className="row"><TriangleAlert size={16} className="widget-accent" strokeWidth={1.8} /><span>
              <span className="block">Cancel or report a problem</span>
              <span className="xs muted">Damaged, missing or late items</span></span></span>
            <ChevronRight size={16} strokeWidth={1.8} />
          </button>
        </div>}

        {canContact && (
          <button className="widget-card widget-send" onClick={onNew}>
            <div style={{ textAlign: 'left' }}>
              <b>{away ? 'Leave us a message' : 'Send us a message'}</b>
              <div className="small muted">{away ? `Back ${BACK_AT}` : 'We typically reply in 3 minutes'}</div>
            </div>
            <SendHorizontal size={18} className="widget-accent" strokeWidth={1.8} />
          </button>
        )}

        <div className="widget-card">
          <button className="widget-search" onClick={onHelp}><span>Search for help</span><Search size={16} strokeWidth={1.8} /></button>
          {top.map((a) => (
            <button key={a.id} className="widget-link" onClick={() => onArticle(a.id)}><span>{a.title}</span><ChevronRight size={16} strokeWidth={1.8} /></button>
          ))}
        </div>

        {canContact && <ChannelsCard site="store" />}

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

/* ---------- Track my order: the signed-in shopper's orders, or look one up by number -> timeline ---------- */
function TrackOrder({ initial, onBack, onReturn, onCancel, onIssue, onMessage }) {
  const orders = useOrders()
  const [num, setNum] = useState(initial || '')
  const [err, setErr] = useState('')
  const [result, setResult] = useState(initial ? findOrder(initial) : null)

  const lookup = (n = num) => {
    if (!String(n).trim()) { setErr('Enter an order number.'); return }
    const o = findOrder(n)
    if (!o) { setErr(`We could not find that order on ${SHOPPER.email}. Check your confirmation email.`); return }
    setErr(''); setResult(o)
  }

  if (result) {
    const o = findOrder(result.id)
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
              {/^\d/.test(o.tracking) && o.status !== 'Cancelled' && <button className="widget-ghost" onClick={() => toast(`Opened DHL tracking for ${o.tracking}`)}>Track on DHL <ExternalLink size={12} strokeWidth={1.8} /></button>}</div>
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
            {o.cancellable && <button className="widget-choice" onClick={() => onCancel(o.id)}><XCircle size={16} strokeWidth={1.8} /><span className="grow">Cancel order</span><span className="xs muted">Until it is packed</span></button>}
            {o.status !== 'Cancelled' && (o.returnable
              ? <button className="widget-choice" onClick={() => onReturn(o.id)}><RotateCcw size={16} strokeWidth={1.8} /><span className="grow">Return or exchange</span><span className="xs muted">{o.returnNote}</span></button>
              : <div className="widget-choice disabled"><RotateCcw size={16} strokeWidth={1.8} /><span className="grow">Return or exchange</span><span className="xs muted">{o.returnNote}</span></div>)}
            {o.status !== 'Cancelled' && !o.cancellable && <button className="widget-choice" onClick={() => onIssue(o.id)}><TriangleAlert size={16} strokeWidth={1.8} /><span className="grow">Report a problem</span></button>}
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
        <div className="widget-section-label first">Your orders · {SHOPPER.email}</div>
        {orders.map((o) => (
          <button key={o.id} className="widget-link" onClick={() => { setNum(o.id); lookup(o.id) }}>
            <span><span className="block"><span className="ez-mono">#{o.id}</span> · {o.date}</span><span className="xs muted"><span className="ez-mono">{o.items.length}</span> items · <span className="ez-mono">${o.total}</span></span></span>
            <span className="row" style={{ gap: 6 }}><span className={cx('chip', o.tone)}>{o.status}</span><ChevronRight size={16} strokeWidth={1.8} /></span>
          </button>
        ))}
        <div className="widget-section-label">Another order</div>
        <label className="widget-label" htmlFor="widget-order-no">Order number</label>
        <div className="widget-input"><span className="muted ez-mono">#</span><input id="widget-order-no" placeholder="e.g. 4843" value={num}
          className="ez-mono" onChange={(e) => setNum(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && lookup()} /></div>
        {err && <div className="widget-err">{err}</div>}
        <button className="widget-primary full" style={{ marginTop: 14 }} onClick={() => lookup()}>Find order</button>
      </div>
    </div>
  )
}

/* ---------- Returns / exchange request ---------- */
const REASONS = ['Not working', 'Arrived damaged', 'Not as described', 'Wrong item sent', 'Changed my mind', 'Other']
/** What an item can be exchanged for: another colour of the same item. Empty means refund only. */
const swapsFor = (it) => (ITEMS[it.p].colours ?? []).filter((c) => c !== it.opt)

function ReturnForm({ initial, onBack, onCreated }) {
  const orders = useOrders()
  const [oid, setOid] = useState(initial)
  const [item, setItem] = useState(null)
  const [type, setType] = useState('refund')
  const [swap, setSwap] = useState('')
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [created, setCreated] = useState(null)

  const o = oid && findOrder(oid)
  const it = o && item ? o.items.find((i) => i.p === item) : null
  const swaps = it ? swapsFor(it) : []
  const ready = o && it && reason && (type === 'refund' || swap)

  const submit = () => {
    const p = ITEMS[it.p]
    const summary = type === 'refund' ? `return ${p.name} for a refund of $${p.price}` : `exchange ${p.name} (${it.opt} → ${swap})`
    // A normal request in the desk's Requests list (shared store), like #1019.
    const r = addRequest({
      subject: `Return for order #${o.id}`, product: 'Acme Store', category: 'Returns', tags: ['return', type === 'refund' ? 'refund' : 'exchange'], source: 'Chat', assignee: null, isNew: true,
      contact: { name: SHOPPER.name, email: SHOPPER.email, company: '—', country: 'India', product: 'Acme Store', tag: 'client' },
      body: `I would like to ${summary}. Reason: ${reason}.${note.trim() ? ` ${note.trim()}` : ''}`,
      sla: { label: '4h', kind: 'First reply' },
    })
    setCreated({ id: r.id, order: o.id, summary, p, it })
  }

  if (created) {
    return (
      <div className="widget-col">
        <Bar onBack={onBack}><b>Return request</b></Bar>
        <div className="widget-scroll" style={{ padding: 20, textAlign: 'center' }}>
          <CircleCheck size={36} className="widget-ok" style={{ margin: '12px auto 10px' }} strokeWidth={1.8} />
          <b>Request <span className="ez-mono">#{created.id}</span> created</b>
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
          {orders.map((x) => (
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
                  <button key={i.p} className={cx('widget-choice', item === i.p && 'on')} onClick={() => { setItem(i.p); setSwap(''); setType('refund') }}>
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
              {swaps.length > 0 && <button type="button" role="radio" aria-checked={type === 'exchange'} className="ez-chip-tab" onClick={() => setType('exchange')}>Exchange</button>}
            </div>
            {swaps.length === 0 && <div className="xs muted" style={{ marginTop: 6 }}>This item comes in one version, so it can be returned for a refund.</div>}
            {type === 'exchange' && (
              <select className="widget-select" aria-label="Exchange for" value={swap} onChange={(e) => setSwap(e.target.value)}>
                <option value="">Exchange for…</option>
                {swaps.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}

            <div className="widget-section-label">4. Reason</div>
            <select className="widget-select" aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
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

/* ---------- Cancel an order (until it is packed) ---------- */
const CANCEL_REASONS = ['Ordered by mistake', 'Found a better price', 'Delivery is too slow', 'Other']
function CancelForm({ initial, onBack, onDone }) {
  const open = useOrders().filter((o) => o.cancellable)
  const [oid, setOid] = useState(initial && open.some((o) => o.id === initial) ? initial : open[0]?.id)
  const [reason, setReason] = useState('')
  const o = open.find((x) => x.id === oid)
  const submit = () => {
    cancelledStore.set((l) => [...l, o.id])
    // Logged in the desk as a resolved request, like any other order change.
    const r = addRequest({
      subject: `Cancel order #${o.id}`, product: 'Acme Store', category: 'Returns', tags: ['cancel'], source: 'Chat', assignee: null, status: 'Resolved', isNew: true,
      contact: { name: SHOPPER.name, email: SHOPPER.email, company: '—', country: 'India', product: 'Acme Store', tag: 'client' },
      body: `Please cancel order #${o.id}. Reason: ${reason}.`, sla: { label: 'Met', tone: 'ok', kind: 'Resolution' },
      log: [{ kind: 'event', pub: true, at: 'Just now', text: `Order #${o.id} cancelled by ${SHOPPER.name} in the chat widget · $${o.total} refunded` }],
    })
    onDone({ id: r.id, order: o.id, total: o.total })
  }
  return (
    <div className="widget-col">
      <Bar onBack={onBack}><b>Cancel an order</b></Bar>
      <div className="widget-scroll" style={{ padding: 16 }}>
        {open.length === 0 ? <div className="widget-empty">None of your orders can be cancelled now. Orders can be cancelled until they are packed.</div> : (
          <>
            <div className="widget-section-label first">Order</div>
            <div className="stack sm">
              {open.map((x) => (
                <button key={x.id} className={cx('widget-choice', oid === x.id && 'on')} onClick={() => setOid(x.id)}>
                  <span className={cx('widget-radio', oid === x.id && 'on')} />
                  <span className="grow"><span className="block-b"><span className="ez-mono">#{x.id}</span> · {x.date}</span><span className="xs muted">{x.items.map((i) => ITEMS[i.p].name).join(', ')}</span></span>
                  <span className="small ez-mono">${x.total}</span>
                </button>
              ))}
            </div>
            <div className="widget-section-label">Reason</div>
            <select className="widget-select" aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="">Choose a reason</option>
              {CANCEL_REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
            {o && <div className="xs muted" style={{ marginTop: 10 }}>${o.total} goes back to your original payment method within 5 business days.</div>}
          </>
        )}
      </div>
      {open.length > 0 && <div className="widget-composer" style={{ padding: 10 }}><button className="widget-primary full" disabled={!o || !reason} onClick={submit}>Cancel order</button></div>}
    </div>
  )
}

/* ---------- Report a problem with an order (damaged, missing, wrong or late) ---------- */
const ISSUES = ['Item arrived damaged', 'Item missing from the box', 'Wrong item sent', 'Delivery is late', 'Something else']
function IssueForm({ initial, onBack, onCancel, onDone }) {
  const orders = useOrders().filter((o) => o.status !== 'Cancelled')
  const [oid, setOid] = useState(initial)
  const [kind, setKind] = useState('')
  const [item, setItem] = useState('')
  const [note, setNote] = useState('')
  const [photos, setPhotos] = useState(0)
  const o = oid && orders.find((x) => x.id === oid)
  const needsItem = /damaged|missing|wrong/i.test(kind)
  const ready = o && kind && (!needsItem || item)
  const submit = () => {
    const summary = `${kind.toLowerCase()}${item ? ` (${ITEMS[item].name})` : ''} on order #${o.id}`
    const r = addRequest({
      subject: `Problem with order #${o.id}: ${kind}`, product: 'Acme Store', category: 'Returns', tags: ['order-issue'], source: 'Chat', assignee: null, isNew: true,
      priority: /damaged|wrong/i.test(kind) ? 'High' : 'Normal',
      contact: { name: SHOPPER.name, email: SHOPPER.email, company: '—', country: 'India', product: 'Acme Store', tag: 'client' },
      body: `${kind}${item ? `: ${ITEMS[item].name}` : ''}.${note.trim() ? ` ${note.trim()}` : ''}`, files: photos ? Array.from({ length: photos }, (_, i) => `photo-${i + 1}.jpg`) : undefined,
      sla: { label: '4h', kind: 'First reply' },
    })
    onDone({ id: r.id, order: o.id, summary })
  }
  return (
    <div className="widget-col">
      <Bar onBack={onBack}><b>Report a problem</b></Bar>
      <div className="widget-scroll" style={{ padding: 16 }}>
        <div className="widget-section-label first">1. Order</div>
        <div className="stack sm">
          {orders.map((x) => (
            <button key={x.id} className={cx('widget-choice', oid === x.id && 'on')} onClick={() => { setOid(x.id); setItem('') }}>
              <span className={cx('widget-radio', oid === x.id && 'on')} />
              <span className="grow"><span className="block-b"><span className="ez-mono">#{x.id}</span> · {x.date}</span><span className="xs muted">{x.status}</span></span>
            </button>
          ))}
        </div>
        {o?.cancellable && (
          <div className="widget-ocard" style={{ marginTop: 10 }}>
            <div className="small">Order #{o.id} is not packed yet, so you can still cancel it.</div>
            <button className="widget-ghost" style={{ marginTop: 8 }} onClick={() => onCancel(o.id)}><XCircle size={14} strokeWidth={1.8} />Cancel this order</button>
          </div>
        )}
        {o && !o.cancellable && (
          <>
            <div className="widget-section-label">2. What went wrong?</div>
            <select className="widget-select" aria-label="What went wrong" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">Choose one</option>
              {ISSUES.map((x) => <option key={x}>{x}</option>)}
            </select>
            {needsItem && (
              <select className="widget-select" aria-label="Which item" value={item} onChange={(e) => setItem(e.target.value)}>
                <option value="">Which item?</option>
                {o.items.map((i) => <option key={i.p} value={i.p}>{ITEMS[i.p].name} · {i.opt}</option>)}
              </select>
            )}
            <textarea className="widget-textarea" rows={2} placeholder="Anything else we should know? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="widget-ghost" style={{ marginTop: 8 }} onClick={() => setPhotos((n) => n + 1)}><Camera size={14} strokeWidth={1.8} />{photos ? `${photos} photo${photos === 1 ? '' : 's'} added` : 'Add a photo'}</button>
          </>
        )}
      </div>
      <div className="widget-composer" style={{ padding: 10 }}><button className="widget-primary full" disabled={!ready} onClick={submit}>Send report</button></div>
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
