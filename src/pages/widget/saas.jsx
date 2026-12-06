import { useState } from 'react'
import { ChevronRight, Search, SendHorizontal, CalendarDays, Megaphone, Video } from 'lucide-react'
import { Avatar, AvatarStack } from '../../components/ui'
import { PRODUCTS, CUSTOMERS } from '../../data/mock'
import { useBookings, bookMeeting } from '../../data/calendarStore'
import { addRequest } from '../tickets/store'
import { toVisitorTime } from './data'
import { Bar, NavBar, Help, ArticleView, Conversation, ChannelsCard, uid, lastText, useWidgetArticles, toast, AI_AGENT, withAi, RequestsSpace, RequestView, WhatsAppOffer, PreChat, OfflineForm } from './shared'

export const SAAS_VISITOR = 'Priya'
const VISITOR = { name: 'Priya Mehta', email: 'priya@kitehq.com' }
/** When the team is back, in the visitor's time (Support hours open 09:00 GMT+6 = 08:30 GMT+5:30). */
export const BACK_AT = 'tomorrow at 08:30 your time'
const STOP = ['with', 'that', 'this', 'from', 'have', 'what', 'when', 'your', 'does', 'about', 'into', 'after', 'there', 'they', 'them', 'need', 'help', 'please', 'acme', 'some', 'cannot']
const words = (t) => t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.includes(w))
const SAAS = (p) => p !== 'Acme Store'

const initialThread = [
  { id: 1, kind: 'divider', text: 'Earlier conversation · 12 Nov' },
  { id: 2, kind: 'them', who: 'Rafi Hasan', text: 'Hi Priya. The Team plan is $12 per seat per month.' },
  { id: 3, kind: 'me', text: 'Does it support SAML SSO?' },
  { id: 4, kind: 'bot', text: 'SSO is available on the Business plan. This article walks through the setup:', article: 2 },
  { id: 5, kind: 'me', text: 'Could someone show me how it works for our team?' },
  { id: 6, kind: 'them', who: 'Rafi Hasan', text: 'Happy to set up a demo. Pick a time that works for you:' },
  { id: 7, kind: 'booking' },
  { id: 8, kind: 'divider', text: 'Today' },
  { id: 9, kind: 'me', text: 'The CSV export from Contacts stops at 1,000 rows.' },
  { id: 10, kind: 'them', who: 'Rafi Hasan', text: 'Thanks, I can reproduce it. I have logged it with our engineers and will keep you posted here.' },
  { id: 11, kind: 'status', icon: 'ticket', text: 'Request #1052 created · Export stops at 1,000 rows' },
  { id: 12, kind: 'status', icon: 'ticket', text: 'Request #1052 · status changed to In progress' },
]

const tanvirThread = [
  { id: 1, kind: 'divider', text: 'Tue 3 Nov' },
  { id: 2, kind: 'me', text: 'Can you help us import our contacts from a spreadsheet?' },
  { id: 3, kind: 'them', who: 'Tanvir Ahmed', text: 'Sure. Send the file here and I will run the import for you.' },
  { id: 4, kind: 'them', who: 'Tanvir Ahmed', text: 'Your import finished, 4,212 contacts added.' },
  { id: 5, kind: 'status', icon: 'ticket', text: 'Conversation closed · You rated it Good' },
]

/* A new conversation: the workspace's AI agent answers first from the help center; a person takes over on request,
 * when no article fits, or when the workspace is out of AI credits. */
