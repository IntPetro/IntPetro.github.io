import { memo, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { portfolio } from '../data/portfolio'
import { apps } from '../data/apps'
import type { IconName } from '../data/icons'
import type { AppId, WindowState } from '../types'
import { useShell } from '../shell/shell'
import { ControlPanelChrome, Explorer } from '../apps/Explorer'
import { Notepad } from '../apps/Notepad'
import { Minesweeper } from '../apps/Minesweeper'
import { Personalize } from '../apps/Personalize'
import { WinIcon } from './WinIcon'
import { ContextMenu } from './ContextMenu'
import { AnalogClock, trayTime } from './TrayCalendar'
import { useSettings } from '../shell/settings'

const PlaceholderLink = ({ href, children }: { href: string; children: string }) => href === '#'
  ? <button type="button" disabled title="Replace this placeholder link in src/data/portfolio.ts">{children}</button>
  : <a className="win-button-link" href={href} target="_blank" rel="noreferrer">{children}</a>

const isPlaceholder = (value: string) => /^\[.*\]$/.test(value.trim())

/** About Me is Win7's System page: Control Panel > System and Security > System. */
function AboutApp() {
  const { openApp } = useShell()
  const profile = portfolio.profile
  const pc = `${profile.name.toUpperCase()}-PC`
  const toHome = () => openApp('skills')
  return <ControlPanelChrome crumbs={[{ label: 'Control Panel', onClick: toHome }, { label: 'System and Security', onClick: toHome }, { label: 'System' }]}>
    <div className="cpl">
      <nav className="cpl-tasks" aria-label="Tasks">
        <button type="button" className="cpl-home" onClick={toHome}>Control Panel Home</button>
        <button type="button" onClick={() => openApp('projects')}>Projects</button>
        <button type="button" onClick={() => openApp('experience')}>Experience</button>
        <button type="button" onClick={() => openApp('resume')}>Resume</button>
        <button type="button" className="cpl-shield" onClick={() => openApp('properties')}><WinIcon name="shield" small />Advanced system settings</button>
        <div className="cpl-see-also"><span>See also</span><button type="button" onClick={() => openApp('contact')}>Contact</button><button type="button" onClick={() => openApp('personalize')}>Personalization</button></div>
      </nav>
      <div className="cpl-main system-info">
        <h2>View basic information about this portfolio</h2>
        <section className="system-edition">
          <h3>Windows edition</h3>
          <div className="system-indent">
            <p>{profile.name} Portfolio Edition</p>
            <p>Copyright &copy; {new Date().getFullYear()} {profile.name}. All rights reserved.</p>
            <p>Service Pack 1</p>
          </div>
          <WinIcon name="windows" className="large-win-mark" />
        </section>
        <section>
          <h3>System</h3>
          <dl className="details-grid system-indent"><dt>Name:</dt><dd>{profile.name}</dd><dt>Role:</dt><dd>{profile.title}</dd><dt>Location:</dt><dd>{profile.location}</dd><dt>Availability:</dt><dd>{profile.availability}</dd></dl>
        </section>
        <section>
          <h3>About</h3>
          <p className="system-indent">{profile.summary}</p>
        </section>
        <section className="system-names">
          <h3>Computer name, domain, and workgroup settings</h3>
          <dl className="details-grid system-indent"><dt>Computer name:</dt><dd>{pc}</dd><dt>Full computer name:</dt><dd>{pc}</dd><dt>Workgroup:</dt><dd>PORTFOLIO</dd></dl>
          <button type="button" className="w7-link system-change" onClick={() => openApp('properties')}><WinIcon name="shield" small />Change settings</button>
        </section>
        {[profile.title, profile.location, profile.availability, profile.summary].some(isPlaceholder) && <div className="info-note">Edit these fields in <code>src/data/portfolio.ts</code>.</div>}
      </div>
    </div>
  </ControlPanelChrome>
}

/** Skills is the Control Panel home page in Category view. */
function SkillsApp() {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  return <ControlPanelChrome crumbs={[{ label: 'Control Panel' }]}>
    <div className="cpl-main control-panel">
      <div className="cpl-viewby">View by:
        <button type="button" className="w7-link" aria-haspopup="menu" onClick={(event) => { const r = event.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom + 2 }) }}>Category <span className="ex-drop" aria-hidden="true" /></button>
      </div>
      <h2>Adjust your portfolio&rsquo;s skills</h2>
      <div className="skill-grid">{portfolio.skills.map((group, index) => <section key={group.category}><WinIcon name={(['skillCode', 'skillSystem', 'skillNetwork', 'skillResearch'] as IconName[])[index % 4]} className="control-icon" /><div><h3>{group.category}</h3>{group.items.map((item, itemIndex) => <p key={`${item}-${itemIndex}`}>{item}</p>)}</div></section>)}</div>
    </div>
    {menu && <ContextMenu x={menu.x} y={menu.y} onClose={() => setMenu(null)} items={[{ label: 'Category', mark: 'radio' }, { label: 'Large icons', disabled: true }, { label: 'Small icons', disabled: true }]} />}
  </ControlPanelChrome>
}

