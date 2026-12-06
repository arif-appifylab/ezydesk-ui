import { useEffect, useMemo, useState } from 'react'
import { ArrowLeftRight, Check, Plus, CircleCheck, Circle, CircleX, Settings, Hand, ArrowRight } from 'lucide-react'
import { PageHeader, Panel, Button, Avatar, Tabs, Modal, Field, Textarea, Empty, Segmented, Switch, Chip } from '../../components/ui'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast, toastUndo } from '../settings/toast'
import { useShifts } from '../../data/workspace'
import { ME } from '../../data/mock'
import { DEMO } from '../../data/clock'
import { shiftTypes, dayLabel, isoOf, addDays } from './data'
import {
  useSwaps, decideSwap, requestSwap, withdrawSwap, swapImpact, swapOptions, shiftsOn,
  useOffers, useSwapSettings, swapSettingsStore, postOffer, takeShift, decideOffer, withdrawOffer, cannotTake, whoCanTake,
} from './store'

const SW = 1.8
const first = (n) => n.split(' ')[0]

function Side({ s, types }) {
  const t = types[s.shift]
  return (
    <div className="team-swap-side">
      <Avatar name={s.name} size={32} />
      <div className="truncate">
        <div className="ez-row-title">{s.name}</div>
        <div className="ez-meta">{dayLabel(s.date)}</div>
        {t && <div className={`team-blk ${t.tone}`}><b>{t.name}</b><span>{t.hours}</span></div>}
      </div>
    </div>
  )
}

function Step({ done, bad, label, sub }) {
  const Icon = bad ? CircleX : done ? CircleCheck : Circle
  return (
    <div className="row team-step">
      <Icon size={16} strokeWidth={SW} aria-hidden="true" className={bad ? 'bad' : done ? 'ok' : 'muted'} />
      <div><div className="small">{label}</div>{sub && <div className="xs muted">{sub}</div>}</div>
    </div>
  )
}

const TABS = [{ id: 'pending', label: 'Pending' }, { id: 'open', label: 'Open shifts' }, { id: 'approved', label: 'Approved' }, { id: 'declined', label: 'Declined' }]
// My coming shifts (next 13 days) I could give away.
const myComing = () => Array.from({ length: 13 }, (_, i) => isoOf(addDays(DEMO.date, i + 1)))
  .flatMap((d) => shiftsOn(ME.name, d).filter((c) => c !== 'O').map((c) => ({ date: d, shift: c })))

