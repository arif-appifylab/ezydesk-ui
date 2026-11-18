// Magic browse: co-browsing like Crisp. Asks the visitor's permission, then shows their page and cursor.
// Used from a conversation (website chats with an active visitor) and from Live visitors.
import { useEffect, useRef, useState } from 'react'
import { Lock, MousePointer2, Monitor } from 'lucide-react'
import { Button, Chip, Modal } from '../../components/ui'

const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
// Where the visitor's cursor goes, in % of the page (demo).
const PATH = [[22, 30], [58, 26], [64, 52], [38, 60], [30, 78], [70, 74], [50, 40]]

export default function MagicBrowse({ open, onClose, name, site, page, onStart, onEnd }) {
  const [live, setLive] = useState(false)
  const [secs, setSecs] = useState(0)
  const secsRef = useRef(0)
  useEffect(() => {
    if (!open) return
    setLive(false); setSecs(0); secsRef.current = 0
    const h = setTimeout(() => { setLive(true); onStart?.() }, 2200)
    return () => clearTimeout(h)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open || !live) return
    const h = setInterval(() => setSecs((s) => { secsRef.current = s + 1; return s + 1 }), 1000)
    return () => clearInterval(h)
  }, [open, live])
  const stop = () => { if (live) onEnd?.(mmss(secsRef.current)); onClose() }
  const at = PATH[Math.floor(secs / 2) % PATH.length]
  return (
    <Modal open={open} onClose={stop} title="Magic browse" width={880}
      footer={live
        ? <><span className="ez-meta grow">You see what {name} sees. Password and card fields are hidden from you.</span><Button variant="danger" onClick={stop}>Stop</Button></>
        : <><span className="ez-meta grow">{name} sees a prompt asking to share their screen.</span><Button variant="ghost" onClick={onClose}>Cancel request</Button></>}>
      <div className="row between" style={{ marginBottom: 12 }}>
        <span className="ez-row-title">{live ? `Viewing ${name}'s page` : 'Waiting for the visitor to accept'}</span>
        {live ? <span className="row" style={{ gap: 8 }}><Chip tone="ok">Live</Chip><span className="ez-mono ez-meta">{mmss(secs)}</span></span> : <span className="inbox-dots" aria-hidden="true"><i /><i /><i /></span>}
      </div>
      <div className={live ? 'inbox-mb' : 'inbox-mb wait'}>
        <div className="inbox-mb-bar"><Lock size={12} strokeWidth={1.8} aria-hidden="true" /><span className="truncate ez-mono">{site}{page}</span></div>
        <div className="inbox-mb-page">
          {live ? (
            <>
              <div className="inbox-mb-nav"><i style={{ width: 90 }} /><span className="grow" /><i style={{ width: 48 }} /><i style={{ width: 48 }} /><i style={{ width: 64 }} /></div>
              <i style={{ width: '42%', height: 16 }} /><i style={{ width: '70%' }} /><i style={{ width: '58%' }} />
              <div className="inbox-mb-cards"><span /><span /><span /></div>
              <i style={{ width: '64%' }} /><i style={{ width: '48%' }} />
              <span className="inbox-mb-cursor" style={{ left: `${at[0]}%`, top: `${at[1]}%` }}><MousePointer2 size={18} strokeWidth={1.8} aria-hidden="true" /><b>{name.split(' ')[0]}</b></span>
            </>
          ) : <Monitor size={32} strokeWidth={1.8} className="inbox-icon" aria-hidden="true" />}
        </div>
      </div>
    </Modal>
  )
}
