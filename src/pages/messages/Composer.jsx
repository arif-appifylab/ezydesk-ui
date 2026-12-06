// Message composer: formatting, mentions (rooms), emoji, attachments (pick, drop, paste), voice, polls, drafts, schedule.
import { useEffect, useRef, useState } from 'react'
import {
  Bold, Italic, Code, SquareCode, List, ListOrdered, AtSign, Smile, Paperclip, FileText, Image, Video, Mic, Square, Trash2,
  ChartColumn, Clock, SendHorizontal, Check, X, Plus, Pencil, CalendarClock,
} from 'lucide-react'
import { Button, Avatar, Modal, Field, Input, MenuItem, MenuLabel, cx } from '../../components/ui'
import { nowStamp, TODAY_KEY } from '../../data/tasks'
import { ME, EMOJI } from './data'
import { chat, setDraft } from './store'
import { Pop, FILE_ICON, SW, encodeText, fileSize, fileKind, mmss, person } from './parts'
import { VoiceNote } from './Message'

// ---- demo clock helpers for scheduling (a stamp is 'YYYY-MM-DDTHH:MM' on the demo clock)
const pad = (x) => String(x).padStart(2, '0')
const toStamp = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
export const stampIn = (minutes) => toStamp(new Date(new Date(nowStamp()).getTime() + minutes * 60000))
/** Real time at which a demo-clock stamp comes due. */
export const dueFromStamp = (stamp) => Date.now() + Math.max(0, new Date(stamp).getTime() - new Date(nowStamp()).getTime())
export function stampLabel(stamp) {
  const key = stamp.slice(0, 10)
  const day = key === TODAY_KEY ? 'Today' : key === '2026-11-18' ? 'Tomorrow' : new Date(stamp).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  return `${day} ${stamp.slice(11, 16)}`
}

