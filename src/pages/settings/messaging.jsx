// Messages & triggers: proactive messages (chat, banner, popup, tour, surveys, abandoned cart, post-purchase)
// with audience, trigger, frequency, schedule and stats; editor drawer with live preview.
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, X, Pencil, Trash2, MessageCircle, PanelTop, AppWindow, Footprints, Gauge, Star, ShoppingCart, Package, Search, Smartphone, Megaphone, ChartColumn, Radar } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Drawer, Field, Textarea, Avatar, Modal } from '../../components/ui'
import { SettingsPage, Group, ToggleChips } from './kit'
import { ALL_PRODUCTS, productById } from './catalog'
import { toast, useStore } from './toast'
import { savedRepliesStore } from '../../data/savedReplies'
import { translationStore, LANGUAGES } from '../../data/translation'

const TYPES = [
  { id: 'chat', label: 'Chat message', icon: MessageCircle },
  { id: 'banner', label: 'Banner', icon: PanelTop },
  { id: 'popup', label: 'Popup', icon: AppWindow },
  { id: 'inapp', label: 'In-app message', icon: Smartphone },
  { id: 'changelog', label: 'Changelog announcement', icon: Megaphone },
  { id: 'tour', label: 'Product tour', icon: Footprints },
  { id: 'nps', label: 'NPS survey', icon: Gauge },
  { id: 'csat', label: 'CSAT survey', icon: Star },
  { id: 'cart', label: 'Abandoned cart', icon: ShoppingCart },
  { id: 'post', label: 'Post-purchase', icon: Package },
]
const typeOf = (id) => TYPES.find((t) => t.id === id)

const FIELDS = ['Page URL', 'Identity tag', 'Country', 'Visitor', 'Returning visitor', 'UTM source', 'Cart value', 'Plan', 'Signup date', 'Seats', 'Last seen', 'Event']
const OPS = ['is', 'is not', 'contains', 'greater than', 'less than', 'more than … days ago', 'happened', 'not happened']
const TRIGGERS = ['Time on page', 'Exit intent', 'Idle with items in cart', 'Returning visit', 'Came from UTM source', 'Event happens', 'Page load']
const CAPS = ['Once per person', 'Once per person every 7 days', 'Once per person every 30 days', 'Up to 3 times, 1 day apart', 'Every time it matches']