export default function Swaps() {
  const items = useSwaps()
  const offers = useOffers()
  const settings = useSwapSettings()
  const types = shiftTypes(useShifts())
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState(TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'pending')
  useEffect(() => { const t = params.get('tab'); if (TABS.some((x) => x.id === t)) { setTab(t); setParams({}, { replace: true }) } }, [params, setParams])
  const [open, setOpen] = useState(false)
  const [setup, setSetup] = useState(false)
  const [declining, setDeclining] = useState(null) // { kind: 'swap' | 'offer', id }
  const [why, setWhy] = useState('')
  const options = useMemo(swapOptions, [])
  const coming = useMemo(myComing, [])
  const [form, setForm] = useState({ mode: 'swap', mine: options[0]?.date ?? '', theirs: 0, give: 0, reason: '' })
  const mine = options.find((o) => o.date === form.mine)
  const theirs = mine?.with[form.theirs]
  const give = coming[form.give]
  const list = tab === 'open' ? [] : items.filter((i) => i.status === tab)
  const offerList = offers.filter((o) => (tab === 'open' ? ['open', 'claimed'].includes(o.status) : o.status === tab))
  const approverLine = settings.requireApproval ? 'A manager approves after a teammate accepts.' : 'No manager approval: a swap is final once the teammate accepts.'

  const approve = (s) => {
    decideSwap(s.id, 'approved')
    toastUndo(`Swap approved. The schedule is updated and ${first(s.from.name)} and ${first(s.to.name)} are notified.`, () => decideSwap(s.id, 'pending'))
  }
  const decline = () => {
    if (declining.kind === 'offer') {
      const o = offers.find((x) => x.id === declining.id)
      decideOffer(o.id, 'declined', why.trim())
      setDeclining(null); setWhy('')
      toastUndo(`Declined. ${first(o.claimedBy)} keeps their schedule.`, () => decideOffer(o.id, 'claimed'))
      return
    }
    const s = items.find((x) => x.id === declining.id)
    decideSwap(s.id, 'declined', why.trim())
    setDeclining(null); setWhy('')
    toastUndo(`Swap declined. ${first(s.from.name)} and ${first(s.to.name)} are notified.`, () => decideSwap(s.id, 'pending'))
  }
  const approveOffer = (o) => {
    decideOffer(o.id, 'approved')
    toastUndo(`Approved. ${o.from ? `${first(o.from)}'s` : 'The open'} ${types[o.shift]?.name} shift on ${dayLabel(o.date)} goes to ${first(o.claimedBy)} and the schedule is updated.`, () => decideOffer(o.id, 'claimed'))
  }
  const take = (o) => {
    const undo = takeShift(o.id)
    toastUndo(settings.requireApproval ? `You took the ${types[o.shift]?.name} shift on ${dayLabel(o.date)}. A manager approves it next.` : `The ${types[o.shift]?.name} shift on ${dayLabel(o.date)} is yours. The schedule is updated.`, undo)
  }
  const withdraw = (s) => toastUndo('Swap request withdrawn', withdrawSwap(s.id))
  const submit = () => {
    if (form.mode === 'offer') {
      const o = postOffer({ kind: 'offer', ...give, reason: form.reason })
      setTab('open'); setOpen(false); setForm((f) => ({ ...f, reason: '' }))
      const n = whoCanTake(o).length
      toastUndo(`Shift offered to ${n} qualified teammate${n === 1 ? '' : 's'}. ${settings.requireApproval ? 'Arif Sarkar approves once someone takes it.' : 'It is theirs once they take it.'}`, () => withdrawOffer(o.id))
      return
    }
    requestSwap({ mine: { date: mine.date, shift: mine.shift }, theirs, reason: form.reason })
    setTab('pending'); setOpen(false); setForm((f) => ({ ...f, reason: '' }))
    toast(`Swap request sent to ${theirs.name}. ${settings.requireApproval ? 'Arif Sarkar approves once they accept.' : 'It is final once they accept.'}`)
  }
  const label = (o) => `${dayLabel(o.date)} · ${types[o.shift]?.name ?? o.shift}`

  return (
    <div>
      <PageHeader title="Shift swaps" subtitle={`Swap with a teammate, offer a shift, or take an open one. ${approverLine}`}
        actions={<>
          <Button size="sm" variant="ghost" iconOnly icon={Settings} aria-label="Swap settings" title="Swap settings" onClick={() => setSetup(true)} />
          <Button size="sm" variant="primary" icon={Plus} onClick={() => setOpen(true)}>Request swap</Button>
        </>} />
      <Tabs value={tab} onChange={setTab} items={TABS} />

      {list.length === 0 && offerList.length === 0 && (
        <Panel pad={false}>
          <Empty icon={tab === 'open' ? Hand : ArrowLeftRight} title={tab === 'open' ? 'No open shifts' : `No ${tab} swaps`}
            action={tab === 'pending' || tab === 'open' ? <Button icon={Plus} onClick={() => { setForm((f) => ({ ...f, mode: tab === 'open' ? 'offer' : 'swap' })); setOpen(true) }}>{tab === 'open' ? 'Offer a shift' : 'Request swap'}</Button> : <Button onClick={() => setTab('pending')}>Show pending</Button>}>
            {tab === 'pending' ? 'Requests that wait for a teammate or a manager show here.' : tab === 'open' ? 'Shifts offered by teammates and open shifts posted from the schedule show here.' : `Swaps and offers you or another manager ${tab} show here.`}
          </Empty>
        </Panel>
      )}
      <div className="stack">
        {offerList.map((o) => (
          <OfferCard key={o.id} o={o} types={types} requireApproval={settings.requireApproval}
            onTake={() => take(o)} onApprove={() => approveOffer(o)} onDecline={() => { setDeclining({ kind: 'offer', id: o.id }); setWhy('') }}
            onWithdraw={() => toastUndo(o.kind === 'open' ? 'Open shift removed' : 'Offer withdrawn', withdrawOffer(o.id))}
            onSchedule={() => navigate('/team/schedule')} />
        ))}
        {list.map((s) => {
          const approver = !settings.requireApproval ? 'Not needed' : s.mine ? 'Arif Sarkar' : 'You'
          return (
            <Panel key={s.id} pad={false}>
              <div className="team-swap">
                <div className="team-swap-pair">
                  <Side s={s.from} types={types} />
                  <ArrowLeftRight size={16} strokeWidth={SW} aria-hidden="true" className="muted" style={{ flex: 'none' }} />
                  <Side s={s.to} types={types} />
                </div>
                <div className="team-swap-steps">
                  <Step done label={`Requested by ${s.mine ? 'you' : first(s.from.name)}`} sub={s.requested} />
                  <Step done={!!s.accepted} label={s.accepted ? `${first(s.to.name)} accepted` : `Waiting for ${first(s.to.name)}`} sub={s.accepted} />
                  <Step done={s.status === 'approved'} bad={s.status === 'declined'}
                    label={s.status === 'pending' ? 'Manager approval' : s.status === 'approved' ? 'Approved' : 'Declined'}
                    sub={s.status === 'pending' ? approver : `${s.decidedBy === 'Rafi Hasan' ? 'You' : s.decidedBy} · ${s.decided}`} />
                </div>
              </div>
              <div className="team-swap-foot">
                <span className="small muted grow">
                  “{s.reason}”
                  {s.status === 'pending' && <> · {swapImpact(s)}</>}
                  {s.status === 'declined' && s.declineReason && <> · Declined: {s.declineReason}</>}
                </span>
                {s.status === 'pending' && s.mine && <Button size="sm" onClick={() => withdraw(s)}>Withdraw request</Button>}
                {s.status === 'pending' && !s.mine && s.accepted && (
                  <div className="row">
                    <Button size="sm" onClick={() => { setDeclining({ kind: 'swap', id: s.id }); setWhy('') }}>Decline</Button>
                    <Button size="sm" variant="primary" icon={Check} onClick={() => approve(s)}>Approve</Button>
                  </div>
                )}
                {s.status === 'approved' && !s.baked && <Button size="sm" variant="ghost" onClick={() => navigate('/team/schedule')}>View schedule</Button>}
              </div>
            </Panel>
          )
        })}
      </div>

      <Modal open={!!declining} onClose={() => setDeclining(null)} title={declining?.kind === 'offer' ? 'Decline taken shift' : 'Decline swap'}
        footer={<><Button onClick={() => setDeclining(null)}>Cancel</Button><Button variant="primary" disabled={!why.trim()} onClick={decline}>Decline</Button></>}>
        <Field label="Reason" hint="Both members see this.">
          <Textarea autoFocus value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. Friday Evening would drop below minimum" />
        </Field>
      </Modal>

      <Modal open={setup} onClose={() => setSetup(false)} title="Swap settings"
        footer={<Button variant="primary" onClick={() => setSetup(false)}>Done</Button>}>
        <div className="stack">
          <div className="row">
            <div className="grow">
              <div className="small strong">Require manager approval</div>
              <div className="xs muted">When off, a swap is final once the teammate accepts, and an offered or open shift is final once someone takes it. Applies to new requests.</div>
            </div>
            <Switch on={settings.requireApproval} label="Require manager approval" onChange={(v) => { swapSettingsStore.set((x) => ({ ...x, requireApproval: v })); toast(v ? 'Swaps need manager approval again' : 'Swaps no longer need manager approval') }} />
          </div>
          <div className="xs muted">Only teammates in the same team, free at that time and not on leave, can accept a swap or take a shift.</div>
        </div>
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={form.mode === 'offer' ? 'Offer a shift' : 'Request a shift swap'}
        footer={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={form.mode === 'offer' ? !give : !theirs} onClick={submit}>{form.mode === 'offer' ? 'Offer shift' : 'Send to teammate'}</Button></>}>
        <div className="stack">
          <Segmented size="sm" items={[{ id: 'swap', label: 'Swap with a teammate' }, { id: 'offer', label: 'Give it away' }]} value={form.mode} onChange={(v) => setForm((f) => ({ ...f, mode: v }))} />
          {form.mode === 'offer' ? (coming.length === 0 ? <p className="small muted">You have no coming shifts to offer.</p> : (
            <>
              <Field label="Your shift" hint={give ? `${whoCanTake({ ...give, team: 'Support', from: ME.name }).length} teammates can take it.` : undefined}>
                <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Your shift" value={form.give} onChange={(e) => setForm((f) => ({ ...f, give: Number(e.target.value) }))}>
                  {coming.map((o, i) => <option key={`${o.date}-${o.shift}`} value={i}>{label(o)}</option>)}
                </select>
              </Field>
              <Field label="Reason"><Textarea value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Visible to your team and manager" /></Field>
              <div className="small muted">You keep the shift until someone takes it{settings.requireApproval ? ' and Arif Sarkar approves' : ''}.</div>
            </>
          )) : options.length === 0 ? <p className="small muted">No teammate is free on any of your coming shifts.</p> : (
          <>
            <Field label="Your shift">
              <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Your shift" value={form.mine} onChange={(e) => setForm((f) => ({ ...f, mine: e.target.value, theirs: 0 }))}>
                {options.map((o) => <option key={o.date} value={o.date}>{label(o)}</option>)}
              </select>
            </Field>
            <Field label="Swap for" hint="Teammates in your team who are free on your day and work a day you are free.">
              <select className="vela-input ez-kit-control ez-kit-select select" aria-label="Swap for" value={form.theirs} onChange={(e) => setForm((f) => ({ ...f, theirs: Number(e.target.value) }))}>
                {(mine?.with ?? []).map((o, i) => <option key={`${o.name}-${o.date}`} value={i}>{o.name} · {label(o)}</option>)}
              </select>
            </Field>
            <Field label="Reason"><Textarea value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Visible to your teammate and manager" /></Field>
            <div className="small muted">{settings.requireApproval ? 'Arif Sarkar approves after your teammate accepts.' : 'Final once your teammate accepts.'}</div>
          </>
        )}
        </div>
      </Modal>
    </div>
  )
}

/** An offered shift or an open shift, with its steps and the action the viewer can take. */
function OfferCard({ o, types, requireApproval, onTake, onApprove, onDecline, onWithdraw, onSchedule }) {
  const t = types[o.shift]
  const why = cannotTake(ME.name, o)
  const can = whoCanTake(o)
  const mineToManage = o.mine || o.postedBy === ME.name
  const approvalStep = o.status === 'approved' ? (o.decidedBy === 'No approval needed' ? 'Final, no approval needed' : 'Approved')
    : o.status === 'declined' ? 'Declined' : requireApproval ? 'Manager approval' : 'No approval needed'
  return (
    <Panel pad={false}>
      <div className="team-swap">
        <div className="team-swap-pair">
          <div className="team-swap-side">
            {o.from ? <Avatar name={o.from} size={32} /> : <span className="vela-avatar vela-avatar--sm ez-tint-gray" aria-hidden="true"><Hand size={16} strokeWidth={SW} /></span>}
            <div className="truncate">
              <div className="ez-row-title">{o.from ? `${o.from} offers a shift` : 'Open shift'}</div>
              <div className="ez-meta">{dayLabel(o.date)} · {o.team} team</div>
              {t && <div className={`team-blk ${t.tone}`}><b>{t.name}</b><span>{t.hours}</span></div>}
            </div>
          </div>
          <ArrowRight size={16} strokeWidth={SW} aria-hidden="true" className="muted" style={{ flex: 'none' }} />
          <div className="team-swap-side">
            {o.claimedBy ? <Avatar name={o.claimedBy} size={32} /> : null}
            <div className="truncate">
              <div className="ez-row-title">{o.claimedBy ?? 'Anyone qualified'}</div>
              <div className="ez-meta">{o.claimedBy ? `Took it ${o.claimed}` : `${can.length} can take it`}</div>
            </div>
          </div>
        </div>
        <div className="team-swap-steps">
          <Step done label={o.from ? `Offered by ${o.from === ME.name ? 'you' : first(o.from)}` : `Posted by ${o.postedBy === ME.name ? 'you' : first(o.postedBy)}`} sub={o.posted} />
          <Step done={!!o.claimedBy} label={o.claimedBy ? `${o.claimedBy === ME.name ? 'You' : first(o.claimedBy)} took it` : 'Waiting for a teammate'} />
          <Step done={o.status === 'approved'} bad={o.status === 'declined'} label={approvalStep} sub={o.decided ? `${o.decidedBy === ME.name ? 'You' : o.decidedBy === 'No approval needed' ? 'Automatic' : o.decidedBy} · ${o.decided}` : undefined} />
        </div>
      </div>
      <div className="team-swap-foot">
        <span className="small muted grow">
          “{o.reason}”
          {o.status === 'declined' && o.declineReason && <> · Declined: {o.declineReason}</>}
          {o.status === 'open' && why && !mineToManage && <> · You can't take it: {why.toLowerCase()}</>}
        </span>
        {o.status === 'open' && !why && <Button size="sm" variant="primary" icon={Hand} onClick={onTake}>Take shift</Button>}
        {o.status === 'open' && mineToManage && <Button size="sm" onClick={onWithdraw}>{o.kind === 'open' ? 'Remove open shift' : 'Withdraw offer'}</Button>}
        {o.status === 'claimed' && o.claimedBy !== ME.name && (
          <div className="row">
            <Button size="sm" onClick={onDecline}>Decline</Button>
            <Button size="sm" variant="primary" icon={Check} onClick={onApprove}>Approve</Button>
          </div>
        )}
        {o.status === 'claimed' && o.claimedBy === ME.name && <Chip>Waiting for approval</Chip>}
        {o.status === 'approved' && <Button size="sm" variant="ghost" onClick={onSchedule}>View schedule</Button>}
      </div>
    </Panel>
  )
}
