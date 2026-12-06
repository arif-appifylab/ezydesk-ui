// Slack and Discord: the Manage drawer of each app, plus the small pieces other pages reuse
// (channel picker with the "app is not in this channel" state, and the chat-style message rows).
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Hash, Lock } from 'lucide-react'
import { Button, Chip, Avatar, Select, Switch, Checkbox, Alert, cx } from '../../components/ui'
import { PRODUCTS } from '../../data/mock'
import { useStore, toast } from '../settings/toast'
import { SLACK_CHANNELS, DISCORD_FORUMS, DISCORD_CHANNELS, isPrivateChannel, channelName } from './data'
import { chatAppsStore, patchChatApp } from './store'
import './integrations.css'

/** True when the EzyDesk app cannot post to this Slack channel (private, and nobody invited the app yet). */
export const slackChannelMissing = (slack, channel) => isPrivateChannel(channel) && !slack.joined.includes(channel)

/* ---------------- Shared pieces ---------------- */

/** One message in a Slack or Discord style thread. app: shows the APP mark; meta: short line after the time. */
export function ChatMsg({ who, at, app, meta, reply, children }) {
  return (
    <div className={cx('integrations-msg', reply && 'reply')}>
      <Avatar name={who} size={24} />
      <div className="grow integrations-msg__main">
        <div className="integrations-msg__head">
          <b>{who}</b>
          {app && <span className="integrations-msg__app">App</span>}
          {at && <span className="ez-mono integrations-msg__at">{at}</span>}
          {meta && <span className="integrations-msg__meta">{meta}</span>}
        </div>
        <div className="integrations-msg__text">{children}</div>
      </div>
    </div>
  )
}

/** Frame for a thread: a channel line on top, messages below. */
export function ChatThread({ channel, title, right, children, className }) {
  const priv = channel && isPrivateChannel(channel)
  const Ic = priv ? Lock : Hash
  return (
    <div className={cx('integrations-thread', className)}>
      {channel && (
        <div className="integrations-thread__head">
          <Ic size={14} strokeWidth={1.8} aria-hidden="true" />
          <span className="grow truncate">{channelName(channel).replace('#', '')}{title ? ` · ${title}` : ''}</span>
          {right}
        </div>
      )}
      <div className="integrations-thread__body">{children}</div>
    </div>
  )
}

/** The state for a private channel the app was never invited to, with how to fix it. */
export function SlackNotInChannel({ channel }) {
  const [checking, setChecking] = useState(false)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const name = channelName(channel)
  const check = () => {
    setChecking(true)
    timer.current = setTimeout(() => {
      chatAppsStore.set((s) => ({ ...s, slack: { ...s.slack, joined: [...new Set([...s.slack.joined, channel])] } }))
      toast(`EzyDesk app found in ${name}`)
    }, 900)
  }
  return (
    <Alert tone="warning">
      <div className="stack sm">
        <span><b>The EzyDesk app is not in {name}.</b> Slack hides private channels from an app until someone invites it, so nothing can be posted there yet.</span>
        <span className="small">To fix it, open {name} in Slack, send <code className="integrations-code">/invite @EzyDesk</code>, then check again.</span>
        <div><Button size="sm" disabled={checking} onClick={check}>{checking ? 'Checking' : 'Check again'}</Button></div>
      </div>
    </Alert>
  )
}

/** Slack channel picker. Shows the not-in-channel state under the picker when it applies. */
export function SlackChannelSelect({ value, onChange, label = 'Slack channel' }) {
  const [apps] = useStore(chatAppsStore)
  return (
    <div className="stack sm">
      <Select value={value} onChange={(e) => onChange(e.target.value)} options={SLACK_CHANNELS} aria-label={label} />
      {slackChannelMissing(apps.slack, value) && <SlackNotInChannel channel={value} />}
    </div>
  )
}

const Sub = ({ title, desc, children }) => (
  <section className="stack sm">
    <div>
      <div className="integrations-sub flush">{title}</div>
      {desc && <p className="small muted integrations-desc">{desc}</p>}
    </div>
    {children}
  </section>
)

const Opt = ({ label, desc, on, onChange }) => (
  <div className="integrations-opt">
    <div className="grow integrations-opt__text"><div className="small">{label}</div>{desc && <div className="xs muted">{desc}</div>}</div>
    <Switch on={on} onChange={onChange} label={label} />
  </div>
)

const Pick = ({ label, children }) => (
  <div className="integrations-pick"><span className="small">{label}</span><div className="integrations-pick__ctrl">{children}</div></div>
)

/** Looks like a button inside a preview; it is a picture of the other app, not a control. */
const Fake = ({ children }) => <span className="integrations-fakebtn">{children}</span>

const Unfurl = ({ kind, id, title, meta }) => (
  <div className="integrations-unfurl">
    <div className="xs muted">EzyDesk · {kind}</div>
    <div className="small"><span className="ez-mono">{id}</span> · {title}</div>
    <div className="xs muted">{meta}</div>
  </div>
)

