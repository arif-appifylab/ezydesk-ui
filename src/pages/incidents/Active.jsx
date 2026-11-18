import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, Siren, SquareKanban, Hash, FileText, Video, Bell, Activity, MessageSquare, CircleCheck } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Avatar, Segmented, Select, Tabs, Textarea, Modal, Field, Input, Checkbox, Alert, cx } from '../../components/ui'
import { findSection } from '../../nav'
import { threadFor, threadHref, requestHref } from '../crm/links'
import { cardHref } from '../tickets/data'
import { useFlash } from '../crm/flash'
import { StatusPreview, COMPS } from './status'

const STAGES = ['Investigating', 'Identified', 'Monitoring', 'Resolved']

const ALERTS = [
  { id: 'a1', src: 'Sentry', text: 'webhook-worker: queue latency above 5 min', at: '09:01', linked: 'INC-263' },
  { id: 'a2', src: 'Spike detection', text: '14 chats mention "webhook" in 20 min (Acme Pay)', at: '09:03', linked: 'INC-263' },
  { id: 'a3', src: 'UptimeRobot', text: 'api.acmepay.io returned 502 for 40 s', at: '07:48', resolved: true },
  { id: 'a4', src: 'Datadog', text: 'Reports DB replica lag above 30 s', at: '11:52' },
]

const START = [
  { kind: 'alert', who: 'Sentry', at: '09:01', text: 'webhook-worker queue latency above 5 min. Linked to system-issue card WEB-232 on the Web App board.' },
  { kind: 'internal', who: 'EzyDesk', at: '09:02', text: 'Kai Chen paged as on-call (Morning shift). Slack channel #inc-263 created.' },
  { kind: 'public', who: 'Rafi Hasan', at: '09:10', stage: 'Investigating', text: 'Some webhook deliveries from Acme Pay are delayed. Payments are processed normally. We are looking into it.' },
  { kind: 'internal', who: 'Kai Chen', at: '09:25', text: 'Runbook "Queue backlog" attached from Team Docs. Retry worker stuck after the 08:55 deploy.' },
  { kind: 'public', who: 'Kai Chen', at: '10:40', stage: 'Identified', text: 'We found the cause and are rolling out a fix. Delayed webhooks will be re-sent automatically.' },
]

// Linked requests (from the Requests section and inbox threads). The rest arrived through spike detection.
const LINKED = [
  { id: 1036, subject: 'Webhook retries returning 502', who: 'Yuki Tanaka', email: 'yuki@hoshi.jp' },
  { id: 1044, subject: 'Payment webhooks delayed since this morning', who: 'Ivan Petrov', email: 'ivan@tallinnpay.ee' },
]
const LINKED_TOTAL = 12

