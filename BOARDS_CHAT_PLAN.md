# Boards, Team chat, Social comments, Slack and Discord: build plan

Status: **all four parts built and checked in the browser at desktop width. Not committed or pushed yet.** Only the items below are confirmed. Do not add anything that is not listed.

Repo: `arif-appifylab/ezydesk-ui`, branch `main`. EzyDesk is a clickable dummy UI (Vite + React 19, mock data, local state, no backend).

## Ground rules (every part)

- Follow `DESIGN.md` and `src/styles/ezydesk.css`: no counts on tabs, one primary button per area, no gradients, no coloured left borders, sentence case, lucide icons with `strokeWidth` 1.8, real `<button>` / `<a>` elements, `aria-label` on icon buttons, never hard-code colours (use the CSS variables).
- Use the shared kit in `src/components/ui.jsx` (Button, Menu, MenuItem, Modal, Drawer, Field, Input, Select, Switch, Checkbox, Tabs, Segmented, Avatar, Chip, Tag, Empty…). `createStore` / `useStore` / `toast` live in `src/pages/settings/toast.js`.
- Everything is mock. Timers may fake the other side. No new npm packages.
- Each part owns a set of files (listed below). **Do not edit files owned by another part**, and do not edit `src/nav.js`, `src/menu.js`, `DESIGN.md`, `src/components/ui.jsx`, `src/styles/*` or this plan. If you need something there, say so in your final report instead.
- Other parts are being edited at the same time in this same folder. `npx vite build` may fail because of someone else's half-written file: only fix errors in your own files, and do not revert or "fix" other people's files.
- Do not commit, push, or run git commands that change the tree.
- Navigation is already done: `/projects/boards` (All boards) exists, and Team chat is `/messages/chat` under Conversations (older slugs `/messages/support`, `/messages/engineering`, `/messages/night-shift`, `/messages/dm-lena`, `/messages/dm-tanvir` stay valid and must open that room or DM).
- Routing is hash based; every page lives at `/:section/:page` and query params are free to use.
- Demo clock: Tue 17 Nov 2026, about 10:40. The viewer is Rafi Hasan.

---

## Part A — Boards, like Trello

Owner files: `src/pages/projects/*` (all of them).
Keep these exports working, other sections import them: `CARDS`, `SPACES`, `TYPES`, `CARD_DETAIL`, `TRIAGE` from `data.js`; `useToast`, `cardSpace`, `cardHref`, `requestHref` from `toast.jsx`; `TypeLabel`, `BUILD`, `fmtDate`, `cardPath` from `CardDrawer.jsx`; `CardTile`, `nextCardId` from `Space.jsx`. Grep for importers before changing a shape.

**Add**
- Boards home at `/projects/boards`: list of boards, create a board (name, background, optional template), board templates, star a board, recently viewed. A created board opens at `/projects/boards?board=<id>` (its slug is not in the nav).
- List management: add a list, rename, drag to reorder lists, archive a list, list menu (sort cards, move all cards, copy list), card limit per list (show the count against the limit and a warning state when over).
- Drag to reorder cards inside a list, as well as between lists.
- Card front: colour labels, cover (image placeholder or colour), checklist progress, comment count, attachment count, a "done" tick, quick-edit pencil on hover (title, labels, members, dates, move, archive).
- Card detail as a centred dialog, Trello style: content on the left, actions on the right.
  - Editable title and description.
  - Editable start and due dates, with a reminder.
  - Several members on a card, and Watch.
  - Labels (create, rename, recolour), attachments (real file picker), several checklists (items with a tick; add, rename, delete), custom fields.
  - Card actions: move, copy, make template, archive, delete (confirm), share link.
  - Comments and activity stay.
- Board level: invite members, board menu (about, activity, archived items with restore, settings), background.
- Filters: by member, label and due date, plus the existing search.
- Keyboard shortcuts (a small set with a shortcuts dialog, e.g. `n` new card, `f` filter, `/` search, `?` shortcuts) and an archived-items view.

**Remove**
- Sprint name, sprint progress bar and story points, everywhere in this section (including the cross-board views, which must keep working without them).
- Fixed card types (Feature, Bug…). Colour labels replace them. Keep a `TypeLabel` / `TYPES` export so other sections do not break (it may render a label).

