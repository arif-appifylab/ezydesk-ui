import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, X, Sparkles, Bold, Italic, Heading2, List, Link2, Image, Code, ThumbsUp, ThumbsDown, ExternalLink } from 'lucide-react'
import { PageHeader, Button, Chip, Tabs, Input, Select, Switch, Avatar, Segmented, Alert, Empty, cx } from '../../components/ui'
import { ARTICLES, CATEGORIES, HELP_PATH } from './data'
import { useFlash, openPortal } from '../crm/flash'

const STATUS_TONE = { Published: 'ok', Draft: undefined, 'Needs review': 'warn' }

const BODY = {
  1: `Export any list of contacts, companies or deals to a CSV file.

1. Open the list you want to export and apply any filters.
2. Click Export in the top right.
3. Choose the columns to include. Custom fields are listed at the bottom.
4. Click Export CSV. Large exports are emailed to you as a link.

Exports include up to 50,000 rows. For bigger lists, split them with a filter (for example by created date).`,
}
const bodyFor = (a) => BODY[a.id] || `This article explains ${a.title.toLowerCase()} in ${a.product}.

1. Open Settings in ${a.product}.
2. Find the ${a.category} section.
3. Follow the steps on screen and save.

Still stuck? Reply in chat and our team will help.`

const VERSIONS = (a) => [
  { v: 'Current', who: a.author, when: a.updated, note: 'Updated steps for the new export dialog' },
  { v: 'v3', who: 'Rafi Hasan', when: '3 Oct', note: 'Added row limit' },
  { v: 'v2', who: 'Omar Faruk', when: '14 Aug', note: 'Screenshots refreshed' },
  { v: 'v1', who: a.author, when: '2 Jun', note: 'First published' },
]

export default function Articles({ section }) {
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [product, setProduct] = useState('All products')
  const [rows, setRows] = useState(ARTICLES)
  const [editId, setEditId] = useState(null)
  const [flash, flashNode] = useFlash()

  const list = useMemo(() => rows
    .filter((a) => tab === 'all' || a.status === tab)
    .filter((a) => product === 'All products' || a.product === product)
    .filter((a) => a.title.toLowerCase().includes(q.toLowerCase())), [rows, tab, product, q])

  const newArticle = () => {
    const id = Math.max(...rows.map((a) => a.id)) + 1
    setRows([{ id, title: 'Untitled article', category: 'Getting started', product: 'Acme CRM', status: 'Draft', views: 0, helpful: null, votes: 0, langs: ['EN'], updated: 'Just now', author: 'Rafi Hasan', isNew: true }, ...rows])
    setEditId(id)
  }
  const editing = rows.find((a) => a.id === editId)

  return (
    <div>
      <PageHeader title="Articles" subtitle={`${section.label} · help.acme.com`}
        actions={<><Button icon={ExternalLink} onClick={() => openPortal('#/help')} title="Opens the help center in the client portal">View help center</Button><Button variant="primary" icon={Plus} onClick={newArticle}>New article</Button></>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'all', label: 'All' }, { id: 'Published', label: 'Published' },
        { id: 'Draft', label: 'Drafts' }, { id: 'Needs review', label: 'Needs review' },
      ]} />
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="kb-search"><Input icon={Search} placeholder="Search articles" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="kb-product"><Select options={['All products', 'Acme CRM', 'Acme Pay']} value={product} onChange={(e) => setProduct(e.target.value)} /></div>
        </div>
        <div className="ez-table-scroll">
          <table className="ez-table kb-table">
            <thead><tr><th>Article</th><th>Category</th><th>Status</th><th style={{ textAlign: 'right' }}>Views (30d)</th><th style={{ textAlign: 'right' }}>Helpful</th><th className="kb-hide-md">Languages</th><th className="kb-hide-md" style={{ textAlign: 'right' }}>Updated</th></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id} className="clickable" onClick={() => setEditId(a.id)}>
                  <td><div className="ez-row-title">{a.title}</div><div className="ez-meta">{a.product} · by {a.author}</div></td>
                  <td className="muted small">{a.category}</td>
                  <td><Chip tone={STATUS_TONE[a.status]}>{a.status}</Chip></td>
                  <td className="ez-num">{a.views ? a.views.toLocaleString() : '—'}</td>
                  <td className="ez-num">{a.helpful == null ? '—' : <><span className={cx('kb-helpful', a.helpful < 75 && 'warn')}>{a.helpful}%</span> of {a.votes}</>}</td>
                  <td className="kb-hide-md ez-mono kb-langs">{a.langs.join(' · ')}</td>
                  <td className="kb-hide-md ez-num">{a.updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.length === 0 && <Empty icon={Search} title="No articles match">Try another search or product.</Empty>}
      </div>

      {editing && <Editor key={editing.id} a={editing} onClose={() => setEditId(null)}
        onSave={(patch) => { setRows((rs) => rs.map((x) => (x.id === editing.id ? { ...x, ...patch, updated: 'Just now', isNew: false } : x))); setEditId(null); flash(patch.status === 'Published' ? `"${patch.title}" is live in the help center, widget and portal` : `"${patch.title}" saved as a draft`) }} />}
      {flashNode}
    </div>
  )
}

