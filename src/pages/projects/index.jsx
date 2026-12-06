import { useSearchParams } from 'react-router-dom'
import './projects.css'
import Space from './Space'
import BoardsHome from './BoardsHome'
import { Everything, Triage, Roadmap, Workload, Goals } from './Views'
import { SPACES } from './data'

export default function Page({ page }) {
  const [params] = useSearchParams()
  if (SPACES[page]) return <Space key={page} slug={page} />
  switch (page) {
    // All boards. A board created in this session has no slug of its own and opens at ?board=<id>.
    case 'boards': {
      const id = params.get('board')
      return id ? <Space key={id} slug={id} /> : <BoardsHome />
    }
    case 'everything': return <Everything />
    case 'triage': return <Triage />
    case 'roadmap': return <Roadmap />
    case 'workload': return <Workload />
    case 'goals': return <Goals />
    default: return <Everything />
  }
}
