// Client portal app (portal.html): what an org's logged-in customers see, branded as the org.
// Styles: design system (ezydesk.css) + legacy names (tokens.css) + shared kit (base.css) + portal.css. No dashboard shell CSS.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { LucideProvider } from 'lucide-react'
import '../../styles/ezydesk.css'
import '../../styles/tokens.css'
import '../../styles/base.css'
import Portal from './Portal'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LucideProvider strokeWidth={1.8}>
      <HashRouter>
        <Portal />
      </HashRouter>
    </LucideProvider>
  </StrictMode>
)
