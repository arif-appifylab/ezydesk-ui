// Channel definitions + monochrome channel glyphs (lucide has no brand icons in v1).
import { Mail, MessageCircle, MessageSquareText, PhoneCall } from 'lucide-react'
import { cx } from '../../components/ui'

const glyph = (paths) => function Glyph({ size = 14, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{paths}</svg>
  )
}

export const Messenger = glyph(<>
  <path d="M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.6c.9.2 1.8.4 2.7.4 5 0 9-3.7 9-8.5S17 3 12 3z" />
  <path d="m7.5 13.5 3.2-3.3 2.6 2.1 3.2-3.3" />
</>)
export const Instagram = glyph(<>
  <rect x="3" y="3" width="18" height="18" rx="5" />
  <circle cx="12" cy="12" r="4" />
  <path d="M17.5 6.5h.01" />
</>)
export const WhatsApp = glyph(<>
  <path d="M3.5 20.5 4.8 16.4A8.5 8.5 0 1 1 7.9 19.3z" />
  <path d="M9 8.6c0 3.3 3 6.4 6.4 6.4l1.1-1.4-2-1.1-1 .9c-1-.4-2-1.4-2.4-2.4l.9-1-1-2z" />
</>)
export const Telegram = glyph(<>
  <path d="M21.5 4 2.5 11.4l6.4 2.2 2.3 6.4 3.4-4 5 3.6z" />
  <path d="m8.9 13.6 8.4-6.3" />
</>)
export const Facebook = glyph(<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />)

export const Discord = glyph(<>
  <path d="M8.6 6.2c2.2-.6 4.6-.6 6.8 0" />
  <path d="M8 17.4c2.6.8 5.4.8 8 0" />
  <path d="M8.6 6.2 8 5 5.6 5.9C3.6 9 2.8 12.6 3.1 16.6L7 19l1-1.6" />
  <path d="M15.4 6.2 16 5l2.4.9c2 3.1 2.8 6.7 2.5 10.7L17 19l-1-1.6" />
  <circle cx="9.3" cy="12.2" r="1.3" />
  <circle cx="14.7" cy="12.2" r="1.3" />
</>)

export const CHANNELS = [
  { id: 'chat', label: 'Website chat', Icon: MessageCircle },
  { id: 'email', label: 'Email', Icon: Mail },
  { id: 'messenger', label: 'Messenger', Icon: Messenger },
  { id: 'instagram', label: 'Instagram', Icon: Instagram },
  { id: 'whatsapp', label: 'WhatsApp', Icon: WhatsApp },
  { id: 'telegram', label: 'Telegram', Icon: Telegram },
  { id: 'viber', label: 'Viber', Icon: PhoneCall },
  { id: 'discord', label: 'Discord', Icon: Discord },
  { id: 'sms', label: 'SMS', Icon: MessageSquareText },
]
export const channelById = (id) => CHANNELS.find((c) => c.id === id) ?? CHANNELS[0]

/** boxed: small tile; badge: .ez-channel-badge on an avatar; otherwise the bare glyph. Icons use currentColor. */
export function ChannelIcon({ id, size = 12, boxed = true, badge, className }) {
  const c = channelById(id)
  const I = c.Icon
  if (badge) return <span className={cx('ez-channel-badge', className)} title={c.label}><I size={12} strokeWidth={1.8} aria-hidden="true" /><span className="sr-only">{c.label}</span></span>
  if (!boxed) return <I size={size} strokeWidth={1.8} className={className} aria-hidden="true" />
  return <span className={cx('inbox-ch', className)} title={c.label} aria-label={c.label}><I size={size} strokeWidth={1.8} aria-hidden="true" /></span>
}

// WhatsApp threads carry the route they came through. Business numbers: Acme Pay +44 20 7946 0958 and
// Acme CRM +1 415 555 0178 on the Meta Cloud API; Acme Store +1 415 555 0142 via Twilio.
export const WA_ROUTES = { meta: 'Meta Cloud API', twilio: 'via Twilio' }
export const waRoute = (t) => (t.channel === 'whatsapp' ? WA_ROUTES[t.waRoute ?? 'meta'] : null)

// Shared support mailbox per product (send-as address for email replies)
export const MAILBOX = { 'acme-crm': 'support@acmecrm.com', 'acme-pay': 'help@acmepay.io', 'acme-store': 'orders@shop.acme.com' }

// From addresses per product. A product with more than one mailbox lets the operator pick the From address.
export const MAILBOXES = {
  'acme-crm': ['support@acmecrm.com', 'sales@acmecrm.com'],
  'acme-pay': ['help@acmepay.io'],
  'acme-store': ['orders@shop.acme.com', 'returns@shop.acme.com'],
}
// What each channel does with rich text: keep it, convert it to the channel's own marks, or remove it.
export const FORMATTING = { chat: 'rich', email: 'rich', whatsapp: 'convert', telegram: 'convert', messenger: 'strip', instagram: 'strip', viber: 'strip', sms: 'strip', discord: 'convert' }
