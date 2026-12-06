// Channels: connected channels by type (chat, email, social, WhatsApp via Meta or Twilio, Telegram, Viber, SMS, Discord),
// channel drawer, add-channel flow, social comment settings, WhatsApp message templates.
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, ChevronRight, CircleAlert, MessageCircle, Mail, Smartphone, Eye, EyeOff, Check, ArrowRight, Pencil, Trash2 } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Modal, Drawer, Field, Textarea, Checkbox, Confirm } from '../../components/ui'
import { SettingsPage, Group, Row, KeyField, RowButton, useDraft, useDirty, formStore, fields } from './kit'
import { productById, useProducts, useTeamNames, useTagLabels } from './catalog'
import { findSection, findPage } from '../../nav'
import { toast, toastUndo, useStore } from './toast'
import { appsStore } from '../integrations/store'
import { channelsStore, templatesStore, CHANNEL_APP } from './stores'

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
  { id: 'discord', label: 'Discord', desc: 'Forum posts become conversations. A ticket emoji opens one in normal channels.', abbr: 'DC' },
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

/* A channel whose type is also an Integrations app (Instagram, WhatsApp, Telegram…) follows that app:
 * disconnected there = disconnected here, and a token warning is the same warning in both places. */
const appOf = (apps, c) => { const id = CHANNEL_APP[c.type]; return id ? apps.find((a) => a.id === id) : null }
const stateOf = (apps, c) => {
  const app = appOf(apps, c)
  if (app && !app.connected) return 'off'
  if (c.appIssue) return app?.connected?.status === 'ok' ? 'ok' : 'warn'
  return c.status
}
const connectApp = (id, account) => appsStore.set((as) => as.map((a) => (a.id === id ? { ...a, connected: a.connected ? { ...a.connected, status: 'ok', issue: undefined, last: 'Just now' } : { account, by: 'Rafi Hasan', since: '17 Nov', last: 'Just now', used: ['Inbox', 'Channels'], status: 'ok' } } : a)))
const StateChip = ({ state }) => (state === 'off' ? <Chip tone="bad">Disconnected</Chip> : state !== 'ok' ? <Chip tone="warn">Needs attention</Chip> : null)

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
function ChannelList({ channels, apps, onOpen, type, setType }) {
  const products = useProducts()
  const [product, setProduct] = useState('All products')
  const [status, setStatus] = useState('all')
  const [templates] = useStore(templatesStore)
  const list = channels.filter((c) => (product === 'All products' || productById(c.product)?.name === product) && (status === 'all' || stateOf(apps, c) !== 'ok') && (!type || c.type === type))
  return (
    <>
      <div className="row wrap settings-tight">
        <div className="settings-w180"><Select value={product} onChange={(e) => setProduct(e.target.value)} options={['All products', ...products.map((p) => p.name)]} aria-label="Product" /></div>
        <div className="settings-w180"><Select value={type ? typeOf(type).label : 'All channel types'} onChange={(e) => setType(TYPES.find((t) => t.label === e.target.value)?.id ?? null)} options={['All channel types', ...TYPES.map((t) => t.label)]} aria-label="Channel type" /></div>
        <Segmented value={status} onChange={setStatus} items={[{ id: 'all', label: 'All' }, { id: 'warn', label: 'Needs attention' }]} />
      </div>
      {TYPES.map((t) => {
        const rows = list.filter((c) => c.type === t.id)
        if (!rows.length) return null
        return (
          <Group key={t.id} title={t.label} desc={t.desc}>
            {rows.map((c) => (
              <RowButton key={c.id} onClick={() => onOpen(c.id)}>
                <ChannelIcon type={c.type} />
                <div className="grow">
                  <div className="ez-row-title">{c.name}</div>
                  <div className="ez-meta">{c.addr}</div>
                </div>
                <div className="settings-ch-map">
                  <ProductTag id={c.product} />
                  <span className="ez-meta">{c.team} · {c.type === 'whatsapp' ? `${templates.filter((t) => t.num === c.id).length} templates` : c.meta}</span>
                </div>
                <StateChip state={stateOf(apps, c)} />
                <ChevronRight strokeWidth={1.8} className="settings-chev" aria-hidden="true" />
              </RowButton>
            ))}
          </Group>
        )
      })}
      {list.length === 0 && <Group pad><span className="muted">No channels match these filters.</span></Group>}
    </>
  )
}

