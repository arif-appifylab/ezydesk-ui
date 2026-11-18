// Products: list, identification order, merging; product detail (install, identify, URL rules, inbox & routing)
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, ChevronLeft, Plus, X, RefreshCw, Eye, EyeOff, ArrowRight } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Modal, Field, Textarea, Checkbox } from '../../components/ui'
import { SHIFTS } from '../../data/mock'
import { ALL_PRODUCTS, useTeamNames } from './catalog'
import { SettingsPage, Group, Row, Code, KeyField, useDirty } from './kit'
import { findSection, findPage } from '../../nav'
import { toast } from './toast'

const inboxFor = (pid) => (findPage(findSection('inbox'), pid) ? `/inbox/${pid}` : '/inbox/team')

const DETAILS = {
  'acme-store': {
    type: 'ecommerce', store: { platform: 'Shopify', shop: 'acme-store.myshopify.com', synced: '3 min ago', orders: '3,418', customers: '2,906' },
    key: 'ezy_pk_sto_6Hd0Tq2m', secret: 'ezy_sk_sto_2d7f1c8e0a9b4e55', threads: 6, team: 'Store support', hours: 'Default business hours',
    lastSeen: 'shop.acme.com/cart · 1 min ago', identify: false, shifts: ['Morning', 'Evening'],
    greeting: 'Hello. Questions about an order, shipping or returns? We’re here.',
    rules: [{ id: 1, type: 'Domain is', value: 'shop.acme.com' }],
  },
  'acme-crm': {
    type: 'saas',
    key: 'ezy_pk_crm_8F2kQ7wL', secret: 'ezy_sk_crm_5b1e9a0c7d4f2e83', threads: 7, team: 'Support', hours: 'Default business hours',
    lastSeen: 'app.acmecrm.com/dashboard · 2 min ago', identify: true, shifts: ['Morning', 'Evening', 'Night'],
    greeting: 'Hello. Questions about Acme CRM? We usually reply in a few minutes.',
    rules: [
      { id: 1, type: 'URL starts with', value: 'app.acmecrm.com/' },
      { id: 2, type: 'URL is', value: 'acmecrm.com/pricing' },
      { id: 3, type: 'Domain is', value: 'docs.acmecrm.com' },
    ],
  },
  'acme-pay': {
    type: 'saas',
    key: 'ezy_pk_pay_31CxN0vE', secret: 'ezy_sk_pay_9c3a77e1b20f4d16', threads: 5, team: 'Payments support', hours: 'Acme Pay hours (24/5)',
    lastSeen: 'dashboard.acmepay.io/payouts · 11 min ago', identify: true, shifts: ['Morning', 'Night'],
    greeting: 'Hello. Need help with a payment or payout? Ask us here.',
    rules: [
      { id: 1, type: 'Domain is', value: 'acmepay.io' },
      { id: 2, type: 'URL starts with', value: 'dashboard.acmepay.io/' },
    ],
  },
}

const ORDER = [
  { t: 'Product widget key', d: 'Each product has its own install snippet. Most reliable.', fixed: 'Per product' },
  { t: 'Identify call', d: 'Your app passes product, email, name, plan and a signed user hash.', fixed: 'Per product' },
  { t: 'Domain and URL rules', d: 'Lets one shared widget serve several products.', fixed: 'Per product' },
  { t: 'Visitor picks', d: 'Widget asks “Which product do you need help with?”', toggle: true },
  { t: 'AI suggestion', d: 'AI reads the first messages and suggests a product; an agent confirms.', toggle: true },
  { t: 'Agent sets it', d: 'Agents can always change the product; the thread moves to that inbox.', fixed: 'Always on' },
]

