import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Check, Plus, Settings2, ArrowRight, CircleCheck, TriangleAlert } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Input, Select, Field, Switch, Segmented, Drawer, Empty, Alert, Confirm, rowKeys } from '../../components/ui'
import { useProducts } from '../../data/workspace'
import { CATEGORIES, SETTINGS } from './data'
import { useStore, toast } from '../settings/toast'
import { appsStore, connectApp, disconnectApp, paymentLinksStore } from './store'
import { apiStore } from '../settings/stores'
import { SlackManage, DiscordManage } from './chatApps'
import { useAi, aiSourceLine, AI_SETTINGS_HREF } from '../../data/aiCredits'
import './integrations.css'

/** Where each app is set up or used inside EzyDesk: the exact page, tab or record. */
const SETUP_LINK = {
  shopify: ['/settings/products?product=acme-store&tab=type', 'Store mapping in Settings › Products'],
  woocommerce: ['/settings/products?product=acme-store&tab=type', 'Store mapping in Settings › Products'],
  facebook: ['/settings/channels?type=facebook', 'Pages in Settings › Channels'],
  instagram: ['/settings/channels?type=instagram', 'Accounts in Settings › Channels'],
  whatsapp: ['/settings/channels?tab=templates', 'Numbers and templates in Settings › Channels'],
  telegram: ['/settings/channels?type=telegram', 'Bot in Settings › Channels'],
  viber: ['/settings/channels?type=viber', 'Bot in Settings › Channels'],
  twilio: ['/settings/channels?type=sms', 'SMS numbers in Settings › Channels'],
  stripe: ['/reports/ecommerce', 'Payment link results in Reports › Ecommerce'],
  shurjopay: ['/reports/ecommerce', 'Payment link results in Reports › Ecommerce'],
  sslcommerz: ['/reports/ecommerce', 'Payment link results in Reports › Ecommerce'],
  bkash: ['/reports/ecommerce', 'Payment link results in Reports › Ecommerce'],
  nagad: ['/reports/ecommerce', 'Payment link results in Reports › Ecommerce'],
  slack: ['/incidents/on-call', 'Incident channels in Incidents › On-call'],
  discord: ['/automations/failures', 'Failing automation'],
  hubspot: ['/crm/contacts', 'HubSpot data in Contacts'],
  trello: ['/settings/imports', 'Import Trello boards'],
  jira: ['/settings/imports', 'Import Jira projects'],
  stafflog: ['/inbox/mine', 'Create card in Stafflog from a conversation'],
  skreno: ['/inbox/mine', 'Report bug with Skreno from a conversation'],
  github: ['/projects/web-app', 'Linked repositories on Boards'],
  gitlab: ['/projects/web-app', 'Linked projects on Boards'],
  sentry: ['/incidents/active', 'Error spikes in Incidents'],
  datadog: ['/incidents/active', 'Monitor alerts in Incidents'],
  uptimerobot: ['/incidents/active', 'Open Incidents & Status'],
  zapier: ['/settings/api', 'API keys in Settings › API & webhooks'],
  make: ['/settings/api', 'API keys in Settings › API & webhooks'],
  pabbly: ['/settings/api', 'API keys in Settings › API & webhooks'],
  mcp: ['/ai/connections', 'Open AI settings'],
  api: ['/settings/api', 'Open API & webhooks'],
  tracker: ['/team/attendance', 'Open Attendance'],
  google: ['/calendar/availability', 'Your calendar in Bookings › Availability'],
  outlook: ['/calendar/availability', 'Your calendar in Bookings › Availability'],
}
const GATEWAY_ID = { stripe: ['Account ID', 'acct_…'], shurjopay: ['Merchant ID', 'ACME…'], sslcommerz: ['Store ID', 'acme…'], bkash: ['Merchant number', '01XXXXXXXXX'], nagad: ['Merchant ID', 'NGD-XXXXXXXX'] }

const Logo = ({ name, size = 36 }) => {
  const ini = name.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return <span className="integrations-logo" style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>{ini}</span>
}

