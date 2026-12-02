import { useCallback, useEffect, useState } from 'react'
import type { WindowState } from '../types'
import { useShell } from '../shell/shell'
import { storage } from '../shell/settings'
import { ContextMenu, type MenuItem } from '../components/ContextMenu'

type Level = 'beginner' | 'intermediate' | 'advanced'
const levels: Record<Level, { cols: number; rows: number; mines: number; label: string }> = {
  beginner: { cols: 9, rows: 9, mines: 10, label: 'Beginner' },
  intermediate: { cols: 16, rows: 16, mines: 40, label: 'Intermediate' },
  advanced: { cols: 30, rows: 16, mines: 99, label: 'Advanced' },
}
type Cell = { mine: boolean; open: boolean; flag: boolean; n: number }
type Status = 'ready' | 'playing' | 'won' | 'lost'
const TILE = 24

const fresh = (level: Level): Cell[] => Array.from({ length: levels[level].cols * levels[level].rows }, () => ({ mine: false, open: false, flag: false, n: 0 }))

export function Minesweeper({ win }: { win: WindowState }) {
  const { setWindowSize } = useShell()
  const [level, setLevel] = useState<Level>(() => storage.get('w7-mines-level', 'beginner'))
  const [cells, setCells] = useState<Cell[]>(() => fresh(level))
  const [status, setStatus] = useState<Status>('ready')
  const [started, setStarted] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [boom, setBoom] = useState<number | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [best, setBest] = useState<Record<Level, number | null>>(() => storage.get('w7-mines-best', { beginner: null, intermediate: null, advanced: null }))
  const { cols, rows, mines } = levels[level]

  useEffect(() => {
    storage.set('w7-mines-level', level)
    if (window.innerWidth > 720) setWindowSize(win.id, cols * TILE + 52, rows * TILE + 132)
  }, [level, cols, rows, win.id, setWindowSize])
  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => setElapsed(Math.min(999, Math.floor((Date.now() - started) / 1000))), 250)
    return () => window.clearInterval(timer)
  }, [status, started])

  const newGame = useCallback((next: Level = level) => {
    setLevel(next); setCells(fresh(next)); setStatus('ready'); setElapsed(0); setBoom(null)
  }, [level])

  const neighbours = (i: number) => {
    const x = i % cols, y = Math.floor(i / cols), out: number[] = []
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue
      const nx = x + dx, ny = y + dy
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) out.push(ny * cols + nx)
    }
    return out
  }

  const reveal = (board: Cell[], start: number[]) => {
    const stack = [...start]
    while (stack.length) {
      const i = stack.pop()!
      const cell = board[i]
      if (cell.open || cell.flag) continue
      cell.open = true
      if (!cell.mine && cell.n === 0) stack.push(...neighbours(i))
    }
  }

  const finish = (board: Cell[], startTime: number) => {
    if (board.some((cell) => cell.mine && cell.open)) {
      board.forEach((cell) => { if (cell.mine) cell.open = true })
      setStatus('lost')
      return
    }
    if (board.every((cell) => cell.mine || cell.open)) {
      board.forEach((cell) => { if (cell.mine) cell.flag = true })
      const time = Math.max(1, Math.floor((Date.now() - startTime) / 1000))
      setElapsed(time)
      setStatus('won')
      setBest((current) => {
        const next = { ...current, [level]: current[level] === null ? time : Math.min(current[level]!, time) }
        storage.set('w7-mines-best', next)
        return next
      })
    }
  }

  const open = (i: number) => {
    if (status === 'won' || status === 'lost') return
    const board = cells.map((cell) => ({ ...cell }))
    let startTime = started
    if (status === 'ready') {
      // The first click, and everything around it, is always safe.
      const safe = new Set([i, ...neighbours(i)])
      let placed = 0
      while (placed < mines) {
        const j = Math.floor(Math.random() * board.length)
        if (safe.has(j) || board[j].mine) continue
        board[j].mine = true; placed++
      }
      board.forEach((cell, j) => { cell.n = neighbours(j).filter((k) => board[k].mine).length })
      startTime = Date.now()
      setStatus('playing'); setStarted(startTime)
    }
    const cell = board[i]
    if (cell.flag) return
    if (cell.open) {
      // Chord: a satisfied number opens its unflagged neighbours.
      const around = neighbours(i)
      if (cell.n && around.filter((k) => board[k].flag).length === cell.n) reveal(board, around.filter((k) => !board[k].flag))
      else return
    } else reveal(board, [i])
    const hit = board.findIndex((c, k) => c.mine && c.open && !cells[k].open)
    if (hit >= 0) setBoom(hit)
    finish(board, startTime)
    setCells(board)
  }

  const flag = (i: number) => {
    if (status === 'won' || status === 'lost' || cells[i].open) return
    setCells((current) => current.map((cell, k) => k === i ? { ...cell, flag: !cell.flag } : cell))
  }

  const flags = cells.filter((cell) => cell.flag).length
  const menuItems: MenuItem[] = [
    { label: 'New Game', shortcut: 'F2', onClick: () => newGame() },
    { divider: true },
    ...(Object.keys(levels) as Level[]).map((key): MenuItem => ({ label: levels[key].label, mark: key === level ? 'radio' : undefined, onClick: () => newGame(key) })),
    { divider: true },
    { label: `Best: ${best[level] === null ? '—' : `${best[level]}s`}`, disabled: true },
  ]

  return (
    <div className={`mines mines-${status}`} onKeyDown={(event) => { if (event.key === 'F2') { event.preventDefault(); newGame() } }}>
      <div className="menubar" role="menubar">
        <button type="button" role="menuitem" onClick={(event) => { const r = event.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom }) }}>Game</button>
        <button type="button" role="menuitem" onClick={() => newGame()}>New</button>
      </div>
      <div className="mines-field">
        <div className="mines-board" role="grid" aria-label={`Minesweeper, ${levels[level].label}`} style={{ gridTemplateColumns: `repeat(${cols}, ${TILE}px)` }}
          onContextMenu={(event) => event.preventDefault()}>
          {cells.map((cell, i) => (
            <button key={`${level}-${i}`} type="button" role="gridcell"
              className={`tile ${cell.open ? 'open' : ''} ${cell.open && cell.mine ? 'mine' : ''} ${boom === i ? 'boom' : ''} ${cell.flag ? 'flag' : ''} n${cell.open && !cell.mine ? cell.n : ''}`}
              aria-label={cell.open ? cell.mine ? 'Mine' : cell.n ? `${cell.n}` : 'Empty' : cell.flag ? 'Flagged' : 'Hidden'}
              onClick={() => open(i)} onContextMenu={(event) => { event.preventDefault(); flag(i) }}>
              {cell.open && !cell.mine && cell.n > 0 ? cell.n : null}
            </button>
          ))}
        </div>
        {(status === 'won' || status === 'lost') && (
          <div className="mines-dialog" role="alertdialog" aria-label={status === 'won' ? 'You won' : 'Game lost'}>
            <h3>{status === 'won' ? 'Congratulations, you won the game!' : 'Sorry, you lost this game. Better luck next time!'}</h3>
            <p>Time: {elapsed} seconds{status === 'won' && best[level] === elapsed ? ' — new best!' : ''}</p>
            <div className="dialog-buttons"><button type="button" onClick={() => newGame()} autoFocus>Play again</button></div>
          </div>
        )}
      </div>
      <div className="mines-status">
        <span className="mines-time" title="Time"><i aria-hidden="true" />{elapsed}</span>
        <span className="mines-count" title="Mines left">{mines - flags}<i aria-hidden="true" /></span>
      </div>
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menuItems} onClose={() => setMenu(null)} className="menubar-menu" />}
    </div>
  )
}
