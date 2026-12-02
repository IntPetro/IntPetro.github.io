import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

export const dateKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
export function calendarDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  return Array.from({ length: 42 }, (_, index) => new Date(first.getFullYear(), first.getMonth(), index - first.getDay() + 1))
}

/** Time the way the Windows 7 tray writes it: "1:05 PM", or "13:05" in 24-hour mode. */
export function trayTime(date: Date, hour24: boolean, seconds = false) {
  return date.toLocaleTimeString(undefined, {
    hour: hour24 ? '2-digit' : 'numeric', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}),
    ...(hour24 ? { hourCycle: 'h23' as const } : { hour12: true }),
  }).replace(/\b([ap])\.?\s?m\.?(?=\s|$)/i, (_, letter: string) => `${letter.toUpperCase()}M`)
}

/** The flyout clock: a pale glass face with numbers, black hands and a red second hand. */
export function AnalogClock({ now }: { now: Date }) {
  const seconds = now.getSeconds()
  const minutes = now.getMinutes() + seconds / 60
  const hours = now.getHours() % 12 + minutes / 60
  // Win7's flyout clock: silver bezel, no numerals, slate hour ticks, dotted
  // minutes, dark tapered hands, a thin dark second hand with a tail, and a
  // curved gloss across the upper half of the face.
  const hand = (length: number, tail: number, base: number, tip: number) =>
    `M ${60 - base} ${60 + tail} L ${60 - tip} ${60 - length} L ${60 + tip} ${60 - length} L ${60 + base} ${60 + tail} Z`
  return <svg className="tray-analog-clock" viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <linearGradient id="tray-clock-bezel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4f7fa" /><stop offset=".45" stopColor="#b9c3cc" /><stop offset="1" stopColor="#e8edf1" /></linearGradient>
      <linearGradient id="tray-clock-face" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stopColor="#fbfcfd" /><stop offset=".55" stopColor="#eef2f5" /><stop offset="1" stopColor="#dfe6eb" /></linearGradient>
      <linearGradient id="tray-clock-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity=".35" /></linearGradient>
      <clipPath id="tray-clock-clip"><circle cx="60" cy="60" r="53" /></clipPath>
    </defs>
    <circle cx="60" cy="60" r="58.5" fill="url(#tray-clock-bezel)" stroke="#8e9aa5" strokeWidth=".8" />
    <circle cx="60" cy="60" r="54.5" fill="#fff" stroke="#c2cbd3" strokeWidth=".8" />
    <circle cx="60" cy="60" r="53" fill="url(#tray-clock-face)" />
    <path clipPath="url(#tray-clock-clip)" d="M 4 66 C 30 44, 78 34, 118 40 L 118 0 L 4 0 Z" fill="url(#tray-clock-gloss)" opacity=".75" />
    {Array.from({ length: 60 }, (_, index) => index % 5
      ? <circle key={index} cx="60" cy="11.5" r=".95" fill="#b9c6d1" transform={`rotate(${index * 6} 60 60)`} />
      : <rect key={index} x="58.9" y="8.5" width="2.2" height="8" fill="#2c4a60" transform={`rotate(${index * 6} 60 60)`} />)}
    <path d={hand(31, 6, 2.2, 1.1)} fill="#2b3f50" transform={`rotate(${hours * 30} 60 60)`} />
    <path d={hand(43, 7, 1.7, .8)} fill="#2b3f50" transform={`rotate(${minutes * 6} 60 60)`} />
    <line x1="60" y1="74" x2="60" y2="14" stroke="#3a4651" strokeWidth=".8" transform={`rotate(${seconds * 6} 60 60)`} />
    <circle cx="60" cy="60" r="3" fill="#24394a" />
  </svg>
}

export function TrayCalendar({ now, hour24, onSettings }: { now: Date; hour24: boolean; onSettings: () => void }) {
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
  const goToday = () => { selectDay(new Date(now.getFullYear(), now.getMonth(), now.getDate())); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)) }
  const days = calendarDays(month)
  const todayKey = dateKey(now)
  // Windows 7 titles its month calendar "November, 2026".
  const heading = `${month.toLocaleDateString(undefined, { month: 'long' })}, ${month.getFullYear()}`
  const weekdays = Array.from({ length: 7 }, (_, index) => new Date(2023, 0, index + 1).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2))
  return <>
    <button type="button" className="tray-link tray-calendar-heading" onClick={goToday} title="Go to today">
      {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: '2-digit', year: 'numeric' })}
    </button>
    <div className="tray-calendar-layout">
      <div className="tray-calendar" ref={calendarRef}>
        <div className="tray-month-nav">
          <button type="button" className="tray-month-arrow prev" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} />
          <span aria-live="polite">{heading}</span>
          <button type="button" className="tray-month-arrow next" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} />
        </div>
        <div className="tray-weekdays" aria-hidden="true">{weekdays.map((day) => <span key={day}>{day}</span>)}</div>
        <div className="tray-days" role="grid" aria-label={heading}>
          {Array.from({ length: 6 }, (_, row) => (
            <div key={row} role="row">
              {days.slice(row * 7, row * 7 + 7).map((day) => (
                <button key={dateKey(day)} type="button" role="gridcell"
                  className={`calendar-day ${day.getMonth() !== month.getMonth() ? 'other-month' : ''}`}
                  data-calendar-date={dateKey(day)} aria-label={day.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  aria-current={dateKey(day) === todayKey ? 'date' : undefined} aria-selected={dateKey(day) === selectedKey}
                  tabIndex={dateKey(day) === selectedKey ? 0 : -1}
                  onClick={() => selectDay(day)} onKeyDown={(event) => keyDay(event, day)}>{day.getDate()}</button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="tray-clock-face">
        <AnalogClock now={now} />
        <time dateTime={now.toISOString()}>{trayTime(now, hour24, true)}</time>
      </div>
    </div>
    <div className="tray-calendar-footer">
      <button type="button" className="tray-link" onClick={onSettings}>Change date and time settings...</button>
    </div>
  </>
}
