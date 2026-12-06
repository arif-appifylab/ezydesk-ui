// Billing pieces shared by Billing, Organizations (Plan & billing tab) and AI & MCP.
//   InvoiceStatus, SubStatus, CreditsPanel, GrantCreditsDialog
import './billing.css'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, KeyRound } from 'lucide-react'
import { Button, Panel, Field } from '../../../../components/ui'
import { Badge, ConfirmModal, Meter, SelectV, fmt } from '../../admin-kit'
import { toastUndo } from '../../Shell'
import { SUB_STATUS, grantCredits, removeGrant } from '../../store'

const INV = { paid: ['Paid', 'ok'], open: ['Open', 'info'], failed: ['Payment failed', 'bad'], refunded: ['Refunded', undefined], void: ['Void', undefined] }
export const InvoiceStatus = ({ status }) => <Badge tone={INV[status]?.[1]}>{INV[status]?.[0] ?? status}</Badge>
export const SubStatus = ({ status }) => <Badge tone={SUB_STATUS[status]?.[1]}>{SUB_STATUS[status]?.[0] ?? status}</Badge>

/** Where an org's AI runs from, in a few words. */
export function aiSourceText(c) {
  if (c.ownKey) return `Own ${c.provider} API key`
  if (c.keyState === 'Invalid') return `AI credits (${c.provider} key invalid)`
  return 'AI credits'
}

/** AI credits of one organization this cycle: included in the plan, added, used, left, and the key it may use. */
export function CreditsPanel({ org, credits: c, grants, onGrant }) {
  return (
    <Panel title="AI credits · November" actions={<Button size="sm" icon={Sparkles} onClick={onGrant}>Grant credits</Button>}>
      <div className="stack adm-bill-credits">
        {c.ownKey ? (
          <div className="adm-bill-note"><KeyRound aria-hidden="true" /><span>{org.name} uses its own {c.provider} API key. Its {fmt(c.actions)} AI actions this month did not use credits.</span></div>
        ) : <Meter used={c.used} limit={c.included + c.added} />}
        <dl className="adm-bill-kv">
          <dt>Included in plan</dt><dd className="ez-mono">{fmt(c.included)}</dd>
          <dt>Added this month</dt><dd className="ez-mono">{fmt(c.added)}</dd>
          <dt>Used this month</dt><dd className="ez-mono">{fmt(c.used)}</dd>
          <dt>Left</dt><dd className="ez-mono">{fmt(c.left)}</dd>
          <dt>Runs on</dt><dd>{aiSourceText(c)}{c.keyState === 'Saved, not in use' && <span className="muted"> · {c.provider} key saved, not in use</span>}</dd>
        </dl>
        {grants.length > 0 && (
          <div>
            <div className="ez-overline adm-bill-label">Added this month</div>
            <ul className="adm-bill-grants">
              {grants.map((g) => (
                <li key={g.id}><span className="ez-mono">+{fmt(g.amount)}</span><span className="grow">{g.kind === 'bought' ? `Bought by ${g.by}` : `Granted by ${g.by}`} · {g.reason}</span><span className="ez-meta">{g.when}</span></li>
              ))}
            </ul>
          </div>
        )}
        <p className="ez-meta">Credits reset on 1 Dec. Credits the organization buys or EzyDesk grants expire with the cycle. <Link to="/ai/usage">Platform AI credits</Link></p>
      </div>
    </Panel>
  )
}

const AMOUNTS = ['500', '1000', '2500', '5000']
/** Staff grant extra AI credits for this cycle: free, with a reason, logged and undoable from the toast. */
export function GrantCreditsDialog({ org, onClose }) {
  const [amount, setAmount] = useState('1000')
  if (!org) return null
  return (
    <ConfirmModal open onClose={onClose} title={`Grant AI credits to ${org.name}`} confirmLabel="Grant credits"
      reasonPlaceholder="For example: AI agent answered wrongly during INC-263, credits returned"
      body={<>Free extra credits for this cycle. They expire on 30 Nov with the cycle and show to the organization in AI settings. {org.owner} is emailed.</>}
      onConfirm={(reason) => {
        const row = grantCredits(org.id, Number(amount), reason)
        onClose()
        toastUndo(`${fmt(Number(amount))} AI credits granted to ${org.name}`, () => removeGrant(row.id))
      }}>
      <Field label="Credits"><SelectV value={amount} onChange={setAmount} options={AMOUNTS.map((a) => ({ value: a, label: fmt(Number(a)) }))} /></Field>
    </ConfirmModal>
  )
}
