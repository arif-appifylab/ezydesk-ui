// Contact panel additions: Orders tab (Gorgias-style, Shopify), SaaS attributes & events, channels used.
import { useEffect, useState } from 'react'
import { ChevronDown, Ellipsis, ExternalLink, Undo2, CircleX, MapPin, Send, TicketPercent, Check, X, Truck } from 'lucide-react'
import { Button, Chip, Checkbox, Field, Input, Menu, MenuItem, Modal, Segmented, Select, cx } from '../../components/ui'
import { STORE, ORDERS_BY_EMAIL, CARRIERS, orderTotal, money } from './ordersData'
import { SAAS_BY_EMAIL, CHANNELS_BY_EMAIL } from './profileData'
import { channelById } from './threadChannels'
import { productById } from './bits'
import './inbox-extra.css'

const ME = 'Rafi Hasan'
const note = (text) => ({ k: 'sys', vis: 'agent', icon: 'shop', text, at: 'Just now' })

export const hasStore = (c) => !!(c.email && ORDERS_BY_EMAIL[c.email])
export const orderCount = (c) => ORDERS_BY_EMAIL[c.email]?.orders.length ?? 0

const PAY_TONE = { Paid: 'ok', Pending: 'warn', Refunded: undefined, 'Partially refunded': 'warn' }
const FUL_TONE = { Unfulfilled: 'warn', 'In transit': 'info', Delivered: 'ok', Cancelled: 'bad' }

