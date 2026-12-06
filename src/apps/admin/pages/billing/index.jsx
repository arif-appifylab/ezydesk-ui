// Billing: EzyDesk's own SaaS billing for organizations (Stripe Billing pattern).
//   subscriptions  plan, status and renewal per organization; rows open the org's Plan & billing tab
//   invoices       every invoice, ?org= filters, ?invoice= opens one; refunds need a reason
//   recovery       failed payments: Smart Retries schedule, dunning emails and what happens after the last try
import './billing.css'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Download, RotateCcw, Mail, MoreHorizontal, CircleCheck, CalendarPlus, Receipt } from 'lucide-react'
import { PageHeader, Button, Input, Table, KpiRow, Panel, Field, Drawer, Empty, Menu, MenuItem } from '../../../../components/ui'
import { OrgLink, ConfirmModal, SelectV, useOrgs } from '../../admin-kit'
import { toast } from '../../Shell'
import {
  PLANS, planById, SUB_STATUS, useSubs, priceOf, mrrOf, money, useInvoices, refundInvoice, useRecovery, retryPayment,
  sendCardLink, extendGrace, markPaid, saveRecoverySettings, findOrg, downloadCsv, logAudit, daysUntil,
} from '../../store'
import { InvoiceStatus, SubStatus } from './kit'
import { Toggle } from '../support/kit'

const DEMO_NOTE = 'Showing the 10 demo organizations of 128.'

/* ================= subscriptions ================= */
function Subscriptions() {
  const navigate = useNavigate()
  const [orgs] = useOrgs()
  const subs = useSubs()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [plan, setPlan] = useState('all')
  const all = orgs.map((o) => ({ ...o, sub: subs[o.id] })).filter((o) => o.sub)
  const rows = all
    .filter((o) => !q || `${o.name} ${o.domain} ${o.owner}`.toLowerCase().includes(q.toLowerCase()))
    .filter((o) => status === 'all' || o.sub.status === status)
    .filter((o) => plan === 'all' || o.sub.plan === plan)
  const mrr = all.reduce((n, o) => n + mrrOf(o.sub), 0)
  const exportCsv = () => {
    downloadCsv('subscriptions.csv', [['Organization', (o) => o.name], ['Plan', (o) => planById(o.sub.plan).name], ['Period', (o) => o.sub.period], ['Status', (o) => SUB_STATUS[o.sub.status][0]], ['Price', (o) => priceOf(o.sub)], ['MRR', (o) => mrrOf(o.sub)], ['Renews', (o) => o.sub.renews ?? ''], ['Payment method', (o) => o.sub.card ?? '']], rows)
    logAudit({ action: 'Data exported', target: `Subscriptions (${rows.length} rows)` })
    toast(`CSV of ${rows.length} subscriptions downloaded`)
  }
  return (
    <>
      <PageHeader title="Subscriptions" subtitle={`Plan, status and renewal for each organization. ${DEMO_NOTE}`}
        actions={<Button variant="ghost" icon={Download} onClick={exportCsv} disabled={rows.length === 0}>Export CSV</Button>} />
      <KpiRow items={[
        { label: 'Monthly recurring revenue', value: money(mrr) },
        { label: 'Paying', value: all.filter((o) => o.sub.status === 'active' || o.sub.status === 'past_due').length },
        { label: 'In trial', value: all.filter((o) => o.sub.status === 'trialing').length },
        { label: 'Past due', value: all.filter((o) => o.sub.status === 'past_due').length },
      ]} />
      <Panel pad={false}>
        <div className="adm-bill-toolbar">
          <Input icon={Search} placeholder="Search organizations" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search organizations" />
          <SelectV value={status} onChange={setStatus} aria-label="Status" options={[{ value: 'all', label: 'Any status' }, ...Object.entries(SUB_STATUS).map(([k, [l]]) => ({ value: k, label: l }))]} />
          <SelectV value={plan} onChange={setPlan} aria-label="Plan" options={[{ value: 'all', label: 'Any plan' }, ...PLANS.map((p) => ({ value: p.id, label: p.name }))]} />
        </div>
        {rows.length === 0 ? <Empty title="No subscriptions match">Try another status or plan.</Empty> : (
          <Table rows={rows} onRowClick={(o) => navigate(`/orgs/all?org=${o.id}&tab=billing`)} columns={[
            { key: 'name', label: 'Organization', render: (o) => <OrgLink id={o.id} /> },
            { key: 'plan', label: 'Plan', render: (o) => <span>{planById(o.sub.plan).name}<span className="muted"> · {o.sub.period}</span>{o.sub.pendingPlan && <span className="muted"> → {planById(o.sub.pendingPlan.plan).name}</span>}</span> },
            { key: 'status', label: 'Status', render: (o) => <SubStatus status={o.sub.status} /> },
            { key: 'price', label: 'Price', align: 'right', render: (o) => <span className="ez-mono">{money(priceOf(o.sub))}</span> },
            { key: 'mrr', label: 'MRR', align: 'right', render: (o) => <span className="ez-mono">{money(mrrOf(o.sub))}</span> },
            { key: 'renews', label: 'Renews', render: (o) => <span className="small muted adm-kit-nowrap">{o.sub.cancelAt ? `Cancels ${o.sub.cancelAt}` : o.sub.status === 'trialing' ? `Trial ends ${o.trialEnds}` : o.sub.renews ?? '—'}</span> },
          ]} />
        )}
        <div className="adm-bill-foot ez-meta">Open an organization to change its plan, cancel, or grant AI credits. Plan limits are in Limits & quotas.</div>
      </Panel>
    </>
  )
}

