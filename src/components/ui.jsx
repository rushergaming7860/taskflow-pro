import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Calendar as CalendarIcon, X, Clock } from 'lucide-react'

export const PRIORITY_DOT = {
  high: '#F87171',
  medium: '#FBBF24',
  low: '#34D399',
}

// Zero-dependency crystal chime using standard Web Audio API
export function playCompletionChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return
    const ctx = new AudioContext()
    
    // Note 1: E5 (659.25Hz) -> Note 2: B5 (987.77Hz) -> Note 3: E6 (1318.51Hz)
    const notes = [
      { freq: 659.25, time: 0, dur: 0.25 },
      { freq: 987.77, time: 0.08, dur: 0.3 },
      { freq: 1318.51, time: 0.16, dur: 0.45 },
    ]

    notes.forEach(({ freq, time, dur }) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + time)

      gain.gain.setValueAtTime(0.001, ctx.currentTime + time)
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + time + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + time + dur)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(ctx.currentTime + time)
      osc.stop(ctx.currentTime + time + dur)
    })
  } catch {
    // Graceful fallback if audio context blocked by browser
  }
}

export function playPomodoroChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return
    const ctx = new AudioContext()

    const notes = [
      { freq: 523.25, time: 0, dur: 0.3 },
      { freq: 659.25, time: 0.15, dur: 0.3 },
      { freq: 783.99, time: 0.3, dur: 0.4 },
      { freq: 1046.50, time: 0.45, dur: 0.6 },
    ]

    notes.forEach(({ freq, time, dur }) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + time)

      gain.gain.setValueAtTime(0.001, ctx.currentTime + time)
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + time + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + time + dur)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(ctx.currentTime + time)
      osc.stop(ctx.currentTime + time + dur)
    })
  } catch {}
}

export function PriorityTag({ priority, showDot = true }) {
  const map = {
    high: { label: 'High', color: '#F87171', bg: 'rgba(248, 113, 113, 0.12)', border: 'rgba(248, 113, 113, 0.25)' },
    medium: { label: 'Medium', color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.12)', border: 'rgba(251, 191, 36, 0.25)' },
    low: { label: 'Low', color: '#34D399', bg: 'rgba(52, 211, 153, 0.12)', border: 'rgba(52, 211, 153, 0.25)' },
  }
  const p = map[priority] || map.low
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-medium"
      style={{ background: p.bg, color: p.color, border: `1px solid ${p.border}` }}
    >
      {showDot && (
        <span
          className="size-1.5 rounded-full"
          style={{ background: p.color }}
        />
      )}
      <span>{p.label}</span>
    </span>
  )
}

export function StatusBadge({ status }) {
  const map = {
    todo: { label: 'To Do', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.12)', border: 'rgba(148, 163, 184, 0.25)' },
    in_progress: { label: 'In Progress', color: '#60A5FA', bg: 'rgba(96, 165, 250, 0.12)', border: 'rgba(96, 165, 250, 0.25)' },
    review: { label: 'In Review', color: '#C084FC', bg: 'rgba(192, 132, 252, 0.12)', border: 'rgba(192, 132, 252, 0.25)' },
    done: { label: 'Done', color: '#34D399', bg: 'rgba(52, 211, 153, 0.12)', border: 'rgba(52, 211, 153, 0.25)' },
  }
  const s = map[status] || map.todo
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-medium"
      style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}
    >
      <span
        className="size-1.5 rounded-full"
        style={{ background: s.color }}
      />
      <span>{s.label}</span>
    </span>
  )
}

