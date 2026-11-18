// Inbox → Live visitors. Modelled on LiveChat / REVE Chat / Crisp visitor lists.
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, ShoppingCart, MessageSquare, MousePointer2, Clock3, Check, Bot, Pencil } from 'lucide-react'
import { Avatar, Button, Chip, Empty, Input, Menu, MenuItem, MenuLabel, Segmented, cx } from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { ProductTag, TagChip } from './bits'
import { VISITORS, PROACTIVE_TEMPLATES } from './visitorsData'
import { SAAS_BY_EMAIL } from './profileData'
import { money, STORE } from './ordersData'
import { THREADS } from './data'
import { threadHref } from './links'
import { addThread } from './threadStore'
import MagicBrowse from './MagicBrowse'
import './inbox-extra.css'

const ME = 'Rafi Hasan'
// Visitor edits and started chats are kept for the session.
let savedVisitors = null

const PAGE_GROUPS = [
  { id: 'any', label: 'Any page', test: () => true },
  { id: 'pricing', label: 'Pricing', test: (v) => v.page.startsWith('/pricing') },
  { id: 'cart', label: 'Cart / checkout', test: (v) => /^\/(cart|checkout)/.test(v.page) },
  { id: 'product', label: 'Product pages', test: (v) => /^\/(products|collections)/.test(v.page) },
  { id: 'docs', label: 'Docs & developers', test: (v) => /^\/(docs|developers)/.test(v.page) },
  { id: 'app', label: 'Logged-in app', test: (v) => v.site.startsWith('app.') || v.site.startsWith('dashboard.') },
]

