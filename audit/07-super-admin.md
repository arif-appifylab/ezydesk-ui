# Super admin audit

Read-only audit; nothing changed.

Scope read in full: `src/apps/admin/` (App, Shell, nav, data, admin-kit, all 17 page modules, support/kit). `_old-super/` ignored. Paths below are relative to `src/apps/admin/` unless they start with `src/`.

## Headline findings

- There is no SaaS billing anywhere: no plans, subscriptions, invoices, refunds, dunning or coupons (`data.js` has `mrrHidden: true`). "Payment gateways" is only the gateways orgs use for their own payment links. Staff cannot see whether an org pays.
- Almost nothing set in admin is reflected in the dashboard or portal code. The only matches are coincidences of seed data.
- "Every action is logged" is claimed in nearly every dialog, but `pages/audit/index.jsx` is a static list; no action in the prototype adds an entry.
- `Shell.jsx:472` renders `<main key={activeKey}>`, so every sub-page change remounts the section. State kept "in Page so pages stay in sync" (apps, templates, comms, channels incidents) is lost between sibling pages.

## A. Feature inventory and realism

R = realistic, U = unrealistic, ? = unclear.

### Shell (`Shell.jsx`)

- Grouped sidebar, collapsed rail, breadcrumb, mobile drawer, theme toggle (persisted). R
- Ctrl K search over 10 orgs and admin pages; not users, tickets or IDs. R
- Notification bell, 4 static items linking to pages. R
- Staff menu: profile link, theme, open dashboard, sign out (toast). R
- Impersonation banner: org, reason, start time, End session. R as a concept. U as built: no countdown or expiry, no access mode, and "Open their workspace" opens `index.html`, which is always Acme.

### Overview (`pages/dashboard`)

- Platform KPIs, chats/AI chart, orgs by status, top orgs, open alerts, newest orgs. R
- Growth: signups, WAU, by country/type/channel, activation funnel. R, but no revenue or churn metrics. ?
- Alerts: acknowledge with name, acknowledge all, Open/Acknowledged/All. R
- U (numbers): "Top organizations" lead with 9,840 chats in 30 days while the platform does 22,410 chats a day; funnel says 41 signups in 90 days while the weekly chart sums to 66 in 12 weeks.

### Organizations (`pages/orgs`)

- Five lists with search, filters, sort, KPIs; CSV export and Next are toasts. R
- Org detail: overview, members, products and channels, usage, flags, notes, activity. R
- Impersonate with reason, session length, access mode, notify owner. R as a concept. U as built: length, access and notify are never applied (`start(o, reason)` only).
- Suspend (category, reason, email owner), reactivate. R. Category and email checkbox are ignored.
- Extend trial 7/14/30 days with reason. R (Chargebee does this).
- Change limits per org with expiry. R
- Reset owner. R, but nothing enforces the "new owner confirms" step. ?
- Export data to the owner; schedule deletion with grace period and type-the-name; cancel deletion. R
- Per-org module switches. R. Per-org feature flag switches. U: values come from `(o.health + i*13) % 3` and the switch only toasts.
- Internal notes, activity feed, health score. R
- Impersonation log. R. "Pages viewed" is hard-coded 3; KPI is `rows.length + 21`; "Staff with access 4" while all 5 roles with staff hold the permission.
- Onboarding: checklist, assign success manager, reminder, offer call. R

### Users (`pages/users`)

- All users, filters, drawer; password reset link; reset 2FA with reason; force sign-out; block/unblock. R
- Active sessions with IP and location, flags, revoke. R
- Auto-block after 20 failed sign-ins that needs staff to unblock. ? (usually a timed lockout)
- U (numbers): 4,812 users over 128 orgs is 37 per org, but the default seat limit is 25 and the biggest demo org has 22 seats. Org detail generates a different member list (`org-data.js membersOf`) than this page.

### Limits (`pages/limits`)

- Default and trial limits per resource, at-limit behaviour, save with reason. R as a mechanism. U for a SaaS: every paying org gets the same limits because there are no plans.
- Org overrides with expiry, reason, author. R
- Usage vs limits meters. R
- U (numbers): default AI actions is 3,000 here, 6,000 in `pages/support/index.jsx:59`, and "4,000 to 6,000" in the audit log.

