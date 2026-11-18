import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../projects/toast'
import { Sparkles, Send, RefreshCw, ArrowRight, Crown, Inbox, StickyNote } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, AvatarStack, ListItem, Textarea, Select, Switch, Field } from '../../components/ui'

const SW = 1.8

const HANDOVERS = [
  {
    id: 'h1', from: 'Morning', to: 'Evening', when: 'Today 17:00', by: 'Rafi Hasan', state: 'draft',
    summary: [
      '42 chats handled since 09:00 (Acme CRM 27, Acme Pay 15). First reply 1m 50s.',
      'Acme Pay payout delay is the main topic: 9 chats, all answered with the "Payout ETA" macro. Tracked on card PAY-257, investigating.',
      'Webhook delivery delays (INC-263) since 09:01: 12 requests linked, fix on card WEB-232.',
      'Two Acme CRM import failures, linked to request #1030.',
    ],
    open: [
      { name: 'Yuki Tanaka', tag: 'VIP', product: 'Acme Pay', text: 'Payout for 12 Nov still pending', owner: 'Rafi Hasan', vip: true },
      { name: 'John Carter', tag: 'Client', product: 'Acme Pay', text: 'Asked for invoice copy after refund', owner: 'Rafi Hasan' },
      { name: 'Priya Mehta', tag: 'Trial user', product: 'Acme CRM', text: 'Trial ends Friday, wants a demo', owner: 'Sara Ali' },
    ],
    backlog: { count: 14, checked: 'now' },
    notes: '',
  },
  {
    id: 'h2', from: 'Night', to: 'Morning', when: 'Today 06:00', by: 'Mina Roy', state: 'done', acked: ['Rafi Hasan', 'Arif Sarkar', 'Kai Chen'],
    summary: [
      '11 chats overnight, all Acme CRM. Acme Pay was in off-hours; 5 messages queued for the Morning shift.',
      'No incidents. One sync error alert from Sentry, auto-resolved at 02:40.',
    ],
    open: [{ name: 'Marco Rossi', tag: 'Client', product: 'Acme CRM', text: 'Custom field not saving on deals (request #1034)', owner: 'Mina Roy' }],
    backlog: { count: 5, checked: '05:30' },
    notes: 'Marco can reproduce on iOS only. Screenshots in the thread. Kai said he would look after standup.',
  },
  {
    id: 'h3', from: 'Evening', to: 'Night', when: 'Mon 22:00', by: 'Tanvir Ahmed', state: 'done', acked: ['Mina Roy', 'Nadia Islam'],
    summary: ['38 chats, CSAT 94%. Refund questions after the pricing email.', 'Ana Lopez (Partner) asked about the reseller portal; follow-up added on her CRM contact.'],
    open: [],
    backlog: { count: 4, checked: '18:30' },
    notes: 'Nadia shadowed tonight. Please pair her on Acme CRM chats only.',
  },
  {
    id: 'h4', from: 'Morning', to: 'Evening', when: 'Mon 17:00', by: 'Rafi Hasan', state: 'done', acked: ['Tanvir Ahmed', 'Jay Das', 'Lena Kraus'],
    summary: ['46 chats, first reply 2m 05s. Pricing email caused a spike between 11:00 and 13:00.'],
    open: [],
    backlog: { count: 1, checked: '14:00' },
    notes: 'Nothing urgent.',
  },
]

const PRODUCT_CLASS = { 'Acme CRM': 'crm', 'Acme Pay': 'pay', 'Acme Store': 'store' }
const Product = ({ name }) => <span className={`ez-product ez-product--${PRODUCT_CLASS[name] ?? 'crm'}`}><span className="ez-product__dot" />{name}</span>
const notesTitle = <><StickyNote size={14} strokeWidth={SW} aria-hidden="true" />Handover notes</>

