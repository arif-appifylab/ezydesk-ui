import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DrillDrawer } from './drill'
import { Panel, Table, Empty } from '../../components/ui'
import { ReportShell, useFilters, Kpis } from './Shell'
import { BarChart, LineChart, HBars } from './charts'
import { labels, counts, rates, sum, avg, delta, fmtDur, fmtN, fmtPct, scaled, split, PRODUCT_F } from './data'

// Average chats started per hour of day (org, weekday), GMT+6.
const HOURLY = [3, 2, 2, 1, 1, 1, 2, 4, 7, 12, 15, 17, 16, 14, 13, 14, 13, 11, 9, 8, 7, 6, 5, 4]
const IN_SHIFT = {
  Morning: (h) => h >= 9 && h < 17, Evening: (h) => h >= 14 && h < 22, Night: (h) => h >= 22 || h < 6,
}

// chats = share of chats per shift (same split as Overview › By shift).
const SHIFTS = [
  { id: 'Morning', chats: 88, fr: 115, res: 1260, csat: 95, backlog: 4, queued: 0 },
  { id: 'Evening', chats: 61, fr: 160, res: 1490, csat: 93, backlog: 6, queued: 0 },
  { id: 'Night', chats: 35, fr: 250, res: 1730, csat: 91, backlog: 4, queued: 4 },
]

export default function Chat() {
  const [f, setF] = useFilters()
  const [drill, setDrill] = useState(null)
  const L = labels(f)
  const chats = counts(f, 'chats', 184)
  const fr = rates(f, 'fr', { all: 150, Morning: 115, Evening: 160, Night: 250 }, { productAdj: { 'Acme Pay': 12 } })
  const res = rates(f, 'res', { all: 1420, Morning: 1260, Evening: 1490, Night: 1730 })
  const csat = rates(f, 'csat', { all: 94, Morning: 95, Evening: 93, Night: 91 }, { noise: 0.015 })
  const hourly = HOURLY.map((v, h) => (f.shift === 'All shifts' || IN_SHIFT[f.shift](h) ? Math.round(v * PRODUCT_F[f.product] * 10) / 10 : 0))
  const total = sum(chats)
  const parts = (shares) => { const v = split(total, shares.map(([, x]) => x)); return shares.map(([label], i) => ({ label, value: v[i] })) }
  const navigate = useNavigate()
  const shiftChats = split(total, SHIFTS.map((x) => x.chats))
  const shiftRows = SHIFTS.map((x, i) => ({ ...x, n: f.shift === 'All shifts' ? shiftChats[i] : total })).filter((x) => f.shift === 'All shifts' || x.id === f.shift)

  return (
    <ReportShell title="Chat" subtitle="Chats on every channel except email: website, WhatsApp, social and messaging apps" f={f} setF={setF}>
      <Kpis items={[
        { label: 'Chats', value: fmtN(total), ...delta(f, 'chats'), to: f.product === 'All products' ? '/inbox/all' : `/inbox/${f.product.toLowerCase().replace(/\s+/g, '-')}` },
        { label: 'Median first reply', value: fmtDur(avg(fr)), ...delta(f, 'fr', { lowerIsBetter: true }) },
        { label: 'Median resolution', value: fmtDur(avg(res)), ...delta(f, 'res', { lowerIsBetter: true }) },
        { label: 'CSAT', value: fmtPct(avg(csat)), ...delta(f, 'csat', { spread: 0.05, unit: ' pts' }) },
      ]} />

      <div className="grid g2 rep-gap">
        <Panel title="Chats" actions={<span className="xs muted">{f.range === '90d' ? 'per week' : 'per day'}</span>}>
          <BarChart series={[{ name: 'Chats', values: chats }]} labels={L} yLabel="Chats" onBarClick={(i) => setDrill({ kind: 'chats', title: 'Chats', label: L[i], count: chats[i], product: f.product, listHref: '/inbox/all' })} />
        </Panel>
        <Panel title="Median first reply" actions={<span className="xs muted">Target 3m</span>}>
          <LineChart series={[{ name: 'First reply', values: fr }]} labels={L} fmt={fmtDur} yLabel="Time to first reply" target={{ value: 180, label: 'Target 3m' }} />
        </Panel>
      </div>

      <Panel title="Chats by hour of day" actions={<span className="xs muted">Weekday average · GMT+6</span>} className="rep-gap">
        <BarChart series={[{ name: 'Avg chats', values: hourly }]} labels={HOURLY.map((_, h) => String(h).padStart(2, '0'))} yLabel="Chats per hour" fmt={(v) => (v % 1 ? v.toFixed(1) : String(v))} height={170}
          below={(
            <div className="rep-bands">
              <span style={{ left: 'calc(44px + (100% - 54px) * 9 / 24)', width: 'calc((100% - 54px) * 8 / 24)' }}>Morning</span>
              <span style={{ left: 'calc(44px + (100% - 54px) * 14 / 24)', width: 'calc((100% - 54px) * 8 / 24)', top: 18 }}>Evening</span>
              <span style={{ left: 'calc(44px + (100% - 54px) * 22 / 24)', width: 'calc((100% - 54px) * 2 / 24)' }}>Night</span>
              <span style={{ left: '44px', width: 'calc((100% - 54px) * 6 / 24)' }}>Night</span>
            </div>
          )} />
      </Panel>

      <Panel title="By shift" pad={false} className="rep-gap">
        {shiftRows.length === 0 ? <Empty title="No data for this shift yet">A new shift shows here after its first day.</Empty> : (
        <Table rows={shiftRows} onRowClick={() => navigate('/team/schedule')} columns={[
          { key: 'id', label: 'Shift', render: (r) => <b>{r.id}</b> },
          { key: 'chats', label: 'Chats', align: 'right', render: (r) => fmtN(r.n) },
          { key: 'fr', label: 'First reply', align: 'right', render: (r) => <span className={r.fr > 180 ? 'bad' : ''}>{fmtDur(r.fr)}</span> },
          { key: 'res', label: 'Resolution', align: 'right', render: (r) => fmtDur(r.res) },
          { key: 'csat', label: 'CSAT', align: 'right', render: (r) => `${r.csat}%` },
          { key: 'backlog', label: 'Backlog at shift end', align: 'right' },
          { key: 'queued', label: 'Queued off-hours', align: 'right', render: (r) => r.queued ? scaled({ ...f, shift: 'All shifts' }, r.queued, { productable: false }) : '—' },
        ]} />
        )}
      </Panel>

      <div className="grid g2">
        <Panel title="By country">
          <HBars accentFirst rows={parts([['India', 0.24], ['United States', 0.19], ['United Kingdom', 0.12], ['Germany', 0.09], ['Italy', 0.07], ['Japan', 0.06], ['Mexico', 0.05], ['Other', 0.18]])} />
        </Panel>
        <Panel title="By identity tag">
          <HBars accentFirst rows={parts([['Client', 0.46], ['Trial user', 0.21], ['Visitor / Lead', 0.19], ['Partner', 0.09], ['VIP', 0.05]])} />
        </Panel>
      </div>
      <DrillDrawer drill={drill} onClose={() => setDrill(null)} />
    </ReportShell>
  )
}
