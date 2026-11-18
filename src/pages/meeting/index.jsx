import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Mic, MicOff, Video, VideoOff, MonitorUp, Captions, Hand, PhoneOff, MessageSquare, NotebookPen,
  ScrollText, Contact, Lock, SendHorizontal, Circle, CircleCheck, ExternalLink, Sparkles, Users, X,
  ThumbsUp, ThumbsDown, Check, ArrowLeft,
} from 'lucide-react'
import { Avatar, Button, Chip, Checkbox, Select, Field, cx } from '../../components/ui'
import './meeting.css'

/*
  Native meeting room. Query params (all optional):
    as=guest      customer view (no CRM context, no deal update, no recording control)
    m=<meeting>   demo (default) | checkin | training | onboarding | support
    org=rossi     guest is Marco Rossi from Rossi Labs (client portal) instead of Priya Mehta from Kite HQ
*/
const GUESTS = {
  kite: { name: 'Priya Mehta', org: 'Kite HQ', zone: 'GMT+5:30' },
  rossi: { name: 'Marco Rossi', org: 'Rossi Labs', zone: 'CET' },
}
const MEETINGS = {
  demo: { name: 'Acme CRM demo', host: 'Sara Ali', extra: 'Rafi Hasan', org: 'kite', when: 'Tue 17 Nov · 11:00–11:45', mins: 45 },
  onboarding: { name: 'Onboarding call', host: 'Rafi Hasan', org: 'kite', when: 'Acme video meeting · 30 min', mins: 30 },
  support: { name: 'Support call', host: 'Rafi Hasan', org: 'kite', when: 'Acme video meeting · 20 min', mins: 20 },
  checkin: { name: 'Phase 2 check-in', host: 'Rafi Hasan', org: 'rossi', when: 'Thu 19 Nov · 11:00–11:45 CET', mins: 45 },
  training: { name: 'Team training session', host: 'Arif Sarkar', extra: 'Rafi Hasan', org: 'rossi', when: 'Thu 26 Nov · 10:00–11:00 CET', mins: 60 },
}

const DEMO_TRANSCRIPT = [
  ['Sara Ali', '00:16:02', 'This is the pipeline view. Each stage can have its own required fields.'],
  ['Priya Mehta', '00:16:40', 'Can we limit who sees deal amounts? Our interns should not.'],
  ['Sara Ali', '00:17:05', 'Yes, field permissions are per role on the Business plan.'],
  ['Priya Mehta', '00:17:51', 'And SSO is included there as well?'],
  ['Rafi Hasan', '00:18:10', 'It is. I can share the setup guide after the call.'],
]
const genericTranscript = (host, guest) => [
  [host, '00:00:12', `Hi ${guest.split(' ')[0]}, thanks for joining. Can you hear me well?`],
  [guest, '00:00:20', 'Yes, all good on my side.'],
  [host, '00:00:41', 'Great. I will share my screen and we can go through the open items.'],
]

const AI_NOTES = [
  'Kite HQ needs SSO and role-based field permissions',
  'Team of 20; decision expected by 30 Nov',
  'Interested in Business plan (SSO + permissions)',
]

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

