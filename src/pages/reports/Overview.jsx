import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, TriangleAlert, CircleAlert, Info, ArrowRight, LayoutDashboard, TrendingUp } from 'lucide-react'
import { Panel, Button, Tabs, KpiRow, Table, Modal, Field, Input, Select, Checkbox, Avatar, Drawer } from '../../components/ui'
import { ReportShell, useFilters } from './Shell'
import { BarChart, HBars, Legend } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, scaled, PRODUCT_F } from './data'

const ALERTS = [
  { tone: 'bad', icon: CircleAlert, text: 'Night shift first reply is 4m 10s, above the 3m target', link: 'chat', cta: 'Chat report', to: '/team/on-now', toLabel: "Who's on now" },
  { tone: 'warn', icon: TriangleAlert, text: 'Acme Pay chats up 31% this week, mostly payout delay questions', link: 'chat', cta: 'Chat report', to: '/inbox/acme-pay', toLabel: 'Acme Pay inbox' },
  { tone: 'warn', icon: TrendingUp, text: 'Rising topic: “Payout delays” up 64% since Thu 12 Nov, 58% negative', link: 'topics', cta: 'AI topics', to: '/projects/billing-board?card=PAY-257', toLabel: 'Card PAY-257' },
  { tone: 'warn', icon: TriangleAlert, text: '2 requests breached SLA (#1040, #1028)', link: 'requests', cta: 'Requests report', to: '/tickets/sla-breached', toLabel: 'SLA breached' },
  { tone: 'info', icon: Info, text: 'Saturday Night shift has no cover in the published schedule', link: 'team', cta: 'Team report', to: '/team/schedule', toLabel: 'Schedule' },
]

const SHIFT_ROWS = [
  { id: 'Morning', chats: 88, fr: '1m 55s', csat: '95%', backlog: 4 },
  { id: 'Evening', chats: 61, fr: '2m 40s', csat: '93%', backlog: 6 },
  { id: 'Night', chats: 35, fr: '4m 10s', csat: '91%', backlog: 4 },
]

const DASHBOARDS = [
  { id: 'd1', name: 'Support weekly', widgets: 8, owner: 'Rafi Hasan', shared: 'Customer Support', schedule: 'Mon 09:00 · PDF' },
  { id: 'd2', name: 'Release health', widgets: 6, owner: 'Lena Kraus', shared: 'Engineering', schedule: '—' },
  { id: 'd3', name: 'Portfolio: all projects', widgets: 5, owner: 'Arif Sarkar', shared: 'Management', schedule: 'Fri 17:00 · link' },
  { id: 'd4', name: 'Sales pipeline', widgets: 7, owner: 'Sara Ali', shared: 'Sales', schedule: '—' },
]
const WIDGETS = ['Chats per day', 'First reply time', 'Requests created vs resolved', 'SLA met', 'Backlog at shift end', 'Cards completed', 'Deals by stage', 'Meetings held', 'Attendance by shift', 'Chats by country']

