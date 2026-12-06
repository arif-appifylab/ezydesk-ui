import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Play, Pause, Search, Check, Contact, MessageSquare, ListChecks, Share2, Download, Sparkles, CalendarDays, Video, Scissors, Link2, Trash2, Send } from 'lucide-react'
import { PageHeader, Button, Chip, Avatar, AvatarStack, Panel, Tabs, Input, Segmented, Checkbox, Switch, Empty, Drawer, Textarea } from '../../components/ui'
import { PIPELINES } from '../crm/data'
import { threadFor, threadHref } from '../crm/links'
import { findContact, contactHref, dealHref, useDeals } from '../../data/crm'
import { findRequest } from '../tickets/store'
import { requestHref } from '../projects/toast'
import { TEAM } from '../../data/mock'
import { toast, toastUndo } from '../settings/toast'
import { eventHref, findEvent } from '../../data/calendarStore'
import { useRecordings, patchRecording, patchAction } from './recStore'
import { runAi, AiSource } from './ai'
import { answerFrom, PRESETS, topicsOf, topicCounts } from './askMeetings'
import CrmSuggestions from './CrmSuggestions'

const secsOf = (dur) => (parseInt(dur) || 1) * 60
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const stampSecs = (t) => t.split(':').map(Number).reduce((a, n) => a * 60 + n, 0)
const isTeam = (name) => TEAM.some((p) => p.name === name)
const STAFF = TEAM.map((p) => p.name)

/** Seconds each speaker talked (a line lasts until the next one; long silences are capped at 4 minutes). */
function talkTime(r) {
  const total = secsOf(r.dur), by = {}
  r.transcript.forEach(([t, who], i) => {
    const s = stampSecs(t), e = i + 1 < r.transcript.length ? stampSecs(r.transcript[i + 1][0]) : total
    by[who] = (by[who] ?? 0) + Math.max(5, Math.min(e - s, 240))
  })
  const sum = Object.values(by).reduce((a, b) => a + b, 0) || 1
  return Object.entries(by).map(([who, secs]) => ({ who, pct: Math.round((secs / sum) * 100) })).sort((a, b) => b.pct - a.pct)
}

/** Text with request numbers (#1042) turned into links to the request. */
function WithRequests({ text, onGo }) {
  return text.split(/(#\d{4})/).map((part, i) => {
    const r = /^#\d{4}$/.test(part) && findRequest(part)
    return r ? <button key={i} className="cal-link" title={r.subject} onClick={() => onGo(requestHref(r.id, r.status === 'Resolved' || r.status === 'Closed'))}>{part}</button> : part
  })
}