function useMeeting() {
  const [params] = useSearchParams()
  const guestView = params.get('as') === 'guest'
  const key = MEETINGS[params.get('m')] ? params.get('m') : 'demo'
  const STAFF = ['Sara Ali', 'Arif Sarkar', 'Rafi Hasan', 'Tanvir Ahmed', 'Omar Faruk']
  const host = STAFF.includes(params.get('host')) ? params.get('host') : MEETINGS[key].host
  const m = { ...MEETINGS[key], host, extra: MEETINGS[key].extra === host ? undefined : MEETINGS[key].extra, when: params.get('when') || MEETINGS[key].when }
  const guest = GUESTS[params.get('org') === 'rossi' ? 'rossi' : m.org]
  const isDemo = key === 'demo' && guest === GUESTS.kite && host === 'Sara Ali'
  const title = `${m.name} · ${guest.org}`
  const people = [
    { name: guest.name, sub: guest.org, guest: true },
    { name: m.host, sub: 'Acme' },
    ...(m.extra ? [{ name: m.extra, sub: 'Acme' }] : []),
  ]
  // In the team view the agent is Rafi Hasan when he is in the call, otherwise the host.
  const meName = guestView ? guest.name : (people.find((p) => p.name === 'Rafi Hasan') ? 'Rafi Hasan' : m.host)
  const speaker = guestView ? m.host : guest.name
  const transcript = isDemo ? DEMO_TRANSCRIPT : genericTranscript(m.host, guest.name)
  return { key, m, guest, guestView, isDemo, title, people: people.map((p) => ({ ...p, me: p.name === meName })), meName, speaker, transcript, startAt: isDemo ? 18 * 60 + 42 : 0 }
}

