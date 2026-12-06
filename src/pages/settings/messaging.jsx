// Messages & triggers: proactive messages (chat, banner, popup, tour, surveys, abandoned cart, post-purchase)
// with audience, trigger, frequency, schedule and stats; editor drawer with live preview.
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, X, Pencil, Trash2, MessageCircle, PanelTop, AppWindow, Footprints, Gauge, Star, ShoppingCart, Package, Search, Smartphone, Megaphone, ChartColumn, Radar } from 'lucide-react'
import { Button, Chip, Input, Select, Switch, Segmented, Tabs, Drawer, Field, Textarea, Avatar, Modal, rowKeys } from '../../components/ui'
import { SettingsPage, Group, ToggleChips, useDraft, formStore } from './kit'
import { messagesStore, MESSAGE_CAPS } from './stores'
import { ALL_PRODUCTS, productById, useProducts } from './catalog'
import { toast, toastUndo, useStore } from './toast'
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
const CAPS = MESSAGE_CAPS

const limitsStore = formStore('message-limits', { max: '2 per day', wait: '10 minutes' })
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
  const products = useProducts()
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
        <Button disabled={!m.name.trim()} onClick={() => onSave({ ...m, status: m.status === 'Live' ? 'Paused' : 'Draft' })}>{m.status === 'Live' ? 'Pause' : 'Save draft'}</Button>
        <Button variant="primary" disabled={!m.name.trim()} onClick={() => onSave({ ...m, status: m.schedule === 'Always' || m.schedule.startsWith('Week') ? 'Live' : 'Scheduled' })}>{m.status === 'Live' ? 'Save' : 'Set live'}</Button>
      </>}>
      <div className="stack settings-gap16">
        <Preview m={m} />
        <Tabs value={tab} onChange={setTab} items={[{ id: 'content', label: 'Message' }, { id: 'audience', label: 'Audience' }, { id: 'when', label: 'Trigger and schedule' }]} className="settings-drawer-tabs" />

        {tab === 'content' && (
          <div className="stack">
            <Field label="Name"><Input value={m.name} onChange={set('name')} placeholder="e.g. Help on the pricing page" /></Field>
            <div className="grid g2">
              <Field label="Type"><Select value={typeOf(m.type).label} onChange={(e) => setM({ ...m, type: TYPES.find((t) => t.label === e.target.value).id })} options={TYPES.map((t) => t.label)} /></Field>
              <Field label="Product"><Select value={productById(m.product)?.name} onChange={(e) => setM({ ...m, product: products.find((p) => p.name === e.target.value).id })} options={products.map((p) => p.name)} /></Field>
            </div>
            {['chat', 'cart', 'post'].includes(m.type) && <Field label="Send as"><Select value={m.sender} onChange={set('sender')} options={['Rafi Hasan', 'Sara Ali', 'Tanvir Ahmed', `${productById(m.product)?.name} team`, m.sender].filter((v, i, a) => a.indexOf(v) === i)} /></Field>}
            {['popup', 'inapp', 'changelog', 'nps', 'csat'].includes(m.type) && <Field label={['nps', 'csat'].includes(m.type) ? 'Question' : 'Title'}><Input value={m.title} onChange={set('title')} /></Field>}
            {m.type === 'tour' ? (
              <Field label="Steps" hint="Each step points at an element on the page: an id (#new-pipeline) or a class (.deal-card).">
                <div className="stack sm">
                  {(m.steps ?? ['']).map((s, i) => (
                    <div key={i} className="row"><span className="settings-step-n">{i + 1}</span>
                      <Input value={s} onChange={(e) => setM({ ...m, steps: m.steps.map((x, k) => (k === i ? e.target.value : x)) })} placeholder="Step text" aria-label={`Step ${i + 1} text`} />
                      <Input className="mono settings-w150" value={m.targets?.[i] ?? ''} onChange={(e) => { const t = [...(m.targets ?? [])]; t[i] = e.target.value; setM({ ...m, targets: t }) }} placeholder="#element or .class" aria-label={`Step ${i + 1} points at`} />
                      <Button size="sm" variant="ghost" iconOnly icon={X} aria-label="Remove step" onClick={() => setM({ ...m, steps: m.steps.filter((_, k) => k !== i), targets: (m.targets ?? []).filter((_, k) => k !== i) })} />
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
                <Field label="Button action"><Select value={m.action ?? 'Open chat'} onChange={set('action')} options={['Open chat', 'Open URL', 'Collect email', 'Dismiss']} /></Field>
              </div>
            )}
            {m.type === 'cart' && <div className="row between small"><span>Show cart items in the message</span><Switch on={m.showCart !== false} onChange={set('showCart')} label="Show cart items" /></div>}
            {m.type === 'post' && <Field label="If the customer is not on the site" hint="WhatsApp needs an approved template."><Select value={m.via ?? 'Email'} onChange={set('via')} options={['Email', 'WhatsApp template: follow_up_after_chat', 'SMS', 'Do not send']} /></Field>}
          </div>
        )}

        {tab === 'audience' && (
          <div className="stack">
            <div className="row between"><span className="small muted">Show to people who match</span><Segmented value={m.match ?? 'All'} onChange={set('match')} items={['All', 'Any']} /></div>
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
            <Field label="Goal" hint="Counted as converted when it happens within 24 hours. Shown in Reports › Visitors and proactive."><Select value={m.goal ?? 'None'} onChange={set('goal')} options={[...new Set(['None', 'Trial started', 'Order placed', 'Demo booked', 'Plan upgraded', 'Survey answered', 'Reply received', m.goal ?? 'None'])]} /></Field>
            <Field label="Frequency"><Select value={m.cap} onChange={set('cap')} options={[...new Set([...CAPS, m.cap])]} /></Field>
            {['chat', 'cart'].includes(m.type) && <div className="row between small"><span>Only when agents are online</span><Switch on={!!m.online} onChange={set('online')} label="Only when online" /></div>}
            <div className="row between small"><span>Don’t show while a chat is open</span><Switch on={m.hideInChat !== false} onChange={set('hideInChat')} label="Hide during chat" /></div>
            <div className="row between small"><span>Stop after the person replies or converts</span><Switch on={m.stopOnGoal !== false} onChange={set('stopOnGoal')} label="Stop on goal" /></div>
            <div className="divider" />
            <Field label="Schedule">
              <Segmented value={m.schedule === 'Always' ? 'always' : 'range'} onChange={(v) => setM({ ...m, schedule: v === 'always' ? 'Always' : m.schedule === 'Always' ? '18 Nov – 30 Nov' : m.schedule })}
                items={[{ id: 'always', label: 'Always' }, { id: 'range', label: 'Date range' }]} />
            </Field>
            {m.schedule !== 'Always' && (
              <>
                <Input value={m.schedule} onChange={set('schedule')} />
                <Field label="Days"><ToggleChips items={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} value={m.days ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} onChange={set('days')} /></Field>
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
  const [list, setList] = useStore(messagesStore)
  const products = useProducts()
  const limits = useDraft(limitsStore)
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
      title: '', body: '', cta: '', steps: t === 'tour' ? ['', ''] : undefined, targets: t === 'tour' ? ['', ''] : undefined, goal: 'None', sender: 'Rafi Hasan', sent: 0, opened: 0, replied: 0, converted: 0 })
  }
  const save = (m) => {
    const { isNew, ...rest } = m
    const clean = { ...rest, name: rest.name.trim() }
    setList(isNew ? [clean, ...list] : list.map((x) => (x.id === m.id ? clean : x)))
    setOpen(null)
    toast(clean.status === 'Live' ? `“${clean.name}” is live` : clean.status === 'Scheduled' ? `“${clean.name}” is scheduled` : `“${clean.name}” saved as ${clean.status.toLowerCase()}`)
  }

  return (
    <>
      <SettingsPage wide drafts={limits} title="Messages & triggers" subtitle="Proactive messages shown to visitors and users based on who they are and what they do."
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
            <Select value={product} onChange={(e) => setProduct(e.target.value)} options={['All products', ...products.map((p) => p.name)]} />
            <div className="grow" />
            <Segmented value={status} onChange={setStatus} items={[{ id: 'all', label: 'All' }, { id: 'Live', label: 'Live' }, { id: 'Scheduled', label: 'Scheduled' }, { id: 'Paused', label: 'Paused' }, { id: 'Draft', label: 'Drafts' }]} />
          </div>
          <div className="ez-table-scroll">
            <table className="ez-table settings-table settings-msgs">
              <thead><tr><th>Message</th><th>Audience</th><th>Trigger</th><th style={{ textAlign: 'right' }}>Sent</th><th style={{ textAlign: 'right' }}>Opened</th><th style={{ textAlign: 'right' }}>Replied</th><th style={{ width: 90 }}>Status</th></tr></thead>
              <tbody>
                {rows.map((m) => {
                  const p = productById(m.product) ?? { name: 'No product', color: 'var(--border-default)' }
                  return (
                    <tr key={m.id} className="clickable" onClick={() => setOpen(m)} {...rowKeys(() => setOpen(m))}>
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
            <Field label="Max proactive messages per person"><Select value={limits.value.max} onChange={(e) => limits.patch({ max: e.target.value })} options={['1 per day', '2 per day', '3 per day', 'No limit']} /></Field>
            <Field label="Wait between messages"><Select value={limits.value.wait} onChange={(e) => limits.patch({ wait: e.target.value })} options={['2 minutes', '10 minutes', '1 hour']} /></Field>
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
      {open && <Editor key={open.id} msg={open} onClose={() => setOpen(null)} onSave={save} onReport={() => navigate(`/reports/visitors?m=${open.id}`)} onDelete={(id) => { const at = list.findIndex((m) => m.id === id); const gone = list[at]; setList(list.filter((m) => m.id !== id)); setOpen(null); toastUndo(`“${gone.name}” deleted`, () => messagesStore.set((l) => [...l.slice(0, at), gone, ...l.slice(at)])) }} />}
    </>
  )
}
