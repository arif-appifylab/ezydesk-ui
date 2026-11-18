import { useNavigate } from 'react-router-dom'
import './team.css'
import OnNow from './OnNow'
import Schedule from './Schedule'
import Swaps from './Swaps'
import Attendance from './Attendance'
import Handover from './Handover'
import Directory from './Directory'
import Leave from './Leave'
import Onboarding from './Onboarding'
import Announcements from './Announcements'
import Goals from './Goals'

const PAGES = {
  'on-now': OnNow, schedule: Schedule, swaps: Swaps, attendance: Attendance, handover: Handover,
  directory: Directory, leave: Leave, onboarding: Onboarding, announcements: Announcements, goals: Goals,
}

export default function Page({ page, section }) {
  const navigate = useNavigate()
  const View = PAGES[page] ?? OnNow
  return <View go={(slug) => navigate(`/${section.id}/${slug}`)} />
}
