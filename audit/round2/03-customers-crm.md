CRM round 2 report (area: Customers / CRM, audit/03-customers-crm.md)

1. Built from section B
- B1 Contacts bulk actions: the contacts table now has row checkboxes. With rows selected, a bulk bar appears under the table with: Assign owner, Add to segment, Enroll in sequence, Merge (exactly 2 selected), Export and Delete (confirm). Owner and segment changes have Undo. The toolbar Export is now "Export view". (Contacts.jsx, parts.jsx SelectTable/BulkBar)
- B2 Merge and duplicates: "Manage duplicates" is in the Contacts header "…" menu. It finds pairs by phone, name or email, with Review and "Not a duplicate". The record's "…" menu has "Merge with another contact". The merge dialog lets you pick the primary record; empty fields are filled from the other record. Deals, tasks, sequence enrollments and the timeline move to the kept record, and the other email is kept under "Other emails". A seeded duplicate was added (c29 "P. Mehta", same phone as Priya). Checked in the browser.
- B3 Marketing consent panel on the contact record: Email, SMS and WhatsApp are each Subscribed, Never subscribed or Unsubscribed, with a date and method. It can be changed from a menu, and each change is logged to the timeline.
- B4 Enroll and unenroll: Enroll is in the record's "…" menu and in the contacts bulk bar. A contact can be in only one active sequence at a time. The record shows a Sequences panel with Unenroll (Undo). Enrollments are a shared store (enrollStore), and the Sequences "Enrolled" tab reads it.
- B5 and B25 Lead score: the record has a Lead score panel showing fit, engagement and the history of what changed the score. Seeded histories add up to each contact's score. On the Lead scoring page, the group headers say fit, engagement, and "Decay lowers the engagement score only"; Top scored shows "Fit X · Engagement Y". A "Signed up for a webinar" rule was added.
- B6 Saved segments: segments you created can be edited, copied or deleted from a "…" menu on the rail. A segment created by someone else only offers "Edit a copy" (seeded: "UK and Ireland contacts" by Sara Ali).
- B7 Companies: "Company settings" is in the "…" menu. It has a switch to create companies from email domains, a list of excluded domains, and "Also apply to existing contacts" (with Undo). New contacts and CSV imports get linked automatically. Add company now attaches contacts with a matching domain.
- B8 Idle deals: each stage has an idle limit. Idle cards get a red border and an "Idle N days" line, the drawer shows a warning, and the KPI shows the idle count. Seeded: Lagos Made and Rossi Labs.
- B9 Deals Table view: a Board/Table switch. The table has search, an owner filter, checkboxes, and bulk Change owner, Move to stage and Delete.
- B10 Required fields per stage: moving a deal into a stage that is missing fields opens "Fill in to move to …". Won and Lost set the close date to today. Both are set in "Pipeline settings" (Deals "…" menu).
- B11 Delivery board template: round 1 already creates a real board. I added the delivery board's card list to Pipeline settings, and ensureDealBoard now takes `cards` (data/crm.js).
- B12 Send test is on the builder Content step and in the email preview. Unschedule already existed.
- B13 Contact-timezone sending is only offered when the campaign is scheduled 24 hours or more ahead.
- B14 A/B test options: test group size, winner metric (open, click or manual) and wait time. The drawer copy uses them.
- B15 WhatsApp templates: the builder now reads the one template list in Settings › Channels for the chosen number. Pending and rejected templates are disabled and show their status and reason, with "Fix and resubmit". "Create template" inside the builder submits a new template to Meta for review. Recipient counts are clickable and open the recipients behind each number.
- B16 WhatsApp delivery: the drawer splits "not delivered" into held back by Meta (error 131049) and invalid numbers. Marketing templates show a US-number warning, and those contacts are skipped in the reach count.
- B17 SMS: the hint shows the encoding (GSM-7 or Unicode) and the number of parts. An estimated Twilio cost per contact and in total is shown.
- B18 Messenger: an "Ask for marketing opt-in in Messenger conversations" switch, and frequency-limit copy on the Audience step.
- B19 "Export results" (CSV) in the drawer of sent campaigns. Each recipient list also has its own Export.
- B20 Block email editor for campaign emails: Heading, Text, Button, Image and Divider blocks, which can be added, reordered and removed (Undo). Preview has Desktop and Mobile views.
- B21 "Wait until condition" step: several paths (message, event, segment, attribute), each with a "then", plus a maximum wait and a timeout action. It opens when the step is added.
- B23 Forms: a "Block spam submissions" (invisible reCAPTCHA) switch per form.
- B24 Forms: double opt-in switch and confirmation email choice on the On submit tab (seeded on for Newsletter).

