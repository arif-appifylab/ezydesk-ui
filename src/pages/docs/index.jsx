import './docs.css'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast, cardHref, requestHref } from '../projects/toast'
import {
  Search, Plus, ChevronRight, FileText, MessageSquare, History, MoreHorizontal, Sparkles, Lock,
  Users, Building2, Globe, BadgeCheck, Upload, Copy, Download, SquareKanban, Ticket, Contact,
  Heading2, Table2, Code2, List, ListChecks, Quote, Link2, Check, LayoutTemplate, Send, TriangleAlert,
} from 'lucide-react'
import {
  Button, Chip, Tag, Avatar, AvatarStack, Menu, MenuItem, MenuLabel, Modal, Input, Textarea, Field, Select,
} from '../../components/ui'
import { SPACES, DOCS, TEMPLATES, PERMS, VERSIONS } from './data'

const PERM_ICON = { private: Lock, team: Users, dept: Building2, org: Globe }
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
  links: { t: 'links', items: [{ kind: 'Request', label: '#1028 · API rate limit errors on /payments · Sam Patel' }] },
  toc: { t: 'toc' },
}

/* ---------------- blocks ---------------- */
function TodoBlock({ items, notify }) {
  const [made, setMade] = useState({})
  const make = (idx) => {
    setMade((m) => ({ ...m, ...Object.fromEntries(idx.map((i) => [i, true])) }))
    const who = [...new Set(idx.map((i) => items[i].who ?? 'you'))]
    notify(`${idx.length === 1 ? 'Task' : `${idx.length} tasks`} created in My Work for ${who.join(', ')}`)
  }
  const all = items.every((_, i) => made[i])
  return (
    <div className="docs-todos">
      {items.map((it, i) => (
        <div key={i} className="docs-todo">
          <span className="check" />
          <span className="grow" contentEditable suppressContentEditableWarning>{it.text}</span>
          {it.who && <Avatar name={it.who} size={20} />}
          {it.due && <span className="xs muted mono">{it.due}</span>}
          {made[i]
            ? <span className="row xs docs-made"><Check size={14} strokeWidth={1.8} />Task created</span>
            : <Button size="sm" variant="ghost" onClick={() => make([i])}>Create task</Button>}
        </div>
      ))}
      {!all && items.length > 1 && (
        <Button size="sm" icon={Sparkles} style={{ marginTop: 'var(--space-1-5)' }} onClick={() => make(items.map((_, i) => i).filter((i) => !made[i]))}>Turn all into tasks</Button>
      )}
    </div>
  )
}

