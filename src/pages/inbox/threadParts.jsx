// Conversation building blocks for multi-channel threads: email messages, stories, product cards,
// scheduled messages, and the composer modals (WhatsApp templates, product picker, custom send time).
import { useState } from 'react'
import { Ellipsis, Split, Image, Package, ExternalLink, Clock, Send, Search, Paperclip, Mail } from 'lucide-react'
import { Avatar, Button, Chip, Field, Input, Menu, MenuItem, Modal, cx } from '../../components/ui'
import { WA_TEMPLATES, SHOP_PRODUCTS } from './data'
import { channelById, Instagram, MAILBOX } from './threadChannels'
import { firstName } from './bits'

export const fillTemplate = (tpl, vals) => tpl.body.replace(/\{\{(\d)\}\}/g, (_, n) => vals[n - 1] || `{{${n}}}`)

/* hover menu on a customer message */
export function MsgMenu({ onSplit }) {
  return (
    <span className="inbox-msg-menu">
      <Menu width={240} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label="Message actions" />}>
        <MenuItem icon={Split} onClick={onSplit}>Split into new conversation</MenuItem>
      </Menu>
    </span>
  )
}

/* email message, rendered like a mail client */
export function EmailMessage({ m, t, onSplit }) {
  const [quoted, setQuoted] = useState(false)
  const inbound = m.k === 'in'
  const mailbox = MAILBOX[t.product]
  const from = inbound ? t.name : m.by
  return (
    <div className={cx('inbox-mail', inbound ? 'in' : 'out')}>
      <div className="inbox-mail-head">
        <Avatar name={inbound ? t.contact.avatarName : m.by} size={32} />
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="ez-row-title">{from} <span className="inbox-mail-addr">{inbound ? `<${t.contact.email}>` : `via ${mailbox}`}</span></div>
          <div className="ez-meta">to {inbound ? mailbox : t.contact.email}</div>
        </div>
        <span className="ez-conv__time">{m.at}</span>
        {inbound && onSplit && <MsgMenu onSplit={onSplit} />}
      </div>
      <div className="inbox-mail-body">{m.text}</div>
      {m.files?.length > 0 && (
        <div className="row wrap inbox-mail-files">
          {m.files.map((f) => <span key={f} className="vela-tag"><Paperclip size={14} strokeWidth={1.8} aria-hidden="true" />{f}</span>)}
        </div>
      )}
      {m.quoted && (
        <div className="inbox-mail-quote">
          <button type="button" className="inbox-mail-dots" onClick={() => setQuoted((q) => !q)} aria-expanded={quoted} aria-label={quoted ? 'Hide quoted text' : 'Show quoted text'} title={quoted ? 'Hide quoted text' : 'Show quoted text'}>
            <Ellipsis size={14} strokeWidth={1.8} aria-hidden="true" />
          </button>
          {quoted && <pre className="inbox-mail-quoted">{m.quoted}</pre>}
        </div>
      )}
    </div>
  )
}

/* Instagram story reply / mention preview */
export function StoryBlock({ story, name }) {
  return (
    <div className="inbox-story">
      <div className="inbox-story-thumb"><Instagram size={16} /></div>
      <div className="ez-meta" style={{ whiteSpace: 'normal' }}>
        <div>{story.kind === 'mention' ? `${firstName(name)} mentioned you in their story` : 'Replied to your story'}</div>
        <div>"{story.caption}" · stories expire after 24 hours</div>
      </div>
    </div>
  )
}

/* product card */
export function ProductCardBubble({ m }) {
  const p = m.product
  return (
    <div className="ez-thread-card inbox-card">
      <div className="inbox-pcard-img"><Image size={24} strokeWidth={1.8} aria-hidden="true" /></div>
      <div className="inbox-card-body">
        <div className="ez-row-title">{p.name}</div>
        <div className="ez-mono inbox-card-money">{p.price}</div>
        <div className="inbox-card-link"><ExternalLink size={14} strokeWidth={1.8} aria-hidden="true" /><span className="truncate">shop.acme.com/products/{p.slug.split('?')[0]}</span></div>
      </div>
      <div className="inbox-card-foot">Product card · {m.by} · <span className="ez-mono">{m.at}</span></div>
    </div>
  )
}

/* scheduled (not yet sent) message */
export function ScheduledBubble({ m, onCancel, onSendNow }) {
  return (
    <div className="inbox-line out">
      <div className="ez-bubble ez-bubble--agent inbox-sched">
        <div className="inbox-bubble-label"><Clock strokeWidth={1.8} aria-hidden="true" />Scheduled · <span className="ez-mono">{m.when}</span></div>
        <div className="inbox-text">{m.text}</div>
        <div className="ez-bubble__meta row" style={{ gap: 8 }}>
          <span>{m.by} · not sent yet</span>
          <span className="grow" />
          <button type="button" className="inbox-link" onClick={onSendNow}>Send now</button>
          <button type="button" className="inbox-link" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  )
}

