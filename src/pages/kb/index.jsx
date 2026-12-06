import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Sparkles, Link2, MessageSquare, Lock, Globe, Pencil, Trash2, MoreHorizontal, FolderOpen, Mail } from 'lucide-react'
import { PageHeader, Button, Chip, Panel, KpiRow, Modal, Field, Input, Select, Textarea, Table, Progress, Segmented, Empty, Menu, MenuItem, Confirm, Switch } from '../../components/ui'
import { useAi, aiSourceLine, spendCredits, AI_SETTINGS_HREF, ADD_CREDITS_HREF, OUT_OF_CREDITS } from '../../data/aiCredits'
import { PRODUCTS } from '../../data/mock'
import { findSection } from '../../nav'
import { useArticles, addArticle, articleHref, findArticle, isLive, articlesStore, patchArticle } from '../../data/articles'
import { toast, toastUndo, useStore } from '../settings/toast'
import Articles from './Articles'
import { HELP_PATH, LANGUAGE_CODES, GAP_REASONS } from './data'
import { categoriesStore, gapsStore, languagesStore, digestStore } from './store'
import './kb.css'
import { threadFor, threadHref } from '../crm/links'

export default function Page({ page, section }) {
  if (page === 'categories') return <Categories section={section} />
  if (page === 'gaps') return <Gaps section={section} />
  if (page === 'languages') return <Languages section={section} />
  return <Articles section={section} />
}

/* ---------------- Categories ---------------- */
const VISIBILITY = ['Everyone (public)', 'Signed-in clients only']
const BLANK_CAT = { id: null, name: '', product: 'Acme CRM', desc: '', clientsOnly: false }