const MESSAGES = [
  { id: 1, type: 'chat', name: 'Help on the pricing page', product: 'acme-crm', status: 'Live',
    audience: [['Page URL', 'contains', '/pricing'], ['Visitor', 'is', 'Anonymous']], trigger: ['Time on page', '60 s'], cap: CAPS[1], schedule: 'Always', online: true,
    title: '', body: 'Comparing plans? I can help you pick the right one for your team.', sender: 'Sara Ali', sent: 1842, opened: 1210, replied: 164 },
  { id: 2, type: 'cart', name: 'Cart over $100, idle 2 min', product: 'acme-store', status: 'Live',
    audience: [['Cart value', 'greater than', '$100'], ['Page URL', 'contains', '/cart']], trigger: ['Idle with items in cart', '2 min'], cap: CAPS[2], schedule: 'Always',
    title: '', body: 'Still deciding? Use code CART10 for 10% off your order today.', sender: 'Acme Store team', sent: 638, opened: 471, replied: 92 },
  { id: 3, type: 'popup', name: 'Exit intent: 10% off first order', product: 'acme-store', status: 'Live',
    audience: [['Returning visitor', 'is', 'No'], ['Identity tag', 'is', 'Lead']], trigger: ['Exit intent', ''], cap: CAPS[2], schedule: 'Always',
    title: 'Before you go', body: 'Get 10% off your first order. Enter your email and we will send the code.', cta: 'Send my code', sender: 'Acme Store team', sent: 4120, opened: 3955, replied: 611 },
  { id: 4, type: 'post', name: 'Delivered: how is your order?', product: 'acme-store', status: 'Live',
    audience: [['Event', 'happened', 'order.delivered 3 days ago']], trigger: ['Event happens', 'order.delivered + 3 days'], cap: CAPS[0], schedule: 'Always', via: 'WhatsApp template: follow_up_after_chat',
    title: '', body: 'Hi {{first_name}}, your order {{order_number}} arrived 3 days ago. Is everything as expected? Reply here if you need anything.', sender: 'Acme Store team', sent: 2210, opened: 1980, replied: 248 },
  { id: 5, type: 'banner', name: 'Google Ads visitors: free migration', product: 'acme-pay', status: 'Live',
    audience: [['UTM source', 'is', 'google'], ['Visitor', 'is', 'Anonymous']], trigger: ['Came from UTM source', 'google / cpc'], cap: CAPS[0], schedule: 'Always',
    title: '', body: 'Switching from another processor? We migrate your customers for free.', cta: 'Talk to sales', sender: 'Acme Pay', sent: 9312, opened: 9312, replied: 203 },
  { id: 6, type: 'chat', name: 'Trial ending, returning user', product: 'acme-crm', status: 'Live',
    audience: [['Identity tag', 'is', 'Trial'], ['Returning visitor', 'is', 'Yes'], ['Plan', 'is', 'Trial (3 days left or less)']], trigger: ['Returning visit', ''], cap: CAPS[0], schedule: 'Weekdays 09:00–17:00', online: true,
    title: '', body: 'Your trial ends soon. Want a quick walkthrough of what Growth adds? I can set it up.', sender: 'Rafi Hasan', sent: 186, opened: 160, replied: 41 },
  { id: 7, type: 'tour', name: 'First pipeline tour', product: 'acme-crm', status: 'Live',
    audience: [['Signup date', 'less than', '1 day ago'], ['Event', 'not happened', 'pipeline_created']], trigger: ['Page load', '/dashboard'], cap: CAPS[0], schedule: 'Always',
    steps: ['Create your first pipeline here', 'Add stages that match your sales process', 'Drag deals between stages'], title: '', body: '', sender: 'Acme CRM', sent: 512, opened: 488, replied: 301 },
  { id: 8, type: 'nps', name: 'NPS: 30 days after signup', product: 'acme-crm', status: 'Live',
    audience: [['Signup date', 'more than … days ago', '30'], ['Identity tag', 'is', 'Client']], trigger: ['Page load', 'Any app page'], cap: 'Once per person every 90 days', schedule: 'Always',
    title: 'How likely are you to recommend Acme CRM to a colleague?', body: '', sender: 'Acme CRM', sent: 940, opened: 902, replied: 377 },
  { id: 9, type: 'csat', name: 'CSAT after first payout', product: 'acme-pay', status: 'Paused',
    audience: [['Event', 'happened', 'payout.completed (first)']], trigger: ['Event happens', 'payout.completed'], cap: CAPS[0], schedule: 'Always',
    title: 'How was your first payout?', body: '', sender: 'Acme Pay', sent: 322, opened: 290, replied: 118 },
  { id: 10, type: 'banner', name: 'SEPA payout delay notice', product: 'acme-pay', status: 'Scheduled',
    audience: [['Country', 'is', 'Germany, France, Netherlands'], ['Visitor', 'is', 'Identified']], trigger: ['Page load', '/payouts'], cap: CAPS[4], schedule: '18 Nov 08:00 – 20 Nov 18:00',
    title: '', body: 'SEPA payouts may take one extra business day this week due to bank maintenance.', cta: 'Details', sender: 'Acme Pay', sent: 0, opened: 0, replied: 0 },
  { id: 12, type: 'inapp', name: 'Seats nearly full: add more', product: 'acme-crm', status: 'Live',
    audience: [['Seats', 'greater than', '90% used'], ['Identity tag', 'is', 'Client']], trigger: ['Event happens', 'teammate_invited'], cap: CAPS[1], schedule: 'Always',
    title: 'You are using 18 of 20 seats', body: 'Add seats now so new teammates can join without waiting for an admin.', cta: 'Add seats', sender: 'Acme CRM', sent: 214, opened: 201, replied: 37 },
  { id: 13, type: 'changelog', name: 'Release 2.4.1: dark mode in the widget', product: 'acme-crm', status: 'Live',
    audience: [['Visitor', 'is', 'Identified'], ['Last seen', 'less than', '30 days ago']], trigger: ['Page load', 'Any app page'], cap: CAPS[0], schedule: '12 Nov – 26 Nov',
    title: 'New in 2.4.1', body: 'The chat widget now follows your visitors’ dark mode setting. Turn it on in Settings → Branding.', cta: 'See what changed', sender: 'Acme CRM', sent: 3120, opened: 2284, replied: 96 },
  { id: 11, type: 'popup', name: 'Black Friday early access', product: 'acme-store', status: 'Draft',
    audience: [['Identity tag', 'is', 'Client'], ['Visitor', 'is', 'Identified']], trigger: ['Time on page', '10 s'], cap: CAPS[0], schedule: '27 Nov – 30 Nov',
    title: 'Early access is open', body: 'As a customer you get Black Friday prices 24 hours early.', cta: 'Shop the sale', sender: 'Acme Store team', sent: 0, opened: 0, replied: 0 },
]