function ResumeApp() {
  const [available, setAvailable] = useState<boolean | null>(null)
  const [zoom, setZoom] = useState(100)
  useEffect(() => {
    fetch(portfolio.links.resume, { method: 'HEAD' })
      .then((result) => setAvailable(result.ok && (result.headers.get('content-type') ?? '').includes('application/pdf')))
      .catch(() => setAvailable(false))
  }, [])
  return <div className="resume-viewer">
    <div className="reader-toolbar">
      <button type="button" onClick={() => window.open(portfolio.links.resume, '_blank')} disabled={!available}>Open</button>
      <a className="win-button-link" href={portfolio.links.resume} download aria-disabled={!available} onClick={(event) => { if (!available) event.preventDefault() }}>Download</a>
      <span className="spacer" />
      <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(50, z - 10))}>−</button><span className="reader-zoom">{zoom}%</span><button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(200, z + 10))}>+</button>
    </div>
    {available === true ? <iframe src={`${portfolio.links.resume}#zoom=${zoom}`} key={zoom} title="Resume PDF" /> : <div className="document-page"><div className="pdf-badge">PDF</div><h2>Resume not installed</h2><p>Place your resume at <code>public/resume.pdf</code> and it will appear here automatically.</p></div>}
  </div>
}

function ContactApp() {
  return <div className="contact-app app-padding">
    <div className="contact-card"><div className="contact-avatar"><WinIcon name="about" /></div><div><h2>{portfolio.profile.name}</h2><p>{portfolio.profile.title}</p><span className="presence"><i />Available: {portfolio.profile.availability}</span></div></div>
    <fieldset><legend>Contact details</legend><dl className="details-grid"><dt>Email</dt><dd>{portfolio.profile.email}</dd><dt>Location</dt><dd>{portfolio.profile.location}</dd><dt>GitHub</dt><dd>{portfolio.links.github === '#' ? '[Add link]' : portfolio.links.github}</dd><dt>LinkedIn</dt><dd>{portfolio.links.linkedin === '#' ? '[Add link]' : portfolio.links.linkedin}</dd></dl></fieldset>
    <div className="dialog-buttons"><button type="button" disabled={portfolio.profile.email.startsWith('[')} onClick={() => { window.location.href = `mailto:${portfolio.profile.email}` }}>Send e-mail</button><PlaceholderLink href={portfolio.links.linkedin}>LinkedIn</PlaceholderLink><PlaceholderLink href={portfolio.links.github}>GitHub</PlaceholderLink></div>
  </div>
}