export default function Active() {
  const req = findSection('tickets')?.label || 'Requests'
  const chat = findSection('inbox')?.label
  const [stage, setStage] = useState('Identified')
  const [timeline, setTimeline] = useState(START)
  const [mode, setMode] = useState('public')
  const [text, setText] = useState('')
  const [tab, setTab] = useState('timeline')
  const [declare, setDeclare] = useState(false)
  const [alerts, setAlerts] = useState(ALERTS)
  const [preview, setPreview] = useState(false)
  const [declared, setDeclared] = useState(null)
  const [title, setTitle] = useState('Reports DB replica lag')
  const navigate = useNavigate()
  const [flash, flashNode] = useFlash()

  const post = (nextStage = stage, msg = text) => {
    if (!msg.trim()) return
    setTimeline((t) => [...t, { kind: mode, who: 'Rafi Hasan', at: 'Now', stage: mode === 'public' ? nextStage : undefined, text: msg.trim() }])
    setText('')
    flash(mode === 'public' ? `Status page updated (${nextStage}). Widget banner shown, ${LINKED_TOTAL} affected clients emailed.` : 'Note added and posted to #inc-263')
  }
  const resolve = () => {
    setStage('Resolved')
    setTimeline((t) => [...t,
      { kind: 'public', who: 'Rafi Hasan', at: 'Now', stage: 'Resolved', text: 'Webhook delivery is back to normal and all delayed events have been re-sent.' },
      { kind: 'internal', who: 'EzyDesk', at: 'Now', text: `${LINKED_TOTAL} linked ${req.toLowerCase()} resolved and customers notified. Post-incident review due Thu 19 Nov.` }])
    flash(`INC-263 resolved. ${LINKED_TOTAL} linked ${req.toLowerCase()} closed and customers notified.`)
  }
  const publicUpdates = timeline.filter((e) => e.kind === 'public').map((e) => ({ stage: e.stage, at: e.at === 'Now' ? 'Just now' : `Today ${e.at}`, text: e.text }))
  const resolved = stage === 'Resolved'
  const comps = COMPS.map((c) => (c.id === 'hooks' && resolved ? { ...c, status: 'Operational' } : c))

  return (
    <div>
      <PageHeader title="Active incidents" subtitle={resolved ? 'status.acme.com · All systems operational' : 'status.acme.com · Webhooks degraded'}
        actions={<><Button icon={ExternalLink} onClick={() => setPreview(true)}>View status page</Button><Button variant="primary" icon={Siren} onClick={() => setDeclare(true)}>Declare incident</Button></>} />

      {declared && (
        <Alert tone="warning" className="inc-alert">
          <b><span className="ez-mono">INC-264</span> · {declared}</b> <span className="muted">· <span className="ez-mono">SEV-3</span> · Investigating · Kai Chen paged</span>
        </Alert>
      )}
      <div className="grid g21">
        <Panel pad={false}
          title={<span className="row"><span className="ez-mono inc-id">INC-263</span>Webhook delivery delays</span>}
          actions={<><Button size="sm" icon={Video} onClick={() => navigate('/meeting/room')}>Start meeting</Button>{!resolved && <Button size="sm" icon={CircleCheck} onClick={resolve}>Resolve</Button>}</>}>
          <div className="inc-stages">
            {STAGES.map((s, i) => (
              <button key={s} className={cx('inc-stage', STAGES.indexOf(stage) >= i && 'done', stage === s && 'cur')} onClick={() => !resolved && s !== 'Resolved' && setStage(s)}>
                <span className="inc-stage-dot" />{s}
              </button>
            ))}
          </div>
          <div className="inc-tabs">
            <Tabs value={tab} onChange={setTab} items={[{ id: 'timeline', label: 'Timeline' }, { id: 'linked', label: `Linked ${req.toLowerCase()}` }]} />
          </div>
          {tab === 'timeline' ? (
            <>
              <div className="inc-timeline">
                {timeline.map((e, i) => (
                  <div key={i} className={cx('inc-ev', e.kind)}>
                    <div className="inc-ev-at ez-mono">{e.at}</div>
                    <div className="inc-ev-line" />
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="row small">
                        <b>{e.who}</b>
                        {e.kind === 'public' && <Chip tone="info">Status update · {e.stage}</Chip>}
                        {e.kind === 'alert' && <Chip tone="bad">Alert</Chip>}
                        {e.kind === 'internal' && <span className="ez-meta">Internal</span>}
                      </div>
                      <p className="small inc-ev-text">{e.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              {!resolved && (
                <div className="inc-composer">
                  <div className="row between wrap inc-composer-head">
                    <Segmented items={[{ id: 'public', label: 'Status update' }, { id: 'internal', label: 'Internal note' }]} value={mode} onChange={setMode} />
                    {mode === 'public' && <div className="row small"><span className="muted">Stage</span><select className="select inc-mini" value={stage} onChange={(e) => setStage(e.target.value)}>{STAGES.slice(0, 3).map((s) => <option key={s}>{s}</option>)}</select></div>}
                  </div>
                  <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3}
                    placeholder={mode === 'public' ? 'What customers see on the status page and in notifications' : 'Only the incident team sees this. Also posted to #inc-263.'} />
                  <div className="row between wrap inc-composer-foot">
                    {mode === 'public' ? (
                      <div className="row wrap small inc-notify">
                        <span className="row"><Checkbox checked label="Status page" />Status page</span>
                        <span className="row"><Checkbox checked label="Chat widget banner" />{chat} widget banner</span>
                        <span className="row"><Checkbox checked label="Email affected clients" />Email <span className="ez-mono">{LINKED_TOTAL}</span> affected clients</span>
                      </div>
                    ) : <span />}
                    <Button variant={text ? 'primary' : undefined} size="sm" onClick={() => post()}>{mode === 'public' ? 'Post update' : 'Add note'}</Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div>
              {LINKED.map((r) => {
                const t = threadFor({ email: r.email, name: r.who })
                return (
                  <div key={r.id} className="inc-row">
                    <button className="inc-a ez-mono" onClick={() => navigate(requestHref(r.id))}>#{r.id}</button>
                    <span className="grow truncate small">{r.subject}</span>
                    {t ? <button className="inc-a small" onClick={() => navigate(threadHref(t))}>{r.who} · chat</button> : <span className="small muted">{r.who}</span>}
                    <Chip tone={resolved ? 'ok' : 'acc'}>{resolved ? 'Resolved' : 'Open'}</Chip>
                  </div>
                )
              })}
              <div className="inc-row xs muted"><span className="ez-mono">+{LINKED_TOTAL - LINKED.length}</span> more from spike detection. All linked {req.toLowerCase()} close and notify the customer when the incident is resolved.</div>
            </div>
          )}
        </Panel>

        <div className="stack">
          <Panel title="Details">
            <div className="stack sm">
              <div className="inc-prop"><span>Severity</span><Chip tone="bad">SEV-2 · Major</Chip></div>
              <div className="inc-prop"><span>Lead</span><span className="row small"><Avatar name="Kai Chen" size={24} />Kai Chen <span className="muted">· on-call</span></span></div>
              <div className="inc-prop"><span>Comms</span><span className="row small"><Avatar name="Rafi Hasan" size={24} />Rafi Hasan</span></div>
              <div className="inc-prop"><span>Started</span><span className="small ez-mono">Today 09:01 · {resolved ? 'resolved' : '3h 14m'}</span></div>
              <div className="inc-prop"><span>Affected</span><span className="row" style={{ gap: 4 }}><Chip tone={resolved ? 'ok' : 'warn'}>Webhooks</Chip><Chip>Acme Pay</Chip></span></div>
            </div>
            <div className="divider" />
            <div className="stack sm">
              <button className="inc-link" onClick={() => navigate(cardHref('WEB-232'))}><SquareKanban strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">Card <span className="ez-mono">WEB-232</span> · Web App</span><Chip tone="info">{resolved ? 'Done' : 'In progress'}</Chip></button>
              <button className="inc-link" onClick={() => flash('Opens #inc-263 in Slack. 5 people, last message 4 min ago.')}><Hash strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">inc-263 on Slack</span><span className="ez-meta"><span className="ez-mono">5</span> people</span></button>
              <button className="inc-link" onClick={() => navigate('/docs/engineering')}><FileText strokeWidth={1.8} size={14} aria-hidden="true" /><span className="grow">Runbook · Queue backlog</span><span className="ez-meta">Team Docs</span></button>
            </div>
          </Panel>

          <Panel pad={false} title="Alerts · last 24h">
            {alerts.map((a) => (
              <div key={a.id} className="inc-row">
                <Activity strokeWidth={1.8} size={14} className={a.resolved ? 'faint' : a.linked ? 'warn' : 'bad'} aria-hidden="true" />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="small truncate">{a.text}</div>
                  <div className="ez-meta">{a.src} · <span className="ez-mono">{a.at}</span></div>
                </div>
                {a.linked ? <span className="ez-row__time">{a.linked}</span> : a.resolved ? <span className="ez-meta">Auto-resolved</span>
                  : <Button size="sm" onClick={() => setDeclare(true)}>Declare</Button>}
              </div>
            ))}
          </Panel>
        </div>
      </div>

      <Modal open={declare} onClose={() => setDeclare(false)} title="Declare incident" width={540}
        footer={<><Button onClick={() => setDeclare(false)}>Cancel</Button><Button variant="primary" icon={Bell} onClick={() => { setAlerts((as) => as.map((a) => (a.id === 'a4' ? { ...a, linked: 'INC-264' } : a))); setDeclared(title || 'New incident'); setDeclare(false); flash('INC-264 declared. Kai Chen paged, #inc-264 opened, system-issue card created.') }}>Declare and page on-call</Button></>}>
        <div className="stack">
          <Field label="Title"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <div className="grid g2">
            <Field label="Severity"><Select options={['SEV-1 · Critical', 'SEV-2 · Major', 'SEV-3 · Minor']} defaultValue="SEV-3 · Minor" /></Field>
            <Field label="Affected component"><Select options={COMPS.map((c) => c.name)} defaultValue="Reports" /></Field>
          </div>
          <div className="small muted stack sm">
            <span className="row"><SquareKanban strokeWidth={1.8} size={14} aria-hidden="true" />Creates a system-issue card on the Web App board</span>
            <span className="row"><Bell strokeWidth={1.8} size={14} aria-hidden="true" />Pages Kai Chen (on-call, Morning shift)</span>
            <span className="row"><Hash strokeWidth={1.8} size={14} aria-hidden="true" />Opens a Slack channel</span>
            <span className="row"><MessageSquare strokeWidth={1.8} size={14} aria-hidden="true" />Status page stays unchanged until you post an update</span>
          </div>
        </div>
      </Modal>
      <StatusPreview open={preview} onClose={() => setPreview(false)} comps={comps}
        incident={resolved ? null : { title: 'Webhook delivery delays · Acme Pay', updates: publicUpdates }} />
      {flashNode}
    </div>
  )
}
