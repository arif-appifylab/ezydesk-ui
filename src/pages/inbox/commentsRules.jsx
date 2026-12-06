// Social comments: moderation rules, edited in place in a side sheet.
import { useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Button, Drawer, Field, Input, Switch } from '../../components/ui'
import { toast } from '../settings/toast'
import { LABELS } from './commentsData'
import { AGENTS, Pick } from './commentsParts'
import { setRules, ruleMatches, ruleSummary, ruleValid, WHEN_LABEL } from './commentsStore'

const BLANK = { name: '', on: true, when: { type: 'keyword', value: '' }, then: { hide: false, label: '', assign: '', request: false } }
let nextRule = 1

export default function RulesDrawer({ open, onClose, rules, items }) {
  const [editing, setEditing] = useState(null) // rule id, or 'new'

  const save = (draft) => {
    if (editing === 'new') setRules((rs) => [...rs, { ...draft, id: `rn${nextRule++}` }])
    else setRules((rs) => rs.map((r) => (r.id === editing ? { ...draft, id: r.id } : r)))
    setEditing(null)
    toast(`Rule "${draft.name.trim()}" saved. It runs on new comments.`)
  }
  const remove = (id) => { setRules((rs) => rs.filter((r) => r.id !== id)); setEditing(null); toast('Rule deleted') }

  return (
    <Drawer open={open} onClose={() => { setEditing(null); onClose() }} title="Moderation rules">
      <p className="ez-meta">Rules run on every new comment, on all networks, in the order shown.</p>
      <div className="cmt-rules">
        {rules.map((r) => (editing === r.id
          ? <RuleForm key={r.id} rule={r} items={items} onSave={save} onCancel={() => setEditing(null)} onDelete={() => remove(r.id)} />
          : (
            <div key={r.id} className="cmt-rule">
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="ez-row-title truncate">{r.name}</div>
                <div className="ez-meta">{ruleSummary(r)}</div>
              </div>
              <Button size="sm" variant="ghost" iconOnly icon={Pencil} aria-label={`Edit rule ${r.name}`} onClick={() => setEditing(r.id)} />
              <Switch on={r.on} label={`Rule ${r.name} is on`} onChange={(on) => setRules((rs) => rs.map((x) => (x.id === r.id ? { ...x, on } : x)))} />
            </div>
          )))}
        {editing === 'new'
          ? <RuleForm rule={BLANK} items={items} onSave={save} onCancel={() => setEditing(null)} />
          : <div><Button size="sm" icon={Plus} onClick={() => setEditing('new')}>Add rule</Button></div>}
      </div>
    </Drawer>
  )
}

function RuleForm({ rule, items, onSave, onCancel, onDelete }) {
  const [d, setD] = useState(() => structuredClone(rule))
  const when = (p) => setD((x) => ({ ...x, when: { ...x.when, ...p } }))
  const then = (p) => setD((x) => ({ ...x, then: { ...x.then, ...p } }))
  const needsValue = d.when.type === 'keyword' || d.when.type === 'mention'
  const hits = items.filter((c) => c.status === 'open' && ruleMatches(d, c)).length

  return (
    <div className="cmt-rule cmt-rule--edit">
      <Field label="Rule name"><Input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="Refund requests" aria-label="Rule name" /></Field>
      <div className="cmt-rule-grid">
        <Pick label="When a comment" value={d.when.type} onChange={(type) => when({ type })} options={Object.entries(WHEN_LABEL)} />
        {needsValue && (
          <Field label={d.when.type === 'keyword' ? 'Keywords' : 'Accounts'} hint={d.when.type === 'keyword' ? 'Separate with commas.' : 'Leave empty to match any mention.'}>
            <Input value={d.when.value} onChange={(e) => when({ value: e.target.value })} placeholder={d.when.type === 'keyword' ? 'refund, broken' : '@acme.support'}
              aria-label={d.when.type === 'keyword' ? 'Keywords' : 'Accounts'} />
          </Field>
        )}
      </div>
      <div className="cmt-rule-grid">
        <Pick label="Add label" value={d.then.label} onChange={(label) => then({ label })} options={[['', 'No label'], ...LABELS.map((l) => [l.id, l.name])]} />
        <Pick label="Assign to" value={d.then.assign} onChange={(assign) => then({ assign })} options={[['', 'No one'], ...AGENTS.map((a) => [a.name, a.name])]} />
      </div>
      <label className="cmt-check"><input type="checkbox" className="ez-checkbox" checked={d.then.hide} onChange={(e) => then({ hide: e.target.checked })} />Hide from public</label>
      <label className="cmt-check"><input type="checkbox" className="ez-checkbox" checked={d.then.request} onChange={(e) => then({ request: e.target.checked })} />Turn into a request</label>
      <div className="ez-meta">Matches <span className="ez-mono">{hits}</span> open {hits === 1 ? 'comment' : 'comments'} right now.</div>
      <div className="row">
        <Button size="sm" variant="primary" disabled={!ruleValid(d)} onClick={() => onSave({ ...d, name: d.name.trim() })}>Save rule</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
        <span className="grow" />
        {onDelete && <Button size="sm" variant="ghost" icon={Trash2} onClick={onDelete}>Delete rule</Button>}
      </div>
    </div>
  )
}
