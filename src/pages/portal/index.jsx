// The client portal is its own app (portal.html). Opening it behaves the same everywhere: the portal gets its own
// tab and the dashboard stays where it was. The workspace menu already opens this route in a new tab, so that
// tab simply becomes the portal; when the route is reached inside the dashboard tab, the portal opens in a new tab.
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { PanelsTopLeft, ExternalLink } from 'lucide-react'
import { Button, Empty, Panel } from '../../components/ui'
import { openPortal } from '../crm/flash'

let lastOpened = 0

export default function OpenPortal() {
  const navigate = useNavigate()
  const freshTab = window.history.length <= 1
  useEffect(() => {
    if (freshTab) { window.location.replace(new URL('portal.html', window.location.href.split('#')[0]).href); return }
    if (Date.now() - lastOpened < 1500) return // once per visit (effects run twice in development)
    lastOpened = Date.now()
    openPortal()
  }, [freshTab])
  if (freshTab) return null
  return (
    <Panel>
      <Empty icon={PanelsTopLeft} title="The client portal opens in a new tab"
        action={<div className="row"><Button icon={ExternalLink} onClick={() => openPortal()}>Open the portal</Button><Button variant="ghost" onClick={() => navigate('/portal-admin/access')}>Go to portal settings</Button></div>}>
        You see it as Marco Rossi from Rossi Labs. If no tab opened, your browser blocked it: use the button.
      </Empty>
    </Panel>
  )
}
