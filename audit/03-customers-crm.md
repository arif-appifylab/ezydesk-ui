# CRM audit (Customers / CRM)

Read-only audit; no source files changed.

ROOT = `/Users/appifylab/Library/Application Support/Claude/scratch-workspaces/654e0d3a-bb9d-470c-8e15-1fc228cb40fa/982702e5-d210-4392-b9a2-e3071480dd5c/scratch-2026-11-18-4af307/ezydesk-ui`

Files read in full: `ROOT/src/pages/crm/{index.jsx, Contacts.jsx, Records.jsx, Email.jsx, Capture.jsx, data.js, links.js, flash.jsx, crm.css}`, `ROOT/src/nav.js`, `ROOT/src/menu.js`, `ROOT/DESIGN.md`.

Targets checked by reading: `inbox/index.jsx`, `inbox/ContactPanel.jsx`, `inbox/data.js`, `tickets/RequestList.jsx`, `tickets/data.js`, `calendar/Week.jsx`, `calendar/Recordings.jsx`, `calendar/data.js`, `components/ui.jsx` (Table, Segmented, Switch, Drawer, ListItem).

Paths below are relative to `ROOT/src/pages/` unless stated.

## A. Feature inventory and realism

### Contacts list (`crm/Contacts.jsx`)

- Table of contacts with per-product status columns (Acme CRM / Pay / Store), owner, lead score, last activity, country. **Realistic** (per-product status is unusual but coherent; HubSpot does this with lifecycle properties per business unit).
- Segment rail (8 fixed segments) + search + product / status / owner filters + "N of M" count. **Realistic.**
- New segment builder: all/any match, conditions on contact fields, app attributes/events, ecommerce data; "About N contacts match". **Realistic** as a feature (Klaviyo, Customer.io, Intercom). **Unrealistic** in behaviour: count is `214 - conditions*61`, so it falls when you add conditions even with "any" selected (should rise); saved segment shows "Members are being calculated" forever and never resolves; a saved segment cannot be used in the campaign builder (builder reads the static SEGMENTS).
- "Hot leads (score 60+)" segment excludes Leo Brandt (score 71). **Unrealistic** (contradictory data, `crm/data.js` c7).
- Import CSV, 3 steps (file, column mapping, result with created/updated/skipped, dedupe by email). **Realistic** (HubSpot, Pipedrive). File is pre-picked; no real upload.
- Add contact modal (name, email, company, product, status, owner). **Realistic.** Unrealistic details: saves with empty name/email ("New contact", "—"), no duplicate-email check although email is the identity key, every new contact gets lead score 10 even when status is Client (page says scoring applies to leads and trials only).
- Scale mismatch: 12 contacts in the list vs campaign audiences of 1,240 / 2,030 and 823 scored leads. **Unclear** (prototype data, but it reads as contradictory).

### Contact record (`crm/Contacts.jsx` ContactRecord)

- Header actions: Email, Open chat, Meeting menu (send booking link x2, start meeting now, schedule with Google Meet), Create deal. **Realistic.**
- Status by product, changeable from a menu, logged to the timeline. **Realistic.**
- About, custom fields, "User attributes from your app" (plan, signup, last seen, events from identify call). **Realistic** (Intercom, Customer.io). All read-only: owner, company, phone cannot be edited. **Unrealistic** for a CRM record.
- Note composer (amber notes) + activity timeline with tabs All / Chats / Emails / Meetings / Requests / Deals / Notes, links to recording, transcript, request, deal, thread. **Realistic** (HubSpot timeline).
  - Timeline is not chronological: c1 has 12 Nov 14:40 after 10 Nov; c11 has 6 Nov after 29 Oct. **Unrealistic.**
  - c11 "WhatsApp campaign" entry has kind `email` (mail icon, listed under Emails). **Unrealistic.**
  - Trial dates contradict: timeline says trial started 2 Nov for 14 days (ends 16 Nov), status chip says "3d left" on 17 Nov, automations say ends 20 Nov.
- Orders panel for store customers (orders, total spent, last order, abandoned cart, tracking numbers; "refunds are done from the inbox"). **Realistic** (Klaviyo, Gorgias/Shopify sidebar).
- Deals panel, Company panel, Follow-up tasks (check off, add by Enter), Channels used, Linked (thread, requests, next meeting). **Realistic.**
- Email modal: From, To, template picker with merge fields, subject, body; "opens and replies are tracked on this timeline". **Realistic** (HubSpot/Close one-to-one email with tracking). Bug: `fill()` does not replace `{{meeting_recording}}` / `{{meeting_action_items}}`, so "Demo recap" would send raw tokens.
- Create deal modal (pipeline, stage with probability, product, value). **Realistic.** Deal name is read-only and close date is hard-coded "31 Dec".
- Missing from the record and expected in any real CRM: edit fields, delete, merge, marketing consent per channel (campaigns depend on "opted in" counts that no contact carries). **Unrealistic** by omission.

### Companies (`crm/Records.jsx`)

