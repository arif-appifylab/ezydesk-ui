# EzyDesk audit: Requests, Help center, Client portal, Chat widget

Read-only audit; no product files changed.

ROOT = `/Users/appifylab/Library/Application Support/Claude/scratch-workspaces/654e0d3a-bb9d-470c-8e15-1fc228cb40fa/982702e5-d210-4392-b9a2-e3071480dd5c/scratch-2026-11-18-4af307/ezydesk-ui`

All paths below are relative to ROOT. Verdicts: **R** = Realistic, **U** = Unrealistic, **?** = Unclear. "(memory)" = judged from my own product knowledge, not confirmed by a search in this run.

## A. Feature inventory and realism

### A1. Requests list (`src/pages/tickets/RequestList.jsx`, `data.js`, `store.js`)

- Six views (All open, My requests, Unassigned, SLA breached, Pending customer, Resolved) switched from a header menu. R (Zendesk views).
- KPI row on All open only (Open 42, SLA at risk 5, Avg first reply, CSAT). R as a feature; U as data: the list holds 18 open rows, footer says "18 of 42" and both page arrows are permanently disabled.
- Search (ID, subject, contact, company), product filter, priority filter, Reset. R.
- Columns: request, contact (+VIP chip), product, priority, status, SLA countdown, linked card + column, assignee. R (linked-issue column is like the Zendesk-Jira sidebar status).
- Row select and bulk bar: Assign (works), Resolve (works), Apply macro (toast only, nothing changes), Merge (toast only, nothing changes). Feature R (Zendesk bulk editor has "Apply macro"); behaviour is a stub.
- New request dialog: contact (existing CRM customers only), subject, product, priority, assignee incl. "Auto (on shift)", description, template. R. Defects: description is discarded; "Auto" always means Rafi Hasan; no way to enter a new contact.
- Deep link `?id=` / `?request=` opens the request in any view; unknown id gives a toast. R.
- In-memory store shared with the inbox for the session. R.

### A2. Request detail sheet (`src/pages/tickets/RequestDetail.jsx`)

