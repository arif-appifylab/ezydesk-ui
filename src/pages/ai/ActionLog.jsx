import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Undo2, ExternalLink, Download, CircleCheck, Inbox } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Table, Input, Select, Tabs, Drawer, Avatar, Switch, Empty, Alert } from '../../components/ui'
import { TOOL_GROUPS, QA_CRITERIA } from './data'
import { useLog, logStore, patchLog, addLog, useQa, findAgent, ME } from './store'
import { AgentIcon, AiSource, Why } from './shared'
import { applyChange } from './records'
import { useAi, aiFeatureOn } from '../../data/aiCredits'
import { toast, toastUndo } from '../settings/toast'

const SECTIONS = ['All sections', ...TOOL_GROUPS.map((g) => g.label)]
const WHO = [['all', 'Everyone'], ['agent', 'EzyDesk agents'], ['personal', 'Own AI apps'], ['person', 'People']]
const DAYS = [['all', 'Any day'], ['today', 'Today'], ['yesterday', 'Yesterday']]

export default function ActionLog() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'qa' ? 'qa' : 'log'
  return (
    <div>
      <PageHeader title="Action log" subtitle="Every action by EzyDesk's AI agents and by people's own AI apps, with before and after" />
      <Tabs value={tab} onChange={(t) => { const p = new URLSearchParams(); if (t === 'qa') p.set('tab', 'qa'); setParams(p) }} items={[{ id: 'log', label: 'Actions' }, { id: 'qa', label: 'QA review' }]} />
      {tab === 'qa' ? <QaReview /> : <Actions />}
    </div>
  )
}

