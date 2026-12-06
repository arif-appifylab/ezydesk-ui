import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { cardHref, requestHref } from '../projects/toast'
import { getCard } from '../projects/store'
import { findRequest } from '../tickets/store'
import { Plus, ChevronDown, ChevronRight, SquareKanban, Ticket, FileText, Target, Pencil, Link2, X, MessageSquareText } from 'lucide-react'
import { PageHeader, Panel, Button, Chip, Avatar, Segmented, Progress, Modal, Field, Input, Select, Empty, Textarea } from '../../components/ui'
import { toast, toastUndo, useStore } from '../settings/toast'
import { goalsStore, patchGoal, CADENCES, nextUpdateDue, setGoalCadence, postGoalUpdate } from './store'
import { useTasks } from '../../data/tasks'
import { dayLabel } from './data'

const SW = 1.8

const STATUS = { on: ['On track', 'ok'], risk: ['At risk', 'warn'], behind: ['Behind', 'bad'], done: ['Done', 'acc'] }
const KR_STATUS = [['on', 'On track'], ['risk', 'At risk'], ['behind', 'Behind'], ['done', 'Done']]
const EMPTY = { title: '', owner: 'Rafi Hasan', team: 'Customer Support', kr: '', quarter: 'Q4 2026', parent: '' }
const PROGRESS_FROM = [['krs', 'Key results'], ['subgoals', 'Sub-goals'], ['links', 'Linked work']]
const DONE = /done|deployed|resolved|closed|solved/i

/** Live status of a linked card or request (falls back to the stored one for docs). */
function liveStatus([kind, id, , st]) {
  if (kind === 'card') { const c = getCard(id); return c ? (c.status ?? c.list ?? st) : st }
  if (kind === 'ticket') { const r = findRequest(Number(id.replace('#', ''))); return r?.status ?? st }
  return st
}
/** Progress 0–100 and where it comes from. */
function goalProgress(g, all) {
  const subs = all.filter((x) => x.parent === g.id)
  if (g.progressFrom === 'subgoals' && subs.length) return { p: Math.round(subs.reduce((n, x) => n + goalProgress(x, all).p, 0) / subs.length), from: `${subs.length} sub-goal${subs.length === 1 ? '' : 's'}` }
  if (g.progressFrom === 'links' && g.links.length) { const d = g.links.filter((l) => DONE.test(liveStatus(l))).length; return { p: Math.round((d / g.links.length) * 100), from: `${d} of ${g.links.length} linked items done` } }
  return { p: g.krs.length ? Math.round(g.krs.reduce((n, k) => n + k.p, 0) / g.krs.length) : 0, from: `${g.krs.length} key results` }
}