- Conversation with customer/agent bubbles, system events, grouped amber internal notes, attachments. R.
- Composer: Reply / Note tabs, CC/BCC, fake attach, insert macro, Draft with AI (one fixed sentence), "Send / Send and set Pending / Send and resolve". R (Zendesk "Submit as").
- Macro menu (header and composer): only inserts the reply text. ? : the Macros page says "one click to reply and update a request" but status, tag, priority and card actions are never applied. `{{amount}}` is always "$249.00" (wrong for #1042, a $40 refund); `{{request.id}}` and `{{agent.name}}` are never replaced.
- Merge: lists the same contact's other open requests, closes the chosen one, adds an event. R (Zendesk/Freshdesk merge).
- Split: last customer message becomes a new request. R (Freshdesk split, memory).
- Resolve / Reopen; status, priority, assignee selects. R. Category, product, tags are read-only (U for a ticketing tool: no way to tag or recategorise).
- SLA block: first reply, next reply, resolution bars, policy name linking to SLA policies, "Paused while waiting on the customer", breach escalation line. R (Zendesk SLA metrics). U details: "Next reply 3h 50m" already counts on requests that have had no first reply; #1040 is 1h 12m past target yet still assigned to Rafi although the policy says "30m after breach, reassign"; "Escalated to Rafi Hasan (Support lead)" escalates to the assignee himself; requests for Acme Store show policy "Client – Acme Store", which does not exist on the SLA page.
- Contact block with CRM link, open-request count. R.
- Linked card (or "Create linked card"), chat thread link, incident link (tag INC-263), Start meeting. R (Zendesk-Jira link, problem/incident). "From card comment · visible to customer" bubbles: ? (Zendesk-Jira syncs comments as internal notes by default, memory). The same canned "Fix is ready and in review" comment is injected into every card-linked request, even ones whose card is in "New" (#1035, #1040). U data.
- Slack thread from the request (channel picker, simulated replies, team-only). R (Zendesk side conversations, Slack channel).
- CSAT Good/Bad with comment on resolved requests. R.
- Extra facts "Plan: Growth · monthly" on every Acme Pay request and "Browser: Safari 17.4 · macOS" on every Bug. U data (the same value for all).
- New requests with an assignee instantly show an agent reply "Hi X, thanks for the details…" that nobody sent. U.

### A3. Forms (`src/pages/tickets/Setup.jsx`, Forms)

- Form list with Draft/Live, submission count, what it creates (Request / Request + card / Card on Triage). R (Zendesk ticket forms, JSM request types).
- Field list with type, required, dropdown options, conditional "Shown when…". R (Zendesk conditional ticket fields).
- "When submitted": creates, product, default priority, assignee/round robin, email submitter, "Ask AI to set category", availability on Client portal / Chat widget / Public link. R (AI categorisation = Zendesk intelligent triage, memory).
- Copy link, Publish/Save. R.
- Builder is mostly a stub: fields can only be added (as "Question N", short text) or removed; label, type, required, order, form name cannot be edited; "Add condition" picks the target field itself.

### A4. SLA policies (`Setup.jsx`, Sla)

- Ordered policies, first match wins; conditions by tag/product/priority; business vs calendar hours; per-priority targets for first reply / next reply / resolution. R (Zendesk).
- Pause while pending customer. R (Zendesk requester wait time pauses in Pending).
- "Pause when no shift is covering". ? : equivalent to a business-hours schedule, but tied to the shift roster; not found as such in any product.
- Warn before breach at 75/80/90%, three-step escalation. R (Freshdesk SLA reminders/escalations, memory; my search did not return the Freshdesk page).
- "Open requests" per policy: 31 + 64 + 88 + 40 = 223 while the workspace has 42 open. U data.

### A5. Macros (`Setup.jsx`, Macros)

- List with actions, category, availability (Everyone / Support team / Only me), 30-day usage, updated. R (Zendesk shared/personal macros).
- Edit drawer, create dialog, duplicate, search, All/Shared/Personal filter, placeholders. R.
- Action "Create linked card on Web App board". ? (Zendesk macros cannot create Jira issues natively, memory).
- "Add action" appends the next item from a fixed list; you cannot choose the action. No delete.

### A6. Help center admin (`src/pages/kb/`)

- Articles table: tabs All / Published / Drafts / Needs review, search, product filter, views, helpful %, languages, updated. R (Zendesk Guide, Help Scout Docs ratings).
- Editor sheet: title, body, formatting toolbar, Draft with AI ("based on 9 chat answers"), language switch, Save draft / Publish. R (Intercom/Zendesk AI drafting, memory).
- Settings: category, product, "Shown in" Public help center / Chat widget / Client portal / AI agent answers, owner, URL. R (Intercom audiences and Fin availability, memory).
- Versions with Restore. R (Document360/Zendesk revisions, memory). Same four version notes for every article. U data.
- Ratings tab: helpful %, up/down counts, recent feedback comments. R (Document360 dislike reasons). Same three comments for every article. U data.
- Categories per product with own URL path, "Clients only" flag, new category dialog. R (Zendesk multi-brand help centers and user segments, memory).
- Gaps from chat: unanswered questions with chat counts, trend, source threads, closest article; Dismiss, Add to article, Draft article with AI. R (Intercom Fin content-gap suggestions; Zendesk Content Cues did this but a search result says it was retired in May 2025).
- Languages: coverage per language, outdated count, share of views, "Translations to update" with AI update, Add language, browser-language detection. R (Zendesk Guide outdated-translation flag).
- Data contradictions (U): categories total 83 articles, Languages says 64 English articles, the Articles table has 10; Languages table says 9 outdated translations, the list shows 4 (none for Spanish though the table says 5); Acme Store has 19 articles in Categories but the Articles and Gaps product filters offer only CRM and Pay.

### A7. Client portal admin (`src/pages/portal-admin/index.jsx`)

- Client access: people table (role Admin/Member, status Active/Invited/Disabled, last sign-in), row menu (resend invite, send sign-in link, remove/restore access), companies tab, Invite client from CRM contacts. R (Zendesk/Freshdesk end users and organisations).
- Sign-in settings: magic link, email + password, 2FA for company admins, session length. R.
- Who gets access: on deal won, contacts tagged Client, company admins can invite teammates, allowed domains. ? for "on deal won" (not found in a helpdesk; plausible as automation). Rest R (JSM lets customers add participants / share with organisation).
- What clients see: section toggles (Requests, Project progress, Appointments & recordings, Help center, Changelog, Notifications) with sub-options, mini preview, per-company overrides. R as a concept (JSM portal, monday/Wrike guest views for the project part). ? for recordings with AI summary inside a support portal (not searched).
- Branding: logo, portal name, welcome text, 3 preset colours, custom domain, from-address, hide "Powered by", preview. R.
- Contradictions (U): "Hide Powered by EzyDesk" is on, the portal footer and sign-in show "Powered by EzyDesk"; "Email and password" is on, the portal only offers a magic link and says "No password needed"; the branding preview shows a home page ("Welcome back, Marco", open requests 3, next meeting 15:00 CET) but the portal has no home page (index redirects to Requests), Marco has 5 open requests, and the meeting is 11:00 CET; the visibility preview says "7 of 10 done 70%", the portal says 3 of 8 (38%); preview status labels "In review" / "Waiting on you" are not the portal's labels ("In progress" / "Awaiting your reply").

### A8. Client portal app (`src/apps/portal/Portal.jsx`, `data.js`; `src/pages/portal/index.jsx` only redirects to `portal.html`)

- Magic-link sign-in with a simulated email, resend, change email. R.
- Header: 5 nav items, theme toggle, notifications (unread dot, mark all read, deep links), account menu, mobile burger. R.
- Requests: Open / Resolved / All tabs (URL param), "waiting for your reply" callout, table (phone list variant), New request (product, subject, description, priority). R (Zendesk "My activities").
- Request detail: thread, system events, reply with attachment, Mark as resolved (confirm), Reopen within 7 days, details card. R (Zendesk "mark as solved", memory).
- "Linked work" stepper (Planned → In progress → In review → Done) and link to the board. ? : not found in Zendesk/Freshdesk/JSM portals; plausible only for agency-style portals.
- Project progress: milestones, read-only 4-column board, links from cards to requests. R for agency/PM portals (monday, Wrike read-only guests); ? inside a helpdesk portal.
- Meetings: upcoming with Reschedule (slot picker), Cancel (reason), Join (opens meeting room as guest); past meetings with recording, AI summary, action items, transcript; Book a meeting. R for scheduling (Calendly-style, memory); recordings ? as above. The player is a static box.
- Help center: search, category filter, popular articles, article page with helpful vote, "Still need help → New request" prefilled, related articles, empty search → "Open a request" prefilled. R (Zendesk/Help Scout).
- Changelog: type tabs, scheduled future release, link to the customer's own request, email subscribe. R (Intercom News / changelog tools, memory).
- Account: profile, time zone, email notification toggles, theme, people with access + invite, sign out / sign out of all devices. R.
- Data issues (U): request IDs are max of Marco's + 1, so a new portal request is #1048 while the desk is already at #1052; every request shows Requester "Marco Rossi" although the list is "you and your team"; article meta is "Updated 2 weeks ago · Acme CRM" on every article including Billing; category counts (8, 12, 9, 6, 5, 10) against 5 articles; portal categories differ from the admin categories; roles in the portal (Admin / Can view and create requests / View only) differ from the admin's (Admin / Member); Luca Ferri is "Invited" in admin but listed with access in the portal.

### A9. Chat widget preview (`src/pages/widget/`)

- Preview bar: demo site SaaS / Ecommerce, toggles Banner, Product tour or Abandoned cart, NPS survey. Prototype control, R.
- Launcher with unread badge, messenger with Home / Messages / Help tabs. R (Intercom Messenger).
- Home: greeting by name, team avatars, recent message, "Send us a message · typically reply in 3 minutes", article search and top articles, booked-demo card, "Continue on another channel" (WhatsApp, Messenger, Instagram, email), announcement. R (Intercom reply-time expectations, Messenger → WhatsApp switch).
- Conversation: date dividers, AI answer with article card and source line, agent messages, inline booking slot picker → booked card with Join/Reschedule, request status events ("Request #1052 created", "status changed"), typing indicator, quick replies, attachment. R (ticket updates in chat = Intercom tickets).
- Product picker before a new conversation. R (matches Settings → Products "Visitor picks").
- Help tab: search, articles grouped by product, article view with helpful vote. R.
- Site banner, 2-step product tour, NPS survey with follow-up question. R (Intercom banners, tours, surveys, memory).
- Store: order status card, Track my order (email + order number, timeline, carrier link), Return or exchange form (order → item → refund/exchange → reason), product cards with Add to cart, cart card with checkout, abandoned-cart nudge from an agent, rule-based bot with hand-off. R (Gorgias order management in chat: track, return, cancel, report issue; Tidio abandoned-cart triggers).
- U / contradictory: Track my order asks for email + order number yet also lists "Your recent orders" for the same shopper (either identified or not); every return gets reference "R-2043"; returns use an "R-" number while the desk treats returns as normal requests (#1019); reasons "Too small / Too big" for card readers; exchanging a Charging dock or Protective case is impossible (no options, button stays disabled, no message); Reader Mini can be exchanged for the colour it already is; quick reply "Track another order" shows the same order again (regex order in `storeBot`, `store.jsx` lines 33-40); hand-off "Sara will reply shortly" never gets a reply; customer sees internal shift names ("Support · Morning shift"); closed conversation rated "Great" while the desk's CSAT scale is Good/Bad.

## B. Improvements (each shipped by a named product)

### Requests

| # | What to add or change | Where in EzyDesk | Product | Source |
|---|---|---|---|---|
| 1 | Agent collision indicator (who else is viewing/replying) | Request sheet | Freshdesk | [Freshdesk](https://support.freshdesk.com/support/solutions/articles/226438-how-do-you-check-if-an-agent-is-looking-at-the-same-ticket-) |
| 2 | Macros that really apply their actions (status, assignee, add/remove tags, public vs internal comment), and bulk "Apply macro" that does the same | Request sheet, list bulk bar | Zendesk | [Macro actions](https://support.zendesk.com/hc/en-us/articles/4408832783642-Building-macro-action-statements), [Bulk apply](https://www.eesel.ai/blog/zendesk-bulk-apply-macro-to-tickets) |
| 3 | Start "Next reply" only after an unanswered customer comment; offer a choice of resolution metric (requester wait time / agent work time / total) plus periodic update | SLA page, request SLA block | Zendesk | [Defining SLA policies](https://support.zendesk.com/hc/en-us/articles/4408829459866-Defining-SLA-policies) |
| 4 | Business-hours schedules with holidays chosen per SLA policy (replaces the bare "Business hours" label) | SLA page | Zendesk | [Schedules](https://support.zendesk.com/hc/en-us/articles/4408842938522) |
| 5 | Side conversations by email and as child requests, next to the existing Slack thread | Request sheet | Zendesk | [Side conversations](https://support.zendesk.com/hc/en-us/articles/360001263308-Using-side-conversations-in-tickets-Collaboration-add-on-) |
| 6 | Parent/child requests and "linked to a tracker" for many reports of one problem (today only the INC tag does this) | Request sheet, list | Freshdesk | [Parent-child](https://support.freshdesk.com/support/solutions/articles/224359-what-is-parent-child-ticketing), [Linked tickets](https://www.freshworks.com/freshdesk/ticketing/linked-tickets/) |
| 7 | Several forms offered to the customer as a first dropdown, with end-user conditions; the portal "New request" should use the Forms defined in Requests → Forms | Forms, portal New request | Zendesk | [Conditional ticket fields](https://support.zendesk.com/hc/en-us/articles/4408834799770-Creating-conditional-ticket-fields) |
| 8 | Request types grouped for the portal, and an approval step per request type (fits the "Access request" form) | Forms, portal | Jira Service Management | [Portal channels](https://support.atlassian.com/jira-service-management-cloud/docs/customize-the-channels-that-customers-use-to-get-help/), [Approvals](https://support.atlassian.com/jira-service-management-cloud/docs/how-are-approvals-used-in-team-managed-projects/) |

### Client portal

| # | What to add or change | Where in EzyDesk | Product | Source |
|---|---|---|---|---|
| 9 | Tabs "My requests / Requests I'm CC'd on / Organization requests" and a requester column, instead of one mixed list | Portal Requests | Zendesk | [Customer portal](https://support.zendesk.com/hc/en-us/articles/4408846805530-Submitting-and-tracking-requests-in-the-help-center-Customer-Portal) |
| 10 | Satisfaction rating on a resolved request inside the portal, changeable until closed (the desk already shows CSAT) | Portal request detail | Zendesk | [Customer portal](https://support.zendesk.com/hc/en-us/articles/4408846805530-Submitting-and-tracking-requests-in-the-help-center-Customer-Portal) |
| 11 | Request participants: the client adds teammates to one request | Portal request detail | Jira Service Management | [Serving external customers](https://support.atlassian.com/jira-service-management-cloud/docs/best-practices-for-serving-external-customers/) |
| 12 | Suggested articles while typing the subject in "New request" | Portal New request | Freshdesk (and Zendesk) | [Freshdesk](https://support.freshdesk.com/support/solutions/articles/228057-how-to-auto-suggest-solution-articles-when-a-customer-creates-a-ticket-on-our-portal-) |

### Help center

| # | What to add or change | Where in EzyDesk | Product | Source |
|---|---|---|---|---|
| 13 | On a "No" vote, ask for a reason (need more information, inaccurate, hard to understand, broken link, other) and a comment; give admins a feedback inbox with status and assignee | Portal Article, widget ArticleView, KB Ratings tab | Document360 | [Feedback manager](https://docs.document360.com/docs/feedback-manager-overview), [Like/dislike](https://docs.document360.com/docs/liking-or-disliking-an-article-1) |
| 14 | Review reminders per article with a reason and a "Stale" status; gives "Needs review" a real trigger | KB editor, Articles | Document360 | [Review reminders](https://docs.document360.com/docs/review-reminders) |
| 15 | Scheduled publish/unpublish, with a prompt to flag translations | KB editor | Zendesk Guide | [Scheduling articles](https://support.zendesk.com/hc/en-us/articles/4408820403226-Scheduling-articles-for-publishing-and-unpublishing) |
| 16 | Manual "flag translation as outdated" in the editor (today the banner is shown for every non-English tab) | KB editor, Languages | Zendesk Guide | [Translations](https://support.zendesk.com/hc/en-us/articles/4408821505306) |
| 17 | Classify each gap by reason (missing, unclear, duplicated, contradictory content) and send a weekly recommendation digest | Gaps from chat | Intercom Fin | [Fin content suggestions](https://www.intercom.com/help/en/articles/11394959-use-ai-powered-content-suggestions-to-improve-fin) |
| 18 | Self-service mode: hide contact options until the visitor has viewed an article or had a failed search | Widget | Help Scout Beacon | [Docs contact with Beacon](https://docs.helpscout.com/article/1463-manage-docs-contact-with-beacon) |

### Chat widget

| # | What to add or change | Where in EzyDesk | Product | Source |
|---|---|---|---|---|
| 19 | A Tickets space in the messenger listing the customer's requests with status (today only status lines inside one thread) | Widget nav | Intercom | [Tickets space](https://www.intercom.com/help/en/articles/8313203-tickets-space-in-the-messenger) |
| 20 | Office hours and reply-time settings shown in the messenger, including an out-of-office state (Settings already has "Show off-hours message" but the preview cannot show it) | Widget Home, preview toggles | Intercom | [Out of office](https://www.intercom.com/help/en/articles/732390-let-customers-know-you-re-out-of-office) |
| 21 | Pre-chat survey that collects email for unidentified visitors, and an offline message form | Widget new conversation | Tidio | [Tidio features](https://www.tidio.com/features/) |
| 22 | Add "Cancel order" and "Report an issue" beside Track and Return | Store widget | Gorgias | [Order management 101](https://docs.gorgias.com/en-US/order-management-101-81861) |
| 23 | Offer the WhatsApp switch at the start of a new conversation, with a QR code on desktop (today it is a card on Home only) | Widget new conversation | Intercom | [WhatsApp as a channel](https://www.intercom.com/help/en/articles/9881312-using-whatsapp-as-a-channel) |

## C. Connections

### Outgoing from Requests

| Link | Status | Notes |
|---|---|---|
| View menu (`inbox/ViewMenu.jsx` with `section="tickets"`) → `/tickets/<view\|forms\|sla\|macros>` | Works | |
| Detail → linked card: `/projects/<space>?card=<id>` (`tickets/data.js` `cardHref`) | Works for seeded cards | `Space.jsx` line 200 reads `?card=` |
| Detail → "Create linked card" | Broken | The card (WEB-266…) is only written to the request; it is never added to the projects store, so the link opens the board with no card (`Space.jsx` line 267 finds nothing). `RequestDetail.jsx` and `inbox/Conversation.jsx` both start their own counter at 266, so the two can issue the same card ID |
| Detail → chat thread: `/inbox/<view>?thread=<id>` via `inbox/links.js` | Works | `inbox/index.jsx` line 76 reads `thread`/`t`. Only requests with a `thread` field get it: #1042, #1039, #1037, #1036, #1024. Missing on #1052 (Priya Mehta, "via Chat", the conversation shown in the widget; inbox thread t1 is Priya) and on every other "via Chat" request |
| Detail reply placeholder "Also posted in their chat thread" | Broken promise | Nothing is written to the inbox thread store |
| Detail → contact: `/crm/contacts?q=<email>` | Works | `crm/Contacts.jsx` lines 66-68 open the single match |
| Detail → SLA policy name: `/tickets/sla` | Partly | Page opens but always selects "Client – Acme Pay"; no policy parameter |
| Detail → incident: `/incidents/active` | Works as a page link | No incident parameter (only shown for tag INC-263). Incident page says 12 linked requests; 2 carry the tag |
| Detail → Start meeting: `/meeting/room` | Works | Carries no request or contact context |
| Detail → Slack thread | Works inside the session | Uses integrations store (connected state, linked account, channel list) |
| Macros page ↔ request detail / list | Broken | Detail and list read the static `MACROS` constant; macros created or edited on the Macros page never appear in the Macro menus |
| Forms ↔ portal / widget / automations | Missing | Portal "New request" is a fixed 4-field dialog; the widget has no form; automation runs name a "Developer support form" that is not in Forms |
| SLA page ↔ Settings | Missing | Settings → Identity tags has its own "SLA policy" select with other names (Default, Priority (1h), Standard (8h)); no link to shifts/business hours |
| Requests → Reports | Missing | No link from the KPI row to `/reports/requests` |

### Incoming to Requests (targets verified in `RequestList.jsx` lines 41-43)

| Link | Status | Notes |
|---|---|---|
| Inbox: system-event links, contact panel linked requests, social comments "Open request" → `/tickets/<all-open\|resolved>?id=` | Works | |
| Inbox "Create request" in a conversation | Works | Calls `addRequest` with thread id; appears with a New chip and a chat-thread link |
| Inbox contact panel and CRM contact page request lists | Broken (state not shared) | They read the static `REQUESTS` array, not the store: requests created in the session do not show there |
| Home tasks, global search, notifications, calendar, Team chat, Docs, Goals, Incidents, Automations run history, AI action log, Reports | Works | All use `?id=` or `?request=`. Label mismatches: search and notification call #1042 "Proration applied twice on plan change" (request subject is "November invoice $40 too high after plan change"); a task calls #1036 "EUR payout delay" (request is "Webhook retries returning 502"); automation run "Bug report from John Carter" points at #1035, which is an Email/Billing request |
| Board card → request | Works for seeded links | |
| Board card "Create request" (`projects/CardDrawer.jsx` line 431) | Broken | Invents "#1043" without calling `addRequest` and navigates to `/tickets/all-open` |
| Reports overview → `/tickets/sla-breached` | Works | |

### Help center

| Link | Status | Notes |
|---|---|---|
| "View help center" → `portal.html#/help` (`crm/flash.jsx` `openPortal`) | Works | It opens the signed-in client portal; there is no public help.acme.com preview (Missing) |
| Gaps → source chats: `/inbox/<product>?thread=` via `crm/links.js` | Works for named customers | "Visitor · Berlin" style entries are plain text |
| Gaps "Draft article" → Articles | Works across navigation | Pushes into the `ARTICLES` array; title/body/category edits in the dialog are ignored |
| Gaps "Add to article", Languages "Update" | Toast only | |
| Gaps "Updated by the KB gap writer agent" | Missing | Plain text; the agent exists in `src/pages/ai/data.js` line 73; no link to `/ai/agents` |
| Publishing an article ("live in the help center, widget and portal") | Broken | Four unrelated article sets: `kb/data.js` `ARTICLES`, `inbox/data.js` `KB_LIBRARY` (used by the inbox "Share help article" picker and `/kb` command), `widget/data.js` `ARTICLES`, `apps/portal/data.js` `KB`. Nothing published in the help center reaches chat, widget or portal; "Shown in" switches have no effect |
| Incoming: global search "How to reset your password" → `/kb/articles`; Reports → Topics "Setting up SAML SSO" → `/kb/articles`; Docs "Publish a copy to the knowledge base" → `/kb/articles` | Broken / partial | No such article for the search hit; Docs adds no article; Articles reads no URL parameter, so nothing can deep-link to an article |
| Home task → `/kb/gaps` | Works | |

### Client portal admin

| Link | Status | Notes |
|---|---|---|
| Client name → `/crm/contacts?id=` | Works | |
| Companies tab → CRM company | Missing | |
| Invite client picks from `crm/data.js` `CONTACTS` | Works | |
| "Preview as client" / "Open the portal" → `portal.html` in a new tab | Works; settings Broken | None of the visibility toggles, per-company settings, sign-in settings or branding (name, colour, welcome text, hide "Powered by") reach the portal app |
| Settings → Branding "Customer-facing theme" for widget/portal/booking | Missing | Separate setting; no link either way |

### Client portal app

| Link | Status | Notes |
|---|---|---|
| `/portal/home` (workspace menu "Open as a customer") → `portal.html` | Works, inconsistent | Replaces the tab, while `openPortal()` elsewhere opens a new tab; the portal has no way back to the dashboard |
| Requests derived from the desk's static `REQUESTS` filtered to marco@rossilabs.it (`apps/portal/data.js` lines 26-31) | Seed consistent; live link Missing | Ids, subjects, status, card stage match. A portal reply/new request/resolve never reaches the desk, and desk changes never reach the portal (separate page, static import, not the store) |
| Book a meeting / Book a call → `index.html#/booking/demo?from=portal` | Works | `booking/index.jsx` line 48 |
| Join → `#/meeting/room?as=guest&m=checkin\|training` | Works | `meeting/index.jsx` lines 52-53; both keys exist; the meeting page links back to `portal.html#/meetings` |
| Changelog "your request #1041", board card "Linked to #1047", notifications → `/requests/:id` | Works | |
| Project board ↔ Boards | Missing | Portal cards are a separate hand-written list with different titles from `projects/data.js` |
| Help article / empty search → `/requests?new=1&subject=…` | Works | |

### Chat widget

| Link | Status | Notes |
|---|---|---|
| Widget ↔ inbox | Missing | Messages typed in the preview never appear in Conversations; the widget's Priya thread and request #1052 exist in the desk only as seed data |
| "Join meeting" → `#/meeting/room?as=guest&when=…` | Works | |
| "Reschedule" → `#/booking/demo` | Works as a page | Carries no booking, and shows the dashboard preview bar (no `from`/`as` parameter) |
| Return request → Requests | Missing | No request is created; own "R-2043" number |
| Help tab ↔ help center | Missing | Own article list |
| Settings → Products (widget key, look, greeting, product-picker question), Settings → Channels, Settings → Messages and triggers (banners, tours, NPS) | Missing | None link to `/widget/chat` and the preview ignores them. The only entry is the workspace menu (`src/menu.js` `CUSTOMER_VIEWS`) |
| Banner link "View status", channel "Open", "Track on DHL", "Go to checkout" | Toast only | Acceptable as external links; "View status" could go to the `/incidents` status page |

## D. UX issues

### Requests list and detail

- Footer "Showing 18 of 42" with both page arrows disabled; totals never change after resolving or creating (`data.js` `VIEWS` totals are constants).
- View menu button and page title show the same label twice ("All open" / "All open"): DESIGN hard rule 3.
- Toolbar has no Filter button, active-filter tags or Export, and bulk actions sit in the toolbar, not the footer: differs from DESIGN "Tables".
- Rows are `<tr onClick>` with no keyboard access (same in kb Articles and portal Requests): DESIGN accessibility rule. No row "more" menu.
- Created/updated times are in the data but shown nowhere in the list; no sorting.
- New request: description typed by the agent is thrown away (`create()` never passes `f.body`); the thread then shows invented customer text.
- Thread state is local to the open sheet: replies, notes, merge/split/card events vanish when the sheet is closed and reopened (the Slack thread persists, so behaviour is inconsistent).
- Resolve, Reopen and the status/priority/assignee selects change the request silently: no thread event, no toast, no Undo (DESIGN asks for Undo on undoable actions). "Send and resolve" does add an event.
- Two controls for the same thing: "Macro" in the header and the Zap icon in the composer. The menu is titled "Shared macros" but includes the personal macro.
- CC/BCC fields are uncontrolled and dropped on send. Attach always adds "screenshot-N.png".
- Merge, Split and the "To email" line are hidden under 1000px with no overflow menu; on a phone the 980px sheet stacks, but those actions are unreachable.
- Bulk Merge is allowed across different customers and claims "Merged into the oldest request" while changing nothing.

### Forms, SLA, Macros

- Forms: drag handle does nothing; no field edit, no rename, no preview, no delete, no submissions view. "When submitted" selects are uncontrolled: Creates/Product reset when you switch forms, while Default priority, Assign to and "Email the submitter" carry over to the next form because they have no key. Changing "Creates" does not update the list. Product options omit Acme Store.
- SLA: no Save button; edited targets and switches are lost when another policy is selected. Policy name and conditions cannot be edited, policies cannot be reordered although order decides which applies, no delete/disable. Escalation steps are static text. The selected row is marked only by title colour.
- Macros: edit opens a drawer, create opens a dialog (two patterns for one form). No delete. Action cannot be chosen.
- Three pages, three save models: Forms has Save, SLA has none, Macros has Save in a drawer.

### Help center

- Editor: body, category, product, owner and "Shown in" are never saved (`onSave` sends only title and status); reopening shows generated text. Closing by X, scrim or Escape discards without warning; Escape fires while typing. "New article" leaves an "Untitled article" draft in the list even if closed at once.
- "Save draft" on a published article keeps it published and toasts that it "is live". The status chip in the header never updates.
- Formatting buttons append `**text**` at the end of the body instead of acting on the selection. "Draft with AI" overwrites the whole body with no confirm or undo.
- Language switch shows the same English text for every language and always says the translation is outdated; no way to add a translation from the editor.
- Editor side panel uses raw `select.select` controls, not the kit Select used elsewhere.
- Articles: no bulk select, delete, archive, unpublish or duplicate.
- Categories: rows are not clickable; no edit, delete or reorder (drag handle is decorative); Description and "Who can see it" in the dialog are ignored; button label "Create" is not specific (DESIGN voice rule).
- Gaps: Dismiss and "Add to article" remove the row with no Undo; the Draft dialog's edits are ignored.
- Languages: adding Portuguese gives code "PO"; no remove, no set-default; header text "English changed after" is a stray fragment; table rows not clickable.

### Client portal admin

- Access and Visibility save nothing and have no Save button; Branding has a (fake) Save. Inconsistent.
- Per-company "Project progress" select offers "Rossi rollout" and "Carter onboarding" for every company (one client's board can be given to another).
- Logo "Replace" is a toast only. Brand colour is three presets, no custom value.
- Sub-option switches default by position (first two on), not by meaning.

### Client portal app

- Request thread is component state: after replying and going back to the list, the status change is kept but the reply is gone. Everything resets on reload.
- New request: Priority select is uncontrolled and ignored; no attachment although the hint asks for screenshots.
- Requests in progress (#1039, #1034) show only the customer's first message, with "Updated by Tanvir 3h ago".
- Theme switch appears three times (header, account menu, Account page).
- Account: profile has Save, notification toggles do not. "Sign out of all devices" does the same as Sign out. Changelog "Get updates by email" and the Account toggle "New releases in the changelog" are not linked.
- Invite teammates: any text containing "@" counts, no company-domain check (admin says the domain is required), invited people are not added to the list, no way to change or remove a teammate.
- Recording player is a non-interactive div. Board cards are not clickable. Page title "Rossi Labs rollout" does not match nav "Project progress".
- Phone: nav, request list, detail and board have breakpoints (`portal.css` 860/640px). Not checked in a browser.

### Chat widget

- The X "Close" button in a conversation does the same as Back; it does not close the messenger.
- Only one new SaaS conversation exists: "Send us a message" a second time silently replaces the first.
- Home "Recent message" (SaaS) is static and never reflects what was just sent. The closed Tanvir conversation still has a live composer; messages get no response.
- Return form dead end for items without variants (see A9). No way to edit a submitted return.
- Widget stage has min-height 680px and a 380px panel; under 900px the panel narrows to the viewport, but the fixed min-height means scrolling inside the dashboard frame on a phone. Not checked in a browser.
- Widget uses its own class set and many raw px values (about 100 in `widget.css`); acceptable for a customer-facing embed but outside the "no hard-coded sizes" rule in DESIGN.md.

## Not checked

- Nothing was run in a browser; all findings are from reading code. Responsive behaviour and dark mode are inferred from CSS.
- `portal.css`, `widget.css` and `tickets.css` were only skimmed for breakpoints, not audited rule by rule against DESIGN.md.
- Realism items marked "(memory)" or "?" were not confirmed by a search: Freshdesk split ticket and SLA reminders/escalation, Zendesk intelligent triage, Jira comment sync visibility, article version restore, AI article drafting, Intercom banners/tours/surveys, changelog tools, client-portal recordings, auto access on deal won, "pause when no shift covers".
- Zendesk Content Cues retirement (May 2025) comes from a third-party blog, not Zendesk.
- Gorgias plan/platform limits for order management conflict between sources.

## Sources

- [Zendesk: Defining SLA policies](https://support.zendesk.com/hc/en-us/articles/4408829459866-Defining-SLA-policies)
- [Zendesk: Schedules and business hours](https://support.zendesk.com/hc/en-us/articles/4408842938522)
- [Zendesk: Using side conversations in tickets](https://support.zendesk.com/hc/en-us/articles/360001263308-Using-side-conversations-in-tickets-Collaboration-add-on-)
- [eesel: Zendesk side conversations](https://www.eesel.ai/blog/zendesk-side-conversations)
- [Zendesk: Building macro action statements](https://support.zendesk.com/hc/en-us/articles/4408832783642-Building-macro-action-statements)
- [Zendesk developer: Actions reference](https://developer.zendesk.com/documentation/ticketing/reference-guides/actions-reference/)
- [eesel: Bulk apply macros to tickets in Zendesk](https://www.eesel.ai/blog/zendesk-bulk-apply-macro-to-tickets)
- [Zendesk: Creating conditional ticket fields](https://support.zendesk.com/hc/en-us/articles/4408834799770-Creating-conditional-ticket-fields)
- [Zendesk: Submitting and tracking requests in the help center customer portal](https://support.zendesk.com/hc/en-us/articles/4408846805530-Submitting-and-tracking-requests-in-the-help-center-Customer-Portal)
- [Zendesk: Scheduling articles for publishing and unpublishing](https://support.zendesk.com/hc/en-us/articles/4408820403226-Scheduling-articles-for-publishing-and-unpublishing)
- [Zendesk: Help center translations (flag as outdated)](https://support.zendesk.com/hc/en-us/articles/4408821505306)
- [Zendesk: Jira integration](https://support.zendesk.com/hc/en-us/articles/360034498173)
- [Freshdesk: Check if an agent is looking at the same ticket](https://support.freshdesk.com/support/solutions/articles/226438-how-do-you-check-if-an-agent-is-looking-at-the-same-ticket-)
- [Freshdesk: What is parent-child ticketing](https://support.freshdesk.com/support/solutions/articles/224359-what-is-parent-child-ticketing)
- [Freshworks: Linked tickets](https://www.freshworks.com/freshdesk/ticketing/linked-tickets/)
- [Freshdesk: Auto-suggest solution articles when a customer creates a ticket](https://support.freshdesk.com/support/solutions/articles/228057-how-to-auto-suggest-solution-articles-when-a-customer-creates-a-ticket-on-our-portal-)
- [Atlassian: Customize the channels that customers use to get help](https://support.atlassian.com/jira-service-management-cloud/docs/customize-the-channels-that-customers-use-to-get-help/)
- [Atlassian: Best practices for serving external customers](https://support.atlassian.com/jira-service-management-cloud/docs/best-practices-for-serving-external-customers/)
- [Atlassian: How approvals are used in team-managed projects](https://support.atlassian.com/jira-service-management-cloud/docs/how-are-approvals-used-in-team-managed-projects/)
- [Intercom: Use AI-powered content suggestions to improve Fin](https://www.intercom.com/help/en/articles/11394959-use-ai-powered-content-suggestions-to-improve-fin)
- [Enterpret: Tools to find help center content gaps (Content Cues retirement)](https://www.enterpret.com/guides/the-6-best-tools-to-find-help-center-content-gaps-from-support-data-in-2026)
- [Intercom: Tickets space in the Messenger](https://www.intercom.com/help/en/articles/8313203-tickets-space-in-the-messenger)
- [Intercom: Customer portal (beta)](https://www.intercom.com/help/en/articles/17229901-customer-portal-beta)
- [Intercom: Let customers know you're out of office](https://www.intercom.com/help/en/articles/732390-let-customers-know-you-re-out-of-office)
- [Intercom: Using WhatsApp as a channel](https://www.intercom.com/help/en/articles/9881312-using-whatsapp-as-a-channel)
- [Document360: Feedback manager overview](https://docs.document360.com/docs/feedback-manager-overview)
- [Document360: Liking or disliking an article](https://docs.document360.com/docs/liking-or-disliking-an-article-1)
- [Document360: Review reminders](https://docs.document360.com/docs/review-reminders)
- [Help Scout: Docs article satisfaction ratings](https://docs.helpscout.com/article/1293-docs-article-ratings)
- [Help Scout: Manage Docs contact with Beacon](https://docs.helpscout.com/article/1463-manage-docs-contact-with-beacon)
- [Gorgias: Order management 101](https://docs.gorgias.com/en-US/order-management-101-81861)
- [Gorgias: Returns and cancellations in chat self-service flows](https://updates.gorgias.com/publications/adding-returns-and-cancellations-to-our-chat-self-service-flows)
- [Tidio: Features](https://www.tidio.com/features/)
- [Tidio: Shopify abandoned cart apps](https://www.tidio.com/blog/shopify-abandoned-cart-apps/)
- [Wrike: Project management software with client portal](https://www.wrike.com/blog/project-management-software-with-client-portal/)
