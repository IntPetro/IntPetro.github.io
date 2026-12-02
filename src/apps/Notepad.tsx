import { useEffect, useRef, useState } from 'react'
import { welcomeDoc } from '../data/filesystem'
import type { WindowState } from '../types'
import { useShell } from '../shell/shell'
import { ContextMenu, type MenuItem } from '../components/ContextMenu'

export function Notepad({ win }: { win: WindowState }) {
  const { setWindowTitle, openApp, closeWindow } = useShell()
  const [doc, setDoc] = useState(() => win.args?.doc ?? welcomeDoc)
  const [text, setText] = useState(doc.text)
  const [wrap, setWrap] = useState(true)
  // Win7 Notepad: the status bar starts hidden and cannot be shown while Word Wrap is on.
  const [statusBar, setStatusBar] = useState(false)
  const [caret, setCaret] = useState({ line: 1, col: 1 })
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null)
  const ref = useRef<HTMLTextAreaElement>(null)
  const launchKey = useRef(win.launchKey)

  useEffect(() => {
    if (win.launchKey === launchKey.current || !win.args?.doc) return
    launchKey.current = win.launchKey
    setDoc(win.args.doc); setText(win.args.doc.text)
  }, [win.launchKey, win.args])
  const dirty = text !== doc.text
  useEffect(() => { setWindowTitle(win.id, `${dirty ? '*' : ''}${doc.name.replace(/\.txt$/i, '')} - Notepad`, 'notepad') }, [doc.name, dirty, win.id, setWindowTitle])

  const updateCaret = () => {
    const element = ref.current
    if (!element) return
    const before = element.value.slice(0, element.selectionStart)
    const lines = before.split('\n')
    setCaret({ line: lines.length, col: lines[lines.length - 1].length + 1 })
  }
  const saveAs = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: doc.name.endsWith('.txt') ? doc.name : `${doc.name}.txt` })
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setDoc({ ...doc, text })
  }
  const insert = (value: string) => {
    const element = ref.current
    if (!element) return
    const { selectionStart: start, selectionEnd: end } = element
    const next = text.slice(0, start) + value + text.slice(end)
    setText(next)
    requestAnimationFrame(() => { element.focus(); element.setSelectionRange(start + value.length, start + value.length); updateCaret() })
  }

  const menus: Record<string, MenuItem[]> = {
    File: [
      { label: 'New', shortcut: 'Ctrl+N', onClick: () => { setDoc({ name: 'Untitled', text: '' }); setText('') } },
      { label: 'Open readme', onClick: () => { setDoc(welcomeDoc); setText(welcomeDoc.text) } },
      { label: 'Save As...', onClick: saveAs },
      { divider: true },
      { label: 'Exit', onClick: () => closeWindow(win.id) },
    ],
    Edit: [
      { label: 'Select All', shortcut: 'Ctrl+A', onClick: () => { ref.current?.focus(); ref.current?.select() } },
      { label: 'Time/Date', shortcut: 'F5', onClick: () => insert(new Date().toLocaleString()) },
    ],
    Format: [{ label: 'Word Wrap', mark: wrap ? 'check' : undefined, onClick: () => setWrap((on) => !on) }, { label: 'Font...', disabled: true }],
    View: [{ label: 'Status Bar', mark: statusBar && !wrap ? 'check' : undefined, disabled: wrap, onClick: () => setStatusBar((on) => !on) }],
    Help: [{ label: 'View Help', onClick: () => { setDoc(welcomeDoc); setText(welcomeDoc.text) } }, { divider: true }, { label: 'About Notepad', onClick: () => openApp('winver') }],
  }

  return (
    <div className="notepad">
      <div className="menubar" role="menubar">
        {Object.keys(menus).map((name) => (
          <button key={name} type="button" role="menuitem" className={menu?.items === menus[name] ? 'open' : ''}
            onClick={(event) => { const r = event.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom, items: menus[name] }) }}>{name}</button>
        ))}
      </div>
      <textarea ref={ref} className={wrap ? 'wrap' : 'nowrap'} value={text} spellCheck={false} aria-label="Text editor" wrap={wrap ? 'soft' : 'off'}
        onChange={(event) => { setText(event.target.value); updateCaret() }} onKeyUp={updateCaret} onClick={updateCaret}
        onKeyDown={(event) => { if (event.key === 'F5') { event.preventDefault(); insert(new Date().toLocaleString()) } }} />
      {statusBar && !wrap && <div className="notepad-status"><span /><span>Ln {caret.line}, Col {caret.col}</span></div>}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} className="menubar-menu" />}
    </div>
  )
}
