import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sparkles, RefreshCw, Search, TrendingUp, ArrowUpRight, ArrowDownRight, MessageSquare, SquareKanban, Ticket, BookOpen, Plus, Tag, Trash2 } from 'lucide-react'
import { Panel, Table, Chip, Drawer, Button, Input, Segmented, Avatar, Modal, Field, Select, Alert } from '../../components/ui'
import { ReportShell, useFilters, Kpis } from './Shell'
import { LineChart, SplitBar } from './charts'
import { labels, rates, avg, delta, fmtN, fmtPct, scaled, split } from './data'
import { THREADS } from '../inbox/data'
import { useAi, aiSourceLine, spendCredits, AI_SETTINGS_HREF } from '../../data/aiCredits'
import { articleHref } from '../../data/articles'
import { useProducts } from '../../data/workspace'
import { createStore, useStore, toast, toastUndo } from '../settings/toast'

// Recurring topics found by EzyDesk's built-in AI (runs on the workspace's AI credits or its own API key). perDay = conversations per day (whole org); change = vs previous period (%);
// senti = [positive, neutral, negative] shares. thread = first matching inbox thread (src/pages/inbox/data.js).
const TOPICS = [
  { id: 'payout', name: 'Payout delays', product: 'Acme Pay', perDay: 19, change: 64, senti: [0.08, 0.34, 0.58], rising: true, since: 'Thu 12 Nov', thread: 't6',
    summary: 'Merchants asking why payouts scheduled for the 12th–14th have not arrived. Most are EUR accounts paid out by SEPA, after the new payout schedule.',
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
  sso: [['kb', 'Setting up SAML SSO · Help center', articleHref('Setting up SAML SSO')]],
}
const LINK_ICON = { card: SquareKanban, request: Ticket, kb: BookOpen }
// The product inbox of a topic (the inbox has no topic filter, so this is the closest list).
// The inbox search that lists a topic's conversations (?q= prefills Conversations search).
const TOPIC_Q = { payout: 'payout', import: 'import', sso: 'SSO', reader: 'reader', invoice: 'invoice', api: 'rate limit', wismo: 'order', praise: 'thanks' }
const topicQ = (t) => TOPIC_Q[t.id] ?? t.keywords?.[0] ?? t.name
const inboxHref = (product, q) => `${product === 'All products' ? '/inbox/all' : `/inbox/${product.toLowerCase().replace(/\s+/g, '-')}`}${q ? `?q=${encodeURIComponent(q)}` : ''}`
// An example quote opens its conversation when the inbox has it.
const threadHref = (who) => { const th = THREADS.find((x) => x.name === who); return th ? `/inbox/${th.product}?thread=${th.id}` : null }

// Custom topics (Intercom custom topics): a name and keywords. Conversations that mention a keyword are counted;
// no AI is used, so they cost no credits. perDay is estimated from the keywords until the next nightly run.
export const customTopicsStore = createStore([
  { id: 'c-refund-eur', name: 'EUR refunds', product: 'Acme Pay', keywords: ['refund', 'EUR', 'SEPA'], perDay: 5, change: 12, senti: [0.1, 0.48, 0.42], custom: true, since: 'Custom', by: 'Rafi Hasan' },
])
const estimate = (kw) => Math.max(1, Math.min(18, kw.reduce((n, k) => n + ((k.length * 7) % 5) + 1, 0)))

// Breakdowns (Zendesk intelligent triage): intent, language and sentiment, each with CSAT.
const BREAKDOWN = {
  intent: [['Get help using the product', 0.34, 94], ['Billing or payment question', 0.22, 91], ['Report a bug', 0.16, 88], ['Order status or delivery', 0.14, 92], ['Buy or upgrade', 0.08, 97], ['Cancel or downgrade', 0.06, 79]],
  language: [['English', 0.71, 94], ['Bangla', 0.09, 95], ['Spanish', 0.07, 93], ['German', 0.06, 90], ['Italian', 0.04, 92], ['Japanese', 0.03, 96]],
  sentiment: [['Positive', 0.24, 99], ['Neutral', 0.49, 94], ['Negative', 0.27, 78]],
}
const BY = [{ id: 'intent', label: 'Intent' }, { id: 'language', label: 'Language' }, { id: 'sentiment', label: 'Sentiment' }]
const periodStart = (range) => 17 - (range === '7d' ? 6 : range === '30d' ? 29 : 90)
const sinceDay = (t) => { const m = /(\d+) Nov/.exec(t.since); return m ? Number(m[1]) : null }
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
  const [out, setOut] = useState(false)
  const [by, setBy] = useState('intent')
  const [form, setForm] = useState(null) // { id?, name, keywords, product }
  const [customs, setCustoms] = useStore(customTopicsStore)
  const [ai] = useAi()
  const products = useProducts()
  const navigate = useNavigate()
  const L = labels(f)

  const inProduct = (t) => f.product === 'All products' || t.product === f.product || t.product === 'All products'
  const all = [...TOPICS, ...customs].filter(inProduct).map((t) => ({ ...t, n: scaled(f, t.perDay, { productable: t.product === 'All products' }) }))
  const rows = all
    .filter((t) => !q || t.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'volume' ? b.n - a.n : b.change - a.change))
  const total = all.reduce((s, t) => s + t.n, 0) || 1
  const analysed = scaled(f, 260 * 7) // conversations in range
  const senti = [0, 1, 2].map((k) => all.reduce((s, t) => s + t.n * t.senti[k], 0))
  const neg = rates(f, 'tp-neg', { all: 27, Morning: 25, Evening: 27, Night: 33 }, { noise: 0.12 })
  const rising = all.filter((t) => t.rising)
  const newRising = rising.filter((t) => sinceDay(t) && sinceDay(t) >= periodStart(f.range)).length
  const topic = all.find((t) => t.id === open)
  // Sentiment shares follow the sentiment bar above, so the page shows one split.
  const breakdown = (() => { const rows = BREAKDOWN[by]; const n = split(analysed, by === 'sentiment' ? senti : rows.map(([, sh]) => sh)); return rows.map(([label, , csat], i) => ({ id: label, label, n: n[i], csat })) })()
  // One credit per 100 conversations read again.
  const cost = Math.max(1, Math.ceil(analysed / 100))

  const rerun = () => {
    if (!spendCredits(cost)) { setOut(true); return }
    setOut(false); setRunning(true)
    setTimeout(() => { setRunning(false); setLastRun('just now'); toast(`Topics updated · ${cost} AI credits used`) }, 1400)
  }
  const saveTopic = () => {
    const keywords = form.keywords.split(',').map((k) => k.trim()).filter(Boolean)
    if (form.id) setCustoms((cs) => cs.map((c) => (c.id === form.id ? { ...c, name: form.name.trim(), product: form.product, keywords, perDay: estimate(keywords) } : c)))
    else setCustoms((cs) => [...cs, { id: `c-${Date.now()}`, name: form.name.trim(), product: form.product, keywords, perDay: estimate(keywords), change: 0, senti: [0.2, 0.55, 0.25], custom: true, since: 'Custom', by: 'Rafi Hasan' }])
    toast(form.id ? `${form.name.trim()} saved` : `${form.name.trim()} added. Past conversations are matched now.`)
    setForm(null)
  }
  const removeTopic = (t) => {
    const at = customs.findIndex((c) => c.id === t.id)
    setCustoms((cs) => cs.filter((c) => c.id !== t.id)); setOpen(null)
    toastUndo(`${t.name} deleted`, () => customTopicsStore.set((cs) => [...cs.slice(0, at), t, ...cs.slice(at)]))
  }

  return (
    <ReportShell title="AI topics & trends" subtitle="Recurring topics, rising issues and sentiment from conversations" f={f} setF={setF}
      primary={<Button icon={RefreshCw} onClick={rerun} disabled={running} title={`Uses about ${cost} AI credits`}>{running ? 'Analysing…' : 'Re-run analysis'}</Button>}>
      <div className="rep-note">
        <Sparkles strokeWidth={1.8} size={16} aria-hidden="true" />
        <span className="grow">EzyDesk AI reads chat, email and social conversations every night at 06:00. Last run <span className="ez-mono">{lastRun}</span>. A re-run uses about <span className="ez-mono">{cost}</span> credits.</span>
        <Link to={AI_SETTINGS_HREF} className="xs muted rep-link">{aiSourceLine(ai)}</Link>
      </div>
      {out && (
        <Alert tone="warning" className="rep-notice">
          <span className="row wrap">Out of AI credits. The analysis was not re-run; the topics below are from <span className="ez-mono">{lastRun}</span>.<Link to={AI_SETTINGS_HREF} className="rep-link strong">Add credits</Link></span>
        </Alert>
      )}

      <Kpis items={[
        { label: 'Conversations analysed', value: fmtN(analysed), ...delta(f, 'tp-an') },
        { label: 'Topics found', value: String(all.length) },
        { label: 'Rising issues', value: String(rising.length), ...(f.compare === 'off' ? {} : { delta: newRising ? `${newRising} started this period` : 'None new this period', trend: newRising ? 'down' : undefined }) },
        { label: 'Negative sentiment', value: fmtPct(avg(neg)), ...delta(f, 'tp-neg', { lowerIsBetter: true, spread: 0.06, unit: ' pts' }) },
      ]} />

      <div className="grid g21 rep-gap">
        <Panel title="Rising issues" pad={false} actions={<span className="xs muted">Compared with previous period</span>}>
          {rising.length === 0 && <div className="small muted rep-pad">Nothing unusual for this filter.</div>}
          {rising.map((t) => (
            <button key={t.id} type="button" className="rep-alert rep-row-link rep-rise" onClick={() => setOpen(t.id)}>
              <TrendingUp strokeWidth={1.8} size={16} className={t.change > 30 ? 'bad' : 'warn'} aria-hidden="true" />
              <span className="grow small"><b>{t.name}</b><span className="muted"> · {t.product} · since {t.since}</span></span>
              <Chip tone={t.change > 30 ? 'bad' : 'warn'}><span className="ez-mono">+{t.change}%</span></Chip>
            </button>
          ))}
        </Panel>
        <Panel title="Sentiment">
          <SplitBar parts={[{ label: 'Positive', value: senti[0], tone: 'ok' }, { label: 'Neutral', value: senti[1] }, { label: 'Negative', value: senti[2], tone: 'bad' }]} />
          <div className="rep-gap-top">
            <LineChart series={[{ name: 'Negative', values: neg }]} labels={L} fmt={fmtPct} yLabel="Negative share" height={130} />
          </div>
        </Panel>
      </div>

      <Panel title="Breakdown" pad={false} className="rep-gap" actions={<Segmented items={BY} value={by} onChange={setBy} />}>
        <Table rows={breakdown} columns={[
          { key: 'label', label: BY.find((b) => b.id === by).label, render: (r) => <b>{r.label}</b> },
          { key: 'n', label: 'Conversations', align: 'right', render: (r) => fmtN(r.n) },
          { key: 'share', label: 'Share', align: 'right', render: (r) => fmtPct((r.n / (analysed || 1)) * 100) },
          { key: 'csat', label: 'CSAT', align: 'right', render: (r) => <span className={r.csat < 85 ? 'bad' : ''}>{r.csat}%</span> },
        ]} />
      </Panel>

      <Panel title="Recurring topics" pad={false}
        actions={<>
          <div className="rep-f"><Input icon={Search} placeholder="Search topics" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search topics" /></div>
          <Segmented items={[{ id: 'volume', label: 'Volume' }, { id: 'change', label: 'Change' }]} value={sort} onChange={setSort} />
          <Button size="sm" variant="ghost" icon={Plus} onClick={() => setForm({ name: '', keywords: '', product: f.product === 'All products' ? 'All products' : f.product })}>Add topic</Button>
        </>}>
        {rows.length ? (
          <Table rows={rows} onRowClick={(r) => setOpen(r.id)} columns={[
            { key: 'name', label: 'Topic', render: (r) => <span className="row"><b>{r.name}</b>{r.custom && <Chip><Tag strokeWidth={1.8} size={12} aria-hidden="true" /> Keywords</Chip>}</span> },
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
        footer={topic && <>
          {topic.custom && <Button variant="ghost" className="danger" icon={Trash2} onClick={() => removeTopic(topic)}>Delete</Button>}
          {topic.custom && <Button onClick={() => { setForm({ id: topic.id, name: topic.name, keywords: topic.keywords.join(', '), product: topic.product }); setOpen(null) }}>Edit topic</Button>}
          <div className="grow" />
          <Button onClick={() => setOpen(null)}>Close</Button>
          <Button variant="primary" icon={MessageSquare} onClick={() => navigate(inboxHref(topic.product, topicQ(topic)))}>Open conversations</Button>
        </>}>
        {topic && (
          <div className="stack">
            <div className="small muted">
              {topic.product}{f.compare !== 'off' && <> · <span className={`ez-mono ${topic.change > 20 ? 'bad' : ''}`}>{topic.change > 0 ? '+' : topic.change < 0 ? '−' : ''}{Math.abs(topic.change)}%</span> vs previous</>} · {topic.custom ? `Custom topic by ${topic.by}` : topic.since === 'Recurring' ? 'Recurring' : `Since ${topic.since}`}
            </div>
            {topic.custom ? (
              <div>
                <div className="ez-overline rep-label">Keywords</div>
                <div className="row wrap">{topic.keywords.map((k) => <Chip key={k}>{k}</Chip>)}</div>
                <div className="xs muted rep-mt">Counts conversations that mention any keyword. Keyword topics use no AI credits.</div>
              </div>
            ) : (
              <div>
                <div className="ez-overline rep-label">AI summary</div>
                <div className="small">{topic.summary}</div>
                <div className="xs muted rep-mt">From the {lastRun === 'just now' ? 'latest' : `${lastRun}`} run · <Link to={AI_SETTINGS_HREF} className="rep-link">{aiSourceLine(ai)}</Link></div>
              </div>
            )}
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
            {topic.examples?.length > 0 && (
              <div>
                <div className="ez-overline rep-label">Example conversations</div>
                {topic.examples.map((e) => {
                  const href = threadHref(e.who)
                  return (
                    <div key={e.text} className="rep-quote">
                      <div className="row rep-quote-head">
                        <Avatar name={e.who} size={24} /><b className="small">{href ? <Link to={href} className="rep-link">{e.who}</Link> : e.who}</b>
                        <span className="xs muted grow">{e.ch}</span>
                        <Chip tone={TONE[e.s]}>{SENT_LABEL[e.s]}</Chip>
                      </div>
                      <div className="muted">“{e.text}”</div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit topic' : 'Add topic'} width={480}
        footer={<><Button onClick={() => setForm(null)}>Cancel</Button><Button variant="primary" disabled={!form?.name.trim() || !form?.keywords.trim()} onClick={saveTopic}>{form?.id ? 'Save topic' : 'Add topic'}</Button></>}>
        {form && (
          <div className="stack">
            <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. EUR refunds" autoFocus /></Field>
            <Field label="Keywords" hint="Separate with commas. A conversation that mentions any of them is counted."><Input value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} placeholder="refund, SEPA, EUR" /></Field>
            <Field label="Product"><Select value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} options={['All products', ...products.map((p) => p.name)]} /></Field>
          </div>
        )}
      </Modal>
    </ReportShell>
  )
}
