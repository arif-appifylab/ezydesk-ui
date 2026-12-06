All 13 section B items in audit/07-super-admin.md are built, the AI page is rebuilt around AI credits, and `npx vite build` passed at the end. I built items 1–6 and the AI work. A forked copy of me built items 7–13 in pages/{health,channels,comms,templates,payments}.

Checked in the browser (admin.html, my own tab):
- Granting credits works.
- Requesting access to Northwind works.
- Impersonating Acme with a ticket works.
- Approving a flag change applies it, and it shows in the flag's History tab with the change.
- Asking for approval of a scheduled flag change works.
- Changing Rossi's plan works.
- Retry now on a failed payment works.
- 18 admin routes render with no console errors.

Not clicked through: refunds, Mark as paid, extending the grace period, deletion approvals, retention approvals, and anything on a phone or in dark mode.

**1. Built from section B** (paths under src/apps/admin/)
- **B1 Billing.** New "Billing" section (nav.js) in pages/billing/:
  - Subscriptions: plan, status, price, MRR, renewal. A row opens the org's billing tab.
  - Invoices: filter by org, `?invoice=` opens a drawer, refund needs a confirm and a reason.
  - Failed payments: Smart Retries attempts, dunning emails, Retry now, Send card update link, Extend grace period, Mark as paid, recovery settings.
  - Organizations has a new "Plan & billing" tab (subscription, invoices, AI credits), a Plan row on the overview, a Plan column in the list, and "Change plan…" and "Cancel subscription" (cancel can be undone from the toast).
  - The data lives in store.js (subsStore, invoicesStore, recoveryStore). Northwind and Hoshi are past due.
- **B2 Limits come from the plan.** Starter $49, Growth $199, Business $499, plus Trial, each with its own limits. "Default limits" became "Plan limits" (pages/limits): an editable table per plan, saved through "Request approval". Overrides now show the plan's limit. `limitsOf` uses the org's plan.
- **B3 Customer-granted access.** Seeded grants: Acme, Bazar Mart, Kite. Suspended or pending-deletion orgs can be opened read-only for a review without a grant. With no grant, the impersonate dialog becomes "Request access", which is logged and emailed to the owner. Org overview shows the access state. A new policy switch "Require customer-granted access" is in Staff › Roles.
- **B4 Impersonation.** A ticket reference is now required. It is saved with the session and shown in the banner, the impersonation log and the audit log. Length limit, countdown, start and end logging and owner email were already done in round 1.
- **B5 Flags.** The flag drawer has Targeting and History tabs. History shows each change with before and after, from this session's audit rows plus seeded history. Rollout percentage changes need approval and can be scheduled; scheduled changes can be cancelled with Undo. Targeting saves at once. The kill switch never needs approval.
- **B6 Second-person approval.** A new page, Staff & roles › Approvals, with a sidebar count of requests from others. It covers deletion scheduling, data-deletion confirm, plan limits, retention and flag rollouts. You cannot approve your own request, and every request and decision is in the audit log. Two requests from other staff are seeded.
- **B7–B13** (from the fork):
  - One incident store (pages/comms/status-store.js) with component subscriber counts, six incident templates and postmortems (draft or publish). Channel providers use the shared declare, update and resolve dialogs.
  - Announcement composer: button text and link, a setting for whether people can close it, a goal, and a preview.
  - Emails have a type: "Service notice" reaches owners who unsubscribed, "Product update" skips them.
  - WhatsApp templates show the provider steps, Meta's rejection reason, and four automatic checks.
  - Meta messaging limits are shown per business portfolio with the 250 / 2,000 / 10,000 / 100,000 / unlimited tiers.
  - Email delivery shows EzyDesk's own SES standing against the 5% / 0.1% lines.
  - Disputes: "Ask for evidence" replaces "Notify org", with an evidence status and a due date.