export default function Page() {
  const mt = useMeeting()
  const [stage, setStage] = useState('lobby')
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [secs, setSecs] = useState(mt.startAt)

  useEffect(() => {
    if (stage !== 'room') return
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [stage])

  return (
    <div className="meeting">
      {stage === 'lobby' && <Lobby mt={mt} mic={mic} cam={cam} setMic={setMic} setCam={setCam} onJoin={() => setStage('room')} />}
      {stage === 'room' && <Room mt={mt} mic={mic} cam={cam} setMic={setMic} setCam={setCam} secs={secs} onLeave={() => setStage('ended')} />}
      {stage === 'ended' && (mt.guestView
        ? <GuestEnded mt={mt} secs={secs} onRejoin={() => setStage('room')} />
        : <Ended mt={mt} secs={secs} onRejoin={() => setStage('room')} />)}
    </div>
  )
}

/* Where the guest goes after the call: their client portal, or the public booking page. */
function guestHome(mt) {
  if (mt.guest === GUESTS.rossi) return { href: new URL('portal.html#/meetings', window.location.href.split('#')[0]).href, label: 'Back to your client portal' }
  return { href: '#/booking/demo', label: 'Book another call' }
}

/* ---------- lobby ---------- */
function Lobby({ mt, mic, cam, setMic, setCam, onJoin }) {
  const inCall = mt.people.filter((p) => !p.me)
  const home = guestHome(mt)
  return (
    <div className="meeting-lobby">
      <div className="meeting-brand row between">
        <span className="row"><span className="meeting-logo">A</span><b>Acme</b></span>
        {mt.guestView && <a className="meeting-backlink" href={home.href}><ArrowLeft size={14} strokeWidth={1.8} />{mt.guest === GUESTS.rossi ? 'Client portal' : 'Back'}</a>}
      </div>
      <div className="meeting-lobby-grid">
        <div className="meeting-preview">
          {cam ? <div className="meeting-cam-on"><Avatar name={mt.meName} size={96} /><span className="xs muted">Camera preview</span></div>
               : <div className="meeting-cam-off"><VideoOff size={22} strokeWidth={1.8} /><span className="small">Camera is off</span></div>}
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
            <span className="avatars">{inCall.map((p) => <Avatar key={p.name} name={p.name} size={26} />)}</span>
            <span className="small">{inCall.map((p) => p.name).join(' and ')} {inCall.length > 1 ? 'are' : 'is'} in the call</span>
          </div>
          <Button variant="primary" className="meeting-join" onClick={onJoin}>Join now</Button>
          <div className="stack sm" style={{ marginTop: 18 }}>
            <Field label="Camera"><Select options={['FaceTime HD Camera', 'Logitech C920']} /></Field>
            <Field label="Microphone"><Select options={['MacBook Pro Microphone', 'Jabra Evolve2 65']} /></Field>
            <Field label="Speaker"><Select options={['MacBook Pro Speakers', 'Jabra Evolve2 65']} /></Field>
          </div>
          <p className="xs muted" style={{ marginTop: 14 }}>This meeting is recorded and transcribed. Notes are shared with participants afterwards.</p>
        </div>
      </div>
    </div>
  )
}

function RoundBtn({ on, onClick, icon: Icon, label, danger, active }) {
  return (
    <button className={cx('meeting-rbtn', !on && 'off', danger && 'danger', active && 'active')} onClick={onClick} aria-label={label} title={label} aria-pressed={active || undefined}>
      <Icon size={18} strokeWidth={1.8} />
    </button>
  )
}

/* ---------- room ---------- */
function Room({ mt, mic, cam, setMic, setCam, secs, onLeave }) {
  const [panel, setPanel] = useState(mt.guestView ? null : mt.isDemo ? 'crm' : 'notes') // null | chat | notes | transcript | crm
  const [sharing, setSharing] = useState(false)
  const [captions, setCaptions] = useState(false)
  const [hand, setHand] = useState(false)
  const [rec, setRec] = useState(true)
  const toggle = (p) => setPanel((cur) => (cur === p ? null : p))
  const tiles = mt.people.map((p) => ({ ...p, speaking: p.name === mt.speaker, muted: p.me ? !mic : p.name === 'Sara Ali' && !mt.guestView, camOff: p.me ? !cam : false, hand: p.me && hand }))
  const lastLine = mt.transcript.filter(([who]) => who === mt.speaker).slice(-1)[0]

  return (
    <div className="meeting-room">
      <div className="meeting-top">
        <div className="row" style={{ minWidth: 0 }}><span className="meeting-logo sm">A</span><b className="truncate">{mt.title}</b></div>
        <div className="row">
          {rec && <Chip tone="bad"><Circle size={8} fill="currentColor" strokeWidth={1.8} />Recording</Chip>}
          <span className="row xs muted meeting-hide-sm"><ScrollText size={14} strokeWidth={1.8} />Live transcript</span>
          <span className="small muted ez-mono">{fmt(secs)}</span>
        </div>
      </div>

      <div className="meeting-body">
        <div className={cx('meeting-stage', sharing && 'sharing')}>
          {sharing && (
            <div className="meeting-share">
              <div className="meeting-share-bar"><MonitorUp size={14} strokeWidth={1.8} />You are presenting<Button size="sm" onClick={() => setSharing(false)}>Stop presenting</Button></div>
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
          <div className={cx('meeting-tiles', tiles.length === 2 && 'two')}>
            {tiles.map((t) => (
              <div key={t.name} className={cx('meeting-tile', t.speaking && 'speaking')}>
                {t.camOff ? <Avatar name={t.name} size={64} /> : <div className="meeting-video"><Avatar name={t.name} size={sharing ? 44 : 84} /></div>}
                <div className="meeting-tile-name">
                  {t.muted ? <MicOff size={14} strokeWidth={1.8} /> : <Mic size={14} strokeWidth={1.8} />}
                  <span>{t.me ? 'You' : t.name}</span>
                </div>
                {t.hand && <span className="meeting-hand"><Hand size={14} strokeWidth={1.8} /></span>}
              </div>
            ))}
          </div>
          {captions && lastLine && (
            <div className="meeting-captions"><b>{lastLine[0]}</b> {lastLine[2]}</div>
          )}
        </div>

        {panel && <SidePanel mt={mt} panel={panel} setPanel={setPanel} />}
      </div>

      <div className="meeting-controls">
        <div className="meeting-ctrl-left small muted"><span className="ez-mono">{fmt(secs)}</span> · <span className="ez-mono">{tiles.length}</span> people</div>
        <div className="row meeting-ctrl-mid">
          <RoundBtn on={mic} onClick={() => setMic(!mic)} icon={mic ? Mic : MicOff} label={mic ? 'Mute' : 'Unmute'} />
          <RoundBtn on={cam} onClick={() => setCam(!cam)} icon={cam ? Video : VideoOff} label={cam ? 'Stop video' : 'Start video'} />
          <RoundBtn on onClick={() => setSharing(!sharing)} icon={MonitorUp} label={sharing ? 'Stop presenting' : 'Share screen'} active={sharing} />
          <RoundBtn on onClick={() => setCaptions(!captions)} icon={Captions} label={captions ? 'Turn off captions' : 'Turn on captions'} active={captions} />
          <RoundBtn on onClick={() => setHand(!hand)} icon={Hand} label={hand ? 'Lower hand' : 'Raise hand'} active={hand} />
          {!mt.guestView && <RoundBtn on onClick={() => setRec(!rec)} icon={Circle} label={rec ? 'Stop recording' : 'Start recording'} active={rec} />}
          <button className="meeting-leave" onClick={onLeave} aria-label="Leave call" title="Leave call"><PhoneOff size={18} strokeWidth={1.8} /></button>
        </div>
        <div className="row meeting-ctrl-right">
          <RoundBtn on onClick={() => toggle('chat')} icon={MessageSquare} label="Chat" active={panel === 'chat'} />
          {mt.guestView
            ? <RoundBtn on onClick={() => toggle('transcript')} icon={ScrollText} label="Transcript" active={panel === 'transcript'} />
            : <RoundBtn on onClick={() => toggle('notes')} icon={NotebookPen} label="Notes" active={panel === 'notes' || panel === 'transcript'} />}
          {!mt.guestView && mt.isDemo && <RoundBtn on onClick={() => toggle('crm')} icon={Contact} label="CRM context" active={panel === 'crm'} />}
        </div>
      </div>
    </div>
  )
}

function SidePanel({ mt, panel, setPanel }) {
  const firstHost = mt.m.host
  const [msgs, setMsgs] = useState(mt.isDemo ? [
    { who: 'Sara Ali', text: 'Sharing the pricing page link: acme.com/pricing', time: '11:12' },
    { who: 'Priya Mehta', text: 'Thanks.', time: '11:13' },
  ] : [{ who: firstHost, text: 'Agenda: open items, next steps, questions.', time: 'now' }])
  const [draft, setDraft] = useState('')
  const [notes, setNotes] = useState(mt.isDemo ? AI_NOTES : [`${mt.m.name} with ${mt.guest.org}`, 'Notes appear here as the call goes on'])
  const [noteDraft, setNoteDraft] = useState('')
  const tabs = mt.guestView
    ? [['chat', 'Chat'], ['transcript', 'Transcript']]
    : [['chat', 'Chat'], ['notes', 'Notes'], ['transcript', 'Transcript'], ...(mt.isDemo ? [['crm', 'CRM']] : [])]
  const sendChat = () => { if (!draft.trim()) return; setMsgs((m) => [...m, { who: mt.meName, text: draft.trim(), time: mt.isDemo ? '11:19' : 'now' }]); setDraft('') }
  const addNote = () => { if (!noteDraft.trim()) return; setNotes((n) => [...n, noteDraft.trim()]); setNoteDraft('') }
  const actions = mt.isDemo
    ? ['Send SSO setup guide to Priya', 'Send pricing for 20 seats on Business', 'Follow up on 30 Nov decision']
    : [`Send recap to ${mt.guest.name.split(' ')[0]}`, 'Book the next session']

  return (
    <aside className="meeting-side">
      <div className="meeting-side-head">
        <div className="vela-tabs meeting-side-tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={panel === id} className="vela-tab" onClick={() => setPanel(id)}>{label}{id === 'crm' && <Lock size={12} strokeWidth={1.8} />}</button>
          ))}
        </div>
        <button className="meeting-x" onClick={() => setPanel(null)} aria-label="Close panel"><X size={16} strokeWidth={1.8} /></button>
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
            <input placeholder="Send a message to everyone" value={draft} onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') sendChat() }} />
            <button className={cx('meeting-send', draft.trim() && 'on')} onClick={sendChat} aria-label="Send message" disabled={!draft.trim()}><SendHorizontal size={16} strokeWidth={1.8} /></button>
          </div>
        </>
      )}

      {panel === 'notes' && (
        <>
          <div className="meeting-side-body">
            <div className="meeting-label"><Sparkles size={14} strokeWidth={1.8} />AI notes · updating live</div>
            <ul className="meeting-notes">{notes.map((n) => <li key={n}>{n}</li>)}</ul>
            <div className="meeting-label" style={{ marginTop: 16 }}>Action items</div>
            <div className="stack sm">
              {actions.map((a, i) => (
                <div key={a} className="row small"><Checkbox checked={i === 0} label={a} /><span>{a}</span></div>
              ))}
            </div>
            <p className="xs muted" style={{ marginTop: 16 }}>Saved to the CRM timeline and {mt.guest.name.split(' ')[0]}’s chat thread when the meeting ends.</p>
          </div>
          <div className="meeting-side-input">
            <input placeholder="Add a note" value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addNote() }} />
            <button className={cx('meeting-send', noteDraft.trim() && 'on')} onClick={addNote} aria-label="Add note" disabled={!noteDraft.trim()}><SendHorizontal size={16} strokeWidth={1.8} /></button>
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
          <div className="xs muted row" style={{ marginTop: 6 }}><span className="dot ok" />Transcribing</div>
        </div>
      )}

      {panel === 'crm' && <CrmContext />}
    </aside>
  )
}