const LINK_TO = { Request: '/tickets/all-open', Contact: '/crm/contacts', Incident: '/incidents/active', Card: null }
function Block({ b, toc, notify }) {
  const navigate = useNavigate()
  const ed = { contentEditable: true, suppressContentEditableWarning: true }
  const openCard = (id) => navigate(cardHref(id))
  switch (b.t) {
    case 'h2': return <h2 id={b.text} className="docs-h2" {...ed}>{b.text}</h2>
    case 'p': return <p className="docs-p" {...ed}>{b.text}</p>
    case 'ul': return <ul className="docs-list" {...ed}>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    case 'ol': return <ol className="docs-list" {...ed}>{b.items.map((x, i) => <li key={i}>{x}</li>)}</ol>
    case 'callout': return <div className="docs-callout" {...ed}>{b.text}</div>
    case 'code': return <pre className="docs-code"><span className="ez-overline">{b.lang}</span><code {...ed}>{b.text}</code></pre>
    case 'table': return (
      <div className="docs-table"><table className="ez-table">
        <thead><tr>{b.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} {...ed}>{c}</td>)}</tr>)}</tbody>
      </table></div>
    )
    case 'cards': return (
      <div className="docs-embed">
        <div className="docs-embed-head"><SquareKanban size={16} strokeWidth={1.8} /><b className="small">{b.board}</b><span className="xs muted">· {b.filter} · live</span></div>
        {b.cards.map((c) => (
          <div key={c.id} className="docs-embed-row small clickable" onClick={() => openCard(c.id)} title={`Open ${c.id}`}>
            <span className="mono muted">{c.id}</span><span className="grow truncate">{c.title}</span>
            <Chip tone={c.status === 'Done' || c.status === 'Deployed' ? 'ok' : c.status === 'New' ? 'warn' : 'info'}>{c.status}</Chip>
            {c.who ? <Avatar name={c.who} size={20} /> : <span className="docs-noav" />}
          </div>
        ))}
      </div>
    )
    case 'links': return (
      <div className="row wrap docs-links">
        {b.items.map((l) => {
          const Icon = l.kind === 'Contact' ? Contact : l.kind === 'Card' ? SquareKanban : l.kind === 'Incident' ? TriangleAlert : Ticket
          const go = () => (l.kind === 'Card' ? openCard(l.label.split(' ')[0])
            : l.kind === 'Incident' ? navigate(l.label.startsWith('INC-263') ? '/incidents/active' : '/incidents/history')
            : l.kind === 'Request' ? navigate(requestHref(l.label.split(' ')[0]))
            : l.kind === 'Contact' ? navigate(`/crm/contacts?q=${encodeURIComponent(l.label.split(' · ')[0])}`)
            : navigate(LINK_TO[l.kind]))
          return <button key={l.label} className="docs-link small" onClick={go} title={l.label}><Icon size={14} strokeWidth={1.8} /><span>{l.label}</span></button>
        })}
      </div>
    )
    case 'todos': return <TodoBlock items={b.items} notify={notify} />
    case 'toc': return (
      <div className="docs-callout"><b className="small">Contents</b>{toc.map((h) => <div key={h} className="small muted">{h}</div>)}</div>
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
      <input className="docs-slash-input" placeholder="Type / for commands" value={v}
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
function Tree({ space, docs, cur, onPick, onNew }) {
  const [q, setQ] = useState('')
  const [closed, setClosed] = useState({})
  const roots = docs.filter((d) => !d.parent)
  const kids = (id) => docs.filter((d) => d.parent === id)
  const match = (d) => !q || d.title.toLowerCase().includes(q.toLowerCase())
  const node = (d, depth) => {
    const ch = kids(d.id)
    const show = match(d) || ch.some(match)
    if (!show) return null
    const open = q || !closed[d.id]
    return (
      <div key={d.id}>
        <div className={`docs-node ${cur === d.id ? 'on' : ''}`} style={{ paddingLeft: 8 + depth * 16 }} onClick={() => onPick(d.id)}>
          {ch.length
            ? <button className="docs-caret" onClick={(e) => { e.stopPropagation(); setClosed((c) => ({ ...c, [d.id]: !c[d.id] })) }} aria-label={open ? `Collapse ${d.title}` : `Expand ${d.title}`} aria-expanded={!!open}><ChevronRight size={14} strokeWidth={1.8} style={{ transform: open ? 'rotate(90deg)' : 'none' }} /></button>
            : <span className="docs-caret"><FileText size={14} strokeWidth={1.8} /></span>}
          <span className="truncate grow">{d.title}</span>
          {d.wiki && <BadgeCheck size={14} strokeWidth={1.8} className={d.wiki.due ? 'warn' : 'ok'} aria-label={d.wiki.due ? 'Review due' : 'Verified'} />}
        </div>
        {open && ch.map((c) => node(c, depth + 1))}
      </div>
    )
  }
  return (
    <aside className="docs-tree">
      <div className="docs-tree-head">
        <div className="grow"><div className="ez-overline">Pages</div><div className="xs muted">{SPACES[space].perm}</div></div>
        <Button size="sm" variant="ghost" iconOnly icon={Plus} aria-label="New page" onClick={onNew} />
      </div>
      <div className="docs-tree-search"><Input icon={Search} placeholder="Search docs" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="docs-tree-body">
        {roots.map((d) => node(d, 0))}
      </div>
    </aside>
  )
}

/* ---------------- rail ---------------- */
function Rail({ tab, setTab, doc, toc }) {
  const [threads, setThreads] = useState(doc.comments ?? [])
  const [resolved, setResolved] = useState([])
  const [text, setText] = useState('')
  const [ask, setAsk] = useState('')
  const [answer, setAnswer] = useState(null)
  return (
    <aside className={`docs-rail ${tab !== 'toc' ? 'force' : ''}`}>
      <div className="vela-tabs docs-rail-tabs" role="tablist">
        {[['toc', 'Contents'], ['comments', 'Comments'], ['ai', 'Ask AI']].map(([id, l]) => (
          <button key={id} type="button" role="tab" className="vela-tab" aria-selected={tab === id} onClick={() => setTab(id)}>{l}</button>
        ))}
      </div>
      <div className="docs-rail-body">
        {tab === 'toc' && (toc.length
          ? toc.map((h) => <a key={h} href={`#${h}`} className="docs-toc small" onClick={(e) => { e.preventDefault(); document.getElementById(h)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>{h}</a>)
          : <div className="small muted">No headings yet.</div>)}

        {tab === 'comments' && (
          <div className="stack">
            {threads.filter((t) => !resolved.includes(t.id)).map((t) => (
              <div key={t.id} className="docs-thread">
                {t.quote && <div className="docs-quote xs">{t.quote}</div>}
                <div className="row small"><Avatar name={t.who} size={24} /><b>{t.who}</b><span className="xs muted">{t.when}</span></div>
                <div className="small" style={{ marginTop: 'var(--space-1)' }}>{t.text}</div>
                {t.assigned && <div className="xs muted" style={{ marginTop: 'var(--space-1-5)' }}>Assigned to {t.assigned === 'Rafi Hasan' ? 'you' : t.assigned}</div>}
                {t.replies.map((r, i) => <div key={i} className="docs-reply small"><b>{r.who}</b> {r.text}</div>)}
                <div className="row" style={{ marginTop: 'var(--space-2)' }}>
                  <Button size="sm" variant="ghost" icon={Check} onClick={() => setResolved((a) => [...a, t.id])}>Resolve</Button>
                </div>
              </div>
            ))}
            {threads.length === resolved.length && <div className="small muted">No open comments.</div>}
            <Textarea placeholder="Add a comment, @mention to assign" value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 60 }} />
            <Button size="sm" variant="primary" style={{ alignSelf: 'flex-end' }}
              onClick={() => { if (text.trim()) { setThreads((a) => [...a, { id: Date.now(), who: 'Rafi Hasan', when: 'Just now', text: text.trim(), replies: [] }]); setText('') } }}>Comment</Button>
          </div>
        )}

        {tab === 'ai' && (
          <div className="stack">
            <div className="row wrap" style={{ gap: 'var(--space-1-5)' }}>
              <Button size="sm" icon={Sparkles} onClick={() => setAnswer({ q: 'Summarize this page', a: `${doc.title}: ${doc.blocks.find((b) => b.t === 'p' || b.t === 'callout')?.text ?? 'A team page.'} It has ${toc.length} sections.`, src: [doc.title] })}>Summarize</Button>
              <Button size="sm" icon={ListChecks} onClick={() => setAnswer({ q: 'Find action items', a: doc.blocks.some((b) => b.t === 'todos') ? 'Action items found in this page. Use "Turn all into tasks" to send them to My Work.' : 'No action items found in this page.', src: [doc.title] })}>Action items</Button>
            </div>
            <Textarea placeholder="Ask anything across all team docs" value={ask} onChange={(e) => setAsk(e.target.value)} style={{ minHeight: 60 }} />
            <Button size="sm" variant="primary" icon={Send} style={{ alignSelf: 'flex-end' }}
              onClick={() => { if (ask.trim()) { setAnswer({ q: ask.trim(), a: 'Refunds over $500 need approval from Arif Sarkar. Card refunds take 5–10 business days; EUR bank transfers are delayed while PAY-257 is open.', src: ['Refund runbook', 'Support handbook'] }); setAsk('') } }}>Ask</Button>
            {answer && (
              <div className="docs-answer">
                <div className="xs muted">{answer.q}</div>
                <div className="small" style={{ marginTop: 'var(--space-1)' }}>{answer.a}</div>
                <div className="row wrap" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-1)' }}>{answer.src.map((s) => <Tag key={s}><FileText size={12} strokeWidth={1.8} />{s}</Tag>)}</div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}

/* ---------------- doc view ---------------- */
function DocView({ doc, space, all, onPick, isTemplate, onUseTemplate, onDuplicate }) {
  const [extra, setExtra] = useState([])
  const [perm, setPerm] = useState(doc.perm ?? 'team')
  const [rail, setRail] = useState('toc')
  const [history, setHistory] = useState(false)
  const [kb, setKb] = useState(false)
  const [published, setPublished] = useState(false)
  const [kbForm, setKbForm] = useState({ title: doc.title, category: doc.space === 'engineering' ? 'Developers' : 'Billing', product: doc.space === 'engineering' ? 'Acme Pay' : 'Acme Pay' })
  const [toast, show] = useToast()
  const navigate = useNavigate()
  const blocks = [...doc.blocks, ...extra]
  const toc = blocks.filter((b) => b.t === 'h2').map((b) => b.text)
  const crumbs = []
  for (let p = doc.parent; p; p = all.find((d) => d.id === p)?.parent) crumbs.unshift(all.find((d) => d.id === p))
  const PermIcon = PERM_ICON[perm]

  return (
    <div className="docs-main">
      <div className="docs-bar">
        <div className="row small grow docs-crumbs" style={{ minWidth: 0 }}>
          {crumbs.map((c) => <span key={c.id} className="row docs-crumbs"><button onClick={() => onPick(c.id)}>{c.title}</button><ChevronRight size={14} strokeWidth={1.8} /></span>)}
          <span className="truncate docs-crumb-cur">{doc.title}</span>
        </div>
        {isTemplate ? (
          <Button size="sm" variant="primary" icon={LayoutTemplate} onClick={onUseTemplate}>Use template</Button>
        ) : (
          <>
            <span className="row xs muted docs-hide-sm"><AvatarStack names={['Lena Kraus', 'Tanvir Ahmed']} size={24} />editing</span>
            <Menu align="right" width={220} trigger={<Button size="sm" icon={PermIcon}>{PERMS.find((p) => p.id === perm).label}</Button>}>
              <MenuLabel>Who can see this page</MenuLabel>
              {PERMS.map((p) => (
                <MenuItem key={p.id} icon={PERM_ICON[p.id]} onClick={() => setPerm(p.id)} right={perm === p.id ? <Check size={16} strokeWidth={1.8} /> : <span className="xs muted">{p.hint}</span>}>{p.label}</MenuItem>
              ))}
            </Menu>
            <Button size="sm" variant="ghost" iconOnly icon={Sparkles} aria-label="Ask AI" onClick={() => setRail(rail === 'ai' ? 'toc' : 'ai')} />
            <Button size="sm" variant="ghost" iconOnly icon={MessageSquare} aria-label="Comments" onClick={() => setRail(rail === 'comments' ? 'toc' : 'comments')} />
            <Button size="sm" variant="ghost" iconOnly icon={History} aria-label="Version history" onClick={() => setHistory(true)} />
            <Menu align="right" width={230} trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label="More" />}>
              <MenuItem icon={Upload} onClick={() => setKb(true)}>{published ? 'Update knowledge base copy' : 'Publish copy to knowledge base'}</MenuItem>
              <MenuItem icon={SquareKanban} onClick={() => {
                const sel = window.getSelection()?.toString().trim()
                if (!sel) { show('Select some text in the page first, then create cards from it'); return }
                show(`Card created in Triage: "${sel.slice(0, 60)}${sel.length > 60 ? '…' : ''}"`, { label: 'Open Triage', onClick: () => navigate('/projects/triage') })
              }}>Create cards from selected text</MenuItem>
              <MenuItem icon={Copy} onClick={() => onDuplicate?.(doc)}>Duplicate</MenuItem>
              <MenuItem icon={Download} onClick={() => show(`"${doc.title}" exported as PDF`)}>Export as PDF</MenuItem>
            </Menu>
          </>
        )}
      </div>

      <div className="docs-scroll">
        <article className="docs-page">
          {isTemplate && <div className="docs-callout" style={{ marginBottom: 'var(--space-4)' }}>Template preview. Use it to create a new page in Support or Engineering.</div>}
          <h1 className="docs-title" contentEditable={!isTemplate} suppressContentEditableWarning>{doc.title}</h1>
          {!isTemplate && (
            <div className="row wrap small muted docs-meta">
              <span className="row" style={{ gap: 'var(--space-1-5)' }}><Avatar name={doc.owner} size={24} />Owner {doc.owner}</span>
              {doc.wiki && <Chip tone={doc.wiki.due ? 'warn' : 'ok'}><BadgeCheck size={12} strokeWidth={1.8} />{doc.wiki.due ? `Review due ${doc.wiki.review}` : `Verified · review ${doc.wiki.review}`}</Chip>}
              {published && <Button size="sm" variant="link" icon={Globe} onClick={() => navigate('/kb/articles')}>Published to help center</Button>}
              <span className="muted">{doc.edited}</span>
            </div>
          )}
          {blocks.map((b, i) => <Block key={i} b={b} toc={toc} notify={show} />)}
          {!isTemplate && <SlashLine onInsert={(b) => setExtra((a) => [...a, b])} />}
        </article>
        {!isTemplate && <Rail key={doc.id} tab={rail} setTab={setRail} doc={doc} toc={toc} />}
      </div>

      <Modal open={history} onClose={() => setHistory(false)} title="Version history">
        <div className="stack sm">
          {VERSIONS.map((v, i) => (
            <div key={i} className="row small" style={{ padding: 'var(--space-2) 0', borderBottom: '1px solid var(--border-subtle)' }}>
              <Avatar name={v.who} size={24} />
              <div className="grow"><b>{v.what}</b><div className="xs muted">{v.who} · {v.when}</div></div>
              {i === 0 ? <span className="xs muted">Current</span> : <Button size="sm" onClick={() => { setHistory(false); show(`Restored the version from ${v.when}. The current version is kept in history.`) }}>Restore</Button>}
            </div>
          ))}
        </div>
      </Modal>

      <Modal open={kb} onClose={() => setKb(false)} title="Publish a copy to the knowledge base"
        footer={<><Button onClick={() => setKb(false)}>Cancel</Button><Button variant="primary" disabled={!kbForm.title.trim()} onClick={() => { setPublished(true); setKb(false); show(`"${kbForm.title}" published to the knowledge base in ${kbForm.category} · ${kbForm.product}`, { label: 'Open knowledge base', onClick: () => navigate('/kb/articles') }) }}>{published ? 'Update copy' : 'Publish copy'}</Button></>}>
        <div className="stack">
          <p className="small muted">A copy goes to help.acme.com. Internal comments, embedded cards and linked requests are left out. This page stays team-only.</p>
          <Field label="Article title"><Input value={kbForm.title} onChange={(e) => setKbForm((f) => ({ ...f, title: e.target.value }))} /></Field>
          <div className="grid g2">
            <Field label="Category"><Select value={kbForm.category} onChange={(e) => setKbForm((f) => ({ ...f, category: e.target.value }))} options={['Getting started', 'Data & import', 'Security', 'Reports', 'Billing', 'Payouts', 'Developers']} /></Field>
            <Field label="Product"><Select value={kbForm.product} onChange={(e) => setKbForm((f) => ({ ...f, product: e.target.value }))} options={['Acme Pay', 'Acme CRM']} /></Field>
          </div>
          {published && <div className="xs muted">Already published. Publishing again updates the article.</div>}
        </div>
      </Modal>
      {toast}
    </div>
  )
}

function TemplateGallery({ onPick, onNew }) {
  return (
    <div className="docs-main">
      <div className="docs-bar"><b className="ez-section-title grow">All templates</b><Button size="sm" variant="primary" icon={Plus} onClick={onNew}>New template</Button></div>
      <div className="docs-scroll"><div className="docs-gallery">
        <p className="small muted" style={{ gridColumn: '1 / -1' }}>Shared with the whole org. Pick one to preview.</p>
        {TEMPLATES.map((t) => (
          <button key={t.id} className="docs-tpl" onClick={() => onPick(t.id)}>
            <span className="docs-tpl-ic"><LayoutTemplate size={16} strokeWidth={1.8} /></span>
            <b>{t.title}</b>
            <span className="small muted">{t.desc}</span>
          </button>
        ))}
      </div></div>
    </div>
  )
}

export default function Page({ page }) {
  const space = SPACES[page] ? page : 'support'
  return <DocsSpace key={space} space={space} />
}

function DocsSpace({ space }) {
  const base = useMemo(() => (space === 'templates'
    ? [{ id: 'all', title: 'All templates', parent: null }, ...TEMPLATES.map((t) => ({ ...t, parent: null, owner: 'Rafi Hasan' }))]
    : DOCS.filter((d) => d.space === space)), [space])
  const [docs, setDocs] = useState(base)
  const [cur, setCur] = useState(space === 'templates' ? 'all' : space === 'support' ? 'refund' : 'webhook')
  const [newOpen, setNewOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [tpl, setTpl] = useState('Blank')
  const [target, setTarget] = useState('Support')
  const [notice, setNotice] = useState(null)
  const navigate = useNavigate()
  const doc = docs.find((d) => d.id === cur)
  const duplicate = (d) => {
    const id = `copy-${Date.now()}`
    setDocs((a) => [...a, { ...d, id, title: `${d.title} (copy)`, owner: 'Rafi Hasan', edited: 'Just now', wiki: undefined, comments: [] }])
    setCur(id)
  }

  const create = (name, from) => {
    const t = TEMPLATES.find((x) => x.title === from)
    const id = `new-${Date.now()}`
    setDocs((a) => [...a, { id, space, title: name || 'Untitled', parent: null, owner: 'Rafi Hasan', perm: 'team', edited: 'Just now', blocks: t ? t.blocks : [{ t: 'p', text: '' }] }])
    setCur(id)
  }

  return (
    <div className="docs-root">
      <Tree space={space} docs={docs} cur={cur} onPick={setCur} onNew={() => { setTitle(''); setTpl('Blank'); setNewOpen(true) }} />
      {space === 'templates' && cur === 'all'
        ? <TemplateGallery onPick={setCur} onNew={() => { setTitle(''); setTpl('Blank'); setNewOpen(true) }} />
        : doc && <DocView key={doc.id} doc={doc} space={space} all={docs} onPick={setCur}
            isTemplate={space === 'templates'} onDuplicate={duplicate} onUseTemplate={() => { setTitle(''); setTpl(doc.title); setNewOpen(true) }} />}

      {notice && <div className="docs-notice small" role="status"><Check size={16} strokeWidth={1.8} className="ok" />{notice.text}<button className="docs-notice-go" onClick={() => navigate(`/docs/${notice.space}`)}>Open {notice.label}</button><button className="docs-notice-x" onClick={() => setNotice(null)}>Dismiss</button></div>}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New page"
        footer={<><Button onClick={() => setNewOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => { if (space !== 'templates') create(title, tpl); else setNotice({ text: tpl === 'Blank' ? `Template "${title || 'Untitled'}" saved for the whole org` : `"${title || 'Untitled'}" created in ${target} from the ${tpl} template`, space: target.toLowerCase(), label: target }); setNewOpen(false) }}>Create page</Button></>}>
        <div className="stack">
          <Field label="Title"><Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Untitled" /></Field>
          <Field label="Start from"><Select value={tpl} onChange={(e) => setTpl(e.target.value)} options={['Blank', ...TEMPLATES.map((t) => t.title)]} /></Field>
          {space === 'templates' && <Field label="Space"><Select value={target} onChange={(e) => setTarget(e.target.value)} options={['Support', 'Engineering']} /></Field>}
        </div>
      </Modal>
    </div>
  )
}
