import { useLocation, useNavigate } from 'react-router-dom'
import './reports.css'
import Overview from './Overview'
import Chat from './Chat'
import Requests from './Requests'
import { Projects, Crm, Meetings } from './Work'
import TeamReport from './TeamReport'
import Channels from './Channels'
import Ecommerce from './Ecommerce'
import Visitors from './Visitors'
import Topics from './Topics'

const PAGES = {
  overview: Overview, chat: Chat, requests: Requests, projects: Projects, crm: Crm, meetings: Meetings, team: TeamReport,
  channels: Channels, ecommerce: Ecommerce, visitors: Visitors, topics: Topics,
}

export default function Page({ page, section }) {
  const navigate = useNavigate()
  const { search } = useLocation()
  const View = PAGES[page] ?? Overview
  // Links between reports keep the filters (they live in the query string).
  return <View go={(slug) => navigate(`/${section.id}/${slug}${search}`)} />
}