type CmdLine = { kind: 'input' | 'output'; text: string }
const cmdColors: Record<string, string> = { 0: '#000', 1: '#000080', 2: '#008000', 3: '#008080', 4: '#800000', 5: '#800080', 6: '#808000', 7: '#c0c0c0', 8: '#808080', 9: '#0000ff', a: '#00ff00', b: '#00ffff', c: '#ff0000', d: '#ff00ff', e: '#ffff00', f: '#ffffff' }
const launchable: Record<string, AppId> = {
  about: 'about', projects: 'projects', experience: 'experience', skills: 'skills', resume: 'resume', contact: 'contact',
  notepad: 'notepad', winmine: 'minesweeper', minesweeper: 'minesweeper', explorer: 'computer', control: 'skills', winver: 'winver',
  sysdm: 'properties', 'sysdm.cpl': 'properties', desk: 'personalize', 'desk.cpl': 'personalize', run: 'run', documents: 'documents',
}

function CommandPrompt({ win }: { win: WindowState }) {
  const { openApp, closeWindow, setWindowTitle } = useShell()
  const [lines, setLines] = useState<CmdLine[]>([{ kind: 'output', text: `Microsoft Windows [Version 6.1.7601]\nCopyright (c) 2009 Microsoft Corporation. All rights reserved.\n\nType HELP for a list of commands.` }])
  const [value, setValue] = useState('')
  const [color, setColor] = useState({ bg: '#000', fg: '#c0c0c0' })
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const entryRef = useRef<HTMLDivElement>(null)
  // Like a real console the buffer is 300 lines tall: the view starts at the top
  // and only scrolls when the prompt would drop below the window.
  useEffect(() => {
    const box = scrollRef.current, entry = entryRef.current
    if (!box || !entry) return
    const bottom = entry.offsetTop + entry.offsetHeight + 6
    if (entry.offsetTop < box.scrollTop) box.scrollTop = 0 // CLS: back to the top of the buffer
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight
  }, [lines])
  useEffect(() => { inputRef.current?.focus({ preventScroll: true }) }, [])

  const execute = () => {
    const raw = value.trim()
    setValue('')
    setHistoryIndex(-1)
    const next: CmdLine[] = [...lines, { kind: 'input', text: `C:\\Users\\${portfolio.profile.name}>${value}` }]
    if (!raw) { setLines(next); return }
    setHistory((current) => [raw, ...current].slice(0, 50))
    const [name, ...rest] = raw.split(/\s+/)
    const command = name.toLowerCase()
    const arg = rest.join(' ')
    const say = (text: string) => setLines([...next, { kind: 'output', text }])
    const target = command === 'start' ? launchable[arg.toLowerCase().replace(/\.exe$/, '')] : launchable[command.replace(/\.exe$/, '')]

    if (command === 'cls' || command === 'clear') { setLines([]); return }
    if (command === 'exit') { closeWindow(win.id); return }
    if (target) { openApp(target); say(''); return }
    if (command === 'start' && /^https?:\/\//i.test(arg)) { window.open(arg, '_blank', 'noopener'); say(''); return }
    switch (command) {
      case 'help': return say([
        'For more information on a specific command, ask the person who wrote this portfolio.', '',
        'CLS        Clears the screen.', 'COLOR      Sets the console colors, e.g. COLOR 0A.', 'DATE       Displays the date.',
        'DIR        Lists the portfolio folders.', 'ECHO       Displays messages.', 'EXIT       Quits CMD.EXE.',
        'IPCONFIG   Displays network configuration.', 'PING       Tests a connection. Kind of.', 'START      Starts a program, e.g. START PROJECTS.',
        'SYSTEMINFO Displays system information.', 'TIME       Displays the time.', 'TREE       Graphically displays the folder structure.',
        'VER        Displays the Windows version.', 'WHOAMI     Displays the current user.', '',
        'Programs: ABOUT, PROJECTS, EXPERIENCE, SKILLS, RESUME, CONTACT, NOTEPAD, WINMINE, EXPLORER, CONTROL, WINVER',
      ].join('\n'))
      case 'dir': return say([` Volume in drive C is PORTFOLIO`, ` Volume Serial Number is 1337-C0DE`, '', ` Directory of C:\\Users\\${portfolio.profile.name}`, '',
        '<DIR>          About Me', '<DIR>          Projects', '<DIR>          Experience', '<DIR>          Skills', '               Resume.pdf', '<DIR>          Contact',
        `               1 File(s)`, `               5 Dir(s)   plenty of bytes free`].join('\n'))
      case 'tree': return say(['Folder PATH listing for volume PORTFOLIO', 'C:.', ...portfolio.projects.map((project, index) => `${index === portfolio.projects.length - 1 ? '└───' : '├───'}${project.name}`)].join('\n'))
      case 'whoami': return say(`${portfolio.profile.name.toLowerCase()}-pc\\${portfolio.profile.name.toLowerCase()}`)
      case 'ver': return say('\nMicrosoft Windows [Version 6.1.7601]')
      case 'echo': return say(arg || 'ECHO is on.')
      case 'date': return say(`The current date is: ${new Date().toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit' })}`)
      case 'time': return say(`The current time is: ${new Date().toLocaleTimeString()}`)
      case 'title': setWindowTitle(win.id, arg || 'Command Prompt', 'cmd'); return say('')
      case 'ipconfig': return say(['', 'Windows IP Configuration', '', 'Ethernet adapter Portfolio Connection:', '', '   Connection-specific DNS Suffix  . : localdomain', '   IPv4 Address. . . . . . . . . . . : 127.0.0.1', '   Subnet Mask . . . . . . . . . . . : 255.0.0.0', '   Default Gateway . . . . . . . . . : your-browser'].join('\n'))
      case 'ping': {
        const host = arg || 'localhost'
        return say([`Pinging ${host} with 32 bytes of data:`, ...[1, 2, 3, 4].map(() => `Reply from ${host}: bytes=32 time<1ms TTL=128`), '', `Ping statistics for ${host}:`, '    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)'].join('\n'))
      }
      case 'systeminfo': return say([`Host Name:                 ${portfolio.profile.name.toUpperCase()}-PC`, 'OS Name:                   Portfolio Edition', 'OS Version:                6.1.7601 Service Pack 1 Build 7601',
        `Registered Owner:          ${portfolio.profile.name}`, 'System Type:               x64-based PC (it is a browser)', `Total Physical Memory:     ${(navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? '?'} GB, apparently`,
        `Logical Processors:        ${navigator.hardwareConcurrency ?? '?'}`, `Open Windows:              ${document.querySelectorAll('.window-layer > .w7win:not([hidden])').length}`].join('\n'))
      case 'color': {
        const code = arg.toLowerCase()
        if (!code) { setColor({ bg: '#000', fg: '#c0c0c0' }); return say('') }
        const bg = code.length === 2 ? cmdColors[code[0]] : '#000'
        const fg = cmdColors[code[code.length - 1]]
        if (!fg || !bg || (code.length === 2 && code[0] === code[1])) return say('Sets the default console foreground and background colors.\n\nCOLOR [attr]  e.g. COLOR 0A for green on black.')
        setColor({ bg, fg }); return say('')
      }
      case 'shutdown': return say('Nice try. Use the Start menu.')
      case 'sudo': return say(`${portfolio.profile.name.toLowerCase()} is not in the sudoers file. This incident will be reported. (Also, this is Windows.)`)
      default: return say(`'${name}' is not recognized as an internal or external command,\noperable program or batch file.`)
    }
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') execute()
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const index = Math.max(-1, Math.min(history.length - 1, historyIndex + (event.key === 'ArrowUp' ? 1 : -1)))
      setHistoryIndex(index); setValue(index < 0 ? '' : history[index])
    }
  }
  return <div className="cmd" ref={scrollRef} style={{ background: color.bg, color: color.fg }} onClick={() => { if (!getSelection()?.toString()) inputRef.current?.focus() }}>
    <div className="cmd-buffer">
    {lines.map((line, index) => <pre key={index} className={line.kind}>{line.text}</pre>)}
    <div className="cmd-entry" ref={entryRef}><span>C:\Users\{portfolio.profile.name}&gt;</span><input ref={inputRef} value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={onKeyDown} aria-label="Command prompt input" autoComplete="off" spellCheck={false} style={{ color: color.fg, caretColor: color.fg }} /></div>
    </div>
  </div>
}

