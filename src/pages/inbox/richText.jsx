// Rich text for the chat box: markdown-style marks in the textarea, rendered in the thread.
// Bold **text** (or *text*, WhatsApp style), italic _text_, `code`, [label](url), "- " and "1. " lists, "> " quotes.

const INLINE = /(\*\*[^*\n]+\*\*|\*[^*\s][^*\n]*\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\)|(?<![\w/])_[^_\n]+_(?![\w/]))/g

function inline(text, mention) {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (/^\*.+\*$/.test(part)) return <strong key={i}>{part.slice(1, -1)}</strong>
    if (/^`.+`$/.test(part)) return <code key={i} className="inbox-code">{part.replace(/^`+|`+$/g, '')}</code>
    if (/^_.+_$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>
    const link = part.match(/^\[(.+)\]\((.+)\)$/)
    if (link) return <a key={i} href={/^https?:/.test(link[2]) ? link[2] : `https://${link[2]}`} target="_blank" rel="noreferrer" className="inbox-rt-link">{link[1]}</a>
    return mention ? mention(part, i) : part
  })
}

/** Render message text with formatting. `mention` optionally post-processes plain runs (used for @mentions in notes). */
export function RichText({ text = '', mention }) {
  const blocks = []
  text.split('\n').forEach((line) => {
    const kind = /^- /.test(line) ? 'ul' : /^\d+\. /.test(line) ? 'ol' : /^> /.test(line) ? 'quote' : 'p'
    const body = kind === 'p' ? line : line.replace(/^(- |\d+\. |> )/, '')
    const prev = blocks[blocks.length - 1]
    if (prev && prev.kind === kind && kind !== 'p') prev.lines.push(body)
    else blocks.push({ kind, lines: [body] })
  })
  return (
    <div className="inbox-text inbox-rt">
      {blocks.map((b, i) => {
        if (b.kind === 'ul') return <ul key={i}>{b.lines.map((l, j) => <li key={j}>{inline(l, mention)}</li>)}</ul>
        if (b.kind === 'ol') return <ol key={i}>{b.lines.map((l, j) => <li key={j}>{inline(l, mention)}</li>)}</ol>
        if (b.kind === 'quote') return <blockquote key={i}>{b.lines.map((l, j) => <div key={j}>{inline(l, mention)}</div>)}</blockquote>
        return <div key={i} className="inbox-rt-line">{b.lines[0] ? inline(b.lines[0], mention) : ' '}</div>
      })}
    </div>
  )
}

/** What actually goes out on a channel: rich text as is, converted to the channel's own marks, or plain. */
export function formatForChannel(text, how) {
  if (how === 'rich') return text
  if (how === 'convert') {
    // WhatsApp and Telegram: *bold*, _italic_, ```code```; links become "label (url)".
    return text.replace(/\*\*([^*\n]+)\*\*/g, '*$1*').replace(/`([^`\n]+)`/g, '```$1```').replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, '$1 ($2)')
  }
  return text.replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/(?<![\w/])_([^_\n]+)_(?![\w/])/g, '$1').replace(/`([^`\n]+)`/g, '$1')
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, '$1 ($2)').replace(/^> /gm, '')
}

/** Wrap the selection in a textarea with marks, or prefix the selected lines. Returns { text, start, end }. */
export function applyFormat(kind, text, start, end) {
  const sel = text.slice(start, end)
  const wrap = (a, b = a, placeholder = 'text') => {
    const inner = sel || placeholder
    return { text: text.slice(0, start) + a + inner + b + text.slice(end), start: start + a.length, end: start + a.length + inner.length }
  }
  if (kind === 'bold') return wrap('**')
  if (kind === 'italic') return wrap('_')
  if (kind === 'code') return wrap('`', '`', 'code')
  if (kind === 'link') return wrap('[', '](https://)', 'link text')
  // line prefixes: bullet, numbered, quote
  const from = text.lastIndexOf('\n', start - 1) + 1
  const to = text.indexOf('\n', end) === -1 ? text.length : text.indexOf('\n', end)
  const lines = text.slice(from, to).split('\n')
  const out = lines.map((l, i) => (kind === 'ul' ? `- ${l}` : kind === 'ol' ? `${i + 1}. ${l}` : `> ${l}`)).join('\n')
  return { text: text.slice(0, from) + out + text.slice(to), start: from + out.length, end: from + out.length }
}
