# Conversations: update plan

Status: **all five steps built and checked in the browser. Not committed or pushed yet.** This file is the full brief for the work. It can be handed to a new chat as is.

Repo: `arif-appifylab/ezydesk-ui`, branch `main`. When the work is done, build, check in the browser, commit and push to `main`.

---

## 1. Context for whoever builds this

EzyDesk is a clickable dummy UI (Vite + React 19, mock data, local state, no backend). This plan covers the **Conversations** feature of the dashboard app (`index.html`).

**Ground rules**

- Follow **Crisp's** UX for conversations. Where Crisp has no answer, look at Help Scout, Intercom, REVE Chat or HubSpot. Do not invent features that are not in this plan.
- Follow `DESIGN.md` and `src/styles/ezydesk.css` (`.vela-*`, `.ez-*` classes and tokens). Key rules: no counts on tabs (sidebar unread counts only), one primary button per area, no gradients, no coloured left borders, sentence case, lucide icons with `strokeWidth` 1.8.
- Do not overdo it. Each item below is the whole scope for that item.
- Everything is mock: timers can fake the customer's side (see how payment links do it in `Conversation.jsx`).
- Run with `npm run dev` (port 5180 in this setup). Check with `npx vite build` before committing.

**Where the code is**

| Area | File |
|---|---|
| List, views, filters, thread state | `src/pages/inbox/index.jsx` |
| View dropdown | `src/pages/inbox/ViewMenu.jsx` |
| Header, thread, chat box, modals | `src/pages/inbox/Conversation.jsx` |
| Message parts, schedule and template modals | `src/pages/inbox/threadParts.jsx` |
| Right panel | `src/pages/inbox/ContactPanel.jsx`, `ContactExtras.jsx` |
| Live visitors | `src/pages/inbox/Visitors.jsx`, `visitorsData.js` |
| Social comments | `src/pages/inbox/commentsView.jsx` |
| Mock threads, slash commands, view filter | `src/pages/inbox/data.js` (`threadsForView`, `SLASH`) |
| Sidebar menu | `src/menu.js`, `src/nav.js` |
| Tasks (shared store, form, panel) | `src/data/tasks.js`, `src/pages/home/TaskForm.jsx`, `TaskPanel.jsx` |
| Reminders page (to be removed) | `src/pages/home/Reminders.jsx` |
| Teams, people | `src/data/mock.js`, `src/pages/settings/catalog.js` |
| Operators on shift | `src/pages/team/OnNow.jsx` |
| Messaging settings | `src/pages/settings/messaging.jsx` |

---

## 2. Conversation list and views

| # | Item | Details |
|---|---|---|
| L1 | New view order | All, Mine, Backlog, Unassigned, Team, Mentions, Scheduled, My shift, Following, Snoozed, Resolved. |
| L2 | **All** view | Every open conversation: mine, unassigned and other people's. Has an Assignee filter (Me, Unassigned, a person, a team). |
| L3 | **Team** view fix | Shows other people's conversations only. Today it also includes mine. |
| L4 | **Mentions** view | Conversations where someone @mentioned me in a note. |
| L5 | **Scheduled** view | Conversations with a scheduled message waiting to send. |
| L6 | View dropdown clean-up | Conversation views and products only. Remove the Requests and Request setup groups from this dropdown; Requests keep their own menu. |
| L7 | Live visitors in the sidebar | Its own item under Conversations in the sidebar. Remove it from the dropdown. |
| L8 | Quick tabs | All, Unread, Unresolved at the top of the list (no counts). |
| L9 | Display menu | In the list header. On/off switches for product, SLA, VIP, tags, channel and message preview. Saved per person. |
| L10 | Assignee avatar on rows | Small avatar of the assigned operator on each row. |
| L11 | Row actions | On hover and right-click: resolve, mark unread, assign, block. |
| L12 | Mark as unread | From the row actions and the conversation's More menu. |
| L13 | Search everything | Search covers all conversations and full message text, not only the current view. Results say which view each one is in. |
| L14 | Live unread count | The sidebar count goes down as conversations are read. |
| L15 | SLA badge | Shows each conversation's own time left. Today every badge says "25m". |
| L16 | New conversation | A "New conversation" button in the list header: pick a contact, a channel (chat, email, WhatsApp…), write the first message. Email asks for a subject. |
| L17 | Available operators | A button at the bottom of the list, for example "4 online". Opens a popup above it: each operator's avatar, status (online, away, offline) and number of open chats. Clicking a name shows their conversations or transfers the current one. Reuse the Team › On now data. |
| L18 | Phone layout | At phone width show the list first; tapping opens the conversation full width with a back button. Today the conversation has zero width. |

