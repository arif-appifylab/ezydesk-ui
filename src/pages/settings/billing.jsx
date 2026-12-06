// Settings › Plan & billing: Acme's EzyDesk plan, limits and usage, AI credits, invoices and payment disputes.
// Data: src/data/billing.js (same numbers as the super admin seeds) and src/data/aiCredits.js (live credits).
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Download, CreditCard, FileText } from 'lucide-react'
import { Button, Chip, Table, Modal, Field, Textarea, Checkbox, Progress, Alert, Empty } from '../../components/ui'
import { useAi, creditsTotal, creditsLeft, AI_SETTINGS_HREF } from '../../data/aiCredits'
import { PLAN, PLAN_USAGE, API_LIMIT, planInvoices, useDisputes, disputeStatus, submitEvidence, withdrawEvidence } from '../../data/billing'
import { downloadText } from '../team/links'
import { SettingsPage, Group, Row } from './kit'
import { toast, toastUndo } from './toast'
import { logAudit } from './stores'

const fmt = (n) => n.toLocaleString('en-US')
const money = (n) => `$${fmt(n)}`

export function Billing() {
  const [ai] = useAi()
  const disputes = useDisputes()
  const [params, setParams] = useSearchParams()
  const [answer, setAnswer] = useState(null)
  const invoices = planInvoices(ai)
  const total = creditsTotal(ai)

  // ?dispute=DSP-2038 opens the evidence dialog
  useEffect(() => {
    const id = params.get('dispute')
    if (id) setAnswer(disputes.find((d) => d.id === id && d.status === 'waiting') ?? null)
  }, [params]) // eslint-disable-line react-hooks/exhaustive-deps
  const closeAnswer = () => { setAnswer(null); if (params.get('dispute')) { params.delete('dispute'); setParams(params, { replace: true }) } }

  const download = (i) => {
    downloadText(`${i.id}.txt`, [`Acme Inc. · EzyDesk invoice ${i.id}`, `Date: ${i.date}`, `${i.line}: ${money(i.amount)}`, `Paid with ${PLAN.card}`].join('\n'), 'text/plain;charset=utf-8')
    toast(`${i.id} downloaded`)
  }

  return (
    <SettingsPage title="Plan & billing" subtitle="Your EzyDesk plan, usage, invoices and payment disputes">
      <Group title="Plan">
        <Row label={`${PLAN.name} plan`} desc={`Billed ${PLAN.period} since ${PLAN.since}`} auto>
          <span className="ez-mono settings-num">{money(PLAN.price)} a month</span>
        </Row>
        <Row label="Next invoice" auto><span className="small"><span className="ez-mono">{money(PLAN.price)}</span> on <span className="ez-mono">{PLAN.renews}</span></span></Row>
        <Row label="Payment method" desc={`Expires ${PLAN.cardExpires}. Credit packs are charged to this card too.`} auto>
          <span className="row small"><CreditCard size={16} strokeWidth={1.8} className="faint" aria-hidden="true" />{PLAN.card}</span>
          <Button size="sm" variant="ghost" onClick={() => toast('Card update opens in a secure Stripe window')}>Update card</Button>
        </Row>
        <Row label="Invoices go to" auto><span className="small">{PLAN.billingEmail}</span></Row>
      </Group>

      <Group title="Limits and usage" desc={`Set by the ${PLAN.name} plan. API: ${API_LIMIT}.`}>
        {PLAN_USAGE.map(([label, used, limit, unit]) => {
          const pct = Math.round((used / limit) * 100)
          return (
            <Row key={label} label={label} auto>
              <span className="row settings-w210"><span className="grow"><Progress value={Math.min(100, pct)} tone={pct >= 100 ? 'warn' : undefined} /></span></span>
              <span className="ez-mono small settings-w130 settings-end settings-inline">{fmt(used)} of {fmt(limit)}{unit ? ` ${unit}` : ''}</span>
            </Row>
          )
        })}
      </Group>

      <Group title="AI credits" desc="One credit is one AI action. Unused credits do not carry over.">
        <Row label="Included in your plan" desc={`Every month on ${PLAN.name}, reset ${ai.resetsOn}`} auto><span className="ez-mono settings-num">{fmt(ai.included)}</span></Row>
        <Row label="Added this month" desc={ai.purchases.length ? `Credit packs: ${ai.purchases.map((p) => `${fmt(p.credits)} on ${p.on} (${p.invoice})`).join(', ')}` : 'No credit packs bought'} auto>
          <span className="ez-mono settings-num">{fmt(ai.added)}</span>
        </Row>
        <Row label="Used" auto>
          <span className="row settings-w210"><span className="grow"><Progress value={Math.min(100, Math.round((ai.used / total) * 100))} /></span></span>
          <span className="ez-mono small settings-w130 settings-end settings-inline">{fmt(ai.used)} of {fmt(total)}</span>
        </Row>
        <Row label="Left" desc={ai.source === 'own-key' && ai.ownKey ? `Your ${ai.ownKey.provider} key is in use, so no credits are being used.` : undefined} auto>
          <span className="ez-mono settings-num">{fmt(creditsLeft(ai))}</span>
          <Link className="vela-btn vela-btn--ghost vela-btn--sm" to={AI_SETTINGS_HREF}>Manage AI credits</Link>
        </Row>
      </Group>

      <Group title="Invoices">
        <Table rows={invoices} columns={[
          { key: 'id', label: 'Invoice', width: 110, render: (i) => <span className="ez-mono">{i.id}</span> },
          { key: 'date', label: 'Date', width: 120, render: (i) => <span className="ez-mono small muted">{i.date}</span> },
          { key: 'line', label: 'For', render: (i) => <span className="small">{i.line}</span> },
          { key: 'amount', label: 'Amount', width: 90, align: 'right', render: (i) => <span className="ez-mono">{money(i.amount)}</span> },
          { key: 'status', label: 'Status', width: 80, render: (i) => <Chip tone="ok">{i.status}</Chip> },
          { key: 'dl', label: '', width: 48, render: (i) => <Button size="sm" variant="ghost" icon={Download} iconOnly aria-label={`Download ${i.id}`} onClick={() => download(i)} /> },
        ]} />
      </Group>

      <Group title="Payment disputes" desc="Chargebacks on payment links you sent from EzyDesk. You own the merchant account, so you answer them here.">
        {disputes.length ? disputes.map((d) => (
          <div key={d.id} className="settings-list-row">
            <FileText size={18} strokeWidth={1.8} className="faint" aria-hidden="true" />
            <div className="grow">
              <div className="ez-row-title"><span className="ez-mono">{d.id}</span> · <span className="ez-mono">{d.amount}</span> · {d.reason}</div>
              <div className="ez-meta">{d.gw} · link <span className="ez-mono">{d.link}</span> · opened <span className="ez-mono">{d.opened}</span></div>
            </div>
            <Chip tone={d.status === 'submitted' ? 'ok' : 'warn'}>{disputeStatus(d)}</Chip>
            {d.status === 'waiting' && <Button size="sm" variant="primary" onClick={() => setAnswer(d)}>Submit evidence</Button>}
          </div>
        )) : <Empty title="No disputes">Disputed payments show here.</Empty>}
      </Group>

      <EvidenceDialog d={answer} onClose={closeAnswer} />
    </SettingsPage>
  )
}

