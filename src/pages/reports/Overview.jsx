import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, TriangleAlert, CircleAlert, Info, ArrowRight, LayoutDashboard, TrendingUp, Trash2, Lock } from 'lucide-react'
import { Panel, Button, Tabs, Table, Modal, Field, Input, Select, Checkbox, Avatar, Drawer, Empty, Segmented } from '../../components/ui'
import { ME } from '../../data/mock'
import { useTeamNames, teamsStore } from '../settings/catalog'
import { DrillDrawer } from './drill'
import { useProducts } from '../../data/workspace'
import { useStore, createStore, toastUndo } from '../settings/toast'
import { ReportShell, useFilters, Kpis, filterQuery } from './Shell'
import { BarChart, HBars, Legend } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, split, PRODUCT_F } from './data'

const ALERTS = [
  { tone: 'bad', icon: CircleAlert, text: 'Night shift first reply is 4m 10s, above the 3m target', link: 'chat', cta: 'Chat report', to: '/team/schedule', toLabel: 'Night schedule' },
  { tone: 'warn', icon: TriangleAlert, text: 'Acme Pay chats up 31% this week, mostly webhook and payout delay questions', link: 'chat', cta: 'Chat report', to: '/inbox/acme-pay?q=payout', toLabel: 'Payout chats' },
  { tone: 'warn', icon: TrendingUp, text: 'Rising topic: “Payout delays” up 64% since Thu 12 Nov, 58% negative', link: 'topics', cta: 'AI topics', to: '/projects/billing-board?card=PAY-257', toLabel: 'Card PAY-257' },
  { tone: 'warn', icon: TriangleAlert, text: '2 open requests have breached SLA (#1040, #1028)', link: 'requests', cta: 'Requests report', to: '/tickets/sla-breached', toLabel: 'SLA breached' },
  { tone: 'info', icon: Info, text: 'Tanvir Ahmed asked for leave on Thu 19 Nov. He leads the Evening shift.', link: 'team', cta: 'Team report', to: '/team/leave', toLabel: 'Leave requests' },
]

// Share of each shift's chats and the backlog it left at the end of its last shift. Backlog adds up to the KPI.
const SHIFT_ROWS = [
  { id: 'Morning', share: 88, fr: '1m 55s', csat: '95%', backlog: 4 },
  { id: 'Evening', share: 61, fr: '2m 40s', csat: '93%', backlog: 6 },
  { id: 'Night', share: 35, fr: '4m 10s', csat: '91%', backlog: 4 },
]

const WIDGETS = ['Chats per day', 'First reply time', 'Requests created vs resolved', 'SLA met', 'Backlog at shift end', 'Cards completed', 'Deals by stage', 'Meetings held', 'Attendance by shift', 'Chats by country']
const TARGET = { 'Chats per day': 'chat', 'First reply time': 'chat', 'Chats by country': 'chat', 'Requests created vs resolved': 'requests', 'SLA met': 'requests', 'Backlog at shift end': 'team', 'Attendance by shift': 'team', 'Cards completed': 'projects', 'Deals by stage': 'crm', 'Meetings held': 'meetings' }
// shared: 'Only me' (private), a routing team name, or 'Whole organization'. You see your own dashboards and the ones
// shared with you (a team you are in, or the whole organization), like Intercom's private and shared reports.
export const dashboardsStore = createStore([
  { id: 'd1', name: 'Support weekly', list: ['Chats per day', 'First reply time', 'Requests created vs resolved', 'SLA met', 'Backlog at shift end', 'Chats by country'], owner: 'Rafi Hasan', shared: 'Support' },
  { id: 'd5', name: 'Night shift checks', list: ['First reply time', 'Backlog at shift end', 'Attendance by shift'], owner: 'Rafi Hasan', shared: 'Only me' },
  { id: 'd2', name: 'Release health', list: ['Cards completed', 'Requests created vs resolved', 'SLA met'], owner: 'Lena Kraus', shared: 'Whole organization' },
  { id: 'd3', name: 'Portfolio: all boards', list: ['Cards completed', 'Requests created vs resolved', 'Attendance by shift'], owner: 'Arif Sarkar', shared: 'Whole organization' },
  { id: 'd6', name: 'Escalations', list: ['SLA met', 'Requests created vs resolved'], owner: 'Arif Sarkar', shared: 'Senior agents' },
  { id: 'd4', name: 'Sales pipeline', list: ['Deals by stage', 'Meetings held'], owner: 'Sara Ali', shared: 'Sales' },
])
const ME_NAME = ME?.name ?? 'Rafi Hasan'
const sharedWithMe = (d) => d.owner !== ME_NAME && (d.shared === 'Whole organization' || teamsStore.get().some((t) => t.name === d.shared && t.members.includes(ME_NAME)))
const DASH_VIEWS = [{ id: 'all', label: 'All' }, { id: 'mine', label: 'Created by you' }, { id: 'shared', label: 'Shared with you' }]