export default function Overview({ go }) {
  const [f, setF] = useFilters()
  const [tab, setTab] = useState('org')
  const [create, setCreate] = useState(false)
  const [dashes, setDashes] = useState(DASHBOARDS)
  const [form, setForm] = useState({ name: '', share: 'Only me', widgets: WIDGETS.slice(0, 3) })
  const [view, setView] = useState(null)
  const navigate = useNavigate()
  const dash = dashes.find((d) => d.id === view)
  const L = labels(f)
  const chats = counts(f, 'chats', 184)
  const created = counts(f, 'req-c', 34)
  const resolved = counts(f, 'req-r', 31)
  const fr = rates(f, 'fr', { all: 150, Morning: 115, Evening: 160, Night: 250 }, { productAdj: { 'Acme Pay': 12 } })
  const rows = SHIFT_ROWS.filter((r) => f.shift === 'All shifts' || r.id === f.shift)
    .map((r) => ({ ...r, chats: scaled({ ...f, shift: 'All shifts' }, r.chats * 7) }))

  return (
    <ReportShell title="Overview" subtitle="Org overview across chat, requests, projects and team" f={f} setF={setF}
      primary={<Button variant="primary" icon={Plus} onClick={() => setCreate(true)}>New dashboard</Button>}>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'org', label: 'Org overview' }, { id: 'dash', label: 'Custom dashboards' }]} />

      {tab === 'org' ? (
        <>
          <Panel title="Alerts" pad={false} className="rep-gap">
            {ALERTS.map((a) => (
              <div key={a.text} className="rep-alert">
                <a.icon strokeWidth={1.8} size={16} className={a.tone} aria-hidden="true" />
                <span className="grow small">{a.text}</span>
                <Button size="sm" variant="ghost" className="rep-hide-sm" onClick={() => navigate(a.to)}>{a.toLabel}</Button>
                <Button size="sm" variant="ghost" onClick={() => go(a.link)}>{a.cta}<ArrowRight strokeWidth={1.8} size={14} aria-hidden="true" /></Button>
              </div>
            ))}
          </Panel>

          <KpiRow items={[
            { label: 'Chats', value: fmtN(sum(chats)), ...delta(f, 'chats') },
            { label: 'Median first reply', value: fmtDur(avg(fr)), ...delta(f, 'fr', { lowerIsBetter: true }) },
            { label: 'Requests resolved', value: fmtN(sum(resolved)), ...delta(f, 'res') },
            { label: 'Backlog at shift end', value: String(Math.round(14 * (f.shift === 'All shifts' ? 1 : 0.33))), ...delta(f, 'bl', { lowerIsBetter: true }) },
          ]} />

          <div className="grid g2 rep-gap">
            <Panel title="Chats" actions={<span className="xs muted">{f.range === '90d' ? 'per week' : 'per day'}</span>}>
              <BarChart series={[{ name: 'Chats', values: chats }]} labels={L} yLabel="Chats" />
            </Panel>
            <Panel title="Requests created vs resolved" actions={<Legend items={['Created', 'Resolved']} />}>
              <BarChart series={[{ name: 'Created', values: created }, { name: 'Resolved', values: resolved }]} labels={L} yLabel="Requests" />
            </Panel>
          </div>

          <div className="grid g21">
            <Panel title="By shift" pad={false}>
              <Table rows={rows} columns={[
                { key: 'id', label: 'Shift', render: (r) => <b>{r.id}</b> },
                { key: 'chats', label: 'Chats', align: 'right', render: (r) => <span className="ez-mono">{fmtN(r.chats)}</span> },
                { key: 'fr', label: 'First reply', align: 'right', render: (r) => <span className={`ez-mono ${r.id === 'Night' ? 'bad' : ''}`}>{r.fr}</span> },
                { key: 'csat', label: 'CSAT', align: 'right', render: (r) => <span className="ez-mono">{r.csat}</span> },
                { key: 'backlog', label: 'Backlog at end', align: 'right', render: (r) => <span className="ez-mono">{r.backlog}</span> },
              ]} />
            </Panel>
            <Panel title="Chats by product">
              <HBars rows={['Acme CRM', 'Acme Pay', 'Acme Store'].map((p) => ({
                label: p, value: f.product !== 'All products' && f.product !== p ? 0 : Math.round(sum(chats) * (f.product === 'All products' ? PRODUCT_F[p] : 1)),
              }))} accentFirst />
            </Panel>
          </div>
        </>
      ) : (
        <Panel pad={false}>
          <Table rows={dashes} onRowClick={(r) => setView(r.id)} columns={[
            { key: 'name', label: 'Dashboard', render: (r) => <span className="row"><LayoutDashboard strokeWidth={1.8} size={16} className="faint" aria-hidden="true" /><b>{r.name}</b></span> },
            { key: 'widgets', label: 'Widgets', align: 'right', render: (r) => <span className="ez-mono">{r.widgets}</span> },
            { key: 'owner', label: 'Owner', render: (r) => <span className="row"><Avatar name={r.owner} size={24} />{r.owner.split(' ')[0]}</span> },
            { key: 'shared', label: 'Shared with', render: (r) => <span className="small">{r.shared}</span> },
            { key: 'schedule', label: 'Scheduled', render: (r) => <span className="ez-mono rep-time">{r.schedule}</span> },
          ]} />
        </Panel>
      )}

      <Modal open={create} onClose={() => setCreate(false)} title="New dashboard" width={520}
        footer={<><Button onClick={() => setCreate(false)}>Cancel</Button><Button variant="primary" disabled={!form.name.trim() || !form.widgets.length} onClick={() => {
          const id = `d${Date.now()}`
          setDashes((a) => [...a, { id, name: form.name.trim(), widgets: form.widgets.length, list: form.widgets, owner: 'Rafi Hasan', shared: form.share, schedule: '—' }])
          setCreate(false); setTab('dash'); setView(id)
          setForm({ name: '', share: 'Only me', widgets: WIDGETS.slice(0, 3) })
        }}>Create</Button></>}>
        <div className="stack">
          <Field label="Name"><Input placeholder="e.g. Night shift health" value={form.name} onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))} /></Field>
          <Field label="Share with"><Select value={form.share} onChange={(e) => setForm((x) => ({ ...x, share: e.target.value }))} options={['Only me', 'Customer Support', 'Engineering', 'Whole organization']} /></Field>
          <Field label="Widgets" hint="You can rearrange and resize them after creating.">
            <div className="rep-widgets">
              {WIDGETS.map((w) => <label key={w} className="row small"><Checkbox checked={form.widgets.includes(w)} label={w} onChange={(on) => setForm((x) => ({ ...x, widgets: on ? [...x.widgets, w] : x.widgets.filter((y) => y !== w) }))} /><span>{w}</span></label>)}
            </div>
          </Field>
        </div>
      </Modal>

      <Drawer open={!!dash} onClose={() => setView(null)} title={dash?.name ?? ''}
        footer={<Button onClick={() => setView(null)}>Close</Button>}>
        {dash && (
          <div className="stack">
            <div className="xs muted">Shared with {dash.shared} · owner {dash.owner} · {dash.schedule === '—' ? 'not scheduled' : <>scheduled <span className="ez-mono">{dash.schedule}</span></>}</div>
            <div className="ez-overline">Widgets</div>
            {(dash.list ?? WIDGETS.slice(0, dash.widgets)).map((w) => {
              const target = { 'Chats per day': 'chat', 'First reply time': 'chat', 'Chats by country': 'chat', 'Requests created vs resolved': 'requests', 'SLA met': 'requests', 'Backlog at shift end': 'team', 'Attendance by shift': 'team', 'Cards completed': 'projects', 'Deals by stage': 'crm', 'Meetings held': 'meetings' }[w]
              return <button key={w} type="button" className="rep-alert rep-row-link rep-widget-link" onClick={() => go(target)}><LayoutDashboard strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /><span className="grow small">{w}</span><ArrowRight strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /></button>
            })}
          </div>
        )}
      </Drawer>
    </ReportShell>
  )
}