function EvidenceDialog({ d, onClose }) {
  const [note, setNote] = useState('')
  const [files, setFiles] = useState({ transcript: true, history: true, delivery: false })
  useEffect(() => { if (d) { setNote(''); setFiles({ transcript: true, history: true, delivery: false }) } }, [d])
  if (!d) return null
  const ok = note.trim().length >= 20
  const send = () => {
    const list = [files.transcript && 'Chat transcript', files.history && 'Payment link history', files.delivery && 'Proof of service'].filter(Boolean)
    submitEvidence(d.id, { note: note.trim(), files: list })
    logAudit('Settings', 'Submitted dispute evidence', `${d.id} · ${d.amount}`, { before: 'Waiting for evidence', after: `Sent to ${d.gw}`, to: `/settings/billing` })
    onClose()
    toastUndo(`Evidence for ${d.id} sent to ${d.gw}`, () => withdrawEvidence(d.id))
  }
  return (
    <Modal open onClose={onClose} title={`Answer dispute ${d.id}`} width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!ok} onClick={send}>Send to {d.gw}</Button></>}>
      <div className="stack">
        <dl className="settings-kv">
          <dt>Amount</dt><dd className="ez-mono">{d.amount}</dd>
          <dt>Reason</dt><dd>{d.reason}</dd>
          <dt>Customer</dt><dd className="ez-mono">{d.customer}</dd>
          <dt>Paid</dt><dd>{d.paid}</dd>
          <dt>Link sent by</dt><dd>{d.sentBy}</dd>
          <dt>Due</dt><dd className="ez-mono">{d.due}</dd>
        </dl>
        <Field label="Why the payment is valid" hint="At least 20 characters. The bank reads this with the files.">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="The customer asked for the upgrade in chat and confirmed the order…" />
        </Field>
        <Field label="Attach">
          <div className="stack sm small">
            <span className="row"><Checkbox checked={files.transcript} onChange={(v) => setFiles({ ...files, transcript: v })} label="Chat transcript" />Chat transcript</span>
            <span className="row"><Checkbox checked={files.history} onChange={(v) => setFiles({ ...files, history: v })} label="Payment link history" />Payment link history</span>
            <span className="row"><Checkbox checked={files.delivery} onChange={(v) => setFiles({ ...files, delivery: v })} label="Proof of service" />Proof of service (account activity)</span>
          </div>
        </Field>
        <Alert tone="info">{d.gw} sends it to the card issuer, who usually decides within 60 to 75 days.</Alert>
      </div>
    </Modal>
  )
}