export default function Page({ page }) {
  const navigate = useNavigate()
  const [apps, setApps] = useStore(appsStore)
  const [api] = useStore(apiStore)
  const products = useProducts()
  // ?app=<id> opens that app's drawer (links from Settings, Calendar, Automations, Team).
  const [params, setParams] = useSearchParams()
  const open = params.get('app')
  const setOpen = (id) => setParams(id ? { app: id } : {}, { replace: !!open && !!id })
  const [disconnect, setDisconnect] = useState(null)
  const [form, setForm] = useState({})
  const [opts, setOpts] = useState(null) // edited option switches, until Save
  const base = apps.find((a) => a.id === open)
  // The API app always shows what Settings › API & webhooks has.
  const app = base?.id === 'api' && base.connected ? { ...base, connected: { ...base.connected, account: `${api.keys.length} key${api.keys.length === 1 ? '' : 's'} · ${api.hooks.length} webhook${api.hooks.length === 1 ? '' : 's'}` } } : base
  const close = () => { setOpen(null); setForm({}); setOpts(null) }

  const connect = (a) => {
    const account = a.cat === 'Ecommerce' ? form.shop.trim() : a.cat === 'Payments' ? `${GATEWAY_ID[a.id]?.[0] ?? 'Merchant'} ${form.merchant.trim()} · ${form.mode ?? 'Sandbox'}` : 'Acme Inc.'
    connectApp(a.id, { account, used: [] })
    if (a.cat === 'Payments') setApps((as) => as.map((x) => (x.id === a.id ? { ...x, gateway: { idLabel: GATEWAY_ID[a.id]?.[0] ?? 'Merchant ID', id: form.merchant.trim(), mode: form.mode ?? 'Sandbox', currencies: a.id === 'stripe' ? ['USD', 'EUR', 'GBP'] : ['BDT'], currency: a.id === 'stripe' ? 'USD' : 'BDT', products: form.product ?? 'Acme Store' } } : x)))
    setForm({}); toast(`${a.name} connected`)
  }
  const reconnect = (id) => { connectApp(id, {}); toast(`${apps.find((a) => a.id === id).name} reconnected`) }
  const remove = (a) => { disconnectApp(a.id); close(); toast(`${a.name} disconnected`) }
  const s = app && SETTINGS[app.id]
  const toggles = s?.toggles ?? []
  const saved = app?.options ?? Object.fromEntries(toggles)
  const cur = opts ?? saved
  const hasOptions = app?.connected && toggles.length > 0 && !['slack', 'discord'].includes(app.id)
  const dirty = opts && Object.keys(opts).some((k) => opts[k] !== saved[k])
  const ready = app && (app.cat === 'Ecommerce' ? !!form.shop?.trim() : app.cat === 'Payments' ? !!form.merchant?.trim() : true)

  return (
    <div>
      {page === 'all' ? <Directory apps={apps} onOpen={setOpen} /> : <Connected apps={apps} onOpen={setOpen} />}

      <Drawer open={!!app} onClose={close} title={app?.name}
        footer={app && (app.connected
          ? <><Button variant="ghost" className="danger" onClick={() => setDisconnect(app)}>{app.perMember ? 'Disconnect for everyone' : 'Disconnect'}</Button><div className="grow" />
            {hasOptions ? <><Button onClick={close}>{dirty ? 'Cancel' : 'Close'}</Button><Button variant="primary" disabled={!dirty} onClick={() => { setApps((as) => as.map((x) => (x.id === app.id ? { ...x, options: opts } : x))); setOpts(null); toast(`${app.name} options saved`) }}>Save options</Button></>
              : <Button onClick={close}>Close</Button>}</>
          : <><Button onClick={close}>Cancel</Button><Button variant="primary" disabled={!ready} onClick={() => connect(app)}>Connect {app.name}</Button></>)}>
        {app && <AppDetail app={app} api={api} products={products} form={form} setForm={setForm} opts={cur} setOpt={(k, v) => setOpts({ ...cur, [k]: v })}
          onReconnect={() => reconnect(app.id)} onGo={(to) => { close(); navigate(to) }} />}
      </Drawer>

      <Confirm open={!!disconnect} onClose={() => setDisconnect(null)} title={`Disconnect ${disconnect?.name}?`} confirmLabel={`Disconnect ${disconnect?.name}`} danger onConfirm={() => remove(disconnect)}>
        {disconnect?.perMember ? 'Every member’s calendar connection is removed. Each member can connect their own calendar again from Bookings › Availability.' : 'Automations, channels and agents that use it stop working until you connect it again. Past activity stays in EzyDesk.'}
      </Confirm>
    </div>
  )
}

