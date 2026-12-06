// Products: list, identification order, merging; product detail (install, type and store, identify, URL rules, inbox and routing).
// Reads and writes data/workspace productsStore, so products added here show in every product picker.
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronRight, ChevronLeft, Plus, X, RefreshCw, Eye, EyeOff, ArrowRight } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Modal, Field, Textarea, Confirm, Alert } from '../../components/ui'
import { productsStore, storeAppId, useShifts, useIdentityTags } from '../../data/workspace'
import { appsStore } from '../integrations/store'
import { useTeamNames } from './catalog'
import { SettingsPage, Group, Row, Code, KeyField, RowButton, useDraft, formStore, fields } from './kit'
import { findSection, findPage } from '../../nav'
import { toast, useStore } from './toast'
import { logAudit } from './stores'
import { useAi, aiSourceLine, AI_SETTINGS_HREF } from '../../data/aiCredits'

const inboxFor = (pid) => (findPage(findSection('inbox'), pid) ? `/inbox/${pid}` : '/inbox/team')
const rulesStore = formStore('product-rules', { picker: true, aiSuggest: true, question: 'Which product do you need help with?', autoMerge: true, suggest: 'Probable (75%+)', threads: 'customer' })

const ORDER = [
  { t: 'Product widget key', d: 'Each product has its own install snippet. Most reliable.', fixed: 'Per product' },
  { t: 'Identify call', d: 'Your app passes product, email, name, plan and a signed user hash.', fixed: 'Per product' },
  { t: 'Domain and URL rules', d: 'Lets one shared widget serve several products.', fixed: 'Per product' },
  { t: 'Visitor picks', d: 'Widget asks “Which product do you need help with?”', toggle: 'picker' },
  { t: 'AI suggestion', d: 'EzyDesk AI reads the first messages and suggests a product; an agent confirms. One credit per chat.', toggle: 'aiSuggest', ai: true },
  { t: 'Agent sets it', d: 'Agents can always change the product; the thread moves to that inbox.', fixed: 'Always on' },
]

/** Is this product's store connected? Follows Integrations: disconnecting Shopify there shows here. */
function useStoreApp(product) {
  const [apps] = useStore(appsStore)
  const id = storeAppId(product)
  return id ? apps.find((a) => a.id === id) : null
}

function ProductRow({ p, onOpen }) {
  const app = useStoreApp(p)
  return (
    <RowButton onClick={() => onOpen(p.id)}>
      <span className="settings-swatch" style={{ background: p.color }} />
      <div className="grow">
        <div className="ez-row-title">{p.name}</div>
        <div className="ez-meta">{p.domain} · {p.type === 'ecommerce' ? 'Ecommerce' : 'SaaS'} · <span className="ez-mono">{p.rules.length}</span> URL rules · {p.team}</div>
      </div>
      {!p.lastSeen && <Chip tone="warn">Not installed</Chip>}
      {p.type === 'ecommerce'
        ? (app?.connected ? <span className="ez-meta">{p.store.platform} connected</span> : <Chip tone="warn">{p.store ? `${p.store.platform} disconnected` : 'No store'}</Chip>)
        : <span className="ez-meta">{p.identify ? 'Identify call on' : 'No identify call'}</span>}
      <ChevronRight strokeWidth={1.8} className="settings-chev" aria-hidden="true" />
    </RowButton>
  )
}