function CrmContext() {
  const nav = useNavigate()
  const [stage, setStage] = useState('Demo')
  return (
    <div className="meeting-side-body">
      <div className="meeting-agent-only"><Lock size={12} strokeWidth={1.8} />Only visible to the Acme team</div>
      <div className="row" style={{ margin: '12px 0' }}>
        <Avatar name="Priya Mehta" size={40} />
        <div className="grow"><b>Priya Mehta</b><div className="small muted">Head of Ops · Kite HQ · India</div></div>
      </div>
      <div className="row wrap" style={{ marginBottom: 14 }}>
        <Chip tone="warn">Trial · Acme CRM</Chip><Chip>Lead score <span className="ez-mono">72</span></Chip>
      </div>
      <dl className="meeting-dl">
        <dt>Trial</dt><dd>Team plan · ends in 3 days</dd>
        <dt>Owner</dt><dd>Sara Ali</dd>
        <dt>Deal</dt><dd>Kite HQ · <span className="ez-mono">$4,800</span> / yr</dd>
        <dt>Stage</dt><dd><select className="select meeting-select" value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Deal stage">
          {['Lead', 'Demo', 'Proposal', 'Negotiation', 'Won', 'Lost'].map((s) => <option key={s}>{s}</option>)}
        </select></dd>
      </dl>
      <div className="meeting-label" style={{ marginTop: 16 }}>Open requests</div>
      <div className="meeting-item"><span className="grow"><span className="ez-table__id">#1052</span>Export stops at 1,000 rows</span><Chip tone="acc">In progress</Chip></div>
      <div className="meeting-label" style={{ marginTop: 16 }}>Recent activity</div>
      <div className="meeting-activity">
        <div><span className="muted xs ez-mono">Today</span>Chat · reported CSV export limit</div>
        <div><span className="muted xs ez-mono">12 Nov</span>Chat · asked about SAML SSO</div>
        <div><span className="muted xs ez-mono">12 Nov</span>Booked this demo from chat</div>
        <div><span className="muted xs ez-mono">9 Nov</span>Started Acme CRM trial</div>
      </div>
      <Button size="sm" icon={ExternalLink} style={{ marginTop: 14 }} onClick={() => nav('/crm/contacts')}>Open contact in CRM</Button>
    </div>
  )
}

