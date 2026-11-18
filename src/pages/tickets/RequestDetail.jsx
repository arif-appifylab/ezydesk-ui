import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Zap, Merge, Split, Paperclip, Sparkles, SquareKanban, MessageSquare, Send, ExternalLink, Clock, Video, Lock, History, CircleCheck } from 'lucide-react'
import { Button, Chip, Avatar, Select, Menu, MenuItem, MenuLabel, Progress, Input, Tag, cx } from '../../components/ui'
import { tagById } from '../../data/mock'
import { findSection } from '../../nav'
import { STATUSES, PRIORITIES, AGENTS, MACROS, cardHref } from './data'
import { useRequests, addRequest, patchRequest } from './store'
import { THREADS } from '../inbox/data'
import { threadHref } from '../inbox/links'

let nextCard = 266
const inboxHref = (id) => { const t = THREADS.find((x) => x.id === id); return t ? threadHref(t) : `/inbox/mine?thread=${id}` }
const policyOf = (r) => (r.contact.tag === 'vip' || r.priority === 'Urgent' ? 'VIP & urgent'
  : ['trial', 'visitor'].includes(r.contact.tag) ? 'Trial & visitors' : `Client – ${r.product}`)

const first = (n) => n.split(' ')[0]

function threadFor(r) {
  const who = r.contact.name
  const agent = r.assignee || 'Tanvir Ahmed'
  if (r.id === 1042) {
    return [
      { kind: 'customer', who, at: '10:31', text: 'Hi, my invoice for November shows $120 but I am on the $80 plan. Can you check?', files: ['INV-20931.pdf'] },
      { kind: 'agent', who: 'Rafi Hasan', at: '10:34', text: 'Hi John, I can see the invoice. It looks like the plan change on 3 Nov was prorated twice. I am raising this with billing now.' },
      { kind: 'event', text: `Created from chat in ${findSection('inbox')?.label} by Rafi Hasan · /create-ticket`, at: '10:35' },
      { kind: 'event', text: 'Linked card PAY-262 added to Billing board · New', at: '10:35' },
      { kind: 'note', who: 'Rafi Hasan', at: '10:36', text: 'Proration ran twice on the 3 Nov plan change. Refund $40 to the original card once Lena confirms the fix.' },
      { kind: 'customer', who, at: '10:36', text: 'Thanks. Will the extra $40 come back to the same card?' },
    ]
  }
  const t = [
    { kind: 'event', text: `Created from ${r.source.toLowerCase()} · ${r.created}`, at: r.created },
    { kind: 'customer', who, at: r.created, text: `${r.subject}. This started a few days ago and is affecting our team. Can you take a look?` },
  ]
  if (r.assignee) t.push({ kind: 'agent', who: agent, at: r.created, text: `Hi ${first(who)}, thanks for the details. I'm looking into it now and will update you here.` })
  if (r.card) t.push({ kind: 'event', text: `Linked card ${r.card.id} moved to ${r.card.column} on ${r.card.board} · customer notified`, at: r.updated })
  if (r.card) t.push({ kind: 'agent', who: 'Lena Kraus', at: r.updated, text: 'Fix is ready and in review. We expect to ship it in the next release.', visible: true })
  if (r.status === 'Pending customer') t.push({ kind: 'agent', who: agent, at: r.updated, text: `Could you confirm this works on your side now? We'll keep the request open until we hear back.` })
  if (r.status === 'Resolved' || r.status === 'Closed') t.push({ kind: 'event', text: `${r.status} · CSAT survey sent · rated ${r.csat}`, at: r.updated })
  return t
}

// Consecutive internal notes render as one amber block (a note and its replies).
function groupThread(thread) {
  const out = []
  thread.forEach((m) => {
    const prev = out[out.length - 1]
    if (m.kind === 'note' && prev?.kind === 'notes') prev.items.push(m)
    else if (m.kind === 'note') out.push({ kind: 'notes', items: [m] })
    else out.push(m)
  })
  return out
}

