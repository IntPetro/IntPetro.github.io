import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '7.css/dist/7.css'
import './styles.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