function RunApp({ win }: { win: WindowState }) {
  const { openApp, closeWindow } = useShell()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const q = value.trim().toLowerCase().replace(/\.exe$/, '')
    if (/^https?:\/\//.test(q)) { window.open(value.trim(), '_blank', 'noopener'); closeWindow(win.id); return }
    const match = launchable[q] ?? (q === 'cmd' ? 'cmd' : undefined) ?? apps.find((app) => app.id === q || app.title.toLowerCase() === q)?.id
    if (match) { openApp(match); closeWindow(win.id) } else setError(`Windows cannot find '${value}'. Make sure you typed the name correctly, and then try again.`)
  }
  return <form className="run-app app-padding" onSubmit={submit}>
    <div className="run-row"><WinIcon name="run" className="run-icon" /><p>Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.</p></div>
    <label>Open: <input value={value} onChange={(event) => { setValue(event.target.value); setError('') }} autoFocus list="run-suggestions" /></label>
    <datalist id="run-suggestions">{['cmd', 'notepad', 'winmine', 'explorer', 'control', 'winver', 'projects', 'resume'].map((item) => <option key={item} value={item} />)}</datalist>
    {error && <p className="run-error" role="alert">{error}</p>}
    <div className="dialog-buttons"><button type="submit">OK</button><button type="button" onClick={() => closeWindow(win.id)}>Cancel</button><button type="button" disabled>Browse...</button></div>
  </form>
}

