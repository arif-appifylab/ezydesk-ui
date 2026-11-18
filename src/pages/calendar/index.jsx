import './calendar.css'
import Week from './Week'
import Bookings from './Bookings'
import { EventTypes, Availability, Routing } from './Setup'
import Recordings from './Recordings'

const PAGES = {
  week: Week,
  bookings: Bookings,
  'event-types': EventTypes,
  availability: Availability,
  routing: Routing,
  recordings: Recordings,
}

export default function Page({ page }) {
  const P = PAGES[page] || Week
  return <P key={page} />
}
