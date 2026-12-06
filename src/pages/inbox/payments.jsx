// Payment links in chat + Meta ad attribution.
// EzyDesk never holds money: a link opens the gateway's own checkout. Gateways are the ones Acme
// connected under Settings → Integrations → Payments (Stripe, ShurjoPay, SSLCommerz).
import { useState } from 'react'
import { CreditCard, Copy, Check, Send, Ban, ExternalLink, Megaphone, Link2 } from 'lucide-react'
import { Button, Chip, Field, Input, Modal, Segmented, cx } from '../../components/ui'
import { ORDERS_BY_EMAIL, orderTotal } from './ordersData'
import { channelById } from './threadChannels'
import { firstName } from './bits'

export const GATEWAYS = [
  { id: 'stripe', label: 'Stripe', currencies: ['USD'], txn: () => `pi_3Q${rand(6)}${rand(6)}` },
  { id: 'shurjopay', label: 'ShurjoPay', currencies: ['BDT'], txn: () => `SP${stamp()}${rand(4)}` },
  { id: 'sslcommerz', label: 'SSLCommerz', currencies: ['BDT', 'USD'], txn: () => `SSLCZ${stamp()}${rand(4)}` },
]
export const gatewayById = (id) => GATEWAYS.find((g) => g.id === id) ?? GATEWAYS[0]
const EXPIRY = ['1 hour', '24 hours', '3 days', '7 days']
const PAY_HOST = 'pay.ezydesk.app/acme'
export const payLink = (id) => `${PAY_HOST}/${id}`

// Channels that can show a rich card. SMS and email get plain text with the link.
const RICH = ['chat', 'messenger', 'instagram', 'whatsapp', 'telegram', 'viber', 'discord']

const rand = (n) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 34)]).join('')
const stamp = () => '2611171' + String(Math.floor(Math.random() * 1000)).padStart(3, '0')

export const fmtMoney = (amount, currency) => {
  const n = Number(amount) || 0
  const digits = Number.isInteger(n) && currency === 'BDT' ? 0 : 2
  const s = n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: 2 })
  return currency === 'BDT' ? `৳${s}` : `$${s}`
}

export const PAY_STATUS = {
  sent: { label: 'Sent', tone: 'info' },
  opened: { label: 'Opened', tone: 'warn' },
  paid: { label: 'Paid', tone: 'ok' },
  failed: { label: 'Failed', tone: 'bad' },
  expired: { label: 'Expired', tone: undefined },
  cancelled: { label: 'Cancelled', tone: undefined },
}
export const isLive = (s) => s === 'sent' || s === 'opened' || s === 'failed'

let nextPay = 1043
export const newPayId = () => `PL-${nextPay++}`

export const customerText = (p, name) =>
  `Hi ${name}, here is your payment link for ${p.desc}: ${fmtMoney(p.amount, p.currency)}. Pay securely via ${gatewayById(p.gateway).label}: https://${payLink(p.id)} · expires in ${p.expiry}.`

