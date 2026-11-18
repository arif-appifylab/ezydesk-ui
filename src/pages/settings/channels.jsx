// Channels: connected channels by type (chat, email, social, WhatsApp via Meta or Twilio, Telegram, Viber, SMS),
// channel drawer, add-channel flow, social comment settings, WhatsApp message templates.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, ChevronRight, CircleAlert, MessageCircle, Mail, Smartphone, X, Eye, EyeOff, Check, ArrowRight } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Modal, Drawer, Field, Textarea, Checkbox, cx } from '../../components/ui'
import { SettingsPage, Group, Row, KeyField, useDirty } from './kit'
import { ALL_PRODUCTS, productById, TEAMS, TAG_LABELS, useTeamNames } from './catalog'
import { findSection, findPage } from '../../nav'
import { toast } from './toast'

/** The product's own inbox view, when the inbox has one; otherwise the shared Team view. */
const inboxFor = (pid) => (findPage(findSection('inbox'), pid) ? `/inbox/${pid}` : '/inbox/team')

export const TYPES = [
  { id: 'web', label: 'Website chat', desc: 'One widget per product. Set up in Products.', icon: MessageCircle },
  { id: 'email', label: 'Email', desc: 'Shared support mailboxes. Forward mail in, reply as your address.', icon: Mail },
  { id: 'facebook', label: 'Facebook', desc: 'Messenger conversations and comments on posts and ads.', abbr: 'f' },
  { id: 'instagram', label: 'Instagram', desc: 'DMs, story replies, story mentions and comments.', abbr: 'IG' },
  { id: 'whatsapp', label: 'WhatsApp Business', desc: 'Business numbers. 24-hour reply window, approved templates outside it.', abbr: 'WA' },
  { id: 'telegram', label: 'Telegram', desc: 'A Telegram bot your customers message.', abbr: 'TG' },
  { id: 'viber', label: 'Viber', desc: 'A Viber bot your customers message.', abbr: 'Vb' },
  { id: 'sms', label: 'SMS', desc: 'Two-way SMS through your Twilio number.', icon: Smartphone },
]
const typeOf = (id) => TYPES.find((t) => t.id === id)

export const ChannelIcon = ({ type, size = 30 }) => {
  const t = typeOf(type)
  const Ic = t?.icon
  return (
    <span className="settings-ch-ic" style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}>
      {Ic ? <Ic strokeWidth={1.8} aria-hidden="true" /> : t?.abbr}
    </span>
  )
}

const CHANNELS = [
  { id: 'w1', type: 'web', name: 'Acme CRM widget', addr: 'app.acmecrm.com', product: 'acme-crm', team: 'Support', tag: 'Lead', status: 'ok', meta: '7 open threads' },
  { id: 'w2', type: 'web', name: 'Acme Pay widget', addr: 'acmepay.io', product: 'acme-pay', team: 'Payments support', tag: 'Lead', status: 'ok', meta: '5 open threads' },
  { id: 'w3', type: 'web', name: 'Acme Store widget', addr: 'shop.acme.com', product: 'acme-store', team: 'Store support', tag: 'Lead', status: 'ok', meta: '6 open threads' },
  { id: 'e1', type: 'email', name: 'support@acmecrm.com', addr: 'Forwarding to crm-7f2k@in.ezydesk.app', fwd: 'crm-7f2k@in.ezydesk.app', product: 'acme-crm', team: 'Support', tag: 'Known lead', status: 'ok', meta: 'Send-as verified' },
  { id: 'e2', type: 'email', name: 'help@acmepay.io', addr: 'Forwarding to pay-31cx@in.ezydesk.app', fwd: 'pay-31cx@in.ezydesk.app', product: 'acme-pay', team: 'Payments support', tag: 'Known lead', status: 'ok', meta: 'Send-as verified' },
  { id: 'e3', type: 'email', name: 'orders@shop.acme.com', addr: 'Forwarding to store-9a0c@in.ezydesk.app', fwd: 'store-9a0c@in.ezydesk.app', product: 'acme-store', team: 'Store support', tag: 'Known lead', status: 'warn', issue: 'Send-as not verified. Replies go out from store-9a0c@in.ezydesk.app until the DNS record is added.', meta: 'DNS record missing' },
  { id: 'f1', type: 'facebook', name: 'Acme Store', addr: 'facebook.com/acmestore · 24.1k followers', product: 'acme-store', team: 'Store support', tag: 'Lead', status: 'ok', meta: 'Messenger + comments' },
  { id: 'f2', type: 'facebook', name: 'Acme CRM', addr: 'facebook.com/acmecrm · 8.3k followers', product: 'acme-crm', team: 'Sales', tag: 'Lead', status: 'ok', meta: 'Messenger only' },
  { id: 'i1', type: 'instagram', name: '@acme.store', addr: 'Business account · 41.6k followers', product: 'acme-store', team: 'Store support', tag: 'Lead', status: 'ok', meta: 'DMs, stories, comments' },
  { id: 'i2', type: 'instagram', name: '@acmepay', addr: 'Business account · 5.2k followers', product: 'acme-pay', team: 'Payments support', tag: 'Lead', status: 'warn', issue: 'Access token expires in 3 days. Reconnect to keep receiving DMs.', meta: 'Token expiring' },
  { id: 'a1', type: 'whatsapp', route: 'twilio', name: '+1 415 555 0142', addr: 'Acme Store · via Twilio · Quality: High', display: 'Acme Store', product: 'acme-store', team: 'Store support', tag: 'Client', status: 'ok', meta: '6 templates' },
  { id: 'a3', type: 'whatsapp', route: 'meta', name: '+1 415 555 0178', addr: 'Acme CRM · Meta Cloud API · Quality: High', display: 'Acme CRM', product: 'acme-crm', team: 'Support', tag: 'Client', status: 'ok', meta: '2 templates' },
  { id: 'a2', type: 'whatsapp', route: 'meta', name: '+44 20 7946 0958', addr: 'Acme Pay · Meta Cloud API · Quality: Medium', display: 'Acme Pay', product: 'acme-pay', team: 'Payments support', tag: 'Client', status: 'ok', meta: '3 templates' },
  { id: 't1', type: 'telegram', name: '@AcmePayBot', addr: 't.me/AcmePayBot', product: 'acme-pay', team: 'Payments support', tag: 'Lead', status: 'ok', meta: 'Private chats' },
  { id: 'v1', type: 'viber', name: 'Acme Store', addr: 'Viber bot · viber://pa?chatURI=acmestore', product: 'acme-store', team: 'Store support', tag: 'Lead', status: 'ok', meta: 'Webhook active' },
  { id: 's1', type: 'sms', name: '+1 415 555 0199', addr: 'Twilio · US local number', product: 'acme-store', team: 'Store support', tag: 'Client', status: 'ok', meta: 'Opt-out: STOP' },
]

