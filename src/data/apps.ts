import type { AppId, AppMeta } from '../types'

export const apps: AppMeta[] = [
  { id: 'about', title: 'About Me', icon: 'about', group: 'about', chrome: 'explorer', keywords: 'about profile bio system information', desktop: true, size: { width: 760, height: 580 } },
  { id: 'projects', title: 'Projects', icon: 'projects', group: 'explorer', chrome: 'explorer', keywords: 'projects work portfolio multipipe quic pipedream', desktop: true, size: { width: 880, height: 600 } },
  { id: 'experience', title: 'Experience', icon: 'experience', group: 'explorer', chrome: 'explorer', keywords: 'experience career work jobs education', desktop: true, size: { width: 800, height: 590 } },
  { id: 'skills', title: 'Skills', icon: 'skills', group: 'skills', chrome: 'explorer', keywords: 'skills technologies control panel', desktop: true, size: { width: 720, height: 520 } },
  { id: 'resume', title: 'Resume', icon: 'resume', group: 'resume', keywords: 'resume cv document pdf', desktop: true, size: { width: 760, height: 620 } },
  { id: 'contact', title: 'Contact', icon: 'contact', group: 'contact', keywords: 'contact email linkedin message', desktop: true, size: { width: 560, height: 440 } },
  { id: 'computer', title: 'Computer', icon: 'computer', group: 'explorer', chrome: 'explorer', keywords: 'computer explorer files filesystem c drive', desktop: true, size: { width: 820, height: 600 } },
  { id: 'documents', title: 'Documents', icon: 'documents', group: 'explorer', chrome: 'explorer', keywords: 'documents library files readme', size: { width: 800, height: 590 } },
  { id: 'recycle', title: 'Recycle Bin', icon: 'recycleEmpty', group: 'explorer', chrome: 'explorer', keywords: 'recycle bin trash deleted', size: { width: 760, height: 560 } },
  { id: 'cmd', title: 'Command Prompt', icon: 'cmd', group: 'cmd', keywords: 'cmd command prompt terminal console shell', size: { width: 680, height: 430 } },
  { id: 'notepad', title: 'Notepad', icon: 'notepad', group: 'notepad', keywords: 'notepad text editor readme txt', size: { width: 640, height: 480 } },
  { id: 'minesweeper', title: 'Minesweeper', icon: 'minesweeper', group: 'minesweeper', keywords: 'minesweeper game games mines winmine', resizable: false, size: { width: 316, height: 400 } },
  { id: 'run', title: 'Run', icon: 'run', group: 'run', chrome: 'dialog', resizable: false, keywords: 'run launch open', size: { width: 420, height: 218 } },
  { id: 'winver', title: 'About Windows', icon: 'windows', group: 'winver', chrome: 'dialog', resizable: false, keywords: 'winver windows version help', size: { width: 500, height: 420 } },
  { id: 'properties', title: 'System Properties', icon: 'properties', group: 'properties', chrome: 'dialog', resizable: false, keywords: 'properties system', size: { width: 470, height: 470 } },
  { id: 'datetime', title: 'Date and Time', icon: 'clockRegion', group: 'datetime', chrome: 'dialog', resizable: false, keywords: 'date time clock timezone 24-hour', size: { width: 428, height: 492 } },
  { id: 'personalize', title: 'Personalization', icon: 'personalize', group: 'personalize', chrome: 'explorer', keywords: 'wallpaper theme personalize window color aero glass background', size: { width: 800, height: 600 } },
]

export const appById = Object.fromEntries(apps.map((app) => [app.id, app])) as Record<AppId, AppMeta>

/** Taskbar groups, in Windows 7's sense: one button per program. */
export const groupMeta: Record<string, { title: string; icon: AppMeta['icon']; launch: AppId }> = {
  // Win7's pinned Explorer button shows the Libraries icon, whatever folder is open.
  explorer: { title: 'Windows Explorer', icon: 'libraries', launch: 'computer' },
  ...Object.fromEntries(apps.filter((app) => app.group !== 'explorer').map((app) => [app.group, { title: app.title, icon: app.icon, launch: app.id }])),
}

export const defaultPinned = ['explorer', 'resume', 'cmd', 'minesweeper']