const STATUS_TONE = { Live: 'ok', Scheduled: 'info', Paused: 'warn', Draft: undefined }
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—')
const fmt = (n) => n.toLocaleString('en-US')

const TypeLabel = ({ type }) => {
  const t = typeOf(type)
  return <span className="row xs muted settings-gap4"><t.icon strokeWidth={1.8} size={12} aria-hidden="true" />{t.label}</span>
}

/* ---------------- Preview ---------------- */
function Preview({ m }) {
  const p = productById(m.product) ?? ALL_PRODUCTS[0]
  const url = `${p.domain}${m.audience.find((a) => a[0] === 'Page URL')?.[2] ?? (m.trigger[1]?.startsWith('/') ? m.trigger[1] : '/')}`
  const fill = (s) => s.replace('{{first_name}}', 'John').replace('{{order_number}}', '#4818')
  return (
    <div className="settings-pv">
      <div className="settings-pv-bar"><span /><span /><span /><code className="truncate">{url}</code></div>
      <div className="settings-pv-page">
        {m.type === 'banner' && (
          <div className="settings-pv-banner" style={{ background: p.color }}>
            <span className="grow">{m.body || 'Banner text'}</span>{m.cta && <b>{m.cta}</b>}<X strokeWidth={1.8} size={12} aria-hidden="true" />
          </div>
        )}
        <div className="settings-pv-skel"><i style={{ width: '40%' }} /><i style={{ width: '75%' }} /><i style={{ width: '60%' }} /><i style={{ width: '68%' }} /></div>
        {(m.type === 'inapp' || m.type === 'changelog') && (
          <div className="settings-pv-dim"><div className="settings-pv-card" style={{ width: 240 }}>
            {m.type === 'changelog' && <span className="muted xs">What’s new · {p.name}</span>}
            <b>{m.title || 'Title'}</b><span className="muted">{m.body}</span>
            <span className="settings-pv-btn" style={{ background: p.color }}>{m.cta || 'Got it'}</span>
          </div></div>
        )}
        {m.type === 'popup' && (
          <div className="settings-pv-dim"><div className="settings-pv-card" style={{ width: 230 }}>
            <b>{m.title || 'Title'}</b><span className="muted">{m.body}</span>
            <span className="settings-pv-fake">you@example.com</span>
            <span className="settings-pv-btn" style={{ background: p.color }}>{m.cta || 'Continue'}</span>
          </div></div>
        )}
        {m.type === 'tour' && (
          <div className="settings-pv-tour">
            <span className="settings-pv-hl" />
            <div className="settings-pv-card" style={{ width: 200 }}>
              <span className="muted xs">Step 1 of {m.steps?.length ?? 1}</span><b>{m.steps?.[0] || 'Step text'}</b>
              <span className="row between"><span className="muted xs">Skip tour</span><span className="settings-pv-btn" style={{ background: p.color }}>Next</span></span>
            </div>
          </div>
        )}
        {(m.type === 'nps' || m.type === 'csat') && (
          <div className="settings-pv-corner"><div className="settings-pv-card" style={{ width: m.type === 'nps' ? 270 : 220 }}>
            <b>{m.title || 'Question'}</b>
            <div className="settings-pv-scale">
              {(m.type === 'nps' ? [...Array(11).keys()] : [1, 2, 3, 4, 5]).map((n) => <span key={n}>{m.type === 'csat' ? <Star strokeWidth={1.8} size={12} aria-hidden="true" /> : n}</span>)}
            </div>
            {m.type === 'nps' && <span className="row between muted xs"><span>Not likely</span><span>Very likely</span></span>}
          </div></div>
        )}
        {['chat', 'cart', 'post'].includes(m.type) && (
          <div className="settings-pv-corner">
            <div className="settings-pv-card" style={{ width: 230 }}>
              <span className="row xs muted"><Avatar name={m.sender} size={18} />{m.sender}</span>
              <span>{fill(m.body || 'Message text')}</span>
              {m.type === 'cart' && (
                <span className="settings-pv-item"><span className="settings-pv-thumb" /><span className="grow"><b className="xs">Linen tote bag</b><span className="muted xs"> · 2 more items</span></span><b className="xs ez-mono">$126.00</b></span>
              )}
            </div>
            <span className="settings-pv-launcher" style={{ background: p.color }}><MessageCircle strokeWidth={1.8} size={14} aria-hidden="true" /></span>
          </div>
        )}
      </div>
      {m.type === 'post' && m.via && <div className="muted xs settings-pv-note">Sent in chat if the customer is on the site, otherwise by {m.via.split(':')[0]}.</div>}
    </div>
  )
}

