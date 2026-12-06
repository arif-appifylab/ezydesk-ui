# EzyDesk Design System

Follow these rules for every screen in EzyDesk. All styles live in `src/styles/ezydesk.css`. Import it once in `src/main.tsx`:

```ts
import './styles/ezydesk.css'
```

Never hard-code colors, font sizes, radii or shadows. Use the CSS variables and classes in `ezydesk.css`. If something is missing, add a new variable or class there first, then use it.

## Setup

- **Fonts:** Geist (all text) and Geist Mono (numbers, times, IDs, overlines). `ezydesk.css` loads both from Google Fonts. To bundle them instead, run `npm i @fontsource-variable/geist @fontsource-variable/geist-mono`, import both in `main.tsx`, remove the `@import` at the top of `ezydesk.css`, and change `--font-sans` / `--font-mono` to `"Geist Variable"` / `"Geist Mono Variable"`.
- **Icons:** `lucide-react` only. Always `strokeWidth={1.8}`. Size 18 in navigation and buttons, 16 in controls and list icons, 14 next to meta text, 12 in channel badges. Icons use `currentColor`. Never use emoji.
- **Dark mode:** set `data-theme="dark"` on `<html>`. Every variable switches automatically.

## Voice and copy

- Sentence case everywhere: "Create card", not "Create Card".
- Buttons start with a verb and are specific: "Resolve", "Add task", "Merge contacts". Never "Submit" or "OK".
- Keep text short. One meta line per row, five words or fewer where possible.
- No exclamation marks in the UI.

## Hard rules

1. **No counts on tabs.** Never show a number inside or next to a tab label (page tabs, chip tabs, view switchers). The only counts in the app are unread counts in the sidebar (`.ez-nav-item__count`, `.ez-rail__count`).
2. **One primary button per area.** Secondary for the next most common action, ghost for everything else.
3. **Don't repeat information.** If the topbar shows the shift, no card shows it again. If an icon shows the item type, don't add a type badge.
4. **Badges only when they matter:** SLA, overdue, VIP, backlog, status in tables. Not on every row.
5. **Numbers, times, IDs and money use tabular figures** (`.ez-mono`, `.ez-stat`, `.ez-row__time`). `--font-mono` now points to Geist, so they read like normal text but digits line up.
6. **Internal notes are always amber** (`--note-bg`, `--note-border`, `--note-text`, `.ez-note`, `.ez-composer--note`).
7. **Text contrast:** use `--text-strong`, `--text-body` or `--text-muted` for text. `--text-subtle` is only for placeholders and icons. For warning and success text on light tints, use the 700 shade (`--c-warning-700`, `--c-success-700`).
8. **No gradients, no colored left-border cards, no heavy shadows.** Cards are white with a 1px `--border-subtle` and `--shadow-sm`.

## Layout

- App shell: `.ez-shell` > `.ez-sidebar` (240px) or `.ez-rail` (64px collapsed) + `.ez-main` > `.ez-topbar` (56px) + content.
- Page content: `.ez-content` (full width in the dashboard; max width 1240px in super admin and portal; 32px top padding, 40px sides).
- Conversations: inbox 320px, thread fills the rest, details panel 300px. Each pane scrolls on its own.
- Spacing is on a 4px grid (`--space-*`). Gaps between page blocks: 24px. Inside cards: 16–20px.
- Radius: 8px controls, 12px cards and panels, 16px dialogs, pill for status pills and the shift pill.

## Type scale

| Use | Size / weight | Class |
|---|---|---|
| Page title | 26 / 600, tracking -0.02em | `.ez-page-title` |
| Section title | 15 / 600 | `.ez-section-title` |
| Row title | 14 / 500 | `.ez-row-title` |
| Body | 14 / 400 | default |
| Meta | 12, muted | `.ez-meta` |
| Stat number | 24 / 600 mono | `.ez-stat` |
| Overline | 11 mono, caps, 0.08em | `.ez-overline` |

## Color

