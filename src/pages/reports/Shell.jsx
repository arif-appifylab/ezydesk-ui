import { useState } from 'react'
import { Download, CalendarClock, Link2, FileText, FileSpreadsheet, Check } from 'lucide-react'
import { PageHeader, Button, Segmented, Select, Menu, MenuItem, MenuLabel, Modal, Field, Input, Switch } from '../../components/ui'
import { RANGES, PRODUCT_OPTS, SHIFT_OPTS, CHANNEL_OPTS, STORE_OPTS, DEFAULT_FILTERS } from './data'
import { useToast } from '../projects/toast'

export function useFilters() {
  return useState(DEFAULT_FILTERS)
}

/** Page header + filter bar shared by every report. shiftable=false hides the shift filter for data that isn't per shift.
 *  channelable / storeable add the channel and store filters (off by default). fixedProduct shows a chip instead of the product filter. */
export function ReportShell({ title, subtitle, f, setF, shiftable = true, productable = true, channelable = false, storeable = false, fixedProduct, primary, children }) {
  const [sched, setSched] = useState(false)
  const [share, setShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const [scheduled, setScheduled] = useState(false)
  const [freq, setFreq] = useState('Weekly')
  const [toast, show] = useToast()
  const rangeLabel = RANGES.find((r) => r.id === f.range).label.toLowerCase()
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }))

  const exportMenu = (
    <Menu align="right" width={200} trigger={<Button variant={primary ? 'ghost' : 'primary'} icon={Download}>Export</Button>}>
      <MenuLabel>Current filters</MenuLabel>
      <MenuItem icon={FileSpreadsheet} onClick={() => show(`${title} exported as CSV · ${rangeLabel}`)}>CSV</MenuItem>
      <MenuItem icon={FileText} onClick={() => show(`${title} exported as PDF · ${rangeLabel}`)}>PDF</MenuItem>
    </Menu>
  )

  return (
    <div className="rep-page">
      <PageHeader title={title} subtitle={subtitle}
        actions={<>
          <Button variant="ghost" icon={scheduled ? Check : CalendarClock} onClick={() => setSched(true)}>{scheduled ? `Scheduled ${scheduled.toLowerCase()}` : 'Schedule'}</Button>
          <Button variant="ghost" icon={Link2} onClick={() => { setShare(true); setCopied(false) }}>Share link</Button>
          {exportMenu}
          {primary}
        </>} />

      <div className="rep-filters">
        <Segmented items={RANGES} value={f.range} onChange={set('range')} />
        {storeable && <div className="rep-f-wide"><Select options={STORE_OPTS} value={f.store} onChange={set('store')} aria-label="Store" /></div>}
        {fixedProduct ? <span className="small strong">{fixedProduct}</span> : productable
          ? <div className="rep-f"><Select options={PRODUCT_OPTS} value={f.product} onChange={set('product')} aria-label="Product" /></div>
          : <span className="small muted">All products</span>}
        {channelable && <div className="rep-f"><Select options={CHANNEL_OPTS} value={f.channel} onChange={set('channel')} aria-label="Channel" /></div>}
        {shiftable
          ? <div className="rep-f"><Select options={SHIFT_OPTS} value={f.shift} onChange={set('shift')} aria-label="Shift" /></div>
          : <span className="xs muted">Not split by shift</span>}
        <span className="grow" />
        <span className="xs muted rep-updated">Updated <span className="ez-mono">11:40</span> · times in <span className="ez-mono">GMT+6</span></span>
      </div>

      {children}

      <Modal open={sched} onClose={() => setSched(false)} title={`Schedule “${title}”`}
        footer={<><Button onClick={() => setSched(false)}>Cancel</Button><Button variant="primary" onClick={() => { setScheduled(freq); setSched(false); show(`${title} will be sent ${freq.toLowerCase()} to the recipients`) }}>Save schedule</Button></>}>
        <div className="stack">
          <div className="grid g2">
            <Field label="Frequency"><Select value={freq} onChange={(e) => setFreq(e.target.value)} options={['Weekly', 'Daily', 'Monthly']} /></Field>
            <Field label="Send at"><Select options={['Mon 09:00', 'Fri 17:00', 'At Morning shift start']} /></Field>
          </div>
          <Field label="Recipients" hint="Team members or email addresses."><Input defaultValue="Arif Sarkar, Rafi Hasan" /></Field>
          <div className="grid g2">
            <Field label="Format"><Select options={['PDF', 'CSV', 'Link only']} /></Field>
            <Field label="Also post to"><Select options={['None', 'Slack #support', 'Discord #ops']} /></Field>
          </div>
          <div className="xs muted">Uses the filters shown now: {RANGES.find((r) => r.id === f.range).label.toLowerCase()}, {(fixedProduct ?? f.product).toLowerCase()}, {shiftable ? f.shift.toLowerCase() : 'all shifts'}{channelable ? `, ${f.channel.toLowerCase()}` : ''}{storeable ? `, ${f.store === 'All stores' ? 'all stores' : f.store}` : ''}.</div>
        </div>
      </Modal>

      <Modal open={share} onClose={() => setShare(false)} title="Share link"
        footer={<Button variant="primary" onClick={() => setShare(false)}>Done</Button>}>
        <div className="stack">
          <div className="row">
            <div className="grow"><Input className="ez-mono" readOnly value={`https://desk.acme.com/r/${title.toLowerCase().replace(/[^a-z]+/g, '-')}-7f3k2`} /></div>
            <Button icon={copied ? Check : Link2} onClick={() => { navigator.clipboard?.writeText(`https://desk.acme.com/r/${title.toLowerCase().replace(/[^a-z]+/g, '-')}-7f3k2`).catch(() => {}); setCopied(true) }}>{copied ? 'Copied' : 'Copy'}</Button>
          </div>
          <div className="row small"><span className="grow">Anyone with the link can view (no sign-in)</span><Switch label="Public link" /></div>
          <Field label="Link expires"><Select options={['In 7 days', 'In 30 days', 'Never']} /></Field>
        </div>
      </Modal>
      {toast}
    </div>
  )
}