/* ---------------- Channel drawer ---------------- */
function TypeSettings({ c, o, setO, onTemplates }) {
  const navigate = useNavigate()
  const [reveal, setReveal] = useState(false)
  const sw = (k, def = true) => ({ on: o(k, def), onChange: (v) => setO(k, v) })
  const txt = (k, def = '') => ({ value: o(k, def), onChange: (e) => setO(k, e.target.value) })
  if (c.type === 'web') return (
    <Group title="Widget">
      <Row label="Install and look" desc="Widget key, URL rules and greeting are set per product." auto><Button size="sm" icon={ArrowRight} onClick={() => navigate(`/settings/products?product=${c.product}`)}>Open product</Button></Row>
      <Row label="Ask for email when offline"><Switch {...sw('askEmail')} label="Ask for email" /></Row>
    </Group>
  )
  if (c.type === 'email') return (
    <Group title="Mailbox">
      <Row label="Forward mail to" desc="Set up forwarding in your email provider." auto><KeyField value={c.fwd} /></Row>
      <Row label="Send replies as" auto>
        <span className="row small">{c.name}{c.status === 'ok' ? <Chip tone="ok"><Check strokeWidth={1.8} size={12} aria-hidden="true" />Verified</Chip> : <Chip tone="warn">Not verified</Chip>}</span>
      </Row>
      {c.status !== 'ok' && (
        <>
          <Row label="SPF record (TXT)" stacked><KeyField value="v=spf1 include:mail.ezydesk.app ~all" /></Row>
          <Row label="DKIM record (CNAME)" desc="Host: ezy._domainkey" stacked><KeyField value="ezy.dkim.mail.ezydesk.app" /></Row>
        </>
      )}
      <Row label="Auto-reply outside business hours"><Switch {...sw('autoReply')} label="Auto-reply" /></Row>
      <Row label="Signature"><Select {...txt('signature', 'Agent name + product')} options={['Agent name + product', 'Product only', 'None']} /></Row>
    </Group>
  )
  if (c.type === 'facebook') return (
    <Group title="Facebook page">
      <Row label="Messenger conversations"><Switch {...sw('messenger')} label="Messenger" /></Row>
      <Row label="Comments on posts and ads" desc="Also on the Social comments tab."><Switch on={!!c.comments} onChange={(v) => setO('__comments', v)} label="Comments" /></Row>
      <Row label="Welcome message" stacked><Textarea {...txt('welcome', 'Hello. Thanks for messaging us. An agent will reply shortly.')} style={{ minHeight: 56 }} /></Row>
    </Group>
  )
  if (c.type === 'instagram') return (
    <Group title="Instagram account">
      <Row label="Direct messages"><Switch {...sw('dms')} label="DMs" /></Row>
      <Row label="Story replies"><Switch {...sw('storyReplies')} label="Story replies" /></Row>
      <Row label="Story mentions" desc="When someone mentions the account in their story."><Switch {...sw('storyMentions')} label="Story mentions" /></Row>
      <Row label="Comments on posts and ads" desc="Also on the Social comments tab."><Switch on={!!c.comments} onChange={(v) => setO('__comments', v)} label="Comments" /></Row>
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
        <Row label="Display name" auto><span className="row small">{c.display}{c.status === 'ok' ? <Chip tone="ok">Approved</Chip> : <Chip tone="warn">In review</Chip>}</span></Row>
        <Row label="Quality rating" auto><Chip tone={c.addr.includes('Medium') ? 'warn' : 'ok'}>{c.addr.includes('Medium') ? 'Medium' : 'High'}</Chip></Row>
        <Row label="24-hour reply window" desc="After 24 h without a customer message, agents can only send approved templates." auto><span className="small muted">Always on</span></Row>
        <Row label="Message templates" auto><Button size="sm" onClick={onTemplates}>View templates</Button></Row>
      </Group>
      <Group title="Business profile" desc="Shown to customers in WhatsApp." pad>
        <div className="stack">
          <Field label="About"><Input {...txt('about', `Official ${c.display} support. We reply 9:00–22:00.`)} /></Field>
          <div className="grid g2">
            <Field label="Category"><Select {...txt('category', c.display === 'Acme Store' ? 'Shopping & retail' : c.display === 'Acme Pay' ? 'Finance' : 'Professional services')} options={['Shopping & retail', 'Finance', 'Professional services', 'Other']} /></Field>
            <Field label="Website"><Input {...txt('website', `https://${productById(c.product)?.domain ?? 'acme.com'}`)} /></Field>
          </div>
          <div className="grid g2">
            <Field label="Email"><Input {...txt('email', c.display === 'Acme Store' ? 'orders@shop.acme.com' : c.display === 'Acme Pay' ? 'help@acmepay.io' : 'support@acmecrm.com')} /></Field>
            <Field label="Address"><Input {...txt('address', '500 Market St, San Francisco')} /></Field>
          </div>
        </div>
      </Group>
    </>
  )
  if (c.type === 'telegram') return (
    <Group title="Bot">
      <Row label="Bot token" auto>
        <span className="settings-key"><code>{reveal ? '7731904826:AAF3kq_Zm2xY8pLr0vN6' : '7731904826:' + '•'.repeat(14)}</code>
          <Button size="sm" variant="ghost" iconOnly icon={reveal ? EyeOff : Eye} aria-label={reveal ? 'Hide token' : 'Show token'} onClick={() => setReveal(!reveal)} /></span>
      </Row>
      <Row label="Reply to /start with" stacked><Textarea {...txt('start', `Hello. This is ${productById(c.product)?.name ?? 'Acme'} support. Tell us what you need help with.`)} style={{ minHeight: 56 }} /></Row>
    </Group>
  )
  if (c.type === 'viber') return (
    <Group title="Viber bot">
      <Row label="Authentication token" auto>
        <span className="settings-key"><code>{reveal ? '4f1c2a9e7b3d8e05-91a4c6f02be7d318' : '4f1c2a9e' + '•'.repeat(18)}</code>
          <Button size="sm" variant="ghost" iconOnly icon={reveal ? EyeOff : Eye} aria-label={reveal ? 'Hide token' : 'Show token'} onClick={() => setReveal(!reveal)} /></span>
      </Row>
      <Row label="Webhook" desc="Set by EzyDesk when the bot was connected." auto><span className="row small"><span className="ez-meta">Last event <span className="ez-mono">5 min</span> ago</span><Chip tone="ok">Active</Chip></span></Row>
      <Row label="Welcome message" desc="Shown when a customer opens the chat, before they write." stacked><Textarea {...txt('welcome', 'Hello. This is Acme Store. Ask about an order, delivery or returns.')} style={{ minHeight: 56 }} /></Row>
    </Group>
  )
  if (c.type === 'discord') return <DiscordSettings c={c} />
  return (
    <Group title="SMS number">
      <Row label="Provider" auto><span className="row small">Twilio<Chip tone="ok">Connected</Chip></span></Row>
      <Row label="Opt-out keywords" desc="Contacts who reply with these are unsubscribed." auto><span className="row settings-kws"><kbd>STOP</kbd><kbd>UNSUBSCRIBE</kbd></span></Row>
      <Row label="Add opt-out note to first message"><Switch {...sw('optOutNote')} label="Opt-out note" /></Row>
    </Group>
  )
}