const TEMPLATES = [
  { id: 1, num: 'a1', name: 'order_shipped', cat: 'Utility', lang: 'English (US)', body: 'Hi {{1}}, your order {{2}} has shipped with {{3}}. Track it here: {{4}}', status: 'Approved', updated: '2 Nov' },
  { id: 2, num: 'a1', name: 'order_confirmation', cat: 'Utility', lang: 'English (US)', body: 'Thanks for your order {{1}}! We will message you when it ships.', status: 'Approved', updated: '2 Nov' },
  { id: 3, num: 'a1', name: 'follow_up_after_chat', cat: 'Utility', lang: 'English (US)', body: 'Hi {{1}}, following up on your question about {{2}}. Reply here any time.', status: 'Approved', updated: '28 Oct' },
  { id: 4, num: 'a1', name: 'abandoned_cart_reminder', cat: 'Marketing', lang: 'English (US)', body: 'You left {{1}} in your cart. Complete your order with code {{2}} for 10% off.', status: 'Pending', updated: 'Today' },
  { id: 5, num: 'a1', name: 'return_label', cat: 'Utility', lang: 'English (US)', body: 'Your return for order {{1}} is approved. Download your label: {{2}}', status: 'Approved', updated: '19 Oct' },
  { id: 6, num: 'a1', name: 'black_friday_early', cat: 'Marketing', lang: 'English (US)', body: 'Black Friday starts early for you! Shop now.', status: 'Rejected', reason: 'Missing opt-out text', updated: '14 Nov' },
  { id: 7, num: 'a2', name: 'payout_delayed', cat: 'Utility', lang: 'English (UK)', body: 'Hi {{1}}, your payout {{2}} is delayed. Our team is on it and will update you.', status: 'Approved', updated: '10 Oct' },
  { id: 8, num: 'a2', name: 'verify_login', cat: 'Authentication', lang: 'English (UK)', body: '{{1}} is your Acme Pay verification code.', status: 'Approved', updated: '10 Oct' },
  { id: 10, num: 'a3', name: 'reply_to_request', cat: 'Utility', lang: 'English (US)', body: 'Hi {{1}}, we replied to your request {{2}}. Reply here to continue.', status: 'Approved', updated: '5 Nov' },
  { id: 11, num: 'a3', name: 'trial_ending', cat: 'Marketing', lang: 'English (US)', body: 'Hi {{1}}, your Acme CRM trial ends on {{2}}. Reply here if you want help choosing a plan.', status: 'Approved', updated: '5 Nov' },
  { id: 9, num: 'a2', name: 'reply_to_request', cat: 'Utility', lang: 'English (UK)', body: 'Hi {{1}}, we replied to your request {{2}}. Reply here to continue.', status: 'Approved', updated: '22 Oct' },
]
const STATUS_TONE = { Approved: 'ok', Pending: 'warn', Rejected: 'bad' }

