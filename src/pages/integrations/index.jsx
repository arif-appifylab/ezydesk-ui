import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Check, Plus, Settings2, ArrowRight } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Input, Select, Field, Switch, Segmented, Drawer, Empty, Modal, Alert } from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { APPS, CATEGORIES, SETTINGS } from './data'
import { createStore, useStore, toast } from '../settings/toast'
import './integrations.css'

// Shared by Connected and All apps, so connecting on one page shows on the other.
const appsStore = createStore(APPS)

/** Where each app is set up or used inside EzyDesk. */
const SETUP_LINK = {
  shopify: ['/settings/products', 'Map store in Settings → Products'],
  woocommerce: ['/settings/products', 'Map store in Settings → Products'],
  facebook: ['/settings/channels', 'Set up in Settings → Channels'],
  instagram: ['/settings/channels', 'Set up in Settings → Channels'],
  whatsapp: ['/settings/channels', 'Numbers and templates in Settings → Channels'],
  telegram: ['/settings/channels', 'Set up in Settings → Channels'],
  viber: ['/settings/channels', 'Set up in Settings → Channels'],
  twilio: ['/settings/channels', 'SMS and WhatsApp numbers in Settings → Channels'],
  stripe: ['/reports/ecommerce', 'Payment link results in Reports → Ecommerce'],
  shurjopay: ['/reports/ecommerce', 'Payment link results in Reports → Ecommerce'],
  sslcommerz: ['/reports/ecommerce', 'Payment link results in Reports → Ecommerce'],
  discord: ['/automations/failures', 'Failing automation'],
  mcp: ['/ai/connections', 'Open AI & MCP'],
  api: ['/settings/api', 'Open API & webhooks'],
  uptimerobot: ['/incidents/active', 'Open Incidents & Status'],
  github: ['/projects/web-app', 'Open Projects'],
  tracker: ['/team/attendance', 'Open Attendance'],
  google: ['/calendar/availability', 'Calendar connections in Calendar → Availability'],
  outlook: ['/calendar/availability', 'Calendar connections in Calendar → Availability'],
}

const Logo = ({ name, size = 36 }) => {
  const ini = name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return <span className="integrations-logo" style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>{ini}</span>
}

export default function Page({ page }) {
  const navigate = useNavigate()
  const [apps, setApps] = useStore(appsStore)
  const [open, setOpen] = useState(null)
  const [disconnect, setDisconnect] = useState(null)
  const app = apps.find((a) => a.id === open)

  const connect = (id) => { setApps((as) => as.map((a) => (a.id === id ? { ...a, connected: { account: 'Acme Inc.', by: 'Rafi Hasan', since: 'Today', last: 'Just now', used: [], status: 'ok' } } : a))); toast(`${apps.find((a) => a.id === id).name} connected`) }
  const reconnect = (id) => { setApps((as) => as.map((a) => (a.id === id ? { ...a, connected: { ...a.connected, status: 'ok', issue: undefined, last: 'Just now' } } : a))); toast(`${apps.find((a) => a.id === id).name} reconnected`) }
  const remove = (id) => { setApps((as) => as.map((a) => (a.id === id ? { ...a, connected: undefined } : a))); setDisconnect(null); setOpen(null); toast(`${apps.find((a) => a.id === id).name} disconnected`) }

  return (
    <div>
      {page === 'all' ? <Directory apps={apps} onOpen={setOpen} /> : <Connected apps={apps} onOpen={setOpen} />}

      <Drawer open={!!app} onClose={() => setOpen(null)} title={app?.name}
        footer={app && (app.connected
          ? <><Button variant="ghost" className="danger" onClick={() => setDisconnect(app.id)}>Disconnect</Button><div className="grow" /><Button onClick={() => setOpen(null)}>Close</Button><Button variant="primary" onClick={() => { setOpen(null); toast(`${app.name} settings saved`) }}>Save</Button></>
          : <><Button onClick={() => setOpen(null)}>Cancel</Button><Button variant="primary" onClick={() => connect(app.id)}>Connect {app.name}</Button></>)}>
        {app && <AppDetail app={app} onReconnect={() => reconnect(app.id)} onGo={(to) => { setOpen(null); navigate(to) }} />}
      </Drawer>

      <Modal open={!!disconnect} onClose={() => setDisconnect(null)} title={`Disconnect ${apps.find((a) => a.id === disconnect)?.name}?`}
        footer={<><Button onClick={() => setDisconnect(null)}>Cancel</Button><Button variant="primary" onClick={() => remove(disconnect)}>Disconnect</Button></>}>
        <p className="muted">Automations and agents that use it will stop working until you connect it again. Past activity stays in EzyDesk.</p>
      </Modal>
    </div>
  )
}

