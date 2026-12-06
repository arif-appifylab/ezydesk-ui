import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, X, Sparkles, Bold, Italic, Heading2, List, Link2, Image, Code, ThumbsUp, ThumbsDown, ExternalLink, MoreHorizontal, Copy, Trash2, EyeOff, Send, FileText, MessageSquareWarning, CalendarClock } from 'lucide-react'
import { PageHeader, Button, Chip, Tabs, Input, Select, Switch, Avatar, Segmented, Alert, Empty, Menu, MenuItem, MenuSep, Confirm, Modal, Drawer, Checkbox, cx, rowKeys } from '../../components/ui'
import { PRODUCTS, TEAM } from '../../data/mock'
import { useArticles, getArticles, addArticle, patchArticle, removeArticle, restoreArticle, isLive, needsReview, slugOf, REVIEW_EVERY, useFeedback, patchFeedback, FEEDBACK_STATUSES } from '../../data/articles'
import { useAi, aiSourceLine, spendCredits, AI_SETTINGS_HREF, ADD_CREDITS_HREF, OUT_OF_CREDITS } from '../../data/aiCredits'
import { toast, toastUndo, useStore } from '../settings/toast'
import { HELP_PATH } from './data'
import { categoriesStore } from './store'
import { openPortal } from '../crm/flash'
import { newLabel } from '../../data/workspace'

const STATUS_TONE = { Published: 'ok', Draft: undefined, 'Needs review': 'warn', Stale: 'bad', Scheduled: 'info' }
/** The label a row shows: a draft with a publish date reads "Scheduled". */
const statusOf = (a) => (a.status === 'Draft' && a.schedule?.publish ? 'Scheduled' : a.status)
const NEXT_REVIEW = { '3 months': 'Wed 17 Feb', '6 months': 'Mon 17 May', '12 months': 'Wed 17 Nov 2027' }
const PUBLISH_AT = ['Not scheduled', 'Thu 19 Nov · 09:00', 'Fri 20 Nov · 09:00', 'Mon 23 Nov · 09:00', 'Tue 1 Dec · 09:00']
const UNPUBLISH_AT = ['Not scheduled', 'Mon 30 Nov · 23:59', 'Thu 31 Dec · 23:59']
const TEAM_NAMES = TEAM.map((t) => t.name)
const toText = (body) => (body ?? []).join('\n\n')
const toBody = (text) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
const BLANK = { id: null, title: '', category: 'Getting started', product: 'Acme CRM', status: 'Draft', views: 0, helpful: null, votes: 0, langs: ['EN'], updated: 'Not saved yet', author: 'Rafi Hasan', body: [], shownIn: { help: true, widget: true, portal: true } }

