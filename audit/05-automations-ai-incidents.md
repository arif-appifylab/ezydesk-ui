# EzyDesk audit: Automations, AI agents / MCP, Incidents / Status page

Read-only; nothing was changed. All files in the three folders were read in full. Paths are relative to `src/pages/`. The prototype's "today" is Tue 17 Nov.

## A. Feature inventory and realism

### Automations (`automations/index.jsx`, `Builder.jsx`, `data.js`)

#### Rules list

- Tabs All / Active / Paused / Drafts, search, section filter: Realistic (Zapier, HubSpot).
- Per-row on/off switch, hidden for drafts: Realistic.
- "Failing" chip, runs (30d), last run, owner: Realistic (Zendesk shows trigger usage).
- "New rule" creates a draft and opens the builder: Realistic. No delete, duplicate or rename-from-list exists anywhere: Unrealistic gap.

#### Builder

- Linear canvas of trigger / condition / branch / wait / action, with "+" between steps: Realistic.
- Branch step: Unrealistic. It is a text field ("Yes → … · No → …"); the canvas never splits, so the two paths cannot hold their own steps. Intercom, HubSpot and Zapier Paths all draw real branches.
- Trigger: section + event + channel chips + free-text "Filter": Realistic in idea; the filter as free text is Unclear.
- Combined trigger "Request created or conversation tagged" as one menu option: Unclear. Real products add several triggers rather than ship pre-joined ones.
- Condition rows (field / operator / value, and/or): Realistic.
- "Country scope" inside every condition step: Unclear. The hint says "Run this rule only for…", which is a rule-level setting.
- Wait step (N days/hours/minutes, "or until next shift start", stop on reply): Realistic (HubSpot delays, Intercom wait).
- "Create task" action (title variables, team or person, round robin or whole team, due within SLA / N hours / end of shift, link to request): Realistic.
- "Assign to team" using live teams from Settings: Realistic.
- "Test run" button: Unrealistic as built. It always toasts "passed … nothing was changed", even on a failing rule, with no sample record and no per-step result.
- Save / On switch: Realistic.

#### Templates

- 21 templates by category, preview dialog, "Use template" adds a draft: Realistic.
- "N orgs use this" counter: Unclear. I could not confirm a vendor that shows a customer count per template.
- Template "Shift start backlog check" (t10) says it runs a backlog check and posts a digest, but `TPL_STEPS` creates "Assign to team": contradictory.

#### Run history

- Status filter, rule filter, KPI row, per-run drawer with step timeline, "Acted on" link, "Open rule": Realistic (Zapier Zap history).
- "Replay run" on failed runs: Realistic (Zapier replay).
- KPI numbers are hard-coded (214 runs today, 99.1%) while "Failed (7d)" is counted from 21 rows: inconsistent data.

#### Failures

- "Runs that stopped after 3 retries", error text, hint, Replay / Edit rule / Dismiss, Resolved tab: Realistic (Zapier autoreplay retries up to 5 times; Make keeps incomplete executions).
- Replay always succeeds after 1.2 s even though the cause (Discord bot removed, list renamed) is not fixed: Unrealistic.

#### Triggers, conditions and actions that point at missing or removed features

- `ai/data.js` LOG l11: "Backlog → Sprint 24", "sprint: Sprint 24". Sprints were removed from boards. Stale.
- Action "Create project from template" / rule r4 "Template: Client onboarding" / template t8 "Create a project and board": the app has boards, not projects, and no "Client onboarding" board template exists in `projects/store.js`.
- Templates t9 and t12 put "Create task" under section "Projects"; tasks live in Home → My work.
- WhatsApp templates "cart_reminder" and "review_request" (r11, r12): Settings → Channels only has "abandoned_cart_reminder".
- "Post note in customer thread" with detail "Visible to customer" (r1): notes are internal everywhere else.
- Live visitors triggers (Visitor on page, Exit intent, Cart value above, Returning visitor, UTM) and actions "Send proactive chat message" / "Show greeting" duplicate Settings → Messages and triggers (`settings/messaging.jsx`), which has its own trigger list.
- "Trial follow-up sequence" duplicates CRM → Sequences.
- "Run backlog check" (r5) is used by a rule but is not in the `ACTIONS` list.
- "Send Slack message" and "Send Discord message" are filed under section "Webhook".
- "Shift starts" appears under both "Team & shifts" and "Schedule".
- "Tracker clock-in": the Staff tracker integration exists (`integrations/data.js`), so this is fine.
- No reference to the Reminders page, Team chat ↔ Slack sync, or a Discord channel per incident was found in the automation lists.
- No trigger or action exists for incidents (incident declared / resolved), although Settings → API has an "incident.created" webhook event.

