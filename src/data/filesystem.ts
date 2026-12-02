import { portfolio } from './portfolio'
import type { IconName } from './icons'
import type { AppId, LaunchArgs, NotepadDoc } from '../types'

export type FsAction = { app: AppId; args?: LaunchArgs } | { url: string }

export type FsNode = {
  name: string
  icon: IconName
  kind: string
  children?: FsNode[]
  open?: FsAction
  /** Extra rows for the details pane at the bottom of Explorer. */
  info?: [string, string][]
  /** Which rich preview the preview pane shows. */
  preview?: { type: 'project'; index: number } | { type: 'experience'; index: number } | { type: 'text'; doc: NotepadDoc }
  modified?: string
  size?: string
  /** Explorer group heading, as in Computer's "Hard Disk Drives". */
  group?: string
  emptyText?: string
  deleted?: { from: string; id: string }
}

export const welcomeDoc: NotepadDoc = {
  name: 'readme.txt',
  text: [
    `Welcome to ${portfolio.profile.name}'s PC`,
    '========================',
    '',
    'This whole desktop is a portfolio. Poke at it like it is 2009.',
    '',
    'Things that actually work:',
    '  * Drag a window to the top edge to maximize it, or to the left/right edge to snap it.',
    '  * Grab a window by its title bar and shake it to minimize everything else.',
    '  * Hover a taskbar button for live previews. Hover a preview to peek at that window.',
    '  * Hover the little strip at the far right of the taskbar to peek at the desktop.',
    '  * Right-click taskbar buttons for jump lists. Right-click the desktop for menus.',
    '  * Drag across the desktop to select icons, then drag them somewhere else.',
    '  * Personalize > Window Color changes the glass. Try Pumpkin.',
    '  * Start > All Programs > Games has Minesweeper. Good luck.',
    '',
    'Edit the portfolio content in src/data/portfolio.ts.',
  ].join('\r\n'),
}

const projectDoc = (index: number): NotepadDoc => {
  const project = portfolio.projects[index]
  return {
    name: 'README.txt',
    text: [project.name, '='.repeat(project.name.length), '', project.description, '', `Technologies: ${project.technologies.join(', ')}`, `Status: ${project.status}`, '', `GitHub: ${project.github === '#' ? '[add link]' : project.github}`, ...(project.live === '#' ? [] : [`Live demo: ${project.live}`])].join('\r\n'),
  }
}

const experienceDoc = (index: number): NotepadDoc => {
  const item = portfolio.experience[index]
  return { name: `${item.role}.txt`, text: [item.role, item.company, item.period, '', item.details].join('\r\n') }
}

const educationDoc = (): NotepadDoc => ({
  name: 'Education.txt',
  text: portfolio.education.map((item) => [item.credential, item.school, item.period].join('\r\n')).join('\r\n\r\n'),
})

const link = (name: string, url: string): FsNode => ({
  name, icon: 'internet', kind: 'Internet Shortcut', size: '1 KB',
  open: url === '#' ? undefined : { url }, info: [['URL', url === '#' ? 'Not set yet' : url]],
})

export type DesktopFolder = { id: string; name: string }

