import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, RefreshCw, Search, TrendingUp, ArrowUpRight, ArrowDownRight, MessageSquare, SquareKanban, Ticket, BookOpen } from 'lucide-react'
import { Panel, KpiRow, Table, Chip, Drawer, Button, Input, Segmented, Avatar } from '../../components/ui'
import { ReportShell, useFilters } from './Shell'
import { LineChart, SplitBar } from './charts'
import { labels, rates, avg, delta, fmtN, fmtPct, scaled } from './data'
import { THREADS } from '../inbox/data'

// Recurring topics found by the connected AI. perDay = conversations per day (whole org); change = vs previous period (%);
// senti = [positive, neutral, negative] shares. thread = first matching inbox thread (src/pages/inbox/data.js).
const TOPICS = [
  { id: 'payout', name: 'Payout delays', product: 'Acme Pay', perDay: 19, change: 64, senti: [0.08, 0.34, 0.58], rising: true, since: 'Thu 12 Nov', thread: 't6',
    summary: 'Merchants asking why payouts scheduled for the 12th–14th have not arrived. Most mention the same bank (HDFC) and the new payout schedule.',
    examples: [
      { who: 'John Carter', ch: 'Website chat', s: 'bad', text: 'Third day without the payout. The dashboard says “processing”. What is going on?' },
      { who: 'Yuki Tanaka', ch: 'Email', s: 'bad', text: 'Our weekly payout is late again. We need a date we can tell our finance team.' },
      { who: 'Sam Patel', ch: 'WhatsApp', s: 'neutral', text: 'Is the payout delay related to the bank holiday? Just checking before I escalate.' },
    ] },
  { id: 'import', name: 'Contact import fails (CSV)', product: 'Acme CRM', perDay: 14, change: 38, senti: [0.06, 0.41, 0.53], rising: true, since: 'Mon 16 Nov',
    summary: 'CSV imports over 5,000 rows stop at “Mapping fields”. Started after the 4.12 release.',
    examples: [
      { who: 'Priya Mehta', ch: 'Website chat', s: 'bad', text: 'Import is stuck at mapping fields for 20 minutes. File has 8k rows.' },
      { who: 'Marco Rossi', ch: 'Email', s: 'neutral', text: 'Should I split the CSV into smaller files? The import keeps hanging.' },
    ] },
  { id: 'sso', name: 'SSO setup (Okta, Google)', product: 'Acme CRM', perDay: 11, change: 6, senti: [0.31, 0.55, 0.14], since: 'Recurring', thread: 't1',
    summary: 'Admins setting up SAML with Okta or Google Workspace; most questions are about the ACS URL and attribute mapping.',
    examples: [
      { who: 'Ana Lopez', ch: 'Website chat', s: 'neutral', text: 'Where do I find the ACS URL for Okta? The guide shows an old screen.' },
      { who: 'Marco Rossi', ch: 'Email', s: 'ok', text: 'Got SSO working with Google, thanks for the walkthrough.' },
    ] },
  { id: 'reader', name: 'Card reader pairing', product: 'Acme Pay', perDay: 9, change: -12, senti: [0.22, 0.5, 0.28], since: 'Recurring',
    summary: 'Bluetooth pairing issues with the R2 card reader, mostly on older Android phones.',
    examples: [
      { who: 'Sam Patel', ch: 'Messenger', s: 'neutral', text: 'Reader shows a blinking blue light and never pairs with my phone.' },
    ] },
  { id: 'invoice', name: 'Invoice and receipt copies', product: 'Acme Pay', perDay: 8, change: -4, senti: [0.4, 0.52, 0.08], since: 'Recurring', thread: 't2',
    summary: 'Requests for past invoices or VAT receipts. Most can be answered with the billing portal link.',
    examples: [
      { who: 'Yuki Tanaka', ch: 'Email', s: 'ok', text: 'Could you send the October invoice with our VAT number? Thanks!' },
    ] },
  { id: 'api', name: 'API rate limits', product: 'Acme Pay', perDay: 6, change: 21, senti: [0.12, 0.6, 0.28], rising: true, since: 'Fri 13 Nov', thread: 't19',
    summary: 'Developers hitting 429 errors on the /payments endpoint during bulk sync and reconciliation jobs.',
    examples: [
      { who: 'Sam Patel', ch: 'Email', s: 'neutral', text: 'We get 429s on /payments after ~100 requests a minute. Is there a higher limit on our plan?' },
      { who: 'Ivan Petrov', ch: 'Telegram', s: 'neutral', text: 'Our nightly reconciliation job keeps hitting the rate limit. Should we batch the calls?' },
    ] },
  { id: 'wismo', name: 'Where is my order?', product: 'Acme Store', perDay: 21, change: -6, senti: [0.18, 0.5, 0.32], since: 'Recurring', thread: 't15',
    summary: 'Shoppers asking for order status and tracking. Most are answered by the auto-answer rule; customs holds go to an agent.',
    examples: [
      { who: 'Carlos Mendes', ch: 'WhatsApp', s: 'bad', text: 'Order #4835 has been stuck at customs for 3 days. Can someone check?' },
      { who: 'Beth Collins', ch: 'SMS', s: 'ok', text: 'Perfect, thank you!' },
    ] },
  { id: 'praise', name: 'Thanks for quick help', product: 'All products', perDay: 7, change: 3, senti: [0.94, 0.06, 0], since: 'Recurring', thread: 't12',
    summary: 'Customers thanking the team after a resolved conversation.',
    examples: [
      { who: 'John Carter', ch: 'Website chat', s: 'ok', text: 'That fixed it. Thanks for the fast reply, really appreciate it.' },
    ] },
]

