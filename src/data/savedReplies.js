// Saved replies (Crisp's "shortcuts"): typed with ! in the chat box, managed in Settings › Messages and triggers.
import { createStore } from '../pages/settings/toast'

export const savedRepliesStore = createStore([
  { id: 'sr1', name: 'hello', text: 'Hi, thanks for reaching out. How can I help?' },
  { id: 'sr2', name: 'refund-policy', text: 'Refunds for duplicate or incorrect charges go back to the original payment method within 5 to 10 business days.' },
  { id: 'sr3', name: 'hours', text: 'Our support team is online 24 hours on weekdays across three shifts. Weekend replies may take a few hours.' },
  { id: 'sr4', name: 'screenshot', text: 'Could you send a screenshot of what you see? It helps us find the cause faster.' },
  { id: 'sr5', name: 'checking', text: 'Let me check this with the team. I will get back to you here shortly.' },
  { id: 'sr6', name: 'thanks', text: 'Glad I could help. Reply here any time if something else comes up.' },
])
