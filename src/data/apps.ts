import type { AppMeta } from '../types'

export const apps: AppMeta[] = [
  { id: 'about', title: 'About Me', icon: 'about', keywords: 'about profile bio system information', desktop: true, size: { width: 650, height: 470 } },
  { id: 'projects', title: 'Projects', icon: 'projects', keywords: 'projects work portfolio multipipe quic pipedream', desktop: true, size: { width: 850, height: 570 } },
  { id: 'experience', title: 'Experience', icon: 'experience', keywords: 'experience career work jobs', desktop: true, size: { width: 720, height: 500 } },
  { id: 'skills', title: 'Skills', icon: 'skills', keywords: 'skills technologies control panel', desktop: true, size: { width: 700, height: 500 } },
  { id: 'resume', title: 'Resume', icon: 'resume', keywords: 'resume cv document pdf', desktop: true, size: { width: 760, height: 600 } },
  { id: 'contact', title: 'Contact', icon: 'contact', keywords: 'contact email linkedin message', desktop: true, size: { width: 560, height: 430 } },
  { id: 'computer', title: 'Computer', icon: 'computer', keywords: 'computer explorer files filesystem c drive', desktop: true, size: { width: 800, height: 540 } },
  { id: 'cmd', title: 'Command Prompt', icon: 'cmd', keywords: 'cmd command prompt terminal console', size: { width: 680, height: 430 } },
  { id: 'run', title: 'Run', icon: 'run', keywords: 'run launch open', size: { width: 420, height: 210 } },
  { id: 'winver', title: 'About Windows', icon: 'windows', keywords: 'winver windows version', size: { width: 520, height: 380 } },
  { id: 'properties', title: 'System Properties', icon: 'properties', keywords: 'properties system', size: { width: 570, height: 430 } },
  { id: 'personalize', title: 'Personalization', icon: 'personalize', keywords: 'wallpaper theme personalize', size: { width: 640, height: 450 } },
]

export const appById = Object.fromEntries(apps.map((app) => [app.id, app])) as Record<AppMeta['id'], AppMeta>