const TONE = { ok: 'ok', bad: 'bad', neutral: undefined }
// Work already linked to a topic (cards in Projects, requests in Requests, help articles in the KB).
const LINKED = {
  payout: [['card', 'PAY-257 · Payouts delayed for EUR accounts', '/projects/billing-board?card=PAY-257']],
  import: [['request', '#1030 · Bulk import stuck at 80%', '/tickets/all-open?id=1030']],
  api: [['request', '#1028 · API rate limit errors on /payments', '/tickets/all-open?id=1028']],
  invoice: [['card', 'PAY-264 · Invoice PDF shows wrong VAT number', '/projects/billing-board?card=PAY-264']],
  sso: [['kb', 'Setting up SAML SSO · Help center', '/kb/articles']],
}
const LINK_ICON = { card: SquareKanban, request: Ticket, kb: BookOpen }
// Opens the topic's first matching thread; without one, the product inbox.
const conversationsHref = (t) => {
  const th = THREADS.find((x) => x.id === t.thread)
  if (th) return `/inbox/${th.product}?thread=${th.id}`
  return t.product === 'All products' ? '/inbox/resolved' : `/inbox/${t.product.toLowerCase().replace(' ', '-')}`
}
const SENT_LABEL = { ok: 'Positive', bad: 'Negative', neutral: 'Neutral' }

function Mini({ senti }) {
  return <span className="rep-mini" title={`Positive ${fmtPct(senti[0] * 100)} · Neutral ${fmtPct(senti[1] * 100)} · Negative ${fmtPct(senti[2] * 100)}`}><span className="ok" style={{ width: `${senti[0] * 100}%` }} /><span style={{ width: `${senti[1] * 100}%` }} /><span className="bad" style={{ width: `${senti[2] * 100}%` }} /></span>
}

