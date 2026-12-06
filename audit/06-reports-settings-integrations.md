# EzyDesk audit: Reports, Settings, Integrations

Read-only audit; code read, app not run in a browser.

Paths are relative to `src/pages/`. R = Realistic, U = Unrealistic, ? = Unclear.

## A. Feature inventory and realism

### Report shell (`reports/Shell.jsx`, `reports/data.js`)

- Date range 7/30/90 days, product, shift, channel, store filters; values re-seed per filter. R (Zendesk Explore, Intercom). No custom range.
- "vs previous" delta on KPIs: R as a feature, U as data. It is a seeded random value between about -6% and +10% (`delta()`), so it contradicts the alerts (Overview says "Acme Pay chats up 31%"; filtering to Acme Pay never shows that).
- Export CSV / PDF: toast only. R.
- Schedule (frequency, send at, recipients, format, also post to Slack/Discord): R (Zendesk Explore, Front). Frequency and "Send at" are independent, so "Daily" + "Mon 09:00" is possible. "Discord #ops" is not a channel in `integrations/data.js`.
- Share link with public no-sign-in toggle and expiry: R (Explore shares dashboards externally). The switch defaults off while the URL is already shown.
- "Updated 11:40 · GMT+6": static. R.

### Overview (`reports/Overview.jsx`)

- Alerts list with two links each: R.
- KPIs (chats, median first reply, requests resolved, backlog at shift end): R. Backlog with a shift filter is 14 × 0.33 = 5 for every shift, but the table says 4 / 6 / 4.
- By-shift table: per-shift chats sum to 1,288 a week, while the Chats KPI is about 1,100 (the weekend dip is only in the KPI). U (numbers disagree).
- Alert "Saturday Night shift has no cover": Settings → Shifts says Night runs Sun–Thu, so there is no Saturday Night shift. U.
- Alert "2 requests breached SLA" against Requests "SLA met 94%" of about 210 created (about 13 breaches): ? (now vs period is not stated).
- Custom dashboards (list, create with widget checklist, drawer of widgets linking to reports): R as a concept (Explore, Front). U as built: the hint says "rearrange and resize after creating" but no dashboard canvas exists; seeded dashboards show the first N generic widgets ("Sales pipeline" shows chat widgets).

### Chat (`reports/Chat.jsx`)

- Chats, median first reply, median resolution, CSAT, by hour, by shift, by country, by identity tag: R.
- Volume contradicts other reports: Chat says 184 chats a day; Channels says website chat is 39% of 260 = 101 a day; Visitors says 112 chats started from the website a day. U.
- Median first reply about 2m 30s here; Channels says website chat 1m 35s. U.
- Identity tag split uses "Visitor / Lead" and "Trial user"; Settings → Identity tags has separate Visitor, Lead, Known lead, Trial. ?

### Requests (`reports/Requests.jsx`)

- Created vs resolved, SLA met with 95% target, median resolution, open by status, created by source, by agent: R.
- By-agent table: "Assigned" sums to 34 for 7 days while the Created KPI is about 210 (per-day values are used as weekly). U.
- "Open by status" 42 matches the sidebar count. R.
- "Jay Das" is a row here but is not in Settings → Members (`data/mock.js` TEAM).

### Projects (`reports/Work.jsx`)

- Cards completed, median cycle time, overdue, share linked to customer requests, throughput, portfolio per space with milestone progress, open cards by column: R (Jira, Linear). No sprint or story-point metric: clean.
- "Open cards by column" uses one column set (Backlog, To do, In progress, In review, Done not deployed), but each space has different statuses in `projects/data.js` (Billing board: New, Investigating, …). ?
- Portfolio "Open" stays fixed while "Done" scales with range.

### CRM and email (`reports/Work.jsx`)

- New contacts, emails sent, open rate, reply rate, deals by stage, new contacts by tag, campaigns table: R (HubSpot).
- Open rate "46%" and the deals and campaigns tables ignore the product and range filters; campaign "Sent" totals 2,763 while the KPI says about 1,700 a week. U (numbers disagree).

### Meetings (`reports/Work.jsx`)

- Held, booked, no-show rate, average duration, share recorded with AI notes, by event type, by host with action items done, booking sources: R (Calendly analytics; Fathom-style notes). No-show count per host does not scale with range.