export default function Articles({ section }) {
  const rows = useArticles()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('all')
  const [product, setProduct] = useState('All products')
  const [creating, setCreating] = useState(false)
  const feedbackOpen = params.get('feedback') === 'open'
  // Deep links: /kb/articles?article=<id> opens that article, ?q=<text> searches (one exact title match opens too).
  const q = params.get('q') ?? ''
  const editId = params.get('article')
  const setParam = (patch, replace = true) => {
    const p = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    setParams(p, { replace })
  }
  const openArticle = (id) => setParam({ article: String(id) }, false)
  useEffect(() => {
    if (editId && !getArticles().some((a) => String(a.id) === editId)) { toast('That article was not found'); setParam({ article: null }) }
    if (!editId && q) { const hit = getArticles().find((a) => a.title.toLowerCase() === q.toLowerCase()); if (hit) setParam({ article: String(hit.id) }) }
  }, [editId]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => rows
    .filter((a) => tab === 'all' || (tab === 'Needs review' ? needsReview(a) : a.status === tab))
    .filter((a) => product === 'All products' || a.product === product)
    .filter((a) => `${a.title} ${a.category} ${a.product}`.toLowerCase().includes(q.toLowerCase())), [rows, tab, product, q])
  const editing = creating ? BLANK : rows.find((a) => String(a.id) === editId)
  const filtered = tab !== 'all' || product !== 'All products' || q
  const closeEditor = () => { setCreating(false); if (editId) setParam({ article: null }) }

  const save = (fields, verb) => {
    if (creating) addArticle(fields); else patchArticle(editing.id, fields)
    closeEditor()
    toast(verb === 'publish' ? `"${fields.title}" is live where it is switched on` : verb === 'unpublish' ? `"${fields.title}" is a draft again. Customers no longer see it.`
      : fields.status === 'Draft' && fields.schedule?.publish ? `"${fields.title}" publishes ${fields.schedule.publish}` : `"${fields.title}" saved`)
  }
  const setStatus = (a, status) => { patchArticle(a.id, { status }); toast(status === 'Draft' ? `"${a.title}" unpublished. Customers no longer see it.` : `"${a.title}" is live where it is switched on`) }
  const duplicate = ({ id: _id, ...a }) => { const copy = addArticle({ ...a, title: `${a.title} (copy)`, slug: `${a.slug}-copy`, status: 'Draft', views: 0, helpful: null, votes: 0, feedback: undefined }); toast('Copy saved as a draft', { label: 'Open', onClick: () => openArticle(copy.id) }) }
  const remove = (a) => { const index = getArticles().findIndex((x) => x.id === a.id); removeArticle(a.id); toastUndo(`"${a.title}" deleted`, () => restoreArticle(a, index)) }

  return (
    <div>
      <PageHeader title="Articles" subtitle={`${section.label} · help.acme.com`}
        actions={<>
          <Button variant="ghost" icon={MessageSquareWarning} onClick={() => setParam({ feedback: 'open' }, false)}>Reader feedback</Button>
          <Button icon={ExternalLink} onClick={() => openPortal('#/help')} title="Opens the help center in the client portal, in a new tab">View help center</Button>
          <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>{newLabel('kb')}</Button>
        </>} />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'all', label: 'All' }, { id: 'Published', label: 'Published' },
        { id: 'Draft', label: 'Drafts' }, { id: 'Needs review', label: 'Needs review' },
      ]} />
      <div className="ez-table-wrap">
        <div className="ez-table-toolbar">
          <div className="kb-search"><Input icon={Search} placeholder="Search title or category" value={q} onChange={(e) => setParam({ q: e.target.value })} aria-label="Search articles" /></div>
          <div className="kb-product"><Select options={['All products', ...PRODUCTS.map((p) => p.name)]} value={product} onChange={(e) => setProduct(e.target.value)} aria-label="Product" /></div>
          {filtered && <Button size="sm" variant="ghost" onClick={() => { setTab('all'); setProduct('All products'); setParam({ q: null }) }}>Reset filters</Button>}
        </div>
        {list.length === 0 ? (
          <Empty icon={filtered ? Search : FileText} title={filtered ? 'No articles match' : 'No articles yet'}
            action={filtered ? <Button size="sm" onClick={() => { setTab('all'); setProduct('All products'); setParam({ q: null }) }}>Reset filters</Button> : <Button size="sm" icon={Plus} onClick={() => setCreating(true)}>{newLabel('kb')}</Button>}>
            {filtered ? 'Try another search, tab or product.' : 'Write the first article for your help center.'}
          </Empty>
        ) : (
          <div className="ez-table-scroll">
            <table className="ez-table kb-table">
              <thead><tr><th>Article</th><th>Category</th><th>Status</th><th style={{ textAlign: 'right' }}>Views (30d)</th><th style={{ textAlign: 'right' }}>Helpful</th><th className="kb-hide-md">Languages</th><th className="kb-hide-md" style={{ textAlign: 'right' }}>Updated</th><th style={{ width: 44 }} /></tr></thead>
              <tbody>
                {list.map((a) => (
                  <tr key={a.id} className="clickable" onClick={() => openArticle(a.id)} {...rowKeys(() => openArticle(a.id))}>
                    <td><div className="ez-row-title">{a.title}</div><div className="ez-meta">{a.product} · by {a.author}</div></td>
                    <td className="muted small">{a.category}</td>
                    <td><Chip tone={STATUS_TONE[statusOf(a)]} title={a.schedule?.publish && a.status === 'Draft' ? `Publishes ${a.schedule.publish}` : needsReview(a) ? a.review?.reason : undefined}>{statusOf(a)}</Chip></td>
                    <td className="ez-num">{a.views ? a.views.toLocaleString() : '—'}</td>
                    <td className="ez-num">{a.helpful == null ? '—' : <><span className={cx('kb-helpful', a.helpful < 75 && 'warn')}>{a.helpful}%</span> of {a.votes}</>}</td>
                    <td className="kb-hide-md ez-mono kb-langs">{a.langs.join(' · ')}</td>
                    <td className="kb-hide-md ez-num">{a.updated}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <Menu align="right" trigger={<Button size="sm" variant="ghost" iconOnly icon={MoreHorizontal} aria-label={`More actions for ${a.title}`} />}>
                        <MenuItem icon={Copy} onClick={() => duplicate(a)}>Duplicate</MenuItem>
                        {isLive(a) ? <MenuItem icon={EyeOff} onClick={() => setStatus(a, 'Draft')}>Unpublish</MenuItem> : <MenuItem icon={Send} onClick={() => setStatus(a, 'Published')}>Publish</MenuItem>}
                        <MenuSep />
                        <MenuItem icon={Trash2} danger onClick={() => remove(a)}>Delete</MenuItem>
                      </Menu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && <Editor key={editing.id ?? 'new'} a={editing} onClose={closeEditor} onSave={save} />}
      <FeedbackInbox open={feedbackOpen} onClose={() => setParam({ feedback: null })} onArticle={(id) => setParam({ feedback: null, article: String(id) }, false)} />
    </div>
  )
}

const SURFACES = [['help', 'Public help center'], ['widget', 'Chat widget'], ['portal', 'Client portal'], ['ai', 'AI agent answers']]
const initialFields = (a) => ({
  title: a.title, text: toText(a.body), category: a.category, product: a.product, author: a.author, shownIn: { ai: true, ...a.shownIn },
  review: { every: 'Off', due: '', reason: '', ...a.review }, schedule: { ...a.schedule },
})

function Editor({ a, onClose, onSave }) {
  const isNew = a.id == null
  const navigate = useNavigate()
  const [ai] = useAi()
  const feedback = useFeedback().filter((x) => x.articleId === a.id)
  const [cats] = useStore(categoriesStore)
  const [f, setF] = useState(() => initialFields(a))
  const [dirty, setDirty] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [side, setSide] = useState('settings')
  const [lang, setLang] = useState('EN')
  const [drafting, setDrafting] = useState(false)
  const [aiDrafted, setAiDrafted] = useState(false)
  const [flagAsk, setFlagAsk] = useState(null) // { status, verb, langs: [codes to flag] } before saving a changed article that has translations
  const bodyRef = useRef(null)
  const set = (patch) => { setF((x) => ({ ...x, ...patch })); setDirty(true) }
  const tryClose = () => (dirty ? setLeaving(true) : onClose())
  const tryCloseRef = useRef(tryClose)
  tryCloseRef.current = tryClose

  // Wrap the selected text (or put a placeholder at the cursor), like a normal editor toolbar.
  const wrap = (pre, post = pre, placeholder = 'text') => {
    const el = bodyRef.current
    const start = el?.selectionStart ?? f.text.length
    const end = el?.selectionEnd ?? f.text.length
    const inner = f.text.slice(start, end) || placeholder
    set({ text: f.text.slice(0, start) + pre + inner + post + f.text.slice(end) })
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + pre.length, start + pre.length + inner.length) })
  }
  const FORMAT = [[Heading2, 'Heading', () => wrap('## ', '', 'Heading')], [Bold, 'Bold', () => wrap('**')], [Italic, 'Italic', () => wrap('_')], [List, 'Bulleted list', () => wrap('- ', '', 'List item')], [Link2, 'Link', () => wrap('[', '](https://help.acme.com/)', 'link text')], [Image, 'Image', () => wrap('![', '](image.png)', 'Screenshot')], [Code, 'Code', () => wrap('`')]]

  useEffect(() => {
    // Escape closes the editor, but not while a dialog is open or a menu has it.
    const h = (e) => { if (e.key === 'Escape' && !document.querySelector('.vela-overlay')) tryCloseRef.current() }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [])

  // Draft with AI: runs on the workspace's AI credits (or its own API key). Replacing text can be undone.
  const aiDraft = () => {
    if (!spendCredits()) { toast(OUT_OF_CREDITS, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) }); return }
    const before = f.text
    setDrafting(true)
    setTimeout(() => {
      const topic = f.title.trim() || 'this'
      set({ text: `${topic} takes a few steps in ${f.product}.\n\n1. Open Settings and find the ${f.category.toLowerCase()} section.\n2. Choose the option you need and check the preview.\n3. Save. Changes apply to everyone in your workspace.\n\nIf something looks different on your screen, message us in chat and we will help.` })
      setDrafting(false); setAiDrafted(true)
      if (before.trim()) toastUndo('Text replaced with an AI draft', () => { setF((x) => ({ ...x, text: before })); setAiDrafted(false) })
    }, 700)
  }
  const fields = (status) => ({
    title: f.title.trim() || 'Untitled article', body: toBody(f.text), category: f.category, product: f.product, author: f.author, shownIn: f.shownIn, status,
    slug: slugOf(f.title.trim() || 'untitled-article'), review: f.review, schedule: status === 'Draft' ? f.schedule : { unpublish: f.schedule.unpublish },
  })
  const live = isLive(a)
  const others = a.langs.filter((l) => l !== 'EN')
  const textChanged = toText(a.body) !== f.text
  /** Save; a changed live article with translations first asks which translations to flag as outdated (Zendesk). */
  const commit = (status, verb) => {
    if (!isNew && textChanged && others.length && status !== 'Draft') { setFlagAsk({ status, verb, langs: others.filter((l) => !(a.outdated ?? []).includes(l)) }); return }
    onSave(fields(status), verb)
  }
  const finishFlag = (flag) => {
    const { status, verb, langs } = flagAsk
    setFlagAsk(null)
    onSave({ ...fields(status), outdated: flag ? [...new Set([...(a.outdated ?? []), ...langs])] : a.outdated }, verb)
  }
  const reviewed = () => onSave({ ...fields('Published'), review: { ...f.review, due: NEXT_REVIEW[f.review.every] ?? '' } }, 'save')
  const catNames = [...new Set([...cats.filter((c) => c.product === f.product).map((c) => c.name), f.category])]
  const path = HELP_PATH[PRODUCTS.find((p) => p.name === f.product)?.id] ?? 'crm'
  const outdated = (a.outdated ?? []).includes(lang)
  // Manual "flag as outdated" / "mark as up to date" for one translation (saves at once, with Undo).
  const flagLang = (on) => {
    const before = a.outdated ?? []
    patchArticle(a.id, { outdated: on ? [...new Set([...before, lang])] : before.filter((l) => l !== lang), updated: a.updated })
    toastUndo(on ? `${lang} translation flagged as outdated` : `${lang} translation marked as up to date`, () => patchArticle(a.id, { outdated: before, updated: a.updated }))
  }
  const aiTranslate = () => {
    if (!spendCredits()) { toast(OUT_OF_CREDITS, { label: 'Add credits', onClick: () => navigate(ADD_CREDITS_HREF) }); return }
    const before = a.outdated ?? []
    patchArticle(a.id, { outdated: before.filter((l) => l !== lang), updated: a.updated })
    toastUndo(`${lang} translation updated by AI from the English text`, () => patchArticle(a.id, { outdated: before, updated: a.updated }))
  }
  const versions = [
    { v: 'Current', who: a.author, when: a.updated, note: isNew ? 'Not saved yet' : 'Latest saved version' },
    ...(live && !isNew ? [{ v: 'v1', who: a.author, when: 'First published', note: 'The version that first went live' }] : []),
  ]
  const label = isNew ? 'New draft' : statusOf(a)
  const ups = Math.round(a.votes * (a.helpful ?? 0) / 100)

  return (
    <>
      <div className="ez-sheet-scrim" onClick={tryClose} />
      <aside className="ez-sheet kb-sheet" role="dialog" aria-modal="true" aria-label={isNew ? 'New article' : 'Edit article'}>
        <header className="kb-sheet-head">
          <div className="row grow" style={{ minWidth: 0 }}>
            <Chip tone={STATUS_TONE[label]}>{label}</Chip>
            <span className="small muted truncate">{f.product} · {f.category}{dirty ? ' · Unsaved changes' : ''}</span>
          </div>
          {a.langs.length > 1 && <Segmented items={a.langs.map((l) => ({ id: l, label: l }))} value={lang} onChange={setLang} />}
          {live ? (
            <>
              <Button size="sm" variant="ghost" onClick={() => onSave(fields('Draft'), 'unpublish')}>Unpublish</Button>
              {needsReview(a) && <Button size="sm" onClick={reviewed}>Mark as reviewed</Button>}
              <Button size="sm" variant="primary" onClick={() => commit(needsReview(a) && !dirty ? a.status : 'Published', 'save')}>Update article</Button>
            </>
          ) : (
            <>
              <Button size="sm" onClick={() => onSave(fields('Draft'), 'save')}>{f.schedule.publish ? 'Save schedule' : 'Save draft'}</Button>
              <Button size="sm" variant="primary" onClick={() => commit('Published', 'publish')}>Publish now</Button>
            </>
          )}
          <Button size="sm" variant="ghost" iconOnly icon={X} onClick={tryClose} aria-label="Close" />
        </header>
        <div className="kb-sheet-body">
          <section className="kb-editor">
            <div className="kb-tools">
              {FORMAT.map(([I, lab, fn]) => <Button key={lab} size="sm" variant="ghost" iconOnly icon={I} aria-label={lab} title={lab} onClick={fn} />)}
              <span className="grow" />
              <Button size="sm" icon={Sparkles} onClick={aiDraft} disabled={drafting}>{drafting ? 'Drafting…' : 'Draft with AI'}</Button>
            </div>
            {aiDrafted && <div className="ez-meta kb-ai-line"><Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />Drafted by AI from the title, product and recent chat answers. Review before publishing. <Link to={AI_SETTINGS_HREF}>{aiSourceLine(ai)}</Link></div>}
            {!isNew && needsReview(a) && (
              <Alert tone={a.status === 'Stale' ? 'danger' : 'warning'} className="kb-banner">
                {a.status === 'Stale' ? 'Review overdue' : 'Review due'} since {a.review?.due}. {a.review?.reason}
              </Alert>
            )}
            <input className="kb-title" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Article title" aria-label="Article title" autoFocus={isNew} />
            {lang !== 'EN' && (
              <Alert tone={outdated ? 'warning' : 'info'} className="kb-banner">
                <div>{outdated ? `The ${lang} translation is older than the English text.` : `The ${lang} translation is up to date.`} The text below is the English source.</div>
                <div className="row" style={{ gap: 6, marginTop: 6 }}>
                  {outdated
                    ? <><Button size="sm" icon={Sparkles} onClick={aiTranslate}>Update with AI</Button><Button size="sm" variant="ghost" onClick={() => flagLang(false)}>Mark as up to date</Button></>
                    : <Button size="sm" variant="ghost" onClick={() => flagLang(true)}>Flag as outdated</Button>}
                </div>
                {outdated && <div className="ez-meta kb-ai-hint">Update with AI uses one credit. <Link to={AI_SETTINGS_HREF}>{aiSourceLine(ai)}</Link></div>}
              </Alert>
            )}
            <textarea ref={bodyRef} className="kb-body" value={f.text} onChange={(e) => set({ text: e.target.value })} aria-label="Article text" placeholder="Start writing. Leave an empty line between paragraphs." />
          </section>
          <aside className="kb-side">
            <Segmented items={[{ id: 'settings', label: 'Settings' }, { id: 'versions', label: 'Versions' }, { id: 'ratings', label: 'Ratings' }]} value={side} onChange={setSide} />
            {side === 'settings' && (
              <div className="stack" style={{ marginTop: 14 }}>
                <label className="kb-lab">Product<Select options={PRODUCTS.map((p) => p.name)} value={f.product} onChange={(e) => set({ product: e.target.value, category: cats.find((c) => c.product === e.target.value)?.name ?? f.category })} /></label>
                <label className="kb-lab">Category<Select options={catNames} value={f.category} onChange={(e) => set({ category: e.target.value })} /></label>
                <div>
                  <div className="kb-lab" style={{ marginBottom: 6 }}>Shown in</div>
                  <div className="stack sm">
                    {SURFACES.map(([k, lab]) => (
                      <div key={k} className="row between small"><span>{lab}</span><Switch on={f.shownIn[k] !== false} label={lab} onChange={(v) => set({ shownIn: { ...f.shownIn, [k]: v } })} /></div>
                    ))}
                  </div>
                  <div className="ez-meta" style={{ marginTop: 6, whiteSpace: 'normal' }}>Only published articles are shown to customers.</div>
                </div>
                <label className="kb-lab">Owner<Select options={[...new Set([...TEAM_NAMES, f.author])]} value={f.author} onChange={(e) => set({ author: e.target.value })} /></label>
                <div className="divider" style={{ margin: 0 }} />
                <div className="kb-lab"><span className="row" style={{ gap: 4 }}><CalendarClock size={14} strokeWidth={1.8} aria-hidden="true" />Schedule</span></div>
                {live
                  ? <label className="kb-lab">Unpublish on<Select options={UNPUBLISH_AT} value={f.schedule.unpublish ?? UNPUBLISH_AT[0]} onChange={(e) => set({ schedule: { ...f.schedule, unpublish: e.target.value === UNPUBLISH_AT[0] ? undefined : e.target.value } })} /></label>
                  : <label className="kb-lab">Publish on<Select options={PUBLISH_AT} value={f.schedule.publish ?? PUBLISH_AT[0]} onChange={(e) => set({ schedule: { ...f.schedule, publish: e.target.value === PUBLISH_AT[0] ? undefined : e.target.value } })} /></label>}
                <div className="ez-meta" style={{ whiteSpace: 'normal' }}>Times are GMT+6.{others.length ? ' You are asked about translations when it goes live.' : ''}</div>
                <div className="divider" style={{ margin: 0 }} />
                <label className="kb-lab">Review every<Select options={REVIEW_EVERY} value={f.review.every} onChange={(e) => set({ review: { ...f.review, every: e.target.value, due: e.target.value === 'Off' ? '' : (f.review.due || NEXT_REVIEW[e.target.value]) } })} /></label>
                {f.review.every !== 'Off' && (
                  <>
                    <label className="kb-lab">Reason<Input value={f.review.reason} onChange={(e) => set({ review: { ...f.review, reason: e.target.value } })} placeholder="What might change" /></label>
                    <div className="ez-meta" style={{ whiteSpace: 'normal' }}>Next review <span className="ez-mono">{f.review.due || NEXT_REVIEW[f.review.every]}</span>. {f.author} gets a reminder; the article moves to Needs review, and to Stale a month later.</div>
                  </>
                )}
                <div className="xs muted" style={{ overflowWrap: 'anywhere' }}>URL: help.acme.com/{path}/{slugOf(f.title) || 'untitled-article'}</div>
              </div>
            )}
            {side === 'versions' && (
              <div className="stack sm" style={{ marginTop: 14 }}>
                {versions.map((v) => (
                  <div key={v.v} className="kb-version">
                    <Avatar name={v.who} size={24} />
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="small"><b className="ez-mono">{v.v}</b> <span className="muted ez-mono">· {v.when}</span></div>
                      <div className="xs muted truncate">{v.note}</div>
                    </div>
                    {v.v === 'Current' && dirty && !isNew && <Button size="sm" variant="ghost" onClick={() => { setF(initialFields(a)); setDirty(false); setAiDrafted(false) }}>Restore</Button>}
                  </div>
                ))}
                <div className="ez-meta" style={{ whiteSpace: 'normal' }}>Restore puts back the last saved text and settings.</div>
              </div>
            )}
            {side === 'ratings' && (
              a.votes ? (
                <div className="stack" style={{ marginTop: 14 }}>
                  <div><div className="ez-stat">{a.helpful}%</div><div className="xs muted">found this helpful · <span className="ez-mono">{a.votes}</span> votes in 30 days</div></div>
                  <div className="row small ez-mono"><ThumbsUp strokeWidth={1.8} size={14} className="ok" aria-hidden="true" />{ups}<ThumbsDown strokeWidth={1.8} size={14} className="bad" style={{ marginLeft: 10 }} aria-hidden="true" />{a.votes - ups}</div>
                  <div className="divider" style={{ margin: 0 }} />
                  <div className="kb-lab">Feedback from “No” votes</div>
                  {feedback.map((x) => (
                    <div key={x.id} className="kb-quote">
                      <div className="row between"><span className="small strong">{x.reason}</span><Chip tone={x.status === 'Done' ? 'ok' : x.status === 'New' ? 'info' : undefined}>{x.status}</Chip></div>
                      {x.comment && <div className="small">{x.comment}</div>}
                      <div className="xs muted">{x.from} · {x.surface} · {x.at}</div>
                    </div>
                  ))}
                  {feedback.length === 0 && <div className="small muted">No written feedback in the last 30 days.</div>}
                </div>
              ) : <div className="small muted" style={{ marginTop: 14 }}>No ratings yet. Ratings start once the article is published.</div>
            )}
          </aside>
        </div>
      </aside>
      <Confirm open={leaving} onClose={() => setLeaving(false)} onConfirm={onClose} title="Discard changes?" confirmLabel="Discard changes" cancelLabel="Keep editing" danger>
        Your edits to this article have not been saved.
      </Confirm>
      <Modal open={!!flagAsk} onClose={() => setFlagAsk(null)} title="Flag translations as outdated?" width={460}
        footer={<><Button onClick={() => finishFlag(false)}>Update English only</Button><Button variant="primary" disabled={!flagAsk?.langs.length} onClick={() => finishFlag(true)}>Flag and update</Button></>}>
        {flagAsk && (
          <div className="stack sm">
            <p className="muted small">The English text changed. Flagged translations show in Languages until someone updates them.</p>
            {others.map((l) => {
              const already = (a.outdated ?? []).includes(l)
              return (
                <div key={l} className="row between small"><span><span className="ez-mono">{l}</span>{already ? <span className="muted"> · already outdated</span> : null}</span>
                  {!already && <Checkbox checked={flagAsk.langs.includes(l)} label={`Flag ${l}`} onChange={(v) => setFlagAsk((x) => ({ ...x, langs: v ? [...x.langs, l] : x.langs.filter((y) => y !== l) }))} />}</div>
              )
            })}
          </div>
        )}
      </Modal>
    </>
  )
}