### AI and MCP (`ai/index.jsx`, `Agents.jsx`, `Approvals.jsx`, `data.js`)

#### Connections

- EzyDesk MCP server URL with copy, 30 tools in 7 groups: Realistic (Intercom, HubSpot and Crisp ship remote MCP servers).
- "Your AI apps" with setup steps for Claude and Codex / ChatGPT: Realistic. "I've added it" marks it connected without any check: Unrealistic; a real grant appears after OAuth.
- MCP access table (personal / org, sections, Read / Write / Delete, last used, Revoke): Realistic.
- "New MCP access" drawer: Unclear. It creates a row but shows no token or secret, so it is not clear what was created. The permission grid and expiry are ignored; every new access is "Chat, Requests · Read, Write".
- Org API key (Anthropic or OpenAI), masked, replace: Realistic (Chatwoot uses your own OpenAI key; I found no helpdesk offering an Anthropic key).
- Feature switches under the key, monthly token cap with a bar: Realistic in idea; the switches and cap field save nothing.
- "EzyDesk has no built-in AI": contradictory. The inbox shows an "AI agent" bot answering customers directly (`inbox/data.js` `k:'bot'`), integrations let "AI agents send payment links", and automations use "AI topic" and "Customer asks about order". The Agents drawer also says "Customer-facing messages are always drafts (org setting)", which the inbox bot breaks.
- No agent in the list is that customer-facing bot. There is nowhere to set its knowledge sources, handoff rules or tone, although KB articles have an "AI agent answers" visibility option.

#### Agents

- 7 agents, on/off, runs, "N waiting": Realistic.
- Drawer tabs Setup / Tools / When it runs / Approvals / Scope / Activity: Realistic shape.
- Tool allow-list per agent and outside MCP servers: Realistic. "Discord" as an outside MCP server is Unclear; I did not verify an official Discord MCP server.
- Runs when @mentioned and "Can be assigned cards and tickets": Realistic (Linear lets you assign or @mention agents).
- Approval modes Auto-do / Draft for approval / Ask first: Realistic (Claude connectors use Always allow / Needs approval / Blocked). The gap between "Draft for approval" and "Ask first" is Unclear; both land in the same queue as finished proposals.
- Agent/tool mismatches: Chat draft agent has "Add tags" and "Add internal note" actions without `threads.tag` or `threads.add_note`; Meeting notes agent has no tool that reads a meeting or transcript; template "Incident responder" has no incident tools at all.
- 14 agent templates: Realistic. Every template opens with the same blank tools and a locked "Draft reply to customer" action, whatever the template is.

#### Approval queue

- Split list and detail, filter by Reply drafts / Changes: Realistic (Zapier Human in the Loop).
- Change approval with before → after rows; reply approval with customer message, editable draft, KB sources: Realistic.
- Approval p1 is "Asked by Arif Sarkar in Claude" yet runs through the Triage agent and needs approval, while the action log says personal AI apps act on "Own permissions" with none: contradictory.
- Reject toast says "The agent was told why", but there is no reason field: contradictory.
- Approval p3 (Priya, CSV import "Owner" column) links to thread t1, whose conversation and existing draft are about SAML SSO: impossible data.

#### Action log

- Every tool call with actor, tool, item, approval, before / after, filters, search, drawer: Realistic (Intercom has answer inspection, Decagon has Trace View).
- "Undo" on any change that has a before value, including bulk "14 threads": Unclear. I found no product that offers one-click undo of AI agent actions; not verified.
- Export: toast only.

### Incidents and status page (`incidents/index.jsx`, `Active.jsx`, `status.jsx`)

#### Active