const SLA_ROWS = (r) => {
  const paused = r.sla.label === 'Paused'
  if (r.status === 'Resolved' || r.status === 'Closed') return [
    { k: 'First reply', v: 'Met · 14m', pct: 100, tone: 'ok' },
    { k: 'Resolution', v: r.sla.label === 'Met' ? 'Met' : r.sla.label, pct: 100, tone: r.sla.tone },
  ]
  return [
    { k: 'First reply', v: r.sla.kind === 'First reply' ? r.sla.label : 'Met · 18m', pct: r.sla.kind === 'First reply' ? (r.sla.breached ? 100 : 82) : 100, tone: r.sla.kind === 'First reply' ? (r.sla.tone || 'info') : 'ok' },
    { k: 'Next reply', v: r.sla.kind === 'Next reply' ? r.sla.label : paused ? 'Paused' : '3h 50m', pct: r.sla.kind === 'Next reply' ? (r.sla.breached ? 100 : 60) : 30, tone: r.sla.kind === 'Next reply' ? (r.sla.tone || 'info') : undefined },
    { k: 'Resolution', v: r.sla.kind === 'Resolution' ? r.sla.label : '1d 6h', pct: paused ? 45 : 35, tone: r.sla.kind === 'Resolution' ? r.sla.tone : undefined },
  ]
}