**Keep**
- Branch, pull request, build status, version and "AI PR review" on cards.
- Roadmap, Workload, Goals, Everything and Triage pages.
- Link to a request and to the customer's chat thread; the "Visible to customer" switch on a comment; "AI break down" for sub-tasks (now a checklist).
- "Open Slack discussion" in the card actions. Make it real, like Zendesk side conversations: it opens a Slack thread for the card and the replies show inside the card (a "Slack thread" block; fake a reply or two with a timer).
- New, next to it: "Open thread in a room". It shows a room picker fed by `chatRoomsStore` in `src/data/chatBridge.js`, posts the card with `postToRoom(roomId, { text, card: { id, title } })`, and offers a link to that room.

**Slack on boards (confirmed against Trello)**
- Board alerts to a Slack channel, switched on from the board menu (pick a channel, pick which events).
- A card created from Slack shows "Created from a Slack message" with the channel.

---

## Part B — Team chat, in the EzyCourse 2.0 full-screen layout

Owner files: `src/pages/messages/*`, and `src/data/chatBridge.js` (keep `chatRoomsStore` in sync with the rooms; show `roomPostsStore` posts as messages in their room).

Reference implementation (read it, copy the UX, not the code or the brand): `/Users/appifylab/Desktop/ezycourse 2.0/ezycourse20uiux/community-app/apps/community-vite/src/app/[locale]/(app-core)/(community)/(without-sidebar)/talk/_components/` (`ChatShell.tsx`, `Sidebar.tsx`, `ChatView.tsx`, `Message.tsx`, `Composer.tsx`, `ThreadPanel.tsx`, `RightPanel.tsx`, `CreateRoomModal.tsx`, `NewDmModal.tsx`, `RoomSettingsModal.tsx`, `RoomMembersTab.tsx`, `ScheduledMessages.tsx`, `AudioRecorderPanel.tsx`) and `docs/COMMUNITY.md` in that project. Use EzyDesk's own design system for the look.

**Layout**
- Inside the EzyDesk shell (not an overlay): a 320px list, the chat, and an optional right pane (Pinned, Files, Members, or a thread; never two at once). On a phone the list shows first and a chat opens full width with a back button.
- URL state: `?r=<roomId>`, `?dm=<name>`, `?view=threads|mentions|saved`, `&at=<messageId>`.

**Left list**
- Three boxes at the top: Threads, Mentions, Saved.
- One search across conversations and messages; a message hit opens the chat at that message.
- Sections: "Direct messages" with a + (new DM) and "Rooms" with a + (new room).
- Rows: avatar or room tile, name, last-message preview (replaced by "typing" while someone types), time, unread pill, online dot for DMs, a muted icon when muted.
- Row menu: mark as read / unread, mute / unmute.

**Rooms**
- Two types only: **Public** and **Private**. No Hidden, no paid.
- Private: every team member sees the room and its description in the list, but not the messages. They see a join screen with "Request to join" (optional note), then "Request pending" with Withdraw.
- Join requests show **inside the room** to its admins (a strip or panel with Accept and Decline). Accepting adds the member.
- The room owner is admin by default and can make other members admin (and remove admin). Admins can edit the room, add and remove members, and handle requests.
- Create room: type (Public / Private), icon, name, topic, then an "add people" step.
- Room settings: General (icon, name, description, type), Members (add people), Danger (archive, typed confirmation).
- Members tab in the right pane: roster with online dot and role; admins get Remove and Make admin.
- Leave room (confirm). Public rooms can be rejoined; private ones need a new request.

**Direct messages**
- 1:1. New DM: search a person, then Message. Block and unblock.

**Messages**
- Day dividers, unread divider, grouping of consecutive messages from one sender, typing indicator, jump to latest, retry a failed send, link previews.
- Reactions with a "who reacted" list. Threads in the right pane with follow / unfollow.
- Edit and delete your own messages ("edited" mark). Pin, save.
- **Forward** a message to another room or DM (picker, optional note; the forwarded message shows where it came from).
- **Read receipts**: in a DM, "Seen" on your last read message; in a room, "Seen by N" with a list.
- **Mute** a conversation (from the row menu and the header); muted conversations show no unread pill.
- Keep from the current Team chat: card, request and contact references with previews; "Turn into task"; "Link to card, request or contact"; bot messages (GitHub and the like); search inside one conversation.

**Composer**
- Bold, italic, inline code, code block, bullet and numbered lists; a real mention picker (rooms only); emoji picker; attachments (file, image, video) with drag and drop and paste; voice message (record, stop, preview, send; simulated); polls in rooms; per-conversation drafts; schedule message (with edit, send now, cancel). Enter sends, Shift+Enter makes a new line.

**Remove**
- The two-way sync between a room and a Slack channel: the "Synced with Slack #eng" chip, the sync block in details, and "via Slack" on messages.