- Primary: indigo `--color-primary` (#4F46E5); light version `--color-primary-subtle` (#EEF1FF) for selected states.
- Page background `--surface-page` (#F7F8FA), cards `--surface-card` (#FFFFFF), hover `--surface-hover`.
- Status: success, warning, danger, info, each with a `-subtle` background.
- Product dots: CRM indigo, Pay green, Store amber (`--product-crm`, `--product-pay`, `--product-store`). Always pair the dot with the product name.
- Avatars: initials on a tint, using `.ez-tint-*` (100 background + 700 text).

## Navigation

- **Sidebar order:** Home, Conversations, Customers, Work, Team, Self-service, Automate. Settings and the user sit at the bottom.
- **Dropdowns:** every module is a `<button class="ez-nav-item" aria-expanded>` with a chevron and a `.ez-subnav` of sub-pages. The Conversations item carries the live unread count; its views (All, Mine, Backlog…) live in the inbox header menu.
  - Conversations: Conversations, Live visitors, Team chat, Social comments, Requests
  - Home: My work, My calendar (a reminder is a task with a reminder time)
  - Customers: Contacts, Deals, Campaigns
  - Work: Boards, Calendar, Bookings, Meetings, Docs
  - Team: People, Shifts, Handover notes, Announcements
  - Self-service: Help center, Client portal
  - Automate: Automations, AI agents, Reports
- **Active page:** `aria-current="page"`, which gives the indigo-subtle background.
- **Collapsed rail:** icons only, 40px targets. Modules with sub-pages open an `.ez-flyout` on hover or click.
- **Topbar:** breadcrumb (left), search with "Ctrl K" (center, max 440px), Create (primary, small), Ask AI (icon), notifications (icon), shift pill (`.ez-shift-pill`).

## Components

### Buttons
- `.vela-btn` + `--primary` / `--secondary` / `--ghost` / `--danger` / `--link`. Sizes: default 40px, `--sm` 32px (use `--sm` in toolbars, headers and cards).
- Icon-only: `.vela-iconbtn` (+ `--sm`, `--outline`, `--solid`). Always add `aria-label`.

### Tabs
- **Page tabs** switch what a list shows: `.vela-tabs` + `.vela-tab[aria-selected]`, underline style. No counts.
- **Mode tabs** switch how something works (Reply / Edit / Note): `.ez-chip-tabs` + `.ez-chip-tab[aria-selected]`. The selected tab has an indigo-subtle background, an indigo-200 border and indigo text. No counts.
- Never use a grey segmented "pill" switcher.

### Forms
- `.vela-field` > `.vela-field__label` + `.vela-input` + `.vela-field__hint` / `__error`.
- Search: `.vela-input-group` with `.vela-input-group__icon` and `.vela-input--has-icon`.
- Checkbox `.vela-check`, radio `.vela-check--radio`, switch `.vela-switch`. Simple row checkboxes: `.ez-checkbox`.

### Data display
- Badges: `.vela-badge--neutral | primary | success | warning | danger | info`.
- Tags: `.vela-tag` (+ `.vela-tag__close` for removable).
- Avatars: `.vela-avatar--xs | sm | md | lg` (24 / 32 / 36 / 44) + `.ez-tint-*` + optional `.vela-avatar__status--online | away | offline`.
- Cards: `.vela-card` (+ `__header`, `__body`, `__footer`).
- Stats: `.ez-stats` > `.ez-stat-cell` (label with a 14px icon, `.ez-stat` value, delta).

### Lists
- Group header `.ez-list-group`, row `.ez-row` = checkbox + `.ez-row__icon` + `.ez-row__body` (row title + one meta line) + optional `.ez-row__time` (`--late` in red).

### Tables
- `.ez-table-wrap` > `.ez-table-toolbar` (search, Filter, active filter tags, then Export (ghost) and one primary action on the right) > `.ez-table-scroll` > `table.ez-table` > `.ez-table-footer` (bulk actions on the left, page arrows on the right).
- One-line rows only. IDs use `.ez-table__id`. Times and numbers go in right-aligned `.ez-num` cells. Status is a badge. Assignee is a 24px avatar + first name. A row's "more" button appears on hover.
- Selected rows: `tr[aria-selected="true"]`.

### Conversations
- Inbox row `.ez-conv`: 36px avatar with `.ez-channel-badge` (chat, email, Instagram, portal), name + time, one-line preview, then the product label and at most two badges (SLA, VIP, Backlog). Unread rows use `.ez-conv--unread` and `.ez-unread-dot`.
- Thread: `.ez-event` for system events (one line, 14px icon), `.ez-bubble--customer` / `--agent`, `.ez-note` for internal notes. Group a note and its replies in one `.ez-note`.
- Composer `.ez-composer`: optional `.ez-ai-suggestion` (Use draft / Rewrite / dismiss), then `.ez-composer__head` with chip tabs Reply / Edit / Note, then the textarea, then `.ez-composer__tools` (attach, snippets, help article, booking link, then Send on the right). In Note mode, add `.ez-composer--note`.
- Integrations: "Create card in Stafflog" and "Report bug with Skreno" go in the thread header or composer toolbar, and in menus.
- Details panel: customer header (avatar, name, verified icon, email), duplicate suggestion, tabs Details / Copilot, `.ez-facts` list, products, collapsible sections.

### Feedback
- Inline alerts `.vela-alert--info | success | warning | danger` (16px icon + one sentence).
- Toasts `.ez-toast`, bottom left, with an Undo link when an action can be undone.
- Dialogs `.vela-overlay` > `.vela-dialog` (title, one-sentence description, Cancel + a primary action named for what it does).
- Empty states `.ez-empty`: icon tile, short title, one sentence, one secondary button.
- Loading: `.ez-skeleton` blocks, never a page-wide spinner.
- Menus `.ez-menu` > `.ez-menu__item` (16px icon, optional `kbd` shortcut on the right), `.ez-menu__sep`, destructive items last with `--danger`.

## Accessibility

- Use real `<button>`, `<a href>` and `<input>` + `<label>`. Never put click handlers on a `<div>`.
- Icon-only buttons need `aria-label`. Decorative icons get `aria-hidden="true"`.
- Tabs use `role="tablist"` / `role="tab"` / `aria-selected`.
- Focus is shown with the 3px indigo ring (`--shadow-focus`). Never remove it.
- Minimum touch target is 32px in dense desktop UI and 40px elsewhere.