// ---------------------------------------------------------------- Orders tab
export function OrdersTab({ t, addEvent }) {
  const c = t.contact
  const src = ORDERS_BY_EMAIL[c.email]
  const [orders, setOrders] = useState(() => structuredClone(src.orders))
  const [open, setOpen] = useState(() => src.orders[0]?.no)
  const [modal, setModal] = useState(null) // { kind, order }
  const [done, setDone] = useState(null)
  const first = t.name.split(' ')[0]

  useEffect(() => {
    if (!done) return
    const h = setTimeout(() => setDone(null), 5000)
    return () => clearTimeout(h)
  }, [done])

  const net = (o) => (o.fulfilment === 'Cancelled' ? 0 : orderTotal(o) - (o.refunded || 0))
  const ltv = orders.reduce((a, o) => a + net(o), 0)
  const setOrder = (no, fn) => setOrders((os) => os.map((o) => (o.no === no ? fn(o) : o)))
  const finish = (msg, sysText) => {
    setDone(msg)
    addEvent(t.id, note(sysText))
    setModal(null)
  }

  const resend = (o) => finish(
    o.tracking ? `Shipping confirmation for ${o.no} resent to ${c.email}` : `Order confirmation for ${o.no} resent to ${c.email}`,
    o.tracking ? `Tracking resent by email by ${ME} · order ${o.no}` : `Order confirmation resent by email by ${ME} · order ${o.no}`,
  )

  return (
    <div className="inbox-orders">
      {done && (
        <div className="inbox-o-done" role="status">
          <Check size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow">{done}. Done in {STORE.platform}.</span>
          <button type="button" aria-label="Dismiss" onClick={() => setDone(null)}><X size={14} strokeWidth={1.8} aria-hidden="true" /></button>
        </div>
      )}

      <div className="inbox-o-sum">
        <div className="row between">
          <span className="ez-row-title">{STORE.name}</span>
          <a className="inbox-o-link" href={`https://${STORE.domain}/admin/customers`} target="_blank" rel="noreferrer">Open in {STORE.platform} <ExternalLink size={14} strokeWidth={1.8} aria-hidden="true" /></a>
        </div>
        <div className="inbox-o-stats">
          <div><small>Lifetime value</small><b className="ez-mono">{money(ltv)}</b></div>
          <div><small>Orders</small><b className="ez-mono">{orders.length}</b></div>
          <div><small>Customer since</small><b>{src.customerSince}</b></div>
        </div>
        <Button size="sm" icon={TicketPercent} onClick={() => setModal({ kind: 'discount' })}>Create discount code</Button>
      </div>

      {orders.map((o) => {
        const isOpen = open === o.no
        const cancellable = o.fulfilment === 'Unfulfilled' && o.payment !== 'Refunded'
        const editable = o.fulfilment === 'Unfulfilled' || o.fulfilment === 'In transit'
        const refundable = o.payment === 'Paid' || o.payment === 'Partially refunded'
        return (
          <section key={o.no} className="inbox-o-order">
            <div className="inbox-o-ohead">
              <button className="row grow" style={{ minWidth: 0 }} onClick={() => setOpen(isOpen ? null : o.no)} aria-expanded={isOpen}>
                <ChevronDown size={16} strokeWidth={1.8} aria-hidden="true" className={cx('inbox-chev', !isOpen && 'closed')} />
                <span className="ez-mono ez-row-title">{o.no}</span>
                <span className="ez-meta">{o.date}</span>
              </button>
              <span className="ez-mono">{money(orderTotal(o))}</span>
              <Menu align="right" width={210} trigger={<Button size="sm" variant="ghost" iconOnly icon={Ellipsis} aria-label={`Actions for ${o.no}`} />}>
                {refundable && <MenuItem icon={Undo2} onClick={() => setModal({ kind: 'refund', order: o })}>Refund</MenuItem>}
                {cancellable && <MenuItem icon={CircleX} onClick={() => setModal({ kind: 'cancel', order: o })}>Cancel order</MenuItem>}
                {editable && <MenuItem icon={MapPin} onClick={() => setModal({ kind: 'address', order: o })}>Edit shipping address</MenuItem>}
                <MenuItem icon={Send} onClick={() => resend(o)}>{o.tracking ? 'Resend tracking' : 'Resend confirmation'}</MenuItem>
                <MenuItem icon={ExternalLink} onClick={() => window.open(`https://${STORE.domain}/admin/orders`, '_blank', 'noopener')}>View in {STORE.platform}</MenuItem>
              </Menu>
            </div>
            <div className="row wrap inbox-o-chips">
              <Chip tone={PAY_TONE[o.payment]}>{o.payment}</Chip>
              <Chip tone={FUL_TONE[o.fulfilment]}>{o.fulfilment}</Chip>
              {!isOpen && <span className="ez-meta"><span className="ez-mono">{o.items.reduce((a, i) => a + i.qty, 0)}</span> items</span>}
            </div>

            {isOpen && (
              <div className="inbox-o-body">
                <div className="stack sm">
                  {o.items.map((i) => (
                    <div key={i.id} className="row between small">
                      <span className="truncate">{i.name} <span className="faint">× {i.qty}</span></span>
                      <span className="ez-mono muted">{money(i.qty * i.price)}</span>
                    </div>
                  ))}
                  <div className="row between xs muted"><span>Shipping</span><span className="ez-mono">{o.shipping ? money(o.shipping) : 'Free'}</span></div>
                  {o.refunded > 0 && <div className="row between xs warn"><span>Refunded</span><span className="ez-mono">−{money(o.refunded)}</span></div>}
                </div>

                <div className="inbox-o-ship">
                  <Truck size={16} strokeWidth={1.8} className="inbox-icon" aria-hidden="true" />
                  {o.tracking ? (
                    <span className="grow" style={{ minWidth: 0 }}>
                      <span className="xs muted">{o.carrier}{o.eta && o.fulfilment === 'In transit' && ` · ${o.eta}`}</span>
                      <a className="mono inbox-o-link truncate" style={{ display: 'block' }} href={CARRIERS[o.carrier]} target="_blank" rel="noreferrer">{o.tracking}</a>
                    </span>
                  ) : <span className="xs muted grow">{o.fulfilment === 'Cancelled' ? 'Cancelled before shipping' : 'Not shipped yet · no tracking'}</span>}
                </div>

                <div className="ez-overline" style={{ marginTop: 12 }}>Ship to</div>
                <div className="small inbox-o-addr">{o.address.map((l) => <span key={l}>{l}</span>)}</div>
              </div>
            )}
          </section>
        )
      })}

      {modal?.kind === 'refund' && <RefundModal o={modal.order} onClose={() => setModal(null)} onDone={(amount, full, restock) => {
        setOrder(modal.order.no, (o) => ({ ...o, refunded: (o.refunded || 0) + amount, payment: full ? 'Refunded' : 'Partially refunded' }))
        finish(`${money(amount)} refunded on ${modal.order.no}`, `${full ? 'Full refund' : 'Refund'} ${money(amount)} issued in Shopify by ${ME} · order ${modal.order.no}${restock ? ' · items restocked' : ''}`)
      }} />}
      {modal?.kind === 'cancel' && <CancelModal o={modal.order} onClose={() => setModal(null)} onDone={(reason, refund) => {
        setOrder(modal.order.no, (o) => ({ ...o, fulfilment: 'Cancelled', payment: refund ? 'Refunded' : o.payment, refunded: refund ? orderTotal(o) : o.refunded }))
        finish(`${modal.order.no} cancelled${refund ? ' and refunded' : ''}`, `Order cancelled in Shopify by ${ME} · order ${modal.order.no} · ${reason.toLowerCase()}${refund ? ` · ${money(orderTotal(modal.order))} refunded` : ''}`)
      }} />}
      {modal?.kind === 'address' && <AddressModal o={modal.order} onClose={() => setModal(null)} onDone={(address) => {
        setOrder(modal.order.no, (o) => ({ ...o, address }))
        finish(`Shipping address updated on ${modal.order.no}`, `Shipping address updated in Shopify by ${ME} · order ${modal.order.no}`)
      }} />}
      {modal?.kind === 'discount' && <DiscountModal first={first} onClose={() => setModal(null)} onDone={(code, label) => {
        finish(`Discount code ${code} created (${label})`, `Discount code ${code} created in Shopify by ${ME} · ${label}`)
      }} />}
    </div>
  )
}