function ProductList({ products, onOpen, r }) {
  const f = fields(r)
  const [ai] = useAi()
  return (
    <>
      <Group title="Products" desc="Each product gets its own inbox, team, hours, widget look and board.">
        {products.map((p) => <ProductRow key={p.id} p={p} onOpen={onOpen} />)}
      </Group>

      <Group title="How a chat gets its product" desc="Checked in this order. The first match wins.">
        {ORDER.map((o, i) => (
          <div key={o.t} className="settings-step">
            <span className="settings-step-n">{i + 1}</span>
            <div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title settings-wrap">{o.t}</div><div className="muted small">{o.d}</div>{o.ai && <Link to={AI_SETTINGS_HREF} className="xs muted settings-ai-line">{aiSourceLine(ai)}</Link>}</div>
            {o.toggle ? <Switch {...f.sw(o.toggle)} label={o.t} /> : <span className="muted small">{o.fixed}</span>}
          </div>
        ))}
        {f.v.picker && (
          <div className="settings-row">
            <div className="settings-row-label"><b>Product picker question</b><span>Shown in the widget when the product is still unknown.</span></div>
            <div className="settings-row-ctrl"><Input {...f.text('question')} /></div>
          </div>
        )}
      </Group>

      <Group title="Conversation merging" desc="When the same customer is recognized across threads, merge them into the latest session.">
        <Row label="Auto-merge certain matches" desc="Same verified email, logged-in user or CRM contact."><Switch {...f.sw('autoMerge')} label="Auto-merge" /></Row>
        <Row label="Suggest a merge when the match is" desc="Agents see “Possible same person” with Merge / Not the same.">
          <Select {...f.text('suggest')} options={['Likely (90%+)', 'Probable (75%+)', 'Possible (60%+)']} />
        </Row>
        <Row label="Threads across products" auto>
          <Segmented {...f.seg('threads')} items={[{ id: 'customer', label: 'One per customer' }, { id: 'product', label: 'One per product' }]} />
        </Row>
        <Row label="Show merged history to customer" desc="Only after the customer is verified (logged in or email confirmed)." auto>
          <span className="small muted">Always required</span>
        </Row>
      </Group>
    </>
  )
}

const snippet = (key) => `<script>
  window.ezyDeskSettings = { widgetKey: "${key}" };
</script>
<script async src="https://widget.ezydesk.app/v1/loader.js"></script>`

const identify = (id) => `EzyDesk('identify', {
  product: "${id}",
  email: user.email,
  name: user.name,
  plan: user.plan,          // e.g. "Growth"
  status: user.status,      // trialing | active | canceled
  user_hash: hmacSHA256(user.email, IDENTITY_SECRET)
});`

