import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { portfolio } from '../data/portfolio'
import { appById } from '../data/apps'
import type { IconName } from '../data/icons'
import type { AppId } from '../types'
import { WinIcon } from './WinIcon'

type Props = {
  appId: AppId
  onLaunch: (id: AppId) => void
  onClose: () => void
  wallpaper: string
  setWallpaper: (value: string) => void
}

const PlaceholderLink = ({ href, children }: { href: string; children: string }) => href === '#'
  ? <button type="button" disabled title="Replace this placeholder link in src/data/portfolio.ts">{children}</button>
  : <a className="win-button-link" href={href} target="_blank" rel="noreferrer">{children}</a>

function ExplorerChrome({ path, children, sidebar }: { path: string; children: ReactNode; sidebar?: ReactNode }) {
  return <div className="explorer-app">
    <div className="explorer-toolbar"><button type="button" aria-label="Back">◀</button><button type="button" aria-label="Forward">▶</button><div className="address-bar"><WinIcon name="folder" />{path}</div><div className="explorer-search">Search</div></div>
    <div className="command-bar"><button type="button">Organize</button><button type="button">Open</button><button type="button">New folder</button><span className="spacer"/><button type="button" aria-label="Change view">▦</button><button type="button" aria-label="Help">?</button></div>
    <div className="explorer-content">{sidebar && <nav className="explorer-sidebar">{sidebar}</nav>}<main className="explorer-main">{children}</main></div>
    <div className="status-bar">{portfolio.projects.length} items</div>
  </div>
}

function AboutApp() {
  return <div className="system-info app-padding">
    <header className="system-heading"><WinIcon name="windows" className="large-win-mark" /><div><h2>View basic information about this portfolio</h2><p>Windows edition</p><strong>Ishan Portfolio Edition</strong></div></header>
    <section><h3>System</h3><dl className="details-grid"><dt>Name</dt><dd>{portfolio.profile.name}</dd><dt>Role</dt><dd>{portfolio.profile.title}</dd><dt>Location</dt><dd>{portfolio.profile.location}</dd><dt>Availability</dt><dd>{portfolio.profile.availability}</dd></dl></section>
    <section><h3>About</h3><p>{portfolio.profile.summary}</p></section>
    <div className="info-note">Edit these fields in <code>src/data/portfolio.ts</code>.</div>
  </div>
}

function ProjectsApp() {
  const [selected, setSelected] = useState(0)
  const project = portfolio.projects[selected]
  return <ExplorerChrome path="Computer › Local Disk (C:) › Users › Ishan › Projects" sidebar={<><h4>Favorites</h4><button type="button">Desktop</button><button type="button">Downloads</button><h4>Libraries</h4><button type="button">Documents</button><button type="button">Pictures</button></>}>
    <div className="projects-split">
      <div className="project-files" role="list" aria-label="Projects">
        {portfolio.projects.map((item, index) => <button key={item.name} type="button" role="listitem" className={selected === index ? 'selected-file' : ''} onClick={() => setSelected(index)} onDoubleClick={() => setSelected(index)}>
          <WinIcon name="folder" className="folder-large" /><span><b>{item.name}</b><small>{item.kind}</small></span>
        </button>)}
      </div>
      <article className="project-details">
        <div className="details-title"><WinIcon name="folder" className="folder-large" /><div><h2>{project.name}</h2><p>{project.kind}</p></div></div>
        <div className="placeholder-shot"><span>Project screenshot placeholder</span><small>Add screenshots or images in your project data</small></div>
        <h3>Description</h3><p>{project.description}</p>
        <h3>Technologies</h3><div className="tag-row">{project.technologies.map((tech, index) => <span key={`${tech}-${index}`}>{tech}</span>)}</div>
        <dl className="details-grid compact"><dt>Status</dt><dd>{project.status}</dd></dl>
        <div className="dialog-buttons"><PlaceholderLink href={project.github}>GitHub</PlaceholderLink><PlaceholderLink href={project.live}>Live demo</PlaceholderLink></div>
      </article>
    </div>
  </ExplorerChrome>
}