/* ---------------------------------------------------------------- Request payment modal */
export function PaymentModal({ open, onClose, t, onSend }) {
  const c = t.contact
  const orders = (c.email && ORDERS_BY_EMAIL[c.email]?.orders) || []
  const bd = c.country === 'Bangladesh'
  const [gateway, setGateway] = useState(bd ? 'shurjopay' : 'stripe')
  const [currency, setCurrency] = useState(bd ? 'BDT' : 'USD')
  const [amount, setAmount] = useState('')
  const [desc, setDesc] = useState('')
  const [link, setLink] = useState('none')
  const [invoice, setInvoice] = useState('')
  const [expiry, setExpiry] = useState('24 hours')
  const [previewId] = useState(() => `PL-${nextPay}`)

  const g = gatewayById(gateway)
  const pickGateway = (id) => {
    const ng = gatewayById(id)
    setGateway(id)
    if (!ng.currencies.includes(currency)) setCurrency(ng.currencies[0])
  }
  const pickLink = (v) => {
    setLink(v)
    const o = orders.find((x) => x.no === v)
    if (o) {
      if (currency === 'USD' && !amount) setAmount(String(orderTotal(o) - (o.refunded || 0)))
      if (!desc) setDesc(`order ${o.no}`)
    }
  }
  const order = orders.find((x) => x.no === link)
  const valid = Number(amount) > 0 && desc.trim() && (link !== 'invoice' || invoice.trim())
  const draft = {
    id: previewId, amount: Number(amount) || 0, currency, gateway, desc: desc.trim() || '…', expiry,
    order: order?.no, invoice: link === 'invoice' ? invoice.trim() : undefined,
  }
  const rich = RICH.includes(t.channel)
  const ch = channelById(t.channel)

  return (
    <Modal open={open} onClose={onClose} title="Request payment" width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={Send} disabled={!valid} onClick={() => onSend({ ...draft, desc: desc.trim() })}>Send payment link</Button></>}>
      <div className="stack">
        <div className="grid g2">
          <Field label="Gateway" hint={`Connected under Settings → Integrations → Payments`}>
            <select className="vela-input ez-kit-control ez-kit-select select" value={gateway} onChange={(e) => pickGateway(e.target.value)}>
              {GATEWAYS.map((x) => <option key={x.id} value={x.id}>{x.label} · {x.currencies.join(' / ')}</option>)}
            </select>
          </Field>
          <div className="row inbox-pay-amt" style={{ gap: 8, alignItems: 'flex-start' }}>
            <Field label="Amount">
              <Input type="number" min="0" step={currency === 'BDT' ? '1' : '0.01'} placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="Currency">
              <select className="vela-input ez-kit-control ez-kit-select select" value={currency} onChange={(e) => setCurrency(e.target.value)} disabled={g.currencies.length === 1}>
                {g.currencies.map((x) => <option key={x}>{x}</option>)}
              </select>
            </Field>
          </div>
        </div>
        <Field label="What it's for"><Input placeholder="e.g. Import duty and delivery for order #4852" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
        <div className="grid g2">
          <Field label="Link to order or invoice (optional)">
            <select className="vela-input ez-kit-control ez-kit-select select" value={link} onChange={(e) => pickLink(e.target.value)}>
              <option value="none">None</option>
              {orders.map((o) => <option key={o.no} value={o.no}>Order {o.no} · ${orderTotal(o).toFixed(2)}</option>)}
              <option value="invoice">Invoice number…</option>
            </select>
          </Field>
          {link === 'invoice'
            ? <Field label="Invoice"><Input className="mono" placeholder="INV-20931" value={invoice} onChange={(e) => setInvoice(e.target.value)} /></Field>
            : <div />}
        </div>
        <Field label="Link expires in"><Segmented value={expiry} onChange={setExpiry} items={EXPIRY} /></Field>

        <div>
          <div className="ez-overline" style={{ marginBottom: 6 }}>
            {rich ? `Preview in ${ch.label}` : `Plain text in ${ch.label}`}
          </div>
          {rich
            ? <div className="ez-thread-card inbox-p-preview"><div className="inbox-p-body"><PaymentCardBody p={{ ...draft, status: 'sent' }} preview /></div></div>
            : <div className="ez-bubble ez-bubble--agent inbox-tpl-preview">{customerText(draft, firstName(t.name))}</div>}
          <div className="ez-meta" style={{ marginTop: 6, whiteSpace: 'normal' }}>
            {rich ? '' : `${ch.label} can't show cards, so ${firstName(t.name)} gets the link as text. `}The customer pays on the {g.label} checkout. EzyDesk never holds the money.
          </div>
        </div>
      </div>
    </Modal>
  )
}

/* ---------------------------------------------------------------- Payment card in the thread */
function PaymentCardBody({ p, preview }) {
  const st = PAY_STATUS[p.status]
  return (
    <>
      <div className="inbox-p-head">
        <span className="ez-overline row" style={{ gap: 6 }}><CreditCard size={14} strokeWidth={1.8} aria-hidden="true" />Payment request</span>
        <Chip tone={st.tone}>{st.label}</Chip>
      </div>
      <div className="inbox-p-amt">{fmtMoney(p.amount, p.currency)}</div>
      <div className="inbox-p-desc">{p.desc}</div>
      {(p.order || p.invoice) && <div className="ez-meta">{p.order ? <>Order <span className="ez-mono">{p.order}</span> · Acme Store</> : <>Invoice <span className="ez-mono">{p.invoice}</span></>}</div>}
      <div className={cx('inbox-p-link', preview && 'muted')}><Link2 size={14} strokeWidth={1.8} aria-hidden="true" /><span className="truncate">{payLink(p.id)}</span></div>
      <div className="ez-meta">via {gatewayById(p.gateway).label} · <span className="ez-mono">{p.currency}</span>{p.status === 'sent' || p.status === 'opened' ? ` · expires in ${p.expiry}` : ''}</div>
    </>
  )
}

