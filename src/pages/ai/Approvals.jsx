import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, X, ArrowRight, CircleCheck, BookOpen, ExternalLink } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Tabs, Textarea, Empty, Avatar, Modal, Field, Alert, Tag, Checkbox, cx } from '../../components/ui'
import { useQueue, queueStore, logStore, addLog, patchLog, myAiRights, ME } from './store'
import { applyChange, changeHref, sendReply } from './records'
import { AgentIcon, AiSource, Why } from './shared'
import { toastUndo } from '../settings/toast'

const REASONS = ['Wrong information', 'Wrong person or record', 'Not needed', 'Other']

export default function Approvals() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [{ items, done }, setQueue] = useQueue()
  const rights = myAiRights()
  const [f, setF] = useState('all')
  const agentFilter = params.get('agent')
  const [sel, setSel] = useState(params.get('item') ?? items[0]?.id)
  const [drafts, setDrafts] = useState({}) // id -> edited draft
  const [picked, setPicked] = useState({}) // id -> { changeId: false } for unticked changes
  const [reject, setReject] = useState(null)
  const detailRef = useRef(null)

  useEffect(() => { const it = params.get('item'); if (it) setSel(it) }, [params])

  const list = items.filter((i) => (f === 'all' || i.kind === f) && (!agentFilter || i.agent === agentFilter))
  const cur = list.find((i) => i.id === sel) || list[0]
  const pick = (id) => {
    setSel(id)
    if (window.matchMedia?.('(max-width: 1000px)').matches) setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }

  /** Approve (apply to the record), or reject with a reason. Both can be undone from the toast. */
  const decide = (it, verb, reason) => {
    const index = queueStore.get().items.findIndex((i) => i.id === it.id)
    const logBefore = logStore.get()
    const undos = []
    let text = ''
    if (verb === 'Rejected') {
      patchLog(it.logId, { approval: 'Rejected by Rafi Hasan', rejectReason: reason })
      text = 'Rejected. The agent sees your reason in its activity.'
    } else if (it.kind === 'reply') {
      const body = (drafts[it.id] ?? it.draft).trim()
      const edited = body !== it.draft.trim()
      undos.push(sendReply(it.thread, body))
      patchLog(it.logId, { approval: `Approved by ${ME}` })
      addLog({ actor: it.agent, kind: 'agent', tool: 'threads.send_reply', target: `Conversation · ${it.contact}`, to: it.to, change: `Reply sent${edited ? ' (edited)' : ''}`, approval: `Approved by ${ME}`, section: 'Conversations', after: body.slice(0, 120), credits: 0, why: it.why })
      text = `Reply sent to ${it.contact}`
    } else {
      const chosen = it.changes.filter((c) => picked[it.id]?.[c.id] !== false)
      chosen.forEach((c) => {
        const u = applyChange(c.apply, it.agent)
        undos.push(u)
        addLog({ undoFn: u, actor: it.agent, kind: 'agent', tool: it.tool, target: c.item, to: changeHref(c.apply), change: `${c.from} → ${c.to}`, approval: `Approved by ${ME}`, section: it.tool.startsWith('cards') ? 'Boards' : 'Customers', before: c.from, after: c.to, credits: 0, why: it.why })
      })
      const skipped = it.changes.length - chosen.length
      patchLog(it.logId, { approval: `Approved by ${ME}${skipped ? ` (${chosen.length} of ${it.changes.length})` : ''}` })
      text = `${chosen.length === 1 ? '1 change' : `${chosen.length} changes`} applied${skipped ? `, ${skipped} skipped` : ''}`
    }
    setQueue((q) => ({ items: q.items.filter((i) => i.id !== it.id), done: [{ id: it.id, verb, title: it.title, to: it.to ?? changeHref(it.changes?.[0]?.apply), reason }, ...q.done] }))
    setSel(list.find((i) => i.id !== it.id)?.id)
    toastUndo(text, () => {
      undos.forEach((u) => u())
      logStore.set(logBefore)
      setQueue((q) => { const next = q.items.filter((i) => i.id !== it.id); next.splice(index, 0, it); return { items: next, done: q.done.filter((d) => d.id !== it.id) } })
      setSel(it.id)
    })
  }

  return (
    <div>
      <PageHeader title="Approval queue" subtitle="Drafts and changes from AI agents that wait for a person" />
      <div className="row between wrap ai-filter">
        <Tabs value={f} onChange={setF} items={[{ id: 'all', label: 'All' }, { id: 'reply', label: 'Reply drafts' }, { id: 'change', label: 'Changes' }]} />
        {agentFilter && <Tag onRemove={() => { params.delete('agent'); setParams(params) }}>Agent: {agentFilter}</Tag>}
      </div>
      {!rights.approve && <Alert tone="info" className="ai-filter">Your role can see the queue but not approve. Settings › Members & roles decides who can.</Alert>}

      {items.length === 0 ? (
        <Panel><Empty icon={CircleCheck} title="Queue is clear">New drafts and proposed changes will show here.</Empty></Panel>
      ) : (
        <div className="ai-split">
          <Panel pad={false}>
            {list.map((i) => (
              <button key={i.id} type="button" className={cx('ai-qitem', cur?.id === i.id && 'on')} onClick={() => pick(i.id)} aria-current={cur?.id === i.id ? 'true' : undefined}>
                <AgentIcon size={26} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="ez-row-title">{i.title}</div>
                  <div className="ez-meta">{i.agent} · <span className="ez-mono">{i.at}</span></div>
                </div>
                <Chip tone={i.kind === 'reply' ? 'info' : 'warn'}>{i.kind === 'reply' ? 'Draft' : 'Change'}</Chip>
              </button>
            ))}
            {list.length === 0 && <Empty title="Nothing here">No items match this filter.</Empty>}
          </Panel>

          {cur && (
            <div ref={detailRef}>
              <Panel title={cur.title} actions={<Chip>{cur.mode}</Chip>}>
                <div className="stack">
                  <div className="row small muted wrap"><AgentIcon size={24} /><span className="strong">{cur.agent}</span>· {cur.via} · <span className="ez-mono">{cur.at}</span></div>
                  <div className="ai-context small">{cur.context}</div>

                  {cur.kind === 'change' ? (
                    <div className="vela-card">
                      {cur.changes.map((c) => {
                        const href = changeHref(c.apply)
                        return (
                          <div key={c.id} className="ai-change">
                            {cur.changes.length > 1 && <Checkbox checked={picked[cur.id]?.[c.id] !== false} label={`Include ${c.item}`} onChange={(v) => setPicked((p) => ({ ...p, [cur.id]: { ...p[cur.id], [c.id]: v } }))} />}
                            <div className="grow" style={{ minWidth: 0 }}>
                              <div className="li-title">{c.item}</div>
                              <div className="row wrap ai-change__diff"><span className="small muted ai-strike">{c.from}</span><ArrowRight strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /><span className="small strong">{c.to}</span></div>
                            </div>
                            {href && <Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => navigate(href)}>Open</Button>}
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <>
                      <div className="row ai-msg">
                        <Avatar name={cur.contact} size={24} />
                        <div className="ai-bubble">{cur.message}</div>
                      </div>
                      <Field label="Draft reply" hint="Edit it before you send if needed.">
                        <Textarea rows={5} value={drafts[cur.id] ?? cur.draft} onChange={(e) => setDrafts((d) => ({ ...d, [cur.id]: e.target.value }))} />
                      </Field>
                      <div className="row wrap ai-sources">{cur.sources.map((s) => <span key={s} className="vela-tag"><BookOpen strokeWidth={1.8} size={12} aria-hidden="true" /> {s}</span>)}</div>
                    </>
                  )}

                  <Why why={cur.why} />
                  <AiSource prefix={`Used ${cur.credits} AI credit${cur.credits === 1 ? '' : 's'}`} />

                  <div className="row wrap">
                    <Button variant="primary" icon={Check} disabled={!rights.approve || (cur.kind === 'change' && cur.changes.every((c) => picked[cur.id]?.[c.id] === false)) || (cur.kind === 'reply' && !(drafts[cur.id] ?? cur.draft).trim())}
                      onClick={() => decide(cur, cur.kind === 'reply' ? 'Sent' : 'Approved')}>
                      {cur.kind === 'reply' ? 'Approve and send' : 'Approve'}
                    </Button>
                    {cur.to && <Button icon={ExternalLink} onClick={() => navigate(cur.to)}>Open conversation</Button>}
                    <div className="grow" />
                    <Button variant="ghost" className="danger" icon={X} disabled={!rights.approve} onClick={() => setReject(cur)}>Reject</Button>
                  </div>
                </div>
              </Panel>
            </div>
          )}
        </div>
      )}

      {done.length > 0 && (
        <Panel title="Decided just now" pad={false} className="ai-gap">
          {done.map((d) => (
            <div key={d.id} className="list-item small">
              <span className="li-main truncate">{d.title}{d.reason && <span className="ez-meta"> · {d.reason}</span>}</span>
              <Chip tone={d.verb === 'Rejected' ? 'bad' : 'ok'}>{d.verb} by {ME}</Chip>
              {d.to && <Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => navigate(d.to)}>Open</Button>}
            </div>
          ))}
        </Panel>
      )}

      <RejectDialog item={reject} onClose={() => setReject(null)} onReject={(reason) => { decide(reject, 'Rejected', reason); setReject(null) }} />
    </div>
  )
}

function RejectDialog({ item, onClose, onReject }) {
  const [why, setWhy] = useState(REASONS[0])
  const [note, setNote] = useState('')
  useEffect(() => { setWhy(REASONS[0]); setNote('') }, [item])
  if (!item) return null
  const reason = note.trim() ? `${why}: ${note.trim()}` : why
  return (
    <Modal open onClose={onClose} title="Reject this?" width={460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" disabled={why === 'Other' && !note.trim()} onClick={() => onReject(reason)}>Reject</Button></>}>
      <div className="stack">
        <p className="small muted">Nothing is changed. {item.agent} gets your reason so it does better next time.</p>
        <fieldset className="stack sm ai-packs">
          <legend className="vela-field__label">Reason</legend>
          {REASONS.map((r) => (
            <label key={r} className="vela-check vela-check--radio">
              <input type="radio" name="reject-reason" checked={why === r} onChange={() => setWhy(r)} />
              <span className="vela-check__box" /><span>{r}</span>
            </label>
          ))}
        </fieldset>
        <Field label={why === 'Other' ? 'What was wrong' : 'Note (optional)'}><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}