### Feature flags (`pages/flags`)

- Percentage rollout, always-on/off org lists, kill switch with reason, restore. R (LaunchDarkly pattern)
- "New flag" is a toast saying flags come from a CLI. ?
- Beta programs: cap, enroll, waitlist, feedback, send update. R
- Modules per org matrix. R, but each click applies at once.

### Channel providers (`pages/channels`)

- Meta: app, permission review states, webhook health, send test, resubscribe, WhatsApp numbers with quality and limit, disconnect, template stats. R
- ? Messaging limit column shows "1K / day" per number; Meta moved limits to the business portfolio on 7 Oct 2025 and the ladder is 250 / 2,000 / 10,000 / 100,000 / unlimited.
- Telegram, Viber, Twilio: provider cards, connections, reset webhook, disable, Twilio account, error codes. R. "6 orgs use the EzyDesk subaccount" but only one row does.
- Email: SES plus fallback, DNS checks, per-org bounce/complaint, pause sending, suppression list. R (thresholds sit inside the AWS 5% / 0.1% review lines)
- Widget: versions, staged rollout, rollback, pins, CDN regions, load errors. R
- Per-provider incidents (declare, update, notify, resolve). R alone; U as a third, unconnected incident system.
- U (numbers): "Sent 24h 182,400" while the 7-day per-org table sums to about 130,000.

### Payment gateways (`pages/payments`)

- Gateway list, platform toggle with reason, per-org pause, health check. R. "EzyDesk never holds the money" fits Stripe Connect Standard.
- U: toggling PayPal on makes it "Operational" although the text says partner onboarding is pending.
- Payment links activity and funnel. R (per-org volumes add up correctly)
- Disputes: Stripe disputes visible to the platform. R. SSLCommerz bank chargeback visible to EzyDesk when the org owns the merchant account. ?
- Re-sync, notify org, send evidence pack, escalate to gateway. R / ?
- "Block customer" by platform staff, no reason. U: it is the org's customer.
- "Open conversation" says access needs a request to the org owner. Contradicts Organizations, where impersonation needs no approval.

### AI & MCP (`pages/ai`)

- MCP server info, rate limits, tool exposure toggles. R
- Block a whole AI client (Claude, ChatGPT). ? (not checked how reliably a client can be identified)
- AI usage by org; tokens only where the org uses its own key. R
- Org API keys masked, revoke, notify. R
- Blocked actions, abuse flags with throttle / suspend MCP / dismiss. R
- Staff "Revert" of an org's own approval setting. ?
- U (numbers): MCP p95 is 310 ms here and 620 ms in `pages/health`.

### App directory (`pages/apps`)

- Catalog, publish/unpublish, review queue with checklist and scope diff, per-org uninstall. R
- U: staff can edit a partner app's scopes directly, with no re-approval; a Draft can be published without review.
- U (numbers): Shopify 214, Slack 188, Google Calendar 240 installs with 128 orgs.

### Templates (`pages/templates`)

- Automation, AI agent and doc template libraries: edit, duplicate, publish. R
- WhatsApp template pre-review by EzyDesk staff before Meta. ? leaning U: Twilio passes templates straight to WhatsApp (received, pending, approved/rejected); a manual gate delays every org.

### Announcements (`pages/comms`)

- In-app announcements with audience, schedule, stats, end. R (Intercom banners)
- Changelog editor and publish. R
- Emails to orgs with audience, test send, confirm. R. ? All emails skip unsubscribed people, including "Action needed" and maintenance notices.
- Status page: component levels, incidents, maintenance. R (Statuspage)

### Org support (`pages/support`)

- Inbox with views, assign, priority, reply/note, resolve, org context panel, link to org. R
- Feature request board with org votes, merge. R (not checked against a named product)
- NPS list, distribution, themes, follow-up. R

### Security (`pages/security`)

- Abuse reports: warn, suspend, dismiss with reason. R
- Data requests with 30-day deadline, type-to-confirm delete. R
- U: staff "Download" of a whole-workspace export has no reason and no log entry.
- Staff IP allowlist, staff sign-in rules, platform-wide widget country/IP blocks. R
- Retention defaults, fixed 7-year audit retention. R

