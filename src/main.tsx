import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '7.css/dist/7.css'
import './styles.css'
import { DesktopSession } from './components/DesktopSession'

createRoot(document.getElementById('root')!).render(
  <StrictMode><DesktopSession /></StrictMode>,
)