- Incident card with stages Investigating / Identified / Monitoring / Resolved: Realistic (Statuspage uses the same four).
- Timeline mixing alerts, internal notes and public updates; composer with Status update / Internal note: Realistic (incident.io).
- Publish to status page + widget banner + email affected clients: Realistic in idea (Statuspage notifies subscribers). The three checkboxes are ignored.
- Resolve closes 12 linked requests and notifies customers: Realistic (Zendesk: solving a problem ticket solves all linked incident tickets).
- "Spike detection" alert ("14 chats mention webhook in 20 min"): Realistic (Intercom Fin real-time incident detection).
- Details panel (severity, lead, comms, affected, card, Slack, Discord, runbook): Realistic.
- Alerts from Sentry, UptimeRobot, Datadog with "Declare": Realistic (PagerDuty, Better Stack).
- Declare dialog: Unrealistic as built. Severity and component are ignored (always "SEV-3 · Investigating"), the result is only a banner that cannot be opened, the ID is always INC-264, and it always links alert a4.
- "Start meeting": opens the customer demo meeting room, not an incident call.

#### History

- Table, severity filter, KPIs, drawer with summary / timeline / action items: Realistic (incident.io post-incident flow).
- The same summary ("config change rolled out without a feature flag") is shown for every reviewed incident, including the Safari widget and SSO ones: impossible data.
- "Customer-facing minutes 412 · 99.96% uptime": 412 minutes in 90 days is about 99.68%. Impossible data.
- "Incidents (90 days): 9" above a table of 6.

#### On-call (Slack and Discord panel not re-audited)

- Primary / secondary / escalation cards, "Page" button: Realistic (PagerDuty). Page is toast only.
- Weekly rota by shift, overrides: Realistic (PagerDuty schedule overrides).
- Escalation policy 0 / 5 / 15 min: Realistic, but it is static text with no editor.
- "Engineering rotation" Night row is Mina Roy and Omar Faruk, who are Support agents in `data/mock.js`: impossible data.
- "Rotates weekly on Monday" while the rota changes day by day: contradictory.
- Three different on-call models in the app: this page (three shifts a day), Settings → Shifts (one 24 h "On-call" shift with a single person), `team/data.js` (shift "O" 09:00–09:00).

#### Components

- Groups, 90-day uptime bars, status dropdown that publishes at once, add component, public preview: Realistic (Statuspage).
- "1,284 subscribers" with no subscriber list anywhere: Unclear.
- A new component shows 90 green days although "uptime starts counting from today".
- The warning banner always says "Webhooks · linked to INC-263" whichever component is degraded.

#### Maintenance

- Upcoming / Completed, schedule dialog, email 24 h and 1 h before, widget banner, auto "Under maintenance", cancel: Realistic. Statuspage sends a fixed reminder 60 minutes before and can auto-set components; the 24 h reminder is not something Statuspage does natively.
- The widget preview banner says "Acme CRM will be read-only" for the Sat 21 Nov window, but that maintenance is "Acme Pay database upgrade" on Payments API and Checkout: contradictory.

## B. Improvements (each tied to a shipping product)

### Automations

