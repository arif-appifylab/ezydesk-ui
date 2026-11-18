import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate, useParams, useLocation, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { SECTIONS, findSection, findPage, firstPage } from './nav'
import { locate } from './menu'
import Shell from './designs/d4/Shell'
import './designs/frame.css'

// Every section is its own module: src/pages/<id>/index.jsx, default export ({ page, section }) => JSX
const modules = import.meta.glob('./pages/*/index.jsx')
const PAGES = Object.fromEntries(
  SECTIONS.map((s) => [s.id, lazy(modules[`./pages/${s.id}/index.jsx`])])
)

function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('ezy-theme', theme) } catch { /* ignore */ } }, [theme])
  return { theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }
}

function Screen({ theme, toggleTheme }) {
  const { section: sid, page: slug } = useParams()
  const section = findSection(sid)
  const { search } = useLocation()
  // Opened by a real customer (from the client portal or a guest link): no dashboard preview bar.
  const asCustomer = /(^|[?&])(from=portal|as=guest)/.test(search)
  useEffect(() => {
    if (!section) return
    const at = section.external ? null : locate(section.id, slug).page
    document.title = `${at?.label ?? findPage(section, slug)?.label ?? section.label} · EzyDesk`
  }, [section, slug])

  if (!section) return <Navigate to="/home/my-work" replace />
  if (!slug || !findPage(section, slug)) return <Navigate to={`/${section.id}/${firstPage(section)}`} replace />

  const Page = PAGES[section.id]
  const page = <Suspense fallback={null}><Page page={slug} section={section} /></Suspense>

  if (section.external) {
    return (
      <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
        {!asCustomer && <div className="preview-bar"><Link to="/home/my-work"><ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />Back to dashboard</Link><span>Customer view preview · {section.label}</span></div>}
        {page}
      </div>
    )
  }
  return <Shell section={section} page={slug} theme={theme} onToggleTheme={toggleTheme}>{page}</Shell>
}

export default function App() {
  const t = useTheme()
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home/my-work" replace />} />
      <Route path="/:section/:page?" element={<Screen {...t} />} />
      <Route path="*" element={<Navigate to="/home/my-work" replace />} />
    </Routes>
  )
}