const DISCORD_FORUMS = ['#help', '#bugs-and-questions', '#feature-ideas']
const DISCORD_TEXT = ['#general', '#api', '#showcase', '#off-topic']

function DiscordSettings({ c }) {
  const d = useDirty()
  const navigate = useNavigate()
  const [emoji, setEmoji] = useState(true)
  const [watch, setWatch] = useState(['#general', '#api'])
  return (
    <>
      <Group title="Forum channel" desc="Each post in this forum becomes a conversation. A reply from EzyDesk appears in the same Discord thread.">
        <Row label="Server" auto><span className="row small">{c.name}<Chip tone="ok">Bot connected</Chip></span></Row>
        <Row label="Forum channel"><Select defaultValue={c.forum ?? DISCORD_FORUMS[0]} onChange={d} options={DISCORD_FORUMS} /></Row>
        <Row label="Replies post as" desc="The agent's name and photo show on each reply."><Select defaultValue="Agent name" onChange={d} options={['Agent name', 'Product name']} /></Row>
        <Row label="Mark the post solved when resolved" desc="Adds the forum's Solved tag and closes the thread."><Switch on onChange={d} label="Mark the post solved when resolved" /></Row>
      </Group>
      <Group title="Normal channels" desc="A ticket emoji on a message opens a conversation and starts a thread on that message.">
        <Row label="Open a conversation with a ticket emoji"><Switch on={emoji} onChange={(v) => { d(); setEmoji(v) }} label="Open a conversation with a ticket emoji" /></Row>
        {emoji && (
          <>
            <Row label="Who can add it"><Select defaultValue="Team members only" onChange={d} options={['Team members only', 'Team members and the author']} /></Row>
            <Row label="Channels to watch" stacked>
              <div className="row wrap settings-kws">
                {DISCORD_TEXT.map((n) => (
                  <label key={n} className="row small" style={{ gap: 'var(--space-1-5)' }}>
                    <Checkbox checked={watch.includes(n)} label={n} onChange={(v) => { d(); setWatch(v ? [...watch, n] : watch.filter((x) => x !== n)) }} />{n}
                  </label>
                ))}
              </div>
            </Row>
          </>
        )}
      </Group>
      <Group title="Bot">
        <Row label="Alerts and incident updates" desc="Channels for automations and incidents are set on the Discord app." auto><Button size="sm" icon={ArrowRight} onClick={() => navigate('/integrations/connected')}>Integrations</Button></Row>
      </Group>
    </>
  )
}

