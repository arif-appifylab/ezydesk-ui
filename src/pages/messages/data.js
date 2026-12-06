// Team chat seed data. Demo clock: Tue 17 Nov 2026, about 10:40. The viewer is Rafi Hasan.
//
// Conversation: { id, kind: 'room' | 'dm', name, topic, icon, type: 'public' | 'private', owner, admins, members,
//   requests: [{ who, note, at }], myRequest: { note, at } | null, autoAccept, muted, blocked, archived,
//   unread, unreadFrom, ts, messages }
// Message: { id, who | bot | event, day: 'Yesterday' | 'Today', time, text, files: [{ name, size, kind, url }],
//   voice: { secs }, poll: { q, options: [{ id, text, votes }] }, reactions: { key: [names] }, thread: [reply],
//   following, pinned, saved, edited, deleted, status: 'sending' | 'failed' | 'sent', seenBy, fwd, task, links, summary }
// Inline tokens in text: {@Name} mention, {card:ID|Title} card, {ticket:#ID|Title} request, {contact:Name}.
// Reactions use icon keys: up, check, eye, heart, laugh, party.

export const ME = 'Rafi Hasan'

/** Icons a room can use (keys; the lucide components are mapped in parts.jsx). */
export const ROOM_ICONS = ['hash', 'headset', 'code', 'moon', 'shield', 'wallet', 'megaphone', 'rocket', 'coffee', 'star', 'flame', 'lifebuoy']

const day = (d, list) => list.map((m) => ({ ...m, day: d }))
const mins = (m) => (m.day === 'Today' ? 1440 : 0) + Number(m.time.slice(0, 2)) * 60 + Number(m.time.slice(3))