/* ---------------- Connected ---------------- */
function Connected({ apps, onOpen }) {
  const list = apps.filter((a) => a.connected)
  const issues = list.filter((a) => a.connected.status !== 'ok')
  return (
    <div>
      <PageHeader title="Connected" subtitle={`${list.length} apps connected to Acme Inc.`} />
      {issues.map((a) => (
        <Alert key={a.id} tone="warning" className="integrations-alert">
          <div className="integrations-alert__row"><span className="grow"><b>{a.name}:</b> {a.connected.issue}</span>
          <Button size="sm" onClick={() => onOpen(a.id)}>Fix</Button></div>
        </Alert>
      ))}
      {list.length === 0 ? <Panel><Empty title="Nothing connected yet">Browse All apps to connect your first tool.</Empty></Panel> : (
        <Panel pad={false}>
          {list.map((a) => (
            <div key={a.id} className="list-item clickable" onClick={() => onOpen(a.id)}>
              <Logo name={a.name} />
              <div className="li-main">
                <div className="li-title row integrations-title">{a.name}
                  {a.connected.status !== 'ok' && <Chip tone="warn">Needs attention</Chip>}
                </div>
                <div className="li-sub">{a.connected.account} · by {a.connected.by} · <span className="ez-mono">{a.connected.since}</span></div>
              </div>
              <div className="integrations-used">
                {a.connected.used.length > 0 && <span className="ez-meta">{a.connected.used.slice(0, 3).join(', ')}</span>}
              </div>
              <span className="ez-row__time integrations-last">{a.connected.last}</span>
              <Button size="sm" icon={Settings2} onClick={(e) => { e.stopPropagation(); onOpen(a.id) }}>Manage</Button>
            </div>
          ))}
        </Panel>
      )}
    </div>
  )
}