/* ================= invoices ================= */
function Invoices() {
  const [params, setParams] = useSearchParams()
  const invoices = useInvoices()
  const orgFilter = params.get('org')
  const openId = params.get('invoice')
  const [status, setStatus] = useState('all')
  const [refund, setRefund] = useState(null)
  const rows = invoices.filter((i) => (!orgFilter || i.org === orgFilter) && (status === 'all' || i.status === status))
  const cur = invoices.find((i) => i.id === openId)
  const open = (id) => setParams(orgFilter ? { org: orgFilter, invoice: id } : { invoice: id })
  const close = () => setParams(orgFilter ? { org: orgFilter } : {})
  return (
    <>
      <PageHeader title="Invoices" subtitle={`Invoices EzyDesk sent to organizations, newest first. ${DEMO_NOTE}`} />
      <KpiRow items={[
        { label: 'Paid in November', value: money(rows.filter((i) => i.status === 'paid' && i.date.includes('Nov')).reduce((n, i) => n + i.amount, 0)) },
        { label: 'Failed', value: money(rows.filter((i) => i.status === 'failed').reduce((n, i) => n + i.amount, 0)) },
        { label: 'Refunded', value: money(rows.filter((i) => i.status === 'refunded').reduce((n, i) => n + i.amount, 0)) },
      ]} />
      <Panel pad={false}>
        <div className="adm-bill-toolbar">
          <SelectV value={status} onChange={setStatus} aria-label="Status" options={[{ value: 'all', label: 'Any status' }, { value: 'paid', label: 'Paid' }, { value: 'failed', label: 'Payment failed' }, { value: 'refunded', label: 'Refunded' }]} />
          {orgFilter && <><span className="small muted">Organization</span><OrgLink id={orgFilter} /><Button size="sm" variant="ghost" onClick={() => setParams({})}>Show all organizations</Button></>}
        </div>
        {rows.length === 0 ? <Empty icon={Receipt} title="No invoices here">Invoices show here once an organization is billed.</Empty> : (
          <Table rows={rows} onRowClick={(i) => open(i.id)} columns={[
            { key: 'id', label: 'Invoice', render: (i) => <span className="ez-table__id">{i.id}</span> },
            { key: 'org', label: 'Organization', render: (i) => <OrgLink id={i.org} /> },
            { key: 'what', label: 'For', render: (i) => <span className="small truncate">{i.lines[0][0]}</span> },
            { key: 'date', label: 'Date', render: (i) => <span className="small muted adm-kit-nowrap">{i.date}</span> },
            { key: 'amount', label: 'Amount', align: 'right', render: (i) => <span className="ez-mono">{money(i.amount)}</span> },
            { key: 'status', label: 'Status', render: (i) => <InvoiceStatus status={i.status} /> },
          ]} />
        )}
      </Panel>
      <Drawer open={!!cur} onClose={close} title={cur ? `Invoice ${cur.id}` : ''}
        footer={cur && <>
          {cur.status === 'paid' && <Button variant="danger" onClick={() => setRefund(cur)}>Refund invoice</Button>}
          {cur.status === 'failed' && <Link className="vela-btn vela-btn--secondary" to={`/billing/recovery?org=${cur.org}`}>Open recovery</Link>}
          <Button onClick={close}>Close</Button>
        </>}>
        {cur && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row"><InvoiceStatus status={cur.status} /><OrgLink id={cur.org} /></div>
            <dl className="adm-bill-kv">
              <dt>Date</dt><dd>{cur.date}</dd>
              <dt>Billed to</dt><dd>{findOrg(cur.org)?.owner} (owner)</dd>
              {cur.refunded && <><dt>Refunded</dt><dd>{cur.refunded}</dd></>}
              {cur.paidNote && <><dt>Note</dt><dd>{cur.paidNote}</dd></>}
            </dl>
            <table className="adm-bill-lines">
              <tbody>
                {cur.lines.map(([l, a]) => <tr key={l}><td>{l}</td><td>{money(a)}</td></tr>)}
                <tr className="total"><td>Total</td><td>{money(cur.amount)}</td></tr>
              </tbody>
            </table>
          </div>
        )}
      </Drawer>
      <ConfirmModal open={!!refund} onClose={() => setRefund(null)} danger title={refund ? `Refund ${refund.id}` : ''} confirmLabel="Refund invoice"
        body={refund && <>{money(refund.amount)} goes back to {findOrg(refund.org)?.name}'s payment method in 5 to 10 days. The subscription is not changed. This cannot be undone.</>}
        reasonPlaceholder="For example: charged twice after a plan change, support request S-2298"
        onConfirm={(reason) => { refundInvoice(refund.id, reason); toast(`${refund.id} refunded`); setRefund(null) }} />
    </>
  )
}