function ChannelDrawer({ c, state, app, onClose, onSave, onRemove, onTemplates, onFix, onReconnect }) {
  const navigate = useNavigate()
  const products = useProducts()
  const teams = useTeamNames()
  const tags = useTagLabels()
  const [ch, setCh] = useState(c)
  const [confirm, setConfirm] = useState(false)
  const set = (p) => setCh((x) => ({ ...x, ...p }))
  const o = (k, def) => ch.opts?.[k] ?? def
  const setO = (k, v) => (k === '__comments' ? set({ comments: v }) : set({ opts: { ...ch.opts, [k]: v } }))
  const t = typeOf(c.type)
  const dirty = ch !== c
  return (
    <Drawer open onClose={onClose} title={t.label}
      footer={<>
        {c.type !== 'web' && <Button variant="ghost" className="danger" onClick={() => setConfirm(true)}>Disconnect</Button>}
        <div className="grow" />
        <Button onClick={onClose}>{dirty ? 'Cancel' : 'Close'}</Button>
        <Button variant="primary" disabled={!dirty} onClick={() => onSave(ch)}>Save channel</Button>
      </>}>
      <div className="settings-stack settings-drawer">
        <div className="row">
          <ChannelIcon type={c.type} size={40} />
          <div className="grow" style={{ minWidth: 0 }}><div className="ez-section-title truncate">{c.name}</div><div className="ez-meta">{c.addr}</div></div>
          <StateChip state={state} />
        </div>
        {state === 'off' && <Alert action={<Button size="sm" onClick={onReconnect}>Reconnect</Button>}>{app.name} is disconnected in Integrations. No messages arrive from this channel.</Alert>}
        {state === 'warn' && c.issue && <Alert action={<Button size="sm" onClick={onFix}>{c.type === 'email' ? 'Check again' : c.appIssue ? 'Reconnect' : 'Check status'}</Button>}>{c.issue}</Alert>}
        <Group title="Routing" desc="Messages land in this product’s inbox and go to this team."
          actions={<Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate(inboxFor(ch.product))}>Open inbox</Button>}>
          <Row label="Product"><Select value={productById(ch.product)?.name} onChange={(e) => set({ product: products.find((p) => p.name === e.target.value).id })} options={products.map((p) => p.name)} /></Row>
          <Row label="Team"><Select value={ch.team} onChange={(e) => set({ team: e.target.value })} options={[...new Set([...teams, ch.team])]} /></Row>
        </Group>
        <Group title="Identity tags" desc="Tag rules from Settings › Identity tags still apply. These are the fallbacks for this channel.">
          <Row label="Match existing contacts by" auto><span className="small">{c.type === 'email' ? 'Email' : ['whatsapp', 'sms'].includes(c.type) ? 'Phone number' : c.type === 'web' ? 'Identify call, email' : 'Linked handle, email'}</span></Row>
          <Row label="New contacts get"><Select value={ch.tag} onChange={(e) => set({ tag: e.target.value })} options={[...new Set([...tags, ch.tag])]} /></Row>
          <Row label="Use product status when matched" desc="e.g. a paying store customer is tagged Client."><Switch on={o('useStatus', true)} onChange={(v) => setO('useStatus', v)} label="Use product status" /></Row>
        </Group>
        <TypeSettings c={ch} o={o} setO={setO} onTemplates={onTemplates} />
        {app && <div><Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => navigate(`/integrations/connected?app=${app.id}`)}>Open {app.name} in Integrations</Button></div>}
      </div>
      <Confirm open={confirm} onClose={() => setConfirm(false)} title={`Disconnect ${c.name}?`} confirmLabel="Disconnect channel" danger onConfirm={() => onRemove(c)}>
        New messages from this channel stop arriving. Past conversations stay in the inbox.
      </Confirm>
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
  viber: { steps: ['Apply for a bot account with Viber or a Viber partner. New bots need approval and a commercial plan.', 'Copy the authentication token of the approved bot.', 'Paste it here. We set the webhook for you.'],
    fields: [['name', 'Bot name', 'Acme Support'], ['token', 'Authentication token', '4f1c2a9e7b3d8e05-...', 'password']] },
  discord: { steps: ['Connect Discord in Integrations. The EzyDesk bot joins your server.', 'Pick the forum channel your customers post in.', 'Give the bot access to that channel. Each post becomes a conversation.'], pickOne: DISCORD_FORUMS, pickOneLabel: 'Forum channel' },
  sms: { steps: ['Connect Twilio in Integrations.', 'Pick a Twilio number that can send and receive SMS.', 'We set the incoming webhook for you.'], pickOne: ['+1 415 555 0199', '+1 628 555 0137', '+1 628 555 0181'] },
}

