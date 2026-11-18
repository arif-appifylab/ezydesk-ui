import './tickets.css'
import RequestList from './RequestList'
import { Forms, Sla, Macros } from './Setup'

export default function Page({ page, section }) {
  if (page === 'forms') return <Forms section={section} />
  if (page === 'sla') return <Sla section={section} />
  if (page === 'macros') return <Macros section={section} />
  return <RequestList key={page} page={page} section={section} />
}