### Team and shifts (`reports/TeamReport.jsx`)

- Coverage vs minimum (minimum 6 = 3+2+1 from Settings → Shifts), on-time clock-ins, handovers sent, swap and leave requests (3 waiting matches sidebar 1+2): R (Assembled, Zendesk WFM).
- Attendance table is labelled "this week" and ignores the range; KPI on-time 92% vs table 45 of 50 = 90%. Minor contradiction.
- KPI note "Night Sun 22:00 missed" also shows when filtered to Morning (5/5). U.
- Workload now (open cards + requests + chats per person): R.
- Leaderboard with on/off switch ("Members won't see rankings"): R as a concept, but no member-facing leaderboard exists anywhere else in `src`. Fixed "last 30 days" regardless of range.
- "Nadia Islam" has chats and workload here and is on the schedule and onboarding pages, but in Settings → Members she is only a pending invite. U.

### Channels (`reports/Channels.jsx`)

- Conversations and first response per channel with targets, channel mix, click row to filter, WhatsApp by number with route (Meta Cloud API or Twilio) and templates sent, compare channels, social comments (replied, moved to DM, auto-hidden): R (Front, respond.io). Numbers and routes match Settings → Channels.
- Discord is a conversation channel in Settings → Channels but is not in the report's channel list. Missing.

### Ecommerce (`reports/Ecommerce.jsx`)

- Chats with an order, revenue influenced with attribution window 3/5/7 days, pre-sale conversion, WISMO automation rate, contact reasons, order actions from inbox, payment-link funnel, collected by gateway in two currencies, Meta click-to-message ads → conversations → orders: R (Gorgias revenue statistics; Gorgias now uses a fixed 3-day window; Meta sends an ad referral with the first message). Payment-link totals reconcile across the two tables.
- Shift filter is shown on revenue data: ?
- Selectable attribution window: ? (Gorgias fixes it at 3 days).

### Visitors and proactive (`reports/Visitors.jsx`)

- Visitors, returning, proactive sent, chat-start rate, funnel sent → opened → replied → converted with a per-trigger goal within 24 h, per-trigger drawer, where chats start by page or source: R (Intercom message goals).
- Trigger numbers contradict Settings → Messages and triggers for the same messages: "Exit intent" 31 a day here (about 930 in 30 days) vs 4,120 sent there; open rate 48% vs 96%; "Google Ads banner" 55% vs 100%; "Trial ending" 48 a day vs 186 in 30 days. U.
- KPI "Proactive messages sent" and the funnel "Sent" use different formulas and differ.
- Shift filter on banners and popups: ?

### AI topics and trends (`reports/Topics.jsx`)

- Recurring topics, rising issues, sentiment split and trend, topic drawer with AI summary, example quotes, linked work: R (Zendesk intelligent triage dashboard; Intercom Topics).
- "Generated by Claude, connected via EzyDesk MCP… refreshed daily" with a "Re-run analysis" button: ? A core report that depends on an outside MCP client running a daily job is not how the named products do it (they use a built-in model).
- "Rising issues" KPI delta always says "N more than previous", where N is the count itself. U.
- Payout topic summary says an Indian bank (HDFC); linked card says "EUR accounts". Minor contradiction.

### Settings