- Table (status, health, contacts avatars, open requests, owner, country), search, health filter, drawer with stats, contacts, deals. **Realistic.**
- "Accounts grouped from contacts by email domain". **Realistic** (HubSpot auto-associates by domain). But "Add company" never attaches existing contacts by domain although its hint says so. **Unrealistic** behaviour.
- Health (Healthy / Watch / At risk / New): no source or rule shown. **Unclear.**
- Emma Clarke / Omar Haddad use gmail/outlook: correctly have no company. **Realistic.**

### Deals (`crm/Records.jsx`)

- Two pipelines (New business, Expansion) with stage probabilities, kanban drag-and-drop, column totals. **Realistic** (Pipedrive, HubSpot).
- KPI row: open pipeline and weighted forecast are computed (**Realistic**); "Won this month" sums every won deal regardless of date, "+18% vs Oct" and "Win rate 34%" are static and identical for both pipelines. **Unrealistic** data.
- Drop on Lost asks for a loss reason. **Realistic** (Pipedrive, HubSpot).
- Drop on Won: toast "Project and its board were created", card shows "Project: X". **Realistic** as an automation (Pipedrive markets auto-launched projects; commonly done via automation). In the prototype no project exists (no "Hoshi onboarding" anywhere in `projects/`).
- Deal drawer: value, probability, close date, stage select, contact, company, product, owner, next step, loss reason, Mark lost / Mark won. **Realistic**, but every field except stage is read-only. **Unrealistic.**
- Deal activity list is hard-coded ("6 Nov Stage changed", "2 Nov Deal created from chat") for every deal, including one created seconds ago. **Unrealistic** (impossible data).
- New deal modal (contact, product, stage, value, expected close as free text). **Realistic** except close date is a text box and a deal cannot exist without one of the 12 static contacts.
- Missing: list/table view, owner filter, search, edit deal, delete deal.

### Campaigns (`crm/Email.jsx`)

- List with tabs All / Sent / Sending / Scheduled / Drafts, channel filter, metrics columns (open/read, click, reply, opt-out). **Realistic.**
- KPI row (messages sent, avg open/read, replies to inbox, opt-outs): static. **Realistic** as a concept.
- Drawer: stats, A/B subject result, top links, "Replies go to the inbox", Duplicate, Edit draft / Edit. **Realistic.**
  - "Top links" are hard-coded per channel; Messenger and every email campaign show the same links. **Unrealistic** data.
  - A/B winner already declared on cp3 while status is "Sending" to 38 contacts (20% test = about 8 people). **Unrealistic.**
- Email: unsubscribe link added to every email, open and click tracking, A/B subject test (20% split, winner by opens after 4 hours). **Realistic** (Mailchimp, Brevo).
- Email reply rate as a campaign metric. **Realistic** (Crisp and Intercom route campaign replies into the inbox).
- WhatsApp: approved Meta templates only, opt-in only, variables `{{1}}`.., phone preview, pending template disabled, reply opens a 24-hour window. **Realistic** and correct per Meta rules (Brevo, Klaviyo, WATI do the same).
  - Not shown: no Delivered / Failed metric. Meta withholds some marketing templates per user (error 131049), so "sent" never equals "delivered". **Unrealistic** by omission.
  - Not shown: Meta does not deliver marketing templates to US numbers (Brevo help states this); the builder has no country caveat.
  - Sender list has Acme Store and Acme Pay numbers but the `trial_ending` template is for Acme CRM (its number +1 415 555 0178 exists only in `settings/channels.jsx`).
- SMS: via Twilio, consent only, "Reply STOP" appended, quiet hours 21:00 to 08:00 contact time, no open rate (shows Delivered instead). **Realistic** (Klaviyo quiet hours, Twilio STOP handling).
  - Segment counter uses `ceil(length/160)`. **Unrealistic**: concatenated SMS carry 153 GSM-7 characters per segment (67 for UCS-2), so 161 to 306 characters is 2 segments but 307 to 320 is 3, and any emoji switches to 70/67.
  - "Delivered 98.4%" is hard-coded for every SMS campaign.
  - cp7 "Payout schedule change" is an Acme Pay campaign but the only SMS sender is "Acme Store".
  - US long-code sending needs A2P 10DLC registration; not represented (not searched, known Twilio requirement).
- Messenger: only people who opted in to marketing messages from the Page; button; read rate. **Realistic** (Meta Marketing Messages API for Messenger, opt-in required; ManyChat ships it). Not shown: Meta's per-subscriber send cooldown.
- Builder "Send in each contact's timezone" switch is on by default and stays on with "Send now". **Unrealistic**: Mailchimp Timewarp needs scheduling at least 24 hours ahead; local-time delivery cannot combine with send-now.
- Audience step numbers are static ("1,240 contacts · 18 excluded", "N of 1,240 can receive this") whatever segment or product status is picked; saved audience is always "<segment> · 1,222" for email. **Unrealistic** data ("Trials ending this week · 1,222").
- Schedule / Send now / Save draft available from the first step with no name, content or confirmation. **Unrealistic** (every vendor validates and confirms a send).
- No way to cancel or pause a Scheduled or Sending campaign, no delete, no test send. **Unrealistic** by omission.

### Sequences (`crm/Email.jsx`)

- List + detail with stats (enrolled, replied, meetings booked, reply rate), Pause / Activate. **Realistic** (HubSpot, Close).
- Flow: trigger, steps (email, wait variants, condition, task for owner), "Exits on reply, meeting booked, or unsubscribe". **Realistic** (HubSpot sequences unenroll on reply or meeting booked; Customer.io "Wait until" with max time).
- "Sent from the rep's own mailbox, lands in their Sent folder". **Realistic** (HubSpot, Close).
- Add step menu (Email, Task, Condition, 6 wait types), remove step. **Realistic** as a list; **Unrealistic** in that a step cannot be edited after adding (no template choice, no wait length, no condition), cannot be reordered, and the trigger is fixed text.
- Per-step open rate `[62,48,41,37][i%4]` shows on brand-new steps and on sequences with 0 enrolled. **Unrealistic** (impossible data).
- Reply rate = replied / currently enrolled (12/46). **Unclear** (replied contacts have exited, so the denominator is wrong).
- Settings tab: send-from, 4 stop rules, sending window. **Realistic.** "Stop when the contact opens a chat". **Unclear** (plausible for a combined inbox product; not found in a named product).
- Enrolled tab: contact, current step, next send, state (Active / Replied / Bounced). **Realistic.** No way to enroll anyone.
- Step templates named "Demo questions", "Proposal", "Changelog digest", "Partner kit", "Import tips" partly do not exist in TEMPLATES. **Unrealistic** data.

### Templates (`crm/Email.jsx`)

- Folder list with search, usage and open rate, inline name edit, folder, subject, body, merge-field chips, Edit / Preview, Save. **Realistic** (HubSpot templates show usage and open rate).
- `{{meeting_recording}}` and `{{meeting_action_items}}` merge fields. **Unclear** (not found in a named CRM; plausible for a product with native meetings).
- "Write with AI": one button, returns the same Acme CRM trial text for every template including "Partner intro". **Unrealistic** output.
- Plain text only: no rich text, HTML, images, attachments, footer. **Unrealistic** for campaign templates (every email vendor ships a block editor); fine for sequence/one-to-one templates.
- No delete, duplicate or new folder. WhatsApp templates are not managed here.

### Forms (`crm/Capture.jsx`)

- List (status, on submit, product, submissions 30d, conversion), recent submissions. **Realistic** (HubSpot forms).
- Drawer: Fields (remove, add), On submit (create/update contact by email, product, status, owner incl. round-robin, add to sequence, also create deal/request/card, lead score, after-submit booking page), Embed (script + hosted link), Pause / Publish, Save. **Realistic.**
- One `fields` state shared by all forms: every form shows the same fields. **Unrealistic.**
- "Add field" always adds "Phone"; fields cannot be edited (label, type, required, mapping); grip handle does not drag.
- "Show consent checkbox (by visitor country)". **Unclear** (HubSpot has consent options on forms; geo-conditional display not verified).
- Submissions "Ivo Novak" and "Mei Lin" say "Contact created" but no such contact exists. **Unrealistic** data.
- No spam protection, no double opt-in, no form preview.

### Lead scoring (`crm/Capture.jsx`)

- Rules grouped Fit / Engagement / Decay with points and on/off; add custom rule; hot threshold slider; "when a lead gets hot" actions; score distribution; top scored list; Save and rescore. **Realistic** (HubSpot fit + engagement scores with decay; ActiveCampaign; Zoho).
- Distribution totals 823, matching the "Rescoring 823" toast. Consistent.
- No score ceiling defined while bars assume 0 to 100. **Unclear.**
- No delete for rules; the four hot-lead switches and threshold have no effect elsewhere.

## B. Improvements (each shipped by a named product)

### Contacts