function RuleList({ product, patch }) {
  const rules = product.rules
  const setRules = (next) => patch({ rules: next })
  const [test, setTest] = useState('')
  const host = test.replace(/^https?:\/\//, '')
  const match = host && rules.find((r) => r.value && (
    r.type === 'URL starts with' ? host.startsWith(r.value)
      : r.type === 'URL is' ? host.replace(/\/$/, '') === r.value.replace(/\/$/, '')
        : r.type === 'Domain is' ? host.split('/')[0] === r.value
          : host.includes(r.value)))
  return (
    <>
      <Group title="URL rules" desc={`Chats from pages that match any rule go to ${product.name}. Used when the widget key or identify call can’t decide.`}
        actions={<Button size="sm" icon={Plus} onClick={() => setRules([...rules, { id: Date.now(), type: 'URL starts with', value: '' }])}>Add rule</Button>}>
        {rules.length === 0 && <div className="settings-pad muted small">No URL rules. Chats are matched by the widget key or the identify call only.</div>}
        {rules.map((r) => (
          <div key={r.id} className="settings-list-row">
            <div className="settings-w170">
              <Select value={r.type} aria-label="Rule type" onChange={(e) => setRules(rules.map((x) => (x.id === r.id ? { ...x, type: e.target.value } : x)))}
                options={['URL starts with', 'URL is', 'URL contains', 'Domain is']} />
            </div>
            <Input className="mono" value={r.value} placeholder="app.example.com/" aria-label="Rule value" onChange={(e) => setRules(rules.map((x) => (x.id === r.id ? { ...x, value: e.target.value } : x)))} />
            <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove rule" onClick={() => setRules(rules.filter((x) => x.id !== r.id))} />
          </div>
        ))}
      </Group>
      <Group title="Test a URL" pad>
        <div className="row">
          <Input value={test} onChange={(e) => setTest(e.target.value)} placeholder={`https://${product.domain}/settings`} className="mono" aria-label="URL to test" />
        </div>
        {host && (
          <div className="small settings-mt">
            {match ? <span className="row"><Chip tone="ok">Matches</Chip><span className="muted">“{match.type} {match.value}” → {product.name}</span></span>
              : <span className="row"><Chip>No match</Chip><span className="muted">Falls through to visitor picks, then AI suggestion.</span></span>}
          </div>
        )}
      </Group>
    </>
  )
}

function TypeAndStore({ product, patch, commit }) {
  const navigate = useNavigate()
  const app = useStoreApp(product)
  const store = product.store
  const [platform, setPlatform] = useState(store?.platform ?? 'Shopify')
  const [shop, setShop] = useState(store?.shop ?? '')
  const type = product.type ?? 'saas'
  // Connecting is an action, not a draft: it writes the product's store and connects the app in Integrations.
  const connect = () => {
    const appId = platform === 'WooCommerce' ? 'woocommerce' : 'shopify'
    commit({ store: { platform, shop: shop.trim() }, type: 'ecommerce' })
    appsStore.set((as) => as.map((a) => (a.id === appId ? { ...a, connected: { account: shop.trim(), by: 'Rafi Hasan', since: '17 Nov', last: 'Just now', used: ['Inbox', 'Messages & triggers', 'Reports'], status: 'ok' } } : a)))
    logAudit('Products', 'Connected store', `${product.name} · ${shop.trim()}`, { after: platform, to: `/settings/products?product=${product.id}&tab=type` })
    toast(`${platform} connected. Orders start syncing now.`)
  }
  return (
    <>
      <Group title="Product type" desc="Changes what the contact panel and triggers can use.">
        <Row label="Type" auto>
          <Segmented value={type} onChange={(v) => patch({ type: v })} items={[{ id: 'saas', label: 'SaaS' }, { id: 'ecommerce', label: 'Ecommerce store' }]} />
        </Row>
        <Row label="Customer data from" auto>
          <span className="muted small">{type === 'ecommerce' ? 'Store orders and customers' : 'Identify call: plan, attributes and events'}</span>
        </Row>
      </Group>
      {type === 'ecommerce' && (
        <Group title="Store connection" desc="Orders show in the contact panel and agents can act on them from the inbox.">
          {store && app?.connected ? (
            <>
              <div className="settings-list-row settings-store">
                <span className="settings-ch-ic settings-ch-ic--32">{store.platform === 'Shopify' ? 'S' : 'W'}</span>
                <div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title">{store.platform}</div><div className="muted mono truncate">{store.shop}</div></div>
                <Chip tone={app.connected.status === 'ok' ? 'ok' : 'warn'}>{app.connected.status === 'ok' ? 'Connected' : 'Needs attention'}</Chip>
              </div>
              <Row label="Last sync" auto><span className="muted small ez-mono">{app.connected.last}</span></Row>
              <Row label="Match store customers to contacts by" auto><span className="small">Email, phone</span></Row>
              <Row label="Manage" desc="Order actions, permissions and disconnect." auto><Button size="sm" icon={ArrowRight} onClick={() => navigate(`/integrations/connected?app=${app.id}`)}>Open {store.platform} in Integrations</Button></Row>
            </>
          ) : (
            <div className="settings-pad stack">
              {store && <Alert tone="warning">{store.platform} was disconnected in Integrations. Orders for {product.name} are not syncing.</Alert>}
              <div className="grid g2">
                <Field label="Platform"><Select value={platform} onChange={(e) => setPlatform(e.target.value)} options={['Shopify', 'WooCommerce']} /></Field>
                <Field label={platform === 'Shopify' ? 'Shop address' : 'Store URL'}>
                  <Input className="mono" value={shop} onChange={(e) => setShop(e.target.value)} placeholder={platform === 'Shopify' ? 'your-store.myshopify.com' : 'https://yourstore.com'} />
                </Field>
              </div>
              <div><Button variant="primary" disabled={!shop.trim()} onClick={connect}>{store ? 'Reconnect' : 'Connect'} {platform}</Button></div>
            </div>
          )}
        </Group>
      )}
    </>
  )
}

const TABS = [{ id: 'install', label: 'Install' }, { id: 'type', label: 'Type and store' }, { id: 'identify', label: 'Identify call' }, { id: 'rules', label: 'URL rules' }, { id: 'inbox', label: 'Inbox and routing' }]

function ProductDetail({ product, patch, commit, tab, setTab, onDelete }) {
  const navigate = useNavigate()
  const teams = useTeamNames()
  const shifts = useShifts().filter((s) => s.products.includes(product.name)).map((s) => s.name)
  const tagLabels = useIdentityTags().filter((t) => t.id !== 'blocked').map((t) => t.label)
  const [reveal, setReveal] = useState(false)
  const x = product
  return (
    <>
      <div className="settings-tight">
        <Tabs value={tab} onChange={setTab} items={TABS} />
      </div>

      {tab === 'type' && <TypeAndStore product={product} patch={patch} commit={commit} />}

      {tab === 'install' && (
        <>
          <Group title="Widget key" desc={`Every chat from a widget with this key belongs to ${product.name}.`}>
            <Row label="Key" desc="A new key replaces this one when you save. The old key keeps working for 24 hours." auto>
              <KeyField value={x.key} />
              <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => patch({ key: `ezy_pk_${product.id.replace('acme-', '').slice(0, 3)}_${Math.random().toString(36).slice(2, 10)}` })}>Regenerate</Button>
            </Row>
            <Row label="Status" auto>
              {x.lastSeen ? <span className="row"><Chip tone="ok">Installed</Chip><span className="muted small">Last seen on <span className="ez-mono">{x.lastSeen}</span></span></span> : <Chip tone="warn">Waiting for first load</Chip>}
            </Row>
          </Group>
          <Group title="Install snippet" desc={`Paste before </body> on every page of ${product.name}.`} pad>
            <Code>{snippet(x.key)}</Code>
          </Group>
          <Group title="Product">
            <Row label="Name"><Input value={x.name} onChange={(e) => patch({ name: e.target.value })} /></Row>
            <Row label="Main domain"><Input className="mono" value={x.domain} onChange={(e) => patch({ domain: e.target.value })} /></Row>
            {x.custom && <Row label="Delete product" desc="Its channels and conversations move to no product." auto><Button size="sm" variant="danger" onClick={onDelete}>Delete product</Button></Row>}
          </Group>
        </>
      )}

      {tab === 'identify' && (
        <>
          <Group title="Identify logged-in users" desc="Tells the chat who the customer is, which product they’re in and their status for that product." pad>
            <Code>{identify(product.id)}</Code>
          </Group>
          <Group title="Verification">
            <Row label="Identify call" desc="Turn on once your app sends it."><Switch on={!!x.identify} onChange={(v) => patch({ identify: v })} label="Identify call" /></Row>
            <Row label="Identity secret" desc="Keep this on your server. Used to sign the user hash." auto>
              <span className="settings-key"><code>{reveal ? x.secret : 'ezy_sk_' + '•'.repeat(18)}</code>
                <Button size="sm" variant="ghost" iconOnly icon={reveal ? EyeOff : Eye} aria-label={reveal ? 'Hide secret' : 'Show secret'} onClick={() => setReveal(!reveal)} /></span>
            </Row>
            <Row label="Require signed user hash" desc="Identify calls without a valid hash are ignored."><Switch on={x.requireHash !== false} onChange={(v) => patch({ requireHash: v })} label="Require hash" /></Row>
          </Group>
          <Group title="Status from identify call" desc={`Sets the contact’s identity tag for ${product.name}. One contact can be a Client here and a Lead in another product.`}>
            {Object.entries(x.statusTags ?? {}).map(([s, t]) => (
              <Row key={s} label={<span className="mono">status: "{s}"</span>}>
                <Select value={t} onChange={(e) => patch({ statusTags: { ...x.statusTags, [s]: e.target.value } })} options={[...new Set([...tagLabels, t])]} aria-label={`Tag for status ${s}`} />
              </Row>
            ))}
          </Group>
        </>
      )}

      {tab === 'rules' && <RuleList product={product} patch={patch} />}

      {tab === 'inbox' && (
        <>
          <Group title="Inbox and routing" actions={<Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate(inboxFor(product.id))}>Open inbox</Button>}>
            <Row label="Routing team" desc="New threads for this product go to this team’s agents on shift.">
              <Select value={x.team} onChange={(e) => patch({ team: e.target.value })} options={[...new Set([...teams, x.team])]} />
            </Row>
            <Row label="Business hours"><Select value={x.hours} onChange={(e) => patch({ hours: e.target.value })} options={['Default business hours', 'Acme Pay hours (24/5)', '24/7']} /></Row>
            <Row label="Shifts covering this product" desc="Set on each shift." auto>
              <span className="small">{shifts.length ? shifts.join(', ') : 'No shift covers this product'}</span>
              <Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate('/settings/shifts')}>Open shifts</Button>
            </Row>
            <Row label="Board for linked cards"><Select value={x.board ?? 'Web App'} onChange={(e) => patch({ board: e.target.value })} options={['Web App', 'Mobile App', 'Billing board']} /></Row>
          </Group>
          <Group title="Widget" desc={<>Look and greeting for this product’s widget. <a href="#/widget/chat" target="_blank" rel="noreferrer">Preview the widget</a></>}>
            <Row label="Accent color" auto>
              <input type="color" className="settings-color" value={/^#[0-9a-f]{6}$/i.test(product.color) ? product.color : '#4f46e5'} onChange={(e) => patch({ color: e.target.value })} aria-label="Accent color" />
              <span className="ez-mono small">{product.color}</span>
            </Row>
            <Row label="Greeting" stacked><Textarea value={x.greeting} onChange={(e) => patch({ greeting: e.target.value })} style={{ minHeight: 64 }} /></Row>
          </Group>
        </>
      )}
    </>
  )
}

