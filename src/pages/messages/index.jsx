// Team chat: a 320px list, the open conversation and an optional right pane, inside the EzyDesk shell.
// URL state: ?r=<roomId> · ?dm=<name> · ?view=threads|mentions|saved · &at=<messageId>.
// The older page slugs (support, engineering, night-shift, dm-lena, dm-tanvir) open that room or DM.
import './messages.css'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { MessagesSquare } from 'lucide-react'
import { Empty, cx } from '../../components/ui'
import { TEAM } from '../../data/mock'
import { useStore, toast } from '../settings/toast'
import { ME } from './data'
import { chat, isMember, openDm, startDemo } from './store'
import { Sidebar } from './Sidebar'
import { ChatView } from './ChatView'
import { ListView } from './Views'
import { CreateRoomModal, NewDmModal } from './Dialogs'

const SLUG = {
  support: { r: 'support' }, engineering: { r: 'engineering' }, 'night-shift': { r: 'night-shift' },
  'dm-lena': { dm: 'Lena Kraus' }, 'dm-tanvir': { dm: 'Tanvir Ahmed' },
}
const VIEWS = ['threads', 'mentions', 'saved']

export default function Page({ page }) {
  const [s] = useStore(chat)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [newRoom, setNewRoom] = useState(false)
  const [newDm, setNewDm] = useState(false)

  const view = params.get('view')
  const r = params.get('r') ?? (params.get('dm') || view ? null : SLUG[page]?.r)
  const dm = params.get('dm') ?? (params.get('r') || view ? null : SLUG[page]?.dm)
  const at = params.get('at')
  const dmOk = !!dm && dm !== ME && TEAM.some((t) => t.name === dm)

  // What is selected. `explicit` is false when nothing was asked for: desktop then shows the first room, a phone shows the list.
  let sel
  if (VIEWS.includes(view)) sel = { kind: 'view', view, explicit: true }
  else if (dmOk) sel = { kind: 'conv', id: `dm:${dm}`, explicit: true }
  else if (r && s.convs[r] && !s.convs[r].archived) sel = { kind: 'conv', id: r, explicit: true }
  else {
    const home = s.convs.support && !s.convs.support.archived && isMember(s.convs.support)
      ? 'support'
      : Object.values(s.convs).filter((c) => !c.archived && isMember(c)).sort((a, b) => b.ts - a.ts)[0]?.id
    sel = { kind: 'conv', id: home ?? null, explicit: false }
  }
  const conv = sel.kind === 'conv' && sel.id ? s.convs[sel.id] : null

  // A DM opened from a link may not exist yet.
  useEffect(() => { if (dmOk && !chat.get().convs[`dm:${dm}`]) openDm(dm) }, [dmOk, dm])
  useEffect(() => { startDemo() }, [])

  const go = (target, msgId) => {
    const q = new URLSearchParams()
    if (target?.view) q.set('view', target.view)
    else if (target?.dm) q.set('dm', target.dm)
    else if (target?.r) q.set('r', target.r)
    if (msgId) q.set('at', msgId)
    const qs = q.toString()
    navigate(`/messages/chat${qs ? `?${qs}` : ''}`)
  }
  const goConv = (id, msgId) => go(id.startsWith('dm:') ? { dm: id.slice(3) } : { r: id }, msgId)
  const back = () => navigate('/messages/chat')

  return (
    <div className={cx('tc-root', sel.explicit && 'tc-root--open')}>
      <Sidebar sel={sel} go={go} goConv={goConv} onNewRoom={() => setNewRoom(true)} onNewDm={() => setNewDm(true)} />
      {sel.kind === 'view'
        ? <ListView view={sel.view} goConv={goConv} onBack={back} />
        : conv
          ? <ChatView key={conv.id} conv={conv} at={at} goConv={goConv} onBack={back} onGone={(text) => { toast(text); back() }} />
          : <section className="tc-main tc-main--empty"><Empty icon={MessagesSquare} title="No conversation open">Pick a room or a teammate from the list.</Empty></section>}
      <CreateRoomModal open={newRoom} onClose={() => setNewRoom(false)} onCreated={(id) => go({ r: id })} />
      <NewDmModal open={newDm} onClose={() => setNewDm(false)} onCreated={(name) => { openDm(name); go({ dm: name }) }} />
    </div>
  )
}