const fmtTime = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`)
const vName = (v) => v.name ?? v.label
const pageCount = (v) => v.journey.filter((j) => j.k === 'page').length

const CHAT = {
  chatting: (v) => <Chip tone="ok"><MessageSquare size={11} />{v.chat.by === ME ? 'Chatting with you' : `With ${v.chat.by}`}</Chip>,
  waiting: () => <Chip tone="warn"><Clock3 size={11} />Waiting for agent</Chip>,
  bot: () => <Chip tone="info"><Bot size={11} />AI agent</Chip>,
  invited: () => <Chip tone="acc">Invited</Chip>,
  none: () => <span className="xs faint">Not chatting</span>,
}

export default function Visitors() {
  const [visitors, setVisitors] = useState(() => savedVisitors ?? VISITORS)
  useEffect(() => { savedVisitors = visitors }, [visitors])
  const [product, setProduct] = useState('all')
  const [pageGroup, setPageGroup] = useState('any')
  const [country, setCountry] = useState('all')
  const [hasCart, setHasCart] = useState(false)
  const [identified, setIdentified] = useState(false)
  const [q, setQ] = useState('')
  const [selId, setSelId] = useState('v16')

  const countries = useMemo(() => [...new Set(visitors.map((v) => v.country))].sort(), [visitors])
  const group = PAGE_GROUPS.find((g) => g.id === pageGroup)

  const rows = visitors.filter((v) =>
    (product === 'all' || v.product === product)
    && group.test(v)
    && (country === 'all' || v.country === country)
    && (!hasCart || v.cart)
    && (!identified || v.name)
    && (!q || `${vName(v)} ${v.email ?? ''} ${v.company ?? ''} ${v.city} ${v.site}${v.page}`.toLowerCase().includes(q.toLowerCase())))

  const sel = visitors.find((v) => v.id === selId) ?? null
  const patch = (id, fn) => setVisitors((vs) => vs.map((v) => (v.id === id ? fn(v) : v)))

  const chatting = visitors.filter((v) => ['chatting', 'waiting', 'bot'].includes(v.chat.state)).length
  const carts = visitors.filter((v) => v.cart)
  const cartValue = carts.reduce((a, v) => a + v.cart.total, 0)
  const filtersOn = product !== 'all' || pageGroup !== 'any' || country !== 'all' || hasCart || identified || q
  const clear = () => { setProduct('all'); setPageGroup('any'); setCountry('all'); setHasCart(false); setIdentified(false); setQ('') }

  return (
    <div className="inbox-v-root">
      <div className="inbox-v-main">
        <div className="inbox-v-head">
          <div className="row between wrap">
            <div className="row" style={{ gap: 10 }}>
              <h1 className="ez-section-title">Live visitors</h1>
              <span className="inbox-v-live"><i /><span className="ez-mono">{visitors.length}</span> on site now</span>
            </div>
            <div className="row ez-meta inbox-v-stats">
              <span><span className="ez-mono">{chatting}</span> in chat</span><span>·</span>
              <span><span className="ez-mono">{carts.length}</span> with a cart (<span className="ez-mono">{money(cartValue)}</span>)</span><span>·</span>
              <span><span className="ez-mono">{visitors.filter((v) => v.name).length}</span> identified</span>
            </div>
          </div>

          <div className="inbox-v-filters">
            <Input icon={Search} className="inbox-v-search-input" placeholder="Search name, email, city or page" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search visitors" />
            <Segmented size="sm" value={product} onChange={setProduct}
              items={[{ id: 'all', label: 'All' }, ...PRODUCTS.map((p) => ({ id: p.id, label: p.name.replace('Acme ', '') }))]} />
            <FilterMenu label="Page" value={pageGroup} options={PAGE_GROUPS.map((g) => [g.id, g.label])} onChange={setPageGroup} />
            <FilterMenu label="Country" value={country} options={[['all', 'Any country'], ...countries.map((c) => [c, c])]} onChange={setCountry} />
            <button className={cx('inbox-fchip', hasCart && 'on')} onClick={() => setHasCart(!hasCart)}><ShoppingCart size={12} />Has cart</button>
            <button className={cx('inbox-fchip', identified && 'on')} onClick={() => setIdentified(!identified)}>Identified</button>
            {filtersOn && <Button size="sm" variant="ghost" onClick={clear}>Clear</Button>}
          </div>
        </div>

        <div className="inbox-v-cols">
          <span>Visitor</span><span>Current page</span><span className="inbox-v-c-time">On site</span><span className="inbox-v-c-src">Source</span><span className="inbox-v-c-cart">Cart</span><span>Chat</span>
        </div>
        <div className="inbox-v-scroll">
          {rows.length === 0 && <Empty title="No visitors match">Try removing a filter.</Empty>}
          {rows.map((v) => (
            <button key={v.id} className={cx('inbox-v-row', sel?.id === v.id && 'on')} onClick={() => setSelId(v.id)}>
              <span className="row inbox-v-who">
                <Avatar name={v.name ?? 'Visitor'} size={28} presence="online" />
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="inbox-v-name truncate">{vName(v)}{!v.returning && <span className="inbox-v-new">New</span>}</span>
                  <span className="xs muted truncate">{v.name ? `${v.city}, ${v.country}` : v.country}</span>
                </span>
              </span>
              <span className="inbox-v-page">
                <span className="mono truncate">{v.page}</span>
                <span className="xs faint truncate">{v.site} · {pageCount(v)} {pageCount(v) === 1 ? 'page' : 'pages'}</span>
              </span>
              <span className="ez-mono inbox-v-c-time">{fmtTime(v.since)}{v.idle && <span className="xs faint"> · idle {v.idle}</span>}</span>
              <span className="small muted truncate inbox-v-c-src">{v.source}</span>
              <span className="ez-mono inbox-v-c-cart">{v.cart ? money(v.cart.total) : <span className="faint">—</span>}</span>
              <span className="inbox-v-chat">{CHAT[v.chat.state](v)}</span>
            </button>
          ))}
        </div>
      </div>

      {sel
        ? <VisitorDetail key={sel.id} v={sel} patch={patch} />
        : <aside className="inbox-v-detail"><Empty title="Select a visitor" /></aside>}
    </div>
  )
}

function FilterMenu({ label, value, options, onChange }) {
  const cur = options.find(([id]) => id === value)
  const active = value !== options[0][0]
  return (
    <Menu width={200} trigger={<button type="button" className={cx('inbox-fchip', active && 'on')}>{label}{active && `: ${cur[1]}`}</button>}>
      <MenuLabel>{label}</MenuLabel>
      {options.map(([id, l]) => <MenuItem key={id} onClick={() => onChange(id)} right={value === id ? <Check size={14} /> : null}>{l}</MenuItem>)}
    </Menu>
  )
}

function VisitorDetail({ v, patch }) {
  const [compose, setCompose] = useState(false)
  const [tpl, setTpl] = useState(v.cart ? 'cart' : v.page.startsWith('/pricing') ? 'pricing' : /^\/(docs|developers)/.test(v.page) ? 'docs' : 'help')
  const fill = (id) => PROACTIVE_TEMPLATES.find((x) => x.id === id).text.replace('{first_name}', v.name ? v.name.split(' ')[0] : 'there').replace('{agent}', ME.split(' ')[0])
  const [text, setText] = useState(() => fill(tpl))
  const [sent, setSent] = useState(false)
  const [browse, setBrowse] = useState(false)
  const [who, setWho] = useState(null) // editing name and email: { name, email }

  const now = '10:41'
  // Start chat: the message opens a real conversation in the inbox (Mine), linked from here.
  const send = () => {
    if (!text.trim()) return
    const id = `vis-${v.id}`
    addThread({
      id, name: vName(v), product: v.product, tag: v.tag, snippet: text.trim(),
      contact: {
        email: v.email ?? null, company: v.company ?? null, country: v.country, avatarName: v.name ?? `Visitor ${v.city}`, tags: { [v.product]: [v.tag] },
        confidence: v.email ? { level: 'Verified', how: 'Logged in · identify call' } : { level: 'Anonymous', how: 'Cookie only · live visitor' },
        visitor: { pages: [...v.journey].reverse().filter((j) => j.k === 'page').map((j) => `${v.site}${j.path}`), source: v.source, ipCompany: `${v.ip} (${v.city})` },
      },
      messages: [
        { k: 'sys', vis: 'agent', icon: 'user', text: `Chat started from Live visitors by ${ME} · visitor was on ${v.page}`, at: 'Just now' },
        { k: 'out', by: ME, text: text.trim(), at: 'Just now' },
      ],
    })
    patch(v.id, (x) => ({ ...x, threadId: id, chat: { state: 'chatting', by: ME }, journey: [...x.journey, { k: 'chat', at: now, text: `Chat started by ${ME}` }] }))
    setCompose(false); setSent(true)
  }
  const saveWho = () => {
    const name = who.name.trim() || null
    const email = who.email.trim() || null
    patch(v.id, (x) => ({ ...x, name, email, journey: (name !== (x.name ?? null) || email !== (x.email ?? null)) ? [...x.journey, { k: 'event', at: now, text: `Name and email updated by ${ME}` }] : x.journey }))
    setWho(null)
  }
  const logBrowse = (text) => patch(v.id, (x) => ({ ...x, journey: [...x.journey, { k: 'event', at: now, text }] }))
  const saas = v.email && SAAS_BY_EMAIL[v.email]
  const attrs = v.attrs ?? (saas ? [['User ID', saas.userId], ['Plan', saas.plan], ['Signup', saas.signup], ['Seats', saas.seats], ['Role', saas.role]] : null)
  const events = v.events ?? saas?.events ?? []
  const inChat = ['chatting', 'waiting', 'bot'].includes(v.chat.state)
  // The inbox thread this visitor is chatting in (matched by email, or by "Visitor · City" for anonymous visitors)
  const thread = THREADS.find((x) => x.id === v.threadId || (v.email && x.contact.email === v.email) || (!v.email && v.city && x.name === `Visitor · ${v.city}`))
  const threadLink = v.threadId?.startsWith('vis-') ? `/inbox/mine?thread=${v.threadId}` : thread ? threadHref(thread) : `/inbox/${v.chat.state === 'waiting' ? 'unassigned' : 'mine'}`

  return (
    <aside className="inbox-v-detail">
      <div className="inbox-v-dhead">
        <div className="row" style={{ gap: 10 }}>
          <Avatar name={v.name ?? 'Visitor'} size={40} presence="online" />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="ez-row-title">{vName(v)}</div>
            <div className="ez-meta">{v.email ?? 'Anonymous · cookie only'}{v.company && ` · ${v.company}`}</div>
          </div>
          {!who && <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label="Edit name and email" onClick={() => setWho({ name: v.name ?? '', email: v.email ?? '' })} />}
        </div>
        {who && (
          <form className="inbox-who" onSubmit={(e) => { e.preventDefault(); saveWho() }}>
            <Input value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} placeholder="Name" aria-label="Name" autoFocus />
            <Input type="email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} placeholder="Email" aria-label="Email" />
            <div className="row" style={{ gap: 6 }}>
              <Button size="sm" variant="primary" type="submit">Save</Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setWho(null)}>Cancel</Button>
            </div>
          </form>
        )}
        <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
          <ProductTag id={v.product} />
          <TagChip id={v.tag} />
          <Chip>{v.returning ? `Returning · ${v.visits} visits` : 'New visitor'}</Chip>
          {CHAT[v.chat.state](v)}
        </div>
        <div className="row" style={{ gap: 6, marginTop: 12 }}>
          {inChat
            ? <Link to={threadLink} className="vela-btn vela-btn--primary vela-btn--sm"><MessageSquare strokeWidth={1.8} aria-hidden="true" />Open conversation</Link>
            : <Button size="sm" variant="primary" icon={MessageSquare} onClick={() => { setCompose(!compose); setSent(false) }}>Start chat</Button>}
          <Button size="sm" icon={MousePointer2} onClick={() => setBrowse(true)}>Magic browse</Button>
        </div>
      </div>

      <div className="inbox-v-dscroll">
        {sent && (
          <div className="inbox-o-done"><Check size={14} /><span>Conversation started in Mine. The message shows on {v.site} as a chat bubble. <Link to={threadLink} className="inbox-syslink">Open conversation</Link></span></div>
        )}

        {compose && (
          <div className="inbox-v-compose">
            <div className="row between">
              <span className="small strong">Proactive message</span>
              <Menu align="right" width={190} trigger={<Button size="sm" variant="ghost">Template</Button>}>
                <MenuLabel>Saved messages</MenuLabel>
                {PROACTIVE_TEMPLATES.map((x) => <MenuItem key={x.id} onClick={() => { setTpl(x.id); setText(fill(x.id)) }} right={tpl === x.id ? <Check size={14} /> : null}>{x.label}</MenuItem>)}
              </Menu>
            </div>
            <textarea className="vela-input textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="row between">
              <span className="xs faint">Sent as {ME} · opens the chat widget</span>
              <div className="row" style={{ gap: 6 }}>
                <Button size="sm" variant="ghost" onClick={() => setCompose(false)}>Cancel</Button>
                <Button size="sm" variant="primary" onClick={send} disabled={!text.trim()}>Send</Button>
              </div>
            </div>
          </div>
        )}

        <Block title="Now">
          <KV rows={[
            ['Current page', <span className="mono">{v.page}</span>],
            ['Site', v.site],
            v.onPage && ['On this page', v.onPage],
            ['Time on site', fmtTime(v.since)],
            v.idle && ['Idle', v.idle],
            ['Pages this visit', pageCount(v)],
          ]} />
        </Block>

        {v.cart && (
          <Block title="Cart" right={<span className="ez-mono strong">{money(v.cart.total)}</span>}>
            <div className="stack sm">
              {v.cart.items.map((i) => (
                <div key={i.name} className="row between small">
                  <span className="truncate">{i.name} <span className="faint">× {i.qty}</span></span>
                  <span className="ez-mono muted">{money(i.qty * i.price)}</span>
                </div>
              ))}
            </div>
            <div className="xs faint" style={{ marginTop: 8 }}>{STORE.name} · {STORE.platform}{v.idle ? ` · idle ${v.idle}` : ''}</div>
          </Block>
        )}

        <Block title="Page journey">
          <ol className="inbox-v-journey">
            {v.journey.map((j, i) => {
              const current = j.k === 'page' && i === v.journey.map((x) => x.k).lastIndexOf('page')
              return (
                <li key={i} className={cx(j.k, current && 'now')}>
                  <span className="ez-mono ez-meta inbox-v-jt">{j.at}</span>
                  <span className="inbox-v-jdot">{j.k === 'cart' ? <ShoppingCart size={10} /> : j.k === 'chat' ? <MessageSquare size={10} /> : null}</span>
                  <span className="grow" style={{ minWidth: 0 }}>
                    {j.k === 'page'
                      ? <><span className="small truncate" style={{ display: 'block' }}>{j.title}{current && <span className="xs inbox-v-here"> · now</span>}</span><span className="mono xs faint truncate" style={{ display: 'block' }}>{j.path}</span></>
                      : <span className="small muted">{j.text}</span>}
                  </span>
                </li>
              )
            })}
          </ol>
        </Block>

        {attrs && (
          <Block title={v.store ? 'Customer' : 'User attributes'}>
            <KV rows={attrs} />
            {events.length > 0 && (
              <>
                <div className="xs faint" style={{ margin: '10px 0 6px' }}>Recent events</div>
                <div className="stack sm">
                  {events.map((e) => (
                    <div key={e.name + e.at} className="inbox-o-event">
                      <span className="small">{e.name}{e.detail && <span className="muted"> · {e.detail}</span>}</span>
                      <span className="xs faint">{e.at}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Block>
        )}

        <Block title="Source & device">
          <KV rows={[
            ['Source', v.source],
            v.utm && ['UTM', <span className="mono" title={v.utm}>{v.utm}</span>],
            ['Location', `${v.city}, ${v.country}`],
            ['Network', v.ip],
            ['Device', v.device],
            ['Visits', v.returning ? `${v.visits} (returning)` : '1st visit'],
          ]} />
        </Block>
      </div>
      <MagicBrowse open={browse} onClose={() => setBrowse(false)} name={vName(v)} site={v.site} page={v.page}
        onStart={() => logBrowse(`Magic browse started by ${ME}`)} onEnd={(d) => logBrowse(`Magic browse ended · ${d}`)} />
    </aside>
  )
}

const Block = ({ title, right, children }) => (
  <section className="inbox-v-block-sec">
    <div className="row between inbox-v-bhead"><h3 className="inbox-sec-title">{title}</h3>{right}</div>
    {children}
  </section>
)

const KV = ({ rows }) => (
  <dl className="ez-facts inbox-facts">
    {rows.filter(Boolean).map(([k, val]) => <div key={k} className="inbox-fact"><dt>{k}</dt><dd>{val}</dd></div>)}
  </dl>
)

