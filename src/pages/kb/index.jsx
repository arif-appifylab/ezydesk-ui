import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, GripVertical, Sparkles, Link2, MessageSquare, Lock, Globe } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, KpiRow, Modal, Field, Input, Select, Textarea, Table, Progress, Segmented, Empty } from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { findSection } from '../../nav'
import Articles from './Articles'
import { CATEGORIES, GAPS, LANGUAGES, ARTICLES, HELP_PATH } from './data'
import './kb.css'
import { threadFor, threadHref } from '../crm/links'
import { useFlash } from '../crm/flash'

export default function Page({ page, section }) {
  if (page === 'categories') return <Categories section={section} />
  if (page === 'gaps') return <Gaps section={section} />
  if (page === 'languages') return <Languages section={section} />
  return <Articles section={section} />
}

/* ---------------- Categories ---------------- */
function Categories({ section }) {
  const [cats, setCats] = useState(CATEGORIES)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [prod, setProd] = useState('Acme CRM')
  const add = () => {
    if (!name.trim()) return
    setCats([...cats, { id: `c${cats.length}`, name: name.trim(), product: prod, articles: 0, desc: 'No articles yet' }])
    setName(''); setOpen(false)
  }
  return (
    <div>
      <PageHeader title="Categories" subtitle={`${section.label} · each product has its own categories in the help center`}
        actions={<Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>New category</Button>} />
      <div className="grid g2">
        {PRODUCTS.map((p) => (
          <Panel key={p.id} pad={false}
            title={<span className="row"><span className="kb-swatch" style={{ background: p.color }} />{p.name}<span className="ez-meta kb-path">help.acme.com/{HELP_PATH[p.id]}</span></span>}>
            {cats.filter((c) => c.product === p.name).map((c) => (
              <div key={c.id} className="kb-cat">
                <GripVertical strokeWidth={1.8} size={14} className="faint" aria-hidden="true" />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row"><span className="ez-row-title">{c.name}</span>{c.clientsOnly ? <Chip tone="info"><Lock strokeWidth={1.8} size={12} aria-hidden="true" />Clients only</Chip> : null}</div>
                  <div className="ez-meta">{c.desc}</div>
                </div>
                <span className="ez-row__time">{c.articles} articles</span>
              </div>
            ))}
          </Panel>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New category" width={480}
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={add}>Create</Button></>}>
        <div className="stack">
          <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Integrations" autoFocus /></Field>
          <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={prod} onChange={(e) => setProd(e.target.value)} /></Field>
          <Field label="Description"><Input placeholder="Shown under the category in the help center" /></Field>
          <Field label="Who can see it"><Select options={['Everyone (public)', 'Signed-in clients only']} /></Field>
        </div>
      </Modal>
    </div>
  )
}

/* ---------------- Gaps from chat ---------------- */
function Gaps({ section }) {
  const [gaps, setGaps] = useState(GAPS)
  const [draft, setDraft] = useState(null)
  const [filter, setFilter] = useState('all')
  const navigate = useNavigate()
  const [flash, flashNode] = useFlash()
  const chat = findSection('inbox')?.label
  const list = gaps.filter((g) => filter === 'all' || g.product === filter)
  const remove = (id) => setGaps((gs) => gs.filter((g) => g.id !== id))

  return (
    <div>
      <PageHeader title="Gaps from chat" subtitle={`Questions customers asked in ${chat} this week that no article answered`} />
      <KpiRow items={[
        { label: 'Answered by an article', value: '38%', delta: '+3 pts vs last week', trend: 'up' },
        { label: 'Handed to an agent', value: '412', delta: 'after KB / AI answer', trend: undefined },
        { label: 'Unanswered questions', value: `${gaps.reduce((s, g) => s + g.asked, 0)}`, delta: `${gaps.length} topics`, trend: 'down' },
        { label: 'Articles from gaps (30d)', value: '7', delta: '3 drafted with AI', trend: 'up' },
      ]} />
      <div className="row between wrap kb-filter">
        <Segmented items={[{ id: 'all', label: 'All products' }, { id: 'Acme CRM', label: 'Acme CRM' }, { id: 'Acme Pay', label: 'Acme Pay' }]} value={filter} onChange={setFilter} />
        <span className="ez-meta">Updated by the KB gap writer agent · <span className="ez-mono">06:00</span></span>
      </div>
      <Panel pad={false}>
        {list.length === 0 ? <Empty title="No gaps left">Every question this week has an article.</Empty> : list.map((g) => (
          <div key={g.id} className="kb-gap">
            <div className="kb-gap-n"><b className="ez-mono">{g.asked}</b><span className="ez-meta">chats</span></div>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="ez-row-title kb-wrap">"{g.q}"</div>
              <div className="xs muted row wrap" style={{ gap: 6, marginTop: 3 }}>
                <span>{g.product}</span><span>·</span><span>{g.trend}</span><span>·</span>
                <MessageSquare strokeWidth={1.8} size={12} aria-hidden="true" /><span className="truncate">{g.threads.map((n, i) => {
                  const t = threadFor({ name: n })
                  return <span key={n}>{i > 0 && ', '}{t ? <button className="kb-link" onClick={() => navigate(threadHref(t))}>{n}</button> : n}</span>
                })}</span>
              </div>
              {g.related && <div className="ez-meta kb-related">Closest article: {g.related}</div>}
            </div>
            <div className="row kb-gap-act">
              <Button size="sm" variant="ghost" onClick={() => { remove(g.id); flash('Dismissed. Similar questions stay hidden for 30 days.') }}>Dismiss</Button>
              {g.related && !g.related.includes('not in KB') && <Button size="sm" icon={Link2} onClick={() => { remove(g.id); flash(`Question added to "${g.related}" as a new section draft`) }}>Add to article</Button>}
              <Button size="sm" icon={Sparkles} onClick={() => setDraft(g)}>Draft article</Button>
            </div>
          </div>
        ))}
      </Panel>

      <Modal open={!!draft} onClose={() => setDraft(null)} title="Draft article from chat answers" width={620}
        footer={<><Button onClick={() => setDraft(null)}>Cancel</Button><Button variant="primary" onClick={() => {
          ARTICLES.unshift({ id: Math.max(...ARTICLES.map((a) => a.id)) + 1, title: draft.q.replace(/\?$/, ''), category: CATEGORIES.find((c) => c.product === draft.product)?.name, product: draft.product, status: 'Draft', views: 0, helpful: null, votes: 0, langs: ['EN'], updated: 'Just now', author: 'Rafi Hasan' })
          remove(draft.id); setDraft(null); flash('Draft saved to Articles · Drafts')
        }}>Save as draft</Button></>}>
        {draft && (
          <div className="stack">
            <div className="xs muted">Written by AI from <span className="ez-mono">{draft.asked}</span> agent answers in {chat}. Review before publishing.</div>
            <Field label="Title"><Input defaultValue={draft.q.replace(/\?$/, '')} /></Field>
            <div className="grid g2">
              <Field label="Category"><Select options={CATEGORIES.filter((c) => c.product === draft.product).map((c) => c.name)} /></Field>
              <Field label="Product"><Select options={['Acme CRM', 'Acme Pay']} defaultValue={draft.product} /></Field>
            </div>
            <Field label="Body"><Textarea rows={7} defaultValue={`Short answer first, then the steps.\n\nAgents most often replied: "${draft.q}" depends on your plan and account settings. Here is how to check:\n\n1. Open Settings → Billing.\n2. Look for the section that matches your question.\n3. If it isn't there, contact us in chat.`} /></Field>
          </div>
        )}
      </Modal>
      {flashNode}
    </div>
  )
}

/* ---------------- Languages ---------------- */
function Languages({ section }) {
  const [langs, setLangs] = useState(LANGUAGES)
  const [open, setOpen] = useState(false)
  const [pick, setPick] = useState('French')
  const [flash, flashNode] = useFlash()
  const total = LANGUAGES[0].translated
  const avail = ['French', 'Japanese', 'Italian', 'Portuguese', 'Hindi'].filter((n) => !langs.some((l) => l.name === n))
  const [outdated, setOutdated] = useState(() => ARTICLES.filter((a) => a.langs.length > 1).slice(0, 4).map((a, i) => ({ ...a, lang: a.langs[1 + (i % (a.langs.length - 1))] })))

  return (
    <div>
      <PageHeader title="Languages" subtitle={`${section.label} · visitors see their browser language when a translation exists`}
        actions={<Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>Add language</Button>} />
      <div className="grid g21">
        <Panel pad={false} title="Help center languages">
          <Table rows={langs.map((l) => ({ ...l, id: l.code }))} columns={[
            { key: 'name', label: 'Language', render: (l) => <div className="row"><Globe strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /><b>{l.name}</b><span className="ez-meta ez-mono">{l.code}</span>{l.default && <Chip tone="acc">Default</Chip>}</div> },
            { key: 'cov', label: 'Translated', render: (l) => <div style={{ minWidth: 140 }}><div className="row between xs ez-mono"><span>{l.translated} of {total}</span><span className="muted">{Math.round(l.translated / total * 100)}%</span></div><Progress value={l.translated / total * 100} tone={l.translated === total ? 'ok' : undefined} /></div> },
            { key: 'outdated', label: 'Outdated', render: (l) => l.outdated ? <Chip tone="warn"><span className="ez-mono">{l.outdated}</span></Chip> : <span className="muted">—</span> },
            { key: 'views', label: 'Share of views', align: 'right', render: (l) => <span className="ez-mono">{l.views}</span> },
          ]} />
        </Panel>
        <Panel pad={false} title="Translations to update" actions={<span className="ez-meta">English changed after</span>}>
          {outdated.map((a) => (
            <div key={`${a.id}-${a.lang}`} className="kb-cat">
              <span className="ez-row__icon ez-mono kb-lang">{a.lang}</span>
              <div className="grow" style={{ minWidth: 0 }}><div className="small strong truncate">{a.title}</div><div className="ez-meta">English updated <span className="ez-mono">{a.updated}</span></div></div>
              <Button size="sm" onClick={() => { setOutdated((o) => o.filter((x) => !(x.id === a.id && x.lang === a.lang))); setLangs((ls) => ls.map((l) => (l.code === a.lang && l.outdated ? { ...l, outdated: l.outdated - 1 } : l))); flash(`${a.lang} translation of "${a.title}" sent for update. AI draft ready to review.`) }}>Update</Button>
            </div>
          ))}
          {outdated.length === 0 && <Empty icon={Globe} title="All caught up">All translations are up to date.</Empty>}
        </Panel>
      </div>
      {flashNode}
      <Modal open={open} onClose={() => setOpen(false)} title="Add language" width={440}
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={() => {
          if (avail.includes(pick)) setLangs([...langs, { code: pick.slice(0, 2).toUpperCase(), name: pick, translated: 0, outdated: 0, views: '0%' }]); setPick(avail.find((n) => n !== pick) || ''); setOpen(false)
        }}>Add</Button></>}>
        <div className="stack">
          <Field label="Language"><Select options={avail} value={pick} onChange={(e) => setPick(e.target.value)} /></Field>
          <div className="small muted">Articles stay in English until a translation is published.</div>
        </div>
      </Modal>
    </div>
  )
}
