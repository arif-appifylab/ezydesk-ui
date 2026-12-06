// The one list of request forms (Requests › Forms). A shared store (src/data/shared.js): the client portal is a
// separate document (portal.html) and offers these forms in "New request", so it must see edits made here.
// Form: { id, name, group (how the portal groups request types), desc (one line the client sees), creates, product,
//         category, priority, assign, email, ai, on: ['Client portal' | 'Chat widget' | 'Public link'], draft?,
//         approval: { on, by } (a request from this form waits for approval before work starts),
//         fields: [{ label, type, req, opts?, cond?: { field, is } }] }
// Plain data only.
import { sharedStore, useStore } from '../../data/shared'

export const FIELD_TYPES = ['Short text', 'Long text', 'Email', 'Number', 'Dropdown', 'Yes / No', 'File upload']
/** Groups the client portal shows request types under (Jira Service Management "request type groups"). */
export const FORM_GROUPS = ['Report a problem', 'Billing and payments', 'Ask for something']
export const APPROVERS = ['Rafi Hasan', 'Arif Sarkar', 'Tanvir Ahmed']

const FORMS = [
  { id: 'bug', name: 'Bug report', group: 'Report a problem', desc: 'Something in Acme CRM does not work as expected', creates: 'Request + card', product: 'Acme CRM', category: 'Bug', subs: 128, on: ['Client portal', 'Public link'], priority: 'Normal', assign: 'Agent on shift (round robin)', email: true, ai: true, approval: { on: false, by: 'Rafi Hasan' },
    fields: [
      { label: 'Email', type: 'Email', req: true },
      { label: 'Area', type: 'Dropdown', req: true, opts: 'Login, Data, Reports, Other' },
      { label: 'What happened?', type: 'Long text', req: true },
      { label: 'Browser', type: 'Dropdown', req: false, opts: 'Chrome, Safari, Firefox, Edge', cond: { field: 'Area', is: 'Login' } },
      { label: 'Screenshot', type: 'File upload', req: false },
    ] },
  { id: 'billing', name: 'Billing question', group: 'Billing and payments', desc: 'Invoices, refunds, payouts and plan changes', creates: 'Request', product: 'Acme Pay', category: 'Billing', subs: 342, on: ['Client portal', 'Chat widget', 'Public link'], priority: 'Normal', assign: 'Finance team', email: true, ai: false, approval: { on: false, by: 'Tanvir Ahmed' },
    fields: [
      { label: 'Email', type: 'Email', req: true },
      { label: 'Invoice number', type: 'Short text', req: false },
      { label: 'Topic', type: 'Dropdown', req: true, opts: 'Refund, Invoice, Payout, Plan change' },
      { label: 'Amount', type: 'Number', req: false, cond: { field: 'Topic', is: 'Refund' } },
      { label: 'Details', type: 'Long text', req: true },
    ] },
  { id: 'feature', name: 'Feature request', group: 'Ask for something', desc: 'Tell the product team what you would like next', creates: 'Card on Triage', product: 'Acme CRM', category: 'Feature request', subs: 57, on: ['Client portal'], priority: 'Low', assign: 'Agent on shift (round robin)', email: true, ai: false, approval: { on: false, by: 'Rafi Hasan' },
    fields: [
      { label: 'Email', type: 'Email', req: true },
      { label: 'What would you like?', type: 'Long text', req: true },
      { label: 'How important is it?', type: 'Dropdown', req: false, opts: 'Nice to have, Important, Blocking' },
    ] },
  { id: 'access', name: 'Access request', group: 'Ask for something', desc: 'More seats, SSO or admin rights for your team', creates: 'Request', product: 'Acme CRM', category: 'Account', subs: 0, on: ['Client portal'], priority: 'Normal', assign: 'Rafi Hasan', email: true, ai: false, approval: { on: true, by: 'Rafi Hasan' },
    fields: [
      { label: 'Email', type: 'Email', req: true },
      { label: 'Number of seats', type: 'Number', req: true },
      { label: 'Need SSO?', type: 'Yes / No', req: false },
      { label: 'Anything else?', type: 'Long text', req: false },
    ] },
]

export const formsStore = sharedStore('request-forms', FORMS)
export const useForms = () => useStore(formsStore)[0]
export const getForms = () => formsStore.get()
export const setForms = (fn) => formsStore.set(fn)
export const patchForm = (id, patch) => formsStore.set((fs) => fs.map((f) => (f.id === id ? { ...f, ...patch } : f)))

export const optsOf = (f) => (f?.opts ?? '').split(',').map((o) => o.trim()).filter(Boolean)
/** Live forms offered on one surface ('Client portal' | 'Chat widget' | 'Public link'), in group order. */
export const formsOn = (list, surface) => list
  .filter((f) => !f.draft && f.on.includes(surface))
  .sort((a, b) => FORM_GROUPS.indexOf(a.group) - FORM_GROUPS.indexOf(b.group))
/** Is a field shown, given the answers so far? (end-user conditions) */
export const fieldShown = (fl, answers) => !fl.cond || answers[fl.cond.field] === fl.cond.is
