// Internal team chat. Inline tokens: {@Name} mention, {card:ID|Title} card, {ticket:#ID|Title} request, {contact:Name}
// Reactions use icon keys: up, check, eye, heart

export const CHANNELS = {
  support: {
    kind: 'channel', name: 'support', topic: 'Acme support team · all shifts · escalations go here',
    members: ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy', 'Omar Faruk', 'Arif Sarkar', 'Lena Kraus', 'Kai Chen'],
    unreadFrom: 'm6',
    files: [{ name: 'refund-policy-dec.pdf', size: '182 KB', who: 'Arif Sarkar' }],
    messages: [
      { id: 'm0', day: 'Yesterday' },
      { id: 'm1', who: 'Arif Sarkar', time: '17:30', text: 'New refund policy starts 1 Dec. Details in the doc, please acknowledge in Team › Announcements.', pinned: true, file: { name: 'refund-policy-dec.pdf', size: '182 KB' }, reactions: { check: ['Rafi Hasan', 'Tanvir Ahmed', 'Mina Roy'] } },
      { id: 'm2', who: 'Mina Roy', time: '23:48', text: 'Night shift: 3 Acme Pay chats about payouts. All linked to {card:PAY-257|Payouts delayed for EUR accounts}.' },
      { id: 'm3', day: 'Today' },
      { id: 'm4', who: 'Lena Kraus', time: '09:12', text: 'Fix for {card:WEB-247|Login fails with null pointer on Safari 17} is in review, ships with 2.4.2 on Thursday.', reactions: { up: ['Rafi Hasan', 'Tanvir Ahmed'] } },
      { id: 'm5', who: 'Rafi Hasan', time: '09:14', text: 'Thanks. {contact:Marco Rossi} is waiting on it, he is VIP. {@Lena Kraus} can you ping me when it is deployed?' },
      { id: 'm6', who: 'Tanvir Ahmed', time: '09:20', text: 'Can someone take the Acme Pay backlog? 5 threads waiting since the night shift.', task: 'Task created for Omar Faruk',
        thread: [
          { who: 'Omar Faruk', time: '09:22', text: 'I can take 3 after my 10:00 call.' },
          { who: 'Rafi Hasan', time: '09:23', text: 'I will take the other 2. Turned this into a task for Omar.' },
        ] },
      { id: 'm7', who: 'Rafi Hasan', time: '09:41', text: '{contact:John Carter} was billed $40 too much after his plan change, I created {ticket:#1042|November invoice $40 too high after plan change}. Anyone seen this before?',
        thread: [{ who: 'Tanvir Ahmed', time: '09:44', text: 'Yes, follow the Refund runbook. It is on the Billing board as {card:PAY-262|Proration applied twice on plan change}.' }] },
      { id: 'm8', who: 'Tanvir Ahmed', time: '10:05', text: '{@Rafi Hasan} Jay accepted my swap: my Friday evening for his Saturday evening. It is waiting for your approval in Shift swaps.' },
    ],
  },
  engineering: {
    kind: 'channel', name: 'engineering', topic: 'Dev team · releases, PRs and incidents',
    sync: { app: 'Slack', channel: '#eng' },
    members: ['Lena Kraus', 'Kai Chen', 'Arif Sarkar', 'Rafi Hasan'],
    files: [{ name: 'release-2.4.2-notes.md', size: '4 KB', who: 'Kai Chen' }],
    messages: [
      { id: 'e1', day: 'Today' },
      { id: 'e2', bot: 'EzyDesk', time: '09:00', text: 'Standup summary · Sprint 24, day 8 of 14', summary: ['Done: WEB-236 Bulk assign requests', 'In review: WEB-247, WEB-240 (build failed)', 'Blocked: WEB-247 waits on WEB-240 token refresh', '29 of 52 points done · 6 days left'] },
      { id: 'e3', who: 'Kai Chen', time: '09:18', via: 'Slack', text: 'WEB-240 build fails on the token refresh test, looking now.', reactions: { eye: ['Lena Kraus'] } },
      { id: 'e4', who: 'Lena Kraus', time: '09:25', text: 'Thanks. {card:WEB-247|Login fails with null pointer on Safari 17} depends on it, so I will rebase after.',
        thread: [
          { who: 'Kai Chen', time: '09:40', via: 'Slack', text: 'Fixed, it was a clock skew in the test. Build is green.' },
          { who: 'Lena Kraus', time: '09:42', text: 'Rebased. Waiting for AI review on PR #882.' },
        ] },
      { id: 'e5', bot: 'GitHub', time: '10:02', text: 'PR #874 "Refactor auth service token refresh" merged by Kai Chen. Card WEB-240 moved to Done.' },
      { id: 'e6', who: 'Arif Sarkar', time: '10:10', text: 'Release 2.4.2 on Thursday 19 Nov? Support has two requests waiting on it (#1041 and #1039).', pinned: true },
    ],
  },
  'night-shift': {
    kind: 'channel', name: 'night-shift', topic: 'Night shift 22:00–06:00 · Mina Roy lead · handover notes',
    members: ['Mina Roy', 'Rafi Hasan', 'Tanvir Ahmed', 'Omar Faruk'],
    files: [{ name: 'handover-16-nov.txt', size: '3 KB', who: 'Mina Roy' }],
    messages: [
      { id: 'n1', day: 'Yesterday' },
      { id: 'n2', bot: 'EzyDesk', time: '22:00', text: 'Night shift started. On shift: Mina Roy, Nadia Islam (onboarding). On-call developer: Kai Chen.' },
      { id: 'n3', who: 'Mina Roy', time: '22:05', text: 'Picked up 4 threads from evening. 1 VIP (Hoshi), warm transfer done with Tanvir.' },
      { id: 'n4', who: 'Mina Roy', time: '01:30', text: 'Payout questions from EUR customers, 3 so far. Tagged to {card:PAY-257|Payouts delayed for EUR accounts}.', reactions: { up: ['Rafi Hasan'] } },
      { id: 'n5', day: 'Today' },
      { id: 'n6', who: 'Mina Roy', time: '05:52', text: 'Handover: backlog 5 (all Acme Pay, queued in off-hours), nothing urgent. Notes attached.', file: { name: 'handover-16-nov.txt', size: '3 KB' }, pinned: true },
      { id: 'n7', bot: 'EzyDesk', time: '06:00', text: 'Night shift ended. 11 chats, 2 requests created, backlog 5. Handover sent to the Morning shift.' },
    ],
  },
  'dm-lena': {
    kind: 'dm', name: 'Lena Kraus',
    members: ['Lena Kraus', 'Rafi Hasan'],
    files: [],
    messages: [
      { id: 'l1', day: 'Today' },
      { id: 'l2', who: 'Rafi Hasan', time: '08:40', text: 'Morning. Is the Safari fix going into 2.4.2?' },
      { id: 'l3', who: 'Lena Kraus', time: '08:46', text: 'Yes. PR is up, just waiting on Kai\'s refactor to merge first. Then it goes out Thursday.' },
      { id: 'l4', who: 'Rafi Hasan', time: '08:47', text: 'Great. I will tell {contact:Marco Rossi} then. Can you comment on {card:WEB-247|Login fails with null pointer on Safari 17} with "visible to customer" when it ships?' },
      { id: 'l5', who: 'Lena Kraus', time: '08:49', text: 'Will do.', reactions: { check: ['Rafi Hasan'] } },
    ],
  },
  'dm-tanvir': {
    kind: 'dm', name: 'Tanvir Ahmed',
    members: ['Tanvir Ahmed', 'Rafi Hasan'],
    files: [],
    messages: [
      { id: 't1', day: 'Yesterday' },
      { id: 't2', who: 'Tanvir Ahmed', time: '16:10', text: 'Could you review my refund email template before I send it to Lena?' },
      { id: 't3', who: 'Rafi Hasan', time: '16:25', text: 'Looks good. Shorten the second paragraph, and use "Refund issued" as the subject.' },
      { id: 't4', day: 'Today' },
      { id: 't5', who: 'Tanvir Ahmed', time: '10:02', text: 'Also taking leave Thursday 19 Nov, the request is in Leave. Omar and Jay are on that evening anyway.' },
      { id: 't6', who: 'Tanvir Ahmed', time: '10:03', text: 'Updated template is on {card:PAY-255|Refund confirmation email template}.' },
    ],
  },
}