1. Bulk select + bulk actions (edit property, assign owner, add to segment, enrol, delete) and "Export view" on the contacts table. HubSpot. [bulk-edit-records](https://knowledge.hubspot.com/records/bulk-edit-records), [view-and-filter-records](https://knowledge.hubspot.com/records/view-and-filter-records)
2. Merge contacts / duplicates manager (DESIGN.md already names "Merge contacts"; inbox has a duplicate suggestion but CRM has no merge). HubSpot. [manage-duplicate-records](https://knowledge.hubspot.com/records/manage-duplicate-records)
3. Per-channel consent block at the top of the contact record (email, SMS, WhatsApp: subscribed / never subscribed / unsubscribed, with date and method). Klaviyo. [Understanding consent in profiles](https://help.klaviyo.com/hc/en-us/articles/360037101072-Understanding-consent-in-profiles)
4. "Enroll in sequence" on the contact record and as a bulk action on the list; "Unenroll" on the record. HubSpot. [enroll-contacts-in-a-sequence](https://knowledge.hubspot.com/sequences/enroll-contacts-in-a-sequence), [unenroll-from-sequence](https://knowledge.hubspot.com/sequences/unenroll-from-sequence)
5. Lead score card on the contact record with score history and the events that changed it. HubSpot. [lead-score-history-and-performance](https://knowledge.hubspot.com/scoring/lead-score-history-and-performance)
6. Saved, editable views/segments (edit and delete a saved segment; only the creator can overwrite, others clone). HubSpot. [view-and-filter-records](https://knowledge.hubspot.com/records/view-and-filter-records)

### Companies

7. Setting to auto-create and associate companies by email domain, with an excluded-domains list and "apply to existing contacts" choice (replaces the unexplained subtitle; make Add company actually attach matching contacts). HubSpot. [automatically-create-and-associate-companies-with-contacts](https://knowledge.hubspot.com/object-settings/automatically-create-and-associate-companies-with-contacts)

### Deals

8. Rotting / idle-deal indicator per stage (days without activity, card turns red). Pipedrive. [the-rotting-feature](https://support.pipedrive.com/en/article/the-rotting-feature)
9. Table view alongside the board with checkboxes for bulk edit. HubSpot. [bulk-edit-records](https://knowledge.hubspot.com/records/bulk-edit-records)
10. Required fields per stage: moving a deal prompts for missing properties; close date auto-set to today on Won/Lost. HubSpot. [how-to-create-deal-stage-dependencies-in-hubspot](https://www.spotdev.co.uk/blog/how-to-create-deal-stage-dependencies-in-hubspot), [hubspots-default-deal-properties](https://knowledge.hubspot.com/deals/hubspots-default-deal-properties)
11. Won deal launches a real project from a template (make the "Project created" toast open an actual board). Pipedrive Projects. [project-management-automation](https://www.pipedrive.com/en/products/project-management-software/project-management-automation)

### Campaigns

12. "Send test" before scheduling, and "Unschedule" (returns a scheduled campaign to draft). Mailchimp. [create-action-test](https://mailchimp.com/developer/marketing/api/campaigns/create-action-test.md), [create-action-unschedule](https://mailchimp.com/developer/marketing/api/campaigns/create-action-unschedule/llms.txt)
13. Contact-timezone sending only when scheduled 24 hours or more ahead; disable the switch for "Send now". Mailchimp Timewarp. [Use Timewarp](https://mailchimp.com/help/about-geolocation/), [create-action-schedule](https://mailchimp.com/developer/marketing/api/campaigns/create-action-schedule/llms.txt)
14. A/B test: choose test size, winner metric (open rate, click rate, manual) and wait time instead of fixed 20% / 4 hours. Mailchimp. [about-ab-tests](https://mailchimp.com/help/about-ab-tests/)
15. WhatsApp template management inside Campaigns (create, submit to Meta, see Approved / Rejected with reason; unapproved cannot be scheduled) and a campaign stats screen with read and unsubscribed counts that open the contact list behind each number. Brevo. [Create a WhatsApp template](https://help.brevo.com/hc/en-us/articles/12941559878290), [WhatsApp campaign statistics](https://help.brevo.com/hc/en-us/articles/4456442559762)
16. WhatsApp: show Delivered / Failed and the "not delivered to protect ecosystem" reason; warn that marketing templates are not delivered to US numbers. WATI (error 131049 handling), Brevo (US restriction). [whatsapp-error-131049](https://www.wati.io/en/blog/whatsapp-error-131049/), [Brevo WhatsApp campaigns](https://help.brevo.com/hc/en-us/articles/9722708011026)
17. SMS composer: real segment counter (160/153 GSM-7, 70/67 UCS-2, emoji switches encoding) with per-contact segment cost. Twilio. [what-sms-character-limit](https://twilio.com/docs/glossary/what-sms-character-limit)
18. Messenger: collect the marketing-message opt-in inside the 24-hour window and show per-subscriber send cooldown. Meta Marketing Messages API (used by ManyChat). [marketing-messages](https://developers.facebook.com/docs/messenger-platform/marketing-messages), [how-to-send-a-manychat-broadcast](https://manychat.com/blog/how-to-send-a-manychat-broadcast/)
19. Export campaign analytics (opened, clicked, unsubscribed recipients). Crisp. [how-to-export-campaign-analytics-from-crisp](https://help.crisp.chat/en/article/how-to-export-campaign-analytics-from-crisp-1dj1z20/)
20. Block (drag-and-drop) email editor with desktop/mobile preview and test send for campaign emails. Brevo. [Preview and test](https://help.brevo.com/hc/en-us/articles/4741964626066), [About sections and content blocks](https://help.brevo.com/hc/en-us/articles/360016873319)

### Sequences

21. Editable "Wait until" step: conditions (attribute, event, segment, message) with a max time and multiple paths. Customer.io. [wait-until](https://docs.customer.io/journeys/wait-until/)
22. Per-sequence toggles for "unenroll when contact replies" and "when contact books a meeting" that are actually saved (the Settings tab exists but is not persisted). HubSpot. [unenroll-from-sequence](https://knowledge.hubspot.com/sequences/unenroll-from-sequence)

### Forms

23. CAPTCHA / spam protection toggle on each form. HubSpot (invisible reCAPTCHA), Brevo (reCAPTCHA or Turnstile). [prevent-spam-form-submissions](https://knowledge.hubspot.com/forms/prevent-spam-form-submissions), [Protect your forms from bots](https://help.brevo.com/hc/en-us/articles/19591451188114)
24. Double opt-in confirmation email for newsletter forms. Brevo, HubSpot. [Brevo double opt-in](https://help.brevo.com/hc/en-us/articles/27353832123026), [set-up-double-opt-in-for-emails](https://knowledge.hubspot.com/email/set-up-double-opt-in-for-emails)

### Lead scoring

25. Separate Fit and Engagement scores that can be combined, with automatic decay on engagement only. HubSpot. [build-lead-scores](https://knowledge.hubspot.com/scoring/build-lead-scores)

## C. Connections

### Inbound to CRM

| From | Link | Verdict |
|---|---|---|
| `inbox/ContactPanel.jsx:205` "Open in CRM" | `/crm/contacts?q=<email>` | Works for the 9 inbox people who exist in CRM (Priya, John, Marco, Ana, Sam, Yuki, Grace, Emma, Hana). Broken for about 14 others (Nadia Hussain, Elena Petrova, Tom Becker, David Kim, Ravi Kumar, Ivan Petrov...): inbox panel shows CRM plan/owner/deal/score for them, CRM shows "No contacts match". |
| inbox to `/crm/contacts?id=` | not used anywhere in `src/pages/inbox` (only `?q=`) | `Contacts.jsx` reads both `id` and `q` (lines 65-71): `id` opens the record; `q` opens the record on one exact email/name match, otherwise pre-fills search. |
| Inbox CRM facts vs CRM record | (data) | Broken data: Marco Rossi inbox "Business · 12 seats, owner Sara, score 71" vs CRM "Enterprise, owner Rafi, no score, 120 seats"; Sam Patel "Lead · $12,400, score 58" vs CRM deal $14,000, score 64; Yuki "Expansion · $38,000, score 91" vs CRM deals $21,000 / $12,500, no score; John Carter "Growth · $80/mo" vs "Business"; Grace "Business · 6 seats, Sara" vs "Starter, Tanvir"; Ana owner Arif vs Tanvir. |
| Inbox "Convert to paid" / edit CRM fields (`ContactPanel.jsx`) | (state) | Changes inbox state only; CRM never sees it (no shared store). Broken. |
| `tickets/RequestDetail.jsx:275` contact name | `/crm/contacts?q=<email>` | Works (request contacts come from the 6 CUSTOMERS, all in CRM). |
| `calendar/Week.jsx:199`, `Bookings.jsx:60/81`, `Recordings.jsx:123` | `contactHref(name)` to `?id=` or `?q=name` | Works. |
| `calendar/Recordings.jsx:130` deal link | `/crm/deals?id=` | Works (Deals reads `id`, switches to the deal's pipeline). |
| `home/linkables.js` | `/crm/deals?id=`, `/crm/contacts?id=` | Works. |
| `home/data.js` w4, w9 | `/crm/deals` with no id | Broken: w4 cites "Deal $12,400" (CRM has $14,000); w9 cites Elena Petrova / Fjord Tech $7,200, no such deal. |
| `home/data.js` w14 | `?q=priya%40kitehq.com` | Works. |
| `home/data.js` w18 | `/crm/companies` with no id (Rossi Labs is co3) | Broken (lands on list). |
| `home/calData.js` "Open contact" | `/crm/contacts`, no contact | Broken. |
| `layout/parts.jsx:152` global search result | `?q=priya@kitehq.com` | Works. |
| `layout/parts.jsx:224` Create > Contact | `/crm/contacts` | The created contact is not added to the CRM list (no shared store). Broken. |
| `messages/parts.jsx:133` contact reference | `/crm/contacts` with no contact | Broken. |
| `meeting/index.jsx:346` "Open contact in CRM" | `/crm/contacts` with no id (panel is about Priya) | Broken. |
| `docs/index.jsx:105`, `projects/CardDrawer.jsx:40`, `home/links.js:17` | `?q=<name>` | Works when the name is one of the 12 contacts, otherwise empty list. |
| `ai/data.js`, `automations/data.js` | `?q=<email>`, `/crm/deals?id=d8`, `d6` | Works. |
| `portal-admin/index.jsx:69` | `contactHref` | Works. |
| `settings/data.jsx:49` Imports ("CRM contacts", "CRM companies") | (none) | Second import path, no link to or from the CRM Import CSV modal. Missing. |
| `reports/Work.jsx` "CRM & email" | (none) | No link to or from CRM pages; its sequence names ("Trial day 3 check-in"...) do not exist in CRM. Missing / inconsistent. |
| automations template "Trial follow-up sequence" | (none) | No link to CRM Sequences. Missing. |

### Outbound from CRM

| From | Target | Verdict |
|---|---|---|
| Contact "Open chat", Linked thread, timeline "Open thread" | `/inbox/<product\|snoozed\|resolved>?thread=<id>` | Works (`inbox/index.jsx:76` reads `thread`). Button disabled with a title when no thread. |
| Contact timeline / Linked requests | `/tickets/all-open?request=<id>` | Works (`RequestList.jsx:41` reads `request` in any view; #1030, #1019 exist). |
| Contact timeline Recording / Transcript | `/calendar/recordings?id=m1(&tab=transcript)` | Works (`Recordings.jsx:17-18`). |
| Contact "Next meeting" | `/calendar/week?event=<id>` | Works (`Week.jsx:37`). |
| Contact "Schedule with Google Meet" | `/calendar/week?new=1&with=<name>&where=meet` | Works (`Week.jsx:45-47`, prefilled). |
| Contact "Start EzyDesk meeting now" | `/meeting/room` | Broken: meeting page reads `m`, `host`, `when` only, opens the default demo meeting, not one with this contact. |
| Contact "Send booking link" | Toast + timeline entry only | Toast only; always "sent from rafi@acme.com". |
| Contact Email modal | Timeline entry + toast | "Replies come back to the inbox" but no thread is created. Toast only. |
| Contact notes "Agents also see them in the chat thread" | (inbox) | Not wired to inbox. Broken promise. |
| Contact tasks "also show in each owner's My work" | (home) | TASKS are not in home data (only "Send SSO setup docs" exists there, from the meeting). Broken promise. |
| Contact Create deal | DEALS (mutation) | Appears on the board in this session. Works. |
| Contact Company "Open" | `/crm/companies?id=` | Works. |
| Contact Orders panel | (none) | No link to an order or to the Shopify/inbox order view; tracking number shows an external-link icon but is not a link. Missing. |
| Company drawer contacts / deals | `contactHref` / `dealHref` | Works. |
| Company "Open requests" count | (none) | Number only, no link to requests filtered by company. Missing. |
| Deal drawer contact | `contactHref` | Works; for "Tom Hale" (Orbit Labs, not a contact) lands on an empty list. |
| Deal drawer company | `/crm/companies?id=` | Works when the company exists; "Brightway", "Orbit Labs" are plain text. Partial. |
| Deal drawer recording | `/calendar/recordings?id=` | Works (matched by deal name). |
| Deal won "Open in Projects" | `/projects/everything` | Broken: generic page, no such project or board exists. |
| Deal "Next step" (e.g. "Demo · Thu 19 Nov") | (none) | Text only, not linked to the calendar event e12. Missing. |
| Campaign "View replies in the inbox" | `/inbox/mine?campaign=<id>` | Works for cp1, cp3, cp8 (`inbox/index.jsx:77`, threads t23, t22, t21, filter chip shown). Empty state for cp5, cp7 and any new "Sending" campaign (link still shown because reply is 0, not null). |
| Campaign builder WhatsApp "New templates go to Meta for review" | (none) | No link to `settings/channels.jsx` templates; CRM uses its own WA_TEMPLATES list. Missing (whether the two lists match was not checked). |
| Campaign builder email Template select | (none) | Does not load the template. Broken. |
| Sequence enrolled row | `contactHref` | Works; toast for Mei Lin. |
| Sequence step "Template: X" | (none) | Not linked to Templates. Missing. |
| Templates "Used 412x" | (none) | Not linked to the campaigns/sequences using it. Missing. |
| Form submissions | `/crm/contacts?id=` or `?q=email` | Sam, Leo: works. Ivo Novak, Mei Lin: empty list although result says "Contact created". Broken. |
| Form "Also create: Request / Deal / Card", "After submit: booking page", "Add to sequence" | (none) | Select options only, no link. Missing. |
| Forms overlap | (none) | Three separate form builders (`crm/forms`, `tickets/forms`, `calendar/routing`) with no cross-reference. Missing. |
| Lead scoring "Top scored" | `contactHref` | Works. |
| Lead scoring hot actions ("Move chat to priority in the inbox", "Create a follow-up task") | (none) | Switches only. Missing. |
| Campaigns tab "Messages and triggers" (`menu.js:42`) | `/settings/messaging` | No reference from the campaign pages. Works as navigation only. |

## D. UX issues

### Bugs

- Page crash: `crm/Records.jsx` NewDeal keeps `f.stage` after close. Pick stage "Demo" in New business, switch to Expansion, create a deal: stage `demo` is not in Expansion, deal sits in no column and `prob()` (line 135) throws on `undefined.prob`.
- Campaign edit loses data: CampaignBuilder (`Email.jsx:139-150`) loads only channel and name from the draft. Editing "Black Friday early access" resets date to 2026-12-01 10:00, audience to "All contacts", WhatsApp template to bf_early_access, and saving overwrites them.
- Email content in the builder is `defaultValue` (uncontrolled): subject, body, template, sender, product status are never saved.
- New campaigns always get product "Acme CRM" (`Email.jsx:159`), even when sent from the Acme Store WhatsApp number.
- Forms share one `fields` state (`Capture.jsx:27`); "New form" trims the fields of every form to two.
- Deals opened with `?id=` for a deal in the other pipeline after mount: drawer opens over the wrong board (pipeline is only derived at first render).
- Unknown `?id=` on contacts, companies, deals: silently shows the list, no "not found" state.

### State lost

- No CRM store. Added contacts, status changes, notes, tasks, segments, campaigns, sequences, templates, forms and score rules live in component state and vanish on leaving the page. Only deals survive (`DEALS.unshift`). Notes and timeline entries vanish even on going back to the list (ContactRecord state).
- A contact added in the list cannot be picked in New deal (reads static CONTACTS) and cannot be reached by links.

### Dead or fake controls

- Sequences Settings tab: selects and four switches change nothing and there is no Save.
- Lead scoring: hot threshold and four action switches only affect the flame icon and bar colour.
- Forms "On submit" tab: seven selects with no effect; "Contact" and "Lead score" selects have one option each.
- Forms grip handle (no drag); Import modal step-1 selects and step-2 mapping (no effect).
- Templates "Save", Forms "Save", "Save and rescore": toast only (edits are already live). No dirty state.
- Orders tracking number: external-link icon, not a link.
- Templates "Owner" is a read-only input that looks editable; contact Email "To" likewise.

### Missing actions

- No edit / delete anywhere: contacts, companies, deals, campaigns, sequences (cannot even rename "Untitled sequence"), templates, forms, score rules, segments.
- No undo on destructive one-click actions (remove sequence step, remove form field, remove condition), although DESIGN.md asks for Undo in toasts.
- No confirmation before "Send now" to the whole audience.
- No validation: Add contact (empty name/email), New deal value, campaign name/content, form with zero fields.

### Inconsistent patterns

- Detail view: contact opens a full page with a back button; company, deal, campaign and form open a drawer; sequence and template use a split view.
- URL state: contacts, companies and deals put the open record in the URL; campaigns, forms, sequences and templates do not (not linkable, lost on refresh).
- Filters: contacts use selects, companies use chip tabs (Segmented), campaigns use underline tabs + a select.
- Wizard: Import uses numbered steps with Back / Continue; campaign builder uses free tabs with Send always enabled.
- "Add contact" / "Add company" vs "New deal" / "New campaign" / "New sequence" / "New template" / "New form". The contact record says "Create deal", the board says "New deal", and the two modals differ (one picks pipeline, the other a contact and close date).
- Sidebar says "Customers"; `nav.js` section, search copy and buttons say "CRM" ("Open in CRM").
- Templates variable chips append to the end of the body, not at the cursor, and cannot go into the subject.
- Templates search can hide the selected template while the editor still shows it; empty folders keep their heading; no "no results" state.

### DESIGN.md breaches

- "One-line rows only" in tables: Contacts (name + email), Companies (name + domain), Campaigns (name + audience), Forms (name + where) all use two-line cells.
- Table spec (toolbar with Filter and Export, footer with bulk actions and page arrows): CRM tables have no Export, no checkboxes, no footer, no pagination.
- "Never put click handlers on a div": `.crm-deal` cards (`Records.jsx:182`, no role, no keyboard focus), `.crm-mini-card` (div with `role="link"`), table rows (`tr onClick`, not focusable: contacts, companies, campaigns and forms cannot be opened by keyboard).
- Page tabs vs mode tabs: Companies health filter and Deals pipeline switch what a list shows but use chip tabs; the campaign builder and form drawer use underline page tabs as steps/sections.
- Button copy "start with a verb and be specific": "Meeting", "Email", "Recording", "Transcript", "Open", "Done", "Save", "Continue".
- "Badges only when they matter": every sequence row carries an "Active" badge; every contact row carries up to three status chips.
- Raw `<select className="select">` used beside the kit `Select` (`Contacts.jsx:181, 186, 257, 260, 578`; `Records.jsx:210, 264`; `Email.jsx:68, 218, 229`).
- Inline `style={{ width: 22 }}`, `gap: 6`, `marginTop: 2` hard-coded in `Contacts.jsx`, `Records.jsx` (rule: no hard-coded sizes outside tokens).

### Empty / error states

- Timeline empty state has a title only (`<Empty title="Nothing here yet" />`), no sentence or action.
- "No contacts match" after an inbox "Open in CRM" miss offers no "Add this contact".
- Forms list and sequences list have no empty state; campaign builder has no error state for a WhatsApp number with no approved template.
- Custom segment empty state claims calculation is in progress and never changes.

### Phone

- Deals: HTML5 drag-and-drop does not work on touch; the only way to move a deal is the Stage select in the drawer. `.crm-fill` forces min-height 560px under a four-cell KPI row.
- Contacts table has 9 columns (3 product columns) and relies on horizontal scroll; segment rail becomes a wrapping row of 9 buttons above it.
- Templates and Sequences stack the whole list above the editor below 1000px; the editor is off-screen after selecting an item.
- `.crm-cond` drops to two columns at 600px, leaving the remove button alone on a third row.
- Campaign builder: 680px modal with four tabs and a 230px phone preview; the preview stacks under the form at 700px (acceptable), footer buttons stay.
- Lead scoring rule row (switch + label + 64px input + unit) squeezes the label on narrow screens; custom rule input gets very small.

## Not checked

- Nothing was run in a browser; all findings are from reading code. Phone findings come from `crm.css` breakpoints, not a device.
- Whether WA_TEMPLATES in `crm/data.js` match the template list in `settings/channels.jsx`.
- Create > Contact flow in `layout/parts.jsx` was read only at the lines cited, not end to end.
- `reports/Work.jsx` CRM report was only grepped for links and names.
- Realism items marked Unclear were not resolved by search: geo-conditional consent checkbox, meeting merge fields, "stop when contact opens a chat", company health scoring.
- A2P 10DLC requirement for US SMS is stated from prior knowledge, not searched.
- Pipedrive "deal won creates project": Pipedrive's product page confirms projects launch automatically from deals; the exact native trigger was not confirmed.
- HubSpot required-stage-properties source is a partner blog, not HubSpot's own article.
- Mailchimp's 24-hour Timewarp rule was found on the French help page and a QuickBooks mirror, not the current English page.

## Sources

- [mailchimp.com/help/about-geolocation](https://mailchimp.com/help/about-geolocation/)
- [mailchimp.com/fr/help/use-timewarp](https://mailchimp.com/fr/help/use-timewarp/)
- [Mailchimp API: schedule campaign](https://mailchimp.com/developer/marketing/api/campaigns/create-action-schedule/llms.txt)
- [Mailchimp API: send test email](https://mailchimp.com/developer/marketing/api/campaigns/create-action-test.md)
- [Mailchimp API: unschedule campaign](https://mailchimp.com/developer/marketing/api/campaigns/create-action-unschedule/llms.txt)
- [mailchimp.com/help/about-ab-tests](https://mailchimp.com/help/about-ab-tests/)
- [Meta: Messenger Marketing Messages](https://developers.facebook.com/docs/messenger-platform/marketing-messages)
- [Meta: Messenger Platform policy overview](https://developers.facebook.com/docs/messenger-platform/policy/policy-overview)
- [ManyChat: how to send a broadcast](https://manychat.com/blog/how-to-send-a-manychat-broadcast/)
- [Twilio: SMS character limit](https://twilio.com/docs/glossary/what-sms-character-limit)
- [WATI: WhatsApp error 131049](https://www.wati.io/en/blog/whatsapp-error-131049/)
- [Vonage: WhatsApp per-user marketing template limits](https://api.support.vonage.com/hc/en-us/articles/17270698783516-WhatsApp-Per-User-Marketing-Template-Messaging-Limits)
- [Brevo: WhatsApp campaigns](https://help.brevo.com/hc/en-us/articles/9722708011026)
- [Brevo: create a WhatsApp template](https://help.brevo.com/hc/en-us/articles/12941559878290)
- [Brevo: WhatsApp campaign statistics](https://help.brevo.com/hc/en-us/articles/4456442559762)
- [Brevo: preview and test](https://help.brevo.com/hc/en-us/articles/4741964626066)
- [Brevo: sections and content blocks](https://help.brevo.com/hc/en-us/articles/360016873319)
- [Brevo: protect forms from bots](https://help.brevo.com/hc/en-us/articles/19591451188114)
- [Brevo: double opt-in](https://help.brevo.com/hc/en-us/articles/27353832123026)
- [HubSpot: unenroll from sequence](https://knowledge.hubspot.com/sequences/unenroll-from-sequence)
- [HubSpot: enroll contacts in a sequence](https://knowledge.hubspot.com/sequences/enroll-contacts-in-a-sequence)
- [HubSpot: build lead scores](https://knowledge.hubspot.com/scoring/build-lead-scores)
- [HubSpot: lead score history and performance](https://knowledge.hubspot.com/scoring/lead-score-history-and-performance)
- [HubSpot: manage duplicate records](https://knowledge.hubspot.com/records/manage-duplicate-records)
- [HubSpot: bulk edit records](https://knowledge.hubspot.com/records/bulk-edit-records)
- [HubSpot: view and filter records](https://knowledge.hubspot.com/records/view-and-filter-records)
- [HubSpot: automatically create and associate companies with contacts](https://knowledge.hubspot.com/object-settings/automatically-create-and-associate-companies-with-contacts)
- [HubSpot: default deal properties](https://knowledge.hubspot.com/deals/hubspots-default-deal-properties)
- [SpotDev: deal stage dependencies in HubSpot](https://www.spotdev.co.uk/blog/how-to-create-deal-stage-dependencies-in-hubspot)
- [HubSpot: prevent spam form submissions](https://knowledge.hubspot.com/forms/prevent-spam-form-submissions)
- [HubSpot: set up double opt-in for emails](https://knowledge.hubspot.com/email/set-up-double-opt-in-for-emails)
- [Pipedrive: the rotting feature](https://support.pipedrive.com/en/article/the-rotting-feature)
- [Pipedrive: project management automation](https://www.pipedrive.com/en/products/project-management-software/project-management-automation)
- [Klaviyo: understanding consent in profiles](https://help.klaviyo.com/hc/en-us/articles/360037101072-Understanding-consent-in-profiles)
- [Customer.io: wait until](https://docs.customer.io/journeys/wait-until/)
- [Crisp: campaigns](https://help.crisp.chat/en/category/campaigns-dq57qn/)
- [Crisp: automated campaigns](https://help.crisp.chat/en/article/how-to-use-automated-campaigns-1ht44u5/)
- [Crisp: export campaign analytics](https://help.crisp.chat/en/article/how-to-export-campaign-analytics-from-crisp-1dj1z20/)