function WinverApp({ win }: { win: WindowState }) {
  const { closeWindow } = useShell()
  return <div className="winver app-padding"><div className="winver-brand"><WinIcon name="windowsLogo" /><h1>Windows<sup>7</sup></h1></div><hr /><p>Microsoft Windows</p><p>Version 6.1 (Build 7601: Service Pack 1)</p><p className="muted">This interactive portfolio recreates the Windows 7 desktop in the browser. It is an independent fan recreation, not a Microsoft product.</p><p>Portfolio licensed to:</p><p className="indent"><b>{portfolio.profile.name}</b><br />Portfolio Visitor</p><div className="dialog-buttons"><button type="button" onClick={() => closeWindow(win.id)}>OK</button></div></div>
}

function PropertiesApp({ win }: { win: WindowState }) {
  const { closeWindow, openApp } = useShell()
  const [tab, setTab] = useState('Computer Name')
  const tabs = ['Computer Name', 'Hardware', 'Advanced', 'Remote']
  return <div className="properties-app">
    <div className="properties-tabs" role="tablist">{tabs.map((name) => <button key={name} type="button" role="tab" aria-selected={tab === name} className={tab === name ? 'selected' : ''} onClick={() => setTab(name)}>{name}</button>)}</div>
    <div className="properties-page" role="tabpanel">
      {tab === 'Computer Name' && <><div className="run-row"><WinIcon name="computer" className="run-icon" /><p>Windows uses the following information to identify your computer on the network.</p></div>
        <dl className="details-grid"><dt>Computer description:</dt><dd>{portfolio.profile.name}&rsquo;s portfolio</dd><dt>Full computer name:</dt><dd>{portfolio.profile.name.toUpperCase()}-PC</dd><dt>Workgroup:</dt><dd>PORTFOLIO</dd></dl></>}
      {tab === 'Hardware' && <fieldset><legend>Under the hood</legend><dl className="details-grid"><dt>Framework</dt><dd>React + TypeScript + Vite</dd><dt>Window manager</dt><dd>Hand-rolled: snap, shake, peek</dd><dt>Styling</dt><dd>7.css controls + custom Aero glass</dd><dt>Processors</dt><dd>{navigator.hardwareConcurrency ?? '?'} logical</dd></dl></fieldset>}
      {tab === 'Advanced' && <fieldset><legend>Performance</legend><p>Visual effects: Aero Glass, Snap, Shake and Peek are on.</p><p className="muted">Turn off motion in your operating system and the desktop will tone its animations down.</p><button type="button" onClick={() => openApp('personalize')}>Settings...</button></fieldset>}
      {tab === 'Remote' && <fieldset><legend>Remote Assistance</legend><p>Want to talk to the person behind this PC?</p><button type="button" onClick={() => openApp('contact')}>Contact {portfolio.profile.name}</button></fieldset>}
    </div>
    <div className="dialog-buttons"><button type="button" onClick={() => closeWindow(win.id)}>OK</button><button type="button" onClick={() => closeWindow(win.id)}>Cancel</button><button type="button" disabled>Apply</button></div>
  </div>
}