/* ---------------- Editor ---------------- */
function Editor({ msg, onClose, onSave, onDelete, onReport }) {
  const [m, setM] = useState(msg)
  const [tab, setTab] = useState('content')
  const set = (k) => (e) => setM({ ...m, [k]: e?.target ? e.target.value : e })
  const setCond = (i, j, v) => setM({ ...m, audience: m.audience.map((c, k) => (k === i ? c.map((x, l) => (l === j ? v : x)) : c)) })
  const reach = Math.max(120, 5400 - m.audience.length * 1300 + (m.product === 'acme-store' ? 900 : 0))
  return (
    <Drawer open onClose={onClose} title={msg.isNew ? 'New message' : 'Edit message'}
      footer={<>
        {!msg.isNew && <Button variant="ghost" className="danger" onClick={() => onDelete(m.id)}>Delete</Button>}
        {!msg.isNew && msg.sent > 0 && <Button variant="ghost" icon={ChartColumn} onClick={onReport}>Report</Button>}
        <div className="grow" />
        <Button onClick={() => onSave({ ...m, status: m.status === 'Live' ? 'Paused' : 'Draft' })}>{m.status === 'Live' ? 'Pause' : 'Save draft'}</Button>
        <Button variant="primary" disabled={!m.name} onClick={() => onSave({ ...m, status: m.schedule === 'Always' || m.schedule.startsWith('Week') ? 'Live' : 'Scheduled' })}>{m.status === 'Live' ? 'Save' : 'Set live'}</Button>
      </>}>
      <div className="stack settings-gap16">
        <Preview m={m} />
        <Tabs value={tab} onChange={setTab} items={[{ id: 'content', label: 'Message' }, { id: 'audience', label: 'Audience' }, { id: 'when', label: 'Trigger and schedule' }]} className="settings-drawer-tabs" />

        {tab === 'content' && (
          <div className="stack">
            <Field label="Name"><Input value={m.name} onChange={set('name')} placeholder="e.g. Help on the pricing page" /></Field>
            <div className="grid g2">
              <Field label="Type"><Select value={typeOf(m.type).label} onChange={(e) => setM({ ...m, type: TYPES.find((t) => t.label === e.target.value).id })} options={TYPES.map((t) => t.label)} /></Field>
              <Field label="Product"><Select value={productById(m.product)?.name} onChange={(e) => setM({ ...m, product: ALL_PRODUCTS.find((p) => p.name === e.target.value).id })} options={ALL_PRODUCTS.map((p) => p.name)} /></Field>
            </div>
            {['chat', 'cart', 'post'].includes(m.type) && <Field label="Send as"><Select value={m.sender} onChange={set('sender')} options={['Rafi Hasan', 'Sara Ali', 'Tanvir Ahmed', `${productById(m.product)?.name} team`, m.sender].filter((v, i, a) => a.indexOf(v) === i)} /></Field>}
            {['popup', 'inapp', 'changelog', 'nps', 'csat'].includes(m.type) && <Field label={['nps', 'csat'].includes(m.type) ? 'Question' : 'Title'}><Input value={m.title} onChange={set('title')} /></Field>}
            {m.type === 'tour' ? (
              <Field label="Steps">
                <div className="stack sm">
                  {(m.steps ?? ['']).map((s, i) => (
                    <div key={i} className="row"><span className="settings-step-n">{i + 1}</span>
                      <Input value={s} onChange={(e) => setM({ ...m, steps: m.steps.map((x, k) => (k === i ? e.target.value : x)) })} placeholder="Step text" />
                      <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove step" onClick={() => setM({ ...m, steps: m.steps.filter((_, k) => k !== i) })} />
                    </div>
                  ))}
                  <div><Button size="sm" icon={Plus} onClick={() => setM({ ...m, steps: [...(m.steps ?? []), ''] })}>Add step</Button></div>
                </div>
              </Field>
            ) : !['nps', 'csat'].includes(m.type) && (
              <Field label="Message" hint={['post', 'cart'].includes(m.type) ? 'Variables: {{first_name}}, {{order_number}}, {{cart_items}}' : undefined}>
                <Textarea value={m.body} onChange={set('body')} style={{ minHeight: 80 }} />
              </Field>
            )}
            {['banner', 'popup', 'inapp', 'changelog'].includes(m.type) && (
              <div className="grid g2">
                <Field label="Button label"><Input value={m.cta ?? ''} onChange={set('cta')} /></Field>
                <Field label="Button action"><Select defaultValue="Open chat" options={['Open chat', 'Open URL', 'Collect email', 'Dismiss']} /></Field>
              </div>
            )}
            {m.type === 'cart' && <div className="row between small"><span>Show cart items in the message</span><Switch on label="Show cart items" /></div>}
            {m.type === 'post' && <Field label="If the customer is not on the site" hint="WhatsApp needs an approved template."><Select value={m.via ?? 'Email'} onChange={set('via')} options={['Email', 'WhatsApp template: follow_up_after_chat', 'SMS', 'Do not send']} /></Field>}
          </div>
        )}

        {tab === 'audience' && (
          <div className="stack">
            <div className="row between"><span className="small muted">Show to people who match</span><Segmented items={['All', 'Any']} /></div>
            {m.audience.map((c, i) => (
              <div key={i} className="settings-cond">
                <Select value={c[0]} onChange={(e) => setCond(i, 0, e.target.value)} options={[...new Set([...FIELDS, c[0]])]} />
                <Select value={c[1]} onChange={(e) => setCond(i, 1, e.target.value)} options={[...new Set([...OPS, c[1]])]} />
                <Input value={c[2]} onChange={(e) => setCond(i, 2, e.target.value)} />
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove condition" onClick={() => setM({ ...m, audience: m.audience.filter((_, k) => k !== i) })} />
              </div>
            ))}
            <div><Button size="sm" icon={Plus} onClick={() => setM({ ...m, audience: [...m.audience, ['Identity tag', 'is', '']] })}>Add condition</Button></div>
            <p className="xs muted">Plan, signup date, seats and events come from the identify call. Cart value comes from the connected store. Always limited to {productById(m.product)?.name} visitors.</p>
            <div className="vela-card settings-pad small">About <b className="ez-mono">{fmt(reach)}</b> people matched in the last 30 days.</div>
          </div>
        )}

        {tab === 'when' && (
          <div className="stack">
            <div className="grid g2">
              <Field label="Trigger"><Select value={m.trigger[0]} onChange={(e) => setM({ ...m, trigger: [e.target.value, m.trigger[1]] })} options={TRIGGERS} /></Field>
              {m.trigger[0] !== 'Exit intent' && m.trigger[0] !== 'Returning visit' && (
                <Field label={m.trigger[0] === 'Event happens' ? 'Event' : m.trigger[0] === 'Came from UTM source' ? 'Source / medium' : m.trigger[0] === 'Page load' ? 'Page' : 'After'}>
                  <Input value={m.trigger[1]} onChange={(e) => setM({ ...m, trigger: [m.trigger[0], e.target.value] })} />
                </Field>
              )}
            </div>
            <Field label="Frequency"><Select value={m.cap} onChange={set('cap')} options={[...new Set([...CAPS, m.cap])]} /></Field>
            {['chat', 'cart'].includes(m.type) && <div className="row between small"><span>Only when agents are online</span><Switch on={m.online} label="Only when online" /></div>}
            <div className="row between small"><span>Don’t show while a chat is open</span><Switch on label="Hide during chat" /></div>
            <div className="row between small"><span>Stop after the person replies or converts</span><Switch on label="Stop on goal" /></div>
            <div className="divider" />
            <Field label="Schedule">
              <Segmented value={m.schedule === 'Always' ? 'always' : 'range'} onChange={(v) => setM({ ...m, schedule: v === 'always' ? 'Always' : m.schedule === 'Always' ? '18 Nov – 30 Nov' : m.schedule })}
                items={[{ id: 'always', label: 'Always' }, { id: 'range', label: 'Date range' }]} />
            </Field>
            {m.schedule !== 'Always' && (
              <>
                <Input value={m.schedule} onChange={set('schedule')} />
                <Field label="Days"><ToggleChips items={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} initial={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} /></Field>
              </>
            )}
          </div>
        )}
      </div>
    </Drawer>
  )
}