### System health (`pages/health`)

- Services with uptime bars, queues and jobs (retry, cancel), webhook deliveries (retry, disable, test), incidents with timeline. R
- U (contradictions): Health says WhatsApp is degraded and Instagram fine; Channels says Instagram is degraded and WhatsApp fine (`channels/index.jsx:152-155`); the status page says "Messenger & Instagram" degraded. Health lists PayPal as an operational gateway; Payments says it is not enabled, and SSLCommerz is degraded there but fine here.

### Staff, audit, settings

- Staff members (invite @ezydesk.app only, role, reset 2FA, deactivate), role matrix, impersonation policy. R
- Audit log with filters, before/after diff, IP. R as a design. U as "every action": static, and it contradicts other pages (Tom's impersonation of Bazar Mart today is not in the impersonation log; "SSLCommerz store password rotated" although credentials are "stored per org"; a flag and a limit that exist nowhere else).
- Platform settings: general, maintenance mode, branding, languages and regions, new org defaults. R
- U (numbers): org detail hard-codes "Owner 2FA: On" while Users shows two owners with 2FA off; Fjord's export is dated 11 Nov, 15 Nov and 16 Nov on three pages; Lopez suspended on 6 Nov and 11 Nov.

## B. Improvements (each tied to a real product)

1. Add billing: plans, subscription state, invoices, failed-payment recovery. New "Billing" section plus a Plan row and tab in org detail. Stripe Billing retries failed payments and emails customers; Chargebee lets staff extend trials and change plans for a customer. [Stripe Smart Retries](https://docs.stripe.com/billing/revenue-recovery/smart-retries), [Chargebee trial periods](https://www.chargebee.com/docs/billing/2.0/subscriptions/trial_periods)
2. Drive limits from plan features instead of one global default. `pages/limits` Defaults becomes per plan. Stripe Entitlements attaches features to products. [Stripe Entitlements](https://docs.stripe.com/billing/entitlements)
3. Customer-granted support access. Org admin turns access on for a set time; all admins are emailed; it shows in their audit log. Admin impersonate dialog checks it. Zendesk account assumption. [Zendesk: granting temporary access](https://support.zendesk.com/hc/en-us/articles/115001753608)
4. Impersonation: required reason plus ticket reference, automatic expiry, start and end logged, owner notified. Apply the dialog's length and access, show a countdown in the banner, write to the audit log. ServiceNow logs start and end; WorkOS and Pigment describe the rest. [ServiceNow: impersonate a user](https://www.servicenow.com/docs/r/platform-administration/user-administration/c_ImpersonateAUser.html), [WorkOS: support impersonation](https://workos.com/blog/support-impersonation-delegated-sessions), [Pigment: safe user impersonation](https://engineering.pigment.com/2026/04/08/safe-user-impersonation/)
5. Flag change approvals, scheduled changes and per-flag change history with diff, in the flag drawer. LaunchDarkly. [LaunchDarkly approval reviews](https://launchdarkly.com/docs/home/releases/approval-reviews), [LaunchDarkly change history](https://launchdarkly.com/docs/home/releases/change-history)
6. Second-person approval for the riskiest actions (schedule deletion, confirm data delete, default limits, retention). Forest Admin approval workflows. [Forest Admin approval workflows](https://docs.forestadmin.com/cloud/native-modules/approval-workflows)
7. One incident model feeding the status page, with incident templates, component subscriptions and postmortems. Merge `pages/health` incidents, `pages/channels` incidents and `pages/comms` status. Atlassian Statuspage. [Statuspage user guide](https://support.atlassian.com/statuspage/docs/read-the-statuspage-user-guide/), [Statuspage: create an incident](https://support.atlassian.com/statuspage/docs/create-an-incident)
8. Announcement composer: dismiss option, call to action, goal. Intercom banners. [Intercom: create a banner message](https://www.intercom.com/help/en/articles/4557393-how-to-create-a-banner-message)
9. Email type "service" vs "product update" in `pages/comms` Emails, so service notices reach unsubscribed owners. Customer.io sends transactional messages to unsubscribed people by default. [Customer.io subscription FAQs](https://docs.customer.io/messaging/channels/subscriptions/unsubscribe-faqs/)
10. WhatsApp templates: show the provider pipeline and Meta's rejection reason; replace the manual gate with automatic checks. Twilio. [Twilio template approval statuses](https://www.twilio.com/docs/whatsapp/tutorial/message-template-approvals-statuses)
11. WhatsApp numbers table: show the limit per business portfolio with the current tiers. Meta. [Meta: messaging limits changes](https://developers.facebook.com/documentation/business-messaging/whatsapp/upcoming-messaging-limits-changes/)
12. Email delivery: show the platform's own SES standing next to per-org rates (review at 5% bounce or 0.1% complaints). AWS. [Amazon SES reputation metrics](https://docs.aws.amazon.com/ses/latest/dg/reputation-dashboard-dg.html)
13. Disputes: let the org submit evidence inside its dashboard instead of "Notify org". Stripe's embedded disputes component for connected accounts. [Stripe: disputes on Connect](https://docs.stripe.com/connect/disputes), [Stripe: disputes list component](https://docs.stripe.com/connect/supported-embedded-components/disputes-list)

## C. Connections

### Admin to dashboard and portal

Checked by grep and reading `src/pages/`, `src/nav.js`, `src/menu.js`, `src/layout/parts.jsx`, `src/apps/portal/`.

| Set in admin | In dashboard / portal | Status |
|---|---|---|
| Link to dashboard (sidebar, staff menu, banner) | Plain `index.html`, no org context | Works as a link only |
| Limits, usage, trial end | No plan, usage or limits page in Settings | Missing |
| Feature flags, betas | None; co-browsing (`src/pages/inbox/MagicBrowse.jsx`) is always on | Missing |
| Modules per org | `src/nav.js` is static; Settings only renames sections | Missing |
| App catalog (12 apps) | `src/pages/integrations/data.js` has a different set of 32 (no Linear, Zoom, Segment, Mailchimp, Pathao; has GitHub, Trello, Zapier and others) | Broken (lists disagree) |
| Payment gateways | Integrations lists Stripe, ShurjoPay, SSLCommerz, bKash, Nagad (beta), no PayPal | Matches by seed data only |
| Automation and agent templates | `src/pages/automations/data.js` and `src/pages/ai/data.js` hold different templates, no shared names | Missing |
| WhatsApp template review | `src/pages/settings/channels.jsx` shows Approved/Pending/Rejected and "Meta reviews each template" | Missing |
| Channel provisioning | Acme's Twilio WhatsApp number matches; its Meta numbers do not | Partly matches by seed data |
| Provider incident notices "in Settings, Channels" | Nothing there | Missing |
| Announcements, What's new, maintenance banner | No platform banner or panel in `src/layout/parts.jsx`; dashboard "changelog" and "Announcements" are the org's own features | Missing |
| Suspension, pending deletion, abuse warning banner | None | Missing |
| Impersonation shown in org audit log | `src/pages/settings/data.jsx` audit has only member, AI and API key actors | Missing |
| Support replies "shown in their help menu" | No way to contact EzyDesk in the dashboard | Missing |
| Retention "shown in Settings, Security"; data region | Not in `src/pages/settings/access.jsx` or workspace settings | Missing |
| "Powered by EzyDesk" | Switch in `src/pages/portal-admin/index.jsx:239`; text in `src/apps/portal/Portal.jsx` | Works (data level) |
| New org default tags and shifts | Dashboard tags and shifts differ | Not reflected |
| Portal | No admin-driven status, maintenance or suspension state | Missing |

Not checked: doc/KB templates against the dashboard Docs templates page.

### Links between admin pages

| From | To | Status |
|---|---|---|
| Search, dashboard tables, users drawer, limits tables, impersonation log | Org detail `/orgs/all?org=id` | Works |
| Dashboard status legend, alerts "Open", notifications | Target pages | Works (alerts open the list, not the org) |
| Org members "Manage in Users" | `/users/all`, no org filter | Broken |
| Org "Change limits" | "Shows in Org overrides": that page reads its own array | Broken (it does show in Usage vs limits) |
| Limits "Add override" | Usage vs limits ignores it | Broken |
| Usage "Override" button | Overrides page, org not preselected | Broken |
| Org flag switches | Flags & rollouts | Broken (unrelated values; Northwind is "always off" for AI agent v2 but shows on) |
| Org module switches | Modules per org matrix | Broken (two local states) |
| Support "Open org" | `/orgs/all` without `?org=` (`support/index.jsx:120`) | Broken |
| Support "Impersonate" | Toast only | Broken |
| NPS follow-up "opens a request in the inbox" | No thread created | Broken |
| Abuse "Suspend org" | Org status unchanged in Organizations (`useOrgs` not called) | Broken |
| Health "Declare incident… posted to the status page" | Status page unchanged | Broken |
| Staff impersonation policy (read-only default, 60 min max) | Orgs dialog defaults to read and write, offers 2 hours | Broken |
| Payments "Open conversation" | Toast only | Broken |
| Health to status page; config to status page and default limits | Links | Works |
| Impersonation start/stop | Banner and impersonation log (shared store, sessionStorage) | Works |
| Org status change | Dashboard, orgs, limits, flags update; search, users, AI, comms, support, security, health use static `ORGS` | Partly works |
| Any action | Audit log | Missing |
| Org detail | Its support requests, payment links, gateways, AI usage, apps, webhooks, abuse reports, audit entries | Missing |
| Org name cells in channels, payments, AI, apps, templates, health, security, audit | Org detail | Missing (plain text) |
| Org "Export data" / "Schedule deletion" | Data requests list | Missing |
| Settings "Moving an org is done from its page" | No such action | Missing |

## D. UX issues

### Inconsistent patterns

- Three toast implementations: `Shell.jsx toast` (tones, dismiss, stack), a copied `useToast` in each of payments, ai, apps, templates, comms, channels, and `support/kit.jsx`. None offers Undo (DESIGN.md Feedback).
- Three confirm dialogs: `admin-kit.jsx ConfirmModal` (reason at least 4 characters), `support/kit.jsx Confirm` (3 characters, type-to-confirm), and a copied `Confirm` per page (any text). Whether a reason is asked varies for similar actions.
- Two impersonation prompts: the real one in `orgs/index.jsx` and a different "Preview prompt" in `staff/index.jsx` (ticket field, 10-character minimum).
- Org name rendered four ways (`OrgName`, `OrgTag`, per-page `Org`, plain text); only some are links.
- Raw `<select className="select">` and `<input className="input">` beside the kit components (`limits/index.jsx:107`, `support/kit.jsx:44`).

### Dead or misleading controls

- Impersonation dialog: session length, access and notify owner do nothing. Suspend: category and email checkbox do nothing. Export: the six checkboxes do nothing.
- Org feature flag switches, CSV exports, Next page, "New flag", Sign out, health checks, "Send test": toast only.
- "App dashboard", "Open in WhatsApp Manager", "View public page" say "Opened in a new tab" and open nothing.
- Growth range switch changes two charts only.
- Sidebar counts (alerts 4, support 7, abuse 3) never change after you act.

### State lost

- Sub-page remount (`Shell.jsx:472`): approving an app in Review does not show in Catalog; declared provider incidents, template edits, announcements vanish on switching sub-page.
- Org list filters reset after opening an org; the org tab is not in the URL; breadcrumb never shows the org.
- Module switches in org detail and in the matrix, beta enrolments, saved default limits: lost on leaving.

### Missing confirmation or reason on sensitive actions

- Revoke session (`users`), reset staff 2FA, reactivate staff, change staff role, save the role matrix (`staff`).
- Module on/off for an org, beta unenroll, flag save to 100%, kill-switch restore (`flags`, `orgs`).
- Throttle MCP, dismiss flag (`ai`); reset webhook, enable connection (`channels`).
- Status page component level select publishes at once; "Publish now" on an announcement to 128 orgs; publishing an incident (`comms`).
- "Cancel purge" of an org deletion, "Download" export, add or remove IP rules, turning off staff 2FA or the allowlist (`security`). The last allowlist range can be removed while enforcement is on.
- Retry all failed jobs (`health`); block customer (`payments`); save platform settings such as closing sign-ups (`config`); remove limit override has `reason={false}`.

### DESIGN.md breaches

- One primary per area: Health incidents shows three (Declare incident, Resolve, Post update); Support inbox two (Resolve, Send reply); provider incidents one "Resolve" per row.
- Buttons must start with a verb: "Password reset", "Priority", "Actions", "Kill switch", "Status page", "App dashboard", "Override", "Previous", "Next".
- No hard-coded sizes or colours: inline `fontSize: 13.5/14.5/15/16/18` across pages; hex colours in `payments` and `apps` data and `config` (`#524ef0`, not the design primary).
- Accessibility: clickable table rows are `<tr onClick>` (`src/components/ui.jsx:160`), not keyboard reachable; `<a>` without href in `config/index.jsx:85`; `<label>` wrapping the kit `Checkbox`, which is itself a label (`orgs/index.jsx:65,74,137`).
- Tables: many two-line rows and numbers outside `.ez-num` cells, against "one-line rows" and the tabular-figures rule.
- Not breached: no counts on tabs, no emoji, no exclamation marks; `Segmented` renders as chip tabs.

### Missing empty, loading, error states

- No loading or error state anywhere (`App.jsx` uses `Suspense fallback={null}`).
- No empty state: data requests table, onboarding list, IP lists, webhook endpoints, AI blocked actions, impersonation log.

### Confusing labels

- "Reset owner" means transfer ownership.
- "Payment gateways" reads like EzyDesk's own billing.
- "Announcements" (platform to orgs) shares its name with the dashboard's team Announcements.
- "Approval overrides" (AI) and "Org overrides" (limits) are unrelated.
- "Templates › WhatsApp template review" and "Channel providers › Meta" both report template approvals.

## Not checked

- The app was not run; all findings are from code.
- Meta Graph API version and sunset dates, Twilio error-code texts, MCP client identification, and whether SSLCommerz or bKash report chargebacks to an integrator.
- CSS files beyond toast and banner rules; `_old-super/`.
- Search results were summaries; the Stripe, AWS and Meta pages were not opened in full.

## Sources

- [Stripe Entitlements](https://docs.stripe.com/billing/entitlements)
- [Stripe Smart Retries](https://docs.stripe.com/billing/revenue-recovery/smart-retries)
- [Stripe: disputes on Connect platforms](https://docs.stripe.com/connect/disputes)
- [Stripe: disputes list embedded component](https://docs.stripe.com/connect/supported-embedded-components/disputes-list)
- [Chargebee trial periods](https://www.chargebee.com/docs/billing/2.0/subscriptions/trial_periods)
- [Zendesk: granting Zendesk temporary access to your account](https://support.zendesk.com/hc/en-us/articles/115001753608)
- [ServiceNow: impersonate a user](https://www.servicenow.com/docs/r/platform-administration/user-administration/c_ImpersonateAUser.html)
- [WorkOS: support impersonation and delegated sessions](https://workos.com/blog/support-impersonation-delegated-sessions)
- [Pigment engineering: safe user impersonation](https://engineering.pigment.com/2026/04/08/safe-user-impersonation/)
- [LaunchDarkly approval reviews](https://launchdarkly.com/docs/home/releases/approval-reviews)
- [LaunchDarkly change history](https://launchdarkly.com/docs/home/releases/change-history)
- [Forest Admin approval workflows](https://docs.forestadmin.com/cloud/native-modules/approval-workflows)
- [Atlassian Statuspage user guide](https://support.atlassian.com/statuspage/docs/read-the-statuspage-user-guide/)
- [Atlassian Statuspage: create an incident](https://support.atlassian.com/statuspage/docs/create-an-incident)
- [Intercom: how to create a banner message](https://www.intercom.com/help/en/articles/4557393-how-to-create-a-banner-message)
- [Customer.io subscription FAQs](https://docs.customer.io/messaging/channels/subscriptions/unsubscribe-faqs/)
- [Twilio: WhatsApp message template approval statuses](https://www.twilio.com/docs/whatsapp/tutorial/message-template-approvals-statuses)
- [Meta: WhatsApp messaging limits changes](https://developers.facebook.com/documentation/business-messaging/whatsapp/upcoming-messaging-limits-changes/)
- [Amazon SES reputation metrics](https://docs.aws.amazon.com/ses/latest/dg/reputation-dashboard-dg.html)
