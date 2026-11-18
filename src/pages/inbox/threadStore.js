// Session state of the inbox (threads and backlog), kept while you visit other sections.
// Live visitors and Social comments add conversations here, so they show up in the inbox.
import { THREADS } from './data'
import { translationStore } from '../../data/translation'

export const saved = { threads: null, backlog: null }

const ME = 'Rafi Hasan'
/** Add a conversation to the inbox (assigned to the viewer, so it lands in Mine). Returns its link. */
export function addThread(fields) {
  const t = {
    status: 'open', assignee: ME, shift: 'Morning', time: 'now', unread: false, sessions: 1, flags: [], online: true, typing: null,
    channel: 'chat', convTags: [], following: false, lang: null, translateOn: translationStore.get().auto, ...fields,
    contact: {
      email: null, company: null, country: '', localTime: '10:40', tags: {}, confidence: { level: 'Anonymous', how: 'Cookie only' }, crm: null,
      visitor: { pages: [], source: '', ipCompany: '' }, linked: { requests: [], cards: [], meetings: [] }, past: [], ...fields.contact,
    },
  }
  saved.threads = [t, ...(saved.threads ?? structuredClone(THREADS)).filter((x) => x.id !== t.id)]
  return `/inbox/mine?thread=${t.id}`
}