export default function Handover() {
  const [sel, setSel] = useState('h1')
  const [sent, setSent] = useState(false)
  const [notes, setNotes] = useState('')
  const [warm, setWarm] = useState(true)
  const [regen, setRegen] = useState(false)
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const h = HANDOVERS.find((x) => x.id === sel)
  const isDraft = h.state === 'draft' && !sent

  return (
    <div>
      <PageHeader title="Handover" subtitle="Runs at every shift change, outgoing shift to incoming shift"
        actions={<Button size="sm" variant="primary" icon={Send} disabled={!isDraft} onClick={() => { setSent(true); show('Handover sent to the Evening shift. They see it when they start at 14:00.') }}>
          {sent && sel === 'h1' ? 'Handover sent' : 'Send handover'}
        </Button>} />

      <div className="team-split">
        <Panel title="Handovers" pad={false}>
          {HANDOVERS.map((x) => (
            <ListItem key={x.id} active={x.id === sel} onClick={() => setSel(x.id)}
              lead={<Avatar name={x.by} size={24} />}
              title={<span className="row">{x.from}<ArrowRight size={14} strokeWidth={SW} aria-hidden="true" className="muted" />{x.to}</span>}
              sub={`${x.when} · ${x.by}`}
              right={x.state === 'draft' && !sent ? <Chip tone="warn">Draft</Chip> : null} />
          ))}
        </Panel>

        <div className="stack">
          <Panel title={<span className="row"><Sparkles size={14} strokeWidth={SW} aria-hidden="true" className="team-acc" />AI shift summary · {h.from} → {h.to}</span>}
            actions={isDraft ? <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => { setRegen(true); show('Summary regenerated from chats since 09:00') }}>Regenerate</Button> : <span className="ez-meta">{h.when}</span>}>
            <ul className="team-ul">{h.summary.map((s) => <li key={s}>{s}</li>)}{isDraft && regen && <li>Since the last summary: 3 more Acme Pay chats about payouts, all answered.</li>}</ul>
            <div className="row wrap small team-backlog">
              <span className="muted">{h.backlog.checked === 'now' ? <>Backlog now (next check <span className="ez-mono">14:00</span>)</> : <>Backlog at check (<span className="ez-mono">{h.backlog.checked}</span>)</>}</span>
              <b><span className="ez-mono">{h.backlog.count}</span> threads</b>
              {h.id === 'h1' && <Button size="sm" icon={Inbox} onClick={() => navigate('/inbox/backlog')}>Open backlog</Button>}
            </div>
          </Panel>

          <Panel title="Open threads carried over" pad={false}>
            {h.open.length === 0 && <div className="vela-card__body small muted">No open threads.</div>}
            {h.open.map((o) => (
              <ListItem key={o.name} lead={<Avatar name={o.name} size={24} />} onClick={() => navigate(`/inbox/${o.product === 'Acme Pay' ? 'acme-pay' : 'acme-crm'}`)}
                title={<span className="row">{o.name}{o.vip && <Chip tone="info">VIP</Chip>}<Product name={o.product} /></span>}
                sub={o.vip ? o.text : `${o.tag} · ${o.text}`}
                right={<span className="xs muted">{o.vip && isDraft && warm ? 'Warm transfer' : `Owner: ${o.owner.split(' ')[0]}`}</span>} />
            ))}
            {isDraft && (
              <div className="xs muted team-card-foot">
                Rule: open threads stay with their owner until <span className="ez-mono">17:30</span>, then move to the Evening shift.
              </div>
            )}
          </Panel>

          {isDraft ? (
            <Panel title={notesTitle} className="team-notes">
              <div className="stack">
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything the Evening shift should know that the summary misses" aria-label="Handover notes" />
                <div className="team-warm">
                  <Crown size={16} strokeWidth={SW} aria-hidden="true" />
                  <div className="grow">
                    <div className="small strong">Warm transfer for VIPs</div>
                    <div className="xs muted">Introduce the incoming agent in the thread before you leave.</div>
                  </div>
                  <Switch on={warm} onChange={setWarm} label="Warm transfer" />
                </div>
                {warm && (
                  <Field label="Yuki Tanaka goes to">
                    <Select options={['Tanvir Ahmed (Evening lead)', 'Jay Das']} />
                  </Field>
                )}
              </div>
            </Panel>
          ) : (
            <Panel title={notesTitle} className="team-notes">
              <p className="small">{h.id === 'h1' ? (notes || 'No extra notes.') : h.notes}</p>
              <div className="row team-notes-foot">
                <AvatarStack names={h.acked ?? []} size={24} />
                <span className="xs muted">{h.acked ? `Read by ${h.acked.length} in the ${h.to} shift` : 'Sent to the Evening shift · they see it when they start at 14:00'}</span>
              </div>
            </Panel>
          )}
        </div>
      </div>
      {toast}
    </div>
  )
}