function ProductList({ products, onOpen }) {
  const d = useDirty()
  const [picker, setPicker] = useState(true)
  return (
    <>
      <Group title="Products" desc="Each product gets its own inbox section, team, hours, shifts, widget look and ticket board.">
        {products.map((p) => {
          const x = DETAILS[p.id]
          return (
            <div key={p.id} className="settings-list-row clickable" onClick={() => onOpen(p.id)}>
              <span className="settings-swatch" style={{ background: p.color }} />
              <div className="grow">
                <div className="ez-row-title">{p.name}</div>
                <div className="ez-meta">{p.domain} · {x.type === 'ecommerce' ? 'Ecommerce' : 'SaaS'} · <span className="ez-mono">{x.rules.length}</span> URL rules · {x.team}</div>
              </div>
              {!x.lastSeen && <Chip tone="warn">Not installed</Chip>}
              {x.type === 'ecommerce'
                ? (x.store ? <span className="ez-meta">{x.store.platform} connected</span> : <Chip tone="warn">No store</Chip>)
                : <span className="ez-meta">{x.identify ? 'Identify call on' : 'No identify call'}</span>}
              <ChevronRight strokeWidth={1.8} className="settings-chev" aria-hidden="true" />
            </div>
          )
        })}
      </Group>

      <Group title="How a chat gets its product" desc="Checked in this order. The first match wins.">
        {ORDER.map((o, i) => (
          <div key={o.t} className="settings-step">
            <span className="settings-step-n">{i + 1}</span>
            <div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title settings-wrap">{o.t}</div><div className="muted small">{o.d}</div></div>
            {o.toggle ? <Switch on label={o.t} onChange={(v) => { d(); if (i === 3) setPicker(v) }} /> : <span className="muted small">{o.fixed}</span>}
          </div>
        ))}
        {picker && (
          <div className="settings-row">
            <div className="settings-row-label"><b>Product picker question</b><span>Shown in the widget when the product is still unknown.</span></div>
            <div className="settings-row-ctrl"><Input defaultValue="Which product do you need help with?" onChange={d} /></div>
          </div>
        )}
      </Group>

      <Group title="Conversation merging" desc="When the same customer is recognized across threads, merge them into the latest session.">
        <Row label="Auto-merge certain matches" desc="Same verified email, logged-in user or CRM contact."><Switch on onChange={d} label="Auto-merge" /></Row>
        <Row label="Suggest a merge when match is" desc="Agents see “Possible same person” with Merge / Not the same.">
          <Select defaultValue="Probable (75%+)" onChange={d} options={['Likely (90%+)', 'Probable (75%+)', 'Possible (60%+)']} />
        </Row>
        <Row label="Threads across products" auto>
          <Segmented items={[{ id: 'customer', label: 'One per customer' }, { id: 'product', label: 'One per product' }]} onChange={d} />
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

function RuleList({ product }) {
  const d = useDirty()
  const [rules, setRules] = useState(DETAILS[product.id].rules)
  const [test, setTest] = useState('')
  const host = test.replace(/^https?:\/\//, '')
  const match = host && rules.find((r) =>
    r.type === 'URL starts with' ? host.startsWith(r.value)
      : r.type === 'URL is' ? host.replace(/\/$/, '') === r.value.replace(/\/$/, '')
        : r.type === 'Domain is' ? host.split('/')[0] === r.value
          : host.includes(r.value))
  return (
    <>
      <Group title="URL rules" desc={`Chats from pages that match any rule go to ${product.name}. Used when the widget key or identify call can’t decide.`}
        actions={<Button size="sm" icon={Plus} onClick={() => { d(); setRules([...rules, { id: Date.now(), type: 'URL starts with', value: '' }]) }}>Add rule</Button>}>
        {rules.map((r) => (
          <div key={r.id} className="settings-list-row">
            <div className="settings-w170">
              <Select value={r.type} onChange={(e) => { d(); setRules(rules.map((x) => (x.id === r.id ? { ...x, type: e.target.value } : x))) }}
                options={['URL starts with', 'URL is', 'URL contains', 'Domain is']} />
            </div>
            <Input className="mono" value={r.value} placeholder="app.example.com/" onChange={(e) => { d(); setRules(rules.map((x) => (x.id === r.id ? { ...x, value: e.target.value } : x))) }} />
            <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove rule" onClick={() => { d(); setRules(rules.filter((x) => x.id !== r.id)) }} />
          </div>
        ))}
      </Group>
      <Group title="Test a URL" pad>
        <div className="row">
          <Input value={test} onChange={(e) => setTest(e.target.value)} placeholder={`https://${product.domain}/settings`} className="mono" />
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

function TypeAndStore({ product }) {
  const d = useDirty()
  const navigate = useNavigate()
  const x = DETAILS[product.id]
  const [type, setType] = useState(x.type ?? 'saas')
  const [store, setStore] = useState(x.store)
  const [platform, setPlatform] = useState('Shopify')
  const [shop, setShop] = useState('')
  return (
    <>
      <Group title="Product type" desc="Changes what the contact panel and triggers can use.">
        <Row label="Type" auto>
          <Segmented value={type} onChange={(v) => { d(); setType(v); x.type = v }} items={[{ id: 'saas', label: 'SaaS' }, { id: 'ecommerce', label: 'Ecommerce store' }]} />
        </Row>
        <Row label="Customer data from" auto>
          <span className="muted small">{type === 'ecommerce' ? 'Store orders and customers' : 'Identify call: plan, attributes and events'}</span>
        </Row>
      </Group>
      {type === 'ecommerce' && (
        <Group title="Store connection" desc={`Orders show in the contact panel and agents can act on them from the inbox.`}>
          {store ? (
            <>
              <div className="settings-list-row settings-store">
                <span className="settings-ch-ic settings-ch-ic--32">{store.platform === 'Shopify' ? 'S' : 'W'}</span>
                <div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title">{store.platform}</div><div className="muted mono truncate">{store.shop}</div></div>
                <Chip tone="ok">Connected</Chip>
              </div>
              <Row label="Synced" auto><span className="muted small">{store.orders} orders · {store.customers} customers · {store.synced}</span></Row>
              <Row label="Match store customers to contacts by" auto><span className="small">Email, phone</span></Row>
              <Row label="Manage" desc="Order actions, permissions and disconnect." auto><Button size="sm" icon={ArrowRight} onClick={() => navigate('/integrations/connected')}>Integrations → {store.platform}</Button></Row>
            </>
          ) : (
            <div className="settings-pad stack">
              <div className="grid g2">
                <Field label="Platform"><Select value={platform} onChange={(e) => setPlatform(e.target.value)} options={['Shopify', 'WooCommerce']} /></Field>
                <Field label={platform === 'Shopify' ? 'Shop address' : 'Store URL'}>
                  <Input className="mono" value={shop} onChange={(e) => setShop(e.target.value)} placeholder={platform === 'Shopify' ? 'your-store.myshopify.com' : 'https://yourstore.com'} />
                </Field>
              </div>
              <div><Button variant="primary" disabled={!shop} onClick={() => { const s = { platform, shop, synced: 'Just now', orders: '0', customers: '0' }; x.store = s; setStore(s); toast(`${platform} connected. Orders start syncing now.`) }}>Connect {platform}</Button></div>
            </div>
          )}
        </Group>
      )}
    </>
  )
}

function ProductDetail({ product }) {
  const d = useDirty()
  const navigate = useNavigate()
  const x = DETAILS[product.id]
  const teams = useTeamNames()
  const [tab, setTab] = useState('install')
  const [reveal, setReveal] = useState(false)
  return (
    <>
      <div className="settings-tight">
        <Tabs value={tab} onChange={setTab} items={[{ id: 'install', label: 'Install' }, { id: 'type', label: 'Type and store' }, { id: 'identify', label: 'Identify call' }, { id: 'rules', label: 'URL rules' }, { id: 'inbox', label: 'Inbox and routing' }]} />
      </div>

      {tab === 'type' && <TypeAndStore product={product} />}

      {tab === 'install' && (
        <>
          <Group title="Widget key" desc={`Every chat from a widget with this key belongs to ${product.name}.`}>
            <Row label="Key" auto><KeyField value={x.key} /><Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => { d(); toast('New key is ready. Save to switch; the old key keeps working for 24 hours.') }}>Regenerate</Button></Row>
            <Row label="Status" auto>
              {x.lastSeen ? <span className="row"><Chip tone="ok">Installed</Chip><span className="muted small">Last seen on <span className="ez-mono">{x.lastSeen}</span></span></span> : <Chip tone="warn">Waiting for first load</Chip>}
            </Row>
          </Group>
          <Group title="Install snippet" desc={`Paste before </body> on every page of ${product.name}.`} pad>
            <Code>{snippet(x.key)}</Code>
          </Group>
        </>
      )}

      {tab === 'identify' && (
        <>
          <Group title="Identify logged-in users" desc="Tells the chat who the customer is, which product they’re in and their status for that product." pad>
            <Code>{identify(product.id)}</Code>
          </Group>
          <Group title="Verification">
            <Row label="Identity secret" desc="Keep this on your server. Used to sign the user hash." auto>
              <span className="settings-key"><code>{reveal ? x.secret : 'ezy_sk_' + '•'.repeat(18)}</code>
                <Button size="sm" variant="ghost" iconOnly icon={reveal ? EyeOff : Eye} aria-label="Show secret" onClick={() => setReveal(!reveal)} /></span>
            </Row>
            <Row label="Require signed user hash" desc="Identify calls without a valid hash are ignored."><Switch on onChange={d} label="Require hash" /></Row>
          </Group>
          <Group title="Status from identify call" desc={`Sets the contact’s identity tag for ${product.name}. One contact can be a Client here and a Lead in another product.`}>
            {[['trialing', 'Trial'], ['active', 'Client'], ['canceled', 'Churned'], ['past_due', 'Client']].map(([s, t]) => (
              <Row key={s} label={<span className="mono">status: "{s}"</span>}>
                <Select defaultValue={t} onChange={d} options={['Lead', 'Known lead', 'Trial', 'Client', 'VIP', 'Churned', 'Inactive', 'Partner', 'Reseller']} />
              </Row>
            ))}
          </Group>
        </>
      )}

      {tab === 'rules' && <RuleList product={product} />}

      {tab === 'inbox' && (
        <>
          <Group title="Inbox & routing" actions={<Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate(inboxFor(product.id))}>Open inbox</Button>}>
            <Row label="Routing team" desc="New threads for this product go to this team’s agents on shift.">
              <Select defaultValue={x.team} onChange={d} options={teams} />
            </Row>
            <Row label="Business hours"><Select defaultValue={x.hours} onChange={d} options={['Default business hours', 'Acme Pay hours (24/5)', '24/7']} /></Row>
            <Row label="Shifts covering this product" auto>
              <div className="row wrap settings-gap14">
                {SHIFTS.map((s) => <label key={s.id} className="row small"><Checkbox checked={x.shifts.includes(s.name)} onChange={d} label={s.name} />{s.name}</label>)}
              </div>
            </Row>
            <Row label="Ticket board"><Select defaultValue={product.id === 'acme-pay' ? 'Billing board' : 'Web App'} onChange={d} options={['Web App', 'Mobile App', 'Billing board']} /></Row>
          </Group>
          <Group title="Widget" desc="Look and greeting for this product’s widget.">
            <Row label="Accent color" auto><span className="row small"><span className="settings-swatch settings-swatch--lg" style={{ background: product.color }} /><span className="ez-mono">{product.color}</span></span></Row>
            <Row label="Greeting" stacked><Textarea defaultValue={x.greeting} onChange={d} style={{ minHeight: 64 }} /></Row>
          </Group>
        </>
      )}
    </>
  )
}

export function Products() {
  const [products, setProducts] = useState(ALL_PRODUCTS)
  const [open, setOpen] = useState(null)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [domain, setDomain] = useState('')
  const [ptype, setPtype] = useState('saas')
  const p = products.find((x) => x.id === open)

  const add = () => {
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || `product-${products.length + 1}`
    DETAILS[id] = DETAILS[id] ?? { type: ptype, key: `ezy_pk_${id.slice(0, 3)}_${Math.random().toString(36).slice(2, 10)}`, secret: 'ezy_sk_new_' + Math.random().toString(36).slice(2, 18), threads: 0, team: 'Support', hours: 'Default business hours', lastSeen: null, identify: false, shifts: ['Morning'], greeting: `Hello. Questions about ${name}?`, rules: domain ? [{ id: 1, type: 'Domain is', value: domain }] : [] }
    setProducts([...products, { id, name: name || 'New product', domain: domain || '—', color: 'var(--color-info)' }])
    setAdding(false); setName(''); setDomain(''); setPtype('saas'); setOpen(id)
  }

  return (
    <>
      <SettingsPage
        key={open ?? 'list'}
        title={p ? <span className="row" style={{ gap: 10 }}><span className="settings-swatch" style={{ background: p.color, width: 14, height: 14 }} />{p.name}</span> : 'Products'}
        subtitle={p ? `${p.domain} · ${DETAILS[p.id].threads} open threads` : 'How chat knows which product a visitor is talking about'}
        actions={p ? <Button icon={ChevronLeft} onClick={() => setOpen(null)}>All products</Button> : <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add product</Button>}>
        {p ? <ProductDetail product={p} /> : <ProductList products={products} onOpen={setOpen} />}
      </SettingsPage>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add product" width={440}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={add} disabled={!name}>Add product</Button></>}>
        <div className="stack">
          <Field label="Product name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Analytics" autoFocus /></Field>
          <Field label="Type" hint={ptype === 'ecommerce' ? 'Connect the store in the Type & store tab after creating the product.' : undefined}>
            <Segmented value={ptype} onChange={setPtype} items={[{ id: 'saas', label: 'SaaS' }, { id: 'ecommerce', label: 'Ecommerce store' }]} />
          </Field>
          <Field label="Main domain" hint="Added as the first URL rule. You get a widget key after creating the product.">
            <Input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="analytics.acme.com" className="mono" />
          </Field>
        </div>
      </Modal>
    </>
  )
}
