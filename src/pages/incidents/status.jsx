// Status page components + a preview of the public page (status.acme.com) used by Active and Components.
import { Modal, Chip, Button, Alert, cx } from '../../components/ui'

export const COMP_STATUS = ['Operational', 'Degraded performance', 'Partial outage', 'Major outage', 'Under maintenance']
export const COMP_TONE = { Operational: 'ok', 'Degraded performance': 'warn', 'Partial outage': 'warn', 'Major outage': 'bad', 'Under maintenance': 'info' }
export const COMPS = [
  { id: 'web', group: 'Acme CRM', name: 'Web app', status: 'Operational', uptime: '99.98', bad: [12, 63] },
  { id: 'mob', group: 'Acme CRM', name: 'Mobile app', status: 'Operational', uptime: '100.0', bad: [] },
  { id: 'rep', group: 'Acme CRM', name: 'Reports', status: 'Operational', uptime: '99.95', bad: [40] },
  { id: 'widget', group: 'Acme CRM', name: 'Chat widget', status: 'Operational', uptime: '99.91', bad: [77] },
  { id: 'api', group: 'Acme Pay', name: 'Payments API', status: 'Operational', uptime: '99.97', bad: [29] },
  { id: 'chk', group: 'Acme Pay', name: 'Checkout', status: 'Operational', uptime: '99.99', bad: [29] },
  { id: 'hooks', group: 'Acme Pay', name: 'Webhooks', status: 'Degraded performance', uptime: '99.82', bad: [55, 89] },
  { id: 'notif', group: 'Shared', name: 'Email notifications', status: 'Operational', uptime: '99.93', bad: [69] },
]

export function Uptime({ bad, today }) {
  return (
    <div className="inc-bars" aria-label="90-day uptime">
      {Array.from({ length: 90 }, (_, i) => (
        <span key={i} className={cx(bad.includes(i) && (i === 89 ? 'warn' : 'bad'), i === 89 && today && 'today')} />
      ))}
    </div>
  )
}

// updates: [{ stage, at, text }] newest last; null when nothing is ongoing
export function StatusPreview({ open, onClose, comps = COMPS, incident }) {
  const allOk = comps.every((c) => c.status === 'Operational')
  const groups = [...new Set(comps.map((c) => c.group))]
  return (
    <Modal open={open} onClose={onClose} title="status.acme.com · public preview" width={640}
      footer={<><span className="xs muted grow">What customers and the <span className="ez-mono">1,284</span> subscribers see right now.</span><Button onClick={onClose}>Close</Button></>}>
      <div className="stack">
        <Alert tone={allOk && !incident ? 'success' : 'warning'}>
          <b>{allOk && !incident ? 'All systems operational' : 'Some systems are affected'}</b> <span className="muted">· Updated today, <span className="ez-mono">10:40 GMT+6</span></span>
        </Alert>
        {incident && (
          <div className="inc-pub">
            <b>{incident.title}</b>
            {[...incident.updates].reverse().map((u, i) => (
              <div key={i} className="small inc-pub-upd"><b>{u.stage}</b> · <span className="muted ez-mono">{u.at}</span><div>{u.text}</div></div>
            ))}
          </div>
        )}
        {groups.map((g) => (
          <div key={g}>
            <div className="ez-overline inc-h">{g}</div>
            {comps.filter((c) => c.group === g).map((c) => (
              <div key={c.id} className="row between small inc-pub-row">
                <span>{c.name}</span><Chip tone={COMP_TONE[c.status]}>{c.status}</Chip>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Modal>
  )
}
