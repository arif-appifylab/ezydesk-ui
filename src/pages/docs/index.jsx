import './docs.css'
import { useRef, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { cardHref, requestHref } from '../projects/toast'
import {
  Search, Plus, ChevronRight, FileText, MessageSquare, History, MoreHorizontal, Sparkles, Lock,
  Users, Building2, Globe, BadgeCheck, Upload, Copy, Printer, SquareKanban, Ticket, Contact,
  Heading2, Table2, Code2, List, ListChecks, Quote, Link2, Check, LayoutTemplate, Send, TriangleAlert,
  ArrowUp, ArrowDown, Trash2, PanelLeft, MessageSquareQuote, ListTodo, PencilLine, BadgeX, ChevronDown,
} from 'lucide-react'
import {
  Button, Chip, Avatar, AvatarStack, Menu, MenuItem, MenuLabel, MenuSep, Modal, Input, Textarea, Field, Select, Empty, Switch,
} from '../../components/ui'
import { toast, toastUndo } from '../settings/toast'
import { addTask } from '../../data/tasks'
import { addArticle, patchArticle, articleHref, findArticle } from '../../data/articles'
import { incidentHref } from '../../data/incidents'
import { contactHref } from '../../data/crm'
import { useBoards, addCard, boardHref } from '../projects/store'
import { SPACES, PERMS, VERSIONS } from './data'
import { useDocs, docsStore, findDoc, docHref, patchDoc, addDoc, removeDoc, restoreDocs, uid, getDocs, verifyStatus, statusText, STATUS_LABEL, dayLabel } from './store'
import { answerDocs, summarize, actionItems } from './ask'
import { runAi, AiSource } from '../calendar/ai'
import { TYPES } from '../projects/data'

const PERM_ICON = { private: Lock, team: Users, dept: Building2, org: Globe }
const TONE = { verified: 'ok', due: 'warn', expired: 'bad' }
const DONE = ['Done', 'Deployed', 'Released', 'Resolved']
/** Pages whose text mentions this page's title (backlinks). */
const backlinksOf = (doc, all) => all.filter((d) => d.id !== doc.id && d.space !== 'templates' && JSON.stringify(d.blocks).toLowerCase().includes(doc.title.toLowerCase()))
const SLASH = [
  { id: 'h2', label: 'Heading', icon: Heading2 },
  { id: 'ul', label: 'Bulleted list', icon: List },
  { id: 'todos', label: 'Action items', icon: ListChecks },
  { id: 'table', label: 'Table', icon: Table2 },
  { id: 'code', label: 'Code block', icon: Code2 },
  { id: 'callout', label: 'Callout', icon: Quote },
  { id: 'cards', label: 'Embed card list', icon: SquareKanban },
  { id: 'links', label: 'Link ticket or contact', icon: Link2 },
  { id: 'toc', label: 'Table of contents', icon: List },
]
const NEW_BLOCK = {
  h2: { t: 'h2', text: 'New heading' },
  ul: { t: 'ul', items: ['List item'] },
  todos: { t: 'todos', items: [{ text: 'New action item', who: 'Rafi Hasan', due: '' }] },
  table: { t: 'table', cols: ['Column', 'Column'], rows: [['', ''], ['', '']] },
  code: { t: 'code', lang: 'text', text: '// code' },
  callout: { t: 'callout', text: 'Callout text' },
  cards: { t: 'cards', board: 'Web App', filter: 'Assigned to me', cards: [{ id: 'WEB-221', title: 'Dark mode in chat widget', status: 'Deployed', who: 'Rafi Hasan' }] },
  links: { t: 'links', items: [{ kind: 'Request', label: '#1042 · November invoice $40 too high after plan change · John Carter' }] },
  toc: { t: 'toc' },
}
const strip = (blocks) => blocks.map(({ uid: _u, v: _v, ...b }) => b)
const textOf = (el) => el.innerText.replace(/\n+$/, '')
const dueBucket = (due) => (!due || /today/i.test(due) ? 'today' : 'upcoming')

/* ---------------- blocks ---------------- */
function TodoBlock({ items, onPatch, doc, readOnly }) {
  const navigate = useNavigate()
  const set = (i, p) => onPatch({ items: items.map((it, j) => (j === i ? { ...it, ...p } : it)) })
  const make = (idx) => {
    const next = items.map((it, i) => {
      if (!idx.includes(i) || it.task) return it
      const t = addTask({ title: it.text, bucket: dueBucket(it.due), due: it.due || 'Today', assignee: it.who || 'Rafi Hasan', source: `Doc · ${doc.title}`, href: docHref(doc), linkLabel: 'Open doc' })
      return { ...it, task: t.id }
    })
    onPatch({ items: next })
    const who = [...new Set(idx.map((i) => items[i].who || 'you'))]
    toast(`${idx.length === 1 ? 'Task' : `${idx.length} tasks`} added to My work for ${who.join(', ')}`, { label: 'Open My work', onClick: () => navigate('/home/my-work') })
  }
  const open = items.map((_, i) => i).filter((i) => !items[i].task)
  return (
    <div className="docs-todos">
      {items.map((it, i) => (
        <div key={i} className="docs-todo">
          <input type="checkbox" className="ez-checkbox" checked={!!it.done} disabled={readOnly} aria-label={`Done: ${it.text}`} onChange={(e) => set(i, { done: e.target.checked })} />
          <span className={`grow ${it.done ? 'docs-done' : ''}`} contentEditable={!readOnly} suppressContentEditableWarning
            onBlur={(e) => { const text = textOf(e.currentTarget); if (text !== it.text) set(i, { text }) }}>{it.text}</span>
          {it.who && <Avatar name={it.who} size={20} />}
          {it.due && <span className="xs muted mono">{it.due}</span>}
          {!readOnly && (it.task
            ? <button className="row xs docs-made docs-linkbtn" onClick={() => navigate('/home/my-work')}><Check size={14} strokeWidth={1.8} aria-hidden="true" />Task in My work</button>
            : <Button size="sm" variant="ghost" onClick={() => make([i])}>Create task</Button>)}
        </div>
      ))}
      {!readOnly && open.length > 1 && (
        <Button size="sm" icon={ListTodo} style={{ marginTop: 'var(--space-1-5)' }} onClick={() => make(open)}>Turn all into tasks</Button>
      )}
    </div>
  )
}

function Block({ b, toc, doc, onPatch, readOnly }) {
  const navigate = useNavigate()
  const { cards: liveCards, boards } = useBoards()
  const ed = readOnly ? {} : { contentEditable: true, suppressContentEditableWarning: true }
  const text = (k = 'text') => (readOnly ? {} : { onBlur: (e) => { const v = textOf(e.currentTarget); if (v !== b[k]) onPatch({ [k]: v }) } })
  const items = readOnly ? {} : { onBlur: (e) => { const v = [...e.currentTarget.querySelectorAll('li')].map((li) => li.textContent); if (v.join('\n') !== b.items.join('\n')) onPatch({ items: v }) } }
  const openCard = (id) => navigate(cardHref(id))
  switch (b.t) {
    case 'h2': return <h2 id={`h-${b.uid}`} className="docs-h2" {...ed} {...text()}>{b.text}</h2>
    case 'p': return <p className="docs-p" data-placeholder="Write something" {...ed} {...text()}>{b.text}</p>
    case 'ul': return <ul className="docs-list" {...ed} {...items}>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    case 'ol': return <ol className="docs-list" {...ed} {...items}>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ol>
    case 'callout': return <div className="docs-callout" {...ed} {...text()}>{b.text}</div>
    case 'code': return <pre className="docs-code"><span className="ez-overline">{b.lang}</span><code {...ed} {...text()}>{b.text}</code></pre>
    case 'table': return (
      <div className="docs-table"><table className="ez-table">
        <thead><tr>{b.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => (
          <td key={j} {...ed} onBlur={readOnly ? undefined : (e) => { const v = textOf(e.currentTarget); if (v !== c) onPatch({ rows: b.rows.map((row, x) => (x === i ? row.map((cell, y) => (y === j ? v : cell)) : row)) }) }}>{c}</td>
        ))}</tr>)}</tbody>
      </table></div>
    )
    case 'cards': {
      // Reads the board live: the board named in the block, narrowed by its filter. Falls back to the cards it was made with.
      const board = boards.find((x) => x.name === b.board || x.id === b.boardId)
      const match = (c) => {
        if (c.archived || c.space !== board.id) return false
        if (/not (resolved|done)/i.test(b.filter)) return !DONE.includes(c.status)
        if (/assigned to me/i.test(b.filter)) return c.assignee === 'Rafi Hasan'
        const label = /^label: (.+)$/i.exec(b.filter)?.[1]?.toLowerCase()
        if (label) return [c.title, ...(c.tags ?? []), ...(c.labels ?? [])].join(' ').toLowerCase().includes(label.replace(/s$/, ''))
        return true
      }
      const live = board ? liveCards.filter(match) : []
      const cards = (live.length ? live : b.cards.map((seed) => liveCards.find((c) => c.id === seed.id) ?? seed))
        .map((c) => ({ id: c.id, title: c.title, status: c.status, who: c.assignee ?? c.who ?? null }))
      const mode = b.mode ?? 'list'
      const row = (c, big) => (
        <button key={c.id} className={`docs-embed-row small ${big ? 'big' : ''}`} onClick={() => openCard(c.id)} title={`Open ${c.id}`}>
          <span className="mono muted">{c.id}</span><span className="grow truncate">{c.title}</span>
          <Chip tone={DONE.includes(c.status) ? 'ok' : c.status === 'New' ? 'warn' : 'info'}>{c.status}</Chip>
          {c.who ? <Avatar name={c.who} size={20} /> : <span className="docs-noav" />}
        </button>
      )
      return (
        <div className="docs-embed">
          <div className="docs-embed-head">
            <SquareKanban size={16} strokeWidth={1.8} aria-hidden="true" /><b className="small">{b.board}</b><span className="xs muted grow">· {b.filter}{board ? ' · live from the board' : ''}</span>
            {!readOnly && (
              <Menu align="right" trigger={<button className="docs-linkbtn xs row">{{ list: 'List', single: 'Single card', count: 'Count' }[mode]}<ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" /></button>}>
                <MenuLabel>Show as</MenuLabel>
                {[['list', 'List'], ['single', 'Single card'], ['count', 'Count']].map(([id, l]) => (
                  <MenuItem key={id} onClick={() => onPatch({ mode: id })} right={mode === id ? <Check size={16} strokeWidth={1.8} aria-hidden="true" /> : null}>{l}</MenuItem>
                ))}
              </Menu>
            )}
          </div>
          {mode === 'count'
            ? <button className="docs-embed-count" onClick={() => board && navigate(boardHref(board.id))} disabled={!board}><span className="ez-stat">{cards.length}</span><span className="small muted">{cards.length === 1 ? 'card' : 'cards'} · {b.filter.toLowerCase()}</span></button>
            : mode === 'single' ? (cards[0] ? row(cards[0], true) : <div className="small muted docs-embed-empty">No cards match.</div>)
              : cards.length ? cards.map((c) => row(c)) : <div className="small muted docs-embed-empty">No cards match.</div>}
        </div>
      )
    }
    case 'links': return (
      <div className="row wrap docs-links">
        {b.items.map((l) => {
          const Icon = l.kind === 'Contact' ? Contact : l.kind === 'Card' ? SquareKanban : l.kind === 'Incident' ? TriangleAlert : Ticket
          const id = l.label.split(' ')[0]
          const go = () => (l.kind === 'Card' ? openCard(id)
            : l.kind === 'Incident' ? navigate(incidentHref(id))
            : l.kind === 'Request' ? navigate(requestHref(id))
            : navigate(contactHref(l.label.split(' · ')[0])))
          return <button key={l.label} className="docs-link small" onClick={go} title={l.label}><Icon size={14} strokeWidth={1.8} aria-hidden="true" /><span>{l.label}</span></button>
        })}
      </div>
    )
    case 'todos': return <TodoBlock items={b.items} onPatch={onPatch} doc={doc} readOnly={readOnly} />
    case 'toc': return (
      <div className="docs-callout"><b className="small">Contents</b>{toc.map((h) => <div key={h.uid} className="small muted">{h.text}</div>)}</div>
    )
    default: return null
  }
}

