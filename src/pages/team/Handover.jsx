import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Send, RefreshCw, ArrowRight, Crown, Inbox, StickyNote } from 'lucide-react'
import { spendCredits, ADD_CREDITS_HREF, OUT_OF_CREDITS, useAi, aiFeatureOn } from '../../data/aiCredits'
import { AiSource, AiOut, useRunAi } from './ai'
import { PageHeader, Panel, Button, Chip, Avatar, AvatarStack, ListItem, Textarea, Select, Switch, Field, Empty } from '../../components/ui'
import { toast, toastUndo, useStore } from '../settings/toast'
import { setTaskDone, getTasks } from '../../data/tasks'
import { postToRoom } from '../../data/chatBridge'
import { THREADS } from '../inbox/data'
import { threadHref } from '../inbox/links'
import { onShift, SHIFT_TYPES } from './data'
import { handoverStore } from './store'
import { Linked } from './links'

const SW = 1.8
const HANDOVER_TASK = 'w8' // My work: "Write handover notes for Evening shift"

// `thread`: the conversation the row opens (src/pages/inbox/data.js).
const HANDOVERS = [
  {
    id: 'h1', from: 'Morning', to: 'Evening', when: 'Today 17:00', by: 'Rafi Hasan', state: 'draft',
    summary: [
      '42 chats handled since 09:00 (Acme CRM 27, Acme Pay 15). First reply 1m 50s.',
      'Acme Pay payout delay is the main topic: 9 chats, all answered with the "Payout ETA" macro. Tracked on card PAY-257, investigating.',
      'Webhook delivery delays (INC-263) since 09:01: 12 customers affected, requests #1036 and #1044 linked, fix on card WEB-232.',
      'Two Acme CRM import failures, linked to request #1030.',
    ],
    open: [
      { name: 'Yuki Tanaka', thread: 't7', tag: 'VIP', product: 'Acme Pay', text: 'Webhook retries returning 502, waiting on the fix', owner: 'Rafi Hasan', vip: true },
      { name: 'John Carter', thread: 't2', tag: 'Client', product: 'Acme Pay', text: 'Asked for invoice copy after refund', owner: 'Rafi Hasan' },
      { name: 'Priya Mehta', thread: 't1', tag: 'Trial user', product: 'Acme CRM', text: 'Trial ends Friday, asked about SAML SSO', owner: 'Rafi Hasan' },
    ],
    backlog: { count: 14, checked: 'now' },
    notes: '',
  },
  {
    id: 'h2', from: 'Night', to: 'Morning', when: 'Today 06:00', by: 'Mina Roy', state: 'done', acked: ['Rafi Hasan', 'Arif Sarkar', 'Kai Chen'],
    summary: [
      '11 chats overnight (Acme CRM 8, Acme Pay 3). 5 threads left for the Morning shift.',
      'No incidents. One sync error alert from Sentry, auto-resolved at 02:40.',
    ],
    open: [{ name: 'Marco Rossi', thread: 't4', tag: 'Client', product: 'Acme CRM', text: 'Custom field not saving on deals (request #1034)', owner: 'Mina Roy' }],
    backlog: { count: 5, checked: '02:00' },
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

// The AI summary written as an internal note on a thread when it changes owner (Zendesk Copilot style).
const THREAD_NOTES = {
  t7: 'Yuki reports webhook retries returning 502 since 09:01, part of INC-263. Fix is on card WEB-232. She was told we update her when it ships; no refund asked.',
  t2: 'John got the $40 refund on request #1042. He now wants a copy of the corrected November invoice. Next step: send it from Acme Pay billing.',
  t1: 'Priya is on a Kite HQ trial ending Friday and asked whether SAML SSO is on the Business plan. Lena confirmed it is; answer and offer the setup guide.',
  t4: 'Marco cannot save a custom field on deals, iOS only (request #1034). Screenshots are in the thread. Kai said he would look after standup.',
}

const PRODUCT_CLASS = { 'Acme CRM': 'crm', 'Acme Pay': 'pay', 'Acme Store': 'store' }
const Product = ({ name }) => <span className={`ez-product ez-product--${PRODUCT_CLASS[name] ?? 'crm'}`}><span className="ez-product__dot" />{name}</span>
const notesTitle = <><StickyNote size={14} strokeWidth={SW} aria-hidden="true" />Handover notes</>
const hrefOfThread = (id, product) => { const t = THREADS.find((x) => x.id === id); return t ? threadHref(t) : `/inbox/${product === 'Acme Pay' ? 'acme-pay' : 'acme-crm'}` }

export default function Handover() {
  const [sel, setSel] = useState('h1')
  const [state, setState] = useStore(handoverStore)
  const { sent, notes, warm, regen, threadNotes, written, preview } = state
  const [runAi, aiOut] = useRunAi('Summaries and handover')
  const [ai] = useAi()
  const aiOn = aiFeatureOn('summaries', ai) // AI › Connections can turn summaries off
  const patch = (p) => setState((s) => ({ ...s, ...p }))
  const navigate = useNavigate()
  const h = HANDOVERS.find((x) => x.id === sel)
  const isDraft = h.state === 'draft' && !sent
  const incoming = onShift('E')
  const lead = SHIFT_TYPES.E?.lead
  const warmOptions = incoming.map((n) => (n === lead ? `${n} (Evening lead)` : n))
  const warmTo = state.warmTo || warmOptions[0]

  const send = () => {
    const wasDone = getTasks().find((t) => t.id === HANDOVER_TASK)?.done
    // One credit per thread that changes owner and gets an AI summary note.
    const want = threadNotes && aiOn ? HANDOVERS[0].open.length : 0
    const wrote = want > 0 && spendCredits(want, 'Summaries and handover')
    patch({ sent: true, written: wrote })
    if (!wasDone) setTaskDone(HANDOVER_TASK, true)
    postToRoom('support', { text: `Handover Morning → Evening is ready: ${HANDOVERS[0].backlog.count} backlog threads, ${HANDOVERS[0].open.length} open threads carried over.${notes.trim() ? ` Notes: ${notes.trim()}` : ''}` })
    if (want && !wrote) {
      toast(`Handover sent to ${incoming.join(', ')}, without thread notes: ${OUT_OF_CREDITS.toLowerCase()}`, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) })
      return
    }
    toastUndo(`Handover sent to ${incoming.join(', ')}.${wrote ? ` AI notes added to ${want} threads.` : ''} Your "Write handover notes" task is done.`, () => {
      patch({ sent: false, written: false })
      if (!wasDone) setTaskDone(HANDOVER_TASK, false)
    })
  }

  return (
    <div>
      <PageHeader title="Handover notes" subtitle="Runs at every shift change, outgoing shift to incoming shift"
        actions={<Button size="sm" variant="primary" icon={Send} disabled={!isDraft} onClick={send}>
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
            actions={isDraft && aiOn ? <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => runAi(() => { patch({ regen: true }); toast('Summary regenerated from chats since 09:00') })}>Regenerate</Button> : <span className="ez-meta">{isDraft ? 'AI summaries are off' : h.when}</span>}>
            <ul className="team-ul">{h.summary.map((s) => <li key={s}><Linked text={s} /></li>)}{isDraft && regen && <li>Since the last summary: 3 more Acme Pay chats about payouts, all answered.</li>}</ul>
            <div className="row wrap small team-backlog">
              <span className="muted">{h.backlog.checked === 'now' ? <>Backlog now (next check <span className="ez-mono">14:00</span>)</> : <>Backlog at check (<span className="ez-mono">{h.backlog.checked}</span>)</>}</span>
              <b><span className="ez-mono">{h.backlog.count}</span> threads</b>
              {h.id === 'h1' && <Button size="sm" icon={Inbox} onClick={() => navigate('/inbox/backlog')}>Open backlog</Button>}
            </div>
            <AiOut show={aiOut} className="team-alert" />
            <AiSource className="team-notes-foot" />
          </Panel>

          <Panel title="Open threads carried over" pad={false}
            actions={h.open.length > 0 && (threadNotes || h.id !== 'h1') && <Button size="sm" variant="ghost" icon={Sparkles} aria-pressed={preview} onClick={() => patch({ preview: !preview })}>{preview ? 'Hide AI notes' : 'Show AI notes'}</Button>}>
            {h.open.length === 0 && <Empty icon={Inbox} title="Nothing carried over">Every thread was closed or snoozed before this handover.</Empty>}
            {h.open.map((o) => {
              const noteState = h.id !== 'h1' ? 'Added when the owner changed' : written ? 'Added to the thread as an internal note' : 'Written when the owner changes'
              return (
                <div key={o.name}>
                  <ListItem lead={<Avatar name={o.name} size={24} />} onClick={() => navigate(hrefOfThread(o.thread, o.product))}
                    title={<span className="row">{o.name}{o.vip && <Chip tone="info">VIP</Chip>}<Product name={o.product} /></span>}
                    sub={o.vip ? o.text : `${o.tag} · ${o.text}`}
                    right={<span className="xs muted">{o.vip && h.id === 'h1' && warm ? `Warm transfer to ${warmTo.split(' ')[0]}` : `Owner: ${o.owner.split(' ')[0]}`}</span>} />
                  {preview && THREAD_NOTES[o.thread] && (h.id !== 'h1' || threadNotes) && (
                    <div className="ez-note team-thread-note">
                      <div className="ez-note__label"><Sparkles strokeWidth={SW} aria-hidden="true" />AI summary note · {noteState}</div>
                      <div className="small"><Linked text={THREAD_NOTES[o.thread]} /></div>
                    </div>
                  )}
                </div>
              )
            })}
            {isDraft && aiOn && (
              <div className="xs muted team-card-foot stack sm">
                <span>Rule: open threads stay with their owner until <span className="ez-mono">17:30</span>, then move to the Evening shift.</span>
                <span className="row">
                  <span className="grow">Add an AI summary as an internal note to each thread that changes owner (1 credit per thread).</span>
                  <Switch on={threadNotes} label="AI summary note on owner change" onChange={(v) => patch({ threadNotes: v })} />
                </span>
              </div>
            )}
          </Panel>

          {isDraft ? (
            <Panel title={notesTitle} className="team-notes">
              <div className="stack">
                <Textarea value={notes} onChange={(e) => patch({ notes: e.target.value })} placeholder="Anything the Evening shift should know that the summary misses" aria-label="Handover notes" />
                <div className="team-warm">
                  <Crown size={16} strokeWidth={SW} aria-hidden="true" />
                  <div className="grow">
                    <div className="small strong">Warm transfer for VIPs</div>
                    <div className="xs muted">Introduce the incoming agent in the thread before you leave.</div>
                  </div>
                  <Switch on={warm} onChange={(v) => patch({ warm: v })} label="Warm transfer" />
                </div>
                {warm && (
                  <Field label="Yuki Tanaka goes to">
                    <Select options={warmOptions} value={warmTo} onChange={(e) => patch({ warmTo: e.target.value })} />
                  </Field>
                )}
                <div className="xs muted">Your notes are kept as a draft until you send the handover.</div>
              </div>
            </Panel>
          ) : (
            <Panel title={notesTitle} className="team-notes">
              <p className="small">{h.id === 'h1' ? (notes || 'No extra notes.') : h.notes}</p>
              <div className="row team-notes-foot">
                <AvatarStack names={h.acked ?? []} size={24} />
                <span className="xs muted">{h.acked ? `Read by ${h.acked.length} in the ${h.to} shift` : `Sent to ${incoming.join(', ')} · not read yet`}</span>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
