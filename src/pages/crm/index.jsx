import './crm.css'
import Contacts from './Contacts'
import { Companies, Deals } from './Records'
import { Campaigns, Sequences, Templates } from './Email'
import { Forms, LeadScoring } from './Capture'

const PAGES = {
  contacts: Contacts,
  companies: Companies,
  deals: Deals,
  campaigns: Campaigns,
  sequences: Sequences,
  templates: Templates,
  forms: Forms,
  'lead-scoring': LeadScoring,
}

export default function Page({ page }) {
  const P = PAGES[page] || Contacts
  return <P key={page} />
}