**2. AI changes**
- **pages/ai rewritten:**
  - It uses the shared toast, ConfirmModal, linked org names and audit logging, and its state survives page changes. The old copied toast, confirm and inline font sizes are gone.
  - The first page is now "AI credits". It shows platform usage against credits (12,480 used of 151,500 included + 8,300 added, 9 orgs on their own key). It also lists each org: plan, what its AI runs on, included, added, used, and "Grant credits…".
  - Org API keys:
    - Acme's key (Anthropic …4f2a) shows "Not in use" because Acme uses credits.
    - Bazar Mart's key row is removed; it runs on credits.
    - Hoshi (OpenAI) and Pathshala (Anthropic) are on their own keys.
    - Northwind's key is invalid, so it is back on credits.
  - MCP page says personal AI apps run on the person's own subscription and use no credits.
  - Hiding a tool, blocking a client, throttling, suspending and dismissing all have a confirm. "Approval overrides" is renamed "Approval mode changes", and staff "Revert" is replaced by "Email owner".
- **Credits per org** come from `creditsOf()` in store.js. Plans include 500 / 3,000 / 10,000 credits a month, and the trial includes 300. Grants come with a reason, are logged, and can be undone from the toast. Grant dialog and credits panel are in pages/billing/kit.jsx.
- **Acme matches src/data/aiCredits.js:** 3,000 included, 1,000 added (a credit pack, INV-1205), 2,140 used, 1,860 left. These are read with `getAi()`; the file was not edited.
- **"AI actions / month" limit became "AI credits / month".** The AI overrides became a credit grant: Bazar Mart +2,300, now at 5,120 of 5,300 (97%), and the dashboard alert now says 97%. AI is removed from limit overrides, so there is one way to give more AI. Usage meters on the org page, Usage vs limits and Support use credits, and show "Own key" where that applies.
- The super admin has no AI feature of its own, so `spendCredits` and `aiSourceLine` are not used there.

**3. Skipped**
- A separate page for managing incident templates; the picker in the declare dialog covers it.
- A billing Plans page; prices and plan limits live in one place, Limits › Plan limits.
- A downloadable PDF of an invoice; there is no way to produce a real one.
- Dashboard-side screens; listed under item 5.

**4. Decisions nobody specified**
- **Plans and prices:**
  - Starter $49, Growth $199, Business $499 a month; yearly is the price of 10 months.
  - Acme, Rossi, Kite (trial), Northwind, Bazar Mart and Pathshala are on Growth. Hoshi is on Business. Lopez is on Starter (paused while suspended), Fjord on Starter (canceled), Carter on a Starter trial.
  - Business allows 1,000 API requests a minute, so Hoshi's 1,200 override still makes sense. The matching audit entry now says "before 1,000".
- **Credit packs and grants:** a credit pack is $20 for 1,000 credits. Granted credits expire at the end of the cycle (30 Nov).
- **Counting:** one credit is one AI action. Orgs on their own key use 0 credits. `aiActions30` now means "this month", and Acme's is set to 2,140.
- **Billing numbers** are worked out from the 10 demo orgs (MRR $1,395), and the pages say "Showing the 10 demo organizations of 128".
- **Approvals:** the viewer can never approve their own request; seeded requests come from Tom and Lina. A manual payment retry does not count toward the automatic retries.
- Item 7–13 decisions are the fork's (notification wording, Northwind email sending paused at 6.4% bounce, template seed edits).

**5. Needs from others**
- **Settings agent (src/pages/settings/):**
  - A "Plan & billing" page: plan Growth, $199 a month, renews 1 Dec, Visa ending 4417, invoices INV-1198 and INV-1205, plan limits and usage.
  - An "Allow EzyDesk support access" switch with a duration in Settings › Security. Arif Sarkar has granted it until Fri 20 Nov 18:00.
  - Show EzyDesk impersonation sessions in the org audit log.
  - A Payments › Disputes screen where Acme sees DSP-2038 "Waiting for evidence, due 28 Nov" and can submit evidence.
- **AI agent (src/pages/ai/ connections):** say credits come from the Growth plan (3,000 a month), and that the 1,000 added came from a credit pack bought 9 Nov (INV-1205). Optionally show credits granted by EzyDesk with their reason.
- **src/layout/parts.jsx:**
  - Platform announcement banners, using the new button, dismiss and goal fields.
  - Banners for a failed payment, suspension or maintenance.

**6. Build:** `npx vite build` passed ("✓ built"). The fork's run had earlier failed on missing exports in src/pages/ai (another agent's files); that was resolved by my final run.
