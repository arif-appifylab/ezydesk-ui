# EzyDesk — additions: channels, ecommerce, visitor tracking, SaaS

Target customers now explicitly include **ecommerce stores** and **SaaS companies**. Features below are taken from what platforms of this type actually ship (Help Scout, REVE Chat, Intercom, Crisp, Tidio, Gorgias, Zendesk, Freshchat, LiveChat). **Still out of scope:** voice / phone calls / voice AI, billing & plans, Stripe, custom CSS.

## 1. Channels (all land in the same inbox, under the right product + identity tag)
- **Website chat** (existing), **Email** (shared support mailbox per product, e.g. support@acmecrm.com, forwarding + send-as), **Facebook Messenger**, **Instagram DMs** (incl. story replies and story mentions), **WhatsApp Business**, **Telegram**, **SMS** (via Twilio).
- **Social comments**: Facebook and Instagram comments on posts and ads arrive as their own items. Actions: reply publicly, reply privately (moves to DM), like, hide, delete; auto-hide rules for spam/keywords; shows the post/ad thumbnail and caption.
- Each thread shows a channel icon; thread list can filter by channel. A customer reaching out on several channels is one contact (identity merge rules still apply; channel is shown per message).
- **WhatsApp rules shown in UI**: 24-hour reply window indicator; outside it, only approved **message templates** can be sent.
- Channel setup lives in **Settings → Channels**: connect Facebook pages, Instagram accounts, WhatsApp numbers, Telegram bot, SMS number, email inboxes; map each to a **product**, team and identity-tag rules; status (connected / needs attention).

## 2. Ecommerce (Shopify, WooCommerce)
- Store connection in Integrations (Shopify, WooCommerce), mapped to a product.
- **Contact panel → Orders**: recent orders with number, date, items, total, payment + fulfilment status, tracking number + carrier link, shipping address; customer lifetime value and order count.
- **Order actions from the inbox** (performed in the store): refund (full/partial), cancel, edit shipping address, resend tracking / confirmation, create discount code. Each action leaves a system note.
- **Send product card** in chat (image, name, price, link) and **cart view** for live visitors.
- **Order tracking self-service**: widget "Track my order" (email + order number → status timeline); chatbot answers "Where is my order?" automatically.
- **Abandoned cart** proactive message (rule-based) and **post-purchase** messages.
- **Returns / exchange request** form → creates a request with the order attached.
- **Revenue influenced by support** in reports (orders placed after a chat).

## 3. Live visitor tracking
- **Inbox → Live visitors**: everyone on the site right now — name or "Visitor", country/city, current page, pages this visit, time on site, source/referrer/UTM, product, identity tag, cart value (ecommerce), returning vs new, chat status. Filters (product, page, country, has cart, identified). Click a visitor → detail panel with page journey timeline and **Start chat** (proactive), **Co-browse**.
- **Proactive triggers** (Settings → Messages & triggers): rules like "on /pricing for 60 s", "cart value > $100 and idle 2 min", "exit intent", "returning visitor", "came from Google Ads"; message types: chat message, banner, popup/announcement, product tour, NPS/CSAT survey. Frequency caps, audience (product, tag, country, page, identified/anonymous, user attributes).

## 4. SaaS-specific
- Identify call (existing) carries **user attributes & events** (plan, signup date, last seen, seats, feature used). Shown in contact panel; usable in proactive triggers, routing and segments.
- **In-app messages, product tours, changelog announcements, NPS surveys** targeted by attributes/events.

## 5. Agent productivity (from Help Scout / Intercom)
- **Send later** (schedule a reply), **follow** a conversation, **saved replies with variables** (exists — keep), conversation **tags**, **split** a message into a new conversation.

## 6. Campaigns & broadcasts
- CRM campaigns can be sent by **email, WhatsApp (approved templates), SMS, Messenger** (respecting platform rules/opt-in). Replies come back into the inbox.

## 7. Reports
- **Channels report**: volume and first-response time by channel, social comment response time.
- **Ecommerce report**: chats with orders, revenue influenced, top order-related contact reasons, WISMO automation rate.
- **AI topics & trends**: recurring topics, rising issues, sentiment (from conversations, via connected AI / MCP).
- **Visitors & proactive**: visitors, proactive messages sent, chat-start rate, conversion.

## 8. Payment links in chat (decided, not built yet)
- Agents (and AI agents) send a **payment request** from the composer or `/payment`: amount, description, optional order → payment card in the thread with a Pay button → status Sent / Opened / Paid / Failed / Expired; note on the contact timeline.
- **Gateways: the same ones EzyCourse uses, including ShurjoPay and SSLCommerz** (connected under Integrations → Payments). This is for the org's own customers; it is not EzyDesk billing.
- Also planned: Viber channel, WhatsApp via Twilio as a second connection route, Meta ad attribution on conversations.