const handoff = (name) => () => [
  { id: uid(), kind: 'status', icon: 'ticket', text: 'Passed to Rafi from the Support team' },
  { id: uid(), kind: 'them', who: 'Rafi Hasan', text: `Hi ${name}, Rafi here. Thanks for the details, I am looking into this now.`, delay: 2500 },
]
function saasAnswer(t, messages, articles, name) {
  if (messages.some((m) => m.kind === 'them')) return [{ id: uid(), kind: 'them', who: 'Rafi Hasan', text: 'Got it, thanks. I will update you here as soon as I know more.', delay: 2000 }]
  const s = t.toLowerCase()
  if (/person|human|someone|talk to/.test(s)) return handoff(name)()
  if (/^(yes|that helped|thanks|thank you)/.test(s)) return [{ id: uid(), kind: 'bot', ai: true, by: AI_AGENT, text: 'Glad that helped. Anything else?' }]
  const q = words(t)
  const hit = q.length && articles.map((a) => ({ a, n: q.filter((w) => `${a.title} ${a.body.join(' ')}`.toLowerCase().includes(w)).length })).filter((x) => x.n).sort((x, y) => y.n - x.n)[0]?.a
  if (hit) return [{ id: uid(), kind: 'bot', ai: true, text: `This should help: ${hit.body[0]}`, article: hit.id, quick: ['That helped', 'Talk to a person'] }]
  return handoff(name)()
}

function startNew(p) {
  return [
    { id: uid(), kind: 'me', text: `I need help with ${p}.` },
    { id: uid(), kind: 'bot', by: AI_AGENT, text: 'Hi, I am Acme’s AI agent. Tell me what is going on and I will look for an answer. You can ask for a person at any time.' },
  ]
}

/** Priya's demo booking (b4 in the team calendar), read live: rescheduling or cancelling it on the desk shows here. */
function useDemo(bookingId) {
  const b = useBookings().find((x) => x.id === bookingId)
  if (!b) return null
  const label = `${b.when} · ${toVisitorTime(b.time).split(' – ')[0]}`
  return {
    ...b, label,
    joinHref: `#/meeting/room?as=guest&event=${b.eventId ?? ''}&with=${encodeURIComponent(VISITOR.name)}&title=${encodeURIComponent(b.type)}&when=${encodeURIComponent(`${label} · GMT+5:30`)}`,
    rescheduleHref: `#/booking/demo?as=guest&booking=${b.id}`,
  }
}

/* Messenger content for the SaaS demo site (Acme CRM / Acme Pay).
 * prefs (preview settings): away (office hours closed), anon (visitor not signed in), selfService (contact after help first). */
export function SaasMessenger({ onClose, prefs = {} }) {
  const [tab, setTab] = useState('home')
  const [view, setView] = useState(null) // null | 'thread' | 'tanvir' | 'picker' | 'prechat' | { offline } | { conv } | { article } | { request }
  const [thread, setThread] = useState(initialThread)
  const [convs, setConvs] = useState([]) // new conversations started in the preview: { id, product, messages }
  const [bookingId, setBookingId] = useState('b4')
  const [who, setWho] = useState(null) // an anonymous visitor after the pre-chat form
  const [unlocked, setUnlocked] = useState(false) // self-service: contact shows after an article or a failed search
  const booked = useDemo(bookingId)
  const articles = useWidgetArticles(SAAS)
  const { away, anon, selfService } = prefs
  const name = anon ? (who?.name?.split(' ')[0] || 'there') : SAAS_VISITOR
  const canContact = !selfService || unlocked

  const go = (t) => { setTab(t); setView(null) }
  const openArticle = (id) => { setUnlocked(true); setView({ article: id }) }
  const onNew = () => setView(anon && !who ? 'prechat' : 'picker')
  const book = (slot) => {
    const { booking } = bookMeeting({ who: VISITOR.name, email: VISITOR.email, type: 'Product demo', host: 'Sara Ali', source: 'Chat widget', tag: 'trial', day: slot.day, start: slot.start, dur: 0.75 })
    setBookingId(booking.id)
    toast(`Demo booked · ${slot.label}`)
  }
  const startConv = (p) => {
    if (away) { setView({ offline: p }); return }
    const c = { id: uid(), product: p === 'something else' ? null : p, messages: startNew(p) }
    setConvs((l) => [c, ...l]); setView({ conv: c.id })
  }
  // Out of office: the message becomes a request the team answers by email.
  const sendOffline = (p, { email, text }) => {
    const known = !anon && CUSTOMERS.find((c) => c.email === VISITOR.email)
    const product = p && p !== 'something else' ? p : 'Acme CRM'
    const r = addRequest({
      subject: text.split(/[.?!\n]/)[0].slice(0, 60) || 'Message from the chat widget', product, source: 'Chat widget · offline', isNew: true, assignee: null, body: text,
      contact: known || { name: who?.name || 'Website visitor', email, company: '—', country: '', product, tag: 'visitor' },
      sla: { label: '4h', kind: 'First reply' },
    })
    const c = { id: uid(), product: p === 'something else' ? null : p, messages: [
      { id: uid(), kind: 'me', text },
      { id: uid(), kind: 'status', icon: 'ticket', text: `Request #${r.id} created` },
      { id: uid(), kind: 'bot', by: 'Acme Support · auto-reply', text: `Thanks. The team is away right now and will reply to ${email} ${BACK_AT.replace('tomorrow', 'from tomorrow')}.` },
    ] }
    setConvs((l) => [c, ...l]); setView({ conv: c.id })
  }
  const conv = view?.conv && convs.find((c) => c.id === view.conv)
  // The most recent conversation: a new one if there is one, otherwise the thread with Rafi (signed-in visitor only).
  const recent = convs[0] ? { title: 'Acme Support', text: lastText(convs[0].messages), when: 'just now', open: () => setView({ conv: convs[0].id }) }
    : anon ? null : { title: 'Rafi Hasan', text: lastText(thread), when: '1m ago', open: () => setView('thread') }

  let body
  if (view?.article) body = <ArticleView id={view.article} visitor={anon ? who?.name || 'Website visitor' : VISITOR.name} onBack={() => setView(null)} onContact={onNew} />
  else if (view?.request) body = <RequestView id={view.request} me={VISITOR.name} onBack={() => setView(null)} onClose={onClose} />
  else if (view === 'prechat') body = <PreChat onBack={() => setView(null)} onDone={(w) => { setWho(w); setView('picker') }} />
  else if (view?.offline) body = <OfflineForm email={anon ? who?.email : VISITOR.email} back={BACK_AT} onBack={() => setView('picker')} onSend={(f) => sendOffline(view.offline, f)} />
  else if (view === 'thread') body = (
    <Conversation title="Rafi Hasan" sub={away ? 'Support · away' : 'Support · online'} messages={thread} setMessages={setThread}
      booked={booked} onBook={book} onBack={() => setView(null)} onClose={onClose} onArticle={openArticle}
      respond={() => [{ id: uid(), kind: 'them', who: 'Rafi Hasan', text: 'Thanks Priya, noted. I will update you here.', delay: 2500 }]} />
  )
  else if (view === 'tanvir') body = (
    <Conversation title="Tanvir Ahmed" sub="Support" messages={tanvirThread} setMessages={() => {}} closed onNew={onNew}
      onBack={() => setView(null)} onClose={onClose} onArticle={openArticle} />
  )
  else if (view === 'picker') body = <ProductPicker name={name} away={away} onBack={() => setView(null)} onPick={startConv} />
  else if (conv) body = (
    <Conversation title="Acme Support" logo sub={away ? 'Away · we reply by email' : conv.product ? `${conv.product} · team online` : 'Team online'} messages={conv.messages}
      setMessages={(fn) => setConvs((l) => l.map((c) => (c.id === conv.id ? { ...c, messages: fn(c.messages) } : c)))}
      onBack={() => setView(null)} onClose={onClose} onArticle={openArticle}
      respond={withAi((t) => saasAnswer(t, conv.messages, articles, name), handoff(name))} />
  )
  else if (tab === 'home') body = <Home name={name} recent={recent} onNew={onNew} onArticle={openArticle} onHelp={() => go('help')} booked={anon ? null : booked} away={away} canContact={canContact} />
  else if (tab === 'messages') body = <Messages convs={convs} thread={anon ? null : thread} onOpen={(id) => setView({ conv: id })} onThread={() => setView('thread')} onOld={() => setView('tanvir')} onNew={onNew} canContact={canContact} />
  else if (tab === 'requests' && !anon) body = <RequestsSpace email={VISITOR.email} onOpen={(id) => setView({ request: id })} />
  else body = <Help product={SAAS} onArticle={openArticle} onMiss={() => setUnlocked(true)} />

  return <>{body}{!view && <NavBar tab={tab} go={go} requests={!anon} />}</>
}

function Home({ name, recent, onNew, onArticle, onHelp, booked, away, canContact }) {
  const top = [...useWidgetArticles(SAAS)].sort((a, b) => b.views - a.views).slice(0, 3)
  return (
    <div className="widget-scroll">
      <div className="widget-hero">
        <div className="row between">
          <span className="widget-logo lg">A</span>
          <AvatarStack names={['Rafi Hasan', 'Arif Sarkar', 'Sara Ali']} size={28} />
        </div>
        <h2>Hi {name}</h2>
        <p>{away ? 'We are away right now. Leave a message and we reply by email.' : 'How can we help?'}</p>
      </div>
      <div className="widget-cards">
        {recent && <button className="widget-card widget-recent" onClick={recent.open}>
          <div className="widget-card-label">Recent message</div>
          <div className="row">
            <Avatar name={recent.title} size={32} presence="online" />
            <div className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
              <div className="truncate">{recent.text}</div>
              <div className="xs muted">{recent.title} · {recent.when}</div>
            </div>
            <ChevronRight size={16} className="faint" strokeWidth={1.8} />
          </div>
        </button>}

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

        {booked && booked.status !== 'cancelled' && (
          <div className="widget-card row">
            <CalendarDays size={18} className="widget-accent" strokeWidth={1.8} />
            <div className="grow"><b>{booked.type}</b><div className="small muted">{booked.label} · Acme video meeting</div></div>
            <a className="widget-ghost" href={booked.joinHref}><Video size={14} strokeWidth={1.8} />Join</a>
          </div>
        )}

        {canContact && <ChannelsCard site="saas" />}

        <div className="widget-card">
          <div className="widget-card-label row"><Megaphone size={14} strokeWidth={1.8} />Announcement</div>
          <b>Saved views for Contacts</b>
          <p className="small muted" style={{ marginTop: 4 }}>Acme CRM 2.4 lets you save filters and share them with your team.</p>
          <div className="xs muted" style={{ marginTop: 6 }}><span className="ez-mono">16 Nov</span> · Acme CRM</div>
        </div>
      </div>
    </div>
  )
}

function Messages({ convs, thread, onOpen, onThread, onOld, onNew, canContact }) {
  return (
    <div className="widget-scroll">
      <div className="widget-bar center"><b>Messages</b></div>
      {convs.map((c) => (
        <button key={c.id} className="widget-conv" onClick={() => onOpen(c.id)}>
          <span className="widget-logo lg">A</span>
          <div className="grow" style={{ minWidth: 0 }}><div className="row between"><b>Acme Support</b><span className="xs muted ez-mono">now</span></div>
            <div className="small muted truncate">{c.product ? `${c.product} · ` : ''}{lastText(c.messages)}</div></div>
        </button>
      ))}
      {thread && <>
        <button className="widget-conv" onClick={onThread}>
          <Avatar name="Rafi Hasan" size={36} presence="online" />
          <div className="grow" style={{ minWidth: 0 }}><div className="row between"><b>Rafi Hasan</b><span className="xs muted ez-mono">1m</span></div>
            <div className="small muted truncate">{lastText(thread)}</div></div>
        </button>
        <button className="widget-conv" onClick={onOld}>
          <Avatar name="Tanvir Ahmed" size={36} />
          <div className="grow" style={{ minWidth: 0 }}><div className="row between"><b>Tanvir Ahmed</b><span className="xs muted ez-mono">3 Nov</span></div>
            <div className="small muted truncate">Closed · Your import finished, 4,212 contacts added.</div></div>
        </button>
      </>}
      {!thread && convs.length === 0 && <div className="widget-empty">No messages yet.</div>}
      {canContact
        ? <div className="widget-float"><button className="widget-primary" onClick={onNew}>Send us a message <SendHorizontal size={16} strokeWidth={1.8} /></button></div>
        : <div className="widget-empty">Search Help first. If no article answers it, you can message us.</div>}
    </div>
  )
}