export function PaymentCard({ m, onAction }) {
  const p = m.pay
  const [copied, setCopied] = useState(false)
  const copy = () => {
    try { navigator.clipboard?.writeText(`https://${payLink(p.id)}`).catch(() => {}) } catch { /* clipboard unavailable */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }
  const when = {
    sent: `Sent · ${p.statusAt ?? m.at}`,
    opened: `Opened by customer · ${p.statusAt}`,
    paid: `Paid · ${p.statusAt}${p.txn ? ` · TXN ${p.txn}` : ''}`,
    failed: `Payment failed · ${p.statusAt}`,
    expired: `Expired · ${p.statusAt}`,
    cancelled: `Cancelled · ${p.statusAt}`,
  }[p.status]
  return (
    <div className={cx('ez-thread-card', 'inbox-p-card', p.status)}>
      <div className="inbox-p-body">
        <PaymentCardBody p={p} />
        <div className={cx('inbox-p-when', p.status === 'paid' && 'ok')}>{when}</div>
      </div>
      <div className="inbox-p-actions">
        <Button size="sm" variant="ghost" icon={copied ? Check : Copy} onClick={copy}>{copied ? 'Copied' : 'Copy link'}</Button>
        {isLive(p.status) && <Button size="sm" variant="ghost" icon={Send} onClick={() => onAction('resend', p.id)}>Resend</Button>}
        {isLive(p.status) && <Button size="sm" variant="ghost" icon={Ban} onClick={() => onAction('cancel', p.id)}>Cancel link</Button>}
      </div>
      <div className="inbox-card-foot">Payment link · {m.by} · <span className="ez-mono">{m.at}</span></div>
    </div>
  )
}

/* ---------------------------------------------------------------- Contact panel blocks */
export const paymentsIn = (t) => t.messages.filter((m) => m.k === 'payment').map((m) => m.pay)

export function PaymentsList({ pays }) {
  return (
    <div className="stack sm">
      {[...pays].reverse().map((p) => (
        <div key={p.id} className="inbox-p-row">
          <CreditCard size={16} strokeWidth={1.8} className="inbox-icon" aria-hidden="true" />
          <span className="grow" style={{ minWidth: 0 }}>
            <span className="ez-row-title" style={{ display: 'block' }}><span className="ez-mono">{fmtMoney(p.amount, p.currency)}</span> <span className="muted">· {gatewayById(p.gateway).label}</span></span>
            <span className="ez-meta" style={{ display: 'block' }}><span className="ez-mono">{p.id}</span> · {p.desc}</span>
          </span>
          <Chip tone={PAY_STATUS[p.status].tone}>{PAY_STATUS[p.status].label}</Chip>
        </div>
      ))}
    </div>
  )
}

export function AdChip({ ad }) {
  return <span className="inbox-ad" title={`${ad.type} · ${ad.campaign}`}><Megaphone size={14} strokeWidth={1.8} aria-hidden="true" /><span className="truncate">From ad · {ad.adName}</span></span>
}

export function AdAttribution({ ad }) {
  const [note, setNote] = useState(false)
  return (
    <>
      <dl className="ez-facts inbox-facts">
        {[['Platform', `${ad.platform} · ${ad.type}`], ['Campaign', ad.campaign], ['Ad set', ad.adSet], ['Ad name', ad.adName], ['Clicked at', <span className="ez-mono">{ad.clickedAt}</span>]]
          .map(([k, v]) => <div key={k} className="inbox-fact"><dt>{k}</dt><dd title={typeof v === 'string' ? v : undefined}>{v}</dd></div>)}
      </dl>
      <div className="row" style={{ marginTop: 10, gap: 6 }}>
        <Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => setNote(true)}>Open in Ads Manager</Button>
      </div>
      {note && <div className="ez-meta" style={{ marginTop: 4, whiteSpace: 'normal' }} role="status">Would open Meta Ads Manager for ad <span className="ez-mono">{ad.adId}</span> (not in this preview).</div>}
    </>
  )
}