/* WhatsApp window indicator (composer head) */
export function WaWindow({ wa }) {
  if (!wa) return null
  return wa.open
    ? <Chip tone="ok" title={`Window closes at ${wa.closesAt}`}><Clock strokeWidth={1.8} aria-hidden="true" />24h window · <span className="ez-mono">{wa.left}</span> left</Chip>
    : <Chip tone="warn" title="Customer has not written in 24 hours"><Clock strokeWidth={1.8} aria-hidden="true" />Window closed <span className="ez-mono">{wa.closedAt}</span> · templates only</Chip>
}

export function TemplateModal({ open, onClose, t, onSend }) {
  const [id, setId] = useState(WA_TEMPLATES[0].id)
  const tpl = WA_TEMPLATES.find((x) => x.id === id)
  const defaults = { 'Customer name': firstName(t.name), 'Order number': '#4835', Topic: 'order #4835 held at customs', Carrier: 'DHL Express', 'Tracking link': 'shop.acme.com/track/4835', 'Label link': 'shop.acme.com/returns/4835' }
  const [vals, setVals] = useState({})
  const get = (tp) => tp.vars.map((v, i) => vals[`${tp.id}.${i}`] ?? defaults[v] ?? '')
  const cur = get(tpl)
  return (
    <Modal open={open} onClose={onClose} title="Send WhatsApp template" width={620}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Send} disabled={cur.some((v) => !v.trim())} onClick={() => onSend(tpl, fillTemplate(tpl, cur))}>Send template</Button></>}>
      <div className="inbox-tpl">
        <div className="inbox-tpl-list">
          {WA_TEMPLATES.map((x) => (
            <button type="button" key={x.id} className="inbox-tpl-item" aria-current={x.id === id ? 'true' : undefined} onClick={() => setId(x.id)}>
              <span className="ez-mono truncate">{x.id}</span>
              <span className="ez-meta">{x.category} · {x.lang}</span>
            </button>
          ))}
        </div>
        <div className="grow stack" style={{ minWidth: 0 }}>
          <div className="row wrap" style={{ gap: 6 }}><Chip tone="ok">Approved</Chip><span className="ez-meta">{tpl.category} · Acme Store · <span className="ez-mono">+1 415 555 0142</span></span></div>
          {tpl.vars.map((v, i) => (
            <Field key={`${tpl.id}.${i}`} label={`{{${i + 1}}} ${v}`}>
              <Input value={cur[i]} onChange={(e) => setVals((s) => ({ ...s, [`${tpl.id}.${i}`]: e.target.value }))} />
            </Field>
          ))}
          <div>
            <div className="ez-overline" style={{ marginBottom: 6 }}>Preview</div>
            <div className="ez-bubble ez-bubble--agent inbox-tpl-preview">{fillTemplate(tpl, cur)}</div>
          </div>
          {tpl.category === 'Marketing' && <p className="ez-meta">Marketing templates are only sent to contacts who opted in.</p>}
        </div>
      </div>
    </Modal>
  )
}

export function ProductPickerModal({ open, onClose, onPick }) {
  const [q, setQ] = useState('')
  const list = SHOP_PRODUCTS.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <Modal open={open} onClose={onClose} title="Send product card" width={480}>
      <div className="stack">
        <div className="row ez-meta" style={{ gap: 6 }}><Package size={14} strokeWidth={1.8} aria-hidden="true" />Acme Store · Shopify · synced <span className="ez-mono">10:30</span></div>
        <Input icon={Search} placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        <div className="inbox-merge-list">
          {list.map((p) => (
            <button type="button" key={p.id} className="inbox-merge-row" onClick={() => onPick(p)}>
              <span className="inbox-pthumb"><Image size={16} strokeWidth={1.8} aria-hidden="true" /></span>
              <span className="grow" style={{ minWidth: 0 }}>
                <span className="ez-row-title" style={{ display: 'block' }}>{p.name}</span>
                <span className={cx('ez-meta', p.out && 'inbox-warn')}>{p.stock}</span>
              </span>
              <span className="ez-mono">{p.price}</span>
            </button>
          ))}
          {!list.length && <div className="ez-meta" style={{ padding: 12 }}>No products found.</div>}
        </div>
      </div>
    </Modal>
  )
}

export function ScheduleModal({ open, onClose, onPick, t }) {
  const [date, setDate] = useState('2026-11-18')
  const [time, setTime] = useState('09:00')
  const label = () => {
    const d = new Date(`${date}T00:00`)
    return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`
  }
  return (
    <Modal open={open} onClose={onClose} title="Send later" width={400}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Clock} disabled={!date || !time} onClick={() => onPick(label())}>Schedule</Button></>}>
      <div className="stack">
        <div className="grid g2">
          <Field label="Date"><Input type="date" value={date} min="2026-11-17" onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Time (your time, GMT+6)"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        </div>
        <p className="ez-meta">{firstName(t.name)}'s local time is <span className="ez-mono">{t.contact.localTime}</span> now.</p>
      </div>
    </Modal>
  )
}

/* "via Email" label for a message that came in on another channel */
export const ViaChannel = ({ ch }) => {
  const c = channelById(ch)
  return <span className="inbox-via">{ch === 'email' ? <Mail size={12} strokeWidth={1.8} aria-hidden="true" /> : <c.Icon size={12} />}via {c.label}</span>
}