function PollModal({ open, onClose, onCreate }) {
  const [q, setQ] = useState('')
  const [opts, setOpts] = useState(['', ''])
  useEffect(() => { if (open) { setQ(''); setOpts(['', '']) } }, [open])
  const filled = opts.map((o) => o.trim()).filter(Boolean)
  return (
    <Modal open={open} onClose={onClose} title="Create a poll" width={480}
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!q.trim() || filled.length < 2}
          onClick={() => { onCreate({ q: q.trim(), options: filled.map((text, i) => ({ id: `o${i}`, text, votes: [] })) }); onClose() }}>Post poll</Button>
      </>}>
      <div className="stack">
        <Field label="Question"><Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to ask?" /></Field>
        <Field label="Options" hint="Two to six options. Everyone in the room can vote once.">
          <div className="stack sm">
            {opts.map((o, i) => (
              <div key={i} className="row">
                <Input value={o} onChange={(e) => setOpts((a) => a.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`Option ${i + 1}`} aria-label={`Option ${i + 1}`} />
                {opts.length > 2 && <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Remove option ${i + 1}`} onClick={() => setOpts((a) => a.filter((_, j) => j !== i))} />}
              </div>
            ))}
          </div>
        </Field>
        {opts.length < 6 && <div><Button size="sm" variant="ghost" icon={Plus} onClick={() => setOpts((a) => [...a, ''])}>Add option</Button></div>}
      </div>
    </Modal>
  )
}

/** Pick a date and time on the demo clock. */
export function TimeModal({ open, onClose, title, initial, action, onPick }) {
  const [v, setV] = useState(initial ?? '')
  useEffect(() => { if (open) setV(initial ?? stampIn(60)) }, [open, initial])
  const past = !v || v <= nowStamp()
  return (
    <Modal open={open} onClose={onClose} title={title} width={400}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={past} onClick={() => { onPick(v); onClose() }}>{action}</Button></>}>
      <Field label="Send at" error={v && past ? 'Pick a time later than now.' : undefined}>
        <Input type="datetime-local" value={v} min={nowStamp()} onChange={(e) => setV(e.target.value)} />
      </Field>
    </Modal>
  )
}

/**
 * conv: the conversation (mention list, polls only in rooms). draftKey: where the unsent text is kept.
 * onSend({ text, files, voice, poll }). onSchedule(text, stamp). editing: { id, text, map } puts a message in the box.
 */
export function Composer({ conv, draftKey, placeholder, compact, onSend, onSchedule, editing, onSaveEdit, onCancelEdit }) {
  const [v, setV] = useState(() => chat.get().drafts[draftKey] ?? '')
  const [files, setFiles] = useState([])
  const [rec, setRec] = useState(null) // { phase: 'rec' | 'done', secs }
  const [mention, setMention] = useState(null) // { q, start, idx }
  const [drag, setDrag] = useState(false)
  const [pollOpen, setPollOpen] = useState(false)
  const [timeOpen, setTimeOpen] = useState(false)
  const ta = useRef(null)
  const fileRef = useRef(null)
  const typed = useRef(v) // what was typed as a new message (kept aside while editing)
  const isRoom = conv.kind === 'room'
  const people = isRoom ? conv.members.filter((nm) => nm !== ME) : []

  if (!editing) typed.current = v
  // Keep the draft when leaving the conversation.
  useEffect(() => () => { if (draftKey) setDraft(draftKey, typed.current) }, [draftKey])

  // Editing happens in this box: keep what was being typed and put the message's text in.
  const editId = editing?.id
  useEffect(() => {
    if (!editId) return
    setV(editing.text)
    setFiles([])
    requestAnimationFrame(() => { const el = ta.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length) } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId])
  const stopEdit = () => { setV(typed.current); onCancelEdit?.() }

  // Recording timer (simulated).
  const recording = rec?.phase === 'rec'
  useEffect(() => {
    if (!recording) return
    const t = setInterval(() => setRec((r) => (r?.phase === 'rec' ? (r.secs >= 120 ? { phase: 'done', secs: 120 } : { ...r, secs: r.secs + 1 }) : r)), 1000)
    return () => clearInterval(t)
  }, [recording])

  // Grow with the text.
  useEffect(() => {
    const el = ta.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [v, rec])

  const hits = mention ? people.filter((nm) => nm.toLowerCase().includes(mention.q)).slice(0, 6) : []
  const detect = (val, caret) => {
    if (!isRoom) return null
    const m = /(^|\s)@([A-Za-z]*)$/.exec(val.slice(0, caret))
    return m ? { q: m[2].toLowerCase(), start: caret - m[2].length - 1, idx: 0 } : null
  }
  const change = (e) => { setV(e.target.value); setMention(detect(e.target.value, e.target.selectionStart)) }
  const replaceRange = (a, b, text, selA, selB) => {
    const next = v.slice(0, a) + text + v.slice(b)
    setV(next)
    requestAnimationFrame(() => { const el = ta.current; if (el) { el.focus(); el.setSelectionRange(a + (selA ?? text.length), a + (selB ?? selA ?? text.length)) } })
  }
  const sel = () => { const el = ta.current; return el ? [el.selectionStart, el.selectionEnd] : [v.length, v.length] }
  const insert = (text) => { const [a, b] = sel(); replaceRange(a, b, text) }
  const pickMention = (nm) => { const [, b] = sel(); replaceRange(mention.start, b, `@${nm} `); setMention(null) }
  const wrap = (mark) => {
    const [a, b] = sel()
    const s = v.slice(a, b) || 'text'
    replaceRange(a, b, mark + s + mark, mark.length, mark.length + s.length)
  }
  const block = () => {
    const [a, b] = sel()
    const s = v.slice(a, b) || 'code'
    const pre = a > 0 && v[a - 1] !== '\n' ? '\n' : ''
    replaceRange(a, b, `${pre}\`\`\`\n${s}\n\`\`\`\n`, pre.length + 4, pre.length + 4 + s.length)
  }
  const list = (ordered) => {
    const [a, b] = sel()
    const from = v.lastIndexOf('\n', a - 1) + 1
    const toIdx = v.indexOf('\n', b)
    const to = toIdx < 0 ? v.length : toIdx
    const lines = v.slice(from, to).split('\n').map((l, i) => `${ordered ? `${i + 1}.` : '-'} ${l.replace(/^\s*(?:[-•]|\d+[.)])\s+/, '')}`)
    replaceRange(from, to, lines.join('\n'))
  }

  const addFiles = (list2) => {
    const next = [...list2].map((f) => {
      const kind = fileKind(f.type)
      return { name: f.name || `pasted-${kind}`, size: fileSize(f.size), kind, url: kind === 'file' ? undefined : URL.createObjectURL(f) }
    })
    if (next.length) setFiles((a) => [...a, ...next].slice(0, 10))
  }
  const browse = (accept) => { const el = fileRef.current; if (el) { el.accept = accept; el.click() } }

  const canSend = !!v.trim() || files.length > 0
  const submit = () => {
    if (!canSend) return
    if (editing) {
      if (!v.trim()) return
      onSaveEdit(encodeText(v.trim(), conv.members, editing.map))
      setV(typed.current)
      return
    }
    onSend({ text: encodeText(v.trim(), conv.members), ...(files.length ? { files } : {}) })
    setV(''); setFiles([]); setMention(null)
    if (draftKey) setDraft(draftKey, '')
  }
  const schedule = (stamp) => {
    if (!v.trim()) return
    onSchedule(encodeText(v.trim(), conv.members), stamp)
    setV(''); setMention(null)
    if (draftKey) setDraft(draftKey, '')
  }
  const keyDown = (e) => {
    if (mention && hits.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setMention((m) => ({ ...m, idx: (m.idx + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length })); return }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pickMention(hits[Math.min(mention.idx, hits.length - 1)]); return }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setMention(null); return }
    }
    if (e.key === 'Escape' && editing) { e.preventDefault(); stopEdit(); return }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() }
  }

  if (rec) {
    return (
      <div className={cx('tc-composer', compact && 'tc-composer--sm')}>
        <div className="tc-rec">
          {rec.phase === 'rec' ? (
            <>
              <span className="tc-rec__dot" aria-hidden="true" />
              <span className="grow">Recording <span className="mono">{mmss(rec.secs)}</span></span>
              <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setRec(null)}>Discard</Button>
              <Button size="sm" variant="secondary" icon={Square} onClick={() => setRec((r) => ({ phase: 'done', secs: Math.max(1, r.secs) }))}>Stop</Button>
            </>
          ) : (
            <>
              <span className="grow"><VoiceNote secs={rec.secs} /></span>
              <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setRec(null)}>Discard</Button>
              <Button size="sm" variant="primary" icon={SendHorizontal} onClick={() => { onSend({ text: '', voice: { secs: rec.secs } }); setRec(null) }}>Send voice message</Button>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={cx('tc-composer', compact && 'tc-composer--sm', drag && 'tc-composer--drag', editing && 'tc-composer--edit')}
      onDragOver={(e) => { if (!editing && e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); setDrag(true) } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false) }}
      onDrop={(e) => { if (editing) return; e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}>
      {editing && (
        <div className="tc-composer__strip">
          <Pencil size={14} strokeWidth={SW} aria-hidden="true" /><span className="grow">Editing message</span>
          <button type="button" className="tc-linkbtn" onClick={stopEdit}>Cancel</button>
        </div>
      )}
      {mention && hits.length > 0 && (
        <div className="ez-menu tc-mentionpick" role="listbox" aria-label="Mention someone">
          {hits.map((nm, i) => (
            <button type="button" key={nm} role="option" aria-selected={i === mention.idx} className={cx('ez-menu__item', i === mention.idx && 'on')}
              onMouseDown={(e) => { e.preventDefault(); pickMention(nm) }} onMouseEnter={() => setMention((m) => (m ? { ...m, idx: i } : m))}>
              <Avatar name={nm} size={24} presence={person(nm)?.status} /><span className="grow truncate">{nm}</span><span className="tc-meta">{person(nm)?.role}</span>
            </button>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div className="tc-attach">
          {files.map((f, i) => {
            const Icon = FILE_ICON[f.kind] ?? FileText
            return (
              <span key={i} className="tc-file">
                {f.kind === 'image' && f.url ? <img className="tc-attach__thumb" src={f.url} alt="" /> : <Icon size={16} strokeWidth={SW} aria-hidden="true" />}
                <span><span className="tc-file__name truncate">{f.name}</span><span className="tc-file__size">{f.size}</span></span>
                <Button size="sm" variant="ghost" iconOnly icon={X} aria-label={`Remove ${f.name}`} onClick={() => setFiles((a) => a.filter((_, j) => j !== i))} />
              </span>
            )
          })}
        </div>
      )}
      <textarea ref={ta} rows={1} placeholder={drag ? 'Drop files to attach' : placeholder} value={v} aria-label={placeholder}
        onChange={change} onKeyDown={keyDown} onClick={(e) => setMention(detect(e.target.value, e.target.selectionStart))} onBlur={() => setMention(null)}
        onPaste={(e) => { if (!editing && e.clipboardData?.files?.length) { e.preventDefault(); addFiles(e.clipboardData.files) } }} />
      <div className="tc-composer__tools">
        {!compact && (
          <span className="tc-composer__fmt">
            <Button size="sm" variant="ghost" iconOnly icon={Bold} aria-label="Bold" onClick={() => wrap('**')} />
            <Button size="sm" variant="ghost" iconOnly icon={Italic} aria-label="Italic" onClick={() => wrap('_')} />
            <Button size="sm" variant="ghost" iconOnly icon={Code} aria-label="Inline code" onClick={() => wrap('`')} />
            <Button size="sm" variant="ghost" iconOnly icon={SquareCode} aria-label="Code block" onClick={block} />
            <Button size="sm" variant="ghost" iconOnly icon={List} aria-label="Bullet list" onClick={() => list(false)} />
            <Button size="sm" variant="ghost" iconOnly icon={ListOrdered} aria-label="Numbered list" onClick={() => list(true)} />
            <span className="tc-sep" aria-hidden="true" />
          </span>
        )}
        {isRoom && <Button size="sm" variant="ghost" iconOnly icon={AtSign} aria-label="Mention someone"
          onClick={() => { const [a, b] = sel(); const lead = a > 0 && !/\s/.test(v[a - 1]) ? ' ' : ''; replaceRange(a, b, `${lead}@`); setMention({ q: '', start: a + lead.length, idx: 0 }) }} />}
        <Pop align="left" width={236} trigger={<Button size="sm" variant="ghost" iconOnly icon={Smile} aria-label="Add emoji" />}>
          <div className="tc-emoji">
            {EMOJI.map((em) => <button type="button" key={em} data-close className="tc-emoji__btn" onClick={() => insert(em)} aria-label={`Insert ${em}`}>{em}</button>)}
          </div>
        </Pop>
        {!editing && (
          <>
            <Pop align="left" width={200} trigger={<Button size="sm" variant="ghost" iconOnly icon={Paperclip} aria-label="Attach" />}>
              <MenuLabel>Attach</MenuLabel>
              <MenuItem icon={FileText} onClick={() => browse('')}>File</MenuItem>
              <MenuItem icon={Image} onClick={() => browse('image/*')}>Image</MenuItem>
              <MenuItem icon={Video} onClick={() => browse('video/*')}>Video</MenuItem>
            </Pop>
            <input ref={fileRef} type="file" multiple hidden onChange={(e) => { addFiles(e.target.files ?? []); e.target.value = '' }} />
            {!compact && <Button size="sm" variant="ghost" iconOnly icon={Mic} aria-label="Record voice message" onClick={() => setRec({ phase: 'rec', secs: 0 })} />}
            {!compact && isRoom && <Button size="sm" variant="ghost" iconOnly icon={ChartColumn} aria-label="Create poll" onClick={() => setPollOpen(true)} />}
          </>
        )}
        <span className="grow" />
        {!compact && <span className="tc-meta tc-hide-md"><kbd>Enter</kbd> to send · <kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line</span>}
        {!compact && !editing && onSchedule && (
          <Pop width={220} trigger={<Button size="sm" variant="ghost" iconOnly icon={Clock} aria-label="Schedule message" disabled={!v.trim() || files.length > 0} title={files.length ? 'Messages with files cannot be scheduled' : 'Schedule message'} />}>
            <MenuLabel>Send later</MenuLabel>
            <MenuItem icon={Clock} onClick={() => schedule(stampIn(1))}>In 1 minute</MenuItem>
            <MenuItem icon={Clock} onClick={() => schedule(`${TODAY_KEY}T14:00`)} disabled={nowStamp() >= `${TODAY_KEY}T14:00`}>Today at 14:00</MenuItem>
            <MenuItem icon={Clock} onClick={() => schedule('2026-11-18T09:00')}>Tomorrow at 09:00</MenuItem>
            <MenuItem icon={CalendarClock} onClick={() => setTimeOpen(true)}>Pick a time</MenuItem>
          </Pop>
        )}
        <Button size="sm" variant="primary" iconOnly icon={editing ? Check : SendHorizontal} aria-label={editing ? 'Save changes' : 'Send'} onClick={submit} disabled={editing ? !v.trim() : !canSend} />
      </div>
      <PollModal open={pollOpen} onClose={() => setPollOpen(false)} onCreate={(poll) => onSend({ text: '', poll })} />
      <TimeModal open={timeOpen} onClose={() => setTimeOpen(false)} title="Schedule message" action="Schedule" onPick={schedule} />
    </div>
  )
}
