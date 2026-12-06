// Suggested CRM updates from a meeting's AI notes (HubSpot "recommended next steps", Read.ai CRM updates).
// Nothing changes until someone approves: each suggestion can be edited, approved or rejected.
// Used by Recordings and notes and by the meeting room's end screen.
import { useState } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import { Button, Chip } from '../../components/ui'
import { PIPELINES } from '../crm/data'
import { useDeals, patchDeal, logDeal } from '../../data/crm'
import { toastUndo } from '../settings/toast'
import { patchRecording, suggestionsOf } from './recStore'
import { AiSource } from './ai'
import './crm-suggest.css'

const LABEL = { stage: 'Stage', close: 'Close date', next: 'Next step' }

export default function CrmSuggestions({ rec, newTab, source = true }) {
  const deals = useDeals()
  const deal = rec.deal && deals.find((d) => d.name === rec.deal)
  const [edits, setEdits] = useState({})
  if (!deal) return null
  const stages = PIPELINES[deal.pipeline].stages
  const list = suggestionsOf(rec)
  const pending = list.filter((s) => !s.status)
  const current = (s) => (s.field === 'stage' ? stages.find((x) => x.id === deal.stage)?.label : deal[s.field]) || '—'
  const valueOf = (s) => edits[s.id] ?? s.to
  const setList = (fn) => patchRecording(rec.id, (r) => ({ suggest: fn(suggestionsOf(r)) }))

  const apply = (items) => {
    const before = { stage: deal.stage, close: deal.close, next: deal.next, activity: deal.activity }, was = suggestionsOf(rec)
    const patch = {}
    items.forEach((s) => {
      const v = valueOf(s)
      if (s.field === 'stage') { const st = stages.find((x) => x.label === v); if (st) patch.stage = st.id } else patch[s.field] = v
    })
    patchDeal(deal.id, patch)
    logDeal(deal.id, `${items.map((s) => `${LABEL[s.field]} set to ${valueOf(s)}`).join(', ')} after "${rec.title}"`)
    setList((all) => all.map((s) => (items.some((x) => x.id === s.id) ? { ...s, to: valueOf(s), status: 'applied' } : s)))
    toastUndo(`${deal.name} updated`, () => { patchDeal(deal.id, before); patchRecording(rec.id, { suggest: was }) })
  }
  const reject = (s) => {
    const was = suggestionsOf(rec)
    setList((all) => all.map((x) => (x.id === s.id ? { ...x, status: 'rejected' } : x)))
    toastUndo('Suggestion dismissed', () => patchRecording(rec.id, { suggest: was }))
  }

  if (!list.length) return null
  return (
    <div className="sg-box stack sm">
      <div className="row between">
        <span className="small strong">Suggested CRM updates</span>
        {pending.length > 1 && <Button size="sm" onClick={() => apply(pending)}>Approve all</Button>}
      </div>
      {list.map((s) => (
        <div key={s.id} className="sg-row">
          <div className="xs muted">{LABEL[s.field]}</div>
          {s.status ? (
            <div className="row small">
              {s.status === 'applied' ? <Check size={14} strokeWidth={1.8} aria-hidden="true" className="ok" /> : <X size={14} strokeWidth={1.8} aria-hidden="true" className="muted" />}
              <span className={s.status === 'rejected' ? 'muted sg-struck' : ''}>{s.to}</span>
              <span className="xs muted">{s.status === 'applied' ? 'Approved' : 'Dismissed'}</span>
            </div>
          ) : (
            <>
              <div className="row wrap small" style={{ gap: 'var(--space-1-5)' }}>
                <Chip>{current(s)}</Chip><ArrowRight size={14} strokeWidth={1.8} aria-hidden="true" className="muted" />
                {s.field === 'stage'
                  ? <select className="select sg-input" aria-label="Suggested stage" value={valueOf(s)} onChange={(e) => setEdits({ ...edits, [s.id]: e.target.value })}>{stages.map((x) => <option key={x.id}>{x.label}</option>)}</select>
                  : <input className="input sg-input" aria-label={`Suggested ${LABEL[s.field].toLowerCase()}`} value={valueOf(s)} onChange={(e) => setEdits({ ...edits, [s.id]: e.target.value })} />}
              </div>
              <div className="row" style={{ gap: 'var(--space-1)', marginTop: 'var(--space-1-5)' }}>
                <Button size="sm" icon={Check} disabled={!String(valueOf(s)).trim()} onClick={() => apply([s])}>Approve</Button>
                <Button size="sm" variant="ghost" onClick={() => reject(s)}>Dismiss</Button>
              </div>
            </>
          )}
        </div>
      ))}
      {source && <AiSource newTab={newTab} />}
    </div>
  )
}