---

## 3. Conversation header

| # | Item | Details |
|---|---|---|
| H1 | One-row header | Name, status, product, channel and actions on one line, like Crisp. Remove the tag row under the name. |
| H2 | Status menu | Open, Pending, Resolved. Today Pending cannot be set. |
| H3 | Resolve options | "Resolve" (sends the CSAT survey) and "Resolve without survey". |
| H4 | Assign to a team | The assign menu lists teams as well as people (Support, Sales, Finance…), plus round-robin. |
| H5 | Custom snooze | Keep the quick options and add "Pick date and time". |
| H6 | Remind me | Button in the header. Picking a time creates a task linked to the conversation, with a reminder time. See section 8. |
| H7 | Meeting | Button in the header with two options. **Start now:** sends a meeting card into the thread with a Join button; the card shows Live, then Ended with the duration. **Schedule:** pick date and time; sends an invite card and adds the meeting to the calendar. |
| H8 | Request feedback | In the More menu. Sends a rating card (1–5) into the thread. The customer's answer shows in the thread and counts toward CSAT. |
| H9 | Magic browse | Co-browsing like Crisp, for website chats with an active visitor. Asks the visitor's permission ("Waiting for the visitor to accept"), then opens a viewer with the visitor's page and cursor, and Stop. Start and end are logged in the thread. |
| H10 | Send transcript | In the More menu. Emails the conversation to the customer; asks for the address if there is none. |
| H11 | Create request and Create card | Both stay, as two separate actions, each with a real form. The Backlog banner gets both buttons; today its "Create card" opens the request form. |
| H12 | Report bug | Opens a real form (title, steps, severity, attach recording) instead of only writing a line. |
| H13 | Block | Asks to confirm first, shows a "Blocked" state on the conversation, and offers Unblock. |
| H14 | "Lena is replying…" | Show when another operator is typing in the same conversation, next to "is viewing". |

---

## 4. Thread (messages)

| # | Item | Details |
|---|---|---|
| T1 | Day dividers | Today, Yesterday, 14 Nov between messages. |
| T2 | Message status | Sent, delivered and read ticks on the operator's messages. |
| T3 | Edit and delete | For the operator's own sent messages and notes. Edited messages are marked "Edited". |
| T4 | Message actions | Copy, quote-reply, create task from message, translate, split. Today there is only Split. |
| T5 | Attachments | Files and images show inside the message, with a preview for images. |
| T6 | Voice messages | Show as an audio player (see C7). |
| T7 | Booking slots card | Fake the customer picking a slot after a few seconds, the way payment links do; the card then shows the booked time. Add Cancel. |

---

## 5. Chat box