const WA_ROUTES = [
  { id: 'meta', label: 'Meta (WhatsApp Cloud API)', desc: 'Embedded signup with Facebook. Meta bills conversations to your WhatsApp Business account.' },
  { id: 'twilio', label: 'Twilio', desc: 'Use your Twilio account: Account SID, Auth Token and an approved sender number.' },
]

function AddChannel({ channels, onClose, onAdd }) {
  const products = useProducts()
  const teams = useTeamNames()
  const tags = useTagLabels()
  const [step, setStep] = useState(0)
  const [type, setType] = useState(null)
  const [value, setValue] = useState('')
  const [picked, setPicked] = useState([])
  const [authed, setAuthed] = useState(false)
  const [product, setProduct] = useState(products[0].name)
  const [team, setTeam] = useState(teams[0] ?? 'Support')
  const [tag, setTag] = useState('Lead')
  const [route, setRoute] = useState(null) // WhatsApp only: 'meta' | 'twilio'
  const [vals, setVals] = useState({})
  const cfg = (type === 'whatsapp' && route === 'twilio' ? CONNECT['whatsapp-twilio'] : CONNECT[type]) ?? {}
  const needsRoute = type === 'whatsapp' && !route
  // Pages, accounts and numbers that are already a channel cannot be picked again.
  const taken = channels.filter((c) => c.type === type).map((c) => c.name)
  const free = (cfg.pickOne ?? []).filter((n) => !taken.includes(n))
  const ready = needsRoute ? false : cfg.fields ? cfg.fields.every(([k]) => vals[k]?.trim()) : cfg.field ? value.trim() : cfg.pick ? authed && picked.length : cfg.pickOne ? value : false
  const finish = () => {
    const names = type === 'discord' ? ['Acme Dev server'] : cfg.pick ? picked : cfg.fields ? [(type === 'viber' ? vals.name : vals.sender).trim()] : [value.trim()]
    const pid = products.find((p) => p.name === product).id
    const twilio = type === 'whatsapp' && route === 'twilio'
    const review = type === 'whatsapp' && !twilio
    onAdd(names.map((n, i) => ({ id: `${type}-${Date.now()}-${i}`, type, route: type === 'whatsapp' ? route : undefined, name: n, addr: type === 'email' ? 'Waiting for the first forwarded email' : twilio ? `${product} · via Twilio · Connected just now` : review ? `${product} · Meta Cloud API · Connected just now` : type === 'discord' ? `Forum ${value} · connected just now` : 'Connected just now', forum: type === 'discord' ? value : undefined, fwd: `new-${Math.random().toString(36).slice(2, 6)}@in.ezydesk.app`, display: product, product: pid, team, tag, comments: ['facebook', 'instagram'].includes(type), status: type === 'email' || review ? 'warn' : 'ok', issue: type === 'email' ? 'Send-as not verified yet. Add the DNS records to reply from your address.' : review ? 'Display name is in review with Meta.' : undefined, meta: type === 'viber' ? 'Webhook active' : type === 'discord' ? 'Forum posts' : type === 'whatsapp' ? 'No templates yet' : 'New' })))
  }
  const title = step === 0 ? 'Add channel' : step === 2 ? 'Map to a product' : type === 'whatsapp' && route ? `Connect WhatsApp via ${route === 'twilio' ? 'Twilio' : 'Meta'}` : `Connect ${typeOf(type).label}`
  // WhatsApp has one more screen (the route), so it shows four steps.
  const total = type === 'whatsapp' ? 4 : 3
  const at = step === 0 ? 0 : step === 2 ? total - 1 : type === 'whatsapp' && route ? 2 : 1
  return (
    <Modal open onClose={onClose} width={560} title={title}
      footer={<>
        {step > 0 && <Button onClick={() => (step === 1 && type === 'whatsapp' && route ? setRoute(null) : setStep(step - 1))} style={{ marginRight: 'auto' }}>Back</Button>}
        <Button onClick={onClose}>Cancel</Button>
        {step === 1 && !needsRoute && <Button variant="primary" disabled={!ready} onClick={() => setStep(2)}>Continue</Button>}
        {step === 2 && <Button variant="primary" onClick={finish}>Add channel</Button>}
      </>}>
      <div className="settings-steps" aria-label={`Step ${at + 1} of ${total}`}>{Array.from({ length: total }, (_, i) => <span key={i} className={i <= at ? 'on' : ''} />)}</div>
      {step === 0 && (
        <div className="settings-typegrid">
          {TYPES.filter((t) => t.id !== 'web').map((t) => (
            <button key={t.id} type="button" onClick={() => { setType(t.id); setValue(''); setPicked([]); setAuthed(false); setRoute(null); setVals({}); setStep(1) }}>
              <ChannelIcon type={t.id} size={32} />
              <span className="grow"><b>{t.label}</b><span className="muted xs">{t.desc}</span></span>
            </button>
          ))}
          <div className="muted xs" style={{ gridColumn: '1 / -1' }}>Website chat is added per product in Settings › Products.</div>
        </div>
      )}
      {step === 1 && needsRoute && (
        <div className="settings-typegrid">
          {WA_ROUTES.map((r) => (
            <button key={r.id} type="button" onClick={() => { setRoute(r.id); setValue(''); setVals({}) }}>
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
            {cfg.steps.map((x, i) => <div key={x} className="settings-step"><span className="settings-step-n ez-mono">{i + 1}</span><span className="small">{x}</span></div>)}
          </div>
          {cfg.field && <Field label={cfg.field[0]}><Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={cfg.field[1]} className="mono" autoFocus /></Field>}
          {cfg.fields?.map(([k, label, ph, kind], i) => (
            <Field key={k} label={label}><Input type={kind ?? 'text'} value={vals[k] ?? ''} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} placeholder={ph} className={k === 'name' ? undefined : 'mono'} autoFocus={i === 0} /></Field>
          ))}
          {cfg.pick && !authed && <div><Button variant="primary" onClick={() => setAuthed(true)}>Continue with Facebook</Button></div>}
          {cfg.pick && authed && (
            <Field label={type === 'facebook' ? 'Pages' : 'Accounts'}>
              <div className="vela-card">
                {cfg.pick.map((n) => (taken.includes(n) ? (
                  <div key={n} className="settings-list-row"><span className="grow muted">{n}</span><span className="ez-meta">Already connected</span></div>
                ) : (
                  <label key={n} className="settings-list-row clickable">
                    <Checkbox checked={picked.includes(n)} label={n} onChange={(v) => setPicked(v ? [...picked, n] : picked.filter((x) => x !== n))} />
                    <span className="grow">{n}</span>
                  </label>
                )))}
              </div>
            </Field>
          )}
          {cfg.pickOne && <Field label={cfg.pickOneLabel ?? 'Twilio number'} hint={free.length < cfg.pickOne.length ? `Already a channel: ${cfg.pickOne.filter((n) => taken.includes(n)).join(', ')}` : undefined}><Select value={value || ''} onChange={(e) => setValue(e.target.value)} options={['', ...(type === 'discord' ? cfg.pickOne : free)]} /></Field>}
        </div>
      )}
      {step === 2 && (
        <div className="stack">
          <p className="muted small">Every message from this channel lands in the product’s inbox with a {typeOf(type).label} icon. A customer who also chats or emails stays one contact.</p>
          <Field label="Product"><Select value={product} onChange={(e) => setProduct(e.target.value)} options={products.map((p) => p.name)} /></Field>
          <div className="grid g2">
            <Field label="Team"><Select value={team} onChange={(e) => setTeam(e.target.value)} options={teams} /></Field>
            <Field label="New contacts get tag"><Select value={tag} onChange={(e) => setTag(e.target.value)} options={tags} /></Field>
          </div>
        </div>
      )}
    </Modal>
  )
}

/* ---------------- Social comments ---------------- */
const repliesStore = formStore('comment-replies', { reply: 'Reply publicly', like: true, close: true })

function SocialComments({ d, f }) {
  const navigate = useNavigate()
  const social = d.value.filter((c) => c.type === 'facebook' || c.type === 'instagram')
  const patch = (id, p) => d.set((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)))
  return (
    <>
      <Group title="Pages and accounts" desc="Comments arrive as their own items in Social comments, with the post or ad they belong to.">
        {social.length === 0 && <div className="settings-pad muted small">Connect a Facebook page or an Instagram account to bring in comments.</div>}
        {social.map((c) => (
          <div key={c.id} className="settings-list-row">
            <ChannelIcon type={c.type} size={28} />
            <div className="grow" style={{ minWidth: 0 }}><div className="ez-row-title">{c.name}</div><div className="muted xs"><ProductTag id={c.product} /></div></div>
            <div className="settings-w150"><Select value={c.scope ?? 'Posts and ads'} disabled={!c.comments} onChange={(e) => patch(c.id, { scope: e.target.value })} options={['Posts and ads', 'Posts only', 'Ads only']} aria-label={`What to bring in from ${c.name}`} /></div>
            <Switch on={!!c.comments} onChange={(v) => patch(c.id, { comments: v })} label={`Comments from ${c.name}`} />
          </div>
        ))}
      </Group>
      <Group title="Auto-hide and auto-reply rules" desc="Rules for spam, links and keywords are kept in one place, next to the comments they act on.">
        <Row label="Comment rules" auto><Button size="sm" icon={ArrowRight} onClick={() => navigate('/inbox/comments')}>Open Social comments</Button></Row>
      </Group>
      <Group title="Replies">
        <Row label="Default reply" desc="Agents can still pick per comment."><Select {...f.text('reply')} options={['Reply publicly', 'Reply privately (moves to DM)']} /></Row>
        <Row label="Like a comment when an agent replies"><Switch {...f.sw('like')} label="Auto-like" /></Row>
        <Row label="Close comment items after reply"><Switch {...f.sw('close')} label="Auto-close" /></Row>
      </Group>
    </>
  )
}

/* ---------------- WhatsApp templates ---------------- */
const BLANK = { name: '', cat: 'Utility', lang: 'English (US)', body: '' }
function Templates({ channels }) {
  const nums = channels.filter((c) => c.type === 'whatsapp')
  const [list, setList] = useStore(templatesStore)
  const [numSel, setNum] = useState(null)
  const num = nums.some((n) => n.id === numSel) ? numSel : nums[0]?.id
  const [draft, setDraft] = useState(null) // { id?, name, cat, lang, body }
  const rows = list.filter((t) => t.num === num)
  const submit = () => {
    const { id, ...t } = draft
    setList(id ? list.map((x) => (x.id === id ? { ...x, ...t, status: 'Pending', reason: undefined, updated: 'Today' } : x)) : [{ id: Date.now(), num, ...t, status: 'Pending', updated: 'Today' }, ...list])
    setDraft(null); toast(id ? 'Template sent to Meta for review again' : 'Template sent to Meta for review')
  }
  const remove = (t) => {
    const at = list.findIndex((x) => x.id === t.id)
    setList(list.filter((x) => x.id !== t.id))
    toastUndo(`Template ${t.name} deleted`, () => templatesStore.set((l) => [...l.slice(0, at), t, ...l.slice(at)]))
  }
  if (!nums.length) return <Group pad><span className="muted">Connect a WhatsApp number to manage templates.</span></Group>
  return (
    <>
      <Group title="Message templates" desc="Outside the 24-hour reply window, only approved templates can be sent. Meta reviews each template."
        actions={<><div className="settings-w210"><Select value={nums.find((n) => n.id === num)?.name} onChange={(e) => setNum(nums.find((n) => n.name === e.target.value).id)} options={nums.map((n) => n.name)} aria-label="WhatsApp number" /></div><Button size="sm" icon={Plus} onClick={() => setDraft(BLANK)}>New template</Button></>}>
        {rows.length === 0 ? <div className="settings-pad muted small">No templates for this number yet. Without one, agents cannot message customers after the 24-hour window.</div> : (
          <div className="ez-table-scroll">
            <table className="ez-table settings-table">
              <thead><tr><th>Name</th><th>Category</th><th>Body</th><th>Status</th><th style={{ textAlign: 'right' }}>Updated</th><th style={{ width: 84 }} /></tr></thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id}>
                    <td><span className="mono">{t.name}</span><div className="ez-meta">{t.lang}</div></td>
                    <td className="muted">{t.cat}</td>
                    <td className="muted settings-body-cell"><div className="truncate">{t.body}</div></td>
                    <td><Chip tone={STATUS_TONE[t.status]}>{t.status}</Chip>{t.reason && <div className="ez-meta">{t.reason}</div>}</td>
                    <td className="ez-num">{t.updated}</td>
                    <td>
                      <span className="row settings-gap4 settings-end">
                        {t.status === 'Rejected' && <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Edit and resubmit ${t.name}`} onClick={() => setDraft(t)} />}
                        <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Delete ${t.name}`} onClick={() => remove(t)} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Group>
      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Edit template' : 'New template'} width={500}
        footer={<><Button onClick={() => setDraft(null)}>Cancel</Button><Button variant="primary" disabled={!draft?.name || !draft?.body.trim()} onClick={submit}>{draft?.id ? 'Resubmit for review' : 'Submit for review'}</Button></>}>
        {draft && (
          <div className="stack">
            {draft.reason && <div className="vela-alert vela-alert--warning" role="status"><span className="vela-alert__icon"><CircleAlert strokeWidth={1.8} aria-hidden="true" /></span><span className="grow">Rejected by Meta: {draft.reason}.</span></div>}
            <Field label="Name" hint="Lowercase letters, numbers and underscores."><Input className="mono" value={draft.name} placeholder="delivery_update" disabled={!!draft.id} onChange={(e) => setDraft({ ...draft, name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })} /></Field>
            <div className="grid g2">
              <Field label="Category"><Select value={draft.cat} onChange={(e) => setDraft({ ...draft, cat: e.target.value })} options={['Utility', 'Marketing', 'Authentication']} /></Field>
              <Field label="Language"><Select value={draft.lang} onChange={(e) => setDraft({ ...draft, lang: e.target.value })} options={['English (US)', 'English (UK)', 'Spanish', 'German']} /></Field>
            </div>
            <Field label="Body" hint="Use {{1}}, {{2}} for values filled in when sending. Marketing templates need opt-out text."><Textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Hi {{1}}, your order {{2}} is out for delivery." style={{ minHeight: 90 }} /></Field>
          </div>
        )}
      </Modal>
    </>
  )
}

/* ---------------- Page ---------------- */
const PAGE_TABS = [{ id: 'channels', label: 'Channels' }, { id: 'comments', label: 'Social comments' }, { id: 'templates', label: 'WhatsApp templates' }]

export function Channels() {
  const d = useDraft(channelsStore)
  const r = useDraft(repliesStore)
  const [apps] = useStore(appsStore)
  const channels = d.value
  // ?tab=templates, ?type=instagram, ?channel=<id>: links from Integrations and other settings open the exact place.
  const [params, setParams] = useSearchParams()
  const tab = PAGE_TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'channels'
  const type = TYPES.some((t) => t.id === params.get('type')) ? params.get('type') : null
  const open = params.get('channel')
  const go = (p) => { const next = { tab, type, channel: open, ...p }; setParams(Object.fromEntries(Object.entries({ tab: next.tab === 'channels' ? null : next.tab, type: next.type, channel: next.channel }).filter(([, v]) => v)), { replace: true }) }
  const [adding, setAdding] = useState(false)
  const c = channels.find((x) => x.id === open)
  const app = c ? appOf(apps, c) : null
  const patch = (id, p) => d.commit((cs) => cs.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const fix = () => {
    if (c.appIssue) { connectApp(app.id); toast(`${app.name} reconnected. The same warning is cleared in Integrations.`) }
    else if (c.type === 'email') { patch(c.id, { status: 'ok', issue: undefined, meta: 'Send-as verified' }); toast('DNS records found. Replies now go out from your address.') }
    else toast('Still in review with Meta. This usually takes less than a day.')
  }
  const remove = (ch) => {
    d.commit((cs) => cs.filter((x) => x.id !== ch.id))
    const appId = CHANNEL_APP[ch.type]
    // The last channel of an app also disconnects the app, so Integrations shows the same state.
    if (appId && !channelsStore.get().some((x) => CHANNEL_APP[x.type] === appId)) appsStore.set((as) => as.map((a) => (a.id === appId ? { ...a, connected: undefined } : a)))
    go({ channel: null }); toast(`${ch.name} disconnected`)
  }
  const add = (list) => {
    d.commit((cs) => [...cs, ...list])
    const appId = CHANNEL_APP[list[0].type]
    if (appId) connectApp(appId, list.map((x) => x.name).join(', '))
    setAdding(false); go({ tab: 'channels', type: null })
    toast(`${list.length === 1 ? list[0].name : `${list.length} channels`} added`)
  }
  return (
    <>
      <SettingsPage wide title="Channels" subtitle="Where customers can reach you. Every channel lands in the same inbox, under its product." drafts={[d, r]}
        actions={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add channel</Button>}>
        <div className="settings-tight">
          <Tabs value={tab} onChange={(t) => go({ tab: t })} items={PAGE_TABS} />
        </div>
        {tab === 'channels' && <ChannelList channels={channels} apps={apps} onOpen={(id) => go({ channel: id })} type={type} setType={(t) => go({ type: t })} />}
        {tab === 'comments' && <SocialComments d={d} f={fields(r)} />}
        {tab === 'templates' && <Templates channels={channels} />}
      </SettingsPage>
      {c && <ChannelDrawer key={c.id} c={c} state={stateOf(apps, c)} app={app} onClose={() => go({ channel: null })}
        onSave={(n) => { patch(n.id, n); go({ channel: null }); toast(`${n.name} saved`) }}
        onRemove={remove} onFix={fix}
        onReconnect={() => { connectApp(app.id, c.name); toast(`${app.name} reconnected`) }}
        onTemplates={() => go({ channel: null, tab: 'templates' })} />}
      {adding && <AddChannel channels={channels} onClose={() => setAdding(false)} onAdd={add} />}
    </>
  )
}