/* ---------------- Slack ---------------- */
export function SlackManage() {
  const [apps] = useStore(chatAppsStore)
  const s = apps.slack
  const set = (patch) => patchChatApp('slack', patch)
  const setAnswer = (patch) => set({ answer: { ...s.answer, ...patch } })
  const me = s.linked ? 'Rafi Hasan' : 'EzyDesk'

  return (
    <>
      <Sub title="Your Slack account" desc="Each person links their own account, so replies and cards made from Slack carry their name and photo.">
        <div className="integrations-opt">
          <Avatar name="Rafi Hasan" size={32} />
          <div className="grow integrations-opt__text">
            <div className="small">{s.linked ? 'Rafi Hasan · @rafi' : 'Not linked'}</div>
            <div className="xs muted">{s.linked ? 'acme.slack.com · linked 3 Sep' : 'Your replies from Slack show as the EzyDesk app.'}</div>
          </div>
          {s.linked
            ? <Button size="sm" variant="ghost" onClick={() => { set({ linked: false }); toast('Slack account unlinked') }}>Unlink</Button>
            : <Button size="sm" onClick={() => { set({ linked: true }); toast('Slack account linked as @rafi') }}>Link</Button>}
        </div>
      </Sub>

      <Sub title="Answer customers from Slack" desc="Each conversation is sent to a channel as a thread. A reply in the thread goes to the customer.">
        <Opt label="Send conversations to Slack" on={s.answer.on} onChange={(v) => setAnswer({ on: v })} />
        {s.answer.on && (
          <>
            <Pick label="Channel"><SlackChannelSelect value={s.answer.channel} onChange={(v) => setAnswer({ channel: v })} label="Channel for conversations" /></Pick>
            <div>
              <div className="small integrations-picklabel">Products</div>
              <div className="row wrap integrations-checks">
                {PRODUCTS.map((p) => (
                  <label key={p.id} className="row small integrations-check">
                    <Checkbox checked={s.answer.products.includes(p.id)} label={p.name}
                      onChange={(v) => setAnswer({ products: v ? [...s.answer.products, p.id] : s.answer.products.filter((x) => x !== p.id) })} />{p.name}
                  </label>
                ))}
              </div>
              {s.answer.products.length === 0 && <div className="xs muted integrations-hint">Pick at least one product, or no conversation is sent.</div>}
            </div>
            <div>
              <div className="xs muted integrations-picklabel">Preview of a thread</div>
              <ChatThread channel={s.answer.channel}>
                <ChatMsg who="EzyDesk" app at="10:31">
                  <div><b>John Carter</b> · Acme Pay · Website chat</div>
                  <div>Hi, my invoice for November shows $120 but I am on the $80 plan. Can you check?</div>
                  <div className="row wrap integrations-fakes"><Fake>Resolve</Fake><Fake>Add note</Fake><Fake>Block</Fake></div>
                </ChatMsg>
                <ChatMsg reply who={me} app={!s.linked} at="10:34" meta="Sent to the customer">Hi John, I can see the invoice. The plan change on 3 Nov was prorated twice. I am raising it with billing now.</ChatMsg>
                <ChatMsg reply who="John Carter" at="10:36" meta="Customer">Thanks. Will the extra $40 come back to the same card?</ChatMsg>
              </ChatThread>
              {!s.linked && <div className="xs muted integrations-hint">Link your Slack account above so replies carry your name and photo.</div>}
            </div>
          </>
        )}
      </Sub>

      <Sub title="Create from Slack" desc="Turn any Slack message into a card or a request. The message text and a link back to it are added.">
        <Opt label="“Create card” in the message menu" on={s.menuCard} onChange={(v) => set({ menuCard: v })} />
        <Opt label="“Create request” in the message menu" on={s.menuRequest} onChange={(v) => set({ menuRequest: v })} />
        <Opt label="Create with an emoji reaction" desc="React to a message with the emoji to create the card or request." on={s.emoji} onChange={(v) => set({ emoji: v })} />
        {s.emoji && (
          <div className="grid g2">
            <Pick label="Card"><Select className="ez-mono" value={s.emojiCard} onChange={(e) => set({ emojiCard: e.target.value })} options={[':pushpin:', ':memo:', ':bulb:']} aria-label="Emoji that creates a card" /></Pick>
            <Pick label="Request"><Select className="ez-mono" value={s.emojiRequest} onChange={(e) => set({ emojiRequest: e.target.value })} options={[':ticket:', ':raising_hand:', ':sos:']} aria-label="Emoji that creates a request" /></Pick>
          </div>
        )}
      </Sub>

      <Sub title="Link previews">
        <Opt label="Show previews for card and request links" desc="A pasted EzyDesk link shows its title, status and owner in Slack." on={s.previews} onChange={(v) => set({ previews: v })} />
        {s.previews && (
          <ChatThread>
            <ChatMsg who="Lena Kraus" at="10:12">
              <span className="integrations-url">acme.ezydesk.app/c/WEB-232</span>
              <Unfurl kind="Card" id="WEB-232" title="Webhook retry worker stuck after deploy" meta="In progress · Web App · Kai Chen" />
            </ChatMsg>
            <ChatMsg who="Tanvir Ahmed" at="10:38">
              <span className="integrations-url">acme.ezydesk.app/r/1042</span>
              <Unfurl kind="Request" id="#1042" title="November invoice $40 too high after plan change" meta="Open · Acme Pay · Rafi Hasan" />
            </ChatMsg>
          </ChatThread>
        )}
      </Sub>

      <Sub title="Slash commands" desc="Type these in any channel the EzyDesk app is in.">
        <div className="integrations-cmds">
          <code className="integrations-code">/ezydesk card [title]</code><span className="small">Creates a card on the board linked to the channel.</span>
          <code className="integrations-code">/ezydesk link [board]</code><span className="small">Links the channel to a board. Cards made here go to that board.</span>
        </div>
      </Sub>

      <Sub title="Incidents">
        <Opt label="Open a Slack channel for each incident" desc="Named after the incident, for example #inc-263." on={s.incidentChannel} onChange={(v) => set({ incidentChannel: v })} />
        {s.incidentChannel && <Opt label="Invite the responders automatically" desc="The on-call person, the incident lead and the comms owner are added when the channel opens." on={s.inviteResponders} onChange={(v) => set({ inviteResponders: v })} />}
      </Sub>

      <Sub title="Updates to channels">
        {Object.entries(s.posts).map(([k, v]) => (
          <Pick key={k} label={k}><SlackChannelSelect value={v} onChange={(n) => set({ posts: { ...s.posts, [k]: n } })} label={`Channel for ${k.toLowerCase()}`} /></Pick>
        ))}
        <Opt label="Post standups from agents" on={s.standups} onChange={(v) => set({ standups: v })} />
      </Sub>
    </>
  )
}