/* Reader feedback inbox: "No" votes with a reason, from the portal, the widget and the public help center. */
function FeedbackInbox({ open, onClose, onArticle }) {
  const items = useFeedback()
  const articles = useArticles()
  const [view, setView] = useState('open')
  const list = items.filter((x) => (view === 'open' ? x.status !== 'Done' : x.status === 'Done'))
  const set = (x, patch, msg) => { const before = { status: x.status, assignee: x.assignee }; patchFeedback(x.id, patch); if (msg) toastUndo(msg, () => patchFeedback(x.id, before)) }
  return (
    <Drawer open={open} onClose={onClose} title="Reader feedback">
      <div className="stack">
        <div className="ez-chip-tabs" role="tablist" aria-label="Feedback view">
          <button type="button" role="tab" className="ez-chip-tab" aria-selected={view === 'open'} onClick={() => setView('open')}>To do</button>
          <button type="button" role="tab" className="ez-chip-tab" aria-selected={view === 'done'} onClick={() => setView('done')}>Done</button>
        </div>
        {list.length === 0 && <Empty icon={MessageSquareWarning} title={view === 'open' ? 'Nothing to do' : 'Nothing done yet'}>Readers who vote “No” on an article are asked why. Their answers land here.</Empty>}
        {list.map((x) => {
          const art = articles.find((y) => y.id === x.articleId)
          return (
            <div key={x.id} className="kb-fb">
              <button type="button" className="kb-link kb-fb-title" onClick={() => art && onArticle(art.id)}>{art?.title ?? 'Deleted article'}</button>
              <div className="small strong">{x.reason}</div>
              {x.comment && <div className="small">{x.comment}</div>}
              <div className="xs muted">{x.from} · {x.surface} · {x.at}</div>
              <div className="row" style={{ gap: 8, marginTop: 4 }}>
                <div className="kb-fb-sel"><Select options={FEEDBACK_STATUSES} value={x.status} aria-label="Status" onChange={(e) => set(x, { status: e.target.value }, e.target.value === 'Done' ? 'Feedback marked as done' : null)} /></div>
                <div className="kb-fb-sel"><Select options={['Unassigned', ...TEAM_NAMES]} value={x.assignee ?? 'Unassigned'} aria-label="Assignee" onChange={(e) => set(x, { assignee: e.target.value === 'Unassigned' ? null : e.target.value, status: x.status === 'New' && e.target.value !== 'Unassigned' ? 'In progress' : x.status })} /></div>
              </div>
            </div>
          )
        })}
      </div>
    </Drawer>
  )
}