const ROOMS = [
  {
    id: 'support', name: 'support', icon: 'headset', type: 'public', topic: 'Acme support team · all shifts · escalations go here',
    owner: 'Arif Sarkar', admins: ['Rafi Hasan'],
    members: ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Omar Faruk', 'Arif Sarkar', 'Lena Kraus', 'Kai Chen'],
    unreadFrom: 'm8', unread: 1,
    messages: [
      ...day('Yesterday', [
        { id: 'm1', who: 'Arif Sarkar', time: '17:30', text: 'New refund policy starts 1 Dec. Details in the doc, please acknowledge in Team › Announcements.', pinned: true, files: [{ name: 'refund-policy-dec.pdf', size: '182 KB', kind: 'file' }], reactions: { check: ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy'] } },
        { id: 'm1b', who: 'Arif Sarkar', time: '17:32', text: '', poll: { q: 'Which day works for the refund policy walkthrough?', options: [
          { id: 'a', text: 'Wed 18 Nov, 15:00', votes: ['Tanvir Ahmed', 'Omar Faruk'] },
          { id: 'b', text: 'Thu 19 Nov, 10:00', votes: ['Mina Roy', 'Lena Kraus', 'Arif Sarkar'] },
          { id: 'c', text: 'Fri 20 Nov, 10:00', votes: [] },
        ] } },
        { id: 'm2', who: 'Mina Roy', time: '23:48', text: 'Night shift: 3 Acme Pay chats about payouts. All linked to {card:PAY-257|Payouts delayed for EUR accounts}.' },
      ]),
      ...day('Today', [
        { id: 'm4', who: 'Lena Kraus', time: '09:12', text: 'Fix for {card:WEB-247|Login fails with null pointer on Safari 17} is in review, ships with 2.4.2 on Thursday.', reactions: { up: ['Rafi Hasan', 'Tanvir Ahmed'] } },
        { id: 'm5', who: 'Rafi Hasan', time: '09:14', text: 'Thanks. {contact:Marco Rossi} is waiting on it, he is VIP. {@Lena Kraus} can you ping me when it is deployed?', seenBy: ['Lena Kraus', 'Tanvir Ahmed', 'Arif Sarkar'] },
        { id: 'm6', who: 'Tanvir Ahmed', time: '09:20', text: 'Can someone take the Acme Pay backlog? 5 threads waiting since the night shift.', task: 'Task created for Omar Faruk', following: true,
          thread: [
            { who: 'Omar Faruk', time: '09:22', text: 'I can take 3 after my 10:00 call.' },
            { who: 'Rafi Hasan', time: '09:23', text: 'I will take the other 2. Turned this into a task for Omar.' },
          ] },
        { id: 'm7', who: 'Rafi Hasan', time: '09:41', text: '{contact:John Carter} was billed $40 too much after his plan change, I created {ticket:#1042|November invoice $40 too high after plan change}. Anyone seen this before?', following: true,
          seenBy: ['Tanvir Ahmed', 'Arif Sarkar', 'Lena Kraus', 'Kai Chen'],
          thread: [{ who: 'Tanvir Ahmed', time: '09:44', text: 'Yes, follow the Refund runbook. It is on the Billing board as {card:PAY-262|Proration applied twice on plan change}.' }] },
        { id: 'm8', who: 'Tanvir Ahmed', time: '10:05', text: '{@Rafi Hasan} Jay accepted my swap: my Friday evening for his Saturday evening. It is waiting for your approval in Shift swaps.' },
      ]),
    ],
  },
  {
    id: 'engineering', name: 'engineering', icon: 'code', type: 'public', topic: 'Dev team · releases, PRs and incidents',
    owner: 'Lena Kraus', admins: ['Kai Chen'],
    members: ['Lena Kraus', 'Kai Chen', 'Arif Sarkar', 'Rafi Hasan'],
    messages: day('Today', [
      { id: 'e2', bot: 'EzyDesk', time: '09:00', text: 'Standup summary · Tue 17 Nov', summary: ['Done: WEB-236 Bulk assign requests', 'In review: WEB-247, WEB-240 (build failed)', 'Blocked: WEB-247 waits on WEB-240 token refresh'] },
      { id: 'e3', who: 'Kai Chen', time: '09:18', text: 'WEB-240 build fails on the token refresh test, looking now.', reactions: { eye: ['Lena Kraus'] } },
      { id: 'e4', who: 'Lena Kraus', time: '09:25', text: 'Thanks. {card:WEB-247|Login fails with null pointer on Safari 17} depends on it, so I will rebase after.',
        thread: [
          { who: 'Kai Chen', time: '09:40', text: 'Fixed, it was a clock skew in the test. Build is green.' },
          { who: 'Lena Kraus', time: '09:42', text: 'Rebased. Waiting for AI review on PR #882.' },
        ] },
      { id: 'e5', bot: 'GitHub', time: '10:02', text: 'PR #874 "Refactor auth service token refresh" merged by Kai Chen. Card WEB-240 moved to Done.' },
      { id: 'e5b', who: 'Kai Chen', time: '10:06', text: 'Draft release notes are up: https://docs.acme.com/releases/2-4-2', files: [{ name: 'release-2.4.2-notes.md', size: '4 KB', kind: 'file' }] },
      { id: 'e6', who: 'Arif Sarkar', time: '10:10', text: 'Release 2.4.2 on Thursday 19 Nov? Support has two requests waiting on it (#1041 and #1039). {@Rafi Hasan} can you confirm the list?', pinned: true },
    ]),
  },
  {
    id: 'night-shift', name: 'night-shift', icon: 'moon', type: 'private', topic: 'Night shift 22:00–06:00 · Mina Roy lead · handover notes',
    owner: 'Mina Roy', admins: [],
    members: ['Mina Roy', 'Rafi Hasan', 'Tanvir Ahmed', 'Omar Faruk'],
    messages: [
      ...day('Yesterday', [
        { id: 'n2', bot: 'EzyDesk', time: '22:00', text: 'Night shift started. On shift: Mina Roy, Nadia Islam (onboarding). On-call developer: Kai Chen.' },
        { id: 'n3', who: 'Mina Roy', time: '22:05', text: 'Picked up 4 threads from evening. 1 VIP (Hoshi), warm transfer done with Tanvir.' },
      ]),
      ...day('Today', [
        { id: 'n4', who: 'Mina Roy', time: '01:30', text: 'Payout questions from EUR customers, 3 so far. Tagged to {card:PAY-257|Payouts delayed for EUR accounts}.', reactions: { up: ['Rafi Hasan'] } },
        { id: 'n5', who: 'Mina Roy', time: '05:50', text: '', voice: { secs: 24 } },
        { id: 'n6', who: 'Mina Roy', time: '05:52', text: 'Handover: backlog 5 (all Acme Pay, queued in off-hours), nothing urgent. Notes attached.', files: [{ name: 'handover-16-nov.txt', size: '3 KB', kind: 'file' }], pinned: true, saved: true },
        { id: 'n7', bot: 'EzyDesk', time: '06:00', text: 'Night shift ended. 11 chats, 2 requests created, backlog 5. Handover sent to the Morning shift.' },
      ]),
    ],
  },
  {
    // Rafi owns this one: the pending requests show inside the room.
    id: 'escalations', name: 'vip-escalations', icon: 'shield', type: 'private', topic: 'VIP accounts and urgent escalations · senior agents only',
    owner: 'Rafi Hasan', admins: ['Arif Sarkar'],
    members: ['Rafi Hasan', 'Arif Sarkar', 'Tanvir Ahmed', 'Lena Kraus'],
    requests: [
      { who: 'Omar Faruk', note: 'I am covering the VIP threads on the evening shift this week.', at: '09:58' },
      { who: 'Joel Martin', note: '', at: 'Yesterday' },
    ],
    messages: [
      ...day('Yesterday', [
        { id: 'v1', who: 'Arif Sarkar', time: '15:10', text: '{contact:Yuki Tanaka} asked for a call about the EUR payout delay. Who can take it tomorrow?' },
        { id: 'v2', who: 'Rafi Hasan', time: '15:14', text: 'I will. It is tracked on {ticket:#1036|Webhook retries returning 502} and the payout card.', seenBy: ['Arif Sarkar', 'Tanvir Ahmed'] },
      ]),
      ...day('Today', [
        { id: 'v3', who: 'Tanvir Ahmed', time: '09:50', text: 'Hoshi wrote again overnight. I added a note on the request, nothing new from the bank yet.' },
      ]),
    ],
  },
  {
    // Public room Rafi has not joined: one click to join.
    id: 'sales-floor', name: 'sales-floor', icon: 'megaphone', type: 'public', topic: 'Demos, trials and pricing questions from the sales team',
    owner: 'Sara Ali', admins: [],
    members: ['Sara Ali', 'Arif Sarkar', 'Leila Noor'],
    messages: day('Today', [
      { id: 's1', who: 'Sara Ali', time: '09:30', text: 'Kite HQ wants a demo of SSO on Thursday. Does support have a test tenant I can borrow?' },
      { id: 's2', who: 'Arif Sarkar', time: '09:36', text: 'Ask in #support, Rafi keeps the demo tenants.' },
    ]),
  },
  {
    // Private rooms Rafi is not in: he sees the room and its description, not the messages.
    id: 'finance-ops', name: 'finance-ops', icon: 'wallet', type: 'private', topic: 'Refund approvals, invoices and payout runs',
    owner: 'Leila Noor', admins: ['Joel Martin'], autoAccept: true,
    members: ['Leila Noor', 'Joel Martin', 'Ines Duarte', 'Arif Sarkar'],
    messages: day('Today', [
      { id: 'f1', who: 'Joel Martin', time: '09:05', text: 'Refund batch for 16 Nov is approved, 14 refunds. {ticket:#1040|Refund not received after 10 days} is in it.' },
      { id: 'f2', who: 'Ines Duarte', time: '09:40', text: 'EUR payout run is still held by the bank. Next update at 14:00.' },
    ]),
  },
  {
    id: 'leadership', name: 'leadership', icon: 'star', type: 'private', topic: 'Managers and team leads · planning and hiring',
    owner: 'Arif Sarkar', admins: [],
    members: ['Arif Sarkar', 'Leila Noor', 'Sara Ali'],
    messages: day('Today', [
      { id: 'd1', who: 'Arif Sarkar', time: '08:30', text: 'Headcount plan for Q1 is in the doc. Comments by Friday please.' },
    ]),
  },
]

const DMS = [
  {
    name: 'Lena Kraus',
    messages: day('Today', [
      { id: 'l2', who: 'Rafi Hasan', time: '08:40', text: 'Morning. Is the Safari fix going into 2.4.2?', seenBy: ['Lena Kraus'] },
      { id: 'l3', who: 'Lena Kraus', time: '08:46', text: 'Yes. PR is up, just waiting on Kai\'s refactor to merge first. Then it goes out Thursday.' },
      { id: 'l4', who: 'Rafi Hasan', time: '08:47', text: 'Great. I will tell {contact:Marco Rossi} then. Can you comment on {card:WEB-247|Login fails with null pointer on Safari 17} with "visible to customer" when it ships?', seenBy: ['Lena Kraus'] },
      { id: 'l5', who: 'Lena Kraus', time: '08:49', text: 'Will do.', reactions: { check: ['Rafi Hasan'] } },
      { id: 'l6', who: 'Rafi Hasan', time: '08:50', text: 'Thanks, I will let Marco know now.', status: 'failed' },
    ]),
  },
  {
    name: 'Tanvir Ahmed', unreadFrom: 't5', unread: 2,
    messages: [
      ...day('Yesterday', [
        { id: 't2', who: 'Tanvir Ahmed', time: '16:10', text: 'Could you review my refund email template before I send it to Lena?' },
        { id: 't3', who: 'Rafi Hasan', time: '16:25', text: 'Looks good. Shorten the second paragraph, and use "Refund issued" as the subject.', seenBy: ['Tanvir Ahmed'] },
      ]),
      ...day('Today', [
        { id: 't5', who: 'Tanvir Ahmed', time: '10:02', text: 'Also taking leave Thursday 19 Nov, the request is in Leave. Omar and Jay are on that evening anyway.' },
        { id: 't6', who: 'Tanvir Ahmed', time: '10:03', text: 'Updated template is on {card:PAY-255|Refund confirmation email template}.' },
      ]),
    ],
  },
]

const finish = (c) => {
  const messages = c.messages.map((m) => ({
    ...m,
    ...(m.who ? { status: m.status ?? 'sent' } : {}),
    ...(m.thread ? { thread: m.thread.map((r, i) => ({ id: `${m.id}-r${i}`, ...r })) } : {}),
  }))
  const last = messages[messages.length - 1]
  return { topic: '', admins: [], requests: [], myRequest: null, muted: false, blocked: false, archived: false, unread: 0, unreadFrom: null, ...c, messages, ts: last ? mins(last) : 0 }
}

/** Every conversation by id. Room ids are slugs; a DM's id is `dm:<Name>`. */
export const SEED_CONVS = Object.fromEntries([
  ...ROOMS.map((r) => finish({ kind: 'room', ...r })),
  ...DMS.map((d) => finish({ kind: 'dm', id: `dm:${d.name}`, type: 'dm', members: [ME, d.name], ...d })),
].map((c) => [c.id, c]))

/** Canned answers for the fake other side. */
export const DM_REPLIES = ['Got it, thanks.', 'Sounds good. I will check and come back to you.', 'Sure, give me ten minutes.', 'Yes, that works for me.', 'On it.']
export const ROOM_REPLIES = ['Thanks for the update.', 'Noted. I will pick that up after my call.', 'Agreed, let us do that.']

/** Link previews for pasted links (mock): host, title and one line. */
export const LINK_META = {
  'https://docs.acme.com/releases/2-4-2': { title: 'Release 2.4.2 · draft notes', desc: 'Safari 17 login fix, token refresh refactor and bulk assign for requests.' },
  'https://status.acme.com': { title: 'Acme status', desc: 'All systems operational. EUR payouts: delayed.' },
}

export const LINK_OPTS = {
  card: ['WEB-247 · Login fails with null pointer on Safari 17', 'PAY-257 · Payouts delayed for EUR accounts', 'PAY-262 · Proration applied twice on plan change', 'WEB-232 · Webhook retries returning 502', 'WEB-259 · Customers report slow inbox load on large accounts'],
  ticket: ['#1042 · November invoice $40 too high after plan change', '#1041 · Login fails on Safari 17', '#1040 · Refund not received after 10 days', '#1036 · Webhook retries returning 502', '#1028 · API rate limit errors on /payments'],
  contact: ['John Carter · Carter & Co', 'Marco Rossi · Rossi Labs', 'Yuki Tanaka · Hoshi', 'Priya Mehta · Kite HQ', 'Sam Patel · Northwind', 'Ana Lopez · Lopez Partners'],
}

export const EMOJI = ['😀', '😄', '😅', '😂', '🙂', '😉', '😍', '🤔', '😮', '😢', '😡', '🙏', '👍', '👎', '👏', '🙌', '💪', '👀', '🔥', '🎉', '✅', '❌', '⚠️', '💡', '🚀', '☕', '❤️', '💯', '📌', '📎', '🐛', '⏰']