/** "WEB-232" or "#1040" → a link row, or null when no such card or request exists. */
function resolveLink(text) {
  const v = text.trim().toUpperCase()
  if (/^(WEB|MOB|PAY)-\d+$/.test(v)) { const c = getCard(v); return c ? ['card', v, c.title, c.status ?? c.list ?? 'Open'] : null }
  const m = v.match(/^#?(\d{4})$/)
  if (m) { const r = findRequest(Number(m[1])); return r ? ['ticket', `#${m[1]}`, r.subject, r.status] : null }
  return null
}

export default function Goals() {
  const [q, setQ] = useState('Q4 2026')
  const [team, setTeam] = useState('All teams')
  const [open, setOpen] = useState({ g1: true })
  const [create, setCreate] = useState(false)
  const [goals, setGoals] = useStore(goalsStore)
  const [form, setForm] = useState(EMPTY)
  const [kr, setKr] = useState(null)     // { goal, index (-1 = new), t, cur, p, status }
  const [link, setLink] = useState(null) // { goal, text, error }
  const [update, setUpdate] = useState(null) // { goal, status, text }
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  useTasks() // the update reminders live in My work
  useEffect(() => {
    const id = params.get('goal'); if (!id) return
    const qq = Object.keys(goalsStore.get()).find((k) => goalsStore.get()[k].some((g) => g.id === id))
    if (qq) { setQ(qq); setOpen((o) => ({ ...o, [id]: true })) }
    setParams({}, { replace: true })
  }, [params, setParams])
  const quarter = goals[q] ?? []
  const shownIds = new Set(quarter.filter((g) => team === 'All teams' || g.team === team || g.team === 'Whole organization').map((g) => g.id))
  // Sub-goals sit inside their parent when the parent is shown.
  const list = quarter.filter((g) => shownIds.has(g.id) && !(g.parent && shownIds.has(g.parent)))
  const sendUpdate = () => {
    const g = quarter.find((x) => x.id === update.goal)
    const undo = postGoalUpdate(update.goal, update)
    setUpdate(null)
    const next = nextUpdateDue({ ...g, updates: [{ date: '2026-11-17' }] })
    toastUndo(`Update posted${next ? `. Next one due ${dayLabel(next)}` : ''}`, undo)
  }
  const openLink = (kind, id) => (kind === 'card' ? navigate(cardHref(id)) : kind === 'doc' ? navigate('/docs/support?doc=shift-handover-guide') : navigate(requestHref(id)))

  const saveKr = () => {
    const row = { t: kr.t.trim(), cur: kr.cur.trim() || 'Not started', p: Math.max(0, Math.min(100, Number(kr.p) || 0)), status: kr.status }
    patchGoal(kr.goal, (g) => ({ ...g, krs: kr.index < 0 ? [...g.krs, row] : g.krs.map((k, i) => (i === kr.index ? row : k)) }))
    setKr(null)
  }
  const removeKr = () => {
    const before = goalsStore.get()
    patchGoal(kr.goal, (g) => ({ ...g, krs: g.krs.filter((_, i) => i !== kr.index) }))
    setKr(null)
    toastUndo('Key result removed', () => goalsStore.set(before))
  }
  const addLink = () => {
    const row = resolveLink(link.text)
    if (!row) { setLink((l) => ({ ...l, error: 'No card or request with that id' })); return }
    patchGoal(link.goal, (g) => (g.links.some((x) => x[1] === row[1]) ? g : { ...g, links: [...g.links, row] }))
    setLink(null)
  }
  const unlink = (gid, id) => {
    const before = goalsStore.get()
    patchGoal(gid, (g) => ({ ...g, links: g.links.filter((x) => x[1] !== id) }))
    toastUndo(`${id} unlinked`, () => goalsStore.set(before))
  }

  return (
    <div>
      <PageHeader title="Goals" subtitle="Objectives and key results, linked to cards and requests"
        actions={<Button size="sm" variant="primary" icon={Plus} onClick={() => setCreate(true)}>New goal</Button>} />
      <div className="row wrap between team-toolbar">
        <Segmented size="sm" items={Object.keys(goals)} value={q} onChange={setQ} />
        <div className="team-w-190"><Select options={['All teams', 'Customer Support', 'Engineering', 'Sales']} value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Team" /></div>
      </div>

      <div className="stack">
        {list.map((g) => {
          const { p: avg, from } = goalProgress(g, quarter)
          const subs = quarter.filter((x) => x.parent === g.id)
          const isOpen = open[g.id]
          const next = nextUpdateDue(g)
          const last = g.updates?.[0]
          return (
            <Panel key={g.id} pad={false}>
              <button className="team-goal-head" aria-expanded={!!isOpen} onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))}>
                {isOpen ? <ChevronDown size={16} strokeWidth={SW} aria-hidden="true" /> : <ChevronRight size={16} strokeWidth={SW} aria-hidden="true" />}
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="ez-row-title">{g.title}</div>
                  <div className="row xs muted"><Avatar name={g.owner} size={24} />{g.owner} · {g.team} · progress from {from}</div>
                </div>
                <div className="team-hide-sm" style={{ width: 140 }}><Progress value={avg} tone={STATUS[g.status][1] === 'acc' ? undefined : STATUS[g.status][1]} /></div>
                <span className="small ez-mono team-pct">{avg}%</span>
                <Chip tone={STATUS[g.status][1]}>{STATUS[g.status][0]}</Chip>
              </button>
              {isOpen && (
                <div className="team-goal-body">
                  <div className="row wrap team-goal-actions">
                    <span className="xs muted">Progress from</span>
                    <div className="team-w-140"><select className="vela-input ez-kit-control ez-kit-select select" aria-label="Progress from" value={g.progressFrom ?? 'krs'} onChange={(e) => patchGoal(g.id, (x) => ({ ...x, progressFrom: e.target.value }))}>
                      {PROGRESS_FROM.map(([id, l]) => <option key={id} value={id} disabled={(id === 'subgoals' && !subs.length) || (id === 'links' && !g.links.length)}>{l}</option>)}
                    </select></div>
                    <span className="xs muted">Status updates</span>
                    <div className="team-w-160"><select className="vela-input ez-kit-control ez-kit-select select" aria-label="Status update reminders" value={g.every ?? 'off'} onChange={(e) => { setGoalCadence(g.id, e.target.value); toast(e.target.value === 'off' ? 'Update reminders off' : `${g.owner.split(' ')[0]} gets a reminder in My work before each update`) }}>
                      {CADENCES.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
                    </select></div>
                  </div>
                  <div className="team-goal-update">
                    <div className="row between wrap">
                      <span className="xs muted">{last ? `Last update ${dayLabel(last.date)} · ${last.by}` : 'No status update yet'}{next ? ` · next due ${dayLabel(next)}` : ''}</span>
                      <Button size="sm" icon={MessageSquareText} onClick={() => setUpdate({ goal: g.id, status: g.status, text: '' })}>Post update</Button>
                    </div>
                    {last && <p className="small">{last.text}</p>}
                  </div>
                  {subs.length > 0 && <div className="ez-overline team-overline team-linked">Sub-goals</div>}
                  {subs.map((x) => { const sp = goalProgress(x, quarter).p; return (
                    <div key={x.id} className="team-kr team-goal-sub">
                      <div className="grow" style={{ minWidth: 0 }}><div className="small">{x.title}</div><div className="xs muted">{x.owner} · {x.krs.length} key results</div></div>
                      <div className="team-w-120 team-hide-sm"><Progress value={sp} /></div>
                      <span className="xs ez-mono team-pct">{sp}%</span>
                      <Chip tone={STATUS[x.status][1]}>{STATUS[x.status][0]}</Chip>
                    </div>
                  ) })}
                  <div className="ez-overline team-overline team-linked">Key results</div>
                  {g.krs.length === 0 && <div className="small muted team-kr">No key results yet.</div>}
                  {g.krs.map((k, i) => (
                    <div key={k.t} className="team-kr">
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className="small">{k.t}</div>
                        <div className="xs muted">{k.cur}</div>
                      </div>
                      <div className="team-w-120 team-hide-sm"><Progress value={k.p} /></div>
                      <span className="xs ez-mono team-pct">{k.p}%</span>
                      {(k.status === 'risk' || k.status === 'behind') && <Chip tone={STATUS[k.status][1]}>{STATUS[k.status][0]}</Chip>}
                      <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Update key result: ${k.t}`} onClick={() => setKr({ goal: g.id, index: i, ...k })} />
                    </div>
                  ))}
                  <div className="row team-goal-actions">
                    <Button size="sm" variant="ghost" icon={Plus} onClick={() => setKr({ goal: g.id, index: -1, t: '', cur: '', p: 0, status: 'on' })}>Add key result</Button>
                    <Button size="sm" variant="ghost" icon={Link2} onClick={() => setLink({ goal: g.id, text: '', error: null })}>Link work</Button>
                  </div>
                  <div className="ez-overline team-overline team-linked">Linked work</div>
                  {!g.links.length && <div className="small muted">Nothing linked yet.</div>}
                  {g.links.map((l) => {
                    const [kind, id, title] = l
                    const st = liveStatus(l)
                    const Icon = kind === 'card' ? SquareKanban : kind === 'doc' ? FileText : Ticket
                    return (
                      <div key={id + title} className="row team-linkwrap">
                        <button className="row small team-linkrow" onClick={() => openLink(kind, id)} title={`Open ${id}`}>
                          <Icon size={16} strokeWidth={SW} aria-hidden="true" />
                          <span className="ez-mono xs muted">{id}</span><span className="grow truncate">{title}</span><span className="xs muted">{st}</span>
                        </button>
                        <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Unlink ${id}`} onClick={() => unlink(g.id, id)} />
                      </div>
                    )
                  })}
                </div>
              )}
            </Panel>
          )
        })}
        {list.length === 0 && <Panel pad={false}><Empty icon={Target} title="No goals" action={<Button icon={Plus} onClick={() => setCreate(true)}>New goal</Button>}>No goals for this team in {q}.</Empty></Panel>}
      </div>

      <Modal open={!!kr} onClose={() => setKr(null)} title={kr?.index < 0 ? 'Add key result' : 'Update key result'}
        footer={kr && <>
          {kr.index >= 0 && <Button variant="ghost" onClick={removeKr}>Remove</Button>}
          <span className="grow" />
          <Button onClick={() => setKr(null)}>Cancel</Button>
          <Button variant="primary" disabled={!kr.t.trim()} onClick={saveKr}>{kr.index < 0 ? 'Add key result' : 'Save key result'}</Button>
        </>}>
        {kr && (
          <div className="stack">
            <Field label="Key result"><Input autoFocus value={kr.t} onChange={(e) => setKr((k) => ({ ...k, t: e.target.value }))} placeholder="e.g. First reply under 3 min on all shifts" /></Field>
            <Field label="Current value"><Input value={kr.cur} onChange={(e) => setKr((k) => ({ ...k, cur: e.target.value }))} placeholder="e.g. 2m 40s" /></Field>
            <div className="grid g2">
              <Field label="Progress (%)"><Input type="number" min={0} max={100} value={kr.p} onChange={(e) => setKr((k) => ({ ...k, p: e.target.value }))} /></Field>
              <Field label="Status">
                <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Status" value={kr.status} onChange={(e) => setKr((k) => ({ ...k, status: e.target.value }))}>
                  {KR_STATUS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </Field>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!update} onClose={() => setUpdate(null)} title="Post status update"
        footer={<><Button onClick={() => setUpdate(null)}>Cancel</Button><Button variant="primary" disabled={!update?.text.trim()} onClick={sendUpdate}>Post update</Button></>}>
        {update && (
          <div className="stack">
            <Field label="Status">
              <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Status" value={update.status} onChange={(e) => setUpdate((u) => ({ ...u, status: e.target.value }))}>
                {KR_STATUS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </Field>
            <Field label="What changed"><Textarea autoFocus value={update.text} onChange={(e) => setUpdate((u) => ({ ...u, text: e.target.value }))} placeholder="Progress, risks and what happens next" /></Field>
            <div className="xs muted">Posting completes the reminder in the owner's My work and schedules the next one.</div>
          </div>
        )}
      </Modal>

      <Modal open={!!link} onClose={() => setLink(null)} title="Link work"
        footer={<><Button onClick={() => setLink(null)}>Cancel</Button><Button variant="primary" disabled={!link?.text.trim()} onClick={addLink}>Link work</Button></>}>
        {link && (
          <form onSubmit={(e) => { e.preventDefault(); addLink() }}>
            <Field label="Card or request id" hint="For example WEB-232 or #1040." error={link.error}>
              <Input autoFocus value={link.text} onChange={(e) => setLink((l) => ({ ...l, text: e.target.value, error: null }))} placeholder="WEB-232" />
            </Field>
          </form>
        )}
      </Modal>

      <Modal open={create} onClose={() => setCreate(false)} title="New goal"
        footer={<><Button onClick={() => setCreate(false)}>Cancel</Button><Button variant="primary" disabled={!form.title.trim()} onClick={() => {
          const g = { id: `g${Date.now()}`, title: form.title.trim(), owner: form.owner, team: form.team, status: 'on', parent: form.parent || undefined, progressFrom: 'krs', every: 'off', updates: [], krs: form.kr.trim() ? [{ t: form.kr.trim(), cur: 'Not started', p: 0, status: 'on' }] : [], links: [] }
          setGoals((all) => ({ ...all, [form.quarter]: [...(all[form.quarter] ?? []), g] }))
          setQ(form.quarter); setOpen((o) => ({ ...o, [g.id]: true })); setCreate(false)
          toast(`Goal created in ${form.quarter}`)
          setForm(EMPTY)
        }}>Create goal</Button></>}>
        <div className="stack">
          <Field label="Objective"><Input placeholder="What do you want to achieve?" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} /></Field>
          <div className="grid g2">
            <Field label="Owner"><Select value={form.owner} onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))} options={['Rafi Hasan', 'Lena Kraus', 'Sara Ali', 'Arif Sarkar']} /></Field>
            <Field label="Team"><Select value={form.team} onChange={(e) => setForm((f) => ({ ...f, team: e.target.value }))} options={['Customer Support', 'Engineering', 'Sales', 'Whole organization']} /></Field>
          </div>
          <Field label="Key result" hint="Add more, update progress and link cards and requests from the goal."><Input value={form.kr} onChange={(e) => setForm((f) => ({ ...f, kr: e.target.value }))} placeholder="e.g. First reply under 3 min on all shifts" /></Field>
          <div className="grid g2">
            <Field label="Quarter"><Select value={form.quarter} onChange={(e) => setForm((f) => ({ ...f, quarter: e.target.value, parent: '' }))} options={['Q4 2026', 'Q1 2027']} /></Field>
            <Field label="Parent goal" hint="Optional. Its progress can roll up from sub-goals.">
              <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Parent goal" value={form.parent} onChange={(e) => setForm((f) => ({ ...f, parent: e.target.value }))}>
                <option value="">None</option>
                {(goals[form.quarter] ?? []).filter((g) => !g.parent).map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
              </select>
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  )
}