function ExperienceApp() {
  const [selected, setSelected] = useState(0)
  return <ExplorerChrome path="Libraries › Documents › Experience">
    <div className="details-view">
      <div className="details-header"><span>Name</span><span>Company</span><span>Date modified</span></div>
      {portfolio.experience.map((item, index) => <button type="button" className={selected === index ? 'selected-row' : ''} onClick={() => setSelected(index)} key={`${item.role}-${index}`}><span className="file-name"><WinIcon name="documents" />{item.role}</span><span>{item.company}</span><span>{item.period}</span></button>)}
    </div>
    <div className="preview-pane"><h2>{portfolio.experience[selected].role}</h2><p className="muted">{portfolio.experience[selected].company} · {portfolio.experience[selected].period}</p><hr/><p>{portfolio.experience[selected].details}</p><h3>Education</h3>{portfolio.education.map((item, index) => <p key={index}><b>{item.credential}</b><br/>{item.school} · {item.period}</p>)}</div>
  </ExplorerChrome>
}

function SkillsApp() {
  return <div className="control-panel app-padding">
    <div className="control-heading"><button type="button">Control Panel</button><span>›</span><b>All Control Panel Items</b><select aria-label="View"><option>View by: Category</option></select></div>
    <h2>Adjust your portfolio's skills</h2>
    <div className="skill-grid">{portfolio.skills.map((group, index) => <section key={group.category}><WinIcon name={(['skillCode', 'skillSystem', 'skillNetwork', 'skillResearch'] as IconName[])[index % 4]} className="control-icon" /><div><h3>{group.category}</h3>{group.items.map((item, itemIndex) => <p key={`${item}-${itemIndex}`}>{item}</p>)}</div></section>)}</div>
  </div>
}

function ResumeApp() {
  const [available, setAvailable] = useState<boolean | null>(null)
  useEffect(() => {
    fetch(portfolio.links.resume, { method: 'HEAD' })
      .then((result) => setAvailable(result.ok && (result.headers.get('content-type') ?? '').includes('application/pdf')))
      .catch(() => setAvailable(false))
  }, [])
  return <div className="resume-viewer">
    <div className="reader-toolbar"><button type="button">File</button><button type="button" onClick={() => window.open(portfolio.links.resume, '_blank')}>Open</button><span className="spacer"/><button type="button">−</button><span>100%</span><button type="button">+</button></div>
    {available === true ? <iframe src={portfolio.links.resume} title="Resume PDF" /> : <div className="document-page"><div className="pdf-badge">PDF</div><h2>Resume not installed</h2><p>Place your resume at <code>public/resume.pdf</code> and it will appear here automatically.</p><button type="button" onClick={() => window.open(portfolio.links.resume, '_blank')} disabled={available === false}>Open resume</button></div>}
  </div>
}

function ContactApp() {
  return <div className="contact-app app-padding">
    <div className="contact-card"><div className="contact-avatar"><WinIcon name="about" /></div><div><h2>{portfolio.profile.name}</h2><p>{portfolio.profile.title}</p><span className="presence"><i/>Available: {portfolio.profile.availability}</span></div></div>
    <fieldset><legend>Contact details</legend><dl className="details-grid"><dt>Email</dt><dd>{portfolio.profile.email}</dd><dt>Location</dt><dd>{portfolio.profile.location}</dd><dt>GitHub</dt><dd>{portfolio.links.github === '#' ? '[Add link]' : portfolio.links.github}</dd><dt>LinkedIn</dt><dd>{portfolio.links.linkedin === '#' ? '[Add link]' : portfolio.links.linkedin}</dd></dl></fieldset>
    <div className="dialog-buttons"><button type="button" disabled={portfolio.profile.email.startsWith('[')} onClick={() => window.location.href = `mailto:${portfolio.profile.email}`}>Send e-mail</button><PlaceholderLink href={portfolio.links.linkedin}>LinkedIn</PlaceholderLink><PlaceholderLink href={portfolio.links.github}>GitHub</PlaceholderLink></div>
  </div>
}