| # | Item | Details |
|---|---|---|
| C1 | Size | Starts at 2 lines, grows to 10, then the height stays fixed and it scrolls. |
| C2 | Rich text, on by default | Bold, italic, link, bullet and numbered lists, quote, code. On WhatsApp, Telegram and similar, convert to the channel's own formatting or strip it. |
| C3 | Emoji picker | Button in the toolbar. |
| C4 | Real attachments | File picker, drag and drop, paste. Files are sent with the message. Today the paperclip adds a fake file that is lost on send. |
| C5 | Keep drafts | One draft per conversation. Switching conversations and coming back keeps the text. |
| C6 | Snippets button | Inserts at the cursor and keeps what is typed. Today it replaces the draft with "/". |
| C7 | Voice message | Mic button: record with a timer and Stop, play back, then Send or Delete. Hidden on email and SMS. |
| C8 | Typing shortcuts | `@` switches to Note and opens the people list. `!` opens saved replies (Crisp's shortcuts): search by name, Enter inserts. `/` keeps the commands. The menus support arrow keys. Saved replies are managed in Settings. |
| C9 | Knowledge base picker | The article button opens a search with a product filter and a preview. The chosen article is sent as an article card. |
| C10 | Booking link | No longer sends straight away. Opens a picker (meeting type, which slots to offer), shows a preview, then Send. |
| C11 | Note mode | Hide customer-facing buttons (booking, payment, product card, templates) while writing a note. |
| C12 | Email subject | An editable Subject field when replying by email, filled in as "Re: …". |
| C13 | Email CC, BCC and From | CC and BCC fields, and a choice of From address when the product has more than one mailbox. |
| C14 | Send by email confirmation | Enter keeps sending everywhere. When the message will go out **by email** (an email conversation, or a chat visitor who is offline), show a confirmation popup first, like Crisp: who it goes to, the subject, and Send or Cancel. |
| C15 | Scheduled messages | Full flow works: schedule, see it in the thread, Edit, Cancel, Send now, and it appears in the Scheduled view. Past times are blocked. |
| C16 | /create-task | Opens the real task form, linked to the conversation. Today it only writes a line. |
| C17 | Copilot "Share" | Puts the article in the chat box instead of sending it at once. |

---

## 6. Translation (like Crisp)

| # | Item | Details |
|---|---|---|
| X1 | Translate what is on screen | Messages are translated as they appear on screen; more are translated as you scroll up. Never the whole thread in one go. |
| X2 | Translate all | An option in the More menu to translate the whole conversation. |
| X3 | Show original | On every translated message. |
| X4 | Translate before sending | In the chat box, so the reply goes out in the customer's language. |
| X5 | Settings › Messaging | A platform default language, and "Auto-translate new conversations". The switch only affects chats started after it is turned on. |
| X6 | Remove | The current "Auto-translated from…" banner. |

---

## 7. Right panel

| # | Item | Details |
|---|---|---|
| R1 | Tags section | Add and remove conversation tags here. They move here from the header. |
| R2 | Edit name, email, phone | A pencil on the contact, for visitors and contacts. Logged in the thread ("Name changed by Rafi"). |
| R3 | Customize panel | Drag sections to reorder them. A "Customize" menu has a switch per section to hide or show it. Saved per person. |
| R4 | Integration sections | Trello, Jira, Shopify, Stripe and HubSpot each show as their own section, only when connected on the Integrations page. They can be hidden and reordered like the rest. |
| R5 | Contact notes | A private notepad about the contact, like Crisp's. It stays across conversations. |
| R6 | Past conversations | Clicking a row opens that conversation. |
| R7 | Link existing | In "Linked": link an existing request or card, and unlink. |
| R8 | Linked meetings | Open the meeting itself (`/calendar/week?event=<id>`), not the calendar week. |
| R9 | Convert to paid | Asks to confirm first. |

**Not decided yet:** the "Thread" section repeats the product and assignee from the header. Leave it as it is until the owner decides.

---

## 8. Reminders become tasks

- Remove the separate Reminders page and its menu item. The old route opens My work.
- A reminder is a task with a reminder time. "Remind me" on a conversation (H6) creates a task linked to that conversation.
- "For others" is assigning the task to someone, which the task form already does.
- Snooze stays as it is; it is a conversation state, not a reminder.

---

## 9. Live visitors and social comments

| # | Item | Details |
|---|---|---|
| V1 | Start chat | Creates a real conversation in the inbox (Mine) and links to it. Today it only marks the visitor "Invited". |
| V2 | Edit name and email | Same pencil as R2, on the visitor detail. |
| V3 | Magic browse | Same viewer as H9, replacing the small co-browse box. |
| S1 | Social comments | Add assign and internal note. "Continues in the inbox" becomes a link to that conversation. |

---

## 10. Build order

1. **List and views:** L1–L18. *Built, checked in the browser, not committed yet.*
2. **Header, reminders merge, right panel:** H1–H6, H10–H14, R1–R9, section 8. *Built, checked in the browser, not committed yet.*
3. **Chat box and thread:** C1–C17, T1–T7. *Built, checked in the browser, not committed yet.*
4. **Translation:** X1–X6. *Built, checked in the browser, not committed yet.*
5. **Meeting, feedback, Magic browse, visitors, comments:** H7–H9, V1–V3, S1. *Built, checked in the browser, not committed yet.*

After each step: `npx vite build`, then check the flows in the browser as an operator. When all five are done, commit and push to `main`.

---

## 11. Assumptions to confirm with the owner

- **Saved replies open with `!`**, as in Crisp. Change the key if the owner prefers another.
- **"Conversation row will be one"** was read as the header on one line (H1).
- **Rating card** (H8) uses a 1–5 scale, matching the existing CSAT.
