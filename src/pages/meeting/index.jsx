import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Mic, MicOff, Video, VideoOff, MonitorUp, Captions, Hand, PhoneOff, MessageSquare, NotebookPen,
  ScrollText, Contact, Lock, SendHorizontal, Circle, CircleCheck, ExternalLink, Sparkles, Users, X,
  ThumbsUp, ThumbsDown, Check, ArrowLeft, Info, Hourglass,
} from 'lucide-react'
import { Avatar, Button, Chip, Checkbox, Select, Field, Switch, cx } from '../../components/ui'
import { toastUndo } from '../settings/toast'
import { sharedStore, useStore } from '../../data/shared'
import { getEventTypes } from '../calendar/setupStore'
import { runAi, AiSource } from '../calendar/ai'
import { answerFrom } from '../calendar/askMeetings'
import CrmSuggestions from '../calendar/CrmSuggestions'
import { logActivity } from '../crm/store'
import { TEAM } from '../../data/mock'
import { PIPELINES } from '../crm/data'
import { useContacts, useDeals, findContact, contactHref, dealHref, patchDeal } from '../../data/crm'
import { useIncidentState, incidentHref } from '../../data/incidents'
import { useRequests } from '../tickets/store'
import { useBoards } from '../projects/store'
import { cardHref, requestHref } from '../projects/toast'
import { useAllEvents, eventHref, whenLabel, timeLabel } from '../../data/calendarStore'
import { addRecording, recordingHref, findRecording, patchRecording, useRecordings, suggestionsOf } from '../calendar/recStore'
import { fmtH } from '../calendar/data'
import './meeting.css'

/*
  Native meeting room. Query params (all optional):
    as=guest      customer view (no CRM context, no deal update, no recording control)
    with=<name>   the person the meeting is with (contact or team member)
    title=<text>  meeting title
    event=<id>    calendar event · request=<id> · card=<id> · incident=<id> · thread=<id> (inbox conversation)
    m=<meeting>   portal and booking-page rooms: checkin | training | onboarding | support | demo
    host, when, org=rossi (Marco Rossi from Rossi Labs instead of Priya Mehta from Kite HQ)
  With no context it opens the meeting that is live right now: Acme CRM Q&A with Kite HQ (calendar event e18).
*/
const GUESTS = {
  kite: { name: 'Priya Mehta', org: 'Kite HQ' },
  rossi: { name: 'Marco Rossi', org: 'Rossi Labs' },
}
const MEETINGS = {
  demo: { name: 'Acme CRM Q&A', host: 'Sara Ali', extra: 'Rafi Hasan', org: 'kite', when: 'Today · 10:30–11:15', mins: 45, event: 'e18' },
  onboarding: { name: 'Onboarding call', host: 'Rafi Hasan', org: 'kite', when: 'Acme video meeting · 60 min', mins: 60 },
  support: { name: 'Support call', host: 'Rafi Hasan', org: 'kite', when: 'Acme video meeting · 30 min', mins: 30 },
  checkin: { name: 'Phase 2 check-in', host: 'Rafi Hasan', org: 'rossi', when: 'Thu 19 Nov · 11:00–11:45 CET', mins: 45, event: 'e13' },
  training: { name: 'Team training session', host: 'Arif Sarkar', extra: 'Rafi Hasan', org: 'rossi', when: 'Thu 26 Nov · 10:00–11:00 CET', mins: 60 },
}
const STAFF = TEAM.map((p) => p.name)
const isStaff = (n) => STAFF.includes(n)

const DEMO_TRANSCRIPT = [
  ['Sara Ali', '00:06:02', 'This is the pipeline view. Each stage can have its own required fields.'],
  ['Priya Mehta', '00:06:40', 'Can we limit who sees deal amounts? Our interns should not.'],
  ['Sara Ali', '00:07:05', 'Yes, field permissions are per role on the Business plan.'],
  ['Priya Mehta', '00:07:51', 'And SSO is included there as well?'],
  ['Rafi Hasan', '00:08:10', 'It is. I can share the setup guide after the call.'],
]
const genericTranscript = (host, other) => [
  [host, '00:00:12', `Hi ${other.split(' ')[0]}, thanks for joining. Can you hear me well?`],
  [other, '00:00:20', 'Yes, all good on my side.'],
  [host, '00:00:41', 'Great. I will share my screen and we can go through the open items.'],
]
const AI_NOTES = [
  'Kite HQ needs SSO and role-based field permissions',
  'Team of 20; decision expected by 30 Nov',
  'Interested in Business plan (SSO + permissions)',
]

// Room settings the host changes during the call, shared with the guest's tab: { [room]: { ask, notesTo } }.
// ask: who can ask AI questions (host | team | everyone). notesTo: who gets the notes (host | team | everyone).
const roomStore = sharedStore('meeting-room-settings', {})
const NOTES_TO = [['host', 'Only the host'], ['team', 'The Acme team'], ['everyone', 'Everyone invited']]
const ASK = [['host', 'Only the host'], ['team', 'The Acme team'], ['everyone', 'Everyone in the call']]
function useRoomSettings(room) {
  const [all, setAll] = useStore(roomStore)
  const cur = { ask: 'team', notesTo: 'team', ...all[room] }
  return [cur, (patch) => setAll((a) => ({ ...a, [room]: { ...cur, ...a[room], ...patch } }))]
}
const ASK_PRESETS = ['Catch me up', 'What are the action items?']

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const NOW_H = 10 + 40 / 60