/* ---------------- Directory ---------------- */
function Directory({ apps, onOpen }) {
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const list = apps.filter((a) => (cat === 'All' || a.cat === cat) && `${a.name} ${a.short}`.toLowerCase().includes(q.toLowerCase()))
  const groups = (cat === 'All' ? CATEGORIES : [cat]).map((c) => [c, list.filter((a) => a.cat === c)]).filter(([, l]) => l.length)

  return (
    <div>
      <PageHeader title="All apps" subtitle="Connect the tools your team already uses" />
      <div className="integrations-dir">
        <nav className="integrations-cats">
          <div className="input-wrap integrations-search"><Input icon={Search} placeholder="Search apps" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {['All', ...CATEGORIES].map((c) => (
            <button key={c} type="button" className="integrations-cat" aria-current={cat === c ? 'true' : undefined} onClick={() => setCat(c)}>
              <span className="grow">{c}</span>
            </button>
          ))}
        </nav>
        <div className="stack integrations-groups">
          {groups.length === 0 && <Panel><Empty title="No apps found">Try a different search.</Empty></Panel>}
          {groups.map(([c, l]) => (
            <section key={c}>
              <h3 className="ez-section-title integrations-h">{c}</h3>
              {c === 'Payments' && <p className="small muted integrations-lead">Payment gateways for the payment links agents and AI agents send in chat. Customers pay on the gateway’s page and the money goes to your own merchant account.</p>}
              <div className="integrations-grid">
                {l.map((a) => (
                  <div key={a.id} className="vela-card integrations-card" onClick={() => onOpen(a.id)}>
                    <div className="row"><Logo name={a.name} size={36} /><div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title">{a.name}</div><div className="ez-meta">by {a.by}</div></div></div>
                    <p className="small muted">{a.short}</p>
                    <div className="row integrations-card__foot">
                      {a.connected
                        ? <Chip tone={a.connected.status === 'ok' ? 'ok' : 'warn'}><Check strokeWidth={1.8} size={12} aria-hidden="true" /> {a.connected.status === 'ok' ? 'Connected' : 'Needs attention'}</Chip>
                        : <Button size="sm" icon={Plus} onClick={(e) => { e.stopPropagation(); onOpen(a.id) }}>Connect</Button>}
                    </div>
                  </div>
                ))}
              </div>
              {c === 'Payments' && <PaymentLinkSettings apps={apps} />}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Payment link settings ---------------- */
function PaymentLinkSettings({ apps }) {
  const gateways = apps.filter((a) => a.cat === 'Payments' && a.connected).map((a) => a.name)
  const [ai, setAi] = useState(true)
  if (!gateways.length) return null
  return (
    <Panel title="Payment link settings" className="integrations-gap"
      actions={<Button size="sm" variant="primary" onClick={() => toast('Payment link settings saved')}>Save</Button>}>
      <div className="stack">
        <div>
          <div className="integrations-sub">Default gateway per product</div>
          <div className="grid g3">
            {PRODUCTS.map((p) => (
              <Field key={p.id} label={p.name}><Select defaultValue={gateways.includes('Stripe') ? 'Stripe' : gateways[0]} options={gateways} /></Field>
            ))}
          </div>
          <div className="xs muted integrations-hint">Agents can pick another connected gateway when they send a link, e.g. ShurjoPay for a customer paying in BDT.</div>
        </div>
        <div className="grid g2">
          <Field label="Links expire after"><Select defaultValue="24 hours" options={['1 hour', '6 hours', '24 hours', '3 days', '7 days']} /></Field>
          <Field label="AI agents need approval above" hint="Goes to AI & MCP → Approval queue."><Input className="ez-mono" defaultValue="$200 / ৳20,000" disabled={!ai} /></Field>
        </div>
        <div className="stack sm">
          <div className="integrations-sub flush">Who can send</div>
          <div className="row between small"><span>Agents</span><Switch on label="Agents can send payment links" /></div>
          <div className="row between small"><span>AI agents</span><Switch on={ai} onChange={setAi} label="AI agents can send payment links" /></div>
          <div className="row between small"><span>Post a note on the conversation when paid</span><Switch on label="Post a note when paid" /></div>
        </div>
      </div>
    </Panel>
  )
}

/* ---------------- Gateway setup (connected payment gateways) ---------------- */
function GatewaySetup({ g }) {
  const [mode, setMode] = useState(g.mode)
  return (
    <div className="stack sm">
      <div className="integrations-sub flush">Gateway</div>
      <div className="integrations-kv">
        <span>{g.idLabel}</span><span className="ez-mono">{g.id}</span>
        <span>Credentials</span><span className="muted">Stored encrypted · last checked today</span>
        <span>Used for</span><span>{g.products}</span>
      </div>
      <div className="grid g2">
        <Field label="Mode" hint={mode === 'Sandbox' ? 'Test payments only. Customers cannot pay real money.' : undefined}><Segmented items={['Live', 'Sandbox']} value={mode} onChange={setMode} /></Field>
        <Field label="Default currency"><Select defaultValue={g.currency} options={g.currencies} disabled={g.currencies.length < 2} /></Field>
      </div>
    </div>
  )
}

/* ---------------- Detail drawer ---------------- */
function AppDetail({ app, onReconnect, onGo }) {
  const link = SETUP_LINK[app.id]
  const s = SETTINGS[app.id]
  const c = app.connected
  return (
    <div className="stack">
      <div className="row">
        <Logo name={app.name} size={44} />
        <div className="grow" style={{ minWidth: 0 }}><div className="ez-section-title">{app.name}</div><div className="ez-meta">{app.cat} · by {app.by}</div></div>
        {c && <Chip tone={c.status === 'ok' ? 'ok' : 'warn'}>{c.status === 'ok' ? 'Connected' : 'Needs attention'}</Chip>}
      </div>
      {c?.issue && <Alert tone="warning"><div className="integrations-alert__row"><span className="grow">{c.issue}</span><Button size="sm" onClick={onReconnect}>Reconnect</Button></div></Alert>}
      {c && link && <div><Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => onGo(link[0])}>{link[1]}</Button></div>}
      <p className="muted">{app.short}</p>

      {c && (
        <div className="integrations-kv">
          <span>Account</span><span>{c.account}</span>
          <span>Connected by</span><span>{c.by} · <span className="ez-mono">{c.since}</span></span>
          <span>Last sync</span><span className="ez-mono">{c.last}</span>
          {c.used.length > 0 && <><span>Used by</span><span>{c.used.join(', ')}</span></>}
        </div>
      )}

      {c && ['Ecommerce', 'Payments', 'Channels & social'].includes(app.cat) && (
        <div>
          <div className="integrations-sub">What it enables</div>
          <ul className="integrations-ul small">{app.does.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
      )}

      {c && s && (
        <>
          {s.gateway && <GatewaySetup g={s.gateway} />}
          {s.channels.length > 0 && (
            <div>
              <div className="integrations-sub">{s.channelLabel ? 'Setup' : 'Channels'}</div>
              <div className="ez-table-wrap">
                <table className="ez-table">
                  <thead><tr><th>{s.channelLabel?.[0] || 'Post'}</th><th>{s.channelLabel?.[1] || 'Channel'}</th></tr></thead>
                  <tbody>{s.channels.map(([k, v]) => <tr key={k}><td>{k}</td><td className="muted">{v}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}
          {s.toggles.length > 0 && (
            <div className="stack sm">
              <div className="integrations-sub">Options</div>
              {s.toggles.map(([label, on]) => <div key={label} className="row between small"><span>{label}</span><Switch on={on} label={label} /></div>)}
            </div>
          )}
        </>
      )}

      {!c && (
        <>
          <div>
            <div className="integrations-sub">What it does</div>
            <ul className="integrations-ul">{app.does.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          <div>
            <div className="integrations-sub">It will be able to</div>
            <ul className="integrations-ul">{app.perms.map((d) => <li key={d}>{d}</li>)}</ul>
          </div>
          {app.cat === 'Ecommerce' && (
            <div className="stack sm">
              <div className="integrations-sub flush">Store</div>
              <Field label={app.id === 'shopify' ? 'Shop address' : 'Store URL'}><Input className="ez-mono" placeholder={app.id === 'shopify' ? 'your-store.myshopify.com' : 'https://yourstore.com'} /></Field>
              <Field label="Product" hint="Orders show for contacts of this product. Its type is set to Ecommerce store.">
                <Select defaultValue="Acme Store" options={[...new Set(['Acme Store', ...PRODUCTS.map((p) => p.name)])]} />
              </Field>
            </div>
          )}
          {app.cat === 'Payments' && (
            <div className="stack sm">
              <div className="integrations-sub flush">Merchant account</div>
              <Field label="Merchant ID" hint={`From your ${app.name} merchant panel. Keys are added on the next step.`}><Input className="ez-mono" placeholder={app.id === 'bkash' ? '01XXXXXXXXX' : 'NGD-XXXXXXXX'} /></Field>
              <Field label="Mode"><Select defaultValue="Sandbox" options={['Sandbox', 'Live']} /></Field>
            </div>
          )}
          {app.cat === 'Channels & social' && (
            <p className="small muted">After connecting, pick which {app.id === 'facebook' ? 'pages' : app.id === 'instagram' ? 'accounts' : ['telegram', 'viber'].includes(app.id) ? 'bot' : 'numbers'} to use and map each to a product, team and identity tag in Settings → Channels. Messages land in the inbox with a channel icon.</p>
          )}
          <p className="xs muted">You can disconnect any time from Connected.</p>
        </>
      )}
    </div>
  )
}