**Not in scope**
- Paid rooms, level badges, the join-request attempt limit, bans with durations, reaction confetti, rooms open on a schedule, group DMs, calls.

---

## Part C — Social comments (stays its own page)

Owner files: `src/pages/inbox/commentsView.jsx`, `src/pages/inbox/commentsData.js`, and new files named `src/pages/inbox/comments*.jsx|js|css`. Put new styles in `src/pages/inbox/comments.css` (do not edit `inbox.css` or `inbox-extra.css`). You may import from other inbox files but not edit them.

Keep everything the page does today (views, like, hide, delete, public and private reply, notes, assign, the link to the inbox conversation).

**Add (each is confirmed in another product)**
- Bulk actions: select several comments, then assign, label, mark done, hide or delete (Agorapulse, Sprout Social).
- Labels on a comment (complaint, lead, question…), with a label filter (Agorapulse).
- Moderation rules that can be edited in place: conditions by keyword, link, emoji or mention; actions hide, label, assign, or turn into a request (Agorapulse automated moderation; Freshdesk and Zoho Desk for the request action).
- Collision alert: show when a teammate is viewing or replying to the same comment (Sprout Social).
- Follow up and Spam states next to Done (Meta Business Suite).
- Sentiment: flag negative comments and filter by them (Sprout Social). `commentsData.js` already marks one comment `negative: true`.
- Filters: by post or ad, by assignee, and unread.
- Saved replies with `!`, reusing `savedRepliesStore` from `src/data/savedReplies.js`.
- A post view: every comment on one post together, reply to each in place (Agorapulse "Profile Posts").
- Author panel: the author's earlier comments and conversations, and team notes about them (Agorapulse user profile).
- "Create request" from a comment, by hand (Zoho Desk, Freshdesk). Use `addRequest` from `src/pages/tickets/store` (see how `src/pages/inbox/Conversation.jsx` calls it).
- More networks: YouTube and LinkedIn comments (mock posts and comments, icons, filter). Not TikTok.

**Not in scope**
- Turning a comment into a card. Moving comments into the conversation list.

---

## Part D — Slack and Discord

Owner files: `src/pages/integrations/*`, `src/pages/settings/channels.jsx`, `src/pages/inbox/threadChannels.jsx`, `src/pages/inbox/data.js`, `src/pages/incidents/*`, `src/pages/tickets/RequestDetail.jsx`. Do not edit other inbox files; if one needs a small change for Discord to render, say so in your report.

**Slack (each is confirmed in another product)**
- Answer customers from Slack, like Crisp: a setting that sends each conversation to a chosen Slack channel as a thread, where a reply in the thread goes to the customer, with actions resolve, add note and block. Show it in the Slack manage drawer (channel picker, which products or inboxes, on/off) with a small preview of what the thread looks like.
- "Create card" and "Create request" from Slack's message menu, and an emoji reaction that does the same (Trello, Zendesk): shown as options in the Slack manage drawer.
- Link previews for card and request links pasted in Slack (Trello): a toggle with a preview.
- Slash commands to create a card and to link a channel to a board (Trello): a short reference in the drawer.
- Each person links their own Slack account, so replies carry their name and photo (Trello, Crisp): a "Your Slack account" row with Link / Unlink.
- A clear "the EzyDesk app is not in this channel" state for private channels, with how to fix it (Trello, Zendesk).
- A Slack thread opened from a request, with its replies shown inside the request (Zendesk side conversations): add to `RequestDetail.jsx`.
- Incidents: keep "opens a Slack channel per incident" (Rootly, PagerDuty, incident.io) and add that the responders are invited to it automatically.
- Update the Slack app's description so it no longer promises a sync between Team chat rooms and Slack channels.

**Discord (each is confirmed in another product)**
- Discord as a support channel (Pylon, Thena, Atlas): each post in a chosen forum channel becomes a conversation, and a reply from EzyDesk appears in the same Discord thread; in normal channels a ticket emoji on a message opens a conversation. Add a `discord` channel to `threadChannels.jsx` (definition, glyph, formatting: `convert`), a Discord card in Settings › Channels, and one or two mock Discord conversations in `inbox/data.js` (follow the existing thread shape exactly; `channel: 'discord'`).
- Alerts to a chosen Discord channel from automations stay.
- Incidents on Discord: alerts posted to one chosen channel, with a thread per incident as an option. Remove any wording that promises a Discord channel per incident.
- Keep the existing "bot lost access to the channel" failure.

**Not in scope**
- Two-way sync between Team chat rooms and Slack or Discord channels.