/* ---------------- Actions ---------------- */
function Actions() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [log] = useLog()
  const [who, setWho] = useState('all')
  const [sec, setSec] = useState('All sections')
  const [day, setDay] = useState('all')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState(params.get('entry'))
  useEffect(() => { const e = params.get('entry'); if (e) setOpenId(e) }, [params])
  const open = log.find((l) => l.id === openId)
  const close = () => { setOpenId(null); if (params.get('entry')) { params.delete('entry'); setParams(params, { replace: true }) } }

  const list = log.filter((l) => (who === 'all' || l.kind === who) && (sec === 'All sections' || l.section === sec) && (day === 'all' || l.day === day) &&
    `${l.actor} ${l.target} ${l.tool} ${l.change}`.toLowerCase().includes(q.toLowerCase()))
  // Undo only single-record changes that were applied and have a before value.
  const canUndo = (l) => !!(l.revert || l.undoFn) && !l.undone
  const doUndo = (l) => {
    const redo = l.revert ? applyChange(l.revert, ME) : (l.undoFn(), null)
    patchLog(l.id, { undone: true })
    const id = addLog({ actor: ME, kind: 'person', tool: l.tool, target: l.target, to: l.to, change: `Undid: ${l.change}`, approval: 'Own permissions', section: l.section, before: l.after, after: l.before })
    const back = () => { redo?.(); patchLog(l.id, { undone: false }); logStore.set((x) => x.filter((r) => r.id !== id)) }
    if (redo) toastUndo('Change undone', back); else toast('Change undone')
  }
  const exportCsv = () => {
    const rows = [['Time', 'Actor', 'Via', 'Tool', 'Item', 'Change', 'Approval', 'AI credits'], ...list.map((l) => [l.at, l.actor, l.via ?? 'EzyDesk', l.tool, l.target, l.change, l.approval, l.credits ?? 0])]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'ezydesk-ai-action-log.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    toast(`Exported ${list.length} actions as CSV`)
  }

  return (
    <>
      <div className="ez-table-wrap ai-gap">
        <div className="ez-table-toolbar">
          <div className="ai-search"><Input icon={Search} placeholder="Search actor, item or tool" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="ai-select"><select className="vela-input ez-kit-control ez-kit-select" aria-label="Actor" value={who} onChange={(e) => setWho(e.target.value)}>{WHO.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div className="ai-select"><Select aria-label="Section" options={SECTIONS} value={sec} onChange={(e) => setSec(e.target.value)} /></div>
          <div className="ai-select"><select className="vela-input ez-kit-control ez-kit-select" aria-label="Day" value={day} onChange={(e) => setDay(e.target.value)}>{DAYS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div className="grow" />
          <Button variant="ghost" icon={Download} onClick={exportCsv}>Export</Button>
        </div>
        <Table rows={list} onRowClick={(l) => setOpenId(l.id)} columns={[
          { key: 'at', label: 'Time', width: 90, render: (l) => <span className="ez-mono ai-time">{l.at}</span> },
          { key: 'actor', label: 'Actor', render: (l) => (
            <div className="row">{l.kind === 'agent' ? <AgentIcon /> : <Avatar name={l.actor} size={24} />}
              <div style={{ minWidth: 0 }}><div className="small strong truncate">{l.actor}</div><div className="ez-meta">{l.via ? `via ${l.via}` : l.kind === 'agent' ? 'EzyDesk AI' : 'In EzyDesk'}</div></div></div>) },
          { key: 'tool', label: 'Tool', render: (l) => <span className="ez-mono ai-tool">{l.tool}</span> },
          { key: 'target', label: 'Item', render: (l) => <div style={{ minWidth: 0 }}><div className="small truncate">{l.target}</div><div className="ez-meta">{l.change}</div></div> },
          { key: 'approval', label: 'Approval', render: (l) => <Chip tone={l.undone ? undefined : l.approval.startsWith('Approved') ? 'ok' : l.approval === 'Waiting' ? 'warn' : l.approval.startsWith('Rejected') ? 'bad' : undefined}>{l.undone ? 'Undone' : l.approval}</Chip> },
          { key: 'undo', label: '', align: 'right', render: (l) => canUndo(l) && (
            <Button size="sm" variant="ghost" icon={Undo2} onClick={(e) => { e.stopPropagation(); doUndo(l) }}>Undo</Button>) },
        ]} />
        {list.length === 0 && <Empty title="No actions match">Change the filters or the search.</Empty>}
      </div>
      <p className="ez-meta ai-wrap ai-gap">Agents use AI credits for each step. People's own apps (Claude, Codex…) run on their own subscription and use none.</p>

      <Drawer open={!!open} onClose={close} title={open?.change}
        footer={open && <>
          {open.to && <Button icon={ExternalLink} onClick={() => navigate(open.to)}>Open item</Button>}
          {open.approvalId && open.approval === 'Waiting' && <Button onClick={() => navigate(`/ai/approvals?item=${open.approvalId}`)}>Open in approval queue</Button>}
          <div className="grow" />
          {canUndo(open) && <Button variant="ghost" icon={Undo2} onClick={() => { doUndo(open); close() }}>Undo this change</Button>}
        </>}>
        {open && <LogDetail l={open} />}
      </Drawer>

    </>
  )
}

function LogDetail({ l }) {
  const agent = l.kind === 'agent' ? findAgent(l.actor) : null
  const why = l.why ?? (agent && { trigger: agent.kind === 'customer' ? 'A customer message' : `${agent.trigger ?? 'On an event'} · ${agent.details ?? ''}`, instruction: agent.instructions })
  return (
    <div className="stack">
      <div className="ai-kv">
        <span>Actor</span><span>{l.actor}{l.via ? ` via ${l.via}` : ''}</span>
        <span>Tool</span><span className="ez-mono">{l.tool}</span>
        <span>Item</span><span>{l.target}</span>
        <span>Time</span><span className="ez-mono">{l.day === 'today' ? `Today ${l.at}` : l.at}</span>
        <span>Approval</span><span>{l.approval}{l.rejectReason ? ` · ${l.rejectReason}` : ''}</span>
      </div>
      <div className="grid g2 ai-diffs">
        <div><div className="ez-overline ai-diff-label">Before</div><pre className="ai-diff before">{l.before}</pre></div>
        <div><div className="ez-overline ai-diff-label">After</div><pre className="ai-diff after">{l.after}</pre></div>
      </div>
      {l.kind === 'agent' && <Why why={why} open />}
      {l.kind === 'personal' && <p className="small muted">Asked in {l.via} by {l.actor}. EzyDesk does not see the prompt, only the tool call. It ran on {l.actor.split(' ')[0]}'s own {l.via} subscription and used no AI credits.</p>}
      {l.kind === 'agent' && (l.credits > 0 ? <AiSource prefix={`Used ${l.credits} AI credit${l.credits === 1 ? '' : 's'}`} /> : <span className="ez-meta ai-wrap">No extra credits: the draft was already paid for.</span>)}
      {l.undone && <div className="small muted">Undone by {ME}</div>}
    </div>
  )
}

/* ---------------- QA review (Decagon Watchtower style) ---------------- */
function QaReview() {
  const navigate = useNavigate()
  const [qa, setQa] = useQa()
  const [ai] = useAi()
  const [f, setF] = useState('fails')
  const list = qa.reviews.filter((r) => !qa.reviewed.includes(r.id) && (f === 'all' || r.fails.length > 0))
  const scored = qa.reviews.length
  const passed = qa.reviews.filter((r) => r.fails.length === 0).length
  const mark = (r) => { setQa((s) => ({ ...s, reviewed: [...s.reviewed, r.id] })); toastUndo('Marked as reviewed', () => setQa((s) => ({ ...s, reviewed: s.reviewed.filter((x) => x !== r.id) }))) }

  return (
    <div className="stack ai-gap">
      {!aiFeatureOn('qa', ai) && <Alert tone="warning">QA review is turned off in AI › Connections, so new conversations are not scored.</Alert>}
      <Panel>
        <div className="row between wrap">
          <div className="stack sm">
            <span className="strong">Check every AI conversation against your criteria</span>
            <span className="ez-meta ai-wrap">{QA_CRITERIA.map((c) => c.label).join(' · ')}</span>
            <AiSource prefix="1 credit per conversation scored" />
          </div>
          <Switch on={qa.every} label="Review every AI conversation" onChange={(v) => { setQa((s) => ({ ...s, every: v })); toast(v ? 'QA review turned on' : 'QA review paused') }} />
        </div>
      </Panel>
      <div className="row between wrap">
        <Tabs value={f} onChange={setF} items={[{ id: 'fails', label: 'Needs a look' }, { id: 'all', label: 'All scored' }]} />
        <span className="ez-meta"><span className="ez-mono">{passed}</span> of <span className="ez-mono">{scored}</span> passed every check today</span>
      </div>
      <Panel pad={false}>
        {list.length === 0 ? <Empty icon={CircleCheck} title="Nothing to review">Every scored conversation passed, or you have reviewed it.</Empty> : list.map((r) => (
          <div key={r.id} className="list-item ai-qa">
            <AgentIcon size={26} />
            <div className="li-main">
              <div className="li-title">{r.who} · {r.topic}</div>
              <div className="li-sub">{r.agent} · <span className="ez-mono">{r.at}</span> · {r.note}</div>
              <div className="row wrap ai-sources">
                {r.fails.length ? QA_CRITERIA.filter((c) => r.fails.includes(c.id)).map((c) => <Chip key={c.id} tone="bad">{c.label}</Chip>) : <Chip tone="ok">Passed every check</Chip>}
              </div>
            </div>
            <div className="row wrap ai-rowacts">
              <Button size="sm" variant="ghost" icon={Inbox} onClick={() => navigate(r.to)}>Open conversation</Button>
              {r.gap && <Button size="sm" variant="ghost" onClick={() => navigate('/ai/agents?agent=g0&tab=knowledge')}>See content gap</Button>}
              <Button size="sm" onClick={() => mark(r)}>Mark reviewed</Button>
            </div>
          </div>
        ))}
      </Panel>
    </div>
  )
}