function useMeeting() {
  const [params] = useSearchParams()
  const events = useAllEvents()
  const contacts = useContacts()
  const incState = useIncidentState()
  const requests = useRequests()
  const boards = useBoards()
  const guestView = params.get('as') === 'guest'
  const p = (k) => params.get(k) || null
  const event = p('event') ? events.find((e) => e.id === p('event')) : null
  const incident = p('incident') ? incState.incidents.find((i) => i.id === p('incident')) : null
  const request = p('request') ? requests.find((r) => String(r.id) === p('request').replace('#', '')) : null
  const card = p('card') ? boards.cards.find((c) => c.id === p('card')) : null
  const thread = p('thread')
  const context = !!(p('with') || p('title') || event || incident || request || card || thread)
  const key = MEETINGS[p('m')] ? p('m') : context ? null : 'demo'

  let m, guest, isDemo = false, internal = false
  if (key) {
    const base = MEETINGS[key]
    const host = isStaff(p('host')) ? p('host') : base.host
    m = { ...base, host, extra: base.extra === host ? undefined : base.extra, when: p('when') || base.when, title: null }
    guest = GUESTS[p('org') === 'rossi' ? 'rossi' : base.org]
    isDemo = key === 'demo' && guest === GUESTS.kite && host === 'Sara Ali'
  } else {
    const withName = p('with') || event?.contact || event?.with?.find((w) => !w.startsWith('+')) || request?.contact?.name || card?.contact || null
    const host = isStaff(p('host')) ? p('host') : event?.host || (incident ? incident.lead : 'Rafi Hasan')
    internal = !!incident || !withName || isStaff(withName)
    const contact = !internal && contacts.find((c) => c.name.toLowerCase() === withName.toLowerCase())
    guest = internal ? null : { name: withName, org: contact?.company && contact.company !== '—' ? contact.company : '' }
    const title = p('title') || event?.title
      || (incident ? `${incident.id} · ${incident.title}` : request ? `#${request.id} · ${request.subject}` : card ? `${card.id} · ${card.title}` : `Call with ${withName}`)
    const extra = incident ? ['Rafi Hasan', 'Lena Kraus'].filter((n) => n !== host)
      : [...(event?.with ?? []).filter((n) => isStaff(n) && n !== host), ...(isStaff(withName) && withName !== host ? [withName] : []), ...(host !== 'Rafi Hasan' && !guestView ? ['Rafi Hasan'] : [])]
    m = {
      name: title, title, host, extras: [...new Set(extra)], when: p('when') || (event ? `${whenLabel(event)} · ${timeLabel(event)}` : `Today · started ${fmtH(NOW_H)}`),
      mins: event ? Math.round(event.dur * 60) : 30, event: event?.id,
    }
  }
  const title = m.title ?? `${m.name} · ${guest.org}`
  const extras = m.extras ?? (m.extra ? [m.extra] : [])
  const people = [
    ...(guest ? [{ name: guest.name, sub: guest.org, guest: true }] : []),
    { name: m.host, sub: 'Acme' },
    ...extras.map((n) => ({ name: n, sub: 'Acme' })),
  ]
  // In the team view the agent is Rafi Hasan when he is in the call, otherwise the host.
  const meName = guestView && guest ? guest.name : (people.find((x) => x.name === 'Rafi Hasan') ? 'Rafi Hasan' : m.host)
  const others = people.filter((x) => x.name !== meName)
  const speaker = others[0]?.name ?? m.host
  const transcript = isDemo ? DEMO_TRANSCRIPT : genericTranscript(m.host, (guest ?? others.find((x) => x.name !== m.host) ?? { name: 'team' }).name)
  const eventId = event?.id ?? m.event ?? null
  const ev = eventId && events.find((e) => e.id === eventId)
  // The demo started at 10:30, so it has been running for 10 minutes; other meetings start when you join.
  const startAt = ev && ev.start < NOW_H && ev.start + ev.dur > NOW_H && !ev.date ? Math.round((NOW_H - ev.start) * 3600) : 0
  // Guests wait in a waiting room until the host lets them in, unless the event type turns it off or the call is already running.
  const waitingRoom = !!guest && !startAt && (ev?.type ? getEventTypes().find((t) => t.name === ev.type)?.waitingRoom !== false : true)
  return {
    key, m, guest, guestView, isDemo, internal, title, people: people.map((x) => ({ ...x, me: x.name === meName })), meName, speaker, transcript, startAt, waitingRoom, room: eventId || title,
    event: ev || null, incident, request, card, thread, contactName: guest && !internal ? guest.name : null,
  }
}

/* The action items both the notes panel and the end screen show; `keep` = becomes a task in My work. */
function seedActions(mt) {
  const first = mt.guest?.name.split(' ')[0]
  if (mt.isDemo) return [['Send SSO setup guide to Priya', 'Rafi Hasan', 'Today'], ['Send pricing for 20 seats on Business', 'Sara Ali', 'Wed 18 Nov'], ['Follow up on the 30 Nov decision', 'Sara Ali', 'Mon 30 Nov']]
  if (mt.incident) return [[`Post the next status update for ${mt.incident.id}`, mt.incident.lead, 'Today'], ['Update the runbook with what we learned', 'Lena Kraus', 'Fri 20 Nov']]
  if (mt.guest) return [[`Send recap to ${first}`, mt.m.host, 'Today'], ['Book the next session', mt.m.host, 'Wed 18 Nov']]
  return [['Share the notes with the team', mt.m.host, 'Today']]
}

// A new link (another meeting) starts a fresh room: lobby, timer and notes do not carry over.
export default function Page() {
  const { search } = useLocation()
  return <MeetingRoom key={search} />
}