/* ---------------- Connected ---------------- */
function Connected({ apps, onOpen }) {
  const list = apps.filter((a) => a.connected)
  const issues = list.filter((a) => a.connected.status !== 'ok')
  return (
    <div>
      <PageHeader title="Integrations" subtitle={`${list.length} apps connected to Acme Inc.`} />
      {issues.map((a) => (
        <Alert key={a.id} tone="warning" className="integrations-alert">
          <div className="integrations-alert__row"><span className="grow"><b>{a.name}:</b> {a.connected.issue}</span>
          <Button size="sm" onClick={() => onOpen(a.id)}>Fix</Button></div>
        </Alert>
      ))}
      {list.length === 0 ? <Panel><Empty title="Nothing connected yet">Browse the app directory to connect your first tool.</Empty></Panel> : (
        <Panel pad={false}>
          {list.map((a) => (
            <div key={a.id} className="list-item clickable" role="button" aria-label={`Manage ${a.name}`} onClick={() => onOpen(a.id)} {...rowKeys(() => onOpen(a.id))}>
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
              <Settings2 strokeWidth={1.8} size={16} className="faint" aria-hidden="true" />
            </div>
          ))}
        </Panel>
      )}
      <PaymentLinkSettings apps={apps} />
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
      <PageHeader title="App directory" subtitle="Connect the tools your team already uses" />
      <div className="integrations-dir">
        <nav className="integrations-cats" aria-label="Categories">
          <div className="input-wrap integrations-search"><Input icon={Search} placeholder="Search apps" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search apps" /></div>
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
              {c === 'Payments' && <p className="small muted integrations-lead">Payment gateways for the payment links agents and AI agents send in chat. Customers pay on the gateway’s page and the money goes to your own merchant account. Defaults and limits are under Payment links on the Integrations page.</p>}
              <div className="integrations-grid">
                {l.map((a) => (
                  <div key={a.id} className="vela-card integrations-card" role="button" aria-label={`${a.name}: ${a.connected ? 'manage' : 'details'}`} onClick={() => onOpen(a.id)} {...rowKeys(() => onOpen(a.id))}>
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
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Payment link settings ---------------- */
function PaymentLinkSettings({ apps }) {
  const products = useProducts()
  const [ai] = useAi()
  const store = apps.find((a) => a.cat === 'Ecommerce' && a.connected)
  const [guard, setGuard] = useState(0)
  const keepOne = (msg = 'Keep at least one way to set the amount') => { setGuard((g) => g + 1); toast(msg) }
  const [saved, setSaved] = useStore(paymentLinksStore)
  const [d, setD] = useState(null)
  const v = d ?? saved
  const gateways = apps.filter((a) => a.cat === 'Payments' && a.connected).map((a) => a.name)
  if (!gateways.length) return null
  const set = (p) => setD({ ...v, ...p })
  const gw = (pid) => (gateways.includes(v.defaults[pid]) ? v.defaults[pid] : gateways[0])
  return (
    <Panel title="Payment links" className="integrations-gap"
      actions={d && <><Button size="sm" variant="ghost" onClick={() => setD(null)}>Discard</Button><Button size="sm" onClick={() => { setSaved(d); setD(null); toast('Payment link settings saved') }}>Save changes</Button></>}>
      <div className="stack">
        <div>
          <div className="integrations-sub">Default gateway per product</div>
          <div className="grid g3">
            {products.map((p) => (
              <Field key={p.id} label={p.name}><Select value={gw(p.id)} onChange={(e) => set({ defaults: { ...v.defaults, [p.id]: e.target.value } })} options={gateways} /></Field>
            ))}
          </div>
          <div className="xs muted integrations-hint">Agents can pick another connected gateway when they send a link, e.g. ShurjoPay for a customer paying in BDT.</div>
        </div>
        <div className="grid g2">
          <Field label="Links expire after"><Select value={v.expiry} onChange={(e) => set({ expiry: e.target.value })} options={['1 hour', '6 hours', '24 hours', '3 days', '7 days']} /></Field>
          <Field label="AI agents need approval above" hint="In each gateway’s currency. Goes to AI agents › Approval queue."><Input className="ez-mono" value={v.approval} onChange={(e) => set({ approval: e.target.value })} disabled={!v.ai} /></Field>
        </div>
        <div className="stack sm">
          <div className="integrations-sub flush">How the amount is set</div>
          <div className="row between small"><span>Type an amount and a description</span><Switch key={`t${guard}`} on={v.typed !== false} onChange={(x) => (x || (store && v.catalog !== false) ? set({ typed: x }) : keepOne())} label="Type an amount" /></div>
          <div className="row between small"><span>Build from the {store ? `${store.name} ` : ''}product catalog{store ? '' : ' (connect a store first)'}</span><Switch key={`c${guard}`} on={!!store && v.catalog !== false} onChange={(x) => (!store ? keepOne('Connect Shopify or WooCommerce first') : x || v.typed !== false ? set({ catalog: x }) : keepOne())} label="Build from the product catalog" /></div>
          <div className="xs muted">Agents pick products and quantities in the composer; the total, tax and currency come from the store. The customer pays on the gateway’s own page.</div>
        </div>
        <div className="stack sm">
          <div className="integrations-sub flush">Who can send</div>
          <div className="row between small"><span>Agents</span><Switch on={v.agents} onChange={(x) => set({ agents: x })} label="Agents can send payment links" /></div>
          <div className="row between small"><span>AI agents <Link to={AI_SETTINGS_HREF} className="xs muted integrations-ai-line">{aiSourceLine(ai)}</Link></span><Switch on={v.ai} onChange={(x) => set({ ai: x })} label="AI agents can send payment links" /></div>
          <div className="row between small"><span>Post a note on the conversation when paid</span><Switch on={v.note} onChange={(x) => set({ note: x })} label="Post a note when paid" /></div>
        </div>
      </div>
    </Panel>
  )
}

/* ---------------- Gateway setup (connected payment gateways) ---------------- */
function GatewaySetup({ g, appId }) {
  const setMode = (mode) => { appsStore.set((as) => as.map((a) => (a.id === appId ? { ...a, gateway: { ...g, mode } } : a))); toast(mode === 'Sandbox' ? 'Switched to sandbox. Customers cannot pay real money.' : 'Switched to live payments') }
  const setCur = (currency) => appsStore.set((as) => as.map((a) => (a.id === appId ? { ...a, gateway: { ...g, currency } } : a)))
  return (
    <div className="stack sm">
      <div className="integrations-sub flush">Gateway</div>
      <div className="integrations-kv">
        <span>{g.idLabel}</span><span className="ez-mono">{g.id}</span>
        <span>Credentials</span><span className="muted">Stored encrypted · last checked today</span>
        <span>Used for</span><span>{g.products}</span>
      </div>
      <div className="grid g2">
        <Field label="Mode" hint={g.mode === 'Sandbox' ? 'Test payments only. Customers cannot pay real money.' : undefined}><Segmented items={['Live', 'Sandbox']} value={g.mode} onChange={setMode} /></Field>
        <Field label="Default currency"><Select value={g.currency} onChange={(e) => setCur(e.target.value)} options={g.currencies} disabled={g.currencies.length < 2} /></Field>
      </div>
    </div>
  )
}

/* ---------------- Detail drawer ---------------- */
function AppDetail({ app, api, products, form, setForm, opts, setOpt, onReconnect, onGo }) {
  const link = SETUP_LINK[app.id]
  const s = SETTINGS[app.id]
  const c = app.connected
  const gateway = app.gateway ?? s?.gateway
  const rows = app.id === 'api' ? api.hooks.map((h) => [h.url.replace('https://', ''), `${h.events.length} events · ${h.on ? h.rate : 'paused'}`]) : s?.channels ?? []
  const nothing = c && !gateway && !rows.length && !(s?.toggles?.length) && !['slack', 'discord'].includes(app.id)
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
          {app.perMember && <><span>Your account</span><span>{app.mine}</span></>}
          <span>Installed by</span><span>{c.by}</span>
          <span>Installed on</span><span className="ez-mono">{/\d+ [A-Z][a-z]{2}$/.test(c.since) ? `${c.since} 2026` : c.since}</span>
          <span>Last sync</span><span className="ez-mono">{c.last}</span>
          {c.used.length > 0 && <><span>Used by</span><span>{c.used.join(', ')}</span></>}
        </div>
      )}
      {c && app.perms?.length > 0 && (
        <div>
          <div className="integrations-sub">Permissions</div>
          <div className="integrations-perms">
            {app.perms.map((p) => {
              const bad = c.reauth?.includes(p)
              return (
                <div key={p} className="row small integrations-perm">
                  {bad ? <TriangleAlert strokeWidth={1.8} size={14} className="warn" aria-hidden="true" /> : <CircleCheck strokeWidth={1.8} size={14} className="ok" aria-hidden="true" />}
                  <span className="grow">{p}</span>
                  <span className={bad ? 'warn xs' : 'muted xs'}>{bad ? 'Needs re-authentication' : 'Authorised'}</span>
                </div>
              )
            })}
          </div>
          {c.reauth?.length > 0 && <div className="row between small integrations-hint"><span className="muted">Reconnect and approve again to restore {c.reauth.length === 1 ? 'this permission' : 'these permissions'}.</span><Button size="sm" onClick={onReconnect}>Reconnect</Button></div>}
        </div>
      )}
      {c && app.perMember && <p className="small muted">Each member connects their own calendar in Bookings › Availability. The org settings below apply to everyone.</p>}

      {c && ['Ecommerce', 'Payments', 'Channels & social'].includes(app.cat) && (
        <div>
          <div className="integrations-sub">What it enables</div>
          <ul className="integrations-ul small">{app.does.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
      )}

      {c && app.id === 'slack' && <SlackManage />}
      {c && app.id === 'discord' && <DiscordManage app={app} onGo={onGo} />}
      {c && !['slack', 'discord'].includes(app.id) && (
        <>
          {gateway && <GatewaySetup g={gateway} appId={app.id} />}
          {rows.length > 0 && (
            <div>
              <div className="integrations-sub">{app.id === 'api' ? 'Webhook endpoints' : 'Setup'}</div>
              <div className="ez-table-wrap">
                <table className="ez-table">
                  <thead><tr><th>{app.id === 'api' ? 'Endpoint' : s?.channelLabel?.[0] || 'Item'}</th><th>{app.id === 'api' ? 'Events' : s?.channelLabel?.[1] || 'Setting'}</th></tr></thead>
                  <tbody>{rows.map(([k, v]) => <tr key={k}><td className={app.id === 'api' ? 'mono small' : undefined}>{k}</td><td className="muted">{v}</td></tr>)}</tbody>
                </table>
              </div>
              {link && rows.length > 0 && <div className="xs muted integrations-hint">Change these in {link[1].replace(/^Open /, '')}.</div>}
            </div>
          )}
          {s?.toggles?.length > 0 && (
            <div className="stack sm">
              <div className="integrations-sub">Options</div>
              {s.toggles.map(([label]) => <div key={label} className="row between small"><span>{label}</span><Switch on={!!opts[label]} onChange={(v) => setOpt(label, v)} label={label} /></div>)}
            </div>
          )}
          {nothing && <p className="small muted">Nothing to set up here. {link ? 'Use the link above to see where it works.' : ''}</p>}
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
              <Field label={app.id === 'shopify' ? 'Shop address' : 'Store URL'}><Input className="ez-mono" value={form.shop ?? ''} onChange={(e) => setForm({ ...form, shop: e.target.value })} placeholder={app.id === 'shopify' ? 'your-store.myshopify.com' : 'https://yourstore.com'} /></Field>
              <Field label="Product" hint="Orders show for contacts of this product. Its type is set to Ecommerce store.">
                <Select value={form.product ?? 'Acme Store'} onChange={(e) => setForm({ ...form, product: e.target.value })} options={products.map((p) => p.name)} />
              </Field>
              <p className="xs muted">You sign in to {app.name} to approve the permissions above.</p>
            </div>
          )}
          {app.cat === 'Payments' && (
            <div className="stack sm">
              <div className="integrations-sub flush">Merchant account</div>
              <Field label={GATEWAY_ID[app.id]?.[0] ?? 'Merchant ID'} hint={`From your ${app.name} merchant panel. You enter the API keys on ${app.name}’s page after you connect.`}><Input className="ez-mono" value={form.merchant ?? ''} onChange={(e) => setForm({ ...form, merchant: e.target.value })} placeholder={GATEWAY_ID[app.id]?.[1] ?? 'Merchant ID'} /></Field>
              <div className="grid g2">
                <Field label="Mode"><Select value={form.mode ?? 'Sandbox'} onChange={(e) => setForm({ ...form, mode: e.target.value })} options={['Sandbox', 'Live']} /></Field>
                <Field label="Used for"><Select value={form.product ?? 'Acme Store'} onChange={(e) => setForm({ ...form, product: e.target.value })} options={products.map((p) => p.name)} /></Field>
              </div>
            </div>
          )}
          {app.cat === 'Channels & social' && (
            <p className="small muted">After connecting, pick which {app.id === 'facebook' ? 'pages' : app.id === 'instagram' ? 'accounts' : ['telegram', 'viber'].includes(app.id) ? 'bot' : 'numbers'} to use and map each to a product, team and identity tag in Settings › Channels. Messages land in the inbox with a channel icon.</p>
          )}
          {!['Ecommerce', 'Payments', 'Channels & social', 'Build your own'].includes(app.cat) && <p className="xs muted">You sign in to {app.name} to approve the permissions above.</p>}
          <p className="xs muted">You can disconnect any time from Integrations.</p>
        </>
      )}
    </div>
  )
}
