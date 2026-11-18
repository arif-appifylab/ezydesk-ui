import './projects.css'
import Space from './Space'
import { Everything, Triage, Roadmap, Workload, Goals } from './Views'
import { SPACES } from './data'

export default function Page({ page }) {
  if (SPACES[page]) return <Space key={page} slug={page} />
  switch (page) {
    case 'everything': return <Everything />
    case 'triage': return <Triage />
    case 'roadmap': return <Roadmap />
    case 'workload': return <Workload />
    case 'goals': return <Goals />
    default: return <Everything />
  }
}