/* ── Smart auto-position hook: flips popup left/right & up/down if it would overflow viewport ── */
function useAutoPosition(triggerRef, open, popupWidth = 230, popupHeight = 280) {
  const [pos, setPos] = useState({ left: true, top: false })
  useEffect(() => {
    if (!open || !triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const overflowRight = rect.left + popupWidth > vw - 8
    const overflowBottom = rect.bottom + popupHeight + 8 > vh
    setPos({
      left: !overflowRight,
      top: overflowBottom,
    })
  }, [open, triggerRef, popupWidth, popupHeight])
  return pos
}

export function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const pos = useAutoPosition(ref, open, 160, 220)

  useEffect(() => {
    if (!open) return
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  const normalized = options.map((opt) =>
    typeof opt === 'string'
      ? { value: opt, label: opt }
      : { value: opt.value ?? opt.key, label: opt.label, color: opt.color }
  )

  const selected = normalized.find((o) => o.value === value)

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full h-[36px] items-center justify-between rounded-lg border border-[#2A2B35] bg-[#121317] px-3 text-[12px] text-zinc-200 transition-colors hover:border-[#383A48] focus:border-[#4B4E61] cursor-pointer shadow-xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          {selected?.color && (
            <span
              className="size-2 rounded-full shrink-0"
              style={{ background: selected.color }}
            />
          )}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </div>
        <ChevronDown
          size={13}
          className={`text-zinc-400 transition-transform duration-150 shrink-0 ml-1.5 ${open ? 'rotate-180 text-white' : ''}`}
        />
      </button>

      {open && (
        <div
          className="anim-scale absolute z-[130] w-full min-w-[130px] rounded-xl border border-[#2B2D3A] bg-[#16171E] p-1 shadow-2xl"
          style={{
            ...(pos.left ? { left: 0 } : { right: 0 }),
            ...(pos.top ? { bottom: '100%', marginBottom: 6 } : { top: '100%', marginTop: 6 }),
          }}
        >
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {normalized.map((opt) => {
              const isSel = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-[#22242D] text-white'
                      : 'text-zinc-300 hover:bg-[#1E1F27] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {opt.color && (
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ background: opt.color }}
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </div>
                  {isSel && <Check size={13} className="text-emerald-400 shrink-0 ml-1.5" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function Avatar({ initials, size = 23, className = '' }) {
  const px = typeof size === 'number' ? size : size === 'xs' ? 20 : size === 'sm' ? 23 : size === 'lg' ? 32 : 23
  return (
    <div
      className={`inline-flex aspect-square shrink-0 items-center justify-center rounded-full bg-[#252631] border border-[#3A3C4C] text-[8.5px] font-bold text-zinc-200 select-none shadow-xs ${className}`}
      style={{
        width: `${px}px`,
        height: `${px}px`,
        minWidth: `${px}px`,
        minHeight: `${px}px`,
      }}
    >
      <span className="leading-none text-center transform translate-y-[-0.5px]">{initials || '?'}</span>
    </div>
  )
}

export function fmtShortDuration(mins) {
  if (!mins || mins <= 0) return '0m'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h > 0 && m > 0) return `${h}h ${m}m`
  if (h > 0) return `${h}h`
  return `${m}m`
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
]

export function fmtShortDate(str) {
  if (!str) return ''
  const parts = str.split('-')
  if (parts.length === 3) {
    const m = Number(parts[1]) - 1
    const d = Number(parts[2])
    if (!isNaN(m) && !isNaN(d) && m >= 0 && m < 12) {
      return `${MONTH_NAMES[m]} ${d}`
    }
  }
  try {
    const dt = new Date(str + 'T00:00:00')
    if (!isNaN(dt.getTime())) {
      return `${MONTH_NAMES[dt.getMonth()]} ${dt.getDate()}`
    }
  } catch (e) {}
  return str
}

export function fmtDisplayDate(str) {
  if (!str) return ''
  const parts = str.split('-')
  if (parts.length === 3) {
    const y = Number(parts[0])
    const m = Number(parts[1]) - 1
    const d = Number(parts[2])
    if (!isNaN(y) && !isNaN(m) && !isNaN(d) && m >= 0 && m < 12) {
      return `${MONTH_NAMES[m]} ${d}, ${y}`
    }
  }
  try {
    const dt = new Date(str + 'T00:00:00')
    if (!isNaN(dt.getTime())) {
      return `${MONTH_NAMES[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`
    }
  } catch (e) {}
  return str
}

export function TimeBar({ spent, target }) {
  const pct = target > 0 ? Math.min(100, (spent / target) * 100) : 0
  const color = pct >= 90 ? '#F87171' : pct >= 60 ? '#FB923C' : '#38BDF8'
  return (
    <div className="mt-2.5">
      <div className="h-1 w-full overflow-hidden rounded-full bg-[#181920] border border-[#252630]">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            background: color,
          }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500 font-mono tabular-nums">
        <span>{fmtShortDuration(spent)}</span>
        <span>/ {fmtShortDuration(target)}</span>
      </div>
    </div>
  )
}

export function fmtDuration(ms) {
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

/* ── Custom Date Input (inline calendar popup with auto-position) ── */
export function CustomDateInput({ value, onChange, placeholder = 'Select date' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const pos = useAutoPosition(ref, open, 230, 260)
  const [cursor, setCursor] = useState(() => {
    if (value) {
      const [y, m] = value.split('-').map(Number)
      return new Date(y, m - 1, 1)
    }
    return new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  })

  useEffect(() => {
    if (!open) return
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  useEffect(() => {
    if (open && value) {
      const [y, m] = value.split('-').map(Number)
      setCursor(new Date(y, m - 1, 1))
    }
  }, [open, value])

  const days = (() => {
    const y = cursor.getFullYear(), mo = cursor.getMonth()
    const first = new Date(y, mo, 1)
    const off = (first.getDay() + 6) % 7
    const dim = new Date(y, mo + 1, 0).getDate()
    const cells = []
    for (let i = 0; i < off; i++) cells.push(null)
    for (let d = 1; d <= dim; d++)
      cells.push(`${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
    return cells
  })()

  const todayStr = new Date().toISOString().slice(0, 10)
  const changeMonth = (d, e) => { e.stopPropagation(); setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + d, 1)) }

  const fmtDisplay = (v) => {
    if (!v) return null
    return fmtDisplayDate(v)
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Select date"
        onClick={() => setOpen(!open)}
        className="flex w-full h-[36px] items-center justify-between rounded-lg border border-[#2A2B35] bg-[#121317] px-3 text-[12px] text-zinc-200 transition-colors hover:border-[#383A48] cursor-pointer shadow-xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <CalendarIcon size={13} className={value ? 'text-emerald-400 shrink-0' : 'text-zinc-500 shrink-0'} />
          <span className={value ? 'truncate' : 'text-zinc-500 truncate'}>{value ? fmtDisplay(value) : placeholder}</span>
        </div>
        {value ? (
          <span
            role="button"
            aria-label="Clear date"
            onClick={(e) => { e.stopPropagation(); onChange('') }}
            className="text-zinc-500 hover:text-white cursor-pointer p-0.5 rounded hover:bg-[#22242B]"
          >
            <X size={12} />
          </span>
        ) : (
          <ChevronDown size={13} className={`text-zinc-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        )}
      </button>

      {open && (
        <div
          className="anim-scale absolute z-[140] w-[230px] rounded-xl border border-[#2B2D3A] bg-[#16171E] p-2.5 shadow-2xl"
          style={{
            ...(pos.left ? { left: 0 } : { right: 0 }),
            ...(pos.top ? { bottom: '100%', marginBottom: 6 } : { top: '100%', marginTop: 6 }),
          }}
        >
          <div className="mb-1.5 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={(e) => changeMonth(-1, e)}
              className="rounded p-0.5 text-zinc-400 hover:bg-[#22242B] hover:text-white cursor-pointer"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="text-[11px] font-semibold text-zinc-200">
              {cursor.toLocaleString('en-US', { month: 'short', year: 'numeric' })}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={(e) => changeMonth(1, e)}
              className="rounded p-0.5 text-zinc-400 hover:bg-[#22242B] hover:text-white cursor-pointer"
            >
              <ChevronRight size={13} />
            </button>
          </div>
          <div className="grid grid-cols-7 mb-0.5 text-center font-mono text-[8px] font-semibold uppercase text-zinc-500">
            {['Mo','Tu','We','Th','Fr','Sa','Su'].map(d => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-px">
            {days.map((dStr, idx) => {
              if (!dStr) return <div key={idx} className="h-6" />
              const dayNum = Number(dStr.split('-')[2])
              const isSel = dStr === value
              const isToday = dStr === todayStr
              return (
                <button
                  key={dStr} type="button"
                  onClick={() => { onChange(dStr); setOpen(false) }}
                  className={`h-6 w-full rounded text-[10px] font-medium transition-all cursor-pointer ${
                    isSel ? 'bg-white text-black font-bold shadow-sm'
                    : isToday ? 'border border-emerald-500/50 text-emerald-300 hover:bg-[#242633]'
                    : 'text-zinc-300 hover:bg-[#22242D] hover:text-white'
                  }`}
                >{dayNum}</button>
              )
            })}
          </div>
          <div className="mt-1.5 flex justify-between border-t border-[#23242B] pt-1.5">
            <button type="button" onClick={() => { onChange(todayStr); setOpen(false) }} className="text-[9px] font-semibold text-emerald-400 hover:underline cursor-pointer">Today</button>
            {value && <button type="button" aria-label="Clear date" onClick={() => { onChange(''); setOpen(false) }} className="text-[9px] font-medium text-zinc-500 hover:text-red-400 cursor-pointer">Clear</button>}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Custom Time Input (dark custom time picker) ── */
export function CustomTimeInput({ value, onChange, placeholder = 'Select time' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const pos = useAutoPosition(ref, open, 220, 260)

  useEffect(() => {
    if (!open) return
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  // Parse HH:MM (24h) to display
  const parseTime = (v) => {
    if (!v) return { hr: 9, min: 0 }
    const [h, m] = v.split(':').map(Number)
    return { hr: h || 0, min: m || 0 }
  }
  const { hr, min } = parseTime(value)

  const fmtDisplay = (v) => {
    if (!v) return null
    const { hr: h, min: m } = parseTime(v)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`
  }

  const setTime = (h, m) => {
    onChange(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
  }

  const hours = Array.from({ length: 24 }, (_, i) => i)
  const minutes = Array.from({ length: 12 }, (_, i) => i * 5)

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Select time"
        onClick={() => setOpen(!open)}
        className="flex w-full h-[36px] items-center justify-between rounded-lg border border-[#2A2B35] bg-[#121317] px-3 text-[12px] text-zinc-200 transition-colors hover:border-[#383A48] cursor-pointer shadow-xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Clock size={13} className={value ? 'text-blue-400 shrink-0' : 'text-zinc-500 shrink-0'} />
          <span className={value ? 'truncate tabular-nums' : 'text-zinc-500 truncate'}>{value ? fmtDisplay(value) : placeholder}</span>
        </div>
        <ChevronDown size={13} className={`text-zinc-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className="anim-scale absolute z-[140] w-[220px] rounded-xl border border-[#2B2D3A] bg-[#16171E] p-3 shadow-2xl"
          style={{
            ...(pos.left ? { left: 0 } : { right: 0 }),
            ...(pos.top ? { bottom: '100%', marginBottom: 6 } : { top: '100%', marginTop: 6 }),
          }}
        >
          <div className="mb-2 text-[11px] font-medium text-zinc-400">Pick a time</div>
          <div className="flex gap-2">
            {/* Hours column */}
            <div className="flex-1">
              <div className="mb-1 text-[9px] font-semibold text-zinc-500 uppercase text-center">Hour</div>
              <div className="max-h-[180px] overflow-y-auto space-y-0.5 scrollbar-thin">
                {hours.map((h) => {
                  const ampm = h >= 12 ? 'PM' : 'AM'
                  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
                  return (
                    <button
                      key={h} type="button"
                      onClick={() => setTime(h, min)}
                      className={`w-full rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                        h === hr ? 'bg-[#22242D] text-white' : 'text-zinc-400 hover:bg-[#1E1F27] hover:text-white'
                      }`}
                    >{String(h12).padStart(2,'0')} {ampm}</button>
                  )
                })}
              </div>
            </div>
            {/* Minutes column */}
            <div className="flex-1">
              <div className="mb-1 text-[9px] font-semibold text-zinc-500 uppercase text-center">Min</div>
              <div className="max-h-[180px] overflow-y-auto space-y-0.5 scrollbar-thin">
                {minutes.map((m) => (
                  <button
                    key={m} type="button"
                    onClick={() => { setTime(hr, m); setOpen(false) }}
                    className={`w-full rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                      m === min ? 'bg-[#22242D] text-white' : 'text-zinc-400 hover:bg-[#1E1F27] hover:text-white'
                    }`}
                  >:{String(m).padStart(2,'0')}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-2 border-t border-[#23242B] pt-2 flex justify-between">
            <button type="button" onClick={() => { const now = new Date(); setTime(now.getHours(), Math.floor(now.getMinutes()/5)*5); setOpen(false) }} className="text-[10px] font-semibold text-blue-400 hover:underline cursor-pointer">Now</button>
            {value && <button type="button" aria-label="Clear time" onClick={() => { onChange(''); setOpen(false) }} className="text-[10px] font-medium text-zinc-500 hover:text-red-400 cursor-pointer">Clear</button>}
          </div>
        </div>
      )}
    </div>
  )
}

export function Modal({ open, onClose, children, wide }) {
  if (!open) return null
  return (
    <div
      className="anim-fade fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/75 p-4 md:items-center"
      onClick={onClose}
    >
      <div
        className={`anim-scale w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl border border-[#2A2B35] bg-[#16171D] shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}

export function Drawer({ open, onClose, children, width = 'max-w-[380px]' }) {
  if (!open) return null

  const content = (
    <div
      className="anim-fade fixed inset-0 z-[999] flex justify-end bg-black/35"
      onClick={onClose}
    >
      <div
        className={`anim-slide-right h-full w-full ${width} border-l border-[#282935] bg-[#16171D] shadow-2xl flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body)
  }
  return content
}