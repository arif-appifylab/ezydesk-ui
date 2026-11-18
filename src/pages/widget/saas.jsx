import { useState } from 'react'
import { ChevronRight, Search, SendHorizontal, CalendarDays, Megaphone, Video } from 'lucide-react'
import { Avatar, AvatarStack } from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { ARTICLES } from './data'
import { Bar, NavBar, Help, ArticleView, Conversation, ChannelsCard, uid } from './shared'

export const SAAS_VISITOR = 'Priya'

const initialThread = [
  { id: 1, kind: 'divider', text: 'Earlier conversation · 12 Nov' },
  { id: 2, kind: 'them', who: 'Rafi Hasan', text: 'Hi Priya. The Team plan is $12 per seat per month.' },
  { id: 3, kind: 'me', text: 'Does it support SAML SSO?' },
  { id: 4, kind: 'bot', text: 'SSO is available on the Business plan. This article walks through the setup:', article: 'a2' },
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
  { id: 5, kind: 'status', icon: 'ticket', text: 'Conversation closed · You rated it Great' },
]

/* First reply in a new conversation comes from the agent on shift; later ones are acknowledged. */
function saasReply(t, n) {
  if (n <= 3) return [{ id: uid(), kind: 'them', who: 'Rafi Hasan', text: 'Hi Priya, Rafi here from the Morning team. Thanks for the details, I am looking into this now.' }]
  return [{ id: uid(), kind: 'them', who: 'Rafi Hasan', text: 'Got it, thanks. I will update you here as soon as I know more.' }]
}

function startNew(p) {
  return [
    { id: 1, kind: 'me', text: `I need help with ${p}.` },
    { id: 2, kind: 'bot', text: 'Thanks. Tell me what is going on and I will look for an answer. You can ask for a person at any time.' },
  ]
}

/* Messenger content for the SaaS demo site (Acme CRM / Acme Pay) */
export function SaasMessenger() {
  const [tab, setTab] = useState('home')
  const [view, setView] = useState(null) // null | 'thread' | 'picker' | 'new' | {article}
  const [thread, setThread] = useState(initialThread)
  const [oldThread, setOldThread] = useState(tanvirThread)
  const [newThread, setNewThread] = useState([])
  const [product, setProduct] = useState(null)
  const [booked, setBooked] = useState(null)

  const go = (t) => { setTab(t); setView(null) }
  const openArticle = (id) => setView({ article: id })

  let body
  if (view?.article) body = <ArticleView id={view.article} onBack={() => setView(null)} />
  else if (view === 'thread') body = (
    <Conversation title="Rafi Hasan" sub="Support · Morning shift" messages={thread} setMessages={setThread}
      booked={booked} onBook={setBooked} onBack={() => setView(null)} onArticle={openArticle} />
  )
  else if (view === 'tanvir') body = (
    <Conversation title="Tanvir Ahmed" sub="Support · Evening shift" messages={oldThread} setMessages={setOldThread}
      onBack={() => setView(null)} onArticle={openArticle} />
  )
  else if (view === 'picker') body = <ProductPicker onBack={() => setView(null)} onPick={(p) => { setProduct(p === 'something else' ? null : p); setNewThread(startNew(p)); setView('new') }} />
  else if (view === 'new') body = (
    <Conversation title="Acme Support" logo sub={product ? `${product} · Morning team online` : 'Morning team online'} messages={newThread}
      setMessages={setNewThread} onBack={() => setView(null)} onArticle={openArticle}
      respond={(t) => saasReply(t, newThread.length + 1)} />
  )
  else if (tab === 'home') body = <Home onThread={() => setView('thread')} onNew={() => setView('picker')} onArticle={openArticle} onHelp={() => go('help')} booked={booked} />
  else if (tab === 'messages') body = <Messages onThread={() => setView('thread')} onOld={() => setView('tanvir')} onNew={() => setView('picker')} hasNew={newThread.length > 0} onOpenNew={() => setView('new')} product={product} />
  else body = <Help product={(p) => p !== 'Acme Store'} onArticle={openArticle} />

  return <>{body}{!view && <NavBar tab={tab} go={go} />}</>
}

function Home({ onThread, onNew, onArticle, onHelp, booked }) {
  return (
    <div className="widget-scroll">
      <div className="widget-hero">
        <div className="row between">
          <span className="widget-logo lg">A</span>
          <AvatarStack names={['Rafi Hasan', 'Arif Sarkar', 'Sara Ali']} size={28} />
        </div>
        <h2>Hi {SAAS_VISITOR}</h2>
        <p>How can we help?</p>
      </div>
      <div className="widget-cards">
        <button className="widget-card widget-recent" onClick={onThread}>
          <div className="widget-card-label">Recent message</div>
          <div className="row">
            <Avatar name="Rafi Hasan" size={32} presence="online" />
            <div className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
              <div className="truncate">Thanks, I can reproduce it. I have logged it…</div>
              <div className="xs muted">Rafi · <span className="ez-mono">14m</span> ago</div>
            </div>
            <ChevronRight size={16} className="faint" strokeWidth={1.8} />
          </div>
        </button>

        <button className="widget-card widget-send" onClick={onNew}>
          <div style={{ textAlign: 'left' }}>
            <b>Send us a message</b>
            <div className="small muted">We typically reply in 3 minutes</div>
          </div>
          <SendHorizontal size={18} className="widget-accent" strokeWidth={1.8} />
        </button>

        <div className="widget-card">
          <button className="widget-search" onClick={onHelp}><span>Search for help</span><Search size={16} strokeWidth={1.8} /></button>
          {ARTICLES.slice(0, 3).map((a) => (
            <button key={a.id} className="widget-link" onClick={() => onArticle(a.id)}><span>{a.title}</span><ChevronRight size={16} strokeWidth={1.8} /></button>
          ))}
        </div>

        {booked && (
          <div className="widget-card row">
            <CalendarDays size={18} className="widget-accent" strokeWidth={1.8} />
            <div className="grow"><b>Product demo</b><div className="small muted">{booked} · Acme video meeting</div></div>
            <a className="widget-ghost" href={`#/meeting/room?as=guest&when=${encodeURIComponent(booked + ' · GMT+5:30')}`}><Video size={14} strokeWidth={1.8} />Join</a>
          </div>
        )}

        <ChannelsCard site="saas" />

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

function Messages({ onThread, onOld, onNew, hasNew, onOpenNew, product }) {
  return (
    <div className="widget-scroll">
      <div className="widget-bar center"><b>Messages</b></div>
      {hasNew && (
        <button className="widget-conv" onClick={onOpenNew}>
          <Avatar name="Acme Support" size={36} />
          <div className="grow" style={{ minWidth: 0 }}><div className="row between"><b>Acme Support</b><span className="xs muted ez-mono">now</span></div>
            <div className="small muted truncate">{product ? `${product} · ` : ''}Tell me what is going on…</div></div>
        </button>
      )}
      <button className="widget-conv" onClick={onThread}>
        <Avatar name="Rafi Hasan" size={36} presence="online" />
        <div className="grow" style={{ minWidth: 0 }}><div className="row between"><b>Rafi Hasan</b><span className="xs muted ez-mono">14m</span></div>
          <div className="small muted truncate">Thanks, I can reproduce it. I have logged it with our engineers…</div></div>
      </button>
      <button className="widget-conv" onClick={onOld}>
        <Avatar name="Tanvir Ahmed" size={36} />
        <div className="grow" style={{ minWidth: 0 }}><div className="row between"><b>Tanvir Ahmed</b><span className="xs muted ez-mono">3 Nov</span></div>
          <div className="small muted truncate">Rated: Great · Your import finished, 4,212 contacts added.</div></div>
      </button>
      <div className="widget-float"><button className="widget-primary" onClick={onNew}>Send us a message <SendHorizontal size={16} strokeWidth={1.8} /></button></div>
    </div>
  )
}

function ProductPicker({ onBack, onPick }) {
  return (
    <div className="widget-col">
      <Bar onBack={onBack}><b>Acme Support</b></Bar>
      <div className="widget-scroll" style={{ padding: 16 }}>
        <div className="widget-msg them"><Avatar name="Acme Support" size={26} /><div className="widget-bubble">Hi {SAAS_VISITOR}, which product do you need help with?</div></div>
        <div className="widget-choices">
          {PRODUCTS.filter((p) => p.type !== 'ecommerce').map((p) => (
            <button key={p.id} className="widget-choice" onClick={() => onPick(p.name)}>
              <span className="widget-pdot" style={{ background: p.color }} /><span className="grow">{p.name}</span><span className="xs muted">{p.domain}</span>
            </button>
          ))}
          <button className="widget-choice" onClick={() => onPick('something else')}><span className="grow">Something else</span></button>
        </div>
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