function SlashLine({ onInsert }) {
  const [v, setV] = useState('')
  const q = v.startsWith('/') ? v.slice(1).toLowerCase() : null
  const opts = q == null ? [] : SLASH.filter((s) => s.label.toLowerCase().includes(q))
  const pick = (id) => { onInsert(NEW_BLOCK[id]); setV('') }
  return (
    <div className="docs-slash">
      <input className="docs-slash-input" placeholder="Type / for blocks, or write and press Enter" aria-label="Add a block" value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (opts[0]) pick(opts[0].id)
            else if (v.trim()) { onInsert({ t: 'p', text: v.trim() }); setV('') }
          }
          if (e.key === 'Escape') setV('')
        }} />
      {q != null && (
        <div className="popover docs-slash-menu">
          <div className="menu-label">Blocks</div>
          {opts.map((o) => <MenuItem key={o.id} icon={o.icon} onMouseDown={(e) => { e.preventDefault(); pick(o.id) }}>{o.label}</MenuItem>)}
          {!opts.length && <div className="ez-meta" style={{ padding: 'var(--space-1-5) var(--space-2-5)' }}>No matching blocks</div>}
        </div>
      )}
    </div>
  )
}

/* ---------------- tree ---------------- */
function Tree({ space, docs, cur, onPick, onNew, open }) {
  const [q, setQ] = useState('')
  const [closed, setClosed] = useState({})
  const roots = docs.filter((d) => !d.parent || !docs.some((x) => x.id === d.parent))
  const kids = (id) => docs.filter((d) => d.parent === id)
  const match = (d) => !q || d.title.toLowerCase().includes(q.toLowerCase())
  const visible = (d) => match(d) || kids(d.id).some(visible)
  const node = (d, depth) => {
    if (!visible(d)) return null
    const ch = kids(d.id)
    const expanded = q || !closed[d.id]
    return (
      <div key={d.id}>
        <div className={`docs-node ${cur === d.id ? 'on' : ''}`} style={{ paddingLeft: 8 + depth * 16 }}>
          {ch.length
            ? <button className="docs-caret" onClick={() => setClosed((c) => ({ ...c, [d.id]: !c[d.id] }))} aria-label={expanded ? `Collapse ${d.title}` : `Expand ${d.title}`} aria-expanded={!!expanded}><ChevronRight size={14} strokeWidth={1.8} aria-hidden="true" style={{ transform: expanded ? 'rotate(90deg)' : 'none' }} /></button>
            : <span className="docs-caret"><FileText size={14} strokeWidth={1.8} aria-hidden="true" /></span>}
          <button className="docs-node-btn truncate" aria-current={cur === d.id ? 'page' : undefined} onClick={() => onPick(d)}>{d.title}</button>
          {verifyStatus(d) && (verifyStatus(d) === 'expired'
            ? <BadgeX size={14} strokeWidth={1.8} className="bad" aria-label="Verification expired" />
            : <BadgeCheck size={14} strokeWidth={1.8} className={verifyStatus(d) === 'due' ? 'warn' : 'ok'} aria-label={STATUS_LABEL[verifyStatus(d)]} />)}
        </div>
        {expanded && ch.map((c) => node(c, depth + 1))}
      </div>
    )
  }
  const shown = roots.filter(visible)
  return (
    <aside className={`docs-tree ${open ? 'open' : ''}`}>
      <div className="docs-tree-head">
        <div className="grow"><div className="ez-overline">{space === 'templates' ? 'Templates' : 'Pages'}</div><div className="xs muted">{SPACES[space].perm}</div></div>
        <Button size="sm" variant="ghost" iconOnly icon={Plus} aria-label={space === 'templates' ? 'New template' : 'New page'} onClick={onNew} />
      </div>
      <div className="docs-tree-search"><Input icon={Search} placeholder="Search pages" aria-label="Search pages" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="docs-tree-body">
        {space === 'templates' && !q && <div className={`docs-node ${!cur ? 'on' : ''}`}><span className="docs-caret"><LayoutTemplate size={14} strokeWidth={1.8} aria-hidden="true" /></span><button className="docs-node-btn" onClick={() => onPick(null)}>All templates</button></div>}
        {shown.map((d) => node(d, 0))}
        {q && !shown.length && <div className="small muted docs-tree-empty">No pages match "{q}".</div>}
      </div>
    </aside>
  )
}

