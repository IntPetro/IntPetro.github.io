import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '7.css/dist/7.css'
import './styles.css'
import './scrollbars.css'
import { DesktopSession } from './components/DesktopSession'
import { SettingsProvider } from './shell/settings'
import { Tooltips } from './components/Tooltips'

createRoot(document.getElementById('root')!).render(
  <StrictMode><SettingsProvider><DesktopSession /><Tooltips /></SettingsProvider></StrictMode>,
)