function MeetingRoom() {
  const mt = useMeeting()
  const deals = useDeals()
  const [stage, setStage] = useState('lobby')
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [secs, setSecs] = useState(mt.startAt)
  const [rec, setRec] = useState(!mt.guestView)
  const [everRec, setEverRec] = useState(!mt.guestView)
  const [notes, setNotes] = useState([]) // notes the agent typed
  const [actions, setActions] = useState(() => seedActions(mt).map(([text, owner, due], i) => ({ id: `a${i + 1}`, text, owner, due, keep: true })))
  const recId = useRef(`m${Date.now()}`)
  const [admitted, setAdmitted] = useState(!mt.waitingRoom) // host side: has the guest been let in
  const [settings, setSettings] = useRoomSettings(mt.room)
  // Live AI notes take one AI credit when they start; without credits the call goes on without them.
  const [aiNotes, setAiNotes] = useState(null) // null = not started, true = on, false = out of credits
  const startNotes = () => { if (aiNotes == null && !mt.guestView) setAiNotes(runAi(null, { newTab: true })) }

  // Guest: wait in the waiting room until the host admits them (demo: 3 seconds).
  useEffect(() => {
    if (stage !== 'waiting') return
    const t = setTimeout(() => setStage('room'), 3000)
    return () => clearTimeout(t)
  }, [stage])

  useEffect(() => {
    if (stage !== 'room') return
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [stage])
  const setRecording = (v) => { setRec(v); if (v) { setEverRec(true); startNotes() } }
  const join = () => { if (mt.guestView && mt.waitingRoom) setStage('waiting'); else { setStage('room'); if (rec) startNotes() } }

  // Ending the call files the meeting under Recordings and notes; its kept action items become My work tasks.
  const leave = () => {
    if (!mt.guestView) {
      const start = mt.event && !mt.event.date && mt.event.day === 1 ? mt.event.start : NOW_H
      const others = mt.people.filter((x) => !x.me).map((x) => x.name)
      const deal = dealFor(mt, deals)
      const stages = deal ? PIPELINES[deal.pipeline].stages : []
      const nextStage = deal && stages[stages.findIndex((x) => x.id === deal.stage) + 1]
      // The summary and suggested CRM updates take one more AI credit; without credits only the transcript is kept.
      const summarized = everRec && aiNotes !== false && runAi(null, { newTab: true })
      const summary = !summarized ? (everRec ? 'No AI summary: the workspace was out of AI credits. The transcript is saved.' : '')
        : mt.isDemo
          ? 'Sara demoed pipelines, field permissions and SSO. Kite HQ needs SSO and role-based permissions for a team of 20 and will decide by 30 Nov.'
          : `${mt.m.host} and ${others.join(', ') || 'the team'} went through the open items${mt.guest?.org ? ` for ${mt.guest.org}` : ''} and agreed on next steps.`
      addRecording({
        id: recId.current, event: mt.event?.id ?? null, title: mt.title, date: `Today · ${fmtH(start)}`, dur: `${Math.max(1, Math.round(secs / 60))} min`,
        where: 'native', host: mt.m.host, people: mt.people.map((x) => x.name), contact: mt.contactName, deal: deal?.name ?? null, noVideo: !everRec,
        summary,
        suggest: summarized && deal ? [
          ...(nextStage && !['won', 'lost'].includes(nextStage.id) ? [{ id: 's1', field: 'stage', to: nextStage.label }] : []),
          ...(actions[0] ? [{ id: 's2', field: 'next', to: actions[0].text }] : []),
        ] : [],
        decisions: [...(mt.isDemo ? ['Evaluate the Business plan', 'Extend trial by 7 days for the SSO test'] : []), ...notes],
        actions: actions.map(({ id, text, owner, due, keep }) => ({ id, text, owner, due, task: keep && isStaff(owner) })),
        transcript: everRec ? mt.transcript.map(([who, t, text]) => [t.slice(3), who, text]) : [],
        portal: false, followUp: settings.notesTo === 'everyone', notesTo: settings.notesTo,
      })
      // The notes also go on the contact's CRM timeline (HubSpot app for Zoom).
      const c = mt.contactName && findContact(mt.contactName)
      if (c && summary) logActivity(c, { kind: 'meeting', title: `Meeting notes · ${mt.title}`, body: summary, who: mt.m.host })
    }
    setStage('ended')
  }

  return (
    <div className="meeting">
      {stage === 'lobby' && <Lobby mt={mt} mic={mic} cam={cam} setMic={setMic} setCam={setCam} onJoin={join} />}
      {stage === 'waiting' && (
        <div className="meeting-waiting">
          <Hourglass size={22} strokeWidth={1.8} aria-hidden="true" />
          <h1>Waiting for {mt.m.host} to let you in</h1>
          <p className="muted">{mt.title}</p>
          <Button onClick={() => setStage('lobby')}>Leave waiting room</Button>
        </div>
      )}
      {stage === 'room' && <Room mt={mt} mic={mic} cam={cam} setMic={setMic} setCam={setCam} secs={secs} onLeave={leave}
        rec={rec} setRec={setRecording} notes={notes} setNotes={setNotes} actions={actions} setActions={setActions}
        admitted={admitted} onAdmit={() => setAdmitted(true)} settings={settings} setSettings={setSettings} aiNotes={aiNotes} />}
      {stage === 'ended' && (mt.guestView
        ? <GuestEnded mt={mt} secs={secs} onRejoin={() => setStage('room')} />
        : <Ended mt={mt} secs={secs} recId={recId.current} recorded={everRec} actions={actions} onRejoin={() => setStage('room')} />)}
    </div>
  )
}

/** The open deal of the contact the meeting is with. */
function dealFor(mt, deals) {
  if (!mt.contactName || mt.guestView) return null
  const list = deals ?? []
  return list.find((d) => d.contact === mt.contactName && !['won', 'lost'].includes(d.stage)) ?? null
}
const openTab = (to) => `${window.location.href.split('#')[0]}#${to}`

/* Where the guest goes after the call: their client portal, or the public booking page. */
function guestHome(mt) {
  if (mt.guest === GUESTS.rossi) return { href: new URL('portal.html#/meetings', window.location.href.split('#')[0]).href, label: 'Back to your client portal' }
  return { href: '#/booking/demo', label: 'Book another call' }
}

/* ---------- lobby ---------- */
function Lobby({ mt, mic, cam, setMic, setCam, onJoin }) {
  const others = mt.people.filter((p) => !p.me)
  const live = mt.startAt > 0
  const home = guestHome(mt)
  return (
    <div className="meeting-lobby">
      <div className="meeting-brand row between">
        <span className="row"><span className="meeting-logo">A</span><b>Acme</b></span>
        {mt.guestView && <a className="meeting-backlink" href={home.href}><ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />{mt.guest === GUESTS.rossi ? 'Client portal' : 'Back'}</a>}
      </div>
      <div className="meeting-lobby-grid">
        <div className="meeting-preview">
          {cam ? <div className="meeting-cam-on"><Avatar name={mt.meName} size={96} /><span className="xs muted">Camera preview</span></div>
               : <div className="meeting-cam-off"><VideoOff size={22} strokeWidth={1.8} aria-hidden="true" /><span className="small">Camera is off</span></div>}
          <div className="meeting-preview-ctrls">
            <RoundBtn on={mic} onClick={() => setMic(!mic)} icon={mic ? Mic : MicOff} label={mic ? 'Turn off microphone' : 'Turn on microphone'} />
            <RoundBtn on={cam} onClick={() => setCam(!cam)} icon={cam ? Video : VideoOff} label={cam ? 'Turn off camera' : 'Turn on camera'} />
          </div>
          <span className="meeting-name-tag">{mt.meName}</span>
        </div>
        <div className="meeting-ready">
          <h1>{mt.title}</h1>
          <div className="muted">{mt.m.when}</div>
          <div className="row" style={{ margin: '16px 0 4px' }}>
            <span className="avatars">{others.map((p) => <Avatar key={p.name} name={p.name} size={26} />)}</span>
            <span className="small">{others.length === 0 ? 'Nobody else is invited yet' : live ? `${others.map((p) => p.name).join(' and ')} ${others.length > 1 ? 'are' : 'is'} in the call` : `Waiting for ${others.map((p) => p.name).join(' and ')}`}</span>
          </div>
          <Button variant="primary" className="meeting-join" onClick={onJoin}>Join now</Button>
          <div className="stack sm" style={{ marginTop: 18 }}>
            <Field label="Camera"><Select options={['FaceTime HD Camera', 'Logitech C920']} /></Field>
            <Field label="Microphone"><Select options={['MacBook Pro Microphone', 'Jabra Evolve2 65']} /></Field>
            <Field label="Speaker"><Select options={['MacBook Pro Speakers', 'Jabra Evolve2 65']} /></Field>
          </div>
          <p className="xs muted" style={{ marginTop: 14 }}>{mt.guestView ? 'This meeting is recorded and transcribed. The host decides what to share with you afterwards.' : 'This meeting is recorded and transcribed. You can stop recording during the call.'}</p>
        </div>
      </div>
    </div>
  )
}

function RoundBtn({ on, onClick, icon: Icon, label, danger, active, className }) {
  return (
    <button className={cx('meeting-rbtn', !on && 'off', danger && 'danger', active && 'active', className)} onClick={onClick} aria-label={label} title={label} aria-pressed={active || undefined}>
      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
    </button>
  )
}

/* ---------- room ---------- */
function Room({ mt, mic, cam, setMic, setCam, secs, onLeave, rec, setRec, notes, setNotes, actions, setActions, admitted, onAdmit, settings, setSettings, aiNotes }) {
  const hasDetails = !mt.guestView && !!(mt.contactName || mt.incident || mt.request || mt.card || mt.thread)
  const [panel, setPanel] = useState(mt.guestView ? null : hasDetails ? 'details' : 'notes') // null | chat | notes | transcript | details
  const [sharing, setSharing] = useState(false)
  const [captions, setCaptions] = useState(false)
  const [hand, setHand] = useState(false)
  const toggle = (p) => setPanel((cur) => (cur === p ? null : p))
  const waiting = mt.guestView ? [] : mt.people.filter((p) => p.guest && !admitted)
  const tiles = mt.people.filter((p) => !waiting.includes(p)).map((p) => ({ ...p, speaking: p.name === mt.speaker && !waiting.length, muted: p.me ? !mic : false, camOff: p.me ? !cam : false, hand: p.me && hand }))
  const canAsk = settings.ask === 'everyone' || (!mt.guestView && (settings.ask === 'team' || mt.meName === mt.m.host))
  const lastLine = mt.transcript.filter(([who]) => who === mt.speaker).slice(-1)[0]

  return (
    <div className="meeting-room">
      <div className="meeting-top">
        <div className="row" style={{ minWidth: 0 }}><span className="meeting-logo sm">A</span><b className="truncate">{mt.title}</b></div>
        <div className="row">
          {rec && <Chip tone="bad"><Circle size={8} fill="currentColor" strokeWidth={1.8} aria-hidden="true" />Recording</Chip>}
          {rec && <span className="row xs muted meeting-hide-sm"><ScrollText size={14} strokeWidth={1.8} aria-hidden="true" />Live transcript</span>}
        </div>
      </div>

      <div className="meeting-body">
        <div className={cx('meeting-stage', sharing && 'sharing')}>
          {sharing && (
            <div className="meeting-share">
              <div className="meeting-share-bar"><MonitorUp size={14} strokeWidth={1.8} aria-hidden="true" />You are presenting<Button size="sm" onClick={() => setSharing(false)}>Stop presenting</Button></div>
              <div className="meeting-share-mock">
                <div className="meeting-share-side" />
                <div className="meeting-share-cols">
                  {['Lead', 'Demo', 'Proposal', 'Won'].map((c, i) => (
                    <div key={c}><span className="xs muted">{c}</span>{Array.from({ length: 3 - (i % 2) }).map((_, j) => <i key={j} />)}</div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {waiting.length > 0 && (
            <div className="meeting-admit" role="status">
              <Hourglass size={16} strokeWidth={1.8} aria-hidden="true" />
              <span className="grow">{waiting.map((p) => p.name).join(' and ')} {waiting.length > 1 ? 'are' : 'is'} in the waiting room</span>
              <Button size="sm" variant="primary" onClick={onAdmit}>{waiting.length > 1 ? 'Admit all' : 'Admit'}</Button>
            </div>
          )}
          <div className={cx('meeting-tiles', tiles.length === 2 && 'two')}>
            {tiles.map((t) => (
              <div key={t.name} className={cx('meeting-tile', t.speaking && 'speaking')}>
                {t.camOff ? <Avatar name={t.name} size={64} /> : <div className="meeting-video"><Avatar name={t.name} size={sharing ? 44 : 84} /></div>}
                <div className="meeting-tile-name">
                  {t.muted ? <MicOff size={14} strokeWidth={1.8} aria-label="Muted" /> : <Mic size={14} strokeWidth={1.8} aria-hidden="true" />}
                  <span>{t.me ? 'You' : t.name}</span>
                </div>
                {t.hand && <span className="meeting-hand"><Hand size={14} strokeWidth={1.8} aria-label="Hand raised" /></span>}
              </div>
            ))}
          </div>
          {captions && lastLine && (
            <div className="meeting-captions"><b>{lastLine[0]}</b> {lastLine[2]}</div>
          )}
        </div>

        {panel && <SidePanel mt={mt} panel={panel} setPanel={setPanel} hasDetails={hasDetails} rec={rec} notes={notes} setNotes={setNotes} actions={actions} setActions={setActions}
          settings={settings} setSettings={setSettings} canAsk={canAsk} aiNotes={aiNotes} />}
      </div>

      <div className="meeting-controls">
        <div className="meeting-ctrl-left small muted"><span className="ez-mono">{fmt(secs)}</span> · <span className="ez-mono">{tiles.length}</span> people</div>
        <div className="row meeting-ctrl-mid">
          <RoundBtn on={mic} onClick={() => setMic(!mic)} icon={mic ? Mic : MicOff} label={mic ? 'Mute' : 'Unmute'} />
          <RoundBtn on={cam} onClick={() => setCam(!cam)} icon={cam ? Video : VideoOff} label={cam ? 'Stop video' : 'Start video'} />
          <RoundBtn on onClick={() => setSharing(!sharing)} icon={MonitorUp} label={sharing ? 'Stop presenting' : 'Share screen'} active={sharing} />
          <RoundBtn on onClick={() => setCaptions(!captions)} icon={Captions} label={captions ? 'Turn off captions' : 'Turn on captions'} active={captions} className="meeting-hide-sm" />
          <RoundBtn on onClick={() => setHand(!hand)} icon={Hand} label={hand ? 'Lower hand' : 'Raise hand'} active={hand} className="meeting-hide-sm" />
          {!mt.guestView && <RoundBtn on onClick={() => setRec(!rec)} icon={Circle} label={rec ? 'Stop recording' : 'Start recording'} active={rec} />}
          <button className="meeting-leave" onClick={onLeave} aria-label="Leave call" title="Leave call"><PhoneOff size={18} strokeWidth={1.8} aria-hidden="true" /></button>
        </div>
        <div className="row meeting-ctrl-right">
          <RoundBtn on onClick={() => toggle('chat')} icon={MessageSquare} label="Chat" active={panel === 'chat'} />
          {mt.guestView && canAsk && <RoundBtn on onClick={() => toggle('ask')} icon={Sparkles} label="Ask AI" active={panel === 'ask'} />}
          {mt.guestView
            ? <RoundBtn on onClick={() => toggle('transcript')} icon={ScrollText} label="Transcript" active={panel === 'transcript'} />
            : <RoundBtn on onClick={() => toggle('notes')} icon={NotebookPen} label="Notes" active={panel === 'notes' || panel === 'transcript'} />}
          {hasDetails && <RoundBtn on onClick={() => toggle('details')} icon={mt.contactName ? Contact : Info} label={mt.contactName ? 'CRM context' : 'Details'} active={panel === 'details'} />}
        </div>
      </div>
    </div>
  )
}

function SidePanel({ mt, panel, setPanel, hasDetails, rec, notes, setNotes, actions, setActions, settings, setSettings, canAsk, aiNotes }) {
  const [msgs, setMsgs] = useState(mt.isDemo ? [
    { who: 'Sara Ali', text: 'Sharing the pricing page link: acme.com/pricing', time: '10:34' },
    { who: 'Priya Mehta', text: 'Thanks.', time: '10:35' },
  ] : [{ who: mt.m.host, text: 'Agenda: open items, next steps, questions.', time: fmtH(NOW_H) }])
  const [draft, setDraft] = useState('')
  const [noteDraft, setNoteDraft] = useState('')
  const tabs = mt.guestView
    ? [['chat', 'Chat'], ['transcript', 'Transcript'], ...(canAsk ? [['ask', 'Ask AI']] : [])]
    : [['chat', 'Chat'], ['notes', 'Notes'], ['transcript', 'Transcript'], ...(hasDetails ? [['details', mt.contactName ? 'CRM' : 'Details']] : [])]
  const isHost = !mt.guestView && mt.meName === mt.m.host
  const sendChat = () => { if (!draft.trim()) return; setMsgs((m) => [...m, { who: mt.meName, text: draft.trim(), time: fmtH(NOW_H) }]); setDraft('') }
  const addNote = () => { if (!noteDraft.trim()) return; setNotes((n) => [...n, noteDraft.trim()]); setNoteDraft('') }
  const liveNotes = mt.isDemo ? AI_NOTES : [`${mt.m.name}${mt.guest?.org ? ` with ${mt.guest.org}` : ''}`, 'Notes appear here as the call goes on']

  return (
    <aside className="meeting-side">
      <div className="meeting-side-head">
        <div className="vela-tabs meeting-side-tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={panel === id} className="vela-tab" onClick={() => setPanel(id)}>{label}{id === 'details' && <Lock size={12} strokeWidth={1.8} aria-label="Team only" />}</button>
          ))}
        </div>
        <button className="meeting-x" onClick={() => setPanel(null)} aria-label="Close panel"><X size={16} strokeWidth={1.8} aria-hidden="true" /></button>
      </div>

      {panel === 'chat' && (
        <>
          <div className="meeting-side-body">
            <div className="xs muted" style={{ marginBottom: 10 }}>Messages are visible to everyone in the call and saved with the meeting.</div>
            {msgs.map((m, i) => (
              <div key={i} className="meeting-chat">
                <div className="row"><b className="small">{m.who === mt.meName ? 'You' : m.who}</b><span className="xs muted ez-mono">{m.time}</span></div>
                <div>{m.text}</div>
              </div>
            ))}
          </div>
          <div className="meeting-side-input">
            <input placeholder="Send a message to everyone" aria-label="Message" value={draft} onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') sendChat() }} />
            <button className={cx('meeting-send', draft.trim() && 'on')} onClick={sendChat} aria-label="Send message" disabled={!draft.trim()}><SendHorizontal size={16} strokeWidth={1.8} aria-hidden="true" /></button>
          </div>
        </>
      )}

      {panel === 'notes' && (
        <>
          <div className="meeting-side-body">
            <div className="meeting-label"><Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />AI notes · {aiNotes === false ? 'off' : rec ? 'updating live' : 'paused while recording is off'}</div>
            {aiNotes === false
              ? <p className="small muted">Out of AI credits, so live notes are off. The transcript is still saved. <a className="meeting-link" href={`${window.location.href.split('#')[0]}#/ai/connections`} target="_blank" rel="noreferrer">Add credits</a></p>
              : <ul className="meeting-notes">{liveNotes.map((n) => <li key={n}>{n}</li>)}</ul>}
            <AskBox mt={mt} actions={actions} notes={mt.isDemo ? AI_NOTES : []} canAsk={canAsk} />
            {notes.length > 0 && <>
              <div className="meeting-label" style={{ marginTop: 16 }}>Your notes</div>
              <ul className="meeting-notes">{notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
            </>}
            <div className="meeting-label" style={{ marginTop: 16 }}>Action items</div>
            <div className="stack sm">
              {actions.map((a) => (
                <div key={a.id} className="row small">
                  <Checkbox checked={a.keep} label={`Make a task: ${a.text}`} onChange={(v) => setActions((all) => all.map((x) => (x.id === a.id ? { ...x, keep: v } : x)))} />
                  <span className="grow">{a.text}</span><span className="xs muted">{a.owner.split(' ')[0]}</span>
                </div>
              ))}
            </div>
            <p className="xs muted" style={{ marginTop: 16 }}>Ticked items become tasks in My work when the meeting ends. The notes go to Recordings and notes.</p>
            <div className="stack sm meeting-settings">
              <Field label="Send the notes to">
                <select className="select" value={settings.notesTo} onChange={(e) => setSettings({ notesTo: e.target.value })}>{NOTES_TO.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
              </Field>
              <Field label="Who can ask AI in this call">
                <select className="select" value={settings.ask} disabled={!isHost} onChange={(e) => setSettings({ ask: e.target.value })}>{ASK.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
              </Field>
              {!isHost && <div className="xs muted">Only {mt.m.host} (the host) can change who can ask.</div>}
              <AiSource newTab />
            </div>
          </div>
          <div className="meeting-side-input">
            <input placeholder="Add a note" aria-label="Add a note" value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addNote() }} />
            <button className={cx('meeting-send', noteDraft.trim() && 'on')} onClick={addNote} aria-label="Add note" disabled={!noteDraft.trim()}><SendHorizontal size={16} strokeWidth={1.8} aria-hidden="true" /></button>
          </div>
        </>
      )}

      {panel === 'transcript' && (
        <div className="meeting-side-body">
          {mt.transcript.map(([who, t, text]) => (
            <div key={t} className="meeting-line">
              <div className="row"><b className="small">{who === mt.meName ? 'You' : who}</b><span className="xs muted ez-mono">{t}</span></div>
              <div className="small">{text}</div>
            </div>
          ))}
          <div className="xs muted row" style={{ marginTop: 6 }}><span className={cx('dot', rec ? 'ok' : 'warn')} />{rec ? 'Transcribing' : 'Paused · recording is off'}</div>
        </div>
      )}

      {panel === 'ask' && <div className="meeting-side-body"><AskBox mt={mt} actions={mt.guestView ? [] : actions} notes={!mt.guestView && mt.isDemo ? AI_NOTES : []} canAsk={canAsk} open /></div>}
      {panel === 'details' && <Details mt={mt} />}
    </aside>
  )
}

/* In-call AI questions (Zoom AI Companion): presets plus free text, answered from the call so far. One credit each. */
function AskBox({ mt, actions, notes, canAsk, open }) {
  const [q, setQ] = useState('')
  const [answers, setAnswers] = useState([])
  const [shown, setShown] = useState(!!open)
  if (!canAsk) return <p className="xs muted" style={{ marginTop: 14 }}>The host has turned off AI questions for you in this call.</p>
  const ask = (question) => {
    if (!question.trim()) return
    // Guests only get answers from what was said out loud, never from the team's notes.
    const summary = notes.length ? `${notes.join('. ')}.` : `So far: ${mt.transcript.slice(-3).map(([who, , text]) => `${who.split(' ')[0]}: ${text}`).join(' ')}`
    const rec = { title: mt.title, summary, actions, transcript: mt.transcript }
    runAi(() => { setAnswers((a) => [{ q: question.trim(), ...answerFrom([rec], question, STAFF) }, ...a]); setQ('') }, { newTab: true })
  }
  if (!shown) return <button className="meeting-link xs row" style={{ marginTop: 10 }} onClick={() => setShown(true)}><Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />Ask AI about this call</button>
  return (
    <div className="meeting-ask">
      <div className="meeting-label" style={{ marginTop: open ? 0 : 16 }}>Ask AI about this call</div>
      <div className="row wrap" style={{ gap: 6 }}>{ASK_PRESETS.map((p) => <Button key={p} size="sm" variant="ghost" onClick={() => ask(p)}>{p}</Button>)}</div>
      <div className="meeting-side-input meeting-ask-input">
        <input placeholder="Ask a question" aria-label="Ask AI a question" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') ask(q) }} />
        <button className={cx('meeting-send', q.trim() && 'on')} onClick={() => ask(q)} aria-label="Ask" disabled={!q.trim()}><SendHorizontal size={16} strokeWidth={1.8} aria-hidden="true" /></button>
      </div>
      {answers.map((a, i) => (
        <div key={answers.length - i} className="meeting-answer">
          <div className="xs muted">{a.q}</div>
          <div className="small">{a.text}</div>
        </div>
      ))}
      {open && <AiSource newTab />}
    </div>
  )
}

/* Team-only context: the contact and their deal, plus the request, card, incident or conversation the call is about. */
function Details({ mt }) {
  const deals = useDeals()
  useContacts()
  const c = mt.contactName && findContact(mt.contactName)
  const deal = dealFor(mt, deals)
  const stages = deal ? PIPELINES[deal.pipeline].stages : []
  const setStage = (id) => {
    const before = deal.stage
    patchDeal(deal.id, { stage: id })
    toastUndo(`${deal.name} moved to ${stages.find((s) => s.id === id)?.label}`, () => patchDeal(deal.id, { stage: before }))
  }
  const ext = (to, label) => <a className="vela-btn vela-btn--secondary vela-btn--sm" href={openTab(to)} target="_blank" rel="noreferrer"><ExternalLink size={14} strokeWidth={1.8} aria-hidden="true" />{label}</a>
  return (
    <div className="meeting-side-body">
      <div className="meeting-agent-only"><Lock size={12} strokeWidth={1.8} aria-hidden="true" />Only visible to the Acme team</div>
      {mt.incident && (
        <div className="stack sm" style={{ marginTop: 12 }}>
          <div className="meeting-label">Incident</div>
          <b>{mt.incident.id} · {mt.incident.title}</b>
          <div className="row wrap"><Chip tone="bad">{mt.incident.sev}</Chip><Chip>{mt.incident.stage}</Chip></div>
          <div className="small muted">{mt.incident.product} · lead {mt.incident.lead} · <span className="ez-mono">{mt.incident.affected}</span> customers affected</div>
          <div>{ext(incidentHref(mt.incident.id), 'Open incident')}</div>
        </div>
      )}
      {mt.request && (
        <div className="stack sm" style={{ marginTop: 12 }}>
          <div className="meeting-label">Request</div>
          <div className="meeting-item"><span className="grow"><span className="ez-table__id">#{mt.request.id}</span>{mt.request.subject}</span><Chip tone="acc">{mt.request.status}</Chip></div>
          <div>{ext(requestHref(mt.request.id), 'Open request')}</div>
        </div>
      )}
      {mt.card && (
        <div className="stack sm" style={{ marginTop: 12 }}>
          <div className="meeting-label">Card</div>
          <div className="meeting-item"><span className="grow"><span className="ez-table__id">{mt.card.id}</span>{mt.card.title}</span></div>
          <div>{ext(cardHref(mt.card.id), 'Open card')}</div>
        </div>
      )}
      {mt.thread && <div style={{ marginTop: 12 }}>{ext(`/inbox/all?thread=${mt.thread}`, 'Open conversation')}</div>}
      {c && (
        <>
          <div className="row" style={{ margin: '16px 0 12px' }}>
            <Avatar name={c.name} size={40} />
            <div className="grow"><b>{c.name}</b><div className="small muted">{[c.role, c.company, c.country].filter((x) => x && x !== '—').join(' · ')}</div></div>
          </div>
          <dl className="meeting-dl">
            <dt>Owner</dt><dd>{c.owner}</dd>
            {c.score != null && <><dt>Lead score</dt><dd className="ez-mono">{c.score}</dd></>}
            {deal && <>
              <dt>Deal</dt><dd><a href={openTab(dealHref(deal.id))} target="_blank" rel="noreferrer">{deal.name}</a> · <span className="ez-mono">${deal.value.toLocaleString('en-US')}</span></dd>
              <dt>Stage</dt><dd><select className="select meeting-select" value={deal.stage} onChange={(e) => setStage(e.target.value)} aria-label="Deal stage">
                {stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select></dd>
            </>}
          </dl>
          <div style={{ marginTop: 14 }}>{ext(contactHref(c.id), 'Open contact in CRM')}</div>
        </>
      )}
      {mt.contactName && !c && <p className="small muted" style={{ marginTop: 12 }}>{mt.contactName} is not in the CRM yet.</p>}
    </div>
  )
}

/* ---------- end screen: Acme team ---------- */
function Ended({ mt, secs, recId, recorded, actions, onRejoin }) {
  const nav = useNavigate()
  const deals = useDeals()
  const deal = dealFor(mt, deals)
  const stages = deal ? PIPELINES[deal.pipeline].stages : []
  useRecordings()
  const rec = findRecording(recId)
  const [follow, setFollow] = useState(() => !!rec?.followUp)
  const tasks = actions.filter((a) => a.keep && isStaff(a.owner))
  return (
    <div className="meeting-ended">
      <div className="meeting-ended-head">
        <h1>You left the meeting</h1>
        <p className="muted">{mt.title} · <span className="ez-mono">{fmt(secs)}</span></p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
          <Button onClick={onRejoin}>Rejoin</Button>
          <Button variant="primary" onClick={() => nav(recordingHref(recId))}>Open in Recordings and notes</Button>
          <Button variant="ghost" onClick={() => nav('/home/my-work')}>Go to My work</Button>
        </div>
      </div>
      <div className="meeting-ended-grid">
        <section className="panel">
          <div className="panel-head"><h3 className="row"><Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />AI summary</h3><Chip tone="ok"><CircleCheck size={12} strokeWidth={1.8} aria-hidden="true" />Saved</Chip></div>
          <div className="panel-body stack">
            <p>{rec?.summary}</p>
            {rec?.decisions.length > 0 && <div><div className="meeting-label">Decisions and notes</div><ul className="meeting-notes">{rec.decisions.map((d) => <li key={d}>{d}</li>)}</ul></div>}
            <div><div className="meeting-label">Action items</div>
              <div className="stack sm">
                {actions.map((a) => (
                  <div key={a.id} className="row small">{a.keep && isStaff(a.owner) ? <Check size={14} strokeWidth={1.8} aria-label="Task created" className="ok" /> : <span className="meeting-gap" />}<span className="grow">{a.text}</span><span className="muted xs">{a.owner} · {a.due}</span></div>
                ))}
              </div>
            </div>
            <div className="xs muted">{tasks.length ? <>Saved to Recordings and notes{mt.contactName && findContact(mt.contactName) ? ` and ${mt.contactName}'s CRM timeline` : ''}, with <button className="meeting-link" onClick={() => nav('/home/my-work')}><span className="ez-mono">{tasks.length}</span> {tasks.length === 1 ? 'task' : 'tasks'} in My work</button>.</> : `Saved to Recordings and notes${mt.contactName && findContact(mt.contactName) ? ` and ${mt.contactName}'s CRM timeline` : ''}.`}</div>
            {rec?.summary && <AiSource newTab />}
          </div>
        </section>
        <section className="stack">
          {deal && rec && (
            <div className="panel">
              <div className="panel-head"><h3>{deal.name}</h3><span className="meeting-agent-only"><Lock size={12} strokeWidth={1.8} aria-hidden="true" />Team only</span></div>
              <div className="panel-body">
                <div className="small muted">Now in {stages.find((x) => x.id === deal.stage)?.label} · <span className="ez-mono">${deal.value.toLocaleString('en-US')}</span></div>
                {suggestionsOf(rec).length ? <CrmSuggestions rec={rec} newTab source={false} /> : <div className="xs muted" style={{ marginTop: 8 }}>No CRM updates suggested.</div>}
              </div>
            </div>
          )}
          <div className="panel">
            <div className="panel-body stack sm">
              <div className="row small"><Video size={14} className="muted" strokeWidth={1.8} aria-hidden="true" /><span className="grow">Recording</span><span className="muted">{recorded ? 'Saved' : 'Not recorded'}</span></div>
              <div className="row small"><ScrollText size={14} className="muted" strokeWidth={1.8} aria-hidden="true" /><span className="grow">Transcript</span><span className="muted">{recorded ? 'Ready' : 'None'}</span></div>
              {mt.guest && (
                <div className="row small"><Users size={14} className="muted" strokeWidth={1.8} aria-hidden="true" /><span className="grow">Send summary to {mt.guest.name}</span>
                  <Switch on={follow} label={`Send summary to ${mt.guest.name}`} onChange={(v) => { setFollow(v); patchRecording(recId, { followUp: v }) }} /></div>
              )}
              {mt.event && <Button size="sm" variant="ghost" onClick={() => nav(eventHref(mt.event.id))} style={{ alignSelf: 'flex-start' }}>Open on calendar</Button>}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

/* ---------- end screen: customer ---------- */
function GuestEnded({ mt, secs, onRejoin }) {
  const [rating, setRating] = useState(null)
  const [{ notesTo }] = useRoomSettings(mt.room)
  const home = guestHome(mt)
  return (
    <div className="meeting-ended meeting-ended-guest">
      <div className="meeting-ended-head">
        <span className="meeting-logo">A</span>
        <h1>You left the meeting</h1>
        <p className="muted">{mt.title} · <span className="ez-mono">{fmt(secs)}</span></p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
          <Button onClick={onRejoin}>Rejoin</Button>
          <a className="vela-btn vela-btn--primary" href={home.href}>{home.label}</a>
        </div>
      </div>
      <section className="panel">
        <div className="panel-body stack">
          <div className="row small"><Sparkles size={14} className="muted" strokeWidth={1.8} aria-hidden="true" /><span className="grow">{notesTo === 'everyone' ? `The meeting notes are on their way to you${mt.guest === GUESTS.rossi ? ' in your client portal' : ' by email'}.` : `${mt.m.host} keeps the notes for the Acme team. Ask them if you need a copy.`}</span></div>
          <div className="divider" style={{ margin: 0 }} />
          {rating ? <div className="small muted row"><Check size={14} strokeWidth={1.8} aria-hidden="true" />Thanks for the feedback.</div> : (
            <div className="row between wrap">
              <span className="small">How was the call quality?</span>
              <div className="row"><Button size="sm" icon={ThumbsUp} onClick={() => setRating('up')}>Good</Button><Button size="sm" icon={ThumbsDown} onClick={() => setRating('down')}>Poor</Button></div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