export default function Recordings() {
  const navigate = useNavigate()
  const recs = useRecordings()
  const deals = useDeals()
  // ?id=m1 (&tab=transcript) opens a recording: links from the CRM timeline, bookings, the calendar and My work
  const [params] = useSearchParams()
  const [sel, setSel] = useState(() => (recs.some((x) => x.id === params.get('id')) ? params.get('id') : recs[0]?.id))
  const [tab, setTab] = useState(() => (['summary', 'actions', 'transcript'].includes(params.get('tab')) ? params.get('tab') : 'summary'))
  const [q, setQ] = useState('')
  const [src, setSrc] = useState('all')
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(() => (params.get('t') ? stampSecs(params.get('t')) : 0)) // seconds into the recording
  const [ask, setAsk] = useState(false)
  const detail = useRef(null)
  const list = recs.filter((x) => (src === 'all' || x.where === src) && `${x.title} ${x.contact ?? ''}`.toLowerCase().includes(q.toLowerCase()))
  const r = list.find((x) => x.id === sel) ?? list[0]
  const total = r ? secsOf(r.dur) : 0

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setPos((p) => { if (p + 1 >= total) { setPlaying(false); return total } return p + 1 }), 1000)
    return () => clearInterval(t)
  }, [playing, total])

  const pick = (id, at) => { setSel(id); setTab(at ? 'transcript' : 'summary'); setPlaying(!!at); setPos(at ? stampSecs(at) : 0); if (window.matchMedia?.('(max-width: 1100px)').matches) setTimeout(() => detail.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0) }
  const seek = (s) => { setPos(Math.min(s, total)); setPlaying(true) }

  const header = <PageHeader title="Recordings and notes" subtitle="Every recorded meeting gets a transcript, AI summary and action items."
    actions={recs.length > 0 && <Button icon={Sparkles} onClick={() => setAsk(true)}>Ask about meetings</Button>} />
  const askDrawer = <AskDrawer open={ask} onClose={() => setAsk(false)} recs={recs} current={recs.find((x) => x.id === sel)} onGo={(id, at) => { setAsk(false); setQ(''); setSrc('all'); pick(id, at) }} />
  const listPanel = (
    <Panel pad={false} className="cal-rec-list">
      <div className="stack sm cal-rec-filters">
        <Input icon={Search} placeholder="Search meetings" aria-label="Search meetings" value={q} onChange={(e) => setQ(e.target.value)} />
        <Segmented value={src} onChange={setSrc} items={[{ id: 'all', label: 'All' }, { id: 'native', label: 'EzyDesk' }, { id: 'meet', label: 'Google Meet' }]} />
      </div>
      <div className="cal-rec-items">
        {list.map((x) => (
          <button key={x.id} className={`cal-rec-item ${r?.id === x.id ? 'on' : ''}`} onClick={() => pick(x.id)}>
            <div className="cal-thumb"><Play size={12} strokeWidth={1.8} aria-hidden="true" /><span>{x.dur}</span></div>
            <div className="grow" style={{ minWidth: 0 }}>
              <div className="small strong truncate">{x.title}</div>
              <div className="xs muted truncate">{x.date} · {x.where === 'native' ? 'EzyDesk' : 'Google Meet'}</div>
            </div>
          </button>
        ))}
        {list.length === 0 && <Empty icon={Video} title="No recordings match" action={<Button size="sm" onClick={() => { setQ(''); setSrc('all') }}>Clear filters</Button>}>Try another name or source.</Empty>}
      </div>
    </Panel>
  )
  if (!r) return <>{header}<div className="cal-rec-layout">{listPanel}<Panel><Empty icon={Video} title="No recording selected">Recorded meetings show up here when they end.</Empty></Panel></div>{askDrawer}</>

  const c = r.contact && findContact(r.contact)
  const thread = c && threadFor(c)
  const deal = r.deal && deals.find((d) => d.name === r.deal)
  const stages = deal ? PIPELINES[deal.pipeline].stages : []
  const stageLabel = deal ? stages.find((s) => s.id === deal.stage)?.label ?? deal.stage : r.dealStage
  const event = r.event && findEvent(r.event)
  const tasks = r.actions.filter((a) => a.task)
  const clips = r.clips ?? []
  const talk = r.transcript.length > 1 ? talkTime(r) : []
  const teamShare = talk.filter((x) => isTeam(x.who)).reduce((a, x) => a + x.pct, 0)
  const topics = topicsOf(r), across = topicCounts(recs)
  const shareLink = (at) => `https://acme.ezydesk.com/r/${r.id}${at ? `?t=${at}` : ''}`
  const copy = (text, msg) => { try { navigator.clipboard?.writeText(text) } catch { /* blocked */ } toast(msg) }
  const clip = ([t, who, text]) => {
    if (clips.some((c) => c.at === t)) return toast('That moment is already a clip')
    patchRecording(r.id, { clips: [...clips, { id: `c${Date.now()}`, at: t, who, text }] })
    toast('Clip saved under Highlights', { label: 'Copy link', onClick: () => copy(shareLink(t), 'Clip link copied. Only people in your workspace can open it.') })
  }
  const removeClip = (c) => { patchRecording(r.id, { clips: clips.filter((x) => x.id !== c.id) }); toastUndo('Clip removed', () => patchRecording(r.id, { clips })) }
  const download = () => {
    const text = [`${r.title} · ${r.date} · ${r.dur}`, '', r.summary, '', ...r.transcript.map(([t, who, line]) => `[${t}] ${who}: ${line}`)].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = `${r.title.replace(/[^\w]+/g, '-').toLowerCase()}-transcript.txt`
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    toast('Transcript downloaded')
  }
  const makeTask = (a) => { patchAction(r.id, a.id, { task: true }); toastUndo(`Task added for ${a.owner}${c ? ` and to ${c.name}'s CRM record` : ''}`, () => patchAction(r.id, a.id, { task: false })) }

  return (
    <>
      {header}
      <div className="cal-rec-layout">
        {listPanel}

        <div className="stack" style={{ minWidth: 0 }} ref={detail}>
          <Panel pad={false}>
            {r.noVideo ? <div className="cal-novideo small muted"><Video size={16} strokeWidth={1.8} aria-hidden="true" />Not recorded. Notes and action items only.</div> : <div className="cal-player">
              <div className="cal-player-tiles">
                {r.people.slice(0, 3).map((p) => <div key={p} className="cal-tile"><Avatar name={p} size={44} /><span className="xs truncate">{p}</span></div>)}
              </div>
              <div className="cal-player-bar">
                <button className="cal-play" aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (pos >= total) setPos(0); setPlaying(!playing) }}>
                  {playing ? <Pause size={14} strokeWidth={1.8} aria-hidden="true" /> : <Play size={14} strokeWidth={1.8} aria-hidden="true" />}
                </button>
                <input type="range" className="cal-seek" min={0} max={total} value={pos} aria-label="Position in the recording" onChange={(e) => setPos(Number(e.target.value))} />
                <span className="xs ez-mono">{clock(pos)} / {clock(total)}</span>
              </div>
            </div>}
            <div className="cal-rec-head">
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="ez-section-title">{r.title}</div>
                <div className="xs muted row wrap cal-rec-meta">
                  <span>{r.date} · <span className="ez-mono">{r.dur}</span></span><span>Host: {r.host}</span><AvatarStack names={r.people} size={24} />
                </div>
              </div>
              {event && <Button size="sm" variant="ghost" icon={CalendarDays} onClick={() => navigate(eventHref(event.id))}>Open on calendar</Button>}
              {r.transcript.length > 0 && <Button size="sm" icon={Download} onClick={download}>Download transcript</Button>}
              <Button size="sm" icon={Share2} onClick={() => copy(shareLink(), 'Share link copied. Only people in your workspace can open it.')}>Copy link</Button>
            </div>
          </Panel>

          <div className="grid g21">
            <Panel pad={false}>
              <div className="cal-tabs-pad">
                <Tabs value={tab} onChange={setTab} items={[{ id: 'summary', label: 'AI summary' }, { id: 'actions', label: 'Action items' }, { id: 'transcript', label: 'Transcript' }]} />
              </div>
              <div className="cal-tab-body">
                {tab === 'summary' && (
                  <div className="stack">
                    <div className="xs muted">AI summary, generated from the transcript.</div>
                    <p className="small cal-summary"><WithRequests text={r.summary} onGo={navigate} /></p>
                    {r.decisions.length > 0 && (
                      <div>
                        <div className="cal-sub">Decisions</div>
                        <ul className="cal-ul">{r.decisions.map((d) => <li key={d} className="small"><WithRequests text={d} onGo={navigate} /></li>)}</ul>
                      </div>
                    )}
                    <AiSource />
                  </div>
                )}
                {tab === 'actions' && (
                  <div className="stack sm">
                    {r.actions.length === 0 && <div className="small muted">No action items came out of this meeting.</div>}
                    {r.actions.map((a) => (
                      <div key={`${r.id}-${a.id}`} className="cal-action">
                        <Checkbox checked={!!r.done?.[a.id]} label={`Done: ${a.text}`} onChange={(v) => patchRecording(r.id, { done: { ...r.done, [a.id]: v } })} />
                        <div className="grow" style={{ minWidth: 0 }}>
                          <div className={`small ${r.done?.[a.id] ? 'cal-struck' : ''}`}><WithRequests text={a.text} onGo={navigate} /></div>
                          <div className="xs muted">{a.owner} · {a.due}{a.at && !r.noVideo && <> · <button className="cal-link ez-mono" title="Play from this moment" onClick={() => seek(stampSecs(a.at))}>{a.at}</button></>}</div>
                        </div>
                        {a.task ? <button className="cal-link xs row" onClick={() => navigate('/home/my-work')}><Check size={14} strokeWidth={1.8} aria-hidden="true" />Task in My work</button>
                          : isTeam(a.owner) ? <Button size="sm" onClick={() => makeTask(a)}>Create task</Button>
                          : <span className="xs muted">For the customer</span>}
                      </div>
                    ))}
                  </div>
                )}
                {tab === 'transcript' && (
                  <div className="stack sm">
                    {r.transcript.length === 0 && <div className="small muted">{r.noVideo ? 'This meeting was not recorded, so there is no transcript.' : 'The transcript is still processing.'}</div>}
                    {clips.length > 0 && (
                      <div className="cal-clips">
                        <div className="cal-sub">Highlights</div>
                        {clips.map((cl) => (
                          <div key={cl.id} className="row small cal-clip">
                            <button className="cal-link xs ez-mono" title="Play this clip" onClick={() => seek(stampSecs(cl.at))}>{cl.at}</button>
                            <span className="grow truncate"><b>{cl.who}</b> {cl.text}</span>
                            <Button size="sm" variant="ghost" iconOnly icon={Link2} aria-label="Copy clip link" onClick={() => copy(shareLink(cl.at), 'Clip link copied. Only people in your workspace can open it.')} />
                            <Button size="sm" variant="ghost" iconOnly icon={Trash2} aria-label="Remove clip" onClick={() => removeClip(cl)} />
                          </div>
                        ))}
                      </div>
                    )}
                    {r.transcript.map((line) => {
                      const [t, who, text] = line
                      return (
                        <div key={t + who} className="cal-tr">
                          <button className="cal-link xs mono" title="Play from here" onClick={() => seek(stampSecs(t))}>{t}</button>
                          <div className="grow"><b className="small">{who}</b><div className="small">{text}</div></div>
                          <Button size="sm" variant="ghost" iconOnly icon={Scissors} aria-label={`Save clip at ${t}`} className="cal-tr-clip" onClick={() => clip(line)} />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </Panel>

            <div className="stack">
              <Panel title="Linked to">
                <div className="stack sm small">
                  {r.contact && <div className="row"><Contact size={16} strokeWidth={1.8} aria-hidden="true" className="cal-icon" /><span>Contact · <button className="cal-link" onClick={() => navigate(contactHref(r.contact))}>{r.contact}</button></span></div>}
                  {thread && <div className="row"><MessageSquare size={16} strokeWidth={1.8} aria-hidden="true" className="cal-icon" /><button className="cal-link" onClick={() => navigate(threadHref(thread))}>Conversation with {r.contact.split(' ')[0]}</button></div>}
                  <div className="row"><ListChecks size={16} strokeWidth={1.8} aria-hidden="true" className="cal-icon" />
                    {tasks.length ? <button className="cal-link" onClick={() => navigate('/home/my-work')}><span className="ez-mono">{tasks.length}</span> {tasks.length === 1 ? 'task' : 'tasks'} in My work{c ? ' and on the contact' : ''}</button> : <span className="muted">No tasks yet</span>}
                  </div>
                </div>
              </Panel>
              {r.deal && (
                <Panel title="Deal">
                  {deal ? <button className="cal-link small strong" onClick={() => navigate(dealHref(deal.id))}>{r.deal}</button> : <div className="small strong">{r.deal}</div>}
                  <div className="xs muted" style={{ marginTop: 2 }}>Stage: {stageLabel}</div>
                  {r.moved && <div className="xs muted" style={{ marginTop: 2 }}>{r.moved}</div>}
                  {deal && <CrmSuggestions key={r.id} rec={r} />}
                </Panel>
              )}
              {talk.length > 0 && (
                <Panel title="Talk time">
                  <div className="stack sm">
                    {talk.map((x) => (
                      <div key={x.who} className="cal-talk">
                        <div className="row between xs"><span>{x.who}</span><span className="ez-mono muted">{x.pct}%</span></div>
                        <div className="cal-talk-bar"><span style={{ width: `${x.pct}%` }} className={isTeam(x.who) ? 'team' : ''} /></div>
                      </div>
                    ))}
                    {teamShare > 0 && teamShare < 100 && <div className="xs muted">Talk-to-listen for the team: <span className="ez-mono">{teamShare} : {100 - teamShare}</span></div>}
                    {topics.length > 0 && (
                      <div className="row wrap" style={{ gap: 'var(--space-1)' }}>
                        <span className="xs muted">Topics</span>
                        {topics.map((t) => <Chip key={t} title={`Mentioned in ${across[t]} of ${recs.length} meetings`}>{t}</Chip>)}
                      </div>
                    )}
                  </div>
                </Panel>
              )}
              <Panel title="Sharing">
                <div className="stack sm">
                  <div className="row between"><span className="small">Show in client portal</span><Switch on={!!r.portal} label="Show in client portal"
                    onChange={(v) => { patchRecording(r.id, { portal: v }); toast(v ? `${r.contact ?? 'The client'} can open the recording and summary in the portal.` : 'Removed from the client portal.') }} /></div>
                  <div className="row between"><span className="small">Send summary in follow-up email</span><Switch on={!!r.followUp} label="Send summary in follow-up email"
                    onChange={(v) => { patchRecording(r.id, { followUp: v }); toast(v ? 'The summary goes out with the follow-up email.' : 'The follow-up email goes out without the summary.') }} /></div>
                </div>
              </Panel>
            </div>
          </div>
        </div>
      </div>
      {askDrawer}
    </>
  )
}

/** Ask about one meeting or all of them. Each answer takes one AI credit and links to the moments it came from. */
function AskDrawer({ open, onClose, recs, current, onGo }) {
  const [scope, setScope] = useState('all')
  const [q, setQ] = useState('')
  const [answers, setAnswers] = useState([])
  const inScope = scope === 'one' && current ? [current] : recs
  const ask = (question) => {
    if (!question.trim()) return
    runAi(() => { setAnswers((a) => [{ q: question.trim(), ...answerFrom(inScope, question, STAFF), scope: scope === 'one' && current ? current.title : 'All meetings' }, ...a]); setQ('') })
  }
  return (
    <Drawer open={open} onClose={onClose} title="Ask about meetings">
      <div className="stack">
        {current && <Segmented value={scope} onChange={setScope} items={[{ id: 'all', label: 'All meetings' }, { id: 'one', label: 'This meeting' }]} />}
        <div className="row wrap" style={{ gap: 'var(--space-1-5)' }}>
          {PRESETS.map((p) => <Button key={p} size="sm" variant="ghost" onClick={() => ask(p)}>{p}</Button>)}
        </div>
        <Textarea rows={2} placeholder={scope === 'one' && current ? `Ask about "${current.title}"` : 'Ask anything, e.g. who asked about SSO?'} aria-label="Question" value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }} />
        <div className="row between">
          <AiSource />
          <Button size="sm" variant="primary" icon={Send} disabled={!q.trim()} onClick={() => ask(q)}>Ask</Button>
        </div>
        {answers.map((a, i) => (
          <div key={answers.length - i} className="cal-answer">
            <div className="xs muted">{a.q} · {a.scope}</div>
            <div className="small cal-answer-text">{a.text}</div>
            {a.refs.length > 0 && (
              <div className="stack sm" style={{ marginTop: 'var(--space-2)' }}>
                {a.refs.map((x) => (
                  <button key={x.rec.id + x.at} className="cal-link xs row" onClick={() => onGo(x.rec.id, x.at)}><Play size={12} strokeWidth={1.8} aria-hidden="true" />{x.rec.title} · <span className="ez-mono">{x.at}</span></button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </Drawer>
  )
}