/** "(UTC+05:30) India Standard Time", the way Win7 lists time zones. */
function timeZoneLabel(now: Date) {
  const offset = -now.getTimezoneOffset()
  const hhmm = `${String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0')}:${String(Math.abs(offset) % 60).padStart(2, '0')}`
  const name = new Intl.DateTimeFormat('en-US', { timeZoneName: 'long' }).formatToParts(now).find((part) => part.type === 'timeZoneName')?.value ?? ''
  return `(UTC${offset ? (offset > 0 ? '+' : '-') + hhmm : ''}) ${name}`
}

/** Win7's note under the time zone: the next daylight saving change, if this zone has one. */
function daylightNote(now: Date) {
  const year = now.getFullYear()
  if (new Date(year, 0, 1).getTimezoneOffset() === new Date(year, 6, 1).getTimezoneOffset()) return null
  const before = now.getTimezoneOffset()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  for (let hour = 1; hour < 400 * 24; hour += 1) {
    const t = new Date(start + hour * 3600e3)
    if (t.getTimezoneOffset() === before) continue
    // The wall-clock time the change happens at, read on the old clock: "2:00 AM".
    const wall = new Date(t.getTime() - before * 60e3)
    const h = wall.getUTCHours()
    const shift = (before - t.getTimezoneOffset()) / 60
    const when = wall.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    return `Daylight Saving Time ${shift > 0 ? 'begins' : 'ends'} on ${when} at ${h % 12 || 12}:${String(wall.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}. The clock is set to go ${shift > 0 ? 'forward' : 'back'} ${Math.abs(shift)} hour at that time.`
  }
  return null
}

const dateTimeHelp = {
  name: 'Date and Time Help.txt',
  text: 'Setting the clock and time zone\r\n\r\nThis desktop runs inside your browser, so it borrows the date, the time and the\r\ntime zone from the device you are using. Change them there and this clock follows.\r\n\r\nThe one setting that lives here is the clock format: tick "Show the clock in\r\n24-hour format" and press Apply.',
}