const ProductTag = ({ id }) => {
  const p = productById(id)
  if (!p) return null
  return <span className="row small settings-prod"><span className="settings-swatch" style={{ background: p.color }} />{p.name}</span>
}

const Alert = ({ children, action }) => (
  <div className="vela-alert vela-alert--warning settings-alert" role="status"><span className="vela-alert__icon"><CircleAlert strokeWidth={1.8} aria-hidden="true" /></span><span className="grow">{children}</span>{action}</div>
)

/* ---------------- Channel list ---------------- */
function ChannelList({ channels, onOpen }) {
  const [product, setProduct] = useState('All products')
  const [status, setStatus] = useState('all')
  const list = channels.filter((c) => (product === 'All products' || productById(c.product)?.name === product) && (status === 'all' || c.status !== 'ok'))
  return (
    <>
      <div className="row wrap settings-tight">
        <div className="settings-w180"><Select value={product} onChange={(e) => setProduct(e.target.value)} options={['All products', ...ALL_PRODUCTS.map((p) => p.name)]} /></div>
        <Segmented value={status} onChange={setStatus} items={[{ id: 'all', label: 'All' }, { id: 'warn', label: 'Needs attention' }]} />
      </div>
      {TYPES.map((t) => {
        const rows = list.filter((c) => c.type === t.id)
        if (!rows.length) return null
        return (
          <Group key={t.id} title={t.label} desc={t.desc}>
            {rows.map((c) => (
              <div key={c.id} className="settings-list-row clickable" onClick={() => onOpen(c.id)}>
                <ChannelIcon type={c.type} />
                <div className="grow">
                  <div className="ez-row-title">{c.name}</div>
                  <div className="ez-meta">{c.addr}</div>
                </div>
                <div className="settings-ch-map">
                  <ProductTag id={c.product} />
                  <span className="ez-meta">{c.team} · {c.meta}</span>
                </div>
                {c.status !== 'ok' && <Chip tone="warn">Needs attention</Chip>}
                <ChevronRight strokeWidth={1.8} className="settings-chev" aria-hidden="true" />
              </div>
            ))}
          </Group>
        )
      })}
      {list.length === 0 && <Group pad><span className="muted">No channels match these filters.</span></Group>}
    </>
  )
}

