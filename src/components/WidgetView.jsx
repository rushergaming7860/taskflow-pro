import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Command,
  ExternalLink,
  ListTodo,
  Minus,
  Plus,
  X,
} from 'lucide-react'
import { PRIORITY_DOT } from '../components/ui'
import useStore, { todayISO } from '../store'
import { createTask } from '../taskModel'

const widgetAPI =
  typeof window !== 'undefined' && window.widgetAPI ? window.widgetAPI : null

// Same dot-matrix icon the app sidebar uses for Habits, so the widget matches
// the rest of the UI.
function HabitsIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className="shrink-0">
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={c * 5}
            y={r * 5}
            width="3.5"
            height="3.5"
            rx="0.8"
            className="fill-current"
          />
        ))
      )}
    </svg>
  )
}

function useWidgetPrefs() {
  const [prefs, setPrefs] = useState({
    chip: false,
    dockSide: 'right',
    openOnStartup: true,
  })

  useEffect(() => {
    if (!widgetAPI) return
    widgetAPI.getPrefs().then((p) => p && setPrefs((cur) => ({ ...cur, ...p })))
    const off = widgetAPI.onPrefsChanged((p) => setPrefs((cur) => ({ ...cur, ...p })))
    return off
  }, [])

  return [prefs, setPrefs]
}

function toLocalISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`
}

function shiftDate(dateStr, days) {
  const [y, m, d] = (dateStr || todayISO()).split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + days)
  return toLocalISO(dt)
}

function DateStrip({ value, onChange, compact = false }) {
  const [openMonth, setOpenMonth] = useState(false)
  const [cursor, setCursor] = useState(() => {
    const [y, m] = (value || todayISO()).split('-').map(Number)
    return new Date(y, (m || 1) - 1, 1)
  })

  const today = todayISO()
  // 6 date numbers + the calendar icon = 7 equal slots. Today sits at slot 4
  // (index 3), the exact middle, no matter which date is selected.
  const days = []
  for (let i = -3; i <= 2; i++) days.push(shiftDate(today, i))
  const selectedOutsideStrip = Boolean(value) && !days.includes(value)

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const first = new Date(year, month, 1)
  const startOffset = (first.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(toLocalISO(new Date(year, month, d)))

  const monthLabel = cursor.toLocaleString('en-US', { month: 'short', year: 'numeric' })

  return (
    <div className={compact ? 'mb-2.5' : 'mb-3'}>
      <div className="flex items-center gap-1.5">
        {days.map((dStr) => {
          const dayNum = Number(dStr.split('-')[2])
          const selected = dStr === value
          const isToday = dStr === today
          return (
            <button
              key={dStr}
              type="button"
              onClick={() => {
                onChange(dStr)
                setOpenMonth(false)
              }}
              className={`flex h-8 min-w-0 flex-1 items-center justify-center rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                selected
                  ? 'bg-white text-black font-semibold shadow-sm'
                  : isToday
                  ? 'border border-emerald-500/40 text-emerald-300 hover:bg-[#22242B]'
                  : 'text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200'
              }`}
              title={dStr}
              aria-label={`Select ${dStr}`}
            >
              {dayNum}
            </button>
          )
        })}
        <button
          type="button"
          onClick={() => {
            const [y, m] = (value || today).split('-').map(Number)
            setCursor(new Date(y, (m || 1) - 1, 1))
            setOpenMonth((v) => !v)
          }}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
            openMonth
              ? 'bg-[#22242B] text-white'
              : selectedOutsideStrip
              ? 'border border-emerald-500/50 text-emerald-300 hover:bg-[#22242B]'
              : 'text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200'
          }`}
          title={selectedOutsideStrip ? `Selected ${value} — Open calendar` : 'Open calendar'}
          aria-label="Open calendar"
        >
          <CalendarDays size={15} />
        </button>
      </div>

      {openMonth && (
        <div
          className={`rounded-xl border border-[#2B2D3A] bg-[#16171E] ${
            compact ? 'mt-2 p-2' : 'mt-3 p-3'
          }`}
        >
          <div className={`flex items-center justify-between ${compact ? 'mb-1.5' : 'mb-2.5'}`}>
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              className="rounded p-1 text-zinc-400 hover:bg-[#22242B] hover:text-white cursor-pointer"
              title="Previous month"
              aria-label="Previous month"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-[11px] font-semibold text-zinc-200">{monthLabel}</span>
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              className="rounded p-1 text-zinc-400 hover:bg-[#22242B] hover:text-white cursor-pointer"
              title="Next month"
              aria-label="Next month"
            >
              <ChevronRight size={14} />
            </button>
          </div>
          <div
            className={`grid grid-cols-7 text-center font-mono text-[9px] font-semibold uppercase text-zinc-500 ${
              compact ? 'mb-1' : 'mb-1.5'
            }`}
          >
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className={`grid grid-cols-7 ${compact ? 'gap-x-1 gap-y-0.5' : 'gap-1.5'}`}>
            {cells.map((dStr, idx) => {
              if (!dStr) return <div key={`e-${idx}`} className={compact ? 'h-6' : 'h-7'} />
              const dayNum = Number(dStr.split('-')[2])
              const selected = dStr === value
              const isToday = dStr === today
              return (
                <button
                  key={dStr}
                  type="button"
                  onClick={() => {
                    onChange(dStr)
                    setOpenMonth(false)
                  }}
                  className={`flex w-full items-center justify-center rounded text-[10px] font-medium transition-colors cursor-pointer ${
                    compact ? 'h-6' : 'h-7'
                  } ${
                    selected
                      ? 'bg-white text-black font-bold'
                      : isToday
                      ? 'border border-emerald-500/50 text-emerald-300 hover:bg-[#242633]'
                      : 'text-zinc-300 hover:bg-[#22242D] hover:text-white'
                  }`}
                  title={dStr}
                >
                  {dayNum}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function SectionHeader({ label, open, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center gap-2 px-1 pb-1 pt-2.5 text-left cursor-pointer"
    >
      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
        {label}
      </span>
      <span className="h-px flex-1 bg-[#24252D]" />
      {open ? (
        <ChevronDown size={13} className="shrink-0 text-zinc-500" />
      ) : (
        <ChevronRight size={13} className="shrink-0 text-zinc-500" />
      )}
    </button>
  )
}

function TaskSection({ label, tasks, onToggle }) {
  const [open, setOpen] = useState(true)

  return (
    <div>
      <SectionHeader label={label} open={open} onToggle={() => setOpen((v) => !v)} />

      {open &&
        (tasks.length === 0 ? (
          <div className="px-2 py-1.5 text-[10.5px] text-zinc-600">No tasks</div>
        ) : (
          <div>
            {tasks.map((task) => (
              <div
                key={task.id}
                className="group flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors hover:bg-[#22242B]"
              >
                <button
                  type="button"
                  onClick={() => onToggle(task)}
                  className="shrink-0 text-zinc-500 hover:text-emerald-400 cursor-pointer"
                  title={task.status === 'done' ? 'Reopen' : 'Mark done'}
                  aria-label={task.status === 'done' ? 'Reopen task' : 'Mark task done'}
                >
                  {task.status === 'done' ? (
                    <CheckCircle2 size={13} className="text-emerald-400" />
                  ) : (
                    <Circle size={13} />
                  )}
                </button>
                <span
                  className={`min-w-0 flex-1 truncate text-[11.5px] ${
                    task.status === 'done' ? 'text-zinc-500 line-through' : 'text-zinc-200'
                  }`}
                  title={task.title}
                >
                  {task.title}
                </span>
                <span
                  className="shrink-0 size-2 rounded-full"
                  style={{ background: PRIORITY_DOT[task.priority] || PRIORITY_DOT.low }}
                  title={`Priority: ${task.priority || 'low'}`}
                />
              </div>
            ))}
          </div>
        ))}
    </div>
  )
}

export default function WidgetView() {
  const tasks = useStore((s) => s.tasks)
  const habits = useStore((s) => s.habits)
  const moveTask = useStore((s) => s.moveTask)
  const addTask = useStore((s) => s.addTask)
  const addHabit = useStore((s) => s.addHabit)
  const updateHabit = useStore((s) => s.updateHabit)

  const [prefs] = useWidgetPrefs()
  const [pane, setPane] = useState('tasks') // tasks | habits
  const [adding, setAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [addingHabit, setAddingHabit] = useState(false)
  const [newHabit, setNewHabit] = useState('')
  const [habitsOpen, setHabitsOpen] = useState(true)
  const [selectedDate, setSelectedDate] = useState(() => todayISO())
  const [mode, setMode] = useState('expanded') // 'expanded' | 'chip'
  const [layout, setLayout] = useState(null) // { stage, content, chip }
  const [animating, setAnimating] = useState(false)
  const animRef = useRef(null)
  const shellRef = useRef(null)
  const expandingRef = useRef(false)
  const chipDragRef = useRef({ moved: false })

  useEffect(() => {
    if (!widgetAPI) return
    let alive = true
    widgetAPI.getLayout().then((l) => {
      if (alive && l) setLayout(l)
    })
    const off = widgetAPI.onLayoutChanged((l) => {
      if (alive && l) setLayout(l)
    })
    return () => {
      alive = false
      off?.()
    }
  }, [])

  const side = prefs.dockSide === 'left' ? 'left' : 'right'

  // Screen layout of the transparent stage, the card and the edge box, all
  // translated into window coordinates.
  const content = layout?.content ?? { x: 0, y: 0, width: 380, height: 560 }
  const stage = layout?.stage ?? content
  const chipPos = layout?.chip ?? { x: 0, y: 0, width: 56, height: 56 }
  const ox = content.x - stage.x
  const oy = content.y - stage.y
  const cx = chipPos.x - stage.x
  const cy = chipPos.y - stage.y
  const chipSize = 56

  // Flatten the corners that touch a screen edge, so the box always looks
  // attached to that edge no matter where it was dragged.
  const chipEdges =
    layout?.chipEdges ?? {
      left: side === 'left',
      right: side === 'right',
      top: false,
      bottom: false,
    }
  const chipCorner =
    chipEdges.left && chipEdges.top
      ? 'rounded-br-lg'
      : chipEdges.left && chipEdges.bottom
        ? 'rounded-tr-lg'
        : chipEdges.right && chipEdges.top
          ? 'rounded-bl-lg'
          : chipEdges.right && chipEdges.bottom
            ? 'rounded-tl-lg'
            : chipEdges.left
              ? 'rounded-r-lg'
              : chipEdges.right
                ? 'rounded-l-lg'
                : chipEdges.top
                  ? 'rounded-b-lg'
                  : chipEdges.bottom
                    ? 'rounded-t-lg'
                    : 'rounded-lg'
  const chipBorderStyle = {
    borderStyle: 'solid',
    borderColor: '#24252D',
    borderLeftWidth: chipEdges.left ? 0 : 1,
    borderRightWidth: chipEdges.right ? 0 : 1,
    borderTopWidth: chipEdges.top ? 0 : 1,
    borderBottomWidth: chipEdges.bottom ? 0 : 1,
  }

  const today = todayISO()
  const tomorrow = shiftDate(today, 1)

  // Today shows everything still pending that is due today or earlier. Overdue
  // work stays visible (sorted oldest first) instead of silently dropping out of
  // the slim widget. Picking another date shows that date's tasks instead.
  const dayTasks = useMemo(
    () =>
      tasks
        .filter((t) => {
          if (t.status === 'done') return false
          const day = t.scheduleDate || t.deadline
          if (!day) return false
          return selectedDate === today ? day <= today : day === selectedDate
        })
        .sort((a, b) => {
          const da = a.scheduleDate || a.deadline || ''
          const db = b.scheduleDate || b.deadline || ''
          if (da !== db) return da.localeCompare(db)
          return (a.time || '99:99').localeCompare(b.time || '99:99')
        }),
    [tasks, today, selectedDate]
  )

  const tomorrowTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'done' && (t.scheduleDate || t.deadline) === tomorrow)
        .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')),
    [tasks, tomorrow]
  )

  const completedTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status === 'done')
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 10),
    [tasks]
  )

  // Habit tracking for the selected date. Anything still pending stays above
  // the habits that are already complete.
  const habitSnapshot = useMemo(() => {
    const list = habits.map((h) => {
      const rec = h.records?.[selectedDate] || {}
      const done = Object.keys(rec).length
      const total = h.subTasks?.length || 1
      return { ...h, done, total, complete: done >= total && done > 0 }
    })
    return list.sort((a, b) => Number(a.complete) - Number(b.complete))
  }, [habits, selectedDate])

  const handleToggleTask = (task) => {
    moveTask(task.id, task.status === 'done' ? 'todo' : 'done')
  }

  const handleToggleHabit = (habit) => {
    const rec = habit.records?.[selectedDate] || {}
    const updated = { ...rec }
    if (updated.main) {
      delete updated.main
    } else {
      const now = new Date()
      updated.main = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`
    }
    const records = { ...habit.records, [selectedDate]: updated }
    const completions =
      Object.keys(updated).length > 0
        ? [...new Set([...(habit.completions || []), selectedDate])]
        : (habit.completions || []).filter((d) => d !== selectedDate)
    updateHabit(habit.id, { records, completions })
  }

  // The shrink/expand is a pure CSS transform inside a window that never
  // changes size, so it stays smooth at the refresh rate (no native window
  // resizing in the middle of the motion).
  const minimizeToBox = () => {
    if (mode === 'chip' || animating) return
    const el = shellRef.current
    if (!el) {
      setMode('chip')
      widgetAPI?.setChip(true)
      widgetAPI?.setMode('chip')
      return
    }
    const sx = chipSize / content.width
    const sy = chipSize / content.height
    const tx = cx - ox
    const ty = cy - oy

    widgetAPI?.setMode('animating')
    setAnimating(true)
    el.style.transformOrigin = 'top left'
    const anim = el.animate(
      [
        { transform: 'translate(0px, 0px) scale(1, 1)' },
        { transform: `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})` },
      ],
      { duration: 200, easing: 'cubic-bezier(0.33, 1, 0.68, 1)', fill: 'both' }
    )
    animRef.current = anim
    anim.onfinish = () => {
      animRef.current = null
      el.style.transformOrigin = ''
      setAnimating(false)
      setMode('chip')
      widgetAPI?.setChip(true)
      widgetAPI?.setMode('chip')
    }
  }

  const expandFromBox = () => {
    if (mode !== 'chip') return
    expandingRef.current = true
    widgetAPI?.setMode('animating')
    widgetAPI?.setChip(false)
    setMode('expanded')
  }

  // When the card is mounted from the chip, start it at the box position and
  // grow it out. Runs before paint, so the first visible frame matches the box.
  useLayoutEffect(() => {
    if (mode !== 'expanded' || !expandingRef.current) return
    const el = shellRef.current
    if (!el) return
    expandingRef.current = false

    const sx = chipSize / content.width
    const sy = chipSize / content.height
    const tx = cx - ox
    const ty = cy - oy

    el.style.transformOrigin = 'top left'
    setAnimating(true)
    const anim = el.animate(
      [
        { transform: `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})` },
        { transform: 'translate(0px, 0px) scale(1, 1)' },
      ],
      { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' }
    )
    animRef.current = anim
    anim.onfinish = () => {
      animRef.current = null
      el.style.transformOrigin = ''
      setAnimating(false)
      widgetAPI?.setMode('expanded')
    }
  }, [mode, content.width, content.height, cx, cy, ox, oy])

  // Keep the native window clipped to whatever is actually on screen, so the
  // invisible part of the stage never paints pixels or blocks clicks. While an
  // animation is in flight the window must stay fully drawable (the chip sits
  // partly outside the card), so the ref is the guard, not just the state.
  useEffect(() => {
    if (!layout || animRef.current) return
    widgetAPI?.setMode(mode === 'chip' ? 'chip' : 'expanded')
  }, [layout, mode, animating])

  // Resize by dragging an edge or corner. The cursor only turns into a resize
  // arrow when the pointer is over the thin edge zones, so there is no
  // permanent handle cluttering the widget.
  const startEdgeResize = (edge) => (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    const startScreenX = e.screenX
    const startScreenY = e.screenY

    widgetAPI?.getLayout().then((l) => {
      if (!l?.content) return
      const start = l.content
      let frame = 0
      let latest = null

      const flush = () => {
        frame = 0
        if (latest) widgetAPI?.resize(latest)
      }

      const onMove = (ev) => {
        const dx = ev.screenX - startScreenX
        const dy = ev.screenY - startScreenY
        let { x, y, width, height } = start

        if (edge.includes('e')) width = start.width + dx
        if (edge.includes('s')) height = start.height + dy
        if (edge.includes('w')) {
          width = start.width - dx
          x = start.x + dx
        }
        if (edge.includes('n')) {
          height = start.height - dy
          y = start.y + dy
        }

        // Keep the dragged edge from collapsing past the minimum size.
        if (width < 300) {
          if (edge.includes('w')) x -= 300 - width
          width = 300
        }
        if (height < 360) {
          if (edge.includes('n')) y -= 360 - height
          height = 360
        }

        latest = {
          x: Math.round(x),
          y: Math.round(y),
          width: Math.round(width),
          height: Math.round(height),
        }
        if (!frame) frame = requestAnimationFrame(flush)
      }

      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        if (frame) cancelAnimationFrame(frame)
        if (latest) widgetAPI?.resize(latest)
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
    })
  }

  // Drag the minimized box anywhere on screen. The whole stage window follows
  // the pointer; on release the main process records the spot and re-anchors.
  const startChipDrag = (e) => {
    if (e.button !== 0 || !widgetAPI) return
    chipDragRef.current.moved = false
    const startX = e.screenX
    const startY = e.screenY
    const startStageX = stage.x
    const startStageY = stage.y
    const el = e.currentTarget
    let moved = false
    let frame = 0
    let latest = null

    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      // Pointer capture is a nicety; the window listeners still work.
    }

    const onMove = (ev) => {
      const dx = ev.screenX - startX
      const dy = ev.screenY - startY
      if (!moved && Math.hypot(dx, dy) < 4) return
      if (!moved) widgetAPI.beginChipDrag()
      moved = true
      latest = { x: Math.round(startStageX + dx), y: Math.round(startStageY + dy) }
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0
          if (latest) widgetAPI.moveStage(latest)
        })
      }
    }

    const onUp = () => {
      try {
        if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId)
      } catch {
        // Ignore: the pointer may already be gone.
      }
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      if (frame) cancelAnimationFrame(frame)
      if (moved) {
        chipDragRef.current.moved = true
        if (latest) widgetAPI.moveStage(latest)
        widgetAPI.endChipDrag()
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  const handleQuickAdd = () => {
    const title = newTitle.trim()
    if (!title) return
    addTask(
      createTask({
        title,
        status: 'todo',
        priority: 'medium',
        scheduleDate: selectedDate,
        deadline: selectedDate,
        time: '',
        project: 'Personal',
        notes: '',
        recurrence: 'none',
      })
    )
    setNewTitle('')
    setAdding(false)
  }

  const handleQuickAddHabit = () => {
    const name = newHabit.trim()
    if (!name) return
    addHabit({
      id: `habit-${Date.now()}`,
      name,
      priority: 'medium',
      repeat: 'daily',
      subTasks: [],
      records: {},
      completions: [],
      createdAt: Date.now(),
    })
    setNewHabit('')
    setAddingHabit(false)
  }

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{ visibility: layout ? 'visible' : 'hidden' }}
    >
      {mode === 'chip' ? (
        <button
          type="button"
          onClick={() => {
            if (chipDragRef.current.moved) {
              chipDragRef.current.moved = false
              return
            }
            expandFromBox()
          }}
          onPointerDown={startChipDrag}
          title="Click to open, drag to move"
          aria-label="Open TaskFlow widget"
          style={{
            position: 'absolute',
            left: cx,
            top: cy,
            width: chipSize,
            height: chipSize,
            ...chipBorderStyle,
          }}
          className={`flex select-none touch-none items-center justify-center bg-[#18191E] text-zinc-100 shadow-2xl transition-colors hover:bg-[#22242B] cursor-grab active:cursor-grabbing ${chipCorner}`}
        >
          <Command size={24} className="text-zinc-100" strokeWidth={2.2} />
        </button>
      ) : (
      <div
        ref={shellRef}
        style={{
          position: 'absolute',
          left: ox,
          top: oy,
          width: content.width,
          height: content.height,
        }}
        className="widget-shell flex flex-col overflow-hidden rounded-2xl border border-[#24252D] bg-[#18191E] text-zinc-100 shadow-2xl"
      >
      {/* Header: Tasks / Habits on the left, controls on the right */}
      <div className="app-drag-region relative flex h-10 shrink-0 items-center justify-between border-b border-[#24252D] bg-[#18191E] px-2">
        <div className="app-no-drag flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPane('tasks')}
            title="Tasks"
            aria-label="Show tasks"
            className={`flex size-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
              pane === 'tasks' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <ListTodo size={16} />
          </button>
          <button
            type="button"
            onClick={() => setPane('habits')}
            title="Habits"
            aria-label="Show habits"
            className={`flex size-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
              pane === 'habits' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <HabitsIcon size={16} />
          </button>
        </div>

        <div className="app-no-drag flex items-center gap-1">
          <button
            type="button"
            onClick={() => widgetAPI?.openMainApp()}
            title="Open TaskFlow app"
            aria-label="Open TaskFlow app"
            className="flex size-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:text-zinc-100 cursor-pointer"
          >
            <ExternalLink size={15} />
          </button>
          <button
            type="button"
            onClick={minimizeToBox}
            title="Minimize to box"
            aria-label="Minimize to box"
            className="flex size-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:text-zinc-100 cursor-pointer"
          >
            <Minus size={14} strokeWidth={2} />
          </button>
        </div>
      </div>

      {pane === 'tasks' ? (
        <div className="flex-1 overflow-y-auto px-1.5 pb-3 pt-2 no-scrollbar">
          <DateStrip
            value={selectedDate}
            onChange={setSelectedDate}
            compact={content.height < 430}
          />

          {/* Quick add — a plain line, no hover box */}
          <div className="border-b border-[#24252D] px-1 py-1.5">
            {adding ? (
              <div className="flex items-center gap-1.5 rounded-md bg-[#141519] px-1.5 py-1">
                <Plus size={12} className="shrink-0 text-zinc-500" />
                <input
                  autoFocus
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleQuickAdd()
                    if (e.key === 'Escape') {
                      setAdding(false)
                      setNewTitle('')
                    }
                  }}
                  placeholder="New task title..."
                  className="w-full bg-transparent text-[11.5px] text-zinc-200 placeholder:text-zinc-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setAdding(false)
                    setNewTitle('')
                  }}
                  className="shrink-0 rounded-md p-0.5 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                  aria-label="Cancel"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="flex w-full items-center gap-1.5 text-left text-[11px] text-zinc-400 transition-colors hover:text-zinc-200 cursor-pointer"
              >
                <Plus size={13} className="shrink-0" />
                <span>Add task for today</span>
              </button>
            )}
          </div>

          <TaskSection label="Today" tasks={dayTasks} onToggle={handleToggleTask} />
          <TaskSection label="Tomorrow" tasks={tomorrowTasks} onToggle={handleToggleTask} />
          <TaskSection label="Completed" tasks={completedTasks} onToggle={handleToggleTask} />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-1.5 pb-3 pt-2 no-scrollbar">
          <DateStrip
            value={selectedDate}
            onChange={setSelectedDate}
            compact={content.height < 430}
          />

          {/* Quick add habit — a plain line, no hover box */}
          <div className="border-b border-[#24252D] px-1 py-1.5">
            {addingHabit ? (
              <div className="flex items-center gap-1.5 rounded-md bg-[#141519] px-1.5 py-1">
                <Plus size={12} className="shrink-0 text-zinc-500" />
                <input
                  autoFocus
                  value={newHabit}
                  onChange={(e) => setNewHabit(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleQuickAddHabit()
                    if (e.key === 'Escape') {
                      setAddingHabit(false)
                      setNewHabit('')
                    }
                  }}
                  placeholder="New habit name..."
                  className="w-full bg-transparent text-[11.5px] text-zinc-200 placeholder:text-zinc-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setAddingHabit(false)
                    setNewHabit('')
                  }}
                  className="shrink-0 rounded-md p-0.5 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                  aria-label="Cancel"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddingHabit(true)}
                className="flex w-full items-center gap-1.5 text-left text-[11px] text-zinc-400 transition-colors hover:text-zinc-200 cursor-pointer"
              >
                <Plus size={13} className="shrink-0" />
                <span>Add habit</span>
              </button>
            )}
          </div>

          <SectionHeader
            label="Habits"
            open={habitsOpen}
            onToggle={() => setHabitsOpen((v) => !v)}
          />

          {habitsOpen &&
            (habitSnapshot.length === 0 ? (
              <div className="px-2 py-1.5 text-[10.5px] text-zinc-600">No habits yet</div>
            ) : (
              habitSnapshot.map((habit) => (
                <div
                  key={habit.id}
                  className="group flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-[#22242B]"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleHabit(habit)}
                    className="shrink-0 text-zinc-500 hover:text-emerald-400 cursor-pointer"
                    title={habit.complete ? 'Reopen' : 'Mark done'}
                    aria-label={habit.complete ? 'Reopen habit' : 'Mark habit done'}
                  >
                    {habit.complete ? (
                      <CheckCircle2 size={13} className="text-emerald-400" />
                    ) : (
                      <Circle size={13} />
                    )}
                  </button>
                  <span className="min-w-0 flex-1 truncate text-[11.5px] text-zinc-200">
                    {habit.name}
                  </span>
                  <span className="shrink-0 font-mono text-[9px] text-zinc-500">
                    {habit.done}/{habit.total}
                  </span>
                </div>
              ))
            ))}
        </div>
      )}

        {/* Edge resize zones: invisible. Only the mouse cursor changes, so the
            widget never shows a highlight line or handle. */}
        <div
          onPointerDown={startEdgeResize('n')}
          className="absolute inset-x-2 top-0 z-30 h-1.5 cursor-ns-resize"
        />
        <div
          onPointerDown={startEdgeResize('s')}
          className="absolute inset-x-2 bottom-0 z-30 h-1.5 cursor-ns-resize"
        />
        <div
          onPointerDown={startEdgeResize('w')}
          className="absolute inset-y-2 left-0 z-30 w-1.5 cursor-ew-resize"
        />
        <div
          onPointerDown={startEdgeResize('e')}
          className="absolute inset-y-2 right-0 z-30 w-1.5 cursor-ew-resize"
        />
        <div
          onPointerDown={startEdgeResize('nw')}
          className="absolute left-0 top-0 z-40 size-2.5 cursor-nwse-resize"
        />
        <div
          onPointerDown={startEdgeResize('ne')}
          className="absolute right-0 top-0 z-40 size-2.5 cursor-nesw-resize"
        />
        <div
          onPointerDown={startEdgeResize('sw')}
          className="absolute bottom-0 left-0 z-40 size-2.5 cursor-nesw-resize"
        />
        <div
          onPointerDown={startEdgeResize('se')}
          className="absolute bottom-0 right-0 z-40 size-2.5 cursor-nwse-resize"
        />
      </div>
      )}

    </div>
  )
}