/* ---------- end screen: Acme team ---------- */
function Ended({ mt, secs, onRejoin }) {
  const nav = useNavigate()
  const [stage, setStage] = useState('Proposal')
  const [moved, setMoved] = useState(false)
  const first = mt.guest.name.split(' ')[0]
  return (
    <div className="meeting-ended">
      <div className="meeting-ended-head">
        <h1>You left the meeting</h1>
        <p className="muted">{mt.title} · <span className="ez-mono">{fmt(secs)}</span></p>
        <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
          <Button onClick={onRejoin}>Rejoin</Button>
          <Button variant="ghost" onClick={() => nav('/home/my-work')}>Return to home screen</Button>
        </div>
      </div>
      <div className="meeting-ended-grid">
        <section className="panel">
          <div className="panel-head"><h3 className="row"><Sparkles size={14} strokeWidth={1.8} />Meeting summary</h3><Chip tone="ok"><CircleCheck size={12} strokeWidth={1.8} />Saved</Chip></div>
          <div className="panel-body stack">
            {mt.isDemo
              ? <p>Sara demoed pipelines, field permissions and SSO. Kite HQ needs SSO and role-based permissions for a team of 20 and will decide by 30 Nov.</p>
              : <p>{mt.m.host} and {mt.guest.name} went through the open items for {mt.guest.org} and agreed on next steps.</p>}
            {mt.isDemo && <div><div className="meeting-label">Decisions</div><ul className="meeting-notes"><li>Evaluate the Business plan</li><li>Extend trial by 7 days for the SSO test</li></ul></div>}
            <div><div className="meeting-label">Action items</div>
              <div className="stack sm">
                {(mt.isDemo
                  ? [['Send SSO setup guide', 'Rafi Hasan'], ['Send pricing for 20 seats', 'Sara Ali'], ['Follow up on decision', 'Sara Ali · 30 Nov']]
                  : [[`Send recap to ${first}`, mt.m.host], ['Book the next session', mt.m.host]]
                ).map(([a, who]) => (
                  <div key={a} className="row small"><Checkbox checked label={a} /><span className="grow">{a}</span><span className="muted xs">{who}</span></div>
                ))}
              </div>
            </div>
            <div className="xs muted">Saved to the CRM timeline, a chat thread note and <span className="ez-mono">{mt.isDemo ? 3 : 2}</span> tasks in My work.</div>
          </div>
        </section>
        <section className="stack">
          {mt.isDemo && (
            <div className="panel">
              <div className="panel-head"><h3>Update deal</h3><span className="meeting-agent-only"><Lock size={12} strokeWidth={1.8} />Team only</span></div>
              <div className="panel-body stack">
                <div className="small muted">Kite HQ · <span className="ez-mono">$4,800</span> / yr · currently Demo</div>
                <Field label="Move to stage"><Select options={['Proposal', 'Negotiation', 'Won', 'Lost']} value={stage} onChange={(e) => { setStage(e.target.value); setMoved(false) }} /></Field>
                <Button variant="primary" onClick={() => setMoved(true)} disabled={moved}>{moved ? `Moved to ${stage}` : 'Update deal'}</Button>
              </div>
            </div>
          )}
          <div className="panel">
            <div className="panel-body stack sm">
              <div className="row small"><Video size={14} className="muted" strokeWidth={1.8} /><span className="grow">Recording</span><span className="muted">Processing…</span></div>
              <div className="row small"><ScrollText size={14} className="muted" strokeWidth={1.8} /><span className="grow">Transcript</span><span className="muted">Ready</span></div>
              <div className="row small"><Users size={14} className="muted" strokeWidth={1.8} /><span className="grow">Shared with</span><span className="muted">{mt.guest.name}</span></div>
              <Button size="sm" onClick={() => nav('/calendar/recordings')} style={{ marginTop: 6, alignSelf: 'flex-start' }}>Open in Recordings and notes</Button>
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
          <div className="row small"><Sparkles size={14} className="muted" strokeWidth={1.8} /><span className="grow">The recording, transcript and notes will be shared with you by {mt.m.host}{mt.guest === GUESTS.rossi ? ' in your client portal' : ' by email'}.</span></div>
          <div className="divider" style={{ margin: 0 }} />
          {rating ? <div className="small muted row"><Check size={14} strokeWidth={1.8} />Thanks for the feedback.</div> : (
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