/* ---------------- Channel drawer ---------------- */
function TypeSettings({ c, onTemplates }) {
  const d = useDirty()
  const navigate = useNavigate()
  const [reveal, setReveal] = useState(false)
  if (c.type === 'web') return (
    <Group title="Widget">
      <Row label="Install and look" desc="Widget key, URL rules and greeting are set per product." auto><Button size="sm" icon={ArrowRight} onClick={() => navigate('/settings/products')}>Settings → Products</Button></Row>
      <Row label="Ask for email when offline"><Switch on onChange={d} label="Ask for email" /></Row>
    </Group>
  )
  if (c.type === 'email') return (
    <Group title="Mailbox">
      <Row label="Forward mail to" desc="Set up forwarding in your email provider." auto><KeyField value={c.fwd} /></Row>
      <Row label="Send replies as" auto>
        <span className="row small">{c.name}{c.status === 'ok' ? <Chip tone="ok"><Check strokeWidth={1.8} size={12} aria-hidden="true" />Verified</Chip> : <Chip tone="warn">Not verified</Chip>}</span>
      </Row>
      {c.status !== 'ok' && <Row label="DNS record (TXT)" stacked><KeyField value="v=spf1 include:mail.ezydesk.app ~all" /></Row>}
      <Row label="Auto-reply outside business hours"><Switch on onChange={d} label="Auto-reply" /></Row>
      <Row label="Signature"><Select defaultValue="Agent name + product" onChange={d} options={['Agent name + product', 'Product only', 'None']} /></Row>
    </Group>
  )
  if (c.type === 'facebook') return (
    <Group title="Facebook page">
      <Row label="Messenger conversations"><Switch on onChange={d} label="Messenger" /></Row>
      <Row label="Comments on posts and ads" desc="Rules are in the Social comments tab."><Switch on={c.meta.includes('comments')} onChange={d} label="Comments" /></Row>
      <Row label="Welcome message" stacked><Textarea defaultValue="Hello. Thanks for messaging us. An agent will reply shortly." onChange={d} style={{ minHeight: 56 }} /></Row>
    </Group>
  )
  if (c.type === 'instagram') return (
    <Group title="Instagram account">
      <Row label="Direct messages"><Switch on onChange={d} label="DMs" /></Row>
      <Row label="Story replies"><Switch on onChange={d} label="Story replies" /></Row>
      <Row label="Story mentions" desc="When someone mentions the account in their story."><Switch on onChange={d} label="Story mentions" /></Row>
      <Row label="Comments on posts and ads"><Switch on onChange={d} label="Comments" /></Row>
    </Group>
  )
  if (c.type === 'whatsapp') return (
    <>
      <Group title="Number">
        <Row label="Connected through" auto>
          {c.route === 'twilio'
            ? <span className="row small">Twilio<span className="muted mono">AC••••••3f9e</span><Chip tone="ok">Connected</Chip></span>
            : <span className="row small">Meta WhatsApp Cloud API<Chip tone="ok">Connected</Chip></span>}
        </Row>
        <Row label="Display name" auto><span className="row small">{c.display}<Chip tone="ok">Approved</Chip></span></Row>
        <Row label="Quality rating" auto><Chip tone={c.addr.includes('High') ? 'ok' : 'warn'}>{c.addr.includes('High') ? 'High' : 'Medium'}</Chip></Row>
        <Row label="24-hour reply window" desc="After 24 h without a customer message, agents can only send approved templates." auto><span className="small muted">Always on</span></Row>
        <Row label="Message templates" auto><Button size="sm" onClick={onTemplates}>View templates</Button></Row>
      </Group>
      <Group title="Business profile" desc="Shown to customers in WhatsApp." pad>
        <div className="stack">
          <Field label="About"><Input defaultValue={`Official ${c.display} support. We reply 9:00–22:00.`} onChange={d} /></Field>
          <div className="grid g2">
            <Field label="Category"><Select defaultValue={c.display === 'Acme Store' ? 'Shopping & retail' : 'Finance'} onChange={d} options={['Shopping & retail', 'Finance', 'Professional services', 'Other']} /></Field>
            <Field label="Website"><Input defaultValue={c.display === 'Acme Store' ? 'https://shop.acme.com' : 'https://acmepay.io'} onChange={d} /></Field>
          </div>
          <div className="grid g2">
            <Field label="Email"><Input defaultValue={c.display === 'Acme Store' ? 'orders@shop.acme.com' : 'help@acmepay.io'} onChange={d} /></Field>
            <Field label="Address"><Input defaultValue="500 Market St, San Francisco" onChange={d} /></Field>
          </div>
        </div>
      </Group>
    </>
  )
  if (c.type === 'telegram') return (
    <Group title="Bot">
      <Row label="Bot token" auto>
        <span className="settings-key"><code>{reveal ? '7731904826:AAF3kq_Zm2xY8pLr0vN6' : '7731904826:' + '•'.repeat(14)}</code>
          <Button size="sm" variant="ghost" iconOnly icon={reveal ? EyeOff : Eye} aria-label="Show token" onClick={() => setReveal(!reveal)} /></span>
      </Row>
      <Row label="Reply to /start with" stacked><Textarea defaultValue="Hello. This is Acme Pay support. Tell us what you need help with." onChange={d} style={{ minHeight: 56 }} /></Row>
    </Group>
  )
  if (c.type === 'viber') return (
    <Group title="Viber bot">
      <Row label="Bot name"><Input defaultValue={c.name} onChange={d} /></Row>
      <Row label="Authentication token" auto>
        <span className="settings-key"><code>{reveal ? '4f1c2a9e7b3d8e05-91a4c6f02be7d318' : '4f1c2a9e' + '•'.repeat(18)}</code>
          <Button size="sm" variant="ghost" iconOnly icon={reveal ? EyeOff : Eye} aria-label="Show token" onClick={() => setReveal(!reveal)} /></span>
      </Row>
      <Row label="Webhook" desc="Set by EzyDesk when the bot was connected." auto><span className="row small"><span className="ez-meta">Last event <span className="ez-mono">5 min</span> ago</span><Chip tone="ok">Active</Chip></span></Row>
      <Row label="Welcome message" desc="Shown when a customer opens the chat, before they write." stacked><Textarea defaultValue="Hello. This is Acme Store. Ask about an order, delivery or returns." onChange={d} style={{ minHeight: 56 }} /></Row>
    </Group>
  )
  return (
    <Group title="SMS number">
      <Row label="Provider" auto><span className="row small">Twilio<Chip tone="ok">Connected</Chip></span></Row>
      <Row label="Opt-out keywords" desc="Contacts who reply with these are unsubscribed." auto><span className="row settings-kws"><kbd>STOP</kbd><kbd>UNSUBSCRIBE</kbd></span></Row>
      <Row label="Add opt-out note to first message"><Switch on onChange={d} label="Opt-out note" /></Row>
    </Group>
  )
}