function ProductPicker({ name, away, onBack, onPick }) {
  return (
    <div className="widget-col">
      <Bar onBack={onBack}><b>Acme Support</b></Bar>
      <div className="widget-scroll" style={{ padding: 16 }}>
        <div className="widget-msg them"><Avatar name="Acme Support" size={26} /><div className="widget-bubble">Hi {name}, which product do you need help with?</div></div>
        <div className="widget-choices">
          {PRODUCTS.filter((p) => p.type !== 'ecommerce').map((p) => (
            <button key={p.id} className="widget-choice" onClick={() => onPick(p.name)}>
              <span className="widget-pdot" style={{ background: p.color }} /><span className="grow">{p.name}</span><span className="xs muted">{p.domain}</span>
            </button>
          ))}
          <button className="widget-choice" onClick={() => onPick('something else')}><span className="grow">Something else</span></button>
        </div>
        {!away && <WhatsAppOffer site="saas" />}
      </div>
    </div>
  )
}

/* ---------- background: SaaS marketing site with a product tour step ---------- */
export function SaasSite({ banner, tourStep, onTour }) {
  return (
    <div className="widget-site" aria-hidden={tourStep === 0 ? undefined : 'true'}>
      {banner}
      <header className="widget-site-head">
        <div className="row"><span className="widget-logo">A</span><b>Acme</b></div>
        <nav className="row widget-site-links"><span>Products</span><span>Pricing</span><span>Docs</span><span>Status</span></nav>
        <div className="row"><span className="muted">Sign in</span><span className="widget-site-cta">Start free trial</span></div>
      </header>
      <div className="widget-site-body">
        <div className="muted small">Pricing</div>
        <h1>Plans for Acme CRM and Acme Pay</h1>
        <p className="muted">Billed monthly or yearly. Cancel any time.</p>
        <div className="widget-site-cards">
          {[['Starter', '$0', 'Up to 2 users'], ['Team', '$12', 'Per seat / month'], ['Business', '$24', 'Per seat / month · SSO']].map(([n, p, s]) => (
            <div key={n} className={'widget-site-card' + (tourStep === 0 && n === 'Business' ? ' widget-tour-target' : '')}>
              <b>{n}</b><div className="widget-site-price ez-mono">{p}</div><div className="muted small">{s}</div>
              <div className="widget-site-line" /><div className="widget-site-line short" /><div className="widget-site-line" />
              {tourStep === 0 && n === 'Business' && (
                <TourTip step={1} of={2} title="SAML SSO is on Business"
                  text="Upgrade from Settings → Billing in Acme CRM. Your seats and data carry over."
                  onNext={() => onTour(1)} onSkip={() => onTour(null)} className="below" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function TourTip({ step, of, title, text, onNext, onSkip, className, last }) {
  return (
    <div className={'widget-tour ' + (className || '')} role="dialog" aria-label="Product tour">
      <div className="xs muted">Step <span className="ez-mono">{step}</span> of <span className="ez-mono">{of}</span></div>
      <b>{title}</b>
      <p className="small muted">{text}</p>
      <div className="row between">
        {last ? <span /> : <button className="xs muted" onClick={onSkip}>Skip tour</button>}
        <button className="widget-primary xs-btn" onClick={onNext}>{last ? 'Done' : 'Next'}</button>
      </div>
    </div>
  )
}
