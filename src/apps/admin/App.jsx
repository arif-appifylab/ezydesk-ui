import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import { ADMIN_SECTIONS, findAdminSection, findAdminPage, adminPages } from './nav'
import Shell from './Shell'

const modules = import.meta.glob('./pages/*/index.jsx')
const PAGES = Object.fromEntries(ADMIN_SECTIONS.map((s) => [s.id, lazy(modules[`./pages/${s.id}/index.jsx`])]))

function useTheme() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('ezy-admin-theme', theme) } catch { /* ignore */ } }, [theme])
  return { theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }
}

function Screen({ theme, toggleTheme }) {
  const { section: sid, page: slug } = useParams()
  const section = findAdminSection(sid)
  useEffect(() => { if (section) document.title = `${findAdminPage(section, slug)?.label ?? section.label} · EzyDesk admin` }, [section, slug])
  if (!section) return <Navigate to="/dashboard/home" replace />
  if (!slug || !findAdminPage(section, slug)) return <Navigate to={`/${section.id}/${adminPages(section)[0].slug}`} replace />
  const Page = PAGES[section.id]
  return (
    <Shell section={section} page={slug} theme={theme} onToggleTheme={toggleTheme}>
      <Suspense fallback={null}><Page page={slug} section={section} /></Suspense>
    </Shell>
  )
}

export default function App() {
  const t = useTheme()
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard/home" replace />} />
      <Route path="/:section/:page?" element={<Screen {...t} />} />
      <Route path="*" element={<Navigate to="/dashboard/home" replace />} />
    </Routes>
  )
}