function RefundModal({ o, onClose, onDone }) {
  const max = orderTotal(o) - (o.refunded || 0)
  const [mode, setMode] = useState('full')
  const [amount, setAmount] = useState(String(o.items[0].price))
  const [reason, setReason] = useState('Customer request')
  const [restock, setRestock] = useState(false)
  const [notify, setNotify] = useState(true)
  const value = mode === 'full' ? max : Number(amount)
  const valid = value > 0 && value <= max
  return (
    <Modal open onClose={onClose} title={`Refund ${o.no}`} width={440}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={() => onDone(value, mode === 'full' || value === max, restock, notify)}>Refund {valid ? money(value) : ''}</Button></>}>
      <div className="stack">
        <Segmented value={mode} onChange={setMode} items={[{ id: 'full', label: 'Full refund' }, { id: 'partial', label: 'Partial refund' }]} />
        {mode === 'full'
          ? <p className="small muted">Refunds {money(max)} to the original payment method.</p>
          : (
            <Field label="Amount" hint={`Up to ${money(max)} available to refund`}>
              <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
          )}
        <Field label="Reason"><Select value={reason} onChange={(e) => setReason(e.target.value)} options={['Customer request', 'Damaged item', 'Wrong item sent', 'Late delivery', 'Other']} /></Field>
        <label className="row small"><Checkbox checked={restock} onChange={setRestock} label="Restock items" />Restock items</label>
        <label className="row small"><Checkbox checked={notify} onChange={setNotify} label="Notify customer" />Send refund email to customer</label>
      </div>
    </Modal>
  )
}

function CancelModal({ o, onClose, onDone }) {
  const [reason, setReason] = useState('Customer changed mind')
  const [refund, setRefund] = useState(true)
  return (
    <Modal open onClose={onClose} title={`Cancel ${o.no}?`} width={420}
      footer={<><Button variant="ghost" onClick={onClose}>Keep order</Button><Button variant="danger" onClick={() => onDone(reason, refund)}>Cancel order</Button></>}>
      <div className="stack">
        <p className="small muted">The order has not shipped. Cancelling cannot be undone.</p>
        <Field label="Reason"><Select value={reason} onChange={(e) => setReason(e.target.value)} options={['Customer changed mind', 'Duplicate order', 'Fraud suspected', 'Out of stock', 'Other']} /></Field>
        <label className="row small"><Checkbox checked={refund} onChange={setRefund} label="Refund payment" />Refund {money(orderTotal(o))} to the original payment method</label>
        <label className="row small"><Checkbox checked label="Restock items" />Restock items</label>
      </div>
    </Modal>
  )
}