export function buildFileSystem(ctx: { userFolders: DesktopFolder[]; recycled: { id: string; name: string; icon: IconName; from: string }[] }): FsNode {
  const projects: FsNode = {
    name: 'Projects', icon: 'projects', kind: 'File folder', info: [['Items', String(portfolio.projects.length)]],
    children: portfolio.projects.map((project, index) => ({
      name: project.name, icon: 'folder', kind: project.kind, modified: project.status,
      preview: { type: 'project', index }, info: [['Status', project.status], ['Technologies', project.technologies.join(', ')]],
      children: [
        { name: 'README.txt', icon: 'textfile', kind: 'Text Document', size: '2 KB', open: { app: 'notepad', args: { doc: projectDoc(index) } }, preview: { type: 'text', doc: projectDoc(index) } },
        link('Source code (GitHub)', project.github),
        link('Live demo', project.live),
      ],
    })),
  }
  const experience: FsNode = {
    name: 'Experience', icon: 'experience', kind: 'File folder',
    children: [
      ...portfolio.experience.map((item, index): FsNode => ({
        name: `${item.role} — ${item.company}`, icon: 'documents', kind: 'Experience', modified: item.period,
        preview: { type: 'experience', index }, open: { app: 'notepad', args: { doc: experienceDoc(index) } },
        info: [['Company', item.company], ['Period', item.period]],
      })),
      { name: 'Education.txt', icon: 'textfile', kind: 'Text Document', size: '1 KB', open: { app: 'notepad', args: { doc: educationDoc() } }, preview: { type: 'text', doc: educationDoc() } },
    ],
  }
  const documents: FsNode = {
    name: 'Documents', icon: 'documentsLibrary', kind: 'Library',
    children: [
      experience,
      { name: 'Resume.pdf', icon: 'resume', kind: 'PDF Document', size: '—', open: { app: 'resume' }, info: [['Opens with', 'Resume viewer']] },
      { name: 'readme.txt', icon: 'textfile', kind: 'Text Document', size: '1 KB', open: { app: 'notepad', args: { doc: welcomeDoc } }, preview: { type: 'text', doc: welcomeDoc } },
      { name: 'Skills', icon: 'skills', kind: 'Shortcut', open: { app: 'skills' } },
    ],
  }
  const pictures: FsNode = {
    name: 'Pictures', icon: 'picturesLibrary', kind: 'Library',
    children: [{ name: 'Sample Pictures', icon: 'samplePictures', kind: 'File folder', children: [], emptyText: 'Add screenshots of your projects here.' }],
  }
  const music: FsNode = { name: 'Music', icon: 'music', kind: 'Library', children: [], emptyText: 'No music here. Lo-fi beats are playing in my head, though.' }
  const videos: FsNode = { name: 'Videos', icon: 'videos', kind: 'Library', children: [], emptyText: 'No videos yet. Demos coming soon.' }
  const desktop: FsNode = {
    name: 'Desktop', icon: 'desktopFolder', kind: 'System Folder',
    children: [
      ...(['about', 'projects', 'experience', 'skills', 'resume', 'contact'] as const).map((id): FsNode => ({ name: id === 'about' ? 'About Me' : id[0].toUpperCase() + id.slice(1), icon: id, kind: 'Shortcut', open: { app: id } })),
      ...ctx.userFolders.map((folder): FsNode => ({ name: folder.name, icon: 'folder', kind: 'File folder', children: [], modified: 'Today' })),
    ],
  }
  const user: FsNode = {
    name: portfolio.profile.name, icon: 'folder', kind: 'File folder',
    children: [desktop, documents, { name: 'Downloads', icon: 'downloads', kind: 'File folder', children: [], emptyText: 'Nothing downloaded. Yet.' }, pictures, projects],
  }
  const drive: FsNode = {
    name: 'Local Disk (C:)', icon: 'driveSystem', kind: 'Local Disk', group: 'Hard Disk Drives',
    info: [['Space free', '39.7 GB'], ['Total size', '63.9 GB'], ['File system', 'NTFS']],
    children: [
      { name: 'Program Files', icon: 'folder', kind: 'File folder', children: [], emptyText: 'The real programs live in the Start menu.' },
      { name: 'Users', icon: 'folder', kind: 'File folder', children: [user] },
      { name: 'Windows', icon: 'folder', kind: 'File folder', children: [], emptyText: 'Nothing to see here. Seriously.' },
    ],
  }
  const computer: FsNode = {
    name: 'Computer', icon: 'computer', kind: 'System Folder',
    children: [drive, { ...user, group: 'Shortcuts', icon: 'users', kind: 'User folder' }],
  }
  const recycle: FsNode = {
    name: 'Recycle Bin', icon: ctx.recycled.length ? 'recycleFull' : 'recycleEmpty', kind: 'System Folder', emptyText: 'Recycle Bin is empty.',
    children: ctx.recycled.map((item) => ({ name: item.name, icon: item.icon, kind: 'File folder', info: [['Original location', item.from], ['Date deleted', 'Today']], deleted: { from: item.from, id: item.id } })),
  }
  return dedupe({
    name: 'Desktop', icon: 'desktopFolder', kind: 'Root',
    children: [
      { name: 'Libraries', icon: 'libraries', kind: 'System Folder', children: [documents, music, pictures, videos] },
      { name: 'Homegroup', icon: 'homegroup', kind: 'System Folder', children: [], emptyText: 'Homegroup is not available. This PC is a party of one.' },
      computer,
      { name: 'Network', icon: 'networkPlaces', kind: 'System Folder', children: [], emptyText: 'Network discovery is turned off. Try LinkedIn instead.' },
      recycle,
    ],
  })
}

/** Explorer names must be unique within a folder; Windows appends (2), (3)... */
function dedupe(node: FsNode): FsNode {
  if (!node.children) return node
  const seen = new Map<string, number>()
  return {
    ...node,
    children: node.children.map((child) => {
      const count = (seen.get(child.name) ?? 0) + 1
      seen.set(child.name, count)
      const named = count > 1 ? { ...child, name: child.name.replace(/(\.[a-z0-9]+)?$/i, ` (${count})$1`) } : child
      return dedupe(named)
    }),
  }
}

export const appPaths: Partial<Record<AppId, string>> = {
  computer: 'Computer',
  projects: `Computer\\Local Disk (C:)\\Users\\${portfolio.profile.name}\\Projects`,
  experience: 'Libraries\\Documents\\Experience',
  documents: 'Libraries\\Documents',
  recycle: 'Recycle Bin',
}

export function resolvePath(root: FsNode, path: string): FsNode | null {
  let node: FsNode | undefined = root
  for (const part of path.split('\\').filter(Boolean)) {
    node = node?.children?.find((child) => child.name === part)
    if (!node) return null
  }
  return node ?? null
}