export default function RequestDetail({ request: r, onClose, onChange, flash = () => {} }) {
  const all = useRequests()
  const [thread, setThread] = useState([])
  const [mode, setMode] = useState('reply')
  const [draft, setDraft] = useState('')
  const [cc, setCc] = useState(false)
  const [files, setFiles] = useState([])
  const [after, setAfter] = useState('Send')

  useEffect(() => {
    if (!r) return
    setThread(threadFor(r)); setDraft(''); setMode('reply'); setCc(false); setFiles([]); setAfter('Send')
    const h = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [r?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!r) return null
  const tag = tagById(r.contact.tag)
  const chatLabel = findSection('inbox')?.label

  const event = (text) => setThread((t) => [...t, { kind: 'event', text, at: 'Now' }])
  const send = () => {
    if (!draft.trim()) return
    setThread((t) => [...t, { kind: mode === 'note' ? 'note' : 'agent', who: 'Rafi Hasan', at: 'Now', text: draft.trim(), files: files.length ? files : undefined }])
    setDraft(''); setFiles([])
    if (mode === 'reply' && after !== 'Send') {
      const status = after === 'Send and resolve' ? 'Resolved' : 'Pending customer'
      onChange({ status }); event(`Status changed to ${status} · customer notified`)
    }
  }
  const others = all.filter((x) => x.id !== r.id && x.contact.name === r.contact.name && x.status !== 'Closed' && x.status !== 'Resolved')
  const mergeInto = (o) => {
    patchRequest(o.id, { status: 'Closed', updated: 'Just now' })
    event(`Request #${o.id} "${o.subject}" merged into this request by Rafi Hasan`)
    flash(`#${o.id} merged into #${r.id}`)
  }
  const splitLast = () => {
    const last = [...thread].reverse().find((m) => m.kind === 'customer')
    const n = addRequest({ subject: `Follow-up: ${(last?.text ?? r.subject).split(/[.?!]/)[0].slice(0, 60)}`, contact: r.contact, product: r.product, category: r.category, source: `Split from #${r.id}`, isNew: true })
    event(`Last customer message split into request #${n.id}`)
    flash(`Request #${n.id} created from #${r.id}`)
  }
  const createCard = () => {
    const pay = r.product !== 'Acme CRM'
    const id = `${pay ? 'PAY' : 'WEB'}-${nextCard++}`
    onChange({ card: { id, column: pay ? 'New' : 'Backlog', board: pay ? 'Billing board' : 'Web App' } })
    event(`Linked card ${id} created on ${pay ? 'Billing board' : 'Web App'} · card moves will update this request`)
  }
  const openCount = all.filter((x) => x.contact.name === r.contact.name && x.status !== 'Closed' && x.status !== 'Resolved').length
  const applyMacro = (m) => { setMode('reply'); setDraft(m.body.replace('{{contact.first_name}}', first(r.contact.name)).replace('{{amount}}', '$249.00')) }

  return (
    <>
      <div className="ez-sheet-scrim" onClick={onClose} />
      <aside className="ez-sheet tickets-sheet" role="dialog" aria-modal="true" aria-label={`Request #${r.id}`}>
        <header className="tickets-sheet-head">
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="ez-meta"><span className="ez-mono">#{r.id}</span> · {r.product} · via {r.source}</div>
            <h2 className="ez-section-title tickets-sheet-title truncate">{r.subject}</h2>
          </div>
          <Menu align="right" width={240} trigger={<Button size="sm" variant="ghost" icon={Zap}>Macro</Button>}>
            <MenuLabel>Shared macros</MenuLabel>
            {MACROS.map((m) => <MenuItem key={m.id} onClick={() => applyMacro(m)}>{m.name}</MenuItem>)}
          </Menu>
          <Menu align="right" width={300} trigger={<Button size="sm" variant="ghost" icon={Merge} className="tickets-hide-sm">Merge</Button>}>
            <MenuLabel>Other open requests from {first(r.contact.name)}</MenuLabel>
            {others.length === 0 && <div className="ez-meta" style={{ padding: '6px 10px' }}>No other open requests from {r.contact.name}.</div>}
            {others.map((o) => <MenuItem key={o.id} icon={Merge} onClick={() => mergeInto(o)}><span className="ez-mono">#{o.id}</span> · {o.subject}</MenuItem>)}
          </Menu>
          <Button size="sm" variant="ghost" icon={Split} className="tickets-hide-sm" onClick={splitLast} title="Move the last customer message into a new request">Split</Button>
          {r.status === 'Resolved' || r.status === 'Closed'
            ? <Button size="sm" onClick={() => onChange({ status: 'Open' })}>Reopen</Button>
            : <Button size="sm" variant="primary" icon={CircleCheck} onClick={() => onChange({ status: 'Resolved' })}>Resolve</Button>}
          <Button size="sm" variant="ghost" iconOnly icon={X} onClick={onClose} aria-label="Close" />
        </header>

        <div className="tickets-sheet-body">
          <section className="tickets-convo">
            <div className="ez-thread tickets-msgs">
              {groupThread(thread).map((g, i) => g.kind === 'event' ? (
                <div key={i} className="ez-event tickets-event"><History strokeWidth={1.8} aria-hidden="true" /><span>{g.text}</span></div>
              ) : g.kind === 'notes' ? (
                <div key={i} className="ez-note">
                  <div className="ez-note__label"><Lock strokeWidth={1.8} aria-hidden="true" />Internal note{g.items.length > 1 ? 's' : ''}</div>
                  {g.items.map((n, j) => (
                    <div key={j} className={cx('tickets-note-item', j > 0 && 'tickets-note-reply')}>
                      <div>{n.text}</div>
                      <div className="ez-bubble__meta">{n.who} · <span className="ez-mono">{n.at}</span></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div key={i} className={cx('tickets-line', g.kind === 'customer' ? 'in' : 'out')}>
                  {g.kind === 'customer' && <Avatar name={g.who} size={24} />}
                  <div className={cx('ez-bubble', g.kind === 'customer' ? 'ez-bubble--customer' : 'ez-bubble--agent')}>
                    {g.visible && <div className="tickets-bubble-label">From card comment · visible to customer</div>}
                    <div className="tickets-msg-text">{g.text}</div>
                    {g.files && <div className="row wrap" style={{ marginTop: 6, gap: 6 }}>{g.files.map((f) => <span key={f} className="vela-tag"><Paperclip size={14} strokeWidth={1.8} aria-hidden="true" />{f}</span>)}</div>}
                    <div className="ez-bubble__meta">{g.who} · <span className="ez-mono">{g.at}</span></div>
                  </div>
                </div>
              ))}
            </div>

            <div className="tickets-composer-wrap">
              <div className={cx('ez-composer', mode === 'note' && 'ez-composer--note')}>
                <div className="ez-composer__head">
                  <div className="ez-chip-tabs" role="tablist" aria-label="Composer mode">
                    <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'reply'} onClick={() => setMode('reply')}>Reply</button>
                    <button type="button" role="tab" className="ez-chip-tab" aria-selected={mode === 'note'} onClick={() => setMode('note')}>Note</button>
                  </div>
                  <span className="grow" />
                  {mode === 'reply' && <span className="ez-meta tickets-hide-sm">To {r.contact.email}</span>}
                  {mode === 'reply' && <Button size="sm" variant="ghost" onClick={() => setCc((v) => !v)}>{cc ? 'Hide CC' : 'CC'}</Button>}
                </div>
                {cc && mode === 'reply' && <div className="grid g2 tickets-cc"><Input placeholder="CC" aria-label="CC" /><Input placeholder="BCC" aria-label="BCC" /></div>}
                <textarea className="ez-composer__input tickets-ta" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={mode === 'note' ? 'Internal note' : 'Reply'}
                  placeholder={mode === 'note' ? 'Only your team sees this. @mention to notify.' : `Reply to ${first(r.contact.name)}. Also posted in their chat thread.`} />
                {files.length > 0 && <div className="row wrap" style={{ gap: 6, padding: '0 16px 6px' }}>{files.map((f) => <Tag key={f} onRemove={() => setFiles(files.filter((x) => x !== f))}><Paperclip size={14} strokeWidth={1.8} aria-hidden="true" />{f}</Tag>)}</div>}
                <div className="ez-composer__tools">
                  <Button size="sm" variant="ghost" iconOnly icon={Paperclip} aria-label="Attach file" onClick={() => setFiles((f) => [...f, `screenshot-${f.length + 1}.png`])} />
                  <Menu width={240} trigger={<Button size="sm" variant="ghost" iconOnly icon={Zap} aria-label="Insert macro" />}>
                    <MenuLabel>Shared macros</MenuLabel>
                    {MACROS.map((m) => <MenuItem key={m.id} onClick={() => applyMacro(m)}>{m.name}</MenuItem>)}
                  </Menu>
                  <Button size="sm" variant="ghost" iconOnly icon={Sparkles} aria-label="Draft with AI" onClick={() => setDraft(`Hi ${first(r.contact.name)}, quick update: we've confirmed the cause and a fix is in progress. I'll update you here as soon as it's live.`)} />
                  <span className="grow" />
                  {mode === 'reply' && <Select className="tickets-after" options={['Send', 'Send and set Pending', 'Send and resolve']} value={after} onChange={(e) => setAfter(e.target.value)} aria-label="After sending" />}
                  <Button size="sm" variant="primary" icon={mode === 'note' ? Lock : Send} onClick={send} disabled={!draft.trim()}>{mode === 'note' ? 'Add note' : 'Send'}</Button>
                </div>
              </div>
            </div>
          </section>

          <aside className="tickets-props" aria-label="Request details">
            <dl className="ez-facts tickets-facts">
              <dt>Status</dt><dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Status" value={r.status} onChange={(e) => onChange({ status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></dd>
              <dt>Priority</dt><dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Priority" value={r.priority} onChange={(e) => onChange({ priority: e.target.value })}>{PRIORITIES.map((s) => <option key={s}>{s}</option>)}</select></dd>
              <dt>Assignee</dt><dd><select className="vela-input ez-kit-control ez-kit-select tickets-mini" aria-label="Assignee" value={r.assignee || ''} onChange={(e) => onChange({ assignee: e.target.value || null })}><option value="">Unassigned</option>{AGENTS.map((s) => <option key={s}>{s}</option>)}</select></dd>
              <dt>Category</dt><dd>{r.category}</dd>
              <dt>Product</dt><dd>{r.product}</dd>
              <dt>Tags</dt><dd><div className="row wrap" style={{ gap: 4, justifyContent: 'flex-end' }}>{r.tags.map((t) => <span key={t} className="vela-tag tickets-tag">{t}</span>)}</div></dd>
              {r.product === 'Acme Pay' && <><dt>Plan</dt><dd>Growth · monthly</dd></>}
              {r.category === 'Bug' && <><dt>Browser</dt><dd>Safari 17.4 · macOS</dd></>}
            </dl>

            <h3 className="tickets-h">SLA <Link to="/tickets/sla" className="tickets-plain">{policyOf(r)} policy</Link></h3>
            <div className="stack sm">
              {SLA_ROWS(r).map((s) => (
                <div key={s.k}>
                  <div className="row between"><span className="muted">{s.k}</span><span className={cx('ez-mono', 'tickets-sla', s.tone)}>{s.v}</span></div>
                  <Progress value={s.pct} tone={s.tone} />
                </div>
              ))}
              {r.sla.label === 'Paused' && <div className="ez-meta row" style={{ gap: 4 }}><Clock size={14} strokeWidth={1.8} aria-hidden="true" />Paused while waiting on the customer</div>}
              {r.sla.breached && <div className="ez-meta bad" style={{ whiteSpace: 'normal' }}>Escalated to Rafi Hasan (Support lead)</div>}
            </div>

            <h3 className="tickets-h">Contact</h3>
            <div className="row" style={{ gap: 10 }}>
              <Avatar name={r.contact.name} size={36} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="row" style={{ gap: 6 }}><Link to={`/crm/contacts?q=${encodeURIComponent(r.contact.email)}`} className="ez-row-title tickets-plain" title="Open in CRM">{r.contact.name}</Link>{tag?.id === 'vip' && <Chip tone="acc">VIP</Chip>}</div>
                <div className="ez-meta">{r.contact.company} · {r.contact.country}</div>
              </div>
            </div>
            <div className="ez-meta" style={{ marginTop: 8 }}><span className="ez-mono">{openCount}</span> open · {r.contact.email}</div>

            <h3 className="tickets-h">Linked</h3>
            <div className="stack sm">
              {r.card ? (
                <Link to={cardHref(r.card.id)} className="tickets-link"><SquareKanban size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow truncate">Card <span className="ez-mono">{r.card.id}</span> · {r.card.board}</span><span className="ez-meta">{r.card.column}</span></Link>
              ) : (
                <Button size="sm" icon={SquareKanban} onClick={createCard}>Create linked card</Button>
              )}
              {r.thread && (
                <Link to={inboxHref(r.thread)} className="tickets-link"><MessageSquare size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow truncate">Chat thread in {chatLabel}</span><ExternalLink size={14} strokeWidth={1.8} className="tickets-muted-icon" aria-hidden="true" /></Link>
              )}
              {r.tags.includes('INC-263') && <Link to="/incidents/active" className="tickets-link"><Clock size={16} strokeWidth={1.8} aria-hidden="true" /><span className="grow truncate">Incident <span className="ez-mono">INC-263</span> · Webhook delays</span><Chip tone="bad">Active</Chip></Link>}
              <Link to="/meeting/room" className="vela-btn vela-btn--ghost vela-btn--sm tickets-meet"><Video strokeWidth={1.8} aria-hidden="true" />Start meeting</Link>
            </div>

            {r.csat && (
              <>
                <h3 className="tickets-h">CSAT</h3>
                <div className="row" style={{ alignItems: 'flex-start' }}><Chip tone={r.csat === 'Good' ? 'ok' : 'bad'}>{r.csat}</Chip><span className="ez-meta" style={{ whiteSpace: 'normal' }}>{r.csat === 'Good' ? '"Quick and clear, thanks."' : '"Took too long to fix."'}</span></div>
              </>
            )}
          </aside>
        </div>
      </aside>
    </>
  )
}
