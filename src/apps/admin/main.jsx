// Super admin app (admin.html): the EzyDesk team manages the whole platform here.
// Styles: design system (ezydesk.css) + legacy names (tokens.css) + shared kit (base.css) + admin shell CSS. No dashboard shell CSS.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { LucideProvider } from 'lucide-react'
import '../../styles/ezydesk.css'
import '../../styles/tokens.css'
import '../../styles/base.css'
import './admin-shell.css'
import App from './App'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LucideProvider strokeWidth={1.8}>
      <HashRouter>
        <App />
      </HashRouter>
    </LucideProvider>
  </StrictMode>
)