function ChannelDrawer({ c, onClose, onSave, onRemove, onTemplates, onFix }) {
  const navigate = useNavigate()
  const [product, setProduct] = useState(productById(c.product)?.name)
  const [team, setTeam] = useState(c.team)
  const teams = useTeamNames()
  const [confirm, setConfirm] = useState(false)
  const t = typeOf(c.type)
  return (
    <Drawer open onClose={onClose} title={t.label}
      footer={<>
        {c.type !== 'web' && <Button variant="ghost" className="danger" onClick={() => setConfirm(true)}>Disconnect</Button>}
        <div className="grow" />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={() => onSave({ ...c, product: ALL_PRODUCTS.find((p) => p.name === product).id, team })}>Save</Button>
      </>}>
      <div className="settings-stack settings-drawer">
        <div className="row">
          <ChannelIcon type={c.type} size={40} />
          <div className="grow" style={{ minWidth: 0 }}><div className="ez-section-title truncate">{c.name}</div><div className="ez-meta">{c.addr}</div></div>
          {c.status !== 'ok' && <Chip tone="warn">Needs attention</Chip>}
        </div>
        {c.issue && <Alert action={<Button size="sm" onClick={() => onFix(c.id)}>{c.type === 'email' ? 'Check again' : 'Reconnect'}</Button>}>{c.issue}</Alert>}
        <Group title="Routing" desc="Messages land in this product’s inbox and go to this team."
          actions={<Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate(inboxFor(ALL_PRODUCTS.find((p) => p.name === product).id))}>Open inbox</Button>}>
          <Row label="Product"><Select value={product} onChange={(e) => setProduct(e.target.value)} options={ALL_PRODUCTS.map((p) => p.name)} /></Row>
          <Row label="Team"><Select value={team} onChange={(e) => setTeam(e.target.value)} options={teams} /></Row>
        </Group>
        <Group title="Identity tags" desc="Tag rules from Settings → Identity tags still apply. These are the fallbacks for this channel.">
          <Row label="Match existing contacts by" auto><span className="small">{c.type === 'email' ? 'Email' : ['whatsapp', 'sms'].includes(c.type) ? 'Phone number' : c.type === 'web' ? 'Identify call, email' : 'Linked handle, email'}</span></Row>
          <Row label="New contacts get"><Select defaultValue={c.tag} options={TAG_LABELS} /></Row>
          <Row label="Use product status when matched" desc="e.g. a paying store customer is tagged Client."><Switch on label="Use product status" /></Row>
        </Group>
        <TypeSettings c={c} onTemplates={onTemplates} />
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title={`Disconnect ${c.name}?`} width={420}
        footer={<><Button onClick={() => setConfirm(false)}>Cancel</Button><Button variant="primary" onClick={() => onRemove(c.id)}>Disconnect</Button></>}>
        <p className="muted">New messages from this channel will stop arriving. Past conversations stay in the inbox.</p>
      </Modal>
    </Drawer>
  )
}

/* ---------------- Add channel ---------------- */
const CONNECT = {
  email: { steps: ['Enter the support address you use today.', 'Forward its mail to the EzyDesk address we give you.', 'Add one DNS record so replies go out from your address.'], field: ['Support email address', 'support@yourproduct.com'] },
  facebook: { steps: ['Log in with Facebook as a page admin.', 'Pick the pages to connect.', 'Allow messages and comments access.'], pick: ['Acme Store', 'Acme CRM', 'Acme Pay', 'Acme Careers'] },
  instagram: { steps: ['Log in with Facebook (Instagram business accounts are linked to a page).', 'Pick the accounts to connect.', 'Turn on “Allow access to messages” in the Instagram app.'], pick: ['@acme.store', '@acmepay', '@acmecrm'] },
  whatsapp: { steps: ['Log in with Facebook and pick your WhatsApp Business account.', 'Add a number and verify it by SMS or call.', 'Set a display name. Meta reviews it, usually within a day.'], field: ['Phone number', '+1 415 555 0100'] },
  'whatsapp-twilio': { steps: ['Copy the Account SID and Auth Token from your Twilio Console.', 'Pick a WhatsApp sender that Twilio has already approved.', 'We set the incoming webhook on that sender for you.'],
    fields: [['sid', 'Account SID', 'AC...'], ['token', 'Auth Token', '32 characters', 'password'], ['sender', 'WhatsApp sender number', '+1 415 555 0100']] },
  telegram: { steps: ['Open @BotFather in Telegram and send /newbot.', 'Copy the bot token it gives you.', 'Paste it here.'], field: ['Bot token', '123456789:AA...'] },
  viber: { steps: ['Create a bot account in the Viber Admin Panel.', 'Copy its authentication token.', 'Paste it here. We set the webhook for you.'],
    fields: [['name', 'Bot name', 'Acme Support'], ['token', 'Authentication token', '4f1c2a9e7b3d8e05-...', 'password']] },
  sms: { steps: ['Connect Twilio in Integrations.', 'Pick a Twilio number that can send and receive SMS.', 'We set the incoming webhook for you.'], pickOne: ['+1 415 555 0199 (in use)', '+1 628 555 0137', '+1 628 555 0181'] },
}

const WA_ROUTES = [
  { id: 'meta', label: 'Meta (WhatsApp Cloud API)', desc: 'Embedded signup with Facebook. Meta bills conversations to your WhatsApp Business account.' },
  { id: 'twilio', label: 'Twilio', desc: 'Use your Twilio account: Account SID, Auth Token and an approved sender number.' },
]

