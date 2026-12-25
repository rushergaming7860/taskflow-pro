import { useState, useRef, useEffect, useMemo } from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react'
import useStore, { todayISO } from '../store'
import { fmtDisplayDate } from './ui'

export default function CustomDatePicker({ value, onChange, placeholder = 'Pick Date' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  const tasks = useStore((s) => s.tasks)
  const habits = useStore((s) => s.habits)
  const projects = useStore((s) => s.projects)

  // Current month & year viewed in the picker
  const [pickerCursor, setPickerCursor] = useState(() => {
    if (value) {
      const [y, m] = value.split('-').map(Number)
      return new Date(y, m - 1, 1)
    }
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })

  const handleToggle = () => {
    if (!open && value) {
      const [y, m] = value.split('-').map(Number)
      setPickerCursor(new Date(y, m - 1, 1))
    }
    setOpen(!open)
  }

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  // Calculate days for the calendar matrix
  const days = useMemo(() => {
    const year = pickerCursor.getFullYear()
    const month = pickerCursor.getMonth()
    const first = new Date(year, month, 1)
    const startOffset = (first.getDay() + 6) % 7 // Monday start
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells = []
    for (let i = 0; i < startOffset; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(
        `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      )
    }
    return cells
  }, [pickerCursor])

  // Compute activity dots mapping across Tasks, Habits, and Projects
  const activityMap = useMemo(() => {
    const map = {}
    const add = (dateStr, type) => {
      if (!dateStr) return
      if (!map[dateStr]) {
        map[dateStr] = {
          hasDone: false,
          hasProgress: false,
          hasReview: false,
          hasTodo: false,
          count: 0,
        }
      }
      if (type === 'done') map[dateStr].hasDone = true
      else if (type === 'in_progress') map[dateStr].hasProgress = true
      else if (type === 'in_review') map[dateStr].hasReview = true
      else if (type === 'todo') map[dateStr].hasTodo = true
      map[dateStr].count++
    }

    // 1. Tasks
    tasks.forEach((t) => {
      const d = t.scheduleDate || t.deadline
      if (d) add(d, t.status)
    })

    // 2. Habits (Completions & logs)
    habits.forEach((h) => {
      Object.keys(h.records || {}).forEach((d) => {
        if (Object.keys(h.records[d]).length > 0) add(d, 'done')
      })
      ;(h.completions || []).forEach((d) => add(d, 'done'))
    })

    // 3. Projects (Steps with deadlines or start dates)
    projects.forEach((p) => {
      ;(p.steps || []).forEach((s) => {
        if (s.deadline) add(s.deadline, s.completed ? 'done' : 'in_progress')
        if (s.startDate) add(s.startDate, s.completed ? 'done' : 'in_progress')
      })
    })

    return map
  }, [tasks, habits, projects])

  const changeMonth = (delta, e) => {
    e.stopPropagation()
    setPickerCursor(new Date(pickerCursor.getFullYear(), pickerCursor.getMonth() + delta, 1))
  }

  const handleSelect = (dateStr) => {
    onChange(dateStr)
    setOpen(false)
  }

  const handleClear = (e) => {
    e.stopPropagation()
    onChange('')
  }

  const todayStr = todayISO()

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={handleToggle}
        className={`flex h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
          value
            ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
            : 'border-[#2A2B35] bg-[#141519] text-zinc-300 hover:text-white hover:bg-[#202127]'
        }`}
        title="Click to open calendar with activity dots"
      >
        <CalendarIcon
          size={13}
          className={value ? 'text-emerald-400' : 'text-zinc-400'}
        />
        <span>{value ? fmtDisplayDate(value) : (placeholder ? fmtDisplayDate(placeholder) : 'Pick Date')}</span>
        {value && (
          <span
            onClick={handleClear}
            className="ml-0.5 rounded p-0.5 text-zinc-400 hover:text-white hover:bg-[#22242B] cursor-pointer"
            title="Clear date"
            aria-label="Clear date"
          >
            <X size={11} />
          </span>
        )}
      </button>

      {open && (
        <div className="anim-scale absolute right-0 top-full mt-1.5 z-[90] w-68 rounded-xl border border-[#2B2D3A] bg-[#16171E] p-3 shadow-2xl">
          {/* Header */}
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={(e) => changeMonth(-1, e)}
              className="rounded p-1 text-zinc-400 hover:bg-[#22242B] hover:text-white cursor-pointer"
              title="Previous month"
              aria-label="Previous month"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-[12px] font-semibold text-zinc-200">
              {pickerCursor.toLocaleString('en-US', { month: 'short', year: 'numeric' })}
            </span>
            <button
              type="button"
              onClick={(e) => changeMonth(1, e)}
              className="rounded p-1 text-zinc-400 hover:bg-[#22242B] hover:text-white cursor-pointer"
              title="Next month"
              aria-label="Next month"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-1 text-center font-mono text-[9px] font-semibold uppercase text-zinc-500">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          {/* Days Grid with Activity Indicator Dots */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((dStr, idx) => {
              if (!dStr) return <div key={idx} className="h-7" />
              const dayNum = Number(dStr.split('-')[2])
              const isSelected = dStr === value
              const isToday = dStr === todayStr
              const act = activityMap[dStr]

              return (
                <button
                  key={dStr}
                  type="button"
                  onClick={() => handleSelect(dStr)}
                  title={
                    act
                      ? `${dStr} · ${act.count} activity item(s) logged`
                      : dStr
                  }
                  className={`relative flex flex-col h-7 w-full items-center justify-center rounded text-[11px] font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white text-black font-bold shadow-sm'
                      : isToday
                      ? 'border border-emerald-500/50 text-emerald-300 hover:bg-[#242633]'
                      : 'text-zinc-300 hover:bg-[#22242D] hover:text-white'
                  }`}
                >
                  <span className="leading-none">{dayNum}</span>

                  {/* Activity Indicator Dots */}
                  {act && (
                    <div className="mt-0.5 flex items-center justify-center gap-0.5">
                      {act.hasDone && (
                        <span
                          className="size-1 rounded-full shrink-0"
                          style={{ background: isSelected ? '#000000' : '#34D399' }}
                          title="Done / Habits completed"
                        />
                      )}
                      {act.hasProgress && (
                        <span
                          className="size-1 rounded-full shrink-0"
                          style={{ background: isSelected ? '#000000' : '#FB923C' }}
                          title="In Progress"
                        />
                      )}
                      {act.hasReview && (
                        <span
                          className="size-1 rounded-full shrink-0"
                          style={{ background: isSelected ? '#000000' : '#A78BFA' }}
                          title="In Review"
                        />
                      )}
                      {!act.hasDone && !act.hasProgress && !act.hasReview && act.hasTodo && (
                        <span
                          className="size-1 rounded-full shrink-0"
                          style={{ background: isSelected ? '#000000' : '#38BDF8' }}
                          title="Scheduled / To Do"
                        />
                      )}
                    </div>
                  )}
                </button>
              )
            })}
          </div>

          {/* Activity Dot Legend */}
          <div className="mt-2.5 flex items-center justify-between border-t border-[#23242B] pt-2 text-[9px] text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-emerald-400" /> Done
              </span>
              <span className="flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-orange-400" /> Progress
              </span>
              <span className="flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-purple-400" /> Review
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSelect(todayStr)}
              className="font-semibold text-emerald-400 hover:underline cursor-pointer"
              aria-label="Today"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
