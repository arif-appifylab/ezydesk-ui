import MyWork from './MyWork'
import Calendar from './Calendar'
import Reminders from './Reminders'
import './home.css'

export default function Page({ page }) {
  switch (page) {
    case 'calendar': return <Calendar />
    case 'reminders': return <Reminders />
    default: return <MyWork />
  }
}
