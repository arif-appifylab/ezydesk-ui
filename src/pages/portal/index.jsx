// The client portal is its own app (portal.html). This route just opens it.
import { useEffect } from 'react'

export default function OpenPortal() {
  useEffect(() => { window.location.replace(new URL('portal.html', window.location.href.split('#')[0]).href) }, [])
  return null
}
