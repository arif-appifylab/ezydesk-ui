// Provider incidents. There is one incident system in the admin: pages/comms/status-store.js.
// This file only reads it (incidents that touch this provider) and opens the shared dialogs (comms/status-kit.jsx).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleCheck, TriangleAlert, Send } from 'lucide-react'
import { Button, Chip, Panel, Empty } from '../../../../components/ui'
import { useStatus, incidentHref, statusTone, severityTone } from '../comms/status-store'
import { DeclareIncidentDialog, IncidentUpdateDialog, ResolveIncidentDialog } from '../comms/status-kit'

export const PROVIDER_LABEL = { meta: 'Meta', messaging: 'Telegram, Viber and Twilio', email: 'Email delivery', widget: 'Chat widget and CDN' }
// Which status page components and incident titles belong to a provider page.
const MATCH = {
  meta: /\b(meta|facebook|messenger|instagram|whatsapp|social)\b/i,
  messaging: /\b(telegram|viber|twilio|sms)\b/i,
  email: /\b(e-?mail|ses|postmark)\b/i,
  widget: /\b(widget|cdn)\b/i,
}
const cap = (s = '') => String(s).charAt(0).toUpperCase() + String(s).slice(1)
const low = (s) => String(s ?? '').toLowerCase()
const isResolved = (i) => low(i.status) === 'resolved' || !!i.resolvedAt
const compId = (c) => (typeof c === 'string' ? c : c?.id ?? c?.name)

/** Incidents from the shared status store that affect this provider, plus the components it can mark. */
export function useProviderIncidents(provider) {
  const { components = [], incidents = [] } = useStatus()
  const re = MATCH[provider]
  const name = (key) => { const c = components.find((x) => compId(x) === key || x?.name === key); return c?.name ?? String(key) }
  const mine = incidents.filter((i) => i.source === `channels:${provider}` || re.test(i.title ?? '') || (i.components ?? []).some((c) => re.test(`${compId(c)} ${name(compId(c))}`)))
  return {
    incidents: mine,
    open: mine.filter((i) => !isResolved(i)),
    components: components.filter((c) => re.test(`${compId(c)} ${c?.name ?? ''}`)),
    compName: name,
  }
}

/** Banner above a provider page for each open incident. */
export function IncidentBanners({ provider }) {
  const { open } = useProviderIncidents(provider)
  return open.map((i) => (
    <div key={i.id} className="adm-channels-banner" role="status">
      <TriangleAlert aria-hidden="true" />
      <span className="grow"><b>{i.id} {i.title}</b> · {low(i.status)} since {i.startedAt}</span>
      <Link to={incidentHref(i.id)}>Open in System health</Link>
    </div>
  ))
}

export function Incidents({ provider }) {
  const { incidents, compName } = useProviderIncidents(provider)
  const [updating, setUpdating] = useState(null)
  const [resolving, setResolving] = useState(null)
  return (
    <Panel title="Incidents" pad={false} className="adm-channels-section"
      actions={<Link className="ez-meta" to="/comms/status">Open status page</Link>}>
      {incidents.length === 0
        ? <Empty icon={CircleCheck} title="No incidents">Nothing declared for {PROVIDER_LABEL[provider]}. Incidents declared here also show in System health and on the EzyDesk status page.</Empty>
        : (
          <div className="adm-channels-inclist">
            {incidents.map((i) => {
              const latest = i.updates?.[0] // newest first
              return (
                <div key={i.id} className="adm-channels-inc">
                  <div className="row wrap">
                    <b className="grow">{i.id} {i.title}</b>
                    <Chip tone={severityTone(i.severity)}>{cap(i.severity)}</Chip>
                    <Chip tone={statusTone(i.status)}>{cap(i.status)}</Chip>
                  </div>
                  <div className="ez-meta">
                    Started {i.startedAt}{i.by && ` by ${i.by}`}{i.resolvedAt && ` · resolved ${i.resolvedAt}`}
                    {(i.components ?? []).length > 0 && ` · ${i.components.map((c) => compName(compId(c))).join(', ')}`}
                  </div>
                  {latest && <div className="upd"><small>{latest.at}{latest.by && ` · ${latest.by}`}</small>{latest.message}</div>}
                  <div className="row wrap adm-channels-inc-actions">
                    {!isResolved(i) && <Button size="sm" icon={Send} onClick={() => setUpdating(i)}>Post update</Button>}
                    {!isResolved(i) && <Button size="sm" icon={CircleCheck} onClick={() => setResolving(i)}>Resolve incident</Button>}
                    <Link className="vela-btn vela-btn--ghost vela-btn--sm" to={incidentHref(i.id)}>Open timeline</Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      <IncidentUpdateDialog incident={updating} onClose={() => setUpdating(null)} />
      <ResolveIncidentDialog incident={resolving} onClose={() => setResolving(null)} />
    </Panel>
  )
}

/** Declare an incident for this provider: the shared dialog, with this provider's components ticked. */
export function DeclareIncident({ open, provider, onClose }) {
  const { components } = useProviderIncidents(provider)
  return <DeclareIncidentDialog open={open} onClose={onClose} source={`channels:${provider}`} components={components.map((c) => c.name)} />
}