function Editor({ a, onClose, onSave }) {
  const [title, setTitle] = useState(a.title)
  const [body, setBody] = useState(a.isNew ? '' : bodyFor(a))
  const [side, setSide] = useState('settings')
  const [lang, setLang] = useState('EN')
  const [drafting, setDrafting] = useState(false)
  const [restored, setRestored] = useState(null)
  const wrap = (pre, post = pre) => setBody((b) => `${b}${b && !b.endsWith('\n') ? '\n' : ''}${pre}text${post}`)
  const FORMAT = [[Heading2, 'Heading', () => wrap('## ', '')], [Bold, 'Bold', () => wrap('**')], [Italic, 'Italic', () => wrap('_')], [List, 'Bulleted list', () => wrap('- ', '')], [Link2, 'Link', () => wrap('[', '](https://help.acme.com/)')], [Image, 'Image', () => wrap('![Screenshot](', ')')], [Code, 'Code', () => wrap('`')]]

  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [onClose])

  const aiDraft = () => {
    setDrafting(true)
    setTimeout(() => {
      setBody(`${title === 'Untitled article' ? '' : `${title}\n\n`}Here is how it works in Acme CRM.\n\n1. Go to Settings → Workspace.\n2. Choose the option you need.\n3. Save. Changes apply to everyone in your workspace.\n\nBased on 9 chat answers from the last 30 days.`)
      setDrafting(false)
    }, 700)
  }

  return (
    <>
      <div className="ez-sheet-scrim" onClick={onClose} />
      <aside className="ez-sheet kb-sheet" role="dialog" aria-modal="true" aria-label="Edit article">
        <header className="kb-sheet-head">
          <div className="row grow" style={{ minWidth: 0 }}>
            <Chip tone={STATUS_TONE[a.status]}>{a.status}</Chip>
            <span className="small muted truncate">{a.product} · {a.category}</span>
          </div>
          <Segmented items={a.langs.map((l) => ({ id: l, label: l }))} value={lang} onChange={setLang} />
          <Button size="sm" onClick={() => onSave({ title, status: a.status === 'Published' ? 'Published' : 'Draft' })}>Save draft</Button>
          <Button size="sm" variant="primary" onClick={() => onSave({ title, status: 'Published' })}>{a.status === 'Published' ? 'Update' : 'Publish'}</Button>
          <Button size="sm" variant="ghost" iconOnly icon={X} onClick={onClose} aria-label="Close" />
        </header>
        <div className="kb-sheet-body">
          <section className="kb-editor">
            <div className="kb-tools">
              {FORMAT.map(([I, label, fn]) => <Button key={label} size="sm" variant="ghost" iconOnly icon={I} aria-label={label} title={label} onClick={fn} />)}
              <span className="grow" />
              <Button size="sm" icon={Sparkles} onClick={aiDraft} disabled={drafting}>{drafting ? 'Drafting…' : 'Draft with AI'}</Button>
            </div>
            <input className="kb-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Article title" />
            {lang !== 'EN' && <Alert tone="warning" className="kb-banner">Editing the {lang} translation. English was updated after this translation.</Alert>}
            <textarea className="kb-body" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Start writing, or use Draft with AI to start from past chat answers." />
          </section>
          <aside className="kb-side">
            <Segmented items={[{ id: 'settings', label: 'Settings' }, { id: 'versions', label: 'Versions' }, { id: 'ratings', label: 'Ratings' }]} value={side} onChange={setSide} />
            {side === 'settings' && (
              <div className="stack" style={{ marginTop: 14 }}>
                <label className="kb-lab">Category<select className="select" defaultValue={a.category}>{CATEGORIES.map((c) => <option key={c.id}>{c.name}</option>)}</select></label>
                <label className="kb-lab">Product<select className="select" defaultValue={a.product}><option>Acme CRM</option><option>Acme Pay</option></select></label>
                <div>
                  <div className="kb-lab" style={{ marginBottom: 6 }}>Shown in</div>
                  <div className="stack sm">
                    {['Public help center', 'Chat widget', 'Client portal', 'AI agent answers'].map((s) => (
                      <div key={s} className="row between small"><span>{s}</span><Switch on={!(a.category === 'Developers' && s === 'Chat widget')} /></div>
                    ))}
                  </div>
                </div>
                <label className="kb-lab">Owner<select className="select" defaultValue={a.author}>{['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Omar Faruk', 'Kai Chen', 'Lena Kraus'].map((n) => <option key={n}>{n}</option>)}</select></label>
                <div className="xs muted">URL: help.acme.com/{HELP_PATH[a.product.toLowerCase().replace(' ', '-')] ?? 'crm'}/{title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}</div>
              </div>
            )}
            {side === 'versions' && (
              <div className="stack sm" style={{ marginTop: 14 }}>
                {(a.isNew ? VERSIONS(a).slice(0, 1) : VERSIONS(a)).map((v) => (
                  <div key={v.v} className="kb-version">
                    <Avatar name={v.who} size={24} />
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="small"><b className="ez-mono">{v.v}</b> <span className="muted ez-mono">· {v.when}</span></div>
                      <div className="xs muted truncate">{v.note}</div>
                    </div>
                    {v.v !== 'Current' && (restored === v.v ? <span className="xs ok">Restored</span> : <Button size="sm" variant="ghost" onClick={() => { setRestored(v.v); setBody(`${bodyFor(a)}\n\n(Restored from ${v.v}, ${v.when})`) }}>Restore</Button>)}
                  </div>
                ))}
              </div>
            )}
            {side === 'ratings' && (
              a.votes ? (
                <div className="stack" style={{ marginTop: 14 }}>
                  <div><div className="ez-stat">{a.helpful}%</div><div className="xs muted">found this helpful · <span className="ez-mono">{a.votes}</span> votes in 30 days</div></div>
                  <div className="row small ez-mono"><ThumbsUp strokeWidth={1.8} size={14} className="ok" aria-hidden="true" />{Math.round(a.votes * a.helpful / 100)}<ThumbsDown strokeWidth={1.8} size={14} className="bad" style={{ marginLeft: 10 }} aria-hidden="true" />{a.votes - Math.round(a.votes * a.helpful / 100)}</div>
                  <div className="divider" style={{ margin: 0 }} />
                  <div className="kb-lab">Recent feedback</div>
                  {['Steps did not match my screen.', 'Needed info on the row limit.', 'Clear, thanks.'].map((f) => <div key={f} className="small kb-quote">{f}</div>)}
                </div>
              ) : <div className="small muted" style={{ marginTop: 14 }}>No ratings yet. Ratings start once the article is published.</div>
            )}
          </aside>
        </div>
      </aside>
    </>
  )
}