/* ================= failed payments ================= */
const AFTER = ['Cancel the subscription', 'Mark the invoice unpaid and keep the workspace', 'Leave it past due']
function Recovery() {
  const [params] = useSearchParams()
  const [orgs] = useOrgs()
  const subs = useSubs()
  const invoices = useInvoices()
  const { settings, cases } = useRecovery()
  const [draft, setDraft] = useState(settings)
  const [ask, setAsk] = useState(null) // { kind: 'grace' | 'paid' | 'settings', org }
  const [days, setDays] = useState('7')
  const focus = params.get('org')
  const list = Object.keys(cases).map((id) => ({ id, org: orgs.find((o) => o.id === id), c: cases[id], inv: invoices.find((i) => i.id === cases[id].invoice) }))
    .sort((a, b) => (a.id === focus ? -1 : b.id === focus ? 1 : 0))
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings)
  const set = (k) => (v) => setDraft((d) => ({ ...d, [k]: v }))
  const target = ask?.org && orgs.find((o) => o.id === ask.org)
  return (
    <>
      <PageHeader title="Failed payments" subtitle="Card payments that failed, the retries left and what happens after the last one. Stripe Smart Retries picks the retry times." />
      <KpiRow items={[
        { label: 'Past due', value: list.length },
        { label: 'Amount at risk', value: money(list.reduce((n, r) => n + (r.inv?.amount ?? 0), 0)) },
        { label: 'Next retry', value: list.length ? [...list].sort((x, y) => daysUntil(x.c.next) - daysUntil(y.c.next))[0].c.next : '—' },
      ]} />
      <div className="adm-bill-grid">
        <div className="adm-bill-cases">
          {list.length === 0 && <Panel><Empty icon={CircleCheck} title="No failed payments">Every organization's last payment went through.</Empty></Panel>}
          {list.map(({ id, org, c, inv }) => (
            <Panel key={id} pad={false}>
              <div className="adm-bill-case">
                <div className="adm-bill-case-head">
                  <OrgLink id={id} sub={`${planById(subs[id].plan).name} · ${subs[id].card ?? 'no card'}`} size={undefined} />
                  <span className="grow" />
                  <Link className="ez-table__id" to={`/billing/invoices?invoice=${c.invoice}`}>{c.invoice}</Link>
                  <span className="ez-mono">{money(inv?.amount ?? 0)}</span>
                  <SubStatus status={subs[id].status} />
                </div>
                <ul className="adm-bill-steps" aria-label="Payment attempts and emails">
                  {c.attempts.map(([w, r, manual], i) => <li key={`a${i}`}><span className="ez-mono">{w}</span><span className="bad">{manual ? 'Manual retry' : `Try ${c.attempts.slice(0, i + 1).filter((x) => !x[2]).length}`} failed: {r.toLowerCase()}</span></li>)}
                  {c.emails.map(([w, t], i) => <li key={`e${i}`}><span className="ez-mono">{w}</span><span>Emailed {org?.owner}: “{t}”</span></li>)}
                </ul>
                <div className="ez-meta">{c.next === c.final ? `Last automatic try ${c.final}` : `Next try ${c.next}, last try ${c.final}`}; after that: {settings.after.toLowerCase()}.</div>
                <div className="row wrap">
                  <Button size="sm" icon={RotateCcw} onClick={() => { const why = retryPayment(id); toast(`Payment for ${org?.name} failed again: ${why.toLowerCase()}`) }}>Retry now</Button>
                  <Button size="sm" variant="ghost" icon={Mail} onClick={() => { sendCardLink(id); toast(`Card update link emailed to ${org?.owner}`) }}>Send card update link</Button>
                  <Menu width={220} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More for ${org?.name}`} />}>
                    <MenuItem icon={CalendarPlus} onClick={() => setAsk({ kind: 'grace', org: id })}>Extend grace period…</MenuItem>
                    <MenuItem icon={CircleCheck} onClick={() => setAsk({ kind: 'paid', org: id })}>Mark as paid…</MenuItem>
                  </Menu>
                </div>
              </div>
            </Panel>
          ))}
        </div>
        <Panel title="Recovery settings">
          <div className="stack">
            <div className="adm-support-setrow"><div><b>Smart Retries</b><small>Retry at the times a payment is most likely to succeed.</small></div><Toggle on={draft.smart} onChange={set('smart')} label="Smart Retries" /></div>
            <Field label="Retries"><SelectV value={draft.tries} onChange={set('tries')} options={['2 tries', '4 tries', '8 tries']} /></Field>
            <Field label="Within"><SelectV value={draft.window} onChange={set('window')} options={['1 week', '2 weeks', '3 weeks']} /></Field>
            <Field label="After the last try"><SelectV value={draft.after} onChange={set('after')} options={AFTER} /></Field>
            <div className="adm-support-setrow"><div><b>Email the owner when a payment fails</b><small>With a link to update the card.</small></div><Toggle on={draft.emailFailed} onChange={set('emailFailed')} label="Email on failed payment" /></div>
            <div className="adm-support-setrow"><div><b>Email before a card expires</b><small>Sent 30 and 7 days before.</small></div><Toggle on={draft.emailCard} onChange={set('emailCard')} label="Email before card expires" /></div>
            <div className="row">
              {dirty && <Button variant="ghost" onClick={() => setDraft(settings)}>Discard</Button>}
              <span className="grow" />
              <Button variant="primary" disabled={!dirty} onClick={() => setAsk({ kind: 'settings' })}>Save settings</Button>
            </div>
          </div>
        </Panel>
      </div>
      <ConfirmModal open={ask?.kind === 'grace'} onClose={() => setAsk(null)} title={target ? `Extend grace period for ${target.name}` : ''} confirmLabel="Extend grace period"
        body={target && <>Moves the last try from <b>{cases[target.id]?.final}</b>. The workspace keeps working until then.</>}
        reasonPlaceholder="For example: owner is switching banks, promised payment by bank transfer"
        onConfirm={(reason) => { const d = extendGrace(target.id, Number(days), reason); toast(`Last try for ${target.name} moved to ${d}`); setAsk(null) }}>
        <Field label="Extend by"><SelectV value={days} onChange={setDays} options={[{ value: '7', label: '7 days' }, { value: '14', label: '14 days' }]} /></Field>
      </ConfirmModal>
      <ConfirmModal open={ask?.kind === 'paid'} onClose={() => setAsk(null)} title={target ? `Mark ${cases[target.id]?.invoice} as paid` : ''} confirmLabel="Mark as paid"
        body={target && <>Use this when {target.name} paid outside the card flow, for example by bank transfer. Retries stop and the subscription becomes active.</>}
        reasonPlaceholder="For example: bank transfer received 17 Nov, reference NW-4471"
        onConfirm={(reason) => { markPaid(target.id, reason); toast(`${target.name} is paid up`); setAsk(null) }} />
      <ConfirmModal open={ask?.kind === 'settings'} onClose={() => setAsk(null)} title="Save recovery settings" confirmLabel="Save settings"
        body="Applies to every failed payment from now on, including the ones listed here."
        onConfirm={(reason) => { saveRecoverySettings(draft, reason); toast('Recovery settings saved'); setAsk(null) }} />
    </>
  )
}

export default function BillingPage({ page }) {
  if (page === 'invoices') return <Invoices />
  if (page === 'recovery') return <Recovery />
  return <Subscriptions />
}