function DateTimeApp({ win }: { win: WindowState }) {
  const { closeWindow, openApp } = useShell()
  const { settings, update } = useSettings()
  const [tab, setTab] = useState('Date and Time')
  const [hour24, setHour24] = useState(settings.hour24)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer) }, [])
  const tabs = ['Date and Time', 'Additional Clocks', 'Internet Time']
  const day = now.toDateString()
  const dst = useMemo(() => daylightNote(new Date(day)), [day])
  const locked = 'Your browser sets the date, the time and the time zone.'
  return <div className="properties-app datetime-app">
    <div className="properties-tabs" role="tablist">{tabs.map((name) => <button key={name} type="button" role="tab" aria-selected={tab === name} className={tab === name ? 'selected' : ''} onClick={() => setTab(name)}>{name}</button>)}</div>
    <div className="properties-page" role="tabpanel">
      {tab === 'Date and Time' && <>
        <div className="datetime-top">
          <div className="datetime-clock"><AnalogClock now={now} /></div>
          <dl>
            <dt>Date:</dt><dd>{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: '2-digit', year: 'numeric' })}</dd>
            <dt>Time:</dt><dd>{trayTime(now, hour24, true)}</dd>
          </dl>
        </div>
        <div className="datetime-right" title={locked}><button type="button" className="uac-button" disabled><WinIcon name="shield" small />Change date and time...</button></div>
        <h4 className="datetime-label">Time zone</h4>
        <p className="datetime-zone">{timeZoneLabel(now)}</p>
        <div className="datetime-right" title={locked}><button type="button" className="uac-button" disabled><WinIcon name="shield" small />Change time zone...</button></div>
        <p className="datetime-note">{dst ?? 'Daylight Saving Time is not observed in this time zone.'}</p>
        <div className="datetime-check"><input id="datetime-24h" type="checkbox" checked={hour24} onChange={(event) => setHour24(event.target.checked)} /><label htmlFor="datetime-24h">Show the clock in 24-hour format</label></div>
        <div className="datetime-links">
          <a className="w7-link" href="https://www.timeanddate.com/time/zones/" target="_blank" rel="noreferrer">Get more time zone information online</a>
          <button type="button" className="w7-link" onClick={() => openApp('notepad', { doc: dateTimeHelp })}>How do I set the clock and time zone?</button>
        </div>
      </>}
      {tab === 'Additional Clocks' && <>
        <p>Additional clocks can display the time in other time zones. You can view them by clicking on or hovering over the taskbar clock.</p>
        <fieldset disabled className="datetime-extra"><div className="datetime-check"><input id="datetime-clock1" type="checkbox" /><label htmlFor="datetime-clock1">Show this clock</label></div>
          <label>Select time zone:<select><option>{timeZoneLabel(now)}</option></select></label>
          <label>Enter display name:<input type="text" defaultValue="Clock 1" /></label></fieldset>
        <fieldset disabled className="datetime-extra"><div className="datetime-check"><input id="datetime-clock2" type="checkbox" /><label htmlFor="datetime-clock2">Show this clock</label></div>
          <label>Select time zone:<select><option>{timeZoneLabel(now)}</option></select></label>
          <label>Enter display name:<input type="text" defaultValue="Clock 2" /></label></fieldset>
      </>}
      {tab === 'Internet Time' && <>
        <p>This computer is set to automatically synchronize with your browser.</p>
        <p>The clock was successfully synchronized with your browser on {now.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })} at {trayTime(now, hour24)}.</p>
        <div className="datetime-right" title={locked}><button type="button" className="uac-button" disabled><WinIcon name="shield" small />Change settings...</button></div>
      </>}
    </div>
    <div className="dialog-buttons">
      <button type="button" onClick={() => { update({ hour24 }); closeWindow(win.id) }}>OK</button>
      <button type="button" onClick={() => closeWindow(win.id)}>Cancel</button>
      <button type="button" disabled={hour24 === settings.hour24} onClick={() => update({ hour24 })}>Apply</button>
    </div>
  </div>
}

/** Apps only care about who they are and how they were launched, so a window
 * being dragged or resized does not re-render its contents. */
export const ApplicationContent = memo(AppSwitch, (a, b) => a.window.id === b.window.id && a.window.args === b.window.args && a.window.launchKey === b.window.launchKey)

function AppSwitch({ window: win }: { window: WindowState }) {
  switch (win.id) {
    case 'about': return <AboutApp />
    case 'projects': case 'experience': case 'computer': case 'documents': case 'recycle': return <Explorer win={win} />
    case 'skills': return <SkillsApp />
    case 'resume': return <ResumeApp />
    case 'contact': return <ContactApp />
    case 'cmd': return <CommandPrompt win={win} />
    case 'notepad': return <Notepad win={win} />
    case 'minesweeper': return <Minesweeper win={win} />
    case 'run': return <RunApp win={win} />
    case 'winver': return <WinverApp win={win} />
    case 'properties': return <PropertiesApp win={win} />
    case 'datetime': return <DateTimeApp win={win} />
    case 'personalize': return <Personalize />
  }
}