function AddChannel({ onClose, onAdd }) {
  const [step, setStep] = useState(0)
  const [type, setType] = useState(null)
  const [value, setValue] = useState('')
  const [picked, setPicked] = useState([])
  const [authed, setAuthed] = useState(false)
  const [product, setProduct] = useState(ALL_PRODUCTS[0].name)
  const [team, setTeam] = useState(TEAMS[0])
  const teams = useTeamNames()
  const [tag, setTag] = useState('Lead')
  const [route, setRoute] = useState(null) // WhatsApp only: 'meta' | 'twilio'
  const [vals, setVals] = useState({})
  const cfg = (type === 'whatsapp' && route === 'twilio' ? CONNECT['whatsapp-twilio'] : CONNECT[type]) ?? {}
  const needsRoute = type === 'whatsapp' && !route
  const ready = needsRoute ? false : cfg.fields ? cfg.fields.every(([k]) => vals[k]?.trim()) : cfg.field ? value.trim() : cfg.pick ? authed && picked.length : cfg.pickOne ? value : false
  const finish = () => {
    const names = cfg.pick ? picked : cfg.fields ? [(type === 'viber' ? vals.name : vals.sender).trim()] : [cfg.pickOne ? value.replace(' (in use)', '') : value.trim()]
    const pid = ALL_PRODUCTS.find((p) => p.name === product).id
    const twilio = type === 'whatsapp' && route === 'twilio'
    const review = type === 'whatsapp' && !twilio
    onAdd(names.map((n, i) => ({ id: `${type}-${Date.now()}-${i}`, type, route: type === 'whatsapp' ? route : undefined, name: n, addr: type === 'email' ? 'Waiting for first forwarded email' : twilio ? `${product} · via Twilio · Connected just now` : review ? `${product} · Meta Cloud API · Connected just now` : 'Connected just now', fwd: 'new-' + Math.random().toString(36).slice(2, 6) + '@in.ezydesk.app', display: product, product: pid, team, tag, status: type === 'email' || review ? 'warn' : 'ok', issue: type === 'email' ? 'Send-as not verified yet. Add the DNS record to reply from your address.' : review ? 'Display name is in review with Meta.' : undefined, meta: type === 'viber' ? 'Webhook active' : 'New' })))
  }
  const title = step === 0 ? 'Add channel' : step === 2 ? 'Map to a product' : type === 'whatsapp' && route ? `Connect WhatsApp via ${route === 'twilio' ? 'Twilio' : 'Meta'}` : `Connect ${typeOf(type).label}`
  return (
    <Modal open onClose={onClose} width={560} title={title}
      footer={<>
        {step > 0 && <Button onClick={() => (step === 1 && type === 'whatsapp' && route ? setRoute(null) : setStep(step - 1))} style={{ marginRight: 'auto' }}>Back</Button>}
        <Button onClick={onClose}>Cancel</Button>
        {step === 1 && <Button variant="primary" disabled={!ready} onClick={() => setStep(2)}>Continue</Button>}
        {step === 2 && <Button variant="primary" onClick={finish}>Add channel</Button>}
      </>}>
      <div className="settings-steps"><span className="on" /><span className={step >= 1 ? 'on' : ''} /><span className={step >= 2 ? 'on' : ''} /></div>
      {step === 0 && (
        <div className="settings-typegrid">
          {TYPES.filter((t) => t.id !== 'web').map((t) => (
            <button key={t.id} onClick={() => { setType(t.id); setValue(''); setPicked([]); setAuthed(false); setRoute(null); setVals({}); setStep(1) }}>
              <ChannelIcon type={t.id} size={32} />
              <span className="grow"><b>{t.label}</b><span className="muted xs">{t.desc}</span></span>
            </button>
          ))}
          <div className="muted xs" style={{ gridColumn: '1 / -1' }}>Website chat is added per product in Settings → Products.</div>
        </div>
      )}
      {step === 1 && needsRoute && (
        <div className="settings-typegrid">
          {WA_ROUTES.map((r) => (
            <button key={r.id} onClick={() => { setRoute(r.id); setValue(''); setVals({}) }}>
              <ChannelIcon type="whatsapp" size={32} />
              <span className="grow"><b>{r.label}</b><span className="muted xs">{r.desc}</span></span>
            </button>
          ))}
          <div className="muted xs" style={{ gridColumn: '1 / -1' }}>Both routes work the same in the inbox: 24-hour window, templates and the business profile.</div>
        </div>
      )}
      {step === 1 && !needsRoute && (
        <div className="stack">
          <div className="vela-card">
            {cfg.steps.map((s, i) => <div key={s} className="settings-step"><span className="settings-step-n ez-mono">{i + 1}</span><span className="small">{s}</span></div>)}
          </div>
          {cfg.field && <Field label={cfg.field[0]}><Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={cfg.field[1]} className="mono" autoFocus /></Field>}
          {cfg.fields?.map(([k, label, ph, kind], i) => (
            <Field key={k} label={label}><Input type={kind ?? 'text'} value={vals[k] ?? ''} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} placeholder={ph} className={k === 'name' ? undefined : 'mono'} autoFocus={i === 0} /></Field>
          ))}
          {cfg.pick && !authed && <div><Button variant="primary" onClick={() => setAuthed(true)}>Continue with Facebook</Button></div>}
          {cfg.pick && authed && (
            <Field label={type === 'facebook' ? 'Pages' : 'Accounts'}>
              <div className="vela-card">
                {cfg.pick.map((n) => (
                  <label key={n} className="settings-list-row clickable">
                    <Checkbox checked={picked.includes(n)} label={n} onChange={(v) => setPicked(v ? [...picked, n] : picked.filter((x) => x !== n))} />
                    <span className="grow">{n}</span><span className="ez-meta">{n === 'Acme Store' || n === '@acme.store' || n === 'Acme CRM' ? 'Already connected' : ''}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}
          {cfg.pickOne && <Field label="Twilio number"><Select value={value || ''} onChange={(e) => setValue(e.target.value)} options={['', ...cfg.pickOne]} /></Field>}
        </div>
      )}
      {step === 2 && (
        <div className="stack">
          <p className="muted small">Every message from this channel lands in the product’s inbox with a {typeOf(type).label} icon. A customer who also chats or emails stays one contact.</p>
          <Field label="Product"><Select value={product} onChange={(e) => setProduct(e.target.value)} options={ALL_PRODUCTS.map((p) => p.name)} /></Field>
          <div className="grid g2">
            <Field label="Team"><Select value={team} onChange={(e) => setTeam(e.target.value)} options={teams} /></Field>
            <Field label="New contacts get tag"><Select value={tag} onChange={(e) => setTag(e.target.value)} options={TAG_LABELS} /></Field>
          </div>
        </div>
      )}
    </Modal>
  )
}

/* ---------------- Social comments ---------------- */
function SocialComments({ channels }) {
  const d = useDirty()
  const [words, setWords] = useState(['scam', 'free followers', 'dm me', 'crypto'])
  const [word, setWord] = useState('')
  const social = channels.filter((c) => c.type === 'facebook' || c.type === 'instagram')
  return (
    <>
      <Group title="Pages and accounts" desc="Comments arrive as their own items in the product’s inbox, with the post or ad they belong to.">
        {social.map((c) => (
          <div key={c.id} className="settings-list-row">
            <ChannelIcon type={c.type} size={28} />
            <div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title">{c.name}</div><div className="muted xs"><ProductTag id={c.product} /></div></div>
            <div className="settings-w150"><Select defaultValue="Posts and ads" onChange={d} options={['Posts and ads', 'Posts only', 'Ads only']} /></div>
            <Switch on={c.id !== 'f2'} onChange={d} label={`Comments from ${c.name}`} />
          </div>
        ))}
      </Group>
      <Group title="Auto-hide" desc="Hidden comments are not visible to the public. They still arrive in the inbox, marked Hidden.">
        <Row label="Comments with links"><Switch on onChange={d} label="Hide links" /></Row>
        <Row label="Likely spam" desc="Detected by AI. Repeated text, bot accounts, scam patterns."><Switch on onChange={d} label="Hide spam" /></Row>
        <Row label="Profanity"><Switch onChange={d} label="Hide profanity" /></Row>
        <Row label="Comments with these keywords" stacked>
          <div className="row wrap settings-kws">
            {words.map((w) => (
              <span key={w} className="vela-tag">{w}<button type="button" className="vela-tag__close" aria-label={`Remove ${w}`} onClick={() => { d(); setWords(words.filter((x) => x !== w)) }}><X strokeWidth={1.8} aria-hidden="true" /></button></span>
            ))}
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (word.trim() && !words.includes(word.trim())) { d(); setWords([...words, word.trim()]) } setWord('') }}>
              <Input value={word} onChange={(e) => setWord(e.target.value)} placeholder="Add keyword" className="settings-kw-input" />
            </form>
          </div>
        </Row>
      </Group>
      <Group title="Replies">
        <Row label="Default reply" desc="Agents can still pick per comment."><Select defaultValue="Reply publicly" onChange={d} options={['Reply publicly', 'Reply privately (moves to DM)']} /></Row>
        <Row label="Like a comment when an agent replies"><Switch on onChange={d} label="Auto-like" /></Row>
        <Row label="Close comment items after reply"><Switch on onChange={d} label="Auto-close" /></Row>
      </Group>
    </>
  )
}

/* ---------------- WhatsApp templates ---------------- */
function Templates({ channels }) {
  const nums = channels.filter((c) => c.type === 'whatsapp')
  const [num, setNum] = useState(nums[0]?.id)
  const [list, setList] = useState(TEMPLATES)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState({ name: '', cat: 'Utility', lang: 'English (US)', body: '' })
  const rows = list.filter((t) => t.num === num)
  const submit = () => { setList([{ id: Date.now(), num, ...draft, status: 'Pending', updated: 'Today' }, ...list]); setAdding(false); setDraft({ name: '', cat: 'Utility', lang: 'English (US)', body: '' }); toast('Template sent to Meta for review') }
  if (!nums.length) return <Group pad><span className="muted">Connect a WhatsApp number to manage templates.</span></Group>
  return (
    <>
      <Group title="Message templates" desc="Outside the 24-hour reply window, only approved templates can be sent. Meta reviews each template."
        actions={<><div className="settings-w210"><Select value={nums.find((n) => n.id === num)?.name} onChange={(e) => setNum(nums.find((n) => n.name === e.target.value).id)} options={nums.map((n) => n.name)} /></div><Button size="sm" icon={Plus} onClick={() => setAdding(true)}>New template</Button></>}>
        <div className="ez-table-scroll">
          <table className="ez-table settings-table">
            <thead><tr><th>Name</th><th>Category</th><th>Body</th><th>Status</th><th style={{ textAlign: 'right' }}>Updated</th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td><span className="mono">{t.name}</span><div className="ez-meta">{t.lang}</div></td>
                  <td className="muted">{t.cat}</td>
                  <td className="muted settings-body-cell"><div className="truncate">{t.body}</div></td>
                  <td><Chip tone={STATUS_TONE[t.status]}>{t.status}</Chip>{t.reason && <div className="ez-meta">{t.reason}</div>}</td>
                  <td className="ez-num">{t.updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Group>
      <Modal open={adding} onClose={() => setAdding(false)} title="New template" width={500}
        footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" disabled={!draft.name || !draft.body} onClick={submit}>Submit for review</Button></>}>
        <div className="stack">
          <Field label="Name" hint="Lowercase letters, numbers and underscores."><Input className="mono" value={draft.name} placeholder="delivery_update" onChange={(e) => setDraft({ ...draft, name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })} /></Field>
          <div className="grid g2">
            <Field label="Category"><Select value={draft.cat} onChange={(e) => setDraft({ ...draft, cat: e.target.value })} options={['Utility', 'Marketing', 'Authentication']} /></Field>
            <Field label="Language"><Select value={draft.lang} onChange={(e) => setDraft({ ...draft, lang: e.target.value })} options={['English (US)', 'English (UK)', 'Spanish', 'German']} /></Field>
          </div>
          <Field label="Body" hint="Use {{1}}, {{2}} for values filled in when sending."><Textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Hi {{1}}, your order {{2}} is out for delivery." style={{ minHeight: 90 }} /></Field>
        </div>
      </Modal>
    </>
  )
}

/* ---------------- Page ---------------- */
export function Channels() {
  const [channels, setChannels] = useState(CHANNELS)
  const [tab, setTab] = useState('channels')
  const [open, setOpen] = useState(null)
  const [adding, setAdding] = useState(false)
  const c = channels.find((x) => x.id === open)
  return (
    <>
      <SettingsPage wide title="Channels" subtitle="Where customers can reach you. Every channel lands in the same inbox, under its product."
        actions={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add channel</Button>}>
        <div className="settings-tight">
          <Tabs value={tab} onChange={setTab} items={[{ id: 'channels', label: 'Channels' }, { id: 'comments', label: 'Social comments' }, { id: 'templates', label: 'WhatsApp templates' }]} />
        </div>
        {tab === 'channels' && <ChannelList channels={channels} onOpen={setOpen} />}
        {tab === 'comments' && <SocialComments channels={channels} />}
        {tab === 'templates' && <Templates channels={channels} />}
      </SettingsPage>
      {c && <ChannelDrawer key={c.id} c={c} onClose={() => setOpen(null)}
        onSave={(n) => { setChannels(channels.map((x) => (x.id === n.id ? n : x))); setOpen(null); toast(`${n.name} saved`) }}
        onRemove={(id) => { toast(`${c.name} disconnected`); setChannels(channels.filter((x) => x.id !== id)); setOpen(null) }}
        onFix={(id) => { setChannels(channels.map((x) => (x.id === id ? { ...x, status: 'ok', issue: undefined, meta: x.type === 'email' ? 'Send-as verified' : 'Reconnected just now' } : x))); toast(c.type === 'email' ? 'DNS record found. Replies now go out from your address.' : `${c.name} reconnected`) }}
        onTemplates={() => { setOpen(null); setTab('templates') }} />}
      {adding && <AddChannel onClose={() => setAdding(false)} onAdd={(list) => { setChannels([...channels, ...list]); setAdding(false); setTab('channels'); toast(`${list.length === 1 ? list[0].name : `${list.length} channels`} added`) }} />}
    </>
  )
}
