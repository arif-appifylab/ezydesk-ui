import './settings.css'
import { General, Branding, SectionNames } from './workspace'
import { Products } from './products'
import { IdentityTags } from './tags'
import { Shifts } from './shifts'
import { Channels } from './channels'
import { Messaging } from './messaging'
import { Members, Security } from './access'
import { Imports, Api, Audit } from './data'
import { Billing } from './billing'

const PAGES = {
  general: General,
  billing: Billing,
  branding: Branding,
  'section-names': SectionNames,
  products: Products,
  'identity-tags': IdentityTags,
  shifts: Shifts,
  channels: Channels,
  messaging: Messaging,
  members: Members,
  security: Security,
  imports: Imports,
  api: Api,
  audit: Audit,
}

export default function Page({ page }) {
  const P = PAGES[page] ?? General
  return <P />
}