/* ---------------- Discord ---------------- */
export function DiscordManage({ app, onGo }) {
  const [apps] = useStore(chatAppsStore)
  const d = apps.discord
  const set = (patch) => patchChatApp('discord', patch)
  // The existing failure: the bot lost access to #support-shift (cleared by Reconnect).
  const lost = app.connected?.status !== 'ok' ? '#support-shift' : null

  return (
    <>
      <Sub title="Support channel" desc="Each post in the forum channel becomes a conversation. A reply from EzyDesk appears in the same Discord thread.">
        <Opt label="Use Discord as a support channel" on={d.support} onChange={(v) => set({ support: v })} />
        {d.support && (
          <>
            <Pick label="Forum channel"><Select value={d.forum} onChange={(e) => set({ forum: e.target.value })} options={DISCORD_FORUMS} aria-label="Forum channel" /></Pick>
            <Opt label="Ticket emoji in normal channels" desc="A ticket emoji on a message opens a conversation and starts a thread on that message." on={d.emoji} onChange={(v) => set({ emoji: v })} />
            <div>
              <div className="xs muted integrations-picklabel">Preview of a forum post</div>
              <ChatThread channel={d.forum} title="Webhook signature fails after key rotation">
                <ChatMsg who="mateo.dev" at="10:22">After rotating our signing secret, every webhook fails verification with “signature mismatch”.</ChatMsg>
                <ChatMsg who="Rafi Hasan" app at="10:27" meta="Sent from EzyDesk">Hi Mateo, thanks for the details. Did you rotate the secret in the dashboard in the last 24 hours?</ChatMsg>
              </ChatThread>
            </div>
            <div><Button size="sm" variant="ghost" icon={ArrowRight} onClick={() => onGo('/settings/channels')}>Product and team in Settings → Channels</Button></div>
          </>
        )}
      </Sub>

      <Sub title="Alerts from automations" desc="Automations post to the channel picked here.">
        {Object.entries(d.posts).map(([k, v]) => (
          <Pick key={k} label={k}>
            <div className="stack sm">
              <Select value={v} onChange={(e) => set({ posts: { ...d.posts, [k]: e.target.value } })} options={DISCORD_CHANNELS} aria-label={`Channel for ${k.toLowerCase()}`} />
              {v === lost && <div><Chip tone="warn">Bot lost access</Chip></div>}
            </div>
          </Pick>
        ))}
      </Sub>

      <Sub title="Incidents" desc="Incident alerts go to one channel.">
        <Opt label="Post incident alerts to Discord" on={d.incidentAlerts} onChange={(v) => set({ incidentAlerts: v })} />
        {d.incidentAlerts && (
          <>
            <Pick label="Alerts channel"><Select value={d.incidentChannel} onChange={(e) => set({ incidentChannel: e.target.value })} options={DISCORD_CHANNELS} aria-label="Channel for incident alerts" /></Pick>
            <Opt label="Start a thread for each incident" desc="Updates for one incident stay in a thread under its alert." on={d.incidentThread} onChange={(v) => set({ incidentThread: v })} />
          </>
        )}
      </Sub>
    </>
  )
}