function ComputerApp({ onLaunch }: { onLaunch: (id: AppId) => void }) {
  const folders: { label: string; icon: IconName; app: AppId }[] = [
    { label: 'About Me', icon: 'about', app: 'about' }, { label: 'Projects', icon: 'projects', app: 'projects' },
    { label: 'Experience', icon: 'experience', app: 'experience' }, { label: 'Skills', icon: 'skills', app: 'skills' },
    { label: 'Resume', icon: 'resume', app: 'resume' }, { label: 'Contact', icon: 'contact', app: 'contact' },
  ]
  return <ExplorerChrome path="Computer › Local Disk (C:) › Users › Ishan" sidebar={<><h4>Favorites</h4><button type="button" onClick={() => onLaunch('projects')}>Projects</button><h4>Computer</h4><button type="button">Local Disk (C:)</button></>}>
    <h2 className="group-title">Ishan (6)</h2><div className="computer-folders">{folders.map((folder) => <button type="button" key={folder.app} onDoubleClick={() => onLaunch(folder.app)} onClick={(event) => event.currentTarget.focus()}><WinIcon name={folder.icon} /><b>{folder.label}</b></button>)}</div>
    <h2 className="group-title">Hard Disk Drives (1)</h2><button type="button" className="drive" onDoubleClick={() => onLaunch('projects')}><WinIcon name="drive" /><div><b>Local Disk (C:)</b><i><em/></i><small>Portfolio data · plenty of space</small></div></button>
  </ExplorerChrome>
}

type CmdLine = { kind: 'input' | 'output'; text: string }
function CommandPrompt({ onLaunch }: { onLaunch: (id: AppId) => void }) {
  const [lines, setLines] = useState<CmdLine[]>([{ kind: 'output', text: 'Microsoft Windows [Version 6.1.7601]\nCopyright (c) Ishan. All rights reserved.\n\nType help for available commands.' }])
  const [value, setValue] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => { scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight) }, [lines])
  const execute = () => {
    const command = value.trim().toLowerCase()
    if (!command) return
    const next: CmdLine[] = [...lines, { kind: 'input', text: `C:\\Users\\Ishan>${value}` }]
    const launchCommands: Partial<Record<string, AppId>> = { projects: 'projects', skills: 'skills', resume: 'resume', contact: 'contact', about: 'about' }
    if (command === 'clear' || command === 'cls') setLines([])
    else if (launchCommands[command]) { onLaunch(launchCommands[command]!); setLines([...next, { kind: 'output', text: `Opening ${appById[launchCommands[command]!].title}...` }]) }
    else {
      const outputs: Record<string, string> = {
        help: 'HELP      Show this list\nDIR       List portfolio folders\nWHOAMI    Display current user\nPROJECTS  Open Projects\nSKILLS    Open Skills\nRESUME    Open Resume\nCONTACT   Open Contact\nWINVER    Show Windows version\nCLEAR     Clear the screen',
        dir: ' Volume in drive C is PORTFOLIO\n Directory of C:\\Users\\Ishan\n\n<DIR>  About Me\n<DIR>  Projects\n<DIR>  Experience\n<DIR>  Skills\n       Resume.pdf\n<DIR>  Contact',
        whoami: 'portfolio\\ishan',
        winver: 'Ishan Portfolio Edition\nWindows 7-style interactive desktop',
      }
      setLines([...next, { kind: 'output', text: outputs[command] ?? `'${command}' is not recognized as an internal or external command.` }])
      if (command === 'winver') onLaunch('winver')
    }
    setValue('')
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') execute() }
  return <div className="cmd" ref={scrollRef} onClick={() => document.getElementById('cmd-input')?.focus()}>{lines.map((line, index) => <pre key={index} className={line.kind}>{line.text}</pre>)}<div className="cmd-entry"><span>C:\Users\Ishan&gt;</span><input id="cmd-input" value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={onKeyDown} autoFocus aria-label="Command prompt input" autoComplete="off" spellCheck={false}/></div></div>
}