function Categories({ section }) {
  const [cats, setCats] = useStore(categoriesStore)
  const articles = useArticles()
  const [form, setForm] = useState(null) // the category being created or edited
  const [del, setDel] = useState(null)
  const count = (c) => articles.filter((a) => a.category === c.name && a.product === c.product).length
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const save = () => {
    const c = { ...form, name: form.name.trim(), desc: form.desc.trim() }
    const old = cats.find((x) => x.id === c.id)
    // Renaming a category renames it on its articles too.
    if (old && old.name !== c.name) articlesStore.set((list) => list.map((a) => (a.category === old.name && a.product === old.product ? { ...a, category: c.name } : a)))
    setCats((list) => (c.id ? list.map((x) => (x.id === c.id ? c : x)) : [...list, { ...c, id: `c${Date.now()}` }]))
    toast(c.id ? `Category "${c.name}" saved` : `Category "${c.name}" created`)
    setForm(null)
  }
  const taken = form && cats.some((c) => c.id !== form.id && c.product === form.product && c.name.toLowerCase() === form.name.trim().toLowerCase())
  return (
    <div>
      <PageHeader title="Categories" subtitle={`${section.label} · each product has its own categories in the help center`}
        actions={<Button variant="primary" icon={Plus} onClick={() => setForm(BLANK_CAT)}>New category</Button>} />
      <div className="grid g2">
        {PRODUCTS.map((p) => {
          const list = cats.filter((c) => c.product === p.name)
          return (
            <Panel key={p.id} pad={false}
              title={<span className="row"><span className="kb-swatch" style={{ background: p.color }} />{p.name}<span className="ez-meta kb-path">help.acme.com/{HELP_PATH[p.id]}</span></span>}>
              {list.length === 0 && <Empty icon={FolderOpen} title="No categories" action={<Button size="sm" icon={Plus} onClick={() => setForm({ ...BLANK_CAT, product: p.name })}>New category</Button>}>Articles for {p.name} need a category.</Empty>}
              {list.map((c) => {
                const n = count(c)
                return (
                  <div key={c.id} className="kb-cat">
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="row"><Link to={`/kb/articles?q=${encodeURIComponent(c.name)}`} className="ez-row-title kb-cat-link" title="Show the articles in this category">{c.name}</Link>{c.clientsOnly ? <Chip tone="info"><Lock strokeWidth={1.8} size={12} aria-hidden="true" />Clients only</Chip> : null}</div>
                      <div className="ez-meta">{c.desc || 'No description'}</div>
                    </div>
                    <span className="ez-row__time">{n} {n === 1 ? 'article' : 'articles'}</span>
                    <Menu align="right" trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More actions for ${c.name}`} />}>
                      <MenuItem icon={Pencil} onClick={() => setForm({ ...BLANK_CAT, ...c })}>Edit category</MenuItem>
                      <MenuItem icon={Trash2} danger onClick={() => (n ? toast(`Move the ${n} ${n === 1 ? 'article' : 'articles'} in "${c.name}" to another category first`) : setDel(c))}>Delete category</MenuItem>
                    </Menu>
                  </div>
                )
              })}
            </Panel>
          )
        })}
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit category' : 'New category'} width={480}
        footer={<><Button onClick={() => setForm(null)}>Cancel</Button><Button variant="primary" disabled={!form?.name.trim() || taken} onClick={save}>{form?.id ? 'Save category' : 'Create category'}</Button></>}>
        {form && (
          <div className="stack">
            <Field label="Name" error={taken ? 'This product already has a category with that name.' : undefined}><Input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Integrations" autoFocus /></Field>
            <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={form.product} onChange={(e) => set({ product: e.target.value })} disabled={!!form.id} /></Field>
            <Field label="Description"><Input value={form.desc} onChange={(e) => set({ desc: e.target.value })} placeholder="Shown under the category in the help center" /></Field>
            <Field label="Who can see it"><Select options={VISIBILITY} value={VISIBILITY[form.clientsOnly ? 1 : 0]} onChange={(e) => set({ clientsOnly: e.target.value === VISIBILITY[1] })} /></Field>
          </div>
        )}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { setCats((list) => list.filter((c) => c.id !== del.id)); toast(`Category "${del.name}" deleted`) }}
        title="Delete category?" confirmLabel="Delete category" danger>
        "{del?.name}" is removed from the {del?.product} help center. It has no articles.
      </Confirm>
    </div>
  )
}

/* ---------------- Gaps from chat ---------------- */
function Gaps() {
  const [gaps, setGaps] = useStore(gapsStore)
  const [cats] = useStore(categoriesStore)
  const [draft, setDraft] = useState(null) // { gap, title, category, product, body }
  const [filter, setFilter] = useState('all')
  const [reason, setReason] = useState('Any reason')
  const [digestOpen, setDigestOpen] = useState(false)
  const [digest, setDigest] = useStore(digestStore)
  const [ai] = useAi()
  const navigate = useNavigate()
  const chat = findSection('inbox')?.label
  const list = gaps.filter((g) => (filter === 'all' || g.product === filter) && (reason === 'Any reason' || g.reason === reason))
  const products = [...new Set(gaps.map((g) => g.product))]
  /** Take a gap off the list, with Undo. */
  const remove = (g, msg, action) => {
    const index = gaps.findIndex((x) => x.id === g.id)
    setGaps((gs) => gs.filter((x) => x.id !== g.id))
    const restore = () => setGaps((gs) => { const next = gs.filter((x) => x.id !== g.id); next.splice(index, 0, g); return next })
    if (action) toast(msg, action); else toastUndo(msg, restore)
  }
  const catsFor = (product) => cats.filter((c) => c.product === product).map((c) => c.name)
  // Draft article with AI: one AI credit from the workspace's credits (or its own API key).
  const startDraft = (g) => {
    if (!spendCredits()) { toast(OUT_OF_CREDITS, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) }); return }
    setDraft({
    gap: g, title: g.q.replace(/\?$/, ''), product: g.product, category: catsFor(g.product)[0] ?? 'Getting started',
    body: `Short answer first, then the steps.\n\nAgents most often replied: "${g.q}" depends on your plan and account settings. Here is how to check:\n\n1. Open Settings → Billing.\n2. Look for the section that matches your question.\n3. If it isn't there, contact us in chat.`,
    })
  }
  const saveDraft = () => {
    const art = addArticle({ title: draft.title.trim(), category: draft.category, product: draft.product, body: draft.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) })
    remove(draft.gap, 'Draft saved to Articles', { label: 'Open', onClick: () => navigate(articleHref(art.id)) })
    setDraft(null)
  }

  return (
    <div>
      <PageHeader title="Gaps from chat" subtitle={`Questions customers asked in ${chat} this week that no article answered`}
        actions={<Button variant="ghost" icon={Mail} onClick={() => setDigestOpen(true)}>Weekly digest</Button>} />
      <KpiRow items={[
        { label: 'Answered by an article', value: '38%', delta: '+3 pts vs last week', trend: 'up' },
        { label: 'Handed to an agent', value: '412', delta: 'after KB / AI answer', trend: undefined },
        { label: 'Unanswered questions', value: `${gaps.reduce((s, g) => s + g.asked, 0)}`, delta: `${gaps.length} ${gaps.length === 1 ? 'topic' : 'topics'}`, trend: gaps.length ? 'down' : undefined },
        { label: 'Articles from gaps (30d)', value: '7', delta: '3 drafted with AI', trend: 'up' },
      ]} />
      <div className="row between wrap kb-filter">
        <div className="row wrap" style={{ gap: 8 }}>
          <Segmented items={[{ id: 'all', label: 'All products' }, ...products.map((p) => ({ id: p, label: p }))]} value={filter} onChange={setFilter} />
          <div style={{ width: 170 }}><Select options={['Any reason', ...GAP_REASONS.map((r) => `${r} content`)]} value={reason === 'Any reason' ? reason : `${reason} content`} onChange={(e) => setReason(e.target.value === 'Any reason' ? e.target.value : e.target.value.replace(' content', ''))} aria-label="Reason" /></div>
        </div>
        <span className="ez-meta">Updated by the <Link to="/ai/agents" className="kb-link">KB gap writer agent</Link> · <span className="ez-mono">06:00</span></span>
      </div>
      <Panel pad={false}>
        {list.length === 0 ? <Empty title="No gaps left" action={filter !== 'all' || reason !== 'Any reason' ? <Button size="sm" onClick={() => { setFilter('all'); setReason('Any reason') }}>Show all gaps</Button> : undefined}>Every question this week has an article.</Empty> : list.map((g) => {
          const related = g.related && findArticle(g.related)
          return (
            <div key={g.id} className="kb-gap">
              <div className="kb-gap-n"><b className="ez-mono">{g.asked}</b><span className="ez-meta">chats</span></div>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="ez-row-title kb-wrap">"{g.q}"</div>
                <div className="xs muted row wrap" style={{ gap: 6, marginTop: 3 }}>
                  <span>{g.product}</span><span>·</span><span>{g.trend}</span><span>·</span>
                  <MessageSquare strokeWidth={1.8} size={12} aria-hidden="true" /><span className="truncate">{g.threads.map((n, i) => {
                    const t = threadFor({ name: n })
                    return <span key={n}>{i > 0 && ', '}{t ? <button type="button" className="kb-link" onClick={() => navigate(threadHref(t))}>{n}</button> : n}</span>
                  })}</span>
                </div>
                <div className="ez-meta kb-related kb-wrap"><b className="strong">{g.reason} content</b> · {g.why} {related ? <>Closest: <Link to={articleHref(related.id)} className="kb-link">{related.title}</Link></> : null}</div>
              </div>
              <div className="row kb-gap-act">
                <Button size="sm" variant="ghost" onClick={() => remove(g, 'Gap dismissed. Similar questions stay hidden for 30 days.')}>Dismiss</Button>
                {related && g.reason !== 'Missing'
                  ? <Button size="sm" icon={Link2} onClick={() => remove(g, `Question noted on "${related.title}" for its owner, ${related.author}`)}>Add to article</Button>
                  : <Button size="sm" icon={Sparkles} onClick={() => startDraft(g)}>Draft with AI</Button>}
              </div>
            </div>
          )
        })}
      </Panel>

      <Modal open={!!draft} onClose={() => setDraft(null)} title="Draft article from chat answers" width={620}
        footer={<><Button onClick={() => setDraft(null)}>Cancel</Button><Button variant="primary" disabled={!draft?.title.trim()} onClick={saveDraft}>Save draft</Button></>}>
        {draft && (
          <div className="stack">
            <div className="xs muted">Written by AI from <span className="ez-mono">{draft.gap.asked}</span> agent answers in {chat}. Review before publishing. <Link to={AI_SETTINGS_HREF} className="kb-link">{aiSourceLine(ai)}</Link></div>
            <Field label="Title"><Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></Field>
            <div className="grid g2">
              <Field label="Product"><Select options={PRODUCTS.map((p) => p.name)} value={draft.product} onChange={(e) => setDraft({ ...draft, product: e.target.value, category: catsFor(e.target.value)[0] ?? draft.category })} /></Field>
              <Field label="Category"><Select options={[...new Set([...catsFor(draft.product), draft.category])]} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} /></Field>
            </div>
            <Field label="Body"><Textarea rows={7} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={digestOpen} onClose={() => setDigestOpen(false)} title="Weekly digest" width={460}
        footer={<Button variant="primary" onClick={() => { setDigestOpen(false); toast(digest.on ? `Digest goes out every ${digest.day} at 09:00` : 'Weekly digest turned off') }}>Done</Button>}>
        <div className="kb-digest">
          <p className="muted small">An email with the top gaps of the week, why each one happened, and the article to write or fix.</p>
          <div className="row between small"><span>Send the weekly digest</span><Switch on={digest.on} label="Send the weekly digest" onChange={(v) => setDigest((d) => ({ ...d, on: v }))} /></div>
          {digest.on && (
            <div className="grid g2">
              <Field label="Day"><Select options={['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']} value={digest.day} onChange={(e) => setDigest((d) => ({ ...d, day: e.target.value }))} /></Field>
              <Field label="Send to"><Select options={['Article owners', 'Rafi Hasan', 'Support team']} value={digest.to} onChange={(e) => setDigest((d) => ({ ...d, to: e.target.value }))} /></Field>
            </div>
          )}
          <div className="ez-meta">Changes save automatically.</div>
        </div>
      </Modal>
    </div>
  )
}

/* ---------------- Languages ---------------- */
function Languages({ section }) {
  const [langs, setLangs] = useStore(languagesStore)
  const articles = useArticles()
  const [ai] = useAi()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const avail = Object.keys(LANGUAGE_CODES).filter((n) => !langs.some((l) => l.name === n))
  const [pick, setPick] = useState(avail[0] ?? '')
  // Coverage is counted from the article list: live articles, their languages, and translations older than the English text.
  const live = articles.filter(isLive)
  const total = live.length
  const outdated = live.flatMap((a) => (a.outdated ?? []).map((lang) => ({ ...a, lang }))).filter((a) => langs.some((l) => l.code === a.lang))
  const rows = langs.map((l) => ({
    ...l, id: l.code,
    translated: l.default ? total : live.filter((a) => a.langs.includes(l.code)).length,
    outdated: outdated.filter((a) => a.lang === l.code).length,
  }))
  // AI translation update: takes one AI credit and clears the outdated flag on the article (Undo puts it back).
  const updateWithAi = (a) => {
    if (!spendCredits()) { toast(OUT_OF_CREDITS, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) }); return }
    const art = articles.find((x) => x.id === a.id)
    const before = art.outdated ?? []
    patchArticle(a.id, { outdated: before.filter((l) => l !== a.lang), updated: art.updated })
    toastUndo(`${a.lang} translation of "${a.title}" updated by AI`, () => patchArticle(a.id, { outdated: before, updated: art.updated }))
  }
  const removeLang = (l) => {
    const index = langs.findIndex((x) => x.code === l.code)
    setLangs((ls) => ls.filter((x) => x.code !== l.code))
    toastUndo(`${l.name} removed from the help center`, () => setLangs((ls) => { const next = ls.filter((x) => x.code !== l.code); next.splice(index, 0, l); return next }))
  }
  const add = () => {
    if (!avail.includes(pick)) return
    setLangs((ls) => [...ls, { code: LANGUAGE_CODES[pick], name: pick, views: '0%' }])
    toast(`${pick} added. Articles stay in English until a translation is published.`)
    setPick(avail.find((n) => n !== pick) ?? ''); setOpen(false)
  }

  return (
    <div>
      <PageHeader title="Languages" subtitle={`${section.label} · visitors see their browser language when a translation exists`}
        actions={<Button variant="primary" icon={Plus} disabled={!avail.length} onClick={() => { setPick(avail[0]); setOpen(true) }}>Add language</Button>} />
      <div className="grid g21">
        <Panel pad={false} title="Help center languages">
          <Table rows={rows} columns={[
            { key: 'name', label: 'Language', render: (l) => <div className="row"><Globe strokeWidth={1.8} size={14} className="faint" aria-hidden="true" /><b>{l.name}</b><span className="ez-meta ez-mono">{l.code}</span>{l.default && <Chip tone="acc">Default</Chip>}</div> },
            { key: 'cov', label: 'Translated', render: (l) => <div style={{ minWidth: 140 }}><div className="row between xs ez-mono"><span>{l.translated} of {total}</span><span className="muted">{total ? Math.round(l.translated / total * 100) : 0}%</span></div><Progress value={total ? l.translated / total * 100 : 0} tone={l.translated === total ? 'ok' : undefined} /></div> },
            { key: 'outdated', label: 'Outdated', render: (l) => l.outdated ? <Chip tone="warn"><span className="ez-mono">{l.outdated}</span></Chip> : <span className="muted">—</span> },
            { key: 'views', label: 'Share of views', align: 'right', render: (l) => <span className="ez-mono">{l.views}</span> },
            { key: 'm', label: '', width: 44, render: (l) => !l.default && (
              <Menu align="right" trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More actions for ${l.name}`} />}>
                <MenuItem icon={Trash2} danger onClick={() => removeLang(l)}>Remove language</MenuItem>
              </Menu>
            ) },
          ]} />
        </Panel>
        <Panel pad={false} title="Translations to update">
          {outdated.map((a) => (
            <div key={`${a.id}-${a.lang}`} className="kb-cat">
              <span className="ez-row__icon ez-mono kb-lang">{a.lang}</span>
              <div className="grow" style={{ minWidth: 0 }}><Link to={articleHref(a.id)} className="small strong truncate kb-cat-link" style={{ display: 'block' }}>{a.title}</Link><div className="ez-meta">English updated <span className="ez-mono">{a.updated}</span></div></div>
              <Button size="sm" icon={Sparkles} onClick={() => updateWithAi(a)}>Update with AI</Button>
            </div>
          ))}
          {outdated.length === 0 && <Empty icon={Globe} title="All caught up">All translations are up to date.</Empty>}
          {outdated.length > 0 && <div className="ez-meta kb-lang-ai">AI rewrites the translation from the current English text, one credit each. <Link to={AI_SETTINGS_HREF} className="kb-link">{aiSourceLine(ai)}</Link></div>}
        </Panel>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Add language" width={440}
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" onClick={add}>Add language</Button></>}>
        <div className="stack">
          <Field label="Language"><Select options={avail} value={pick} onChange={(e) => setPick(e.target.value)} /></Field>
          <div className="small muted">Articles stay in English until a translation is published.</div>
        </div>
      </Modal>
    </div>
  )
}