- **General** (`settings/workspace.jsx`): org name, website, workspace URL, timezone, language, week start, email sender with status, business hours, holidays that pause SLA. R (Zendesk schedules and holidays). Sender status stays "Verified" after the address is edited.
- **Branding**: logo and favicon upload, six preset colours, font, customer-facing theme, preview. R (Intercom, Help Scout), but no hex input. Font defaults to "Inter" while the app is Geist; the preview shows the old sidebar ("Acme Support, Requests, Projects").
- **Section names**: rename every section, "also shown in", reset, widget name, what customers call a ticket. R (Zoho CRM renames modules). It lists the old `nav.js` sections ("Acme Support", "Team Docs", "Messages", "AI & MCP"), not the sidebar the user sees (`menu.js`: Conversations, Boards, Help center, AI agents). U as built.
- **Products** (`settings/products.jsx`): product list, add product, widget key and snippet, regenerate key with 24 h overlap, identify call with signed hash and secret reveal, status → tag mapping, URL rules with a live tester, type SaaS or ecommerce with store connection, routing team, hours, shifts, ticket board, greeting, product identification order, conversation merging. R (Crisp websites, Zendesk multibrand, Intercom identity verification). Merge suggestion by confidence percent: ?
- **Identity tags** (`settings/tags.jsx`): priority-ordered tags, auto-apply rules, inbox section, route to team or agent, skip queue, sidebar fields, SLA policy, bot flow, automations. ? as a whole (closest: Intercom segments, Crisp segments; "tag decides inbox section" is EzyDesk's own idea). "Bot flow" options (Partner welcome, Lead qualify) refer to a bot-flow builder that does not exist in `src`. U.
- **Shifts** (`settings/shifts.jsx`): 24 h coverage timeline, shift list and drawer (hours, timezone, days, teams, products, lead, coverage minimum, on-call person, backlog check times, handover, announcements), shift types, rotation, fair rotation, split shifts, off-hours message, queueing, pause SLA with no cover, shift-change rules, warm transfer for VIPs. R in parts (Assembled / Zendesk WFM for scheduling; Zendesk schedules for SLA pause). Shift-based chat routing and AI handover in one desk: ?
- **Channels** (`settings/channels.jsx`, Discord excluded): website, email forwarding with send-as DNS check, Facebook, Instagram (DMs, story replies, mentions, comments), WhatsApp via Meta embedded signup or Twilio, quality rating, 24-hour window, business profile, templates with Utility / Marketing / Authentication and Approved / Pending / Rejected, Telegram via BotFather, Viber, SMS via Twilio with STOP, social comment auto-hide rules, product / team / tag mapping, needs-attention filter. R.
  - Viber "Create a bot account in the Viber Admin Panel": U since 5 Feb 2024 (new bots need an application to Viber or a partner, with a paid commercial model).
  - Email verification shows only an SPF TXT record: ? (real desks also need DKIM).
- **Messages and triggers** (`settings/messaging.jsx`; saved replies and translation excluded): 10 message types (chat, banner, popup, in-app, changelog, tour, NPS, CSAT, abandoned cart, post-purchase), audience rules, trigger, frequency cap, schedule, send-as, WhatsApp template fallback, live preview, live/paused switch, stats row, global limits. R (Intercom Messages / Series, Crisp triggers).
  - Product tour is three text steps with no page or element target: U (a real tour must attach each step to an element).
  - NPS survey exists but no NPS result appears in any report: missing.
- **Members and roles** (`settings/access.jsx`): member table with role select, 2FA column, last active; reset 2FA, sign out everywhere, deactivate; teams with assignment method (round robin or whole team); invites with resend and revoke; role permission matrix View / Edit / Manage per section plus AI and MCP rights; custom role; guests with scoped access and expiry. R (Zendesk and Intercom custom roles; ClickUp guests).
  - Role text mentions "billing contacts"; there is no billing page.
  - Integrations says "7 of 8 members" and "3 of 8 members"; Settings has 11 members. U (numbers disagree).
- **Security**: require 2FA for nobody / admins / everyone, Google and Microsoft sign-in, SAML SSO form, idle sign-out, guest expiry, own sessions with revoke. R. "Save and test" always reports "Okta · tested", even with empty fields or Azure AD selected. U.
- **Imports** (`settings/data.jsx`): Trello, Jira, Asana, ClickUp, CSV; three-step wizard; history with progress. R.
  - Jira row says "Projects, issues, sprints, epics": sprints were removed from boards. Flag.
  - Wizard says "Connected as lena@acme.com" for every source; Jira is not connected in Integrations and Asana and ClickUp are not in the directory. U.
  - CSV mapping step shows list → status mapping ("To do → Backlog") instead of column → field. U.
- **API and webhooks**: keys with scopes, last used, show-once, revoke; webhook endpoints with event picker, signing secret, delivery log, retry, test event; sandbox workspace with test key and reset. R (Stripe, Zendesk sandbox).
  - Integrations card says "2 keys · 3 webhooks" and lists events `ticket.created`, `deal.won` to `hooks.acme.com`; Settings has 4 keys, events named `request.created`, `deal.stage_changed`, and different endpoints. U.
  - Audit log actor "Website forms" (API key) is not in the key list.
- **Audit log**: search, actor and category filters, detail drawer with before/after and IP, members / API keys / AI agents as actors, CSV export. R (Zendesk audit log).

### Integrations (`integrations/index.jsx`, `data.js`; Slack and Discord drawers excluded)

- Connected list with needs-attention banners and Fix; All apps directory with 12 categories and search; detail drawer (what it does, permissions, account, connected by, last sync, used by, setup table, option switches); disconnect confirm. R (HubSpot connected apps).
- One-click connect with no sign-in step and no fields read: U for OAuth apps.
- Shopify and WooCommerce (orders, refund, cancel, edit address, discount codes): R (Gorgias).
- Stripe payment links in chat: R (SleekFlow).
- ShurjoPay, SSLCommerz, bKash, Nagad: ? (real gateways; I did not find a help desk that ships them).
- If Stripe is disconnected, the connect form asks for "Merchant ID … NGD-XXXXXXXX" (the Nagad placeholder is used for every non-bKash gateway). U.
- "AI agents need approval above $200 / ৳20,000" as one text field: ?
- HubSpot, Facebook, Instagram, WhatsApp, Telegram, Viber, Twilio, GitHub, GitLab, Trello, Jira, Google, Outlook, Sentry, Datadog, UptimeRobot, Zapier, Make, Pabbly, Drive, MCP servers, API: R.
- "Staff tracker by Tracker": ? (made-up vendor).
- Stafflog and Skreno are named in DESIGN.md and used in the inbox ("Create card in Stafflog", "Report bug with Skreno") but are not in the directory. Missing.
- Payment link settings (default gateway per product, expiry, AI approval limit, who can send): R, but it sits inside the directory's Payments group.

### Removed features still referenced

Removed features still referenced in my area: only the Jira import line ("sprints"). No story points, Reminders page, Team chat ↔ Slack sync or per-incident Discord channel found outside the excluded files.

## B. Improvements (each shipped by a named product)

| # | What to add or change | Where in EzyDesk | Product that ships it | Source |
|---|---|---|---|---|
| 1 | Drill-in from a KPI or chart bar to the list it counts | Reports, all pages | Zendesk Explore drill-in; Intercom chart drill-in with CSV export; Help Scout opens conversations from a tag | [Zendesk](https://support.zendesk.com/hc/en-us/articles/4408826499482-Using-drill-in-to-refine-your-reports) · [Intercom](https://fin.ai/help/en/articles/13975791-how-to-use-chart-drill-in) · [Help Scout](https://docs.helpscout.com/article/381-all-channels) |
| 2 | A "Scheduled deliveries" list to see, edit and stop schedules | Reports shell; today a schedule cannot be cancelled | Zendesk Explore; Front (daily / weekly / monthly to a person or team inbox) | [Front](https://help.front.com/en/articles/2148) |
| 3 | "Compare to previous period" as a visible toggle | Reports filter bar | Front custom report dashboards | [Front](https://help.front.com/en/articles/3683008) |
| 4 | Choose CSV export columns and schedule recurring exports by email | Reports → Export | Intercom | [Intercom](https://www.intercom.com/changes/en/-get-more-control-of-your-reports-with-customizable-csv-exports) |
| 5 | Separate role permissions for "access reports", "export CSV" and "drill in" | Settings → Roles | Intercom | [Intercom](https://fin.ai/help/en/articles/13975791-how-to-use-chart-drill-in) |
| 6 | Save a report as private or shared with teammates, with a "Shared with you" list | Reports → Custom dashboards | Intercom | [Intercom](https://intercom.com/help/en/articles/7025469-explore-your-custom-report-data) |
| 7 | Per-agent revenue breakdown and "converted tickets"; consider one fixed attribution window | Reports → Ecommerce | Gorgias | [Gorgias docs](https://docs.gorgias.com/statistics/revenue-statistics) · [Gorgias update](https://updates.gorgias.com/publications/new-attribution-window-for-shopping-assistant-and-revenue-report) |
| 8 | Topics: custom topics defined by keywords, and reports by intent, language and sentiment (CSAT by sentiment) | Reports → AI topics and trends | Intercom conversation topics; Zendesk intelligent triage | [Intercom](https://www.intercom.com/help/ja/articles/4612191-会話トピックレポート) · [Zendesk](https://support.zendesk.com/hc/en-us/articles/4550640560538-Automatically-triaging-tickets-based-on-intent-language-and-sentiment) |
| 9 | SCIM provisioning after SAML, with a SCIM base URL and token | Settings → Security | Intercom with Okta | [Intercom](https://www.intercom.com/help/en/articles/6719792-configure-scim-provisioning-with-okta) |
| 10 | Custom roles that can be named and assigned, plus a "can view audit log" permission | Settings → Roles | Zendesk | [Zendesk roles](https://support.zendesk.com/hc/en-us/articles/203662026-Creating-custom-roles-and-assigning-agents) · [Zendesk audit permission](https://support.zendesk.com/hc/en-us/articles/10148016862106-Announcing-new-permissions-to-view-the-audit-and-access-logs) |
| 11 | Audit log export that follows the active filters and is emailed as CSV | Settings → Audit log | Zendesk | [Zendesk](https://support.zendesk.com/hc/en-us/articles/4408828001434-Viewing-the-audit-log-for-changes-to-your-account) |
| 12 | Webhooks: automatic retries over days, auto-disable of a failing endpoint with an email to the owner, resend of past events | Settings → API and webhooks; the failing warehouse endpoint has no alert, disable or delete | Stripe | [Stripe](https://docs.stripe.com/webhooks/process-undelivered-events) (the disable and resend details came from third-party write-ups in my search, not the Stripe page itself) |
| 13 | Import error file: download the skipped rows with a reason per row | Settings → Imports, the "14 rows skipped" chip | HubSpot | [HubSpot](https://knowledge.hubspot.com/import-and-export/troubleshoot-import-errors) |
| 14 | Import conversation history from another help desk (Zendesk, Intercom, Freshdesk); today only project tools and CSV | Settings → Imports | Help Scout; Front history imports | [Help Scout](https://docs.helpscout.com/article/1495-import-emails-or-tickets-into-help-scout) · [Front](https://help.front.com/en/categories/332) |
| 15 | Connected app page that shows which features are authorised and which need re-authentication, plus install date and installer | Integrations → Manage; permissions are only shown before connecting | HubSpot | [HubSpot](https://knowledge.hubspot.com/integrations/manage-your-connected-apps) |
| 16 | Section rename with singular and plural forms | Settings → Section names | Zoho CRM | [Zoho](https://help.zoho.com/portal/en/kb/crm/customize-crm-account/customizing-modules/articles/module-settings) |
| 17 | Payment link: type an amount or build from a catalog in the inbox, customer pays on Stripe (confirms the model; add the amount/catalog step) | Integrations → Payment link settings | SleekFlow | [SleekFlow](https://sleekflow.io/payment-links) |
| 18 | Viber setup copy: say that a new bot needs an application to Viber or a partner | Settings → Channels → Add channel → Viber | Rakuten Viber | [Viber](https://help.viber.com/hc/articles/15247629658525-Bot-commercial-model) |

## C. Connections

### Out of Reports

- Overview alerts → `/team/on-now`, `/inbox/acme-pay`, `/tickets/sla-breached`, `/team/schedule`: works (routes exist). → `/projects/billing-board?card=PAY-257`: works (`projects/Space.jsx` reads `card`; card exists).
- Overview alert and dashboard widget links → other report pages: works, but the filter state is not carried (each report starts at default filters).
- Projects portfolio row → `/projects/<space>`: works.
- Visitors trigger drawer "Edit trigger" → `/settings/messaging?m=<id>`: works (`messaging.jsx` reads `m`, clears it on close).
- Topics "View conversations" → `/inbox/<product>?thread=<id>`: works technically (`inbox/index.jsx` reads `thread`), but it opens one thread, not the topic's conversations. Topics without a thread go to the product inbox unfiltered. Effectively broken as "view conversations".
- Topics linked work → `/tickets/all-open?id=1030|1028` (works, `tickets/RequestList.jsx` reads `id`), → `/projects/billing-board?card=PAY-257|PAY-264` (works), → `/kb/articles` (route exists, article not opened: broken).
- KPI tiles, chart bars, table rows (by agent, by shift, by channel, campaigns, hosts, reasons, gateways, ads): no drill-through to the lists they count. Missing.
- Schedule "Also post to Slack / Discord": static options, does not read `chatAppsStore` or `appsStore`. Broken.
- Ecommerce store and gateways: do not read `appsStore`; disconnecting Shopify or Stripe changes nothing in the report. Broken.
- Reports filters (products, shifts, channels) are hard-coded in `reports/data.js`; a product, shift or channel added in Settings never appears. Broken.
- Team report "From Staff tracker": text only, no link to the integration or `/team/attendance`. Missing.

### Into Reports

- Settings → Messages and triggers "Visitors report" and editor "Report" → `/reports/visitors`: works, but the editor's Report button does not open that trigger. Partly broken.
- Integrations Stripe / ShurjoPay / SSLCommerz → `/reports/ecommerce`: works.
- No other page links to a report (requests, team attendance, boards, CRM, home). Missing.

### Settings → rest of app

- Teams (Members and roles → Teams, `teamsStore`): read by `team/Directory.jsx`, `automations/Builder.jsx` and the Settings pickers: works. The inbox assign menus and filters read the static `ROUTING_TEAMS` (`inbox/index.jsx`, `inbox/Conversation.jsx`): broken there.
- `team/Directory.jsx` → `/settings/members?tab=teams`: works.
- Section names: local state only; sidebar, page titles and widget never change. Broken.
- Branding (colour, font, logo): local preview only. Broken. No link to or from Client portal → Branding. Missing.
- Products: added products and edits live in component state and a module object; inbox, channel pickers after leaving the page, and reports do not see them. Broken. "Open inbox" → `/inbox/<product>`: works.
- Products "Manage → Integrations → Shopify" → `/integrations/connected`: lands on the list, does not open Shopify. Partly broken. Store connected here does not update `appsStore`, and disconnecting Shopify in Integrations still shows "Shopify connected" here. Broken.
- Identity tags: the inbox and CRM use the 5 tags in `data/mock.js` (IDENTITY_TAGS), not this page's 12; edits change nothing. Broken. "Route to" offers "Partner team" and "Onboarding", which are not teams.
- Shifts: `SHIFT_ROWS` is a private copy; Team → Schedule, the report shift filter and product shift checkboxes use `data/mock.js` SHIFTS. A new shift appears nowhere. Broken. "edit in Team & Shifts → Schedule" is text, not a link. Missing. On-call here vs Incidents → On-call: two places, not linked.
- Channels: drawer "Open inbox", "Settings → Products", "Integrations": routes work. Channel list is local; Integrations (`appsStore`) is separate, so disconnecting Telegram here leaves it connected there, and the Instagram token warning must be fixed twice. Broken.
- Channels → Social comments auto-hide rules vs the inbox comment rules (`inbox/commentsRules.jsx`, own store): two rule sets, not linked. Broken / duplicated.
- Members: "View profile" → `/team/directory` (no member opened: partly broken). Role, deactivate, 2FA reset: local only; nothing reads roles. Custom roles do not appear in the member role select or the invite dialog. Broken.
- Security: nothing elsewhere reads it; the members-without-2FA count does not follow Reset 2FA on the Members tab. Broken.
- Imports: do not read `appsStore`; imported boards and contacts do not appear. Toast and local history only.
- API and webhooks: the Integrations "API & webhooks" card → `/settings/api` works; contents disagree (see A).
- Audit log: AI rows → `/ai/log` works. No action taken in the prototype adds a row; other rows have no link to their target. Missing.
- Messages and triggers → `/inbox/visitors`: works.

### Integrations → rest of app

- `appsStore` is read by `inbox/ContactPanel.jsx` (Shopify, Stripe, HubSpot, Trello, Jira sections show only when connected) and `tickets/RequestDetail.jsx` (Slack): works.
- Not read by: Reports → Ecommerce, Settings → Channels, Settings → Products, Imports, Calendar connections (`calendar/Setup.jsx` lists its own), the report Schedule dialog. Broken.
- Setup links from the app drawer: `/settings/products`, `/settings/channels`, `/reports/ecommerce`, `/ai/connections`, `/settings/api`, `/incidents/active`, `/projects/web-app`, `/team/attendance`, `/calendar/availability`: all routes exist. HubSpot, Trello, Jira, GitLab, Sentry, Datadog, Zapier, Make, Pabbly, Drive have no link.
- Into Integrations: `automations/index.jsx` "Check Discord", `calendar/Setup.jsx` "Manage in Integrations", Settings → Products and Channels: all go to `/integrations/connected` without opening the app. Partly broken (no `?app=` support).

## D. UX issues

### Reports

- Filters reset on every report page and are not in the URL, so "Share link" and cross-report links cannot carry them (`Shell.jsx` `useFilters`).
- A saved schedule is page-local state: lost on navigation, cannot be edited or removed, and is not listed anywhere.
- "Export" is the primary button on most reports; on Overview the primary is "New dashboard" even on the Org overview tab.
- Charts have hover only; no click (`charts.jsx`).
- Topics rising-issue rows are `<div onClick>` (DESIGN.md: never a click handler on a div). Same pattern: clickable `tr` rows in the shared `Table`, `.settings-list-row.clickable` divs (products, tags, shifts, channels), integration cards and list items.
- New dashboard: "rearrange and resize after creating" promises a canvas that does not exist; a dashboard cannot be renamed, shared, scheduled or deleted.
- No empty state when a product filter leaves a table empty (Campaigns, Portfolio, WhatsApp by number).
- Phone: 7–8 column tables rely on horizontal scroll; the second alert button is hidden below 1100px with no replacement.

### Settings

- Save bar is cosmetic. "Discard" remounts the children but not state held above them (General holidays stay removed). Removing a holiday does not mark the page dirty.
- "Add holiday" ignores the form: always adds "Company offsite · Thu 21 Jan 2027", and "Applies to" is not shown on the row.
- Inconsistent save model: General, Branding, Tags and Shifts use the save bar; Imports, API, Audit and Messages have none; drawers have their own Save that only stores one or two fields (Shift drawer saves the name only; Channel drawer saves product and team only; Tag drawer drops the conditions).
- New shift is always created as 09:00–17:00 Sat–Sun, Support, Acme CRM, whatever was entered. New tag always gets the rule "Custom field Partner = yes" and is inserted at position 5.
- Tag drawer on an existing tag shows the wrong condition for most tags (it parses the rule by "= "; "Company MRR > $2,000" becomes "CRM status is (blank)").
- Shifts drawer "Teams" are departments (Support, Engineering, Sales…) while routing teams are a different list; two meanings of "team".
- Shifts "Add time" always adds 12:00, once.
- Products: toggling the type writes straight to data even if you Discard; the accent colour is read-only under a group described as "Look and greeting".
- Channels: "Already connected" pages and the "(in use)" Twilio number can be picked again; the step dots show 3 steps while WhatsApp has 4 screens; rejected templates cannot be edited, resubmitted or deleted; templates have body only.
- Messages and triggers: Delete has no confirm and no Undo; "Save draft" works with an empty name; Global limits has no save; several switches and All/Any toggles change nothing.
- Members: Deactivate and Remove team have no confirm; the invite dialog ignores Team and Shift (always "Support"); role "Guest" creates a member invite; there is no "Add guest" action; the subtitle guest count does not update; custom roles cannot be renamed or deleted; the Admin role's own permissions can be unticked.
- Roles matrix and Section names use the old section names, not the sidebar names.
- Security: email-and-password can be switched off with no SSO set up (no lock-out guard); the SSO dialog shows no ACS URL or entity ID to give the identity provider; "Your active sessions" is personal data on an org page.
- Imports: "New import" always starts on Trello; the review step shows the same numbers and target whatever was chosen; history rows do nothing.
- API: the scope ticks and Expires are ignored (key is always "Requests: write"); every endpoint shows the same delivery log; an endpoint cannot be deleted or disabled.
- Audit log: the 7 / 30 / 90 days control does nothing.
- Destructive confirms use the primary style, not danger (Revoke key, Disconnect channel, Disconnect app).
- Phone: the Members table has select boxes in rows at fixed widths; the roles matrix and templates table need horizontal scroll; `.settings-ch-map` (product and team) is hidden under 640px with no other place to see it.

### Integrations

- Tab labels and page titles differ: tabs say "Integrations" and "App directory" (`menu.js`), pages say "Connected" and "All apps".
- Connect ignores every field (shop address, product, merchant ID, mode); "Keys are added on the next step" has no next step.
- Newly connected apps with no settings (Jira, GitLab, Sentry, Datadog, Zapier, Make, Pabbly, Drive, WooCommerce, bKash, Nagad) open a Manage drawer with nothing to manage but a Save button. bKash and Nagad get no gateway setup.
- Manage: switches are not stored, Save is a toast, the setup tables are read-only (GitHub repo → board cannot be changed).
- Payment link settings is only reachable in All apps under Payments, vanishes when the search or category hides payment apps, and has a second primary Save.
- No "connected only" filter or sort in the directory; no error or sync log per app.
- Google and Outlook are "by each member", but there is no personal connect flow, and Disconnect acts for the whole org.

## Not checked

- Excluded by brief: Slack and Discord manage drawers (`integrations/chatApps.jsx`), Discord channel card, Saved replies, Translation.
- Nothing was run in a browser; phone findings come from the CSS breakpoints only.
- `reports/charts.jsx` and the three CSS files were skimmed, not read line by line.
- Not searched: Shopify and Slack app-directory patterns, Help Scout custom date ranges, whether any help desk ships bKash / Nagad / ShurjoPay / SSLCommerz. WhatsApp template component rules, Okta ACS/metadata practice and email DKIM are from my own knowledge, not a search.
- Stripe webhook auto-disable and resend details came from third-party posts in the search results.

## Sources

- [Zendesk: Using drill-in to refine your reports](https://support.zendesk.com/hc/en-us/articles/4408826499482-Using-drill-in-to-refine-your-reports)
- [Intercom / Fin: How to use chart drill-in](https://fin.ai/help/en/articles/13975791-how-to-use-chart-drill-in)
- [Intercom: Explore your custom report data](https://intercom.com/help/en/articles/7025469-explore-your-custom-report-data)
- [Intercom changelog: customizable CSV exports](https://www.intercom.com/changes/en/-get-more-control-of-your-reports-with-customizable-csv-exports)
- [Help Scout: Reports, All Channels](https://docs.helpscout.com/article/381-all-channels)
- [Front: Create a custom report dashboard in analytics](https://help.front.com/en/articles/3683008)
- [Front: Schedule analytics reports](https://help.front.com/en/articles/2148)
- [Gorgias: Revenue report](https://docs.gorgias.com/statistics/revenue-statistics)
- [Gorgias: New attribution window for Shopping Assistant and Revenue Report](https://updates.gorgias.com/publications/new-attribution-window-for-shopping-assistant-and-revenue-report)
- [Intercom: Conversation topics report (Japanese page)](https://www.intercom.com/help/ja/articles/4612191-会話トピックレポート)
- [Zendesk: Automatically triaging tickets based on intent, language and sentiment](https://support.zendesk.com/hc/en-us/articles/4550640560538-Automatically-triaging-tickets-based-on-intent-language-and-sentiment)
- [Intercom: Configure SCIM provisioning with Okta](https://www.intercom.com/help/en/articles/6719792-configure-scim-provisioning-with-okta)
- [Zendesk: Creating custom roles and assigning agents](https://support.zendesk.com/hc/en-us/articles/203662026-Creating-custom-roles-and-assigning-agents)
- [Zendesk: New permissions to view the audit and access logs](https://support.zendesk.com/hc/en-us/articles/10148016862106-Announcing-new-permissions-to-view-the-audit-and-access-logs)
- [Zendesk: Viewing the audit log for changes to your account](https://support.zendesk.com/hc/en-us/articles/4408828001434-Viewing-the-audit-log-for-changes-to-your-account)
- [Stripe: Process undelivered webhook events](https://docs.stripe.com/webhooks/process-undelivered-events)
- [HubSpot: Troubleshoot import errors](https://knowledge.hubspot.com/import-and-export/troubleshoot-import-errors)
- [HubSpot: Manage your connected apps](https://knowledge.hubspot.com/integrations/manage-your-connected-apps)
- [Help Scout: Import emails or tickets into Help Scout](https://docs.helpscout.com/article/1495-import-emails-or-tickets-into-help-scout)
- [Front: History imports](https://help.front.com/en/categories/332)
- [Zoho CRM: Tab settings (rename modules)](https://help.zoho.com/portal/en/kb/crm/customize-crm-account/customizing-modules/articles/module-settings)
- [SleekFlow: Payment links](https://sleekflow.io/payment-links)
- [Rakuten Viber: Bot commercial model](https://help.viber.com/hc/articles/15247629658525-Bot-commercial-model)