export default function Overview({ go }) {
  const [f, setF] = useFilters()
  const products = useProducts()
  const [tab, setTab] = useState('org')
  const [dashes, setDashes] = useStore(dashboardsStore)
  const [form, setForm] = useState(null) // { id?, name, share, widgets }
  const [view, setView] = useState(null)
  const [which, setWhich] = useState('all')
  const [drill, setDrill] = useState(null)
  const teamNames = useTeamNames()
  const SHARE = ['Only me', ...teamNames, 'Whole organization']
  const navigate = useNavigate()
  const dash = dashes.find((d) => d.id === view)
  const visible = dashes.filter((d) => (which === 'mine' ? d.owner === ME_NAME : which === 'shared' ? sharedWithMe(d) : d.owner === ME_NAME || sharedWithMe(d)))
  const mineOf = (d) => d?.owner === ME_NAME
  const L = labels(f)
  const q = filterQuery(f)
  const chats = counts(f, 'chats', 184)
  const created = counts(f, 'req-c', 34)
  const resolved = counts(f, 'req-r', 31)
  const fr = rates(f, 'fr', { all: 150, Morning: 115, Evening: 160, Night: 250 }, { productAdj: { 'Acme Pay': 12 } })
  const total = sum(chats)
  const shiftChats = split(f.shift === 'All shifts' ? total : 0, SHIFT_ROWS.map((r) => r.share))
  const rows = SHIFT_ROWS.map((r, i) => ({ ...r, chats: f.shift === 'All shifts' ? shiftChats[i] : total })).filter((r) => f.shift === 'All shifts' || r.id === f.shift)
  const backlog = sum(rows.map((r) => r.backlog))
  const byProduct = f.product === 'All products' ? split(total, products.map((p) => PRODUCT_F[p.name])) : products.map((p) => (p.name === f.product ? total : 0))
  const save = () => {
    const d = { name: form.name.trim(), shared: form.share, list: form.widgets }
    if (form.id) setDashes((a) => a.map((x) => (x.id === form.id ? { ...x, ...d } : x)))
    else { const id = `d${Date.now()}`; setDashes((a) => [...a, { id, owner: ME_NAME, ...d }]); setTab('dash'); setWhich('all'); setView(id) }
    setForm(null)
  }
  const remove = (d) => {
    const at = dashes.findIndex((x) => x.id === d.id)
    setDashes((a) => a.filter((x) => x.id !== d.id)); setView(null)
    toastUndo(`${d.name} deleted`, () => dashboardsStore.set((a) => [...a.slice(0, at), d, ...a.slice(at)]))
  }

  return (
    <ReportShell title="Overview" subtitle="Org overview across chat, requests, boards and team" f={f} setF={setF}
      primary={tab === 'dash' && <Button variant="primary" icon={Plus} onClick={() => setForm({ name: '', share: 'Only me', widgets: WIDGETS.slice(0, 3) })}>New dashboard</Button>}>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'org', label: 'Org overview' }, { id: 'dash', label: 'Custom dashboards' }]} />

      {tab === 'org' ? (
        <>
          <Panel title="Alerts" pad={false} className="rep-gap">
            {ALERTS.map((a) => (
              <div key={a.text} className="rep-alert">
                <a.icon strokeWidth={1.8} size={16} className={a.tone} aria-hidden="true" />
                <span className="grow small">{a.text}</span>
                <span className="rep-alert__actions">
                  <Button size="sm" variant="ghost" onClick={() => navigate(a.to)}>{a.toLabel}</Button>
                  <Button size="sm" variant="ghost" onClick={() => go(a.link)}>{a.cta}<ArrowRight strokeWidth={1.8} size={14} aria-hidden="true" /></Button>
                </span>
              </div>
            ))}
          </Panel>

          <Kpis items={[
            { label: 'Chats', value: fmtN(total), ...delta(f, 'chats'), to: `/reports/chat${q}` },
            { label: 'Median first reply', value: fmtDur(avg(fr)), ...delta(f, 'fr', { lowerIsBetter: true }), to: `/reports/chat${q}` },
            { label: 'Requests resolved', value: fmtN(sum(resolved)), ...delta(f, 'res'), to: '/tickets/resolved' },
            { label: 'Backlog at shift end', value: String(backlog), delta: f.shift === 'All shifts' ? 'sum of the last three shifts' : `end of the last ${f.shift} shift`, to: '/inbox/backlog' },
          ]} />

          <div className="grid g2 rep-gap">
            <Panel title="Chats" actions={<span className="xs muted">{f.range === '90d' ? 'per week' : 'per day'}</span>}>
              <BarChart series={[{ name: 'Chats', values: chats }]} labels={L} yLabel="Chats"
                onBarClick={(i) => setDrill({ kind: 'chats', title: 'Chats', label: L[i], count: chats[i], product: f.product, listHref: '/inbox/all' })} />
            </Panel>
            <Panel title="Requests created vs resolved" actions={<Legend items={['Created', 'Resolved']} />}>
              <BarChart series={[{ name: 'Created', values: created }, { name: 'Resolved', values: resolved }]} labels={L} yLabel="Requests"
                onBarClick={(i) => setDrill({ kind: 'requests', title: 'Requests created', label: L[i], count: created[i], product: f.product, listHref: '/tickets/all-open' })} />
            </Panel>
          </div>

          <div className="grid g21">
            <Panel title="By shift" pad={false}>
              {rows.length === 0 ? <Empty title="No data for this shift yet">A new shift shows here after its first day.</Empty> : (
                <Table rows={rows} onRowClick={() => navigate('/team/schedule')} columns={[
                  { key: 'id', label: 'Shift', render: (r) => <b>{r.id}</b> },
                  { key: 'chats', label: 'Chats', align: 'right', render: (r) => fmtN(r.chats) },
                  { key: 'fr', label: 'First reply', align: 'right', render: (r) => <span className={r.id === 'Night' ? 'bad' : ''}>{r.fr}</span> },
                  { key: 'csat', label: 'CSAT', align: 'right', render: (r) => r.csat },
                  { key: 'backlog', label: 'Backlog at end', align: 'right', render: (r) => r.backlog },
                ]} />
              )}
            </Panel>
            <Panel title="Chats by product">
              <HBars rows={products.map((p, i) => ({ label: p.name, value: byProduct[i], to: `/inbox/${p.id}` }))} accentFirst />
            </Panel>
          </div>
        </>
      ) : (
        <Panel pad={false} actions={<Segmented items={DASH_VIEWS} value={which} onChange={setWhich} />} title="Dashboards">
          {visible.length === 0 ? <Empty icon={LayoutDashboard} title={which === 'shared' ? 'Nothing shared with you yet' : 'No dashboards yet'} action={which !== 'shared' && <Button size="sm" onClick={() => setForm({ name: '', share: 'Only me', widgets: WIDGETS.slice(0, 3) })}>New dashboard</Button>}>{which === 'shared' ? 'Dashboards your teammates share with your team or the whole organization show here.' : 'Pick the charts you check most and keep them on one page.'}</Empty> : (
            <Table rows={visible} onRowClick={(r) => setView(r.id)} columns={[
              { key: 'name', label: 'Dashboard', render: (r) => <span className="row"><LayoutDashboard strokeWidth={1.8} size={16} className="faint" aria-hidden="true" /><b>{r.name}</b></span> },
              { key: 'widgets', label: 'Widgets', align: 'right', render: (r) => r.list.length },
              { key: 'owner', label: 'Owner', render: (r) => <span className="row"><Avatar name={r.owner} size={24} />{r.owner.split(' ')[0]}</span> },
              { key: 'shared', label: 'Shared with', render: (r) => (r.shared === 'Only me' ? <span className="row small muted"><Lock strokeWidth={1.8} size={14} aria-hidden="true" />Private</span> : <span className="small">{r.shared}</span>) },
            ]} />
          )}
        </Panel>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit dashboard' : 'New dashboard'} width={520}
        footer={<><Button onClick={() => setForm(null)}>Cancel</Button><Button variant="primary" disabled={!form?.name.trim() || !form?.widgets.length} onClick={save}>{form?.id ? 'Save dashboard' : 'Create dashboard'}</Button></>}>
        {form && (
          <div className="stack">
            <Field label="Name"><Input placeholder="e.g. Night shift health" value={form.name} onChange={(e) => setForm((x) => ({ ...x, name: e.target.value }))} autoFocus /></Field>
            <Field label="Share with" hint={form.share === 'Only me' ? 'Private: only you can see it.' : `Everyone in ${form.share === 'Whole organization' ? 'the organization' : form.share} sees it under “Shared with you”. Only you can edit it.`}><Select value={form.share} onChange={(e) => setForm((x) => ({ ...x, share: e.target.value }))} options={SHARE.includes(form.share) ? SHARE : [...SHARE, form.share]} /></Field>
            <Field label="Widgets" hint="Shown in this order. Each opens its full report.">
              <div className="rep-widgets">
                {WIDGETS.map((w) => <label key={w} className="row small"><Checkbox checked={form.widgets.includes(w)} label={w} onChange={(on) => setForm((x) => ({ ...x, widgets: on ? [...x.widgets, w] : x.widgets.filter((y) => y !== w) }))} /><span>{w}</span></label>)}
              </div>
            </Field>
          </div>
        )}
      </Modal>

      <Drawer open={!!dash} onClose={() => setView(null)} title={dash?.name ?? ''}
        footer={dash && <>
          {mineOf(dash) && <Button variant="ghost" className="danger" icon={Trash2} onClick={() => remove(dash)}>Delete</Button>}
          <div className="grow" />
          <Button onClick={() => setView(null)}>Close</Button>
          {mineOf(dash)
            ? <Button variant="primary" onClick={() => { setForm({ id: dash.id, name: dash.name, share: dash.shared, widgets: dash.list }); setView(null) }}>Edit dashboard</Button>
            : <Button variant="primary" onClick={() => { setForm({ name: `${dash.name} (copy)`, share: 'Only me', widgets: dash.list }); setView(null) }}>Make a copy</Button>}
        </>}>
        {dash && (
          <div className="stack">
            <div className="xs muted">{dash.shared === 'Only me' ? 'Private' : `Shared with ${dash.shared}`} · owner {dash.owner}{mineOf(dash) ? '' : ' · only the owner can edit it'}</div>
            <div className="ez-overline">Widgets</div>
            {dash.list.map((w) => (
              <button key={w} type="button" className="rep-alert rep-row-link rep-widget-link" onClick={() => go(TARGET[w])}><LayoutDashboard strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /><span className="grow small">{w}</span><ArrowRight strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /></button>
            ))}
          </div>
        )}
      </Drawer>
      <DrillDrawer drill={drill} onClose={() => setDrill(null)} />
    </ReportShell>
  )
}