export function Products() {
  const d = useDraft(productsStore)
  const r = useDraft(rulesStore)
  const [params, setParams] = useSearchParams()
  const products = d.value
  // ?product=<id>&tab=<tab> opens one product (links from Integrations, Channels and the audit log).
  const open = products.some((p) => p.id === params.get('product')) ? params.get('product') : null
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'install'
  const go = (product, t) => setParams(product ? { product, ...(t && t !== 'install' ? { tab: t } : {}) } : {}, { replace: !!product && !!open })
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', domain: '', type: 'saas' })
  const [del, setDel] = useState(null)
  const p = products.find((x) => x.id === open)
  const patch = (fields) => d.set((ps) => ps.map((x) => (x.id === open ? { ...x, ...fields } : x)))
  const commit = (fields) => d.commit((ps) => ps.map((x) => (x.id === open ? { ...x, ...fields } : x)))

  const add = () => {
    const name = form.name.trim()
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product'
    const id = products.some((x) => x.id === base) ? `${base}-${products.length + 1}` : base
    const domain = form.domain.trim()
    d.commit((ps) => [...ps, { id, name, domain: domain || '—', color: '#5b8def', type: form.type, custom: true,
      key: `ezy_pk_${id.slice(0, 3)}_${Math.random().toString(36).slice(2, 10)}`, secret: `ezy_sk_new_${Math.random().toString(36).slice(2, 18)}`, threads: 0, team: 'Support', hours: 'Default business hours', board: 'Web App',
      lastSeen: null, identify: false, statusTags: { trialing: 'Trial user', active: 'Client', canceled: 'Churned', past_due: 'Client' },
      greeting: `Hello. Questions about ${name}?`, rules: domain ? [{ id: 1, type: 'Domain is', value: domain }] : [] }])
    logAudit('Products', 'Added product', name, { after: domain || 'No domain yet', to: `/settings/products?product=${id}` })
    setAdding(false); setForm({ name: '', domain: '', type: 'saas' }); go(id)
    toast(`${name} added. It now shows in product filters and pickers.`)
  }

  return (
    <>
      <SettingsPage drafts={[d, r]}
        title={p ? <span className="row" style={{ gap: 10 }}><span className="settings-swatch" style={{ background: p.color, width: 14, height: 14 }} />{p.name}</span> : 'Products'}
        subtitle={p ? `${p.domain} · ${p.threads} open conversations` : 'How chat knows which product a visitor is talking about'}
        actions={p ? <Button icon={ChevronLeft} onClick={() => go(null)}>All products</Button> : <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add product</Button>}>
        {p ? <ProductDetail key={p.id} product={p} patch={patch} commit={commit} tab={tab} setTab={(t) => go(p.id, t)} onDelete={() => setDel(p)} />
          : <ProductList products={products} onOpen={(id) => go(id)} r={r} />}
      </SettingsPage>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add product" width={440}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={add} disabled={!form.name.trim()}>Add product</Button></>}>
        <div className="stack">
          <Field label="Product name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Acme Analytics" autoFocus /></Field>
          <Field label="Type" hint={form.type === 'ecommerce' ? 'Connect the store in the Type and store tab after creating the product.' : undefined}>
            <Segmented value={form.type} onChange={(v) => setForm({ ...form, type: v })} items={[{ id: 'saas', label: 'SaaS' }, { id: 'ecommerce', label: 'Ecommerce store' }]} />
          </Field>
          <Field label="Main domain" hint="Added as the first URL rule. You get a widget key after creating the product.">
            <Input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="analytics.acme.com" className="mono" />
          </Field>
        </div>
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} title={`Delete ${del?.name}?`} confirmLabel="Delete product" danger
        onConfirm={() => { d.commit((ps) => ps.filter((x) => x.id !== del.id)); go(null); toast(`${del.name} deleted`) }}>
        The product leaves every filter and picker. Its widget key stops working. This can’t be undone.
      </Confirm>
    </>
  )
}
