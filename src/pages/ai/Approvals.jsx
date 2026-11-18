import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, X, ArrowRight, CircleCheck, BookOpen, ExternalLink } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, Segmented, Textarea, Empty, Avatar, cx } from '../../components/ui'
import { APPROVALS } from './data'
import { AgentIcon } from './shared'
import { createStore, useStore, toast } from '../settings/toast'

// Kept across page switches so a decided item stays decided.
const queueStore = createStore({ items: APPROVALS, done: [] })

export default function Approvals() {
  const navigate = useNavigate()
  const [{ items, done }, setQueue] = useStore(queueStore)
  const [f, setF] = useState('all')
  const [sel, setSel] = useState(items[0]?.id)
  const list = items.filter((i) => f === 'all' || i.kind === f)
  const cur = items.find((i) => i.id === sel) || list[0]

  const decide = (id, verb) => {
    const it = items.find((i) => i.id === id)
    const rest = items.filter((i) => i.id !== id)
    setQueue((q) => ({ items: rest, done: [{ id, verb, title: it.title, to: it.to }, ...q.done] }))
    setSel(rest[0]?.id)
    toast(verb === 'Rejected' ? 'Rejected. The agent was told why it was not applied.' : verb === 'Sent' ? 'Reply sent to ' + it.contact : 'Approved. Changes applied and logged.')
    return it
  }

  return (
    <div>
      <PageHeader title="Approval queue" subtitle="Drafts and changes from agents that need a person to approve" />
      <div className="row wrap ai-filter">
        <Segmented value={f} onChange={setF} items={[{ id: 'all', label: 'All' }, { id: 'reply', label: 'Reply drafts' }, { id: 'change', label: 'Changes' }]} />
      </div>

      {items.length === 0 ? (
        <Panel><Empty icon={CircleCheck} title="Queue is clear">New drafts and proposed changes will show here.</Empty></Panel>
      ) : (
        <div className="ai-split">
          <Panel pad={false}>
            {list.map((i) => (
              <button key={i.id} className={cx('ai-qitem', cur?.id === i.id && 'on')} onClick={() => setSel(i.id)}>
                <AgentIcon size={26} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="ez-row-title">{i.title}</div>
                  <div className="ez-meta">{i.agent} · <span className="ez-mono">{i.at}</span></div>
                </div>
                <Chip tone={i.kind === 'reply' ? 'info' : 'warn'}>{i.kind === 'reply' ? 'Draft' : 'Change'}</Chip>
              </button>
            ))}
            {list.length === 0 && <Empty title="Nothing here">No items of this type.</Empty>}
          </Panel>

          {cur && (
            <Panel title={cur.title} actions={<Chip>{cur.mode}</Chip>}>
              <div className="stack">
                <div className="row small muted wrap"><AgentIcon size={24} /><span className="strong">{cur.agent}</span>· {cur.via} · <span className="ez-mono">{cur.at}</span></div>
                <div className="ai-context small">{cur.context}</div>

                {cur.kind === 'change' ? (
                  <div className="vela-card">
                    {cur.changes.map(([item, from, to]) => (
                      <div key={item} className="list-item">
                        <div className="li-main"><div className="li-title">{item}</div></div>
                        <span className="small muted ai-strike">{from}</span><ArrowRight strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /><span className="small strong">{to}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="row ai-msg">
                      <Avatar name={cur.contact} size={24} />
                      <div className="ai-bubble">{cur.message}</div>
                    </div>
                    <div>
                      <div className="ez-meta ai-diff-label">Draft reply (you can edit before sending)</div>
                      <Textarea rows={5} defaultValue={cur.draft} key={cur.id} />
                    </div>
                    <div className="row wrap ai-sources">{cur.sources.map((s) => <span key={s} className="vela-tag"><BookOpen strokeWidth={1.8} size={12} aria-hidden="true" /> {s}</span>)}</div>
                  </>
                )}

                <div className="row">
                  <Button variant="primary" icon={Check} onClick={() => decide(cur.id, cur.kind === 'reply' ? 'Sent' : 'Approved')}>{cur.kind === 'reply' ? 'Approve and send' : 'Approve'}</Button>
                  {cur.to && <Button icon={ExternalLink} onClick={() => navigate(cur.to)}>{cur.open}</Button>}
                  <div className="grow" />
                  <Button variant="ghost" className="danger" icon={X} onClick={() => decide(cur.id, 'Rejected')}>Reject</Button>
                </div>
              </div>
            </Panel>
          )}
        </div>
      )}

      {done.length > 0 && (
        <Panel title="Decided just now" pad={false} className="ai-gap">
          {done.map((d) => (
            <div key={d.id} className="list-item small">
              <span className="li-main truncate">{d.title}</span>
              <Chip tone={d.verb === 'Rejected' ? 'bad' : 'ok'}>{d.verb} by Rafi Hasan</Chip>
              {d.to && <Button size="sm" variant="ghost" icon={ExternalLink} onClick={() => navigate(d.to)}>Open</Button>}
            </div>
          ))}
        </Panel>
      )}
    </div>
  )
}