1. Version history with restore, in the builder header. Zapier (Versions, "Edit from vX"), HubSpot (Revert a revision), n8n (Restore this version / Clone to new workflow), Zendesk (trigger revision history).
   - [Zapier: Restore your Zap to a prior version with version rollback](https://help.zapier.com/hc/en-us/articles/14094586364941-Restore-your-Zap-to-a-prior-version-with-version-rollback)
   - [HubSpot: View workflow changes](https://knowledge.hubspot.com/workflows/view-workflow-changes)
   - [n8n: Workflow history](https://docs.n8n.io/workflows/history)
   - [Zendesk: Trigger revision history](https://support.zendesk.com/hc/en-us/articles/10356973691546)
2. Replay only the failed step, and block replay when the rule changed a lot; replace the always-green Replay on Failures. Zapier.
   - [Zapier: Replay Zap runs](https://help.zapier.com/hc/en-us/articles/8496241726989)
3. Auto-pause a rule after N consecutive errors (setting per rule) and show it on the rules list next to "Failing". Make (default 3).
   - [Make: Overview of error handling](https://help.make.com/Overview-of-error-handling)
   - [Make: Scenario settings](https://help.make.com/scenario-settings)
4. Error path per rule ("when this rule fails, do…"), as an option in the builder. n8n Error Trigger workflow; Make error handlers.
   - [n8n: Error handling](https://docs.n8n.io/flow-logic/error-handling)
   - [Make: Directives for error handling](https://www.make.com/en/help/errors/directives-for-error-handling)
5. Rule order and categories on All rules, since several rules can fire on one request. Zendesk trigger categories and reorder.
   - [Zendesk: Managing trigger categories for ticket triggers](https://support.zendesk.com/hc/en-us/articles/4408832263066-Managing-trigger-categories-for-ticket-triggers)
6. Approval step as a builder step type (pause until a person approves). Zapier Human in the Loop "Request Approval".
   - [Zapier: Human in the loop](https://zapier.com/blog/human-in-the-loop)

### AI agents and MCP

7. Test an agent before turning it on: simulated conversations and saved test cases, as a "Test" tab in the agent drawer. Intercom Fin (Simulations, Evals, Batch test); Decagon Simulations.
   - [Intercom: Test Fin AI Agent](https://www.intercom.com/help/en/articles/10521711-test-fin-ai-agent)
   - [Intercom: Fin Evals (beta)](https://www.intercom.com/help/en/articles/15899411-fin-evals-beta)
   - [Decagon: Simulations](https://decagon.ai/blog/decagon-simulations)
8. Per-tool permission with three states (Always allow / Needs approval / Blocked), grouped read vs write/delete, replacing the checkbox grid in "New MCP access" and the Approvals tab. Claude connectors.
   - [Claude: Connector tool permissions](https://support.claude.com/en/articles/11176164)
9. "Why did it do this" on each action-log row and approval: sources and instructions used. Intercom Fin answer inspection; Decagon Trace View.
   - [Fin: Debug Fin AI Agent answers](https://fin.ai/help/en/articles/13975884-debug-fin-ai-agent-answers)
   - [Decagon: Trace View](https://decagon.ai/blog/decagon-trace-view)
10. Content-gap recommendations with accept / edit / reject, linking AI agents to Help center → Gaps from chat. Intercom Fin recommendations.
    - [Intercom: Use AI-powered suggestions to improve Fin's content](https://www.intercom.com/help/en/articles/11394959-use-ai-powered-suggestions-to-improve-fin-s-content)
11. Always-on QA review of agent conversations against set criteria, as a view beside the action log. Decagon Watchtower.
    - [Decagon: A unified platform for conversational AI](https://decagon.ai/blog/a-unified-platform-for-conversational-ai)
12. Agent versioning with safe deploy. Decagon Agent Versioning.
    - [Decagon: Trace View](https://decagon.ai/blog/decagon-trace-view)
13. Keep a human owner when a card or request is delegated to an agent. Linear.
    - [Linear: AI agents](https://linear.app/docs/agents-in-linear)
    - [Linear: Assign and delegate issues](https://linear.app/docs/assigning-issues)
14. Scopes derived from the tools granted at install, re-consent when new tools are added (Connections). HubSpot remote MCP server.
    - [HubSpot: Integrate with the remote HubSpot MCP server](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/integrate-with-the-remote-hubspot-mcp-server)

### Incidents and status page

15. Subscribers page with per-component subscriptions, CSV import and a "Subscribe to updates" button on the public page. Statuspage; incident.io.
    - [Statuspage: Enable component subscriptions](https://support.atlassian.com/statuspage/docs/enable-component-subscriptions/)
    - [incident.io: Status page subscriptions](https://docs.incident.io/status-pages/subscriptions)
16. Incident update templates to pre-fill the composer. Statuspage.
    - [Statuspage: User guide](https://support.atlassian.com/statuspage/docs/read-the-statuspage-user-guide/)
17. Maintenance that moves itself to "In progress" and "Completed", with notify-subscribers checkboxes per stage. Statuspage.
    - [Statuspage: Schedule maintenance](https://support.atlassian.com/statuspage/docs/schedule-maintenance)
18. Editable escalation policy: ordered rules, each to a person or schedule, "repeat if nobody acknowledges" up to N times, plus an Acknowledge state on the incident. PagerDuty.
    - [PagerDuty: Escalation policy basics](https://support.pagerduty.com/docs/escalation-policies)
19. Named incident roles that are configurable (the page hard-codes Lead and Comms) and custom fields. incident.io.
    - [incident.io: Incident roles](https://docs.incident.io/incidents/incident-roles)
    - [incident.io: Custom fields](https://docs.incident.io/incidents/custom-fields)
20. Post-incident action items exported to board cards with status synced back (History drawer shows "Card #270" as plain text). incident.io follow-ups.
    - [incident.io: Follow-up issue tracker sync](https://docs.incident.io/post-incident/follow-up-issue-tracker-sync)
21. Monitor failure creates the incident, pages on-call and updates the status page in one chain; voice-call paging. Better Stack.
    - [Better Stack: Incident management](https://betterstack.com/incident-management)
22. Reopen linked requests after an early resolve. Zendesk problem / incident tickets.
    - [Zendesk: Working with problem and incident tickets](https://support.zendesk.com/hc/en-us/articles/4408835103898-Working-with-problem-and-incident-tickets)
23. Tunable spike detection (the Alerts panel shows it as a fixed source). Intercom Fin real-time incident detection.
    - [Fin: Real-time incident detection](https://fin.ai/help/en/articles/16541499-real-time-incident-detection)

## C. Connections

### Outbound from Automations

| From | To | State |
|---|---|---|
| Run drawer "Open" → `/crm/contacts?q=email` | `crm/Contacts.jsx` reads `q`, opens the single match | works |
| Run drawer → `/projects/web-app?card=WEB-236` / 239 / 221 | `projects/Space.jsx` reads `card`; cards exist | works |
| Run drawer → `/tickets/all-open?id=1042` etc. | `tickets/RequestList.jsx` reads `id`; all six ids exist | works |
| Run drawer → `/inbox/<view>?thread=t16` / t7 / t15 | `inbox/index.jsx` reads `thread` in any view | works |
| Run drawer → `/crm/deals?id=d6` | `crm/Records.jsx` reads `id` | works |
| Run drawer → `/inbox/comments` (hidden spam comment) | `commentsView` reads only `?post`; the comment is not located | broken (lands on list) |
| Run drawer → `/inbox/backlog` | view opens, no item | works, generic |
| Failed UptimeRobot run → `/incidents/history` | no incident exists for it; the rule creates a card | broken (wrong target) |
| Run drawer / Failures "Open rule", "Edit rule" → `/automations/rules?rule=id` | Rules reads `rule` | works |
| Template "Open" → `/automations/rules?rule=new id` | works within the session | works |
| Failures "Check Discord" → `/integrations/connected` | integrations does not read a parameter; Discord app not opened | broken (lands on list) |
| Failure f2 (board list renamed) | no link to the Billing board | missing |
| "Assign to team" / "Create task" team picker | reads live `teamsStore` from Settings | works |
| "Members are set in Settings, Members & roles, Teams" | text only; `/settings/members?tab=teams` exists and is read | missing link |
| Email template, WhatsApp template, Slack / Discord channel in actions | free text; no picker from CRM templates, Channels or the integration's channel list | missing |
| Rule → objects it changed | requests, conversations, cards and tasks show no "by rule X" link back (only social comments show "Auto-hidden by rule") | missing |

### Inbound to Automations

| From | To | State |
|---|---|---|
| `projects/Space.jsx` "Automations" button → `/automations/rules` | opens unfiltered; Rules has no board or section parameter | works, not filtered |
| `settings/access.jsx` "View automations" → `/automations/rules` | same | works, not filtered |
| `integrations/index.jsx` Discord "Failing automation" → `/automations/failures` | Failures page | works |
| `settings/tags.jsx` "Automations" select ("2 rules") | no link, no handler | broken |
| Topbar notifications | no notification for a failed rule | missing |

### Outbound from AI

| From | To | State |
|---|---|---|
| Approval "Open in thread" → `/inbox/acme-crm?thread=t1` | opens, but the thread is about a different question | works, wrong data |
| Approval "Open Billing board" → `/projects/billing-board` | board opens; none of the three cards is opened | works, generic |
| Approval "Open contact" → `/crm/contacts?q=sam@northwind.io` | contact opens | works |
| Approve / Reject | toast only: the card, contact or thread is not changed and no action-log row is added (l1 stays "Waiting") | broken |
| Action log "Open item" → card, thread, request, contact, deal, `/team/handover` | all targets exist and read the parameter | works |
| Action log "Undo", "Export" | toast only | broken |
| Agents table "N waiting" chip | not a link to the approval queue | missing |
| Agent drawer Activity rows | not linked to the log entry or the record | missing |
| Agents "Runs on the org API key" | no link to Connections | missing |

### Inbound to AI

| From | To | State |
|---|---|---|
| `settings/data.jsx` audit log → `/ai/log` | opens the list; ActionLog reads no parameter, so the row is not opened | works, generic |
| `integrations/index.jsx` MCP "Open AI & MCP" → `/ai/connections` | Connections page | works |
| Integrations payments: "AI agents need approval above $200 → Approval queue" | the queue has no payment-link item type | broken |
| `settings/access.jsx` role switches "Approve AI agent actions", "Assign work to AI agents" | not enforced or referenced in the queue or agents | missing |
| Topbar notifications, My work | no entry for pending approvals | missing |
| Card and request assignee pickers | agents are "assignable" per the agent drawer, but `projects/pickers.jsx` has no agent option | missing |
| Inbox composer AI draft | the same draft is not tied to the approval queue item | missing |

### Outbound from Incidents

| From | To | State |
|---|---|---|
| Linked request "#1036 / #1044" → `/tickets/all-open?request=id` | RequestList reads `request` | works |
| Linked "who · chat" → `threadHref` | inbox thread | works when a thread matches |
| Card WEB-232 → `cardHref` | card opens | works |
| "inc-263 on Slack", "Thread on Discord" | toast only | broken (external, acceptable) |
| Runbook → `/docs/engineering` | docs reads no parameter; the "Queue backlog" runbook is not opened | broken (lands on space) |
| "Start meeting" → `/meeting/room` | opens the Acme CRM customer demo | broken (wrong target) |
| History "Start review from template" → `/docs/templates` | template list; "Incident review" not preselected | works, generic |
| History "Review written in Team Docs" | no link, although docs has the INC-258 review page | missing |
| History action items "Card #270" | plain text, wrong ID format | missing |
| History "Linked requests" count | no link to the requests | missing |
| Post update → status page preview | the preview modal shows the new update | works |
| Post update → "Widget banner shown" | `widget/index.jsx` banner is hard-coded maintenance text | broken (toast only) |
| Post update / Resolve → linked requests | requests keep tag INC-263 and stay open in the Requests section | broken (toast only) |
| Resolve → History, Components, Team "Who's on now", Handover | all still show INC-263 as ongoing; state is local to the page | broken |
| Components status change → Active page preview, widget, portal | local state only | broken |
| Maintenance → widget banner, calendar, portal | no connection; the client portal has no status element at all | missing |
| Declare → "system-issue card created", "Kai Chen paged" | toast only; no card appears | broken |
| On-call ↔ Team → Schedule / Settings → Shifts | no link either way; data differs | missing |
| Components "Link a monitor in Integrations" | text only | missing link |

### Inbound to Incidents

| From | To | State |
|---|---|---|
| `tickets/RequestDetail.jsx` "Incident INC-263" → `/incidents/active` | Active page | works |
| `team/OnNow.jsx` "1 open incident" → `/incidents/active` | Active page | works |
| `docs/index.jsx` incident links → `/incidents/active` or `/incidents/history` | page opens; history does not open the incident | works |
| `integrations/index.jsx` Slack → `/incidents/on-call`, UptimeRobot → `/incidents/active` | pages open | works |
| Projects card WEB-232 (tag INC-263) | no link back to the incident | missing |
| Settings → API "incident.created" webhook event | exists; no matching automation trigger | missing |

## D. UX issues

### Across the three areas

- Naming does not match the sidebar. Automation sections say "Chat", "Projects", "Knowledge Base", "CRM & email"; the sidebar says Conversations, Boards, Help center, Customers. AI pages say "ticket" and "thread"; the app says request and conversation (Incidents reads the renamable label, the other two hard-code it). Other pages link to "AI & MCP" and "Incidents → On-call"; the sidebar calls them "AI agents" and "Status page".
- Incident management (Active, History, On-call) sits under Self-service → Status page.
- Filters use two patterns: page tabs on Rules and Failures, chip tabs (Segmented) on Runs, Action log, Approvals and History. DESIGN.md reserves chip tabs for modes.
- Two toast systems: `settings/toast` in Automations and AI, `crm/flash` in Incidents. No toast has Undo, though DESIGN.md asks for it on reversible actions.
- No confirmation on destructive or outward actions: Revoke access (including the org access all agents use), Disconnect app, Resolve incident (closes 12 requests, emails customers), Cancel maintenance ("Subscribers were told"), Remove override, Reject, Dismiss failure.
- Table rows open on click only (`components/ui.jsx` Table puts `onClick` on `tr`); they cannot be reached by keyboard. DESIGN.md: never put click handlers on non-buttons.
- Touch targets under 32px: builder "+" (24px), `.inc-mini` select (28px), `.inc-status` select (30px).
- Variables use three syntaxes: `{contact.name}` / `{card.list}`, `{customer}` / `{request_id}`, and WhatsApp `{{1}}`.
- "Cmd+K" in agent triggers; the topbar says "Ctrl K".

### Automations

- Builder loses edits: condition rows, and/or, country scope, wait amount and unit, "or until", stop on reply, channel chips, "Comments on", Store and Audience are uncontrolled and reset when another step is selected (`Builder.jsx`, StepSettings `key=cur.id`). Wait title never changes when the number does.
- Back arrow discards unsaved changes with no warning. Toggling "On" does not clear the "Saved" label.
- Changing the trigger section keeps the old filter text. Action "Section" is independent of the action, so "Knowledge Base + Send Slack message" is allowed.
- Country scope chip never shows "Only these" even when the step has countries.
- "Country scope: all countries" repeats on almost every condition (DESIGN.md hard rule 3).
- No step reorder, no duplicate, no rule delete.
- "Test run" is toast only.
- Replay from the Run drawer adds a new successful run but leaves the failure open and the rule "Failing"; Replay from Failures rewrites the original run to Succeeded. Dismiss leaves "Failing" on the rule.
- Failures page has one primary button per card, so two primaries on screen.
- Below 860px the step settings drop under the canvas; selecting a step does not scroll to them.
- Vague button labels: "Open" (templates, run drawer). DESIGN.md asks for specific verbs.

### AI

- Agent drawer saves only avatar, name and handle. Tools, outside servers, trigger, details, approval modes, scope and instructions are uncontrolled and lost on Save (`Agents.jsx`).
- An agent can be created with an empty name. No delete or duplicate.
- Instructions field is rebuilt from the description plus boilerplate each time.
- Approvals: with a filter on, the detail pane can show an item that is not in the filtered list (`cur` is looked up in `items`, not `list`; `Approvals.jsx` line 18).
- Approvals: a three-change batch is all or nothing; draft edits are not captured; no reject reason; "Decided just now" has no undo.
- On a phone the approval detail sits below the whole list with no jump to it; change rows (title + from → to) do not wrap.
- Connections: feature switches, cap field, permission grid and expiry do nothing. "I've added it" does not start with a verb. Disconnecting Claude leaves "Rafi — Claude" in the access table.
- Action log section filter omits "Docs & KB" and "Reports". No date filter or paging. Undo state is lost on navigation.
- `ai.css` `.ai-bubble` hard-codes 14px / 4px radii (DESIGN.md: no hard-coded radii).
- Six tabs inside a 520px drawer scroll sideways with a hidden scrollbar.

### Incidents

- Clicking the "Resolved" stage does nothing; clicking other stages changes the stage with no update posted. The Stage select in the composer changes the stage before "Post update" is pressed.
- Composer button turns primary while "Declare incident" is also primary: two primaries.
- The internal-note toast says "posted to #inc-263" regardless of the Slack setting.
- Declare dialog: title is prefilled "Reports DB replica lag" whichever alert opened it.
- After Resolve the incident stays on "Active incidents" with no reopen and no empty state for "no active incidents".
- Status preview: header always "Updated today, 10:40 GMT+6" even after a new update; public times are GMT+6 while maintenance is UTC; no maintenance, incident history, uptime or subscribe on the preview.
- Components: no edit, rename, delete, reorder or group management. Button "Add" is not specific.
- Maintenance: "Components" is a single select though maintenances list several; message and three switches are ignored; no end-after-start check; no edit; row button "Cancel" reads like a dialog cancel.
- On-call: top cards ignore overrides; "Instead of" is not checked against the rota; people list is four hard-coded names; SEV-1 switch saves nothing; no empty or error state for an uncovered shift.
- History: no search, no export.

## Not checked

- Nothing was run in a browser; phone findings come from reading the CSS breakpoints.
- Not verified by search: "N orgs use this" template counters, one-click undo of AI actions, an official Discord MCP server, an official Zendesk MCP server, Instatus, Sierra, Zendesk AI agents, Intercom Workflows branching, Zapier folders and history export.
- The Slack and Discord incident panel on On-call was skipped as instructed.
- I did not compare every inbox thread against every AI log row; only the linked ones.

## Sources

- [Zapier: Replay Zap runs](https://help.zapier.com/hc/en-us/articles/8496241726989)
- [Zapier: Restore your Zap to a prior version with version rollback](https://help.zapier.com/hc/en-us/articles/14094586364941-Restore-your-Zap-to-a-prior-version-with-version-rollback)
- [Zapier: Create Zap drafts and versions](https://help.zapier.com/hc/en-us/articles/8496260938125)
- [Zapier: Human in the loop](https://zapier.com/blog/human-in-the-loop)
- [Zapier: Add approval steps to your agent's instructions](https://help.zapier.com/hc/en-us/articles/41776074420493)
- [n8n: Error handling](https://docs.n8n.io/flow-logic/error-handling)
- [n8n: Workflow history](https://docs.n8n.io/workflows/history)
- [Make: Overview of error handling](https://help.make.com/Overview-of-error-handling)
- [Make: Scenario settings](https://help.make.com/scenario-settings)
- [Make: Directives for error handling](https://www.make.com/en/help/errors/directives-for-error-handling)
- [Zendesk: Trigger revision history](https://support.zendesk.com/hc/en-us/articles/10356973691546)
- [Zendesk: Managing trigger categories for ticket triggers](https://support.zendesk.com/hc/en-us/articles/4408832263066-Managing-trigger-categories-for-ticket-triggers)
- [Zendesk: Working with problem and incident tickets](https://support.zendesk.com/hc/en-us/articles/4408835103898-Working-with-problem-and-incident-tickets)
- [HubSpot: View workflow changes](https://knowledge.hubspot.com/workflows/view-workflow-changes)
- [HubSpot: Integrate with the remote HubSpot MCP server](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/integrate-with-the-remote-hubspot-mcp-server)
- [Intercom: Model Context Protocol (MCP)](https://developers.intercom.com/docs/guides/mcp)
- [Intercom: Test Fin AI Agent](https://www.intercom.com/help/en/articles/10521711-test-fin-ai-agent)
- [Intercom: Fin Evals (beta)](https://www.intercom.com/help/en/articles/15899411-fin-evals-beta)
- [Fin: Debug Fin AI Agent answers](https://fin.ai/help/en/articles/13975884-debug-fin-ai-agent-answers)
- [Intercom: Use AI-powered suggestions to improve Fin's content](https://www.intercom.com/help/en/articles/11394959-use-ai-powered-suggestions-to-improve-fin-s-content)
- [Fin: Real-time incident detection](https://fin.ai/help/en/articles/16541499-real-time-incident-detection)
- [Claude: Connector tool permissions](https://support.claude.com/en/articles/11176164)
- [Decagon: Simulations](https://decagon.ai/blog/decagon-simulations)
- [Decagon: Trace View](https://decagon.ai/blog/decagon-trace-view)
- [Decagon: A unified platform for conversational AI](https://decagon.ai/blog/a-unified-platform-for-conversational-ai)
- [Linear: AI agents](https://linear.app/docs/agents-in-linear)
- [Linear: Assign and delegate issues](https://linear.app/docs/assigning-issues)
- [Chatwoot: OpenAI integration (AI assist)](https://www.chatwoot.com/docs/user-guide/features/ai-assist/)
- [Statuspage: Schedule maintenance](https://support.atlassian.com/statuspage/docs/schedule-maintenance)
- [Statuspage: Enable component subscriptions](https://support.atlassian.com/statuspage/docs/enable-component-subscriptions/)
- [Statuspage: User guide](https://support.atlassian.com/statuspage/docs/read-the-statuspage-user-guide/)
- [incident.io: Status page subscriptions](https://docs.incident.io/status-pages/subscriptions)
- [incident.io: Follow-up issue tracker sync](https://docs.incident.io/post-incident/follow-up-issue-tracker-sync)
- [incident.io: Incident roles](https://docs.incident.io/incidents/incident-roles)
- [incident.io: Custom fields](https://docs.incident.io/incidents/custom-fields)
- [PagerDuty: Escalation policy basics](https://support.pagerduty.com/docs/escalation-policies)
- [Better Stack: Incident management](https://betterstack.com/incident-management)