/* ---------------- Page ---------------- */
/** Translation: the language operators read, and whether new conversations are translated automatically. */
function Translation() {
  const [tr, setTr] = useStore(translationStore)
  return (
    <Group title="Translation" desc="Messages in another language are translated as operators read them. Every translated message keeps a Show original link." pad>
      <div className="stack">
        <Field label="Platform default language" hint="Customer messages are translated into this language.">
          <Select value={tr.lang} options={LANGUAGES} onChange={(e) => { setTr({ ...tr, lang: e.target.value }); toast(`Default language set to ${e.target.value}`) }} aria-label="Platform default language" />
        </Field>
        <div className="row between">
          <div>
            <div className="ez-row-title">Auto-translate new conversations</div>
            <div className="ez-meta">Only affects conversations started after you turn this on. Operators can still switch it per conversation.</div>
          </div>
          <Switch on={tr.auto} onChange={(on) => { setTr({ ...tr, auto: on }); toast(on ? 'New conversations will be translated automatically' : 'Auto-translate turned off') }} label="Auto-translate new conversations" />
        </div>
      </div>
    </Group>
  )
}

/** Saved replies: operators type ! and the name in the chat box to insert one. */
function SavedReplies() {
  const [list, setList] = useStore(savedRepliesStore)
  const [edit, setEdit] = useState(null) // { id?, name, text }
  const clean = (n) => n.trim().toLowerCase().replace(/^!/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '')
  const ok = edit && clean(edit.name) && edit.text.trim()
  const save = () => {
    const row = { id: edit.id ?? `sr${Date.now()}`, name: clean(edit.name), text: edit.text.trim() }
    setList(edit.id ? list.map((r) => (r.id === edit.id ? row : r)) : [...list, row])
    setEdit(null); toast(`Saved reply !${row.name} saved`)
  }
  return (
    <>
      <Group title="Saved replies" desc="Type ! in the chat box to search and insert one. Shared with the whole team."
        actions={<Button size="sm" icon={Plus} onClick={() => setEdit({ name: '', text: '' })}>New saved reply</Button>}>
        <div className="ez-table-scroll">
          <table className="ez-table settings-table">
            <thead><tr><th style={{ width: 180 }}>Shortcut</th><th>Text</th><th style={{ width: 88 }} /></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id}>
                  <td className="ez-mono">!{r.name}</td>
                  <td className="muted small"><div className="settings-clamp">{r.text}</div></td>
                  <td>
                    <span className="row settings-gap4">
                      <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Edit !${r.name}`} onClick={() => setEdit(r)} />
                      <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label={`Delete !${r.name}`} onClick={() => { setList(list.filter((x) => x.id !== r.id)); toast(`Saved reply !${r.name} deleted`) }} />
                    </span>
                  </td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={3} className="muted settings-empty-cell">No saved replies yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Group>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit saved reply' : 'New saved reply'} width={480}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button variant="primary" disabled={!ok} onClick={save}>Save reply</Button></>}>
        {edit && (
          <div className="stack">
            <Field label="Shortcut" hint="Letters, numbers and dashes. Typed after ! in the chat box."><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="refund-policy" aria-label="Shortcut" /></Field>
            <Field label="Text"><Textarea rows={4} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} aria-label="Text" /></Field>
          </div>
        )}
      </Modal>
    </>
  )
}

export function Messaging() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [list, setList] = useState(MESSAGES)
  const [status, setStatus] = useState('all')
  const [type, setType] = useState('All types')
  const [product, setProduct] = useState('All products')
  const [q, setQ] = useState('')
  const [openState, setOpenState] = useState(null)
  const [picking, setPicking] = useState(false)
  // ?m=<id> opens a message (used by links from reports)
  const linked = list.find((m) => String(m.id) === params.get('m'))
  const open = openState ?? linked ?? null
  const setOpen = (m) => { setOpenState(m); if (!m && params.get('m')) setParams({}) }

  const rows = list.filter((m) => (status === 'all' || m.status === status)
    && (type === 'All types' || typeOf(m.type).label === type)
    && (product === 'All products' || productById(m.product)?.name === product)
    && m.name.toLowerCase().includes(q.toLowerCase()))
  const live = list.filter((m) => m.status === 'Live')
  const sent = live.reduce((a, m) => a + m.sent, 0)
  const toggle = (id, on) => { setList(list.map((m) => (m.id === id ? { ...m, status: on ? 'Live' : 'Paused' } : m))); toast(on ? 'Message is live' : 'Message paused') }
  const create = (t) => {
    setPicking(false)
    setOpen({ id: Date.now(), isNew: true, type: t, name: '', product: 'acme-crm', status: 'Draft', audience: [['Page URL', 'contains', '/']], trigger: ['Time on page', '30 s'], cap: CAPS[0], schedule: 'Always',
      title: '', body: '', cta: '', steps: t === 'tour' ? ['', ''] : undefined, sender: 'Rafi Hasan', sent: 0, opened: 0, replied: 0 })
  }
  const save = (m) => {
    const { isNew, ...clean } = m
    setList(isNew ? [clean, ...list] : list.map((x) => (x.id === m.id ? clean : x)))
    setOpen(null)
    toast(clean.status === 'Live' ? `“${clean.name}” is live` : clean.status === 'Scheduled' ? `“${clean.name}” is scheduled` : `“${clean.name}” saved as ${clean.status.toLowerCase()}`)
  }

  return (
    <>
      <SettingsPage wide form={false} title="Messages & triggers" subtitle="Proactive messages shown to visitors and users based on who they are and what they do."
        actions={<>
          <Button icon={Radar} onClick={() => navigate('/inbox/visitors')}>Live visitors</Button>
          <Button icon={ChartColumn} onClick={() => navigate('/reports/visitors')}>Visitors report</Button>
          <Button variant="primary" icon={Plus} onClick={() => setPicking(true)}>New message</Button>
        </>}>
        <div className="ez-stats settings-tight">
          {[['Live messages', live.length], ['Sent, last 30 days', fmt(sent)], ['Open rate', pct(live.reduce((a, m) => a + m.opened, 0), sent)], ['Reply rate', pct(live.reduce((a, m) => a + m.replied, 0), sent)]].map(([l, v]) => (
            <div key={l} className="ez-stat-cell"><div className="ez-stat-cell__label">{l}</div><div className="ez-stat-cell__value"><span className="ez-stat">{v}</span></div></div>
          ))}
        </div>
        <section className="ez-table-wrap">
          <div className="ez-table-toolbar settings-toolbar">
            <Input icon={Search} placeholder="Search messages" value={q} onChange={(e) => setQ(e.target.value)} />
            <Select value={type} onChange={(e) => setType(e.target.value)} options={['All types', ...TYPES.map((t) => t.label)]} />
            <Select value={product} onChange={(e) => setProduct(e.target.value)} options={['All products', ...ALL_PRODUCTS.map((p) => p.name)]} />
            <div className="grow" />
            <Segmented value={status} onChange={setStatus} items={[{ id: 'all', label: 'All' }, { id: 'Live', label: 'Live' }, { id: 'Scheduled', label: 'Scheduled' }, { id: 'Paused', label: 'Paused' }, { id: 'Draft', label: 'Drafts' }]} />
          </div>
          <div className="ez-table-scroll">
            <table className="ez-table settings-table settings-msgs">
              <thead><tr><th>Message</th><th>Audience</th><th>Trigger</th><th style={{ textAlign: 'right' }}>Sent</th><th style={{ textAlign: 'right' }}>Opened</th><th style={{ textAlign: 'right' }}>Replied</th><th style={{ width: 90 }}>Status</th></tr></thead>
              <tbody>
                {rows.map((m) => {
                  const p = productById(m.product)
                  return (
                    <tr key={m.id} className="clickable" onClick={() => setOpen(m)}>
                      <td>
                        <div className="ez-row-title">{m.name}</div>
                        <div className="row settings-gap10"><TypeLabel type={m.type} /><span className="row xs muted settings-gap4"><span className="settings-swatch settings-swatch--sm" style={{ background: p.color }} />{p.name}</span></div>
                      </td>
                      <td className="muted small"><div className="settings-clamp">{m.audience.map((a) => `${a[0]} ${a[1]} ${a[2]}`).join(' · ')}</div></td>
                      <td className="small"><div>{m.trigger[0]}{m.trigger[1] && <span className="muted"> · {m.trigger[1]}</span>}</div><div className="ez-meta">{m.cap}{m.schedule !== 'Always' && ` · ${m.schedule}`}</div></td>
                      <td className="ez-num settings-num">{m.sent ? fmt(m.sent) : '—'}</td>
                      <td className="ez-num settings-num">{m.sent ? <>{pct(m.opened, m.sent)}</> : '—'}</td>
                      <td className="ez-num settings-num">{m.sent ? <>{pct(m.replied, m.sent)}<div className="muted">{fmt(m.replied)}</div></> : '—'}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        {m.status === 'Live' || m.status === 'Paused'
                          ? <span className="row settings-gap6"><Switch key={m.status} on={m.status === 'Live'} onChange={(v) => toggle(m.id, v)} label={`${m.name} live`} /><span className="xs muted">{m.status}</span></span>
                          : <Chip tone={STATUS_TONE[m.status]}>{m.status}</Chip>}
                      </td>
                    </tr>
                  )
                })}
                {rows.length === 0 && <tr><td colSpan={7} className="muted settings-empty-cell">No messages match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <SavedReplies />
        <Translation />
        <Group title="Global limits" desc="Applied on top of each message’s own frequency." pad>
          <div className="grid g2">
            <Field label="Max proactive messages per person"><Select defaultValue="2 per day" options={['1 per day', '2 per day', '3 per day', 'No limit']} /></Field>
            <Field label="Wait between messages"><Select defaultValue="10 minutes" options={['2 minutes', '10 minutes', '1 hour']} /></Field>
          </div>
        </Group>
      </SettingsPage>

      <Modal open={picking} onClose={() => setPicking(false)} title="New message" width={520}>
        <div className="settings-typegrid">
          {TYPES.map((t) => (
            <button key={t.id} onClick={() => create(t.id)}>
              <span className="settings-ch-ic settings-ch-ic--32"><t.icon strokeWidth={1.8} aria-hidden="true" /></span>
              <span className="grow"><b>{t.label}</b><span className="muted xs">{{ chat: 'From an agent, in the widget', banner: 'Bar at the top of the page', popup: 'Centered announcement', tour: 'Step-by-step tips in your app', nps: '0–10 recommend score', csat: '1–5 satisfaction rating', cart: 'When a cart is left idle', post: 'After an order event', inapp: 'Inside your logged-in app', changelog: 'Release notes for users' }[t.id]}</span></span>
            </button>
          ))}
        </div>
      </Modal>
      {open && <Editor key={open.id} msg={open} onClose={() => setOpen(null)} onSave={save} onReport={() => navigate('/reports/visitors')} onDelete={(id) => { toast(`“${open.name}” deleted`); setList(list.filter((m) => m.id !== id)); setOpen(null) }} />}
    </>
  )
}