function RunApp({ onLaunch, onClose }: { onLaunch: (id: AppId) => void; onClose: () => void }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => { event.preventDefault(); const q = value.trim().toLowerCase(); const match = Object.values(appById).find((app) => app.id === q || app.title.toLowerCase() === q); if (match) { onLaunch(match.id); setError(''); onClose() } else setError(`Windows cannot find '${value}'.`) }
  return <form className="run-app app-padding" onSubmit={submit}><div className="run-row"><WinIcon name="run" className="run-icon" /><p>Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.</p></div><label>Open: <input value={value} onChange={(event) => setValue(event.target.value)} autoFocus /></label>{error && <p className="run-error" role="alert">{error}</p>}<div className="dialog-buttons"><button type="submit">OK</button><button type="button" onClick={() => setValue('')}>Cancel</button><button type="button">Browse…</button></div></form>
}

function WinverApp({ onClose }: { onClose: () => void }) {
  return <div className="winver app-padding"><div className="winver-brand"><WinIcon name="windows" /><h1>Windows 7</h1></div><hr/><p>Microsoft Windows</p><p>Version 6.1 (Build 7601: Service Pack 1)</p><p className="muted">This interactive portfolio recreates the familiar Windows 7 desktop experience in the browser.</p><p>Portfolio licensed to:</p><p className="indent"><b>{portfolio.profile.name}</b><br/>Portfolio Visitor</p><div className="dialog-buttons"><button type="button" onClick={onClose}>OK</button></div></div>
}

function PropertiesApp() {
  return <div className="properties-app app-padding"><div className="properties-tabs"><button type="button" className="selected">System Protection</button><button type="button">Remote</button></div><fieldset><legend>System</legend><dl className="details-grid"><dt>Portfolio owner</dt><dd>{portfolio.profile.name}</dd><dt>Experience</dt><dd>Windows 7 desktop simulation</dd><dt>Framework</dt><dd>React + TypeScript + Vite</dd><dt>Styling</dt><dd>7.css + custom Aero details</dd></dl></fieldset><fieldset><legend>Computer name</legend><p>Full computer name: <b>ISHAN-PC</b></p><p>Workgroup: <b>PORTFOLIO</b></p></fieldset></div>
}

function PersonalizeApp({ wallpaper, setWallpaper }: { wallpaper: string; setWallpaper: (value: string) => void }) {
  const themes = [{ id: 'aero', name: 'Windows 7', colors: ['#0b5ca8','#5ec4fb','#5aa535'] }, { id: 'dusk', name: 'Architecture', colors: ['#172850','#ef9d63','#38152e'] }, { id: 'night', name: 'Night sky', colors: ['#07142e','#315383','#061019'] }]
  return <div className="personalize app-padding"><h2>Change the visuals and sounds on your computer</h2><p>Click a theme to change the desktop background.</p><div className="theme-grid">{themes.map((theme) => <button type="button" key={theme.id} className={wallpaper === theme.id ? 'selected-theme' : ''} onClick={() => setWallpaper(theme.id)}><span style={{ background: `linear-gradient(135deg, ${theme.colors.join(',')})` }}/><b>{theme.name}</b></button>)}</div><footer>My Themes</footer></div>
}

export function ApplicationContent({ appId, onLaunch, onClose, wallpaper, setWallpaper }: Props) {
  switch (appId) {
    case 'about': return <AboutApp />
    case 'projects': return <ProjectsApp />
    case 'experience': return <ExperienceApp />
    case 'skills': return <SkillsApp />
    case 'resume': return <ResumeApp />
    case 'contact': return <ContactApp />
    case 'computer': return <ComputerApp onLaunch={onLaunch} />
    case 'cmd': return <CommandPrompt onLaunch={onLaunch} />
    case 'run': return <RunApp onLaunch={onLaunch} onClose={onClose} />
    case 'winver': return <WinverApp onClose={onClose} />
    case 'properties': return <PropertiesApp />
    case 'personalize': return <PersonalizeApp wallpaper={wallpaper} setWallpaper={setWallpaper} />
  }
}