/* ---------------- rail ---------------- */
function Rail({ tab, setTab, doc, all, toc, quote, clearQuote, onOpen }) {
  const [text, setText] = useState('')
  const [reply, setReply] = useState({})
  const [ask, setAsk] = useState('')
  const [answers, setAnswers] = useState([])
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const backlinks = backlinksOf(doc, all)
  const suggestions = doc.suggestions ?? []
  const isOwner = doc.owner === 'Rafi Hasan'
  const decide = (sg, accept) => {
    const before = { blocks: doc.blocks, suggestions }
    patchDoc(doc.id, (d) => ({
      suggestions: (d.suggestions ?? []).filter((x) => x.id !== sg.id),
      ...(accept ? { edited: 'Edited just now by Rafi Hasan', blocks: d.blocks.map((b) => (b.text?.includes(sg.from) ? { ...b, text: b.text.replace(sg.from, sg.to), v: (b.v ?? 0) + 1 } : b)) } : {}),
    }))
    toastUndo(accept ? `Edit from ${sg.who} accepted` : 'Suggestion rejected', () => patchDoc(doc.id, before))
  }
  const answer = (q, fn) => runAi(() => setAnswers((a) => [{ q, ...fn() }, ...a]))
  const askAll = () => { if (!ask.trim()) return; const q = ask.trim(); answer(q, () => answerDocs(getDocs(), q, { verifiedOnly })); setAsk('') }
  const threads = doc.comments ?? []
  const setThreads = (fn) => patchDoc(doc.id, (d) => ({ comments: fn(d.comments ?? []) }))
  const resolve = (t, v) => setThreads((all) => all.map((x) => (x.id === t.id ? { ...x, resolved: v } : x)))
  const open = threads.filter((t) => !t.resolved)
  const add = () => {
    if (!text.trim()) return
    setThreads((a) => [...a, { id: Date.now(), who: 'Rafi Hasan', when: 'Just now', text: text.trim(), quote: quote || undefined, replies: [] }])
    setText(''); clearQuote()
  }
  const sendReply = (t) => {
    const v = reply[t.id]?.trim()
    if (!v) return
    setThreads((all) => all.map((x) => (x.id === t.id ? { ...x, replies: [...x.replies, { who: 'Rafi Hasan', text: v }] } : x)))
    setReply((r) => ({ ...r, [t.id]: '' }))
  }
  return (
    <aside className={`docs-rail ${tab !== 'toc' ? 'force' : ''}`}>
      <div className="vela-tabs docs-rail-tabs" role="tablist">
        {[['toc', 'Contents'], ['comments', 'Comments'], ['ai', 'Ask AI']].map(([id, l]) => (
          <button key={id} type="button" role="tab" className="vela-tab" aria-selected={tab === id} onClick={() => setTab(id)}>{l}</button>
        ))}
      </div>
      <div className="docs-rail-body">
        {tab === 'toc' && <>
          {toc.length
            ? toc.map((h) => <a key={h.uid} href={`#h-${h.uid}`} className="docs-toc small" onClick={(e) => { e.preventDefault(); document.getElementById(`h-${h.uid}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>{h.text}</a>)
            : <div className="small muted">No headings yet.</div>}
          {backlinks.length > 0 && (
            <div className="docs-backlinks">
              <div className="ez-overline">Linked from</div>
              {backlinks.map((d) => <button key={d.id} className="docs-toc small docs-linkbtn row" onClick={() => onOpen(d)}><FileText size={14} strokeWidth={1.8} aria-hidden="true" />{d.title}</button>)}
            </div>
          )}
        </>}

        {tab === 'comments' && (
          <div className="stack">
            {suggestions.map((sg) => (
              <div key={sg.id} className="docs-thread docs-suggest">
                <div className="row small"><PencilLine size={14} strokeWidth={1.8} aria-hidden="true" /><b>{sg.who}</b><span className="xs muted">suggested an edit · {sg.when}</span></div>
                <div className="small docs-diff"><del>{sg.from}</del> <ins>{sg.to}</ins></div>
                {isOwner
                  ? <div className="row" style={{ marginTop: 'var(--space-2)' }}><Button size="sm" icon={Check} onClick={() => decide(sg, true)}>Accept</Button><Button size="sm" variant="ghost" onClick={() => decide(sg, false)}>Reject</Button></div>
                  : <div className="xs muted" style={{ marginTop: 'var(--space-1-5)' }}>Waiting for {doc.owner}, the page owner.</div>}
              </div>
            ))}
            {open.map((t) => (
              <div key={t.id} className="docs-thread">
                {t.quote && <div className="docs-quote xs">{t.quote}</div>}
                <div className="row small"><Avatar name={t.who} size={24} /><b>{t.who}</b><span className="xs muted">{t.when}</span></div>
                <div className="small" style={{ marginTop: 'var(--space-1)' }}>{t.text}</div>
                {t.assigned && <div className="xs muted" style={{ marginTop: 'var(--space-1-5)' }}>Assigned to {t.assigned === 'Rafi Hasan' ? 'you' : t.assigned}</div>}
                {t.replies.map((r, i) => <div key={i} className="docs-reply small"><b>{r.who}</b> {r.text}</div>)}
                <div className="row" style={{ marginTop: 'var(--space-2)' }}>
                  <Input placeholder="Reply" aria-label="Reply" value={reply[t.id] ?? ''} onChange={(e) => setReply((r) => ({ ...r, [t.id]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && sendReply(t)} />
                  <Button size="sm" variant="ghost" icon={Check} onClick={() => { resolve(t, true); toastUndo('Comment resolved', () => resolve(t, false)) }}>Resolve</Button>
                </div>
              </div>
            ))}
            {!open.length && <div className="small muted">No open comments.</div>}
            {quote && <div className="docs-quote xs row between">“{quote.slice(0, 120)}”<button className="docs-linkbtn" onClick={clearQuote} aria-label="Remove quote">Remove</button></div>}
            <Textarea placeholder={quote ? 'Comment on the selected text' : 'Add a comment'} aria-label="Comment" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 60 }} />
            <Button size="sm" style={{ alignSelf: 'flex-end' }} disabled={!text.trim()} onClick={add}>Comment</Button>
          </div>
        )}

        {tab === 'ai' && (
          <div className="stack">
            <div className="row wrap" style={{ gap: 'var(--space-1-5)' }}>
              <Button size="sm" icon={Sparkles} onClick={() => answer('Summarize this page', () => ({ text: summarize(doc), sources: [doc] }))}>Summarize</Button>
              <Button size="sm" icon={ListChecks} onClick={() => answer('Find action items', () => ({ text: actionItems(doc), sources: [doc] }))}>Action items</Button>
            </div>
            <Textarea placeholder="Ask anything across all team docs" aria-label="Question for Ask AI" value={ask} onChange={(e) => setAsk(e.target.value)} style={{ minHeight: 60 }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); askAll() } }} />
            <div className="row between">
              <span className="row xs muted" style={{ gap: 'var(--space-1-5)' }}><Switch on={verifiedOnly} onChange={setVerifiedOnly} label="Only verified pages" />Only verified pages</span>
              <Button size="sm" variant="primary" icon={Send} disabled={!ask.trim()} onClick={askAll}>Ask</Button>
            </div>
            <AiSource />
            {answers.map((a, i) => (
              <div key={answers.length - i} className="docs-answer">
                <div className="xs muted">{a.q}</div>
                <div className="small docs-answer-text" style={{ marginTop: 'var(--space-1)' }}>{a.text}</div>
                {a.sources.length > 0 && (
                  <div className="row wrap" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-1)' }}>
                    {a.sources.map((d) => {
                      const st = verifyStatus(d)
                      return (
                        <button key={d.id} className="docs-src xs" onClick={() => onOpen(d)} title={st ? STATUS_LABEL[st] : 'Not verified'}>
                          {st === 'expired' ? <BadgeX size={12} strokeWidth={1.8} aria-hidden="true" className="bad" /> : st ? <BadgeCheck size={12} strokeWidth={1.8} aria-hidden="true" className={st === 'due' ? 'warn' : 'ok'} /> : <FileText size={12} strokeWidth={1.8} aria-hidden="true" />}
                          {d.title}{st && st !== 'verified' ? ` · ${STATUS_LABEL[st].toLowerCase()}` : ''}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}

/* ---------------- doc view ---------------- */
function DocView({ doc, all, onPick, onUseTemplate, onTree }) {
  const navigate = useNavigate()
  const { boards } = useBoards()
  const isTemplate = doc.space === 'templates'
  const [rail, setRail] = useState('toc')
  const [history, setHistory] = useState(false)
  const [kb, setKb] = useState(false)
  const [kbForm, setKbForm] = useState({ title: doc.title, category: doc.space === 'engineering' ? 'Developers' : 'Billing', product: 'Acme Pay' })
  const [cardForm, setCardForm] = useState(null) // { title, board, type, rows? }
  const [quote, setQuote] = useState('')
  const [verify, setVerify] = useState(null) // chosen expiry while the Verify dialog is open
  const [suggest, setSuggest] = useState(null) // { from, to }
  const [pop, setPop] = useState(null) // selection popover { x, y }
  const sel = useRef('')
  const snapped = useRef(false)
  const toc = doc.blocks.filter((b) => b.t === 'h2')
  const crumbs = []
  for (let p = doc.parent; p; p = all.find((d) => d.id === p)?.parent) { const c = all.find((d) => d.id === p); if (!c) break; crumbs.unshift(c) }
  const PermIcon = PERM_ICON[doc.perm ?? 'team']
  const article = doc.kb && findArticle(doc.kb)

  // The first edit on this visit keeps the previous version in history, so it can be restored.
  const edit = (fn) => {
    if (!snapped.current) {
      snapped.current = true
      patchDoc(doc.id, (d) => ({ history: [{ who: 'Rafi Hasan', when: 'Today 10:40', what: 'Before your edits', title: d.title, blocks: d.blocks }, ...(d.history ?? [])] }))
    }
    patchDoc(doc.id, (d) => ({ edited: 'Edited just now by Rafi Hasan', ...fn(d) }))
  }
  const patchB = (u) => (p) => edit((d) => ({ blocks: d.blocks.map((b) => (b.uid === u ? { ...b, ...p, v: (b.v ?? 0) + 1 } : b)) }))
  const move = (i, n) => edit((d) => { const blocks = [...d.blocks]; [blocks[i], blocks[i + n]] = [blocks[i + n], blocks[i]]; return { blocks } })
  const del = (b) => { const before = getBlocks(); edit((d) => ({ blocks: d.blocks.filter((x) => x.uid !== b.uid) })); toastUndo('Block deleted', () => patchDoc(doc.id, { blocks: before })) }
  const getBlocks = () => docsStore.get().find((d) => d.id === doc.id)?.blocks ?? doc.blocks
  const insert = (b) => edit((d) => ({ blocks: [...d.blocks, { ...b, uid: uid() }] }))

  const grabSel = () => { sel.current = window.getSelection()?.toString().trim() ?? '' }
  const defaultBoard = doc.space === 'support' ? 'billing-board' : 'web-app'
  const startCards = () => {
    if (!sel.current) return toast('Select some text in the page first, then create a card from it')
    setPop(null); setCardForm({ title: sel.current.split('\n')[0].slice(0, 120), board: defaultBoard, type: doc.space === 'support' ? 'Support issue' : 'Bug' })
  }
  // A table becomes one card per row (title from the first column).
  const startRowCards = (b) => setCardForm({ rows: b.rows.map((r) => r[0]).filter((t) => t?.trim()), board: defaultBoard, type: 'Feature', title: '' })
  const makeCard = () => {
    const titles = cardForm.rows ?? [cardForm.title.trim()]
    const ids = titles.map((t) => addCard(cardForm.board, undefined, t, { type: cardForm.type, description: `From the doc "${doc.title}".`, docs: [doc.title] }))
    insert({ t: 'links', items: ids.map((id, i) => ({ kind: 'Card', label: `${id} · ${titles[i]}` })) })
    setCardForm(null)
    toast(ids.length === 1 ? `Card ${ids[0]} created and linked in this page` : `${ids.length} cards created and linked in this page`, { label: ids.length === 1 ? 'Open card' : 'Open board', onClick: () => navigate(ids.length === 1 ? cardHref(ids[0]) : boardHref(cardForm.board)) })
  }
  // Selecting text in the page shows a small toolbar (Confluence): comment, suggest an edit, create a card.
  const onSelect = (e) => {
    const s2 = window.getSelection(), text = s2?.toString().trim()
    if (!text || !s2.rangeCount || !e.currentTarget.contains(s2.anchorNode)) return setPop(null)
    const r = s2.getRangeAt(0).getBoundingClientRect()
    sel.current = text
    setPop({ x: Math.max(8, Math.min(window.innerWidth - 300, r.left + r.width / 2 - 140)), y: Math.max(8, r.top - 44) })
  }
  const startComment = () => { if (!sel.current) return toast('Select some text in the page first'); setPop(null); setQuote(sel.current); setRail('comments') }
  const startSuggest = () => { if (!sel.current) return toast('Select some text in the page first'); setPop(null); setSuggest({ from: sel.current, to: sel.current }) }
  const sendSuggest = () => {
    const sg = { id: `s${Date.now()}`, who: 'Rafi Hasan', when: 'Just now', from: suggest.from, to: suggest.to.trim() }
    patchDoc(doc.id, (d) => ({ suggestions: [...(d.suggestions ?? []), sg] }))
    setSuggest(null); setRail('comments')
    toast(doc.owner === 'Rafi Hasan' ? 'Suggestion added. Accept it from Comments.' : `Suggestion sent to ${doc.owner}`)
  }
  const st = verifyStatus(doc)
  const EXPIRY = [['7', 'For 1 week'], ['30', 'For 30 days'], ['90', 'For 90 days'], ['forever', 'Indefinitely']]
  const saveVerify = () => {
    const before = doc.wiki
    const until = verify === 'forever' ? null : dayLabel(new Date(2026, 10, 17 + Number(verify)))
    patchDoc(doc.id, { wiki: { review: until ?? '', forever: !until, by: 'Rafi Hasan' } })
    setVerify(null)
    toastUndo(until ? `Verified until ${until}` : 'Verified', () => patchDoc(doc.id, { wiki: before }))
  }
  const unverify = () => { const before = doc.wiki; patchDoc(doc.id, { wiki: undefined }); toastUndo('Verification removed', () => patchDoc(doc.id, { wiki: before })) }
  const publish = () => {
    const body = doc.blocks.flatMap((b) => (['p', 'callout', 'h2'].includes(b.t) ? [b.text] : ['ul', 'ol'].includes(b.t) ? b.items : [])).filter(Boolean)
    const fields = { title: kbForm.title.trim(), category: kbForm.category, product: kbForm.product, body }
    let id = article?.id
    if (article) patchArticle(article.id, fields)
    else { id = addArticle({ ...fields, status: 'Draft' }).id; patchDoc(doc.id, { kb: id }) }
    setKb(false)
    toast(`"${fields.title}" ${article ? 'updated' : 'saved as a draft'} in the help center`, { label: 'Open article', onClick: () => navigate(articleHref(id)) })
  }
  const duplicate = () => {
    const d = addDoc({ title: `${doc.title} (copy)`, space: doc.space, parent: doc.parent, blocks: strip(doc.blocks), perm: doc.perm })
    navigate(docHref(d)); toast(`"${d.title}" created`)
  }
  const remove = () => {
    const before = docsStore.get()
    const parent = all.find((d) => d.id === doc.parent)
    removeDoc(doc.id)
    navigate(parent ? docHref(parent) : `/docs/${doc.space}`)
    toastUndo(`"${doc.title}" deleted`, () => restoreDocs(before))
  }
  const restore = (v) => {
    const before = { title: doc.title, blocks: doc.blocks }
    patchDoc(doc.id, { title: v.title, blocks: v.blocks.map((b) => ({ ...b, v: (b.v ?? 0) + 1 })), edited: 'Restored just now by Rafi Hasan' })
    setHistory(false); toastUndo(`Restored the version from ${v.when}`, () => patchDoc(doc.id, before))
  }
  const versions = [...(doc.history ?? []), ...(doc.versions ? VERSIONS.slice(1) : [])]

  return (
    <div className="docs-main">
      <div className="docs-bar">
        <Button size="sm" variant="ghost" iconOnly icon={PanelLeft} aria-label="Show pages" className="docs-narrow-only" onClick={onTree} />
        <div className="row small grow docs-crumbs" style={{ minWidth: 0 }}>
          {crumbs.map((c) => <span key={c.id} className="row docs-crumbs docs-hide-sm"><button onClick={() => onPick(c)}>{c.title}</button><ChevronRight size={14} strokeWidth={1.8} aria-hidden="true" /></span>)}
          <span className="truncate docs-crumb-cur">{doc.title}</span>
        </div>
        {isTemplate ? (
          <Button size="sm" variant="primary" icon={LayoutTemplate} onClick={() => onUseTemplate(doc)}>Use template</Button>
        ) : (
          <>
            {doc.editors?.length > 0 && <span className="row xs muted docs-hide-sm"><AvatarStack names={doc.editors} size={24} />editing</span>}
            <Menu align="right" width={220} trigger={<Button size="sm" icon={PermIcon}><span className="docs-hide-xs">{PERMS.find((p) => p.id === (doc.perm ?? 'team')).label}</span></Button>}>
              <MenuLabel>Who can see this page</MenuLabel>
              {PERMS.map((p) => (
                <MenuItem key={p.id} icon={PERM_ICON[p.id]} onClick={() => patchDoc(doc.id, { perm: p.id })} right={doc.perm === p.id ? <Check size={16} strokeWidth={1.8} aria-hidden="true" /> : <span className="xs muted">{p.hint}</span>}>{p.label}</MenuItem>
              ))}
            </Menu>
            <Button size="sm" variant="ghost" iconOnly icon={Sparkles} aria-label="Ask AI" onClick={() => setRail(rail === 'ai' ? 'toc' : 'ai')} />
            <Button size="sm" variant="ghost" iconOnly icon={MessageSquare} aria-label="Comments" onClick={() => setRail(rail === 'comments' ? 'toc' : 'comments')} />
          </>
        )}
        <span onMouseDownCapture={grabSel}>
          <Menu align="right" width={240} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More" />}>
            {!isTemplate && <>
              <MenuItem icon={BadgeCheck} onClick={() => setVerify('30')}>{st ? 'Re-verify page' : 'Verify page'}</MenuItem>
              {st && <MenuItem icon={BadgeX} onClick={unverify}>Remove verification</MenuItem>}
              <MenuSep />
              <MenuItem icon={MessageSquareQuote} onClick={startComment}>Comment on selected text</MenuItem>
              <MenuItem icon={PencilLine} onClick={startSuggest}>Suggest an edit to selected text</MenuItem>
              <MenuItem icon={SquareKanban} onClick={startCards}>Create card from selected text</MenuItem>
              <MenuItem icon={Upload} onClick={() => { setKbForm({ title: article?.title ?? doc.title, category: article?.category ?? kbForm.category, product: article?.product ?? kbForm.product }); setKb(true) }}>{article ? 'Update knowledge base copy' : 'Publish a copy to the knowledge base'}</MenuItem>
              <MenuSep />
            </>}
            <MenuItem icon={History} onClick={() => setHistory(true)}>Version history</MenuItem>
            <MenuItem icon={Copy} onClick={duplicate}>Duplicate</MenuItem>
            <MenuItem icon={Printer} onClick={() => window.print()}>Print or save as PDF</MenuItem>
            <MenuSep />
            <MenuItem icon={Trash2} danger onClick={remove}>{isTemplate ? 'Delete template' : 'Delete page'}</MenuItem>
          </Menu>
        </span>
      </div>

      <div className="docs-scroll" onScroll={() => pop && setPop(null)}>
        <article className="docs-page" onMouseUp={isTemplate ? undefined : onSelect} onKeyUp={isTemplate ? undefined : (e) => e.shiftKey && onSelect(e)}>
          {isTemplate && <div className="docs-callout" style={{ marginBottom: 'var(--space-4)' }}>Template. Edits here change the template for everyone; use it to start a page in Support or Engineering.</div>}
          <h1 key={`t-${doc.title}`} className="docs-title" contentEditable suppressContentEditableWarning aria-label="Page title"
            onBlur={(e) => { const v = textOf(e.currentTarget).trim(); if (v && v !== doc.title) edit(() => ({ title: v })); else e.currentTarget.textContent = doc.title }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}>{doc.title}</h1>
          {!isTemplate && (
            <div className="row wrap small muted docs-meta">
              <span className="row" style={{ gap: 'var(--space-1-5)' }}><Avatar name={doc.owner} size={24} />Owner {doc.owner}</span>
              {st && <Chip tone={TONE[st]}>{st === 'expired' ? <BadgeX size={12} strokeWidth={1.8} aria-hidden="true" /> : <BadgeCheck size={12} strokeWidth={1.8} aria-hidden="true" />}{statusText(doc)}</Chip>}
              {st && st !== 'verified' && doc.owner === 'Rafi Hasan' && <Button size="sm" variant="link" onClick={() => setVerify('30')}>Verify again</Button>}
              {article && <Button size="sm" variant="link" icon={Globe} onClick={() => navigate(articleHref(article.id))}>{article.status === 'Draft' ? 'Draft in help center' : 'In help center'}</Button>}
              <span className="muted">{doc.edited}</span>
            </div>
          )}
          {doc.blocks.map((b, i) => (
            <div key={`${b.uid}-${b.v ?? 0}`} className="docs-block">
              <Block b={b} toc={toc} doc={doc} onPatch={patchB(b.uid)} />
              <div className="docs-block-tools">
                {b.t === 'table' && !isTemplate && <Button size="sm" variant="ghost" iconOnly icon={SquareKanban} aria-label="Create a card from each row" onClick={() => startRowCards(b)} />}
                <Button size="sm" variant="ghost" iconOnly icon={ArrowUp} aria-label="Move block up" disabled={i === 0} onClick={() => move(i, -1)} />
                <Button size="sm" variant="ghost" iconOnly icon={ArrowDown} aria-label="Move block down" disabled={i === doc.blocks.length - 1} onClick={() => move(i, 1)} />
                <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Delete block" onClick={() => del(b)} />
              </div>
            </div>
          ))}
          <SlashLine onInsert={insert} />
        </article>
        {!isTemplate && <Rail key={doc.id} tab={rail} setTab={setRail} doc={doc} all={all} toc={toc} quote={quote} clearQuote={() => setQuote('')} onOpen={onPick} />}
      </div>
      {pop && (
        <div className="docs-selpop" style={{ left: pop.x, top: pop.y }} role="toolbar" aria-label="Selected text" onMouseDown={(e) => e.preventDefault()}>
          <Button size="sm" variant="ghost" icon={MessageSquareQuote} onClick={startComment}>Comment</Button>
          <Button size="sm" variant="ghost" icon={PencilLine} onClick={startSuggest}>Suggest edit</Button>
          <Button size="sm" variant="ghost" icon={SquareKanban} onClick={startCards}>Create card</Button>
        </div>
      )}

      <Modal open={!!verify} onClose={() => setVerify(null)} title="Verify page" width={440}
        footer={<><Button onClick={() => setVerify(null)}>Cancel</Button><Button variant="primary" onClick={saveVerify}>Verify page</Button></>}>
        <div className="stack">
          <p className="small muted">Verified pages get a check mark in the page tree and in Ask AI answers, and rank first.</p>
          <Field label="Verified">
            <select className="select" value={verify ?? '30'} onChange={(e) => setVerify(e.target.value)}>{EXPIRY.map(([id, l]) => <option key={id} value={id}>{l}{id !== 'forever' ? ` (until ${dayLabel(new Date(2026, 10, 17 + Number(id)))})` : ''}</option>)}</select>
          </Field>
          {verify !== 'forever' && <div className="xs muted">Three days before it expires, the page shows "Review due" so {doc.owner === 'Rafi Hasan' ? 'you' : doc.owner} can check it again.</div>}
        </div>
      </Modal>

      <Modal open={!!suggest} onClose={() => setSuggest(null)} title="Suggest an edit" width={480}
        footer={<><Button onClick={() => setSuggest(null)}>Cancel</Button><Button variant="primary" disabled={!suggest?.to.trim() || suggest?.to.trim() === suggest?.from} onClick={sendSuggest}>Send suggestion</Button></>}>
        {suggest && (
          <div className="stack">
            <div className="docs-quote xs">{suggest.from}</div>
            <Field label="Change it to"><Textarea autoFocus rows={3} value={suggest.to} onChange={(e) => setSuggest({ ...suggest, to: e.target.value })} /></Field>
            <div className="xs muted">{doc.owner === 'Rafi Hasan' ? 'You own this page, so you can accept it from Comments.' : `${doc.owner} owns this page and decides.`}</div>
          </div>
        )}
      </Modal>

      <Modal open={history} onClose={() => setHistory(false)} title="Version history">
        <div className="stack sm">
          <div className="row small docs-version"><Avatar name={doc.owner} size={24} /><div className="grow"><b>Current version</b><div className="xs muted">{doc.edited}</div></div></div>
          {versions.map((v, i) => (
            <div key={i} className="row small docs-version">
              <Avatar name={v.who} size={24} />
              <div className="grow"><b>{v.what}</b><div className="xs muted">{v.who} · {v.when}</div></div>
              {v.blocks && <Button size="sm" onClick={() => restore(v)}>Restore</Button>}
            </div>
          ))}
          {!versions.length && <div className="small muted">Earlier versions show here once the page is edited.</div>}
        </div>
      </Modal>

      <Modal open={kb} onClose={() => setKb(false)} title={article ? 'Update the knowledge base copy' : 'Publish a copy to the knowledge base'}
        footer={<><Button onClick={() => setKb(false)}>Cancel</Button><Button variant="primary" disabled={!kbForm.title.trim()} onClick={publish}>{article ? 'Update copy' : 'Save as draft article'}</Button></>}>
        <div className="stack">
          <p className="small muted">The copy is saved as a draft in the help center, so you can review it before it goes live. Comments, embedded cards and linked requests are left out. This page stays team-only.</p>
          <Field label="Article title"><Input value={kbForm.title} onChange={(e) => setKbForm((f) => ({ ...f, title: e.target.value }))} /></Field>
          <div className="grid g2">
            <Field label="Category"><Select value={kbForm.category} onChange={(e) => setKbForm((f) => ({ ...f, category: e.target.value }))} options={['Getting started', 'Data & import', 'Security', 'Reports', 'Billing', 'Payouts', 'Developers']} /></Field>
            <Field label="Product"><Select value={kbForm.product} onChange={(e) => setKbForm((f) => ({ ...f, product: e.target.value }))} options={['Acme Pay', 'Acme CRM', 'Acme Store']} /></Field>
          </div>
        </div>
      </Modal>

      <Modal open={!!cardForm} onClose={() => setCardForm(null)} title={cardForm?.rows ? 'Create cards from table rows' : 'Create card from selected text'} width={460}
        footer={<><Button onClick={() => setCardForm(null)}>Cancel</Button><Button variant="primary" disabled={cardForm?.rows ? !cardForm.rows.length : !cardForm?.title.trim()} onClick={makeCard}>{cardForm?.rows ? `Create ${cardForm.rows.length} cards` : 'Create card'}</Button></>}>
        {cardForm && (
          <div className="stack">
            {cardForm.rows
              ? <Field label="One card per row"><ul className="docs-list small">{cardForm.rows.map((t) => <li key={t}>{t}</li>)}</ul></Field>
              : <Field label="Card title"><Input autoFocus value={cardForm.title} onChange={(e) => setCardForm({ ...cardForm, title: e.target.value })} /></Field>}
            <Field label="Type"><Select options={Object.keys(TYPES)} value={cardForm.type} onChange={(e) => setCardForm({ ...cardForm, type: e.target.value })} /></Field>
            <Field label="Board">
              <select className="select" value={cardForm.board} onChange={(e) => setCardForm({ ...cardForm, board: e.target.value })}>{boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
            </Field>
            <div className="xs muted">{cardForm.rows ? 'Links to the cards are' : 'A link to the card is'} added at the end of this page.</div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function TemplateGallery({ templates, onPick, onNew, onTree }) {
  return (
    <div className="docs-main">
      <div className="docs-bar">
        <Button size="sm" variant="ghost" iconOnly icon={PanelLeft} aria-label="Show pages" className="docs-narrow-only" onClick={onTree} />
        <b className="ez-section-title grow">All templates</b><Button size="sm" variant="primary" icon={Plus} onClick={onNew}>New template</Button>
      </div>
      <div className="docs-scroll"><div className="docs-gallery">
        <p className="small muted" style={{ gridColumn: '1 / -1' }}>Shared with the whole org. Pick one to preview or edit it, then use it to start a page.</p>
        {templates.map((t) => (
          <button key={t.id} className="docs-tpl" onClick={() => onPick(t)}>
            <span className="docs-tpl-ic"><LayoutTemplate size={16} strokeWidth={1.8} aria-hidden="true" /></span>
            <b>{t.title}</b>
            <span className="small muted">{t.desc || 'Custom template'}</span>
          </button>
        ))}
        {!templates.length && <div style={{ gridColumn: '1 / -1' }}><Empty icon={LayoutTemplate} title="No templates" action={<Button size="sm" icon={Plus} onClick={onNew}>New template</Button>}>Templates give new pages a starting structure.</Empty></div>}
      </div></div>
    </div>
  )
}

export default function Page({ page }) {
  const space = SPACES[page] ? page : 'support'
  return <DocsSpace key={space} space={space} />
}

const DEFAULT_PAGE = { support: 'refund-runbook', engineering: 'queue-backlog' }

function DocsSpace({ space }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const allDocs = useDocs()
  const docs = allDocs.filter((d) => d.space === space)
  const want = params.get('doc') || params.get('template')
  const target = want && (findDoc(want) ?? allDocs.find((d) => d.space === 'templates' && d.title.toLowerCase() === want.toLowerCase()))
  const [newOpen, setNewOpen] = useState(null) // { from, space, parent }
  const [title, setTitle] = useState('')
  const [tree, setTree] = useState(false)
  // ?doc= in another space: switch to that space.
  if (target && target.space !== space) return <Navigate to={docHref(target)} replace />
  const doc = target ?? (space === 'templates' ? null : docs.find((d) => d.slug === DEFAULT_PAGE[space]) ?? docs.find((d) => !d.parent))
  const pick = (d) => { setTree(false); navigate(d ? docHref(d) : `/docs/${space}`) }
  const startNew = (from = 'Blank', where = space === 'templates' ? 'support' : space, parent = null) => { setTitle(''); setNewOpen({ from, space: where, parent }) }
  const templates = allDocs.filter((d) => d.space === 'templates')

  const create = () => {
    const tpl = templates.find((t) => t.title === newOpen.from)
    const d = addDoc({ title, space: newOpen.space, parent: newOpen.parent, blocks: tpl ? strip(tpl.blocks) : [{ t: 'p', text: '' }] })
    setNewOpen(null); navigate(docHref(d))
    toast(`"${d.title}" created in ${SPACES[d.space].name}${tpl ? ` from the ${tpl.title} template` : ''}`)
  }
  const newTemplate = () => {
    const d = addDoc({ title: 'Untitled template', space: 'templates', desc: '', blocks: [{ t: 'h2', text: 'Section' }, { t: 'p', text: 'What goes here.' }] })
    navigate(docHref(d))
  }

  return (
    <div className="docs-root">
      <Tree space={space} docs={docs} cur={doc?.id} onPick={pick} open={tree} onNew={() => (space === 'templates' ? newTemplate() : startNew())} />
      {tree && <button className="docs-tree-scrim" aria-label="Close pages" onClick={() => setTree(false)} />}
      {space === 'templates' && !doc
        ? <TemplateGallery templates={templates} onPick={pick} onNew={newTemplate} onTree={() => setTree(true)} />
        : doc && <DocView key={doc.id} doc={doc} all={allDocs} onPick={pick} onTree={() => setTree(true)} onUseTemplate={(t) => startNew(t.title, 'support')} />}
      {!doc && space !== 'templates' && <div className="docs-main"><Empty icon={FileText} title="No pages yet" action={<Button size="sm" icon={Plus} onClick={() => startNew()}>New page</Button>}>Pages you add to {SPACES[space].name} show up here.</Empty></div>}

      <Modal open={!!newOpen} onClose={() => setNewOpen(null)} title="New page"
        footer={<><Button onClick={() => setNewOpen(null)}>Cancel</Button><Button variant="primary" onClick={create}>Create page</Button></>}>
        {newOpen && (
          <div className="stack">
            <Field label="Title"><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Untitled" onKeyDown={(e) => e.key === 'Enter' && create()} /></Field>
            <Field label="Start from"><Select value={newOpen.from} onChange={(e) => setNewOpen({ ...newOpen, from: e.target.value })} options={['Blank', ...templates.map((t) => t.title)]} /></Field>
            <div className="grid g2">
              <Field label="Space">
                <select className="select" value={newOpen.space} onChange={(e) => setNewOpen({ ...newOpen, space: e.target.value, parent: null })}>
                  {['support', 'engineering'].map((s) => <option key={s} value={s}>{SPACES[s].name}</option>)}
                </select>
              </Field>
              <Field label="Inside">
                <select className="select" value={newOpen.parent ?? ''} onChange={(e) => setNewOpen({ ...newOpen, parent: e.target.value || null })}>
                  <option value="">Top level</option>
                  {allDocs.filter((d) => d.space === newOpen.space).map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              </Field>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
