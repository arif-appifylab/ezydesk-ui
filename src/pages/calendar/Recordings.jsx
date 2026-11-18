import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Play, Search, Check, Contact, MessageSquare, ListChecks, Share2, Download, ArrowRight, Sparkles } from 'lucide-react'
import {
  PageHeader, Button, Chip, Avatar, AvatarStack, Panel, Tabs, Input, Segmented, Checkbox, Switch,
} from '../../components/ui'
import { RECORDINGS } from './data'
import { DEALS, PIPELINES } from '../crm/data'
import { contactHref, dealHref, threadFor, threadHref, contactByName } from '../crm/links'
import { useFlash } from '../crm/flash'

export default function Recordings() {
  const navigate = useNavigate()
  const [recs, setRecs] = useState(RECORDINGS)
  // ?id=m1 (&tab=transcript) opens a recording: links from the CRM timeline, bookings and the calendar
  const [params] = useSearchParams()
  const [sel, setSel] = useState(() => (RECORDINGS.some((x) => x.id === params.get('id')) ? params.get('id') : 'm1'))
  const [tab, setTab] = useState(() => (['summary', 'actions', 'transcript'].includes(params.get('tab')) ? params.get('tab') : 'summary'))
  const [flash, flashNode] = useFlash()
  const [q, setQ] = useState('')
  const [src, setSrc] = useState('all')
  const [playing, setPlaying] = useState(false)
  const r = recs.find((x) => x.id === sel)
  const list = recs.filter((x) => (src === 'all' || x.where === src) && x.title.toLowerCase().includes(q.toLowerCase()))
  const patch = (p) => setRecs((all) => all.map((x) => (x.id === sel ? { ...x, ...p } : x)))
  const setAction = (aid, p) => patch({ actions: r.actions.map((a) => (a.id === aid ? { ...a, ...p } : a)) })
  const c = contactByName(r.contact)
  const thread = c && threadFor(c)
  const deal = r.deal && DEALS.find((d) => d.name === r.deal)

  return (
    <>
      {flashNode}
      <PageHeader title="Recordings and notes" subtitle="Every recorded meeting gets a transcript, AI summary and action items, saved to the CRM and the chat thread." />
      <div className="cal-rec-layout">
        <Panel pad={false} className="cal-rec-list">
          <div className="stack sm cal-rec-filters">
            <Input icon={Search} placeholder="Search meetings" value={q} onChange={(e) => setQ(e.target.value)} />
            <Segmented value={src} onChange={setSrc} items={[{ id: 'all', label: 'All' }, { id: 'native', label: 'EzyDesk' }, { id: 'meet', label: 'Google Meet' }]} />
          </div>
          {list.map((x) => (
            <button key={x.id} className={`cal-rec-item ${sel === x.id ? 'on' : ''}`} onClick={() => { setSel(x.id); setTab('summary'); setPlaying(false) }}>
              <div className="cal-thumb"><Play size={12} strokeWidth={1.8} aria-hidden="true" /><span>{x.dur}</span></div>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="small strong truncate">{x.title}</div>
                <div className="xs muted truncate">{x.date} · {x.where === 'native' ? 'EzyDesk' : 'Google Meet'}</div>
              </div>
            </button>
          ))}
        </Panel>

        <div className="stack" style={{ minWidth: 0 }}>
          <Panel pad={false}>
            <div className="cal-player" onClick={() => setPlaying(!playing)}>
              <div className="cal-player-tiles">
                {r.people.slice(0, 3).map((p) => <div key={p} className="cal-tile"><Avatar name={p} size={44} /><span className="xs truncate">{p}</span></div>)}
              </div>
              <div className="cal-player-bar">
                <button className="cal-play" aria-label={playing ? 'Pause' : 'Play'}><Play size={14} strokeWidth={1.8} aria-hidden="true" /></button>
                <div className="cal-scrub"><span style={{ width: playing ? '34%' : '0%' }} /></div>
                <span className="xs ez-mono">{playing ? '10:52' : '00:00'} / {r.dur.replace(' min', ':00')}</span>
              </div>
            </div>
            <div className="cal-rec-head">
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="ez-section-title">{r.title}</div>
                <div className="xs muted row wrap cal-rec-meta">
                  <span>{r.date} · <span className="ez-mono">{r.dur}</span></span><span>Host: {r.host}</span><AvatarStack names={r.people} size={24} />
                </div>
              </div>
              <Button size="sm" icon={Download} onClick={() => flash(`Preparing ${r.title}.mp4 with the transcript (.txt). The download starts in a moment.`)}>Download</Button>
              <Button size="sm" icon={Share2} onClick={() => { try { navigator.clipboard?.writeText(`https://acme.ezydesk.com/r/${r.id}`) } catch { /* blocked */ } flash('Share link copied. Only people in your workspace can open it.') }}>Share</Button>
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
                    <div className="row xs muted"><Sparkles size={14} strokeWidth={1.8} aria-hidden="true" className="info" />Generated from the transcript. Edit before sharing if needed.</div>
                    <p className="small cal-summary">{r.summary}</p>
                    <div>
                      <div className="cal-sub">Decisions</div>
                      <ul className="cal-ul">{r.decisions.map((d) => <li key={d} className="small">{d}</li>)}</ul>
                    </div>
                  </div>
                )}
                {tab === 'actions' && (
                  <div className="stack sm">
                    {r.actions.map((a) => (
                      <div key={`${r.id}-${a.id}`} className="cal-action">
                        <Checkbox label={a.text} />
                        <div className="grow" style={{ minWidth: 0 }}>
                          <div className="small">{a.text}</div>
                          <div className="xs muted">{a.owner} · {a.due}</div>
                        </div>
                        {a.task ? <span className="xs ok row"><Check size={14} strokeWidth={1.8} aria-hidden="true" />Task in My work</span>
                          : <Button size="sm" onClick={() => { setAction(a.id, { task: true }); flash(`Task created for ${a.owner}`) }}>Create task</Button>}
                      </div>
                    ))}
                  </div>
                )}
                {tab === 'transcript' && (
                  <div className="stack sm">
                    {r.transcript.map(([t, who, text]) => (
                      <div key={t} className="cal-tr">
                        <span className="xs mono muted">{t}</span>
                        <div><b className="small">{who}</b><div className="small">{text}</div></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Panel>

            <div className="stack">
              <Panel title="Synced to">
                <div className="stack sm small">
                  <div className="row"><Contact size={16} strokeWidth={1.8} aria-hidden="true" className="ok" /><span>CRM timeline · <button className="cal-link" onClick={() => navigate(contactHref(r.contact))}>{r.contact}</button></span></div>
                  <div className="row"><MessageSquare size={16} strokeWidth={1.8} aria-hidden="true" className="ok" />{thread ? <button className="cal-link" onClick={() => navigate(threadHref(thread))}>Note in chat thread (agents only)</button> : 'Note in chat thread (agents only)'}</div>
                  <div className="row"><ListChecks size={16} strokeWidth={1.8} aria-hidden="true" className="ok" /><span><span className="ez-mono">{r.actions.filter((a) => a.task).length}</span> tasks created · in My work</span></div>
                </div>
              </Panel>
              {r.deal && (
                <Panel title="Deal">
                  {deal ? <button className="cal-link small strong" onClick={() => navigate(dealHref(deal.id))}>{r.deal}</button> : <div className="small strong">{r.deal}</div>}
                  <div className="xs muted" style={{ marginTop: 2 }}>Stage: {r.dealStage}</div>
                  {r.moved && <div className="xs muted" style={{ marginTop: 2 }}>{r.moved}</div>}
                  {r.suggestStage && (
                    <div className="cal-suggest">
                      <div className="xs muted">AI suggests moving to</div>
                      <div className="row between" style={{ marginTop: 4 }}>
                        <span className="row small"><Chip>{r.dealStage}</Chip><ArrowRight size={14} strokeWidth={1.8} aria-hidden="true" className="cal-icon" /><Chip tone="acc">{r.suggestStage}</Chip></span>
                        <Button size="sm" variant="primary" onClick={() => { if (deal) deal.stage = PIPELINES[deal.pipeline].stages.find((st) => st.label === r.suggestStage)?.id || deal.stage; patch({ dealStage: r.suggestStage, suggestStage: null, moved: `Moved from ${r.dealStage} just now` }); flash(`${r.deal} moved to ${r.suggestStage}`) }}>Move</Button>
                      </div>
                    </div>
                  )}
                </Panel>
              )}
              <Panel title="Sharing">
                <div className="stack sm">
                  <div className="row between"><span className="small">Show in client portal</span><Switch key={r.id} on={r.id === 'm1'} label="Show in client portal" /></div>
                  <div className="row between"><span className="small">Send summary in follow-up email</span><Switch key={r.id + 'e'} on label="Follow-up email" /></div>
                </div>
              </Panel>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
