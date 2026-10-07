import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

export const dateKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
export function calendarDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  return Array.from({ length: 42 }, (_, index) => new Date(first.getFullYear(), first.getMonth(), index - first.getDay() + 1))
}

function AnalogClock({ now }: { now: Date }) {
  const seconds = now.getSeconds()
  const minutes = now.getMinutes() + seconds / 60
  const hours = now.getHours() % 12 + minutes / 60
  return <svg className="tray-analog-clock" viewBox="0 0 120 120" aria-hidden="true">
    <defs><linearGradient id="tray-clock-bezel" x2="0" y2="1"><stop stopColor="#f9fcff"/><stop offset=".48" stopColor="#b7c4d0"/><stop offset="1" stopColor="#edf4f8"/></linearGradient></defs>
    <circle cx="60" cy="60" r="58" fill="url(#tray-clock-bezel)" stroke="#84929f"/>
    <circle cx="60" cy="60" r="53" fill="#fff" stroke="#b6c0c9"/>
    {Array.from({ length: 60 }, (_, index) => <line key={index} x1="60" y1={index % 5 ? 10 : 9} x2="60" y2={index % 5 ? 12 : 15} stroke={index % 5 ? '#b0b4b8' : '#59616b'} transform={`rotate(${index * 6} 60 60)`}/>)}
    {[12, 3, 6, 9].map((number, index) => <text key={number} x={[60, 101, 60, 19][index]} y={[28, 64, 102, 64][index]} textAnchor="middle" fontSize="12" fill="#364451">{number}</text>)}
    <line x1="60" y1="66" x2="60" y2="33" stroke="#33495e" strokeWidth="4" strokeLinecap="round" transform={`rotate(${hours * 30} 60 60)`}/>
    <line x1="60" y1="68" x2="60" y2="20" stroke="#33495e" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${minutes * 6} 60 60)`}/>
    <line x1="60" y1="70" x2="60" y2="17" stroke="#bf342e" strokeWidth="1" transform={`rotate(${seconds * 6} 60 60)`}/>
    <circle cx="60" cy="60" r="3" fill="#33495e"/>
  </svg>
}

export function TrayCalendar({ now, hour24, onHour24 }: { now: Date; hour24: boolean; onHour24: (value: boolean) => void }) {
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1))
  const [selected, setSelected] = useState(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()))
  const calendarRef = useRef<HTMLDivElement>(null)
  const focusDay = useRef(false)
  const selectedKey = dateKey(selected)
  useEffect(() => {
    if (!focusDay.current) return
    focusDay.current = false
    calendarRef.current?.querySelector<HTMLButtonElement>(`[data-calendar-date="${selectedKey}"]`)?.focus()
  }, [selectedKey])
  const selectDay = (day: Date) => {
    setSelected(day)
    if (day.getMonth() !== month.getMonth() || day.getFullYear() !== month.getFullYear()) setMonth(new Date(day.getFullYear(), day.getMonth(), 1))
  }
  const keyDay = (event: KeyboardEvent, day: Date) => {
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key]
    if (!offset) return
    event.preventDefault()
    focusDay.current = true
    selectDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() + offset))
  }
  const days = calendarDays(month)
  const todayKey = dateKey(now)
  const heading = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  return <>
    <div className="tray-calendar-heading">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</div>
    <div className="tray-calendar-layout">
      <div className="tray-calendar" ref={calendarRef}>
        <div className="tray-month-nav">
          <button type="button" className="tray-flat" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
          <span aria-live="polite">{heading}</span>
          <button type="button" className="tray-flat" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
        </div>
        <table aria-label={heading}><thead><tr>{['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <th key={day} scope="col">{day}</th>)}</tr></thead>
          <tbody>{Array.from({ length: 6 }, (_, row) => <tr key={row}>{days.slice(row * 7, row * 7 + 7).map(day => <td key={dateKey(day)}><button type="button" className={`tray-flat calendar-day ${day.getMonth() !== month.getMonth() ? 'other-month' : ''}`} data-calendar-date={dateKey(day)} aria-label={day.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} aria-current={dateKey(day) === todayKey ? 'date' : undefined} aria-pressed={dateKey(day) === selectedKey} onClick={() => selectDay(day)} onKeyDown={event => keyDay(event, day)}>{day.getDate()}</button></td>)}</tr>)}</tbody>
        </table>
        <button type="button" className="tray-link today-link" onClick={() => { selectDay(new Date(now.getFullYear(), now.getMonth(), now.getDate())); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)) }}>Today: {now.toLocaleDateString()}</button>
      </div>
      <div className="tray-clock-face"><AnalogClock now={now}/><time dateTime={now.toISOString()}>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: !hour24 })}</time><small>{Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_', ' ')}</small></div>
    </div>
    <div className="tray-calendar-footer"><span>Selected: {selected.toLocaleDateString()}</span><div className="tray-clock-format"><input id="tray-hour24" type="checkbox" checked={hour24} onChange={event => onHour24(event.target.checked)}/><label htmlFor="tray-hour24">Use 24-hour clock</label></div></div>
  </>
}