export default function Topics() {
  const [f, setF] = useFilters()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('volume')
  const [open, setOpen] = useState(null)
  const [running, setRunning] = useState(false)
  const [lastRun, setLastRun] = useState('06:00')
  const navigate = useNavigate()
  const L = labels(f)

  const inProduct = (t) => f.product === 'All products' || t.product === f.product || t.product === 'All products'
  const all = TOPICS.filter(inProduct).map((t) => ({ ...t, n: scaled(f, t.perDay, { productable: t.product === 'All products' }) }))
  const rows = all
    .filter((t) => !q || t.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'volume' ? b.n - a.n : b.change - a.change))
  const total = all.reduce((s, t) => s + t.n, 0) || 1
  const analysed = scaled(f, 260 * 7) // conversations in range
  const senti = [0, 1, 2].map((k) => all.reduce((s, t) => s + t.n * t.senti[k], 0))
  const neg = rates(f, 'tp-neg', { all: 27, Morning: 25, Evening: 27, Night: 33 }, { noise: 0.12 })
  const rising = all.filter((t) => t.rising)
  const topic = TOPICS.find((t) => t.id === open)

  const rerun = () => {
    setRunning(true)
    setTimeout(() => { setRunning(false); setLastRun('just now') }, 1400)
  }

  return (
    <ReportShell title="AI topics & trends" subtitle="Recurring topics, rising issues and sentiment from conversations" f={f} setF={setF}
      primary={<Button icon={RefreshCw} onClick={rerun} disabled={running}>{running ? 'Analysing…' : 'Re-run analysis'}</Button>}>
      <div className="rep-note">
        <Sparkles strokeWidth={1.8} size={16} aria-hidden="true" />
        <span className="grow">Generated by Claude, connected via EzyDesk MCP, from chat, email and social conversations. Refreshed daily.</span>
        <span className="xs muted">Last run <span className="ez-mono">{lastRun}</span></span>
      </div>

      <KpiRow items={[
        { label: 'Conversations analysed', value: fmtN(analysed), ...delta(f, 'tp-an') },
        { label: 'Topics found', value: String(all.length) },
        { label: 'Rising issues', value: String(rising.length), delta: rising.length ? `${rising.length} more than previous` : 'Same as previous', trend: rising.length ? 'down' : undefined },
        { label: 'Negative sentiment', value: fmtPct(avg(neg)), ...delta(f, 'tp-neg', { lowerIsBetter: true, spread: 0.06, unit: ' pts' }) },
      ]} />

      <div className="grid g21 rep-gap">
        <Panel title="Rising issues" pad={false} actions={<span className="xs muted">Compared with previous period</span>}>
          {rising.length === 0 && <div className="small muted rep-pad">Nothing unusual for this filter.</div>}
          {rising.map((t) => (
            <div key={t.id} className="rep-alert rep-row-link" onClick={() => setOpen(t.id)}>
              <TrendingUp strokeWidth={1.8} size={16} className={t.change > 30 ? 'bad' : 'warn'} aria-hidden="true" />
              <span className="grow small"><b>{t.name}</b><span className="muted"> · {t.product} · since {t.since}</span></span>
              <Chip tone={t.change > 30 ? 'bad' : 'warn'}><span className="ez-mono">+{t.change}%</span></Chip>
            </div>
          ))}
        </Panel>
        <Panel title="Sentiment">
          <SplitBar parts={[{ label: 'Positive', value: senti[0], tone: 'ok' }, { label: 'Neutral', value: senti[1] }, { label: 'Negative', value: senti[2], tone: 'bad' }]} />
          <div className="rep-gap-top">
            <LineChart series={[{ name: 'Negative', values: neg }]} labels={L} fmt={fmtPct} yLabel="Negative share" height={130} />
          </div>
        </Panel>
      </div>

      <Panel title="Recurring topics" pad={false}
        actions={<>
          <div className="rep-f"><Input icon={Search} placeholder="Search topics" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Segmented items={[{ id: 'volume', label: 'Volume' }, { id: 'change', label: 'Change' }]} value={sort} onChange={setSort} />
        </>}>
        {rows.length ? (
          <Table rows={rows} onRowClick={(r) => setOpen(r.id)} columns={[
            { key: 'name', label: 'Topic', render: (r) => <b>{r.name}</b> },
            { key: 'product', label: 'Product', render: (r) => <span className="small muted">{r.product}</span> },
            { key: 'n', label: 'Conversations', align: 'right', render: (r) => fmtN(r.n) },
            { key: 'share', label: 'Share', align: 'right', render: (r) => fmtPct((r.n / total) * 100) },
            { key: 'change', label: 'Change', align: 'right', render: (r) => (
              <span className={`row rep-change ${r.change > 20 ? 'bad' : r.change < 0 ? 'ok' : 'muted'}`}>
                {r.change >= 0 ? <ArrowUpRight strokeWidth={1.8} size={14} aria-hidden="true" /> : <ArrowDownRight strokeWidth={1.8} size={14} aria-hidden="true" />}{Math.abs(r.change)}%
              </span>
            ) },
            { key: 'senti', label: 'Sentiment', render: (r) => <Mini senti={r.senti} /> },
          ]} />
        ) : <div className="small muted rep-pad">No topics match “{q}”.</div>}
      </Panel>

      <Drawer open={!!topic} onClose={() => setOpen(null)} title={topic?.name ?? ''}
        footer={topic && <><Button onClick={() => setOpen(null)}>Close</Button><Button variant="primary" icon={MessageSquare} onClick={() => navigate(conversationsHref(topic))}>View conversations</Button></>}>
        {topic && (
          <div className="stack">
            <div className="small muted">
              {topic.product} · <span className={`ez-mono ${topic.change > 20 ? 'bad' : ''}`}>{topic.change > 0 ? '+' : '−'}{Math.abs(topic.change)}%</span> vs previous · {topic.since === 'Recurring' ? 'Recurring' : `Since ${topic.since}`}
            </div>
            <div>
              <div className="ez-overline rep-label">AI summary</div>
              <div className="small">{topic.summary}</div>
            </div>
            <div>
              <div className="ez-overline rep-label">Sentiment</div>
              <SplitBar parts={[{ label: 'Positive', value: topic.senti[0], tone: 'ok' }, { label: 'Neutral', value: topic.senti[1] }, { label: 'Negative', value: topic.senti[2], tone: 'bad' }]} />
            </div>
            {LINKED[topic.id] && (
              <div>
                <div className="ez-overline rep-label">Linked work</div>
                {LINKED[topic.id].map(([k, label, to]) => {
                  const Icon = LINK_ICON[k]
                  return <button key={label} className="rep-alert rep-row-link rep-widget-link" onClick={() => navigate(to)}><Icon strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /><span className="grow small">{label}</span><ArrowUpRight strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /></button>
                })}
              </div>
            )}
            <div>
              <div className="ez-overline rep-label">Example conversations</div>
              {topic.examples.map((e) => (
                <div key={e.text} className="rep-quote">
                  <div className="row rep-quote-head">
                    <Avatar name={e.who} size={24} /><b className="small">{e.who}</b>
                    <span className="xs muted grow">{e.ch}</span>
                    <Chip tone={TONE[e.s]}>{SENT_LABEL[e.s]}</Chip>
                  </div>
                  <div className="muted">“{e.text}”</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </ReportShell>
  )
}
