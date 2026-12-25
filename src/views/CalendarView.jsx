import { useState, useMemo, useRef, useEffect } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Calendar as CalendarIcon,
  Clock,
  Flame,
} from 'lucide-react'
import useStore, { WEEKDAY_LABELS, priorityInfo } from '../store'
import CustomDatePicker from '../components/CustomDatePicker'
import TaskModal from '../components/TaskModal'
import { Drawer, CustomSelect, CustomTimeInput } from '../components/ui'

function pad(n) {
  return String(n).padStart(2, '0')
}

export default function CalendarView() {
  const tasks = useStore((s) => s.tasks)
  const habits = useStore((s) => s.habits)
  const projects = useStore((s) => s.projects)
  const addTask = useStore((s) => s.addTask)
  const [view, setView] = useState('month') // 'month' | 'week'
  const [timelineFilter, setTimelineFilter] = useState('all') // 'all' | 'today' | 'week' | 'scheduled'

  // Selected task to inspect / edit in full TaskModal
  const [inspectTask, setInspectTask] = useState(null)

  // Day Agenda modal state
  const [agendaDate, setAgendaDate] = useState(null)

  // Week view scroll ref for daytime focus (8:00 AM)
  const weekScrollRef = useRef(null)

  useEffect(() => {
    if (view === 'week' && weekScrollRef.current) {
      weekScrollRef.current.scrollTop = 420
    }
  }, [view])

  // Month navigation cursor
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  // Week navigation cursor (Monday of the active week)
  const [weekCursor, setWeekCursor] = useState(() => {
    const today = new Date()
    const day = (today.getDay() + 6) % 7
    const monday = new Date(today)
    monday.setDate(today.getDate() - day)
    return monday
  })

  // Date picker jump state
  const [selectedJumpDate, setSelectedJumpDate] = useState('')

  // Add Task Modal State
  const [addModal, setAddModal] = useState(null)
  const [addForm, setAddForm] = useState({ title: '', time: '09:00', priority: 'medium' })

  const today = new Date()
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`

  // Month Days calculation
  const monthDays = useMemo(() => {
    const year = monthCursor.getFullYear()
    const month = monthCursor.getMonth()
    const first = new Date(year, month, 1)
    const startOffset = (first.getDay() + 6) % 7 // Monday start
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells = []
    for (let i = 0; i < startOffset; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${year}-${pad(month + 1)}-${pad(d)}`)
    }
    return cells
  }, [monthCursor])

  // Week Days calculation (7 days of the active week)
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekCursor)
      d.setDate(weekCursor.getDate() + i)
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    })
  }, [weekCursor])

  // Formatted label for active week range (e.g. "Aug 31 – Sep 6, 2026")
  const weekRangeLabel = useMemo(() => {
    if (weekDays.length < 7) return ''
    const start = new Date(weekDays[0])
    const end = new Date(weekDays[6])
    const startStr = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    const endStr = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    return `${startStr} – ${endStr}`
  }, [weekDays])

  // Map tasks by date
  const tasksByDate = useMemo(() => {
    const map = {}
    tasks.forEach((t) => {
      const targetDate = t.scheduleDate || t.deadline
      if (targetDate) {
        if (!map[targetDate]) map[targetDate] = []
        map[targetDate].push(t)
      }
    })
    return map
  }, [tasks])

  // Map completed habits by date
  const habitsByDate = useMemo(() => {
    const map = {}
    habits.forEach((h) => {
      Object.entries(h.records || {}).forEach(([date, dayRec]) => {
        const completedCount = Object.keys(dayRec).length
        if (completedCount > 0) {
          if (!map[date]) map[date] = []
          map[date].push({ habitName: h.name, completedCount })
        }
      })
    })
    return map
  }, [habits])

  // Map project steps by date
  const projectStepsByDate = useMemo(() => {
    const map = {}
    projects.forEach((p) => {
      ;(p.steps || []).forEach((s) => {
        const d = s.deadline || s.startDate
        if (d) {
          if (!map[d]) map[d] = []
          map[d].push({ projectName: p.name, stepName: s.name, completed: s.completed })
        }
      })
    })
    return map
  }, [projects])

  // Navigation handlers
  const changeMonth = (dir) => {
    setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + dir, 1))
  }

  const changeWeek = (dir) => {
    setWeekCursor((prev) => {
      const next = new Date(prev)
      next.setDate(next.getDate() + dir * 7)
      return next
    })
  }

  // Jump to Today
  const goToToday = () => {
    const now = new Date()
    setMonthCursor(new Date(now.getFullYear(), now.getMonth(), 1))
    const day = (now.getDay() + 6) % 7
    const mon = new Date(now)
    mon.setDate(now.getDate() - day)
    setWeekCursor(mon)
    setSelectedJumpDate('')
  }

  // Jump to any specific date selected in the datepicker
  const handleJumpToDate = (targetDateStr) => {
    if (!targetDateStr) return
    setSelectedJumpDate(targetDateStr)
    const [y, m, d] = targetDateStr.split('-').map(Number)
    const target = new Date(y, m - 1, d)
    setMonthCursor(new Date(y, m - 1, 1))
    const day = (target.getDay() + 6) % 7
    const mon = new Date(target)
    mon.setDate(target.getDate() - day)
    setWeekCursor(mon)
  }

  const openAdd = (date, defaultTime = '09:00') => {
    setAddForm({ title: '', time: defaultTime, priority: 'medium' })
    setAddModal(date)
  }

  const submitAdd = () => {
    if (!addModal || !addForm.title.trim()) return
    addTask({
      id: crypto.randomUUID(),
      title: addForm.title.trim(),
      priority: addForm.priority,
      status: 'todo',
      notes: '',
      targetMinutes: 60,
      spentMinutes: 0,
      assignedTo: 'AM',
      deadline: addModal,
      scheduleDate: addModal,
      time: addForm.time || '09:00',
      createdAt: Date.now(),
    })
    setAddModal(null)
  }

  const hourRows = Array.from({ length: 24 }, (_, i) => i)

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100">Calendar</h1>
          <p className="text-[12px] text-zinc-400">
            Plan your time and tasks.
          </p>
        </div>

        {/* Month / Week Switcher & Schedule Action (Proportionally matched) */}
        <div className="flex items-center gap-2">
          <div className="flex h-[34px] w-[136px] items-center rounded-lg border border-[#24252D] bg-[#141519] p-0.5">
            {[
              { k: 'month', label: 'Month' },
              { k: 'week', label: 'Week' },
            ].map(({ k, label }) => (
              <button
                key={k}
                onClick={() => setView(k)}
                className={`flex-1 h-full flex items-center justify-center rounded-md text-[11px] font-medium border transition-all duration-200 ease-out cursor-pointer ${
                  view === k
                    ? 'bg-[#22242B] text-white border-[#323544] shadow-sm'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-[#1B1C22]/50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            onClick={() => openAdd(todayStr, '09:00')}
            className="flex h-[34px] w-[130px] items-center justify-center gap-1.5 rounded-lg bg-white text-[11px] font-semibold text-black transition-colors hover:bg-zinc-200 shadow-sm cursor-pointer"
          >
            <Plus size={13} /> Schedule Task
          </button>
        </div>
      </div>

      {/* Timeline Filter Line matching Tasks */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#24252D] bg-[#17181D] px-3.5 py-2">
        {/* Quick Timeline Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1">
          {[
            { k: 'all', label: 'All' },
            { k: 'today', label: 'Today' },
            { k: 'week', label: 'This Week' },
            { k: 'scheduled', label: 'Scheduled' },
          ].map(({ k, label }) => (
            <button
              key={k}
              onClick={() => {
                setTimelineFilter(k)
                if (k === 'today') {
                  goToToday()
                } else if (k === 'week') {
                  const now = new Date()
                  const day = (now.getDay() + 6) % 7
                  const mon = new Date(now)
                  mon.setDate(now.getDate() - day)
                  setWeekCursor(mon)
                }
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                timelineFilter === k && !selectedJumpDate
                  ? 'bg-[#22242B] text-white border border-[#2F313A]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Right side: Prev/Next Navigator + Custom Calendar Icon Trigger */}
        <div className="flex items-center gap-2">
          {/* Previous / Next Navigator */}
          <div className="flex items-center gap-1 rounded-lg border border-[#24252D] bg-[#141519] p-1">
            <button
              onClick={() => (view === 'month' ? changeMonth(-1) : changeWeek(-1))}
              className="rounded p-1 text-zinc-400 hover:bg-[#22242A] hover:text-zinc-200 transition-colors cursor-pointer"
              title={view === 'month' ? 'Previous Month' : 'Previous Week'}
              aria-label={view === 'month' ? 'Previous Month' : 'Previous Week'}
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-2 text-[11px] font-semibold text-zinc-200 min-w-[110px] text-center">
              {view === 'month'
                ? monthCursor.toLocaleString('en-US', { month: 'short', year: 'numeric' })
                : weekRangeLabel}
            </span>
            <button
              onClick={() => (view === 'month' ? changeMonth(1) : changeWeek(1))}
              className="rounded p-1 text-zinc-400 hover:bg-[#22242A] hover:text-zinc-200 transition-colors cursor-pointer"
              title={view === 'month' ? 'Next Month' : 'Next Week'}
              aria-label={view === 'month' ? 'Next Month' : 'Next Week'}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Custom Date Picker Popover */}
          <CustomDatePicker
            value={selectedJumpDate}
            onChange={(dateStr) => {
              if (dateStr) {
                handleJumpToDate(dateStr)
              } else {
                setSelectedJumpDate('')
                goToToday()
              }
            }}
            placeholder={new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          />
        </div>
      </div>

      {view === 'month' ? (
        /* MONTH VIEW - 3-Tier Tone-on-Tone Depth matching Tasks & Projects */
        <div className="overflow-hidden rounded-2xl border border-[#24252D] bg-[#17181D] shadow-sm">
          {/* Weekday header */}
          <div className="grid grid-cols-7 border-b border-[#24252D] bg-[#1C1D24]">
            {WEEKDAY_LABELS.map((d) => (
              <div
                key={d}
                className="px-3 py-2.5 text-center text-[11px] font-semibold uppercase text-zinc-300"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7">
            {monthDays.map((date, i) => {
              const isToday = date === todayStr
              const dayTasks = date ? tasksByDate[date] || [] : []
              const dayHabits = date ? habitsByDate[date] || [] : []
              const dayProjects = date ? projectStepsByDate[date] || [] : []
              const hasItems = dayTasks.length > 0 || dayHabits.length > 0 || dayProjects.length > 0
              const isDimmed = timelineFilter === 'scheduled' && date && !hasItems

              const hasDone = dayTasks.some((t) => t.status === 'done') || dayHabits.length > 0 || dayProjects.some((p) => p.completed)
              const hasProgress = dayTasks.some((t) => t.status === 'in_progress') || dayProjects.some((p) => !p.completed)
              const hasReview = dayTasks.some((t) => t.status === 'in_review')
              const hasTodo = dayTasks.some((t) => t.status === 'todo')
              const hasActivity = hasDone || hasProgress || hasReview || hasTodo

              return (
                <div
                  key={i}
                  onClick={() => {
                    if (!date) return
                    if (hasItems) {
                      setAgendaDate(date)
                    } else {
                      openAdd(date)
                    }
                  }}
                  className={`group/cell min-h-[105px] md:min-h-[120px] p-2.5 border-r border-b border-[#24252D] transition-all cursor-pointer ${
                    !date
                      ? 'bg-[#131418]/50'
                      : isToday
                      ? 'bg-[#1E202B] hover:bg-[#232532]'
                      : 'bg-[#17181D] hover:bg-[#1E1F26]'
                  } ${(i + 1) % 7 === 0 ? 'border-r-0' : ''} ${
                    isDimmed ? 'opacity-35' : ''
                  }`}
                >
                  {date && (
                    <>
                      {/* Day Number Header with Activity Indicator Dots & Direct Add Button */}
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[12px] font-semibold ${
                              isToday
                                ? 'flex h-5 w-5 items-center justify-center rounded-full bg-white text-black font-bold shadow-sm'
                                : 'text-zinc-300'
                            }`}
                          >
                            {Number(date.split('-')[2])}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              openAdd(date)
                            }}
                            className="rounded p-0.5 text-zinc-500 opacity-0 group-hover/cell:opacity-100 hover:text-white hover:bg-[#252632] transition-all cursor-pointer"
                            title={`Schedule task on ${date}`}
                            aria-label={`Schedule task on ${date}`}
                          >
                            <Plus size={11} />
                          </button>
                        </div>

                        {hasActivity && (
                          <div className="flex items-center gap-1">
                            {hasDone && (
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                                title="Completed task / habit"
                              />
                            )}
                            {hasProgress && (
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-orange-400"
                                title="In Progress work"
                              />
                            )}
                            {hasReview && (
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-purple-400"
                                title="In Review task"
                              />
                            )}
                            {!hasDone && !hasProgress && !hasReview && hasTodo && (
                              <span
                                className="h-1.5 w-1.5 rounded-full bg-sky-400"
                                title="Scheduled To Do"
                              />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Tasks, Habits & Projects in this day */}
                      <div className="space-y-1.5">
                        {/* Tasks pills - Click to view/edit this task in TaskModal! */}
                        {dayTasks.slice(0, 2).map((t) => {
                          const isOverdue = date < todayStr && t.status !== 'done'
                          const pColor = isOverdue ? '#EF4444' : priorityInfo[t.priority]?.color || '#94A3B8'
                          return (
                            <div
                              key={t.id}
                              onClick={(e) => {
                                e.stopPropagation()
                                setInspectTask(t)
                              }}
                              className="group/task flex items-center justify-between rounded-md border px-2 py-1 text-[11px] font-medium shadow-xs transition-colors hover:bg-[#22242E] cursor-pointer"
                              style={{
                                background: isOverdue ? 'rgba(239, 68, 68, 0.12)' : `${pColor}18`,
                                borderColor: isOverdue ? 'rgba(239, 68, 68, 0.35)' : `${pColor}30`,
                                color: isOverdue ? '#FCA5A5' : pColor,
                              }}
                              title={isOverdue ? `Overdue: Due ${t.deadline || date} - ${t.title}` : `Click to view/edit: ${t.title}`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <span
                                  className="h-2 w-1 rounded-full shrink-0"
                                  style={{ background: isOverdue ? '#EF4444' : pColor }}
                                />
                                <span className="truncate font-medium">
                                  {isOverdue && (
                                    <span className="mr-1 rounded bg-red-500/20 px-1 py-0.2 text-[9px] font-semibold text-red-400">
                                      Overdue
                                    </span>
                                  )}
                                  {t.title}
                                </span>
                              </div>
                              {t.time && (
                                <span className="font-mono text-[9px] opacity-80 shrink-0 ml-1 tabular-nums">
                                  {t.time}
                                </span>
                              )}
                            </div>
                          )
                        })}

                        {/* Project steps indicator on this day */}
                        {dayProjects.slice(0, 1).map((ps, idx) => (
                          <div
                            key={idx}
                            onClick={(e) => {
                              e.stopPropagation()
                              setAgendaDate(date)
                            }}
                            className="flex items-center gap-1 rounded border border-blue-500/25 bg-blue-950/20 px-1.5 py-0.5 font-mono text-[9px] text-blue-300 truncate cursor-pointer hover:border-blue-400/40"
                            title={`${ps.projectName}: ${ps.stepName}`}
                          >
                            <span
                              className={`h-1.5 w-1 rounded-full ${
                                ps.completed ? 'bg-emerald-400' : 'bg-blue-400'
                              }`}
                            />
                            <span className="truncate">{ps.stepName}</span>
                          </div>
                        ))}

                        {/* Habits completions indicator on this day */}
                        {dayHabits.length > 0 && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation()
                              setAgendaDate(date)
                            }}
                            className="flex items-center gap-1 rounded border border-amber-500/25 bg-amber-950/20 px-1.5 py-0.5 font-mono text-[9px] text-amber-300 truncate cursor-pointer hover:border-amber-400/40"
                            title="Click to view habits on this day"
                          >
                            <Flame size={10} className="text-amber-400 shrink-0" />
                            <span className="truncate">
                              {dayHabits.length} habit{dayHabits.length > 1 ? 's' : ''} done
                            </span>
                          </div>
                        )}

                        {dayTasks.length > 2 && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation()
                              setAgendaDate(date)
                            }}
                            className="text-[10px] font-medium text-zinc-400 pl-1 hover:text-zinc-200 cursor-pointer"
                            title="View all items for this day"
                          >
                            +{dayTasks.length - 2} more
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        /* WEEK VIEW - Fully navigable with zero overlap */
        <div className="overflow-x-auto rounded-2xl border border-[#24252D] bg-[#17181D] shadow-sm">
          <div ref={weekScrollRef} className="max-h-[600px] overflow-y-auto">
            <div className="grid min-w-[920px] grid-cols-[68px_repeat(7,1fr)]">
              {/* Corner header */}
              <div className="sticky top-0 z-20 border-b border-r border-[#24252D] bg-[#1C1D24] p-2 flex items-center justify-center text-zinc-400">
                <Clock size={13} />
              </div>

              {/* Weekday day headers */}
              {weekDays.map((date, i) => {
                const isToday = date === todayStr
                return (
                  <div
                    key={date}
                    className={`sticky top-0 z-20 border-b border-r border-[#24252D] px-2 py-2.5 text-center transition-colors ${
                      isToday ? 'bg-[#222430]' : 'bg-[#1C1D24]'
                    } ${i === 6 ? 'border-r-0' : ''}`}
                  >
                    <div
                      className={`text-[10px] font-semibold uppercase ${
                        isToday ? 'text-emerald-400' : 'text-zinc-400'
                      }`}
                    >
                      {WEEKDAY_LABELS[i]}
                    </div>
                    <div
                      className={`mx-auto mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold ${
                        isToday ? 'bg-white text-black shadow-sm' : 'text-zinc-200'
                      }`}
                    >
                      {Number(date.split('-')[2])}
                    </div>
                  </div>
                )
              })}

              {/* Hour rows: 00:00 to 23:00 */}
              {hourRows.map((h) => (
                <div key={h} className="contents">
                  {/* Time Label Column */}
                  <div className="flex items-start justify-end border-r border-b border-[#24252D] bg-[#18191E] pr-2.5 pt-1.5 select-none">
                    <span className="font-mono text-[10px] text-zinc-400 font-medium tabular-nums">
                      {pad(h)}:00
                    </span>
                  </div>

                  {/* Day hour cells */}
                  {weekDays.map((date, colIdx) => {
                    const hourTasks = (tasksByDate[date] || []).filter((t) => {
                      const startH = parseInt((t.time || '09:00').split(':')[0], 10)
                      return startH === h
                    })

                    return (
                      <div
                        key={`${date}-${h}`}
                        onClick={() => openAdd(date, `${pad(h)}:00`)}
                        className={`min-h-[56px] cursor-pointer border-r border-b border-[#24252D] bg-[#17181D] p-1.5 transition-colors hover:bg-[#1F2027] ${
                          colIdx === 6 ? 'border-r-0' : ''
                        }`}
                      >
                        {/* Flow layout to prevent any overlap! Multiple events stack cleanly */}
                        <div className="flex flex-col gap-1.5">
                          {hourTasks.map((t) => {
                            const isOverdue = date < todayStr && t.status !== 'done'
                            const pColor = isOverdue ? '#EF4444' : priorityInfo[t.priority]?.color || '#94A3B8'
                            return (
                              <div
                                key={t.id}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setInspectTask(t)
                                }}
                                className="flex items-center justify-between rounded-md border px-2 py-1 text-[11px] font-medium shadow-xs truncate transition-colors hover:bg-[#22242E] cursor-pointer"
                                style={{
                                  background: isOverdue ? 'rgba(239, 68, 68, 0.12)' : `${pColor}18`,
                                  borderColor: isOverdue ? 'rgba(239, 68, 68, 0.35)' : `${pColor}30`,
                                  color: isOverdue ? '#FCA5A5' : pColor,
                                }}
                                title={isOverdue ? `Overdue: Due ${t.time || '09:00'} - ${t.title}` : `Click to view/edit: ${t.time || '09:00'} - ${t.title}`}
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span
                                    className="h-2 w-1 rounded-full shrink-0"
                                    style={{ background: isOverdue ? '#EF4444' : pColor }}
                                  />
                                  <span className="truncate font-medium">
                                    {isOverdue && (
                                      <span className="mr-1 rounded bg-red-500/20 px-1 py-0.2 text-[9px] font-semibold text-red-400">
                                        Overdue
                                      </span>
                                    )}
                                    {t.title}
                                  </span>
                                </div>
                                {t.time && (
                                  <span className="font-mono text-[9px] opacity-85 shrink-0 ml-1 tabular-nums">
                                    {t.time}
                                  </span>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Schedule Task Drawer */}
      <Drawer open={!!addModal} onClose={() => setAddModal(null)} width="max-w-[380px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
          <div className="flex items-center gap-2">
            <CalendarIcon size={16} className="text-zinc-300" />
            <h2 className="text-[15px] font-semibold text-zinc-100 text-balance">Schedule Task</h2>
          </div>
          <button
            onClick={() => setAddModal(null)}
            className="rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5 flex-1 overflow-y-auto">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              Task Title
            </label>
            <input
              value={addForm.title}
              onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && submitAdd()}
              placeholder="Task title..."
              autoFocus
              className="w-full rounded-lg border border-[#2A2B35] bg-[#111215] px-3 py-2 text-[13px] text-zinc-200 outline-none focus:border-[#383A48]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Time
              </label>
              <CustomTimeInput
                value={addForm.time}
                onChange={(val) => setAddForm({ ...addForm, time: val })}
                placeholder="Pick time"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Priority
              </label>
              <CustomSelect
                value={addForm.priority}
                onChange={(val) => setAddForm({ ...addForm, priority: val })}
                options={Object.entries(priorityInfo).map(([k, v]) => ({
                  value: k,
                  label: v.label,
                  color: v.color,
                }))}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              Date
            </label>
            <div className="rounded-lg border border-[#2A2B35] bg-[#111215] px-3 py-1.5 font-mono text-[12px] text-zinc-300">
              {addModal}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
          <button
            onClick={() => setAddModal(null)}
            className="rounded-lg border border-[#2A2B35] bg-[#191A20] px-3.5 py-1.5 text-[12px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={submitAdd}
            className="flex items-center gap-1 rounded-lg bg-white px-4 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer"
          >
            <Plus size={13} /> Add
          </button>
        </div>
      </Drawer>

      {/* Day Agenda Inspection Drawer */}
      <Drawer open={!!agendaDate} onClose={() => setAgendaDate(null)} width="max-w-[380px]">
        {agendaDate && (() => {
          const dTasks = (tasksByDate[agendaDate] || [])
          const dHabits = (habitsByDate[agendaDate] || [])
          const dProjects = (projectStepsByDate[agendaDate] || [])
          const dObj = new Date(agendaDate + 'T00:00:00')
          const formattedDate = dObj.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })

          return (
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
                <div>
                  <div className="flex items-center gap-2">
                    <CalendarIcon size={16} className="text-zinc-300" />
                    <h2 className="text-[15px] font-semibold text-zinc-100 text-balance">
                      Day Schedule & Activity
                    </h2>
                  </div>
                  <p className="text-[12px] font-medium text-zinc-400 mt-0.5 font-mono">
                    {formattedDate}
                  </p>
                </div>
                <button
                  onClick={() => setAgendaDate(null)}
                  className="rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Scrollable Items Container */}
              <div className="flex-1 overflow-y-auto space-y-4 px-6 py-5">
                {/* 1. Scheduled Tasks */}
                <div>
                  <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase text-zinc-400">
                    <span>Scheduled Tasks ({dTasks.length})</span>
                    <span className="text-[10px] text-zinc-500 font-normal">Click task to view/edit</span>
                  </div>
                  {dTasks.length > 0 ? (
                    <div className="space-y-1.5">
                      {dTasks.map((t) => {
                        const pColor = priorityInfo[t.priority]?.color || '#94A3B8'
                        return (
                          <div
                            key={t.id}
                            onClick={() => {
                              setAgendaDate(null)
                              setInspectTask(t)
                            }}
                            className="group flex items-center justify-between rounded-xl border border-[#24252D] bg-[#1A1B22] p-2.5 transition-all hover:border-[#383A48] hover:bg-[#20222B] cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="h-3 w-1 rounded-full shrink-0"
                                style={{ background: pColor }}
                              />
                              <div className="min-w-0">
                                <div className="text-[13px] font-medium text-zinc-200 truncate group-hover:text-white">
                                  {t.title}
                                </div>
                                <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono">
                                  <span className="tabular-nums">{t.time || '09:00'}</span>
                                  <span>•</span>
                                  <span className="capitalize">{t.status.replace('_', ' ')}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className="rounded px-1.5 py-0.5 text-[9px] font-semibold font-mono"
                                style={{
                                  background: `${pColor}20`,
                                  color: pColor,
                                }}
                              >
                                {priorityInfo[t.priority]?.label || t.priority}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-[#24252D] bg-[#141519] p-3 text-center text-[11px] text-zinc-500">
                      No tasks scheduled for this day
                    </div>
                  )}
                </div>

                {/* 2. Habits on this Day */}
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase text-zinc-400">
                    Habits Activity ({dHabits.length})
                  </div>
                  {dHabits.length > 0 ? (
                    <div className="space-y-1.5">
                      {dHabits.map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between rounded-xl border border-amber-900/30 bg-amber-950/20 p-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <Flame size={14} className="text-amber-400 shrink-0" />
                            <span className="text-[12px] font-medium text-amber-200">
                              {h.name}
                            </span>
                          </div>
                          <span className="rounded border border-amber-800/40 bg-amber-950/50 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                            Completed
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-[#24252D] bg-[#141519] p-3 text-center text-[11px] text-zinc-500">
                      No habits logged on this day
                    </div>
                  )}
                </div>

                {/* 3. Project Deliverables */}
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase text-zinc-400">
                    Project Deliverables ({dProjects.length})
                  </div>
                  {dProjects.length > 0 ? (
                    <div className="space-y-1.5">
                      {dProjects.map((ps, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-xl border border-blue-900/30 bg-blue-950/20 p-2.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                ps.completed ? 'bg-emerald-400' : 'bg-blue-400'
                              }`}
                            />
                            <div className="truncate text-[12px]">
                              <span className="font-semibold text-zinc-200">
                                {ps.projectName}:
                              </span>{' '}
                              <span className="text-blue-300">{ps.stepName}</span>
                            </div>
                          </div>
                          <span className="rounded border border-blue-800/40 bg-blue-950/50 px-2 py-0.5 font-mono text-[10px] text-blue-300">
                            {ps.completed ? 'Delivered' : 'In Progress'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-[#24252D] bg-[#141519] p-3 text-center text-[11px] text-zinc-500">
                      No project deliverables due on this day
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between border-t border-[#23242B] px-6 py-4 bg-[#16171D] shrink-0">
                <button
                  onClick={() => setAgendaDate(null)}
                  className="rounded-lg border border-[#2A2B35] bg-[#191A20] px-3.5 py-1.5 text-[12px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    const d = agendaDate
                    setAgendaDate(null)
                    openAdd(d)
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-white px-4 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer"
                >
                  <Plus size={13} /> Schedule Task on this Day
                </button>
              </div>
            </div>
          )
        })()}
      </Drawer>

      {/* Full Task Modal when clicking any task in Calendar */}
      {inspectTask && (
        <TaskModal
          open={!!inspectTask}
          onClose={() => setInspectTask(null)}
          task={inspectTask}
        />
      )}
    </div>
  )
}
