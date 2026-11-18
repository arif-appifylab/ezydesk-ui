import MyWork from './MyWork'
import Calendar from './Calendar'
import './home.css'

// Reminders are tasks with a reminder time now; the old /home/reminders route opens My work.
export default function Page({ page }) {
  return page === 'calendar' ? <Calendar /> : <MyWork />
}