2. AI changes
- The Templates "Write with AI" box (same text for every template) is replaced by a ghost "Rewrite with AI" menu: Make it shorter, Make it friendlier, Make it more formal.
- The output is worked out from the current template's body, with Replace body (Undo), Try again and Discard.
- Each rewrite calls spendCredits(1, 'Reply drafts and rewrites'). If it returns false, it shows "Out of AI credits" with a link to ADD_CREDITS_HREF and nothing runs.
- aiSourceLine with an "AI settings" link is shown under the menu and the draft (shared AiSource in parts.jsx).
- Other AI copy in CRM ("AI notes" and "AI summary" on recordings) is accurate and was left as is.

3. Skipped
- B22 (save per-sequence stop rules): round 1 already persists these settings in the store. Duplicate.

4. Decisions nobody specified
- Email consent default: subscribed if the contact signed up for a product or came from a form, import, sales, Shopify or webinar. Chat-only leads start as "Never subscribed". Explicit seeds for Daniel, Emma (SMS) and Mei Lin.
- I added two templates the seeded campaigns use (bf_early_access, review_request) to Settings' WhatsApp templatesStore at module load (from crm/store.js), so there is one list.
- Default rules:
  - Stage idle limits: 14, 7, 7 and 5 days (New business); 21, 10 and 7 days (Expansion).
  - Proposal needs value and close date; Negotiation also needs next step; Agreed needs value and close date.
- Campaign recipient lists: CRM contacts come first, and the rest of the audience is generated deterministically so the counts and exports match the KPI numbers.
- Merge cannot be undone (HubSpot behaviour). The dialog says so, and its button is the confirm.
- New features sit in "…" menus or open only when selected, to keep screens clean.

5. Needs from others
- src/pages/settings/stores.js (settings agent): add bf_early_access and review_request to the templatesStore seed, and make the channel `meta` template counts live (a1 now has 8). This replaces my load-time insert.
- src/pages/tickets/RequestDetail.jsx:95 and src/pages/tickets/Setup.jsx:27 (requests agent): `const ai = useAi()` should be `const [ai] = useAi()`. useAi returns a tuple; I hit this in CRM, where the line showed "NaN left".
- layout/parts.jsx Create › Contact (lead): optionally call `linkCompanies([c.id])` from pages/crm/store.js after creating a contact, so the "create companies from email domain" setting also applies there.

6. Build
- An earlier full `npx vite build` with most of this work in place passed.
- At the very end the full build fails only on other agents' half-written files:
  - admin: saveDefaultLimits, ../billing/kit
  - home: SUGGESTIONS in calData.js
- A CRM-only build (all of src/pages/crm and src/data/crm.js with their imports) passes.
- I checked in the browser (my own tab): bulk bar, duplicates and merge, record panels, deals required-field flow, campaign drawer and recipients, WhatsApp builder, block editor and preview, sequence paths, company settings, templates AI rewrite. No console errors.

Files changed: src/pages/crm/{Contacts.jsx, Records.jsx, Email.jsx, Capture.jsx, store.js, parts.jsx, data.js, crm.css}, src/data/crm.js.