function AddressModal({ o, onClose, onDone }) {
  const [f, setF] = useState({ name: o.address[0], line: o.address[1], city: o.address[2], country: o.address[3] })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <Modal open onClose={onClose} title={`Shipping address · ${o.no}`} width={440}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onDone([f.name, f.line, f.city, f.country])}>Save address</Button></>}>
      <div className="stack">
        <Field label="Name"><Input value={f.name} onChange={set('name')} /></Field>
        <Field label="Address"><Input value={f.line} onChange={set('line')} /></Field>
        <Field label="City and postcode"><Input value={f.city} onChange={set('city')} /></Field>
        <Field label="Country"><Input value={f.country} onChange={set('country')} /></Field>
        {o.fulfilment === 'In transit' && <p className="xs warn">Already shipped. The carrier may not be able to reroute the parcel.</p>}
      </div>
    </Modal>
  )
}

function DiscountModal({ first, onClose, onDone }) {
  const [type, setType] = useState('percent')
  const [value, setValue] = useState('10')
  const [code, setCode] = useState(`SORRY-${first.toUpperCase()}10`)
  const [expiry, setExpiry] = useState('30 days')
  const label = type === 'percent' ? `${value}% off` : `${money(Number(value) || 0)} off`
  return (
    <Modal open onClose={onClose} title="Create discount code" width={420}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!code.trim() || !(Number(value) > 0)} onClick={() => onDone(code.trim().toUpperCase(), `${label} · one use · expires in ${expiry}`)}>Create code</Button></>}>
      <div className="stack">
        <Segmented value={type} onChange={(v) => { setType(v); setValue(v === 'percent' ? '10' : '15') }} items={[{ id: 'percent', label: 'Percentage' }, { id: 'fixed', label: 'Fixed amount' }]} />
        <div className="grid g2">
          <Field label={type === 'percent' ? 'Percent off' : 'Amount off ($)'}><Input type="number" min="1" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
          <Field label="Expires in"><Select value={expiry} onChange={(e) => setExpiry(e.target.value)} options={['7 days', '30 days', '90 days']} /></Field>
        </div>
        <Field label="Code" hint="One use, for this customer only."><Input className="mono" value={code} onChange={(e) => setCode(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- SaaS attributes & events
export function saasFor(c) {
  return c.email ? SAAS_BY_EMAIL[c.email] ?? null : null
}

export function ProductUsage({ saas }) {
  return (
    <>
      <dl className="ez-facts inbox-facts">
        {[['Product', productById(saas.product)?.name], ['Plan', saas.plan], ['Signup', saas.signup], ['Last seen', saas.lastSeen], ['Seats', saas.seats], ['Role', saas.role], ['User ID', <span className="mono">{saas.userId}</span>]]
          .map(([k, v]) => <div key={k} className="inbox-fact"><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="ez-overline" style={{ margin: '14px 0 6px' }}>Recent events</div>
      <div className="stack sm">
        {saas.events.map((e) => (
          <div key={e.name + e.at} className="inbox-o-event">
            <span className="small">{e.name}{e.detail && <span className="muted"> · {e.detail}</span>}</span>
            <span className="ez-meta ez-mono">{e.at}</span>
          </div>
        ))}
      </div>
      <div className="ez-meta" style={{ marginTop: 8, whiteSpace: 'normal' }}>From the identify call · usable in triggers, routing and segments</div>
    </>
  )
}

// ---------------------------------------------------------------- Channels used
export function channelsFor(t) {
  const c = t.contact
  const known = (c.email && CHANNELS_BY_EMAIL[c.email]) || []
  const list = known.map(([id, last, n]) => ({ id, last, n }))
  // Pick up channels the thread itself carries (thread.channel / message.channel), if present.
  const seen = new Set(list.map((x) => x.id))
  ;[t.channel, ...(t.messages || []).map((m) => m.channel)].filter(Boolean).forEach((id) => {
    if (!seen.has(id)) { seen.add(id); list.unshift({ id, last: 'Today', n: 1 }) }
  })
  return list.length ? list : [{ id: 'chat', last: 'Today', n: 1 }]
}

export function ChannelsUsed({ t }) {
  return (
    <div className="stack sm">
      {channelsFor(t).map((ch) => {
        const meta = channelById(ch.id)
        const I = meta.Icon
        return (
          <div key={ch.id} className="row inbox-o-chan">
            <span className="inbox-o-chico"><I size={16} strokeWidth={1.8} aria-hidden="true" /></span>
            <span className="grow">{meta.label}</span>
            <span className="ez-meta"><span className="ez-mono">{ch.n}</span> · {ch.last}</span>
          </div>
        )
      })}
      <div className="ez-meta">One contact across channels</div>
    </div>
  )
}
