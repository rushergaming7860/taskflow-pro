import { useState, useMemo } from 'react'
import {
  Plus,
  CheckCircle2,
  Circle,
  X,
  Flame,
  Target,
  Sparkles,
  Trash2,
  Columns3,
  List as ListIcon,
  Calendar as CalendarIcon,
  Edit3,
} from 'lucide-react'
import useStore, { todayISO } from '../store'
import { PriorityTag, Drawer, CustomSelect, playCompletionChime } from '../components/ui'

const PRESET_TEMPLATES = {
  custom: {
    label: 'None / Custom (Build your own)',
    subs: [],
  },
  namaz: {
    label: '5 Daily Prayers (Fajr-Isha)',
    subs: [
      { id: 'fajr', label: 'Fajr' },
      { id: 'zuhr', label: 'Zuhr' },
      { id: 'asr', label: 'Asr' },
      { id: 'maghrib', label: 'Maghrib' },
      { id: 'isha', label: 'Isha' },
    ],
  },
  morning: {
    label: 'Morning Routine (Hydrate, Workout, Meditate)',
    subs: [
      { id: 'hydrate', label: 'Drink 500ml Water' },
      { id: 'workout', label: '20m Workout' },
      { id: 'meditate', label: '10m Meditation' },
    ],
  },
  night: {
    label: 'Night Routine (Read, Review, Journal)',
    subs: [
      { id: 'read', label: 'Read 15 Pages' },
      { id: 'review', label: 'Review Day Goals' },
      { id: 'journal', label: 'Night Reflection' },
    ],
  },
}

function calculateStreak(completions) {
  const set = new Set(completions || [])
  let streak = 0
  let isFreezeActive = false
  const d = new Date()
  let cursor = new Date(d)
  const todayStr = todayISO()

  if (!set.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1)
  }

  while (true) {
    const str = cursor.toISOString().split('T')[0]
    if (set.has(str)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else if (!isFreezeActive && streak > 0) {
      // 1 Grace Freeze protected!
      isFreezeActive = true
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }
  return { streak, isFreezeActive }
}

function ContributionGrid({ records, onSelectDate }) {
  const [hoveredDate, setHoveredDate] = useState(null)

  // 12 weeks for a clean, compact footprint fitting 4 columns side by side
  const weeks = useMemo(() => {
    const today = new Date()
    const result = []
    for (let w = 11; w >= 0; w--) {
      const weekStart = new Date(today)
      weekStart.setDate(today.getDate() - w * 7)
      const day = (weekStart.getDay() + 6) % 7
      weekStart.setDate(weekStart.getDate() - day)
      const days = []
      for (let d = 0; d < 7; d++) {
        const dt = new Date(weekStart)
        dt.setDate(weekStart.getDate() + d)
        days.push(dt.toISOString().split('T')[0])
      }
      result.push(days)
    }
    return result
  }, [])

  const levelColor = (count) => {
    if (!count) return '#1C1D24'
    if (count >= 5) return '#10B981'
    if (count >= 3) return '#059669'
    if (count >= 1) return '#047857'
    return '#1C1D24'
  }

  return (
    <div className="relative overflow-x-auto">
      <div className="flex gap-1" style={{ minWidth: 'max-content' }}>
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((date) => {
              const cnt = records[date] ? Object.keys(records[date]).length : 0
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => onSelectDate && onSelectDate(date)}
                  onMouseEnter={() => setHoveredDate({ date, cnt })}
                  onMouseLeave={() => setHoveredDate(null)}
                  aria-label={`${date}: ${cnt} completed`}
                  className="size-3 rounded-[2.5px] border border-[#262833] cursor-pointer transition-transform hover:scale-125 hover:border-zinc-300 shadow-xs"
                  style={{ background: levelColor(cnt) }}
                />
              )
            })}
          </div>
        ))}
      </div>

      {/* Floating Hover Tooltip */}
      {hoveredDate && (
        <div className="absolute left-1/2 -translate-x-1/2 -top-8 z-30 rounded-md border border-[#2F313D] bg-[#121318] px-2 py-0.5 text-[10px] font-medium text-zinc-200 shadow-xl pointer-events-none whitespace-nowrap anim-scale">
          <span className="font-mono text-zinc-400">{hoveredDate.date}</span> ·{' '}
          <span className={hoveredDate.cnt > 0 ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}>
            {hoveredDate.cnt > 0 ? `${hoveredDate.cnt} completed` : 'No activity'}
          </span>
        </div>
      )}

      <div className="mt-2 flex items-center justify-between text-[9px] text-zinc-500">
        <span>Less</span>
        <div className="flex items-center gap-1">
          {[0, 1, 3, 5].map((n) => (
            <span
              key={n}
              className="inline-block size-2.5 rounded-[2px] border border-[#262833]"
              style={{ background: levelColor(n) }}
            />
          ))}
        </div>
        <span>More</span>
      </div>
    </div>
  )
}

function HabitSideCard({ habit, onDelete, onEdit, onSelectDate }) {
  const toggleSubTask = useStore((s) => s.toggleSubTask)
  const addSubTask = useStore((s) => s.addSubTask)
  const deleteSubTask = useStore((s) => s.deleteSubTask)
  const updateHabit = useStore((s) => s.updateHabit)

  const [isAddingSub, setIsAddingSub] = useState(false)
  const [newSubLabel, setNewSubLabel] = useState('')

  const today = todayISO()
  const todayRecord = habit.records?.[today] || {}
  const doneCount = Object.keys(todayRecord).length
  const total = habit.subTasks?.length || 1
  const hasSubTasks = (habit.subTasks || []).length > 0
  const pct = hasSubTasks
    ? Math.min(100, Math.round((doneCount / total) * 100))
    : todayRecord.main
    ? 100
    : 0
  const { streak, isFreezeActive } = calculateStreak(habit.completions)

  const handleAddSub = () => {
    if (!newSubLabel.trim()) return
    addSubTask(habit.id, newSubLabel.trim())
    setNewSubLabel('')
    setIsAddingSub(false)
  }

  // 1-Click Mark All Done for Multi-routine habits
  const handleMarkAllDone = () => {
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
    const updatedToday = { ...(habit.records?.[today] || {}) }

    if (hasSubTasks) {
      habit.subTasks.forEach((sub) => {
        if (!updatedToday[sub.id]) {
          updatedToday[sub.id] = nowTime
        }
      })
    } else {
      updatedToday.main = nowTime
    }

    const newCompletions = Array.from(new Set([...(habit.completions || []), today]))
    updateHabit(habit.id, {
      records: {
        ...(habit.records || {}),
        [today]: updatedToday,
      },
      completions: newCompletions,
    })
    playCompletionChime()
  }

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#24252D] bg-[#18191E] p-4.5 min-h-[360px] transition-colors hover:border-[#323440] shadow-sm">
      <div>
        {/* Header Row */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-2">
            {/* Vertical line indicator like Tasks */}
            <span
              className="h-4 w-1 rounded-full shrink-0"
              style={{
                background: pct === 100 ? '#34D399' : pct > 0 ? '#FB923C' : '#71717A',
              }}
            />
            <h3 className="text-[14px] font-semibold text-zinc-100 truncate">
              {habit.name}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="rounded-md border border-[#2A2B35] bg-[#16171D] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-zinc-300">
              {pct}%
            </span>
            <button
              type="button"
              onClick={() => onEdit(habit)}
              className="rounded p-1 text-zinc-500 hover:bg-[#22242B] hover:text-zinc-200 transition-colors cursor-pointer"
              title="Edit habit name & priority"
              aria-label="Edit habit"
            >
              <Edit3 size={12} />
            </button>
            <button
              onClick={() => onDelete(habit.id)}
              className="rounded p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
              title="Delete habit"
              aria-label="Delete habit"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>

        {/* Priority, Streak and Freeze Badges */}
        <div className="mt-2 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <PriorityTag priority={habit.priority || 'medium'} />
            {isFreezeActive && (
              <span className="inline-flex items-center rounded bg-sky-950/50 border border-sky-800/40 px-1.5 py-0.5 text-[9px] font-medium text-sky-300">
                Freeze Active
              </span>
            )}
          </div>
          <span className="flex items-center gap-1 rounded-md border border-[#2B2C36] bg-[#181920] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-amber-400">
            <Flame size={10} /> {streak}d streak
          </span>
        </div>

        {/* Progress Bar & 1-Click Mark All Done Action */}
        <div className="mt-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[10px] text-zinc-500 font-mono tabular-nums">
            <span>
              {hasSubTasks ? `${doneCount} of ${total} done` : pct === 100 ? 'Completed' : 'Pending'}
            </span>
            {hasSubTasks && pct < 100 && (
              <button
                type="button"
                onClick={handleMarkAllDone}
                className="flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-950/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-900/50 hover:border-emerald-500/50 hover:text-emerald-200 transition-all shadow-sm active:scale-95 cursor-pointer"
                title="Mark all routines completed for today"
              >
                <CheckCircle2 size={11} className="text-emerald-400" />
                <span>Mark All Done</span>
              </button>
            )}
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-[#181920] border border-[#252630]">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: pct === 100 ? '#34D399' : '#D4D4D8',
              }}
            />
          </div>
        </div>

        {/* Sub-habits Checklist */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-medium tabular-nums text-zinc-400">
              Routines ({hasSubTasks ? total : 1})
            </span>
            <button
              onClick={() => setIsAddingSub(!isAddingSub)}
              aria-label="Add sub-habit"
              className="flex items-center gap-0.5 text-[10px] font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <Plus size={10} /> Add
            </button>
          </div>

          {hasSubTasks ? (
            <div className="space-y-1">
              {habit.subTasks.map((sub) => {
                const checked = !!todayRecord[sub.id]
                const time = todayRecord[sub.id]
                return (
                  <div
                    key={sub.id}
                    className={`group/sub flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 transition-colors ${
                      checked
                        ? 'border-emerald-500/30 bg-emerald-950/25 text-zinc-200'
                        : 'border-[#262732] bg-[#1F2026] text-zinc-400 hover:border-[#353744] hover:text-zinc-200'
                    }`}
                  >
                    <button
                      onClick={() => toggleSubTask(habit.id, sub.id)}
                      className="flex flex-1 items-center gap-2 cursor-pointer text-left min-w-0"
                    >
                      {checked ? (
                        <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                      ) : (
                        <Circle size={13} className="text-zinc-600 shrink-0" />
                      )}
                      <span
                        className={`text-[11px] truncate ${
                          checked ? 'font-medium text-zinc-200' : 'text-zinc-400'
                        }`}
                      >
                        {sub.label}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {time && (
                        <span className="rounded border border-[#2F313A] bg-[#22242B] px-1 py-0.2 font-mono text-[9px] tabular-nums text-zinc-300">
                          {time}
                        </span>
                      )}
                      <button
                        onClick={() => deleteSubTask(habit.id, sub.id)}
                        className="rounded p-0.5 text-zinc-500 opacity-0 group-hover/sub:opacity-100 hover:text-red-400 transition-all cursor-pointer"
                        title="Remove sub-task"
                        aria-label="Remove sub-task"
                      >
                        <Trash2 size={10} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            /* Single habit button */
            <button
              onClick={() => toggleSubTask(habit.id, 'main')}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                todayRecord.main
                  ? 'border-emerald-500/30 bg-emerald-950/25 text-zinc-200'
                  : 'border-[#262732] bg-[#1F2026] text-zinc-400 hover:border-[#353744] hover:text-zinc-200'
              }`}
            >
              <div className="flex items-center gap-2 text-[11px]">
                {todayRecord.main ? (
                  <CheckCircle2 size={14} className="text-emerald-400" />
                ) : (
                  <Circle size={14} className="text-zinc-600" />
                )}
                <span className={todayRecord.main ? 'font-medium text-zinc-100' : 'text-zinc-400'}>
                  {todayRecord.main ? 'Completed today' : 'Mark done'}
                </span>
              </div>
              {todayRecord.main && (
                <span className="rounded border border-[#2F313A] bg-[#22242B] px-1.5 py-0.2 font-mono text-[9px] tabular-nums text-zinc-300">
                  {todayRecord.main}
                </span>
              )}
            </button>
          )}

          {/* Inline Add Sub-habit Form with smooth transition */}
          <div className={`accordion-wrapper ${isAddingSub ? 'expanded mt-2' : 'collapsed'}`}>
            <div className="accordion-inner">
              <div className="flex items-center gap-1.5 rounded-lg border border-[#2A2B35] bg-[#141519] p-1.5">
                <input
                  value={newSubLabel}
                  onChange={(e) => setNewSubLabel(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddSub()}
                  placeholder="Sub-habit name..."
                  autoFocus={isAddingSub}
                  className="flex-1 rounded border border-[#282932] bg-[#111215] px-2 py-1 text-[11px] text-zinc-200 outline-none focus:border-[#383A48]"
                />
                <button
                  onClick={handleAddSub}
                  className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-black hover:bg-zinc-200 transition-colors cursor-pointer"
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setIsAddingSub(false)
                    setNewSubLabel('')
                  }}
                  aria-label="Cancel"
                  className="rounded p-1 text-zinc-400 hover:text-zinc-200 hover:bg-[#22242B] transition-colors cursor-pointer"
                >
                  <X size={11} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Consistency Dots Box inside this card */}
      <div className="mt-3.5 border-t border-[#23242B] pt-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-medium text-zinc-400">
          <span className="flex items-center gap-1">
            <Sparkles size={10} className="text-emerald-400" />
            Consistency (Click dot to inspect)
          </span>
          <span className="text-[9px] text-zinc-500 font-mono tabular-nums">
            {(habit.completions || []).length} days
          </span>
        </div>
        <ContributionGrid
          records={habit.records || {}}
          onSelectDate={(date) => onSelectDate(habit, date)}
        />
      </div>
    </div>
  )
}

function HabitsTableList({ habits, onDelete, onAddNew, onEdit }) {
  const toggleSubTask = useStore((s) => s.toggleSubTask)
  const today = todayISO()

  return (
    <div className="overflow-hidden rounded-xl border border-[#23242B] bg-[#17181D]">
      {/* Table header */}
      <div className="grid grid-cols-12 border-b border-[#23242B] bg-[#141519] px-4 py-2.5 text-[11px] font-semibold text-zinc-400">
        <div className="col-span-4">Habit</div>
        <div className="col-span-2">Priority</div>
        <div className="col-span-2">Streak</div>
        <div className="col-span-2">Completions</div>
        <div className="col-span-2 text-right">Today's Progress</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-[#202128]">
        {habits.length === 0 ? (
          <div
            onClick={onAddNew}
            className="flex min-h-[70px] items-center justify-center p-4 text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            + Add habit
          </div>
        ) : (
          habits.map((habit) => {
            const todayRecord = habit.records?.[today] || {}
            const doneCount = Object.keys(todayRecord).length
            const total = habit.subTasks?.length || 1
            const hasSubTasks = (habit.subTasks || []).length > 0
            const pct = hasSubTasks
              ? Math.round((doneCount / total) * 100)
              : todayRecord.main
              ? 100
              : 0
            const { streak } = calculateStreak(habit.completions)

            return (
              <div
                key={habit.id}
                className="group grid grid-cols-12 items-center px-4 py-3 text-[12px] transition-colors hover:bg-[#1E1F25]"
              >
                <div className="col-span-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3.5 w-1 rounded-full shrink-0"
                      style={{
                        background: pct === 100 ? '#34D399' : pct > 0 ? '#FB923C' : '#71717A',
                      }}
                    />
                    <div className="flex size-7 items-center justify-center rounded-lg border border-[#2F313A] bg-[#22242B] text-zinc-300 shrink-0">
                      <Target size={14} />
                    </div>
                    <div>
                      <div className="text-[13px] font-medium text-zinc-200 group-hover:text-white">
                        {habit.name}
                      </div>
                      <div className="text-[10px] text-zinc-500 tabular-nums">
                        {hasSubTasks ? `${total} routines` : 'Single routine'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-span-2">
                  <PriorityTag priority={habit.priority || 'medium'} />
                </div>

                <div className="col-span-2">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-zinc-300 tabular-nums">
                    <Flame
                      size={13}
                      className={
                        streak > 0 ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                      }
                    />
                    <span>{streak} days</span>
                  </div>
                </div>

                <div className="col-span-2 text-zinc-400 font-mono text-[11px] tabular-nums">
                  {(habit.completions || []).length} days
                </div>

                <div className="col-span-2 flex items-center justify-end gap-2.5">
                  <div className="text-right">
                    <div className="font-mono text-[12px] font-semibold tabular-nums text-zinc-300">
                      {hasSubTasks ? `${doneCount} / ${total} (${pct}%)` : pct === 100 ? 'Done' : 'Pending'}
                    </div>
                    <div className="mt-1 flex items-center justify-end gap-1">
                      {hasSubTasks ? (
                        habit.subTasks.map((sub) => {
                          const checked = !!todayRecord[sub.id]
                          return (
                            <button
                              key={sub.id}
                              onClick={() => toggleSubTask(habit.id, sub.id)}
                              className={`size-4 rounded-full border flex items-center justify-center text-[9px] transition-colors cursor-pointer ${
                                checked
                                  ? 'border-emerald-500 bg-emerald-500 text-black font-bold'
                                  : 'border-[#2F313A] bg-[#202127] text-zinc-500 hover:border-zinc-500'
                              }`}
                              title={`${sub.label}: ${checked ? 'Completed' : 'Click to complete'}`}
                              aria-label={`${sub.label}: ${checked ? 'Completed' : 'Click to complete'}`}
                            >
                              {checked ? '✓' : ''}
                            </button>
                          )
                        })
                      ) : (
                        <button
                          onClick={() => toggleSubTask(habit.id, 'main')}
                          className={`size-4 rounded-full border flex items-center justify-center text-[9px] transition-colors cursor-pointer ${
                            todayRecord.main
                              ? 'border-emerald-500 bg-emerald-500 text-black font-bold'
                              : 'border-[#2F313A] bg-[#202127] text-zinc-500 hover:border-zinc-500'
                          }`}
                          title={todayRecord.main ? 'Completed' : 'Click to complete'}
                          aria-label={todayRecord.main ? 'Completed' : 'Click to complete'}
                        >
                          {todayRecord.main ? '✓' : ''}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {onEdit && (
                      <button
                        onClick={() => onEdit(habit)}
                        className="rounded p-1 text-zinc-500 opacity-0 group-hover:opacity-100 hover:text-white hover:bg-[#202127] transition-all cursor-pointer"
                        title="Edit habit"
                        aria-label="Edit habit"
                      >
                        <Edit3 size={13} />
                      </button>
                    )}
                    <button
                      onClick={() => onDelete(habit.id)}
                      className="rounded p-1 text-zinc-500 opacity-0 group-hover:opacity-100 hover:text-red-400 hover:bg-[#202127] transition-all cursor-pointer"
                      title="Delete habit"
                      aria-label="Delete habit"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default function HabitsView() {
  const habits = useStore((s) => s.habits)
  const addHabit = useStore((s) => s.addHabit)
  const updateHabit = useStore((s) => s.updateHabit)
  const deleteHabit = useStore((s) => s.deleteHabit)
  const routineTemplates = useStore((s) => s.routineTemplates || [])
  const addRoutineTemplate = useStore((s) => s.addRoutineTemplate)
  const updateRoutineTemplate = useStore((s) => s.updateRoutineTemplate)
  const deleteRoutineTemplate = useStore((s) => s.deleteRoutineTemplate)

  const [viewMode, setViewMode] = useState('board') // 'board' | 'list'
  const [showNew, setShowNew] = useState(false)
  const [editingHabit, setEditingHabit] = useState(null)

  // Past day inspection state
  const [inspectedRecord, setInspectedRecord] = useState(null) // { habit, date }

  // New Habit Modal State
  const [name, setName] = useState('')
  const [priority, setPriority] = useState('medium')
  const [selectedTemplate, setSelectedTemplate] = useState('custom')
  const [customSubTasks, setCustomSubTasks] = useState([])
  const [newSubInput, setNewSubInput] = useState('')
  const [editingSubId, setEditingSubId] = useState(null)
  const [editingSubText, setEditingSubText] = useState('')
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false)
  const [templateNameInput, setTemplateNameInput] = useState('')
  const [isEditingTemplateName, setIsEditingTemplateName] = useState(false)
  const [editTemplateNameValue, setEditTemplateNameValue] = useState('')

  // Edit Habit Drawer Sub-task States
  const [editDrawerNewSub, setEditDrawerNewSub] = useState('')
  const [editDrawerEditingSubId, setEditDrawerEditingSubId] = useState(null)
  const [editDrawerEditingSubText, setEditDrawerEditingSubText] = useState('')

  // Combined templates (presets + user custom templates)
  const allTemplates = useMemo(() => {
    const map = { ...PRESET_TEMPLATES }
    routineTemplates.forEach((t) => {
      map[t.id] = {
        label: `${t.name} (${t.subs?.length || 0})`,
        name: t.name,
        subs: t.subs || [],
        isCustom: true,
      }
    })
    return map
  }, [routineTemplates])

  // Handle template selection
  const handleTemplateChange = (templateKey) => {
    setSelectedTemplate(templateKey)
    setIsEditingTemplateName(false)
    if (allTemplates[templateKey]) {
      setCustomSubTasks(
        allTemplates[templateKey].subs.map((s) => ({
          id: 'sub-' + crypto.randomUUID().slice(0, 8),
          label: s.label,
        }))
      )
    }
  }

  // Rename selected routine template
  const handleSaveRenamedTemplate = () => {
    const trimmed = editTemplateNameValue.trim()
    if (!trimmed) return
    updateRoutineTemplate(selectedTemplate, { name: trimmed })
    setIsEditingTemplateName(false)
  }

  // Add custom sub-task in the new modal
  const handleAddModalSub = () => {
    if (!newSubInput.trim()) return
    const id = 'sub-' + crypto.randomUUID().slice(0, 8)
    setCustomSubTasks((prev) => [...prev, { id, label: newSubInput.trim() }])
    setNewSubInput('')
  }

  // Remove sub-task in the new modal
  const handleRemoveModalSub = (idToRemove) => {
    setCustomSubTasks((prev) => prev.filter((s) => s.id !== idToRemove))
    if (editingSubId === idToRemove) {
      setEditingSubId(null)
      setEditingSubText('')
    }
  }

  // Save sub-task edit in new habit drawer
  const handleSaveSubEdit = (id) => {
    if (!editingSubText.trim()) return
    setCustomSubTasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, label: editingSubText.trim() } : s))
    )
    setEditingSubId(null)
    setEditingSubText('')
  }

  // Edit Habit Drawer Handlers
  const handleEditDrawerAddSub = () => {
    if (!editDrawerNewSub.trim() || !editingHabit) return
    const id = 'sub-' + crypto.randomUUID().slice(0, 8)
    setEditingHabit((prev) => ({
      ...prev,
      subTasks: [...(prev.subTasks || []), { id, label: editDrawerNewSub.trim() }],
    }))
    setEditDrawerNewSub('')
  }

  const handleEditDrawerRemoveSub = (idToRemove) => {
    if (!editingHabit) return
    setEditingHabit((prev) => ({
      ...prev,
      subTasks: (prev.subTasks || []).filter((s) => s.id !== idToRemove),
    }))
    if (editDrawerEditingSubId === idToRemove) {
      setEditDrawerEditingSubId(null)
      setEditDrawerEditingSubText('')
    }
  }

  const handleEditDrawerSaveSubTitle = (id) => {
    if (!editDrawerEditingSubText.trim() || !editingHabit) return
    setEditingHabit((prev) => ({
      ...prev,
      subTasks: (prev.subTasks || []).map((s) =>
        s.id === id ? { ...s, label: editDrawerEditingSubText.trim() } : s
      ),
    }))
    setEditDrawerEditingSubId(null)
    setEditDrawerEditingSubText('')
  }

  const closeEditDrawer = () => {
    setEditingHabit(null)
    setEditDrawerNewSub('')
    setEditDrawerEditingSubId(null)
    setEditDrawerEditingSubText('')
  }

  // Save current sub-tasks as a reusable Routine Template
  const handleSaveTemplate = () => {
    const tName = templateNameInput.trim() || name.trim() || 'Custom Routine'
    if (!customSubTasks.length) return
    const newTemplateId = 'tpl-' + crypto.randomUUID().slice(0, 8)
    addRoutineTemplate({
      id: newTemplateId,
      name: tName,
      subs: customSubTasks.map((s) => ({
        id: s.id || 'sub-' + crypto.randomUUID().slice(0, 8),
        label: s.label,
      })),
    })
    setSelectedTemplate(newTemplateId)
    setIsCreatingTemplate(false)
    setTemplateNameInput('')
  }

  const closeNewModal = () => {
    setName('')
    setCustomSubTasks([])
    setSelectedTemplate('custom')
    setIsCreatingTemplate(false)
    setTemplateNameInput('')
    setIsEditingTemplateName(false)
    setEditTemplateNameValue('')
    setEditingSubId(null)
    setEditingSubText('')
    setShowNew(false)
  }

  const createHabit = () => {
    if (!name.trim()) return

    addHabit({
      id: crypto.randomUUID(),
      name: name.trim(),
      priority,
      subTasks: customSubTasks.map((s) => ({ ...s })),
      records: {},
      completions: [],
      createdAt: Date.now(),
    })

    closeNewModal()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100">Habits</h1>
          <p className="text-[12px] text-zinc-400">
            Build good habits and keep your streak.
          </p>
        </div>
        {/* Board / List Segmented Toggle & New Habit Action (Proportionally matched) */}
        <div className="flex items-center gap-2">
          <div className="flex h-[34px] w-[136px] items-center rounded-lg border border-[#24252D] bg-[#141519] p-0.5">
            <button
              onClick={() => setViewMode('board')}
              className={`flex-1 h-full flex items-center justify-center gap-1.5 rounded-md text-[11px] font-medium border transition-all duration-200 ease-out cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-[#22242B] text-white border-[#323544] shadow-sm'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-[#1B1C22]/50'
              }`}
            >
              <Columns3 size={12} /> Board
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`flex-1 h-full flex items-center justify-center gap-1.5 rounded-md text-[11px] font-medium border transition-all duration-200 ease-out cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#22242B] text-white border-[#323544] shadow-sm'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-[#1B1C22]/50'
              }`}
            >
              <ListIcon size={12} /> List
            </button>
          </div>

          <button
            onClick={() => {
              setCustomSubTasks([])
              setSelectedTemplate('custom')
              setShowNew(true)
            }}
            className="flex h-[34px] w-[130px] items-center justify-center gap-1.5 rounded-lg bg-white text-[11px] font-semibold text-black transition-colors hover:bg-zinc-200 shadow-sm cursor-pointer"
          >
            <Plus size={13} /> New Habit
          </button>
        </div>
      </div>

      {/* Habits Content - Up to 4 cards side by side in one row */}
      {viewMode === 'board' ? (
        habits.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {habits.map((habit) => (
              <HabitSideCard
                key={habit.id}
                habit={habit}
                onDelete={deleteHabit}
                onEdit={(h) =>
                  setEditingHabit({
                    ...h,
                    subTasks: (h.subTasks || []).map((s) => ({ ...s })),
                  })
                }
                onSelectDate={(h, date) => setInspectedRecord({ habit: h, date })}
              />
            ))}
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 items-start min-w-0">
            <div className="flex w-[300px] xl:w-[315px] shrink-0 h-[calc(100dvh-130px)] min-h-[600px] flex-col rounded-2xl border border-[#23242B] bg-[#17181D] p-3.5 transition-colors shadow-sm">
              <div className="mb-3 flex items-center justify-between px-1 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="h-3.5 w-1 rounded-full bg-emerald-400" />
                  <span className="text-[13px] font-semibold text-zinc-200">
                    Habits
                  </span>
                  <span className="rounded-md bg-[#222329] px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-zinc-400 border border-[#2D2E38]">
                    0
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCustomSubTasks([])
                    setSelectedTemplate('custom')
                    setShowNew(true)
                  }}
                  className="rounded p-1 text-zinc-500 hover:text-zinc-300 hover:bg-[#202127] cursor-pointer"
                  aria-label="Add habit"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div
                onClick={() => {
                  setCustomSubTasks([])
                  setSelectedTemplate('custom')
                  setShowNew(true)
                }}
                className="flex min-h-[90px] items-center justify-center rounded-xl border border-dashed border-[#24252D] p-4 text-[11px] text-zinc-600 hover:border-zinc-500 hover:text-zinc-400 transition-colors cursor-pointer"
              >
                + Add habit
              </div>
            </div>
          </div>
        )
      ) : (
        <HabitsTableList
          habits={habits}
          onDelete={deleteHabit}
          onAddNew={() => {
            setCustomSubTasks([])
            setSelectedTemplate('custom')
            setShowNew(true)
          }}
          onEdit={(h) =>
            setEditingHabit({
              ...h,
              subTasks: (h.subTasks || []).map((s) => ({ ...s })),
            })
          }
        />
      )}

      {/* Past Day Habit History Inspection Drawer */}
      <Drawer open={!!inspectedRecord} onClose={() => setInspectedRecord(null)} width="max-w-[380px]">
        {inspectedRecord && (
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between border-b border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-4 w-1 rounded-full bg-emerald-400" />
                  <h2 className="text-[15px] font-semibold text-zinc-100 text-balance">
                    {inspectedRecord.habit.name}
                  </h2>
                </div>
                <div className="text-[12px] font-medium text-zinc-400 mt-0.5">
                  {new Date(inspectedRecord.date + 'T00:00:00').toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </div>
              </div>
              <button
                onClick={() => setInspectedRecord(null)}
                aria-label="Close"
                className="rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Past Day Progress Summary */}
            {(() => {
              const dayRec = inspectedRecord.habit.records?.[inspectedRecord.date] || {}
              const hasSubs = (inspectedRecord.habit.subTasks || []).length > 0
              const doneCount = Object.keys(dayRec).length
              const total = hasSubs ? inspectedRecord.habit.subTasks.length : 1
              const pct = hasSubs
                ? Math.round((doneCount / total) * 100)
                : dayRec.main
                ? 100
                : 0

              return (
                <div className="space-y-4 px-6 py-5 flex-1 overflow-y-auto">
                  <div className="flex items-center justify-between rounded-xl border border-[#24252D] bg-[#121317] p-3">
                    <span className="text-[12px] text-zinc-400">
                      Completion Status:
                    </span>
                    <span className="rounded-md border border-[#2B2C36] bg-[#191A22] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-400">
                      {hasSubs
                        ? `${doneCount} of ${total} routines (${pct}%)`
                        : pct === 100
                        ? 'Completed (100%)'
                        : 'Not completed (0%)'}
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#23242B] bg-[#121317] p-3 space-y-2">
                    <div className="text-[11px] font-semibold text-zinc-400">
                      Routines Recorded on this date:
                    </div>
                    {hasSubs ? (
                      <div className="space-y-1.5">
                        {inspectedRecord.habit.subTasks.map((sub) => {
                          const done = !!dayRec[sub.id]
                          const time = dayRec[sub.id]
                          return (
                            <div
                              key={sub.id}
                              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[12px] ${
                                done
                                  ? 'border-emerald-500/30 bg-emerald-950/25 text-zinc-200'
                                  : 'border-[#262732] bg-[#18191E] text-zinc-500'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                {done ? (
                                  <CheckCircle2
                                    size={14}
                                    className="text-emerald-400 shrink-0"
                                  />
                                ) : (
                                  <Circle
                                    size={14}
                                    className="text-zinc-600 shrink-0"
                                  />
                                )}
                                <span>{sub.label}</span>
                              </div>
                              {time ? (
                                <span className="rounded border border-[#2F313A] bg-[#22242B] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-zinc-300">
                                  {time}
                                </span>
                              ) : (
                                <span className="font-mono text-[10px] text-zinc-600">
                                  Missed
                                </span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <div
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[12px] ${
                          dayRec.main
                            ? 'border-emerald-500/30 bg-emerald-950/25 text-zinc-200'
                            : 'border-[#262732] bg-[#18191E] text-zinc-500'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {dayRec.main ? (
                            <CheckCircle2
                              size={14}
                              className="text-emerald-400 shrink-0"
                            />
                          ) : (
                            <Circle
                              size={14}
                              className="text-zinc-600 shrink-0"
                            />
                          )}
                          <span>Daily Habit</span>
                        </div>
                        <span className="font-mono text-[10px] text-zinc-400">
                          {dayRec.main
                            ? `Completed at ${dayRec.main}`
                            : 'Not completed'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })()}

            <div className="flex items-center justify-between border-t border-[#23242B] px-6 py-4 bg-[#16171D] shrink-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-zinc-400">
                <CalendarIcon size={12} /> {inspectedRecord.date}
              </div>
              <button
                onClick={() => setInspectedRecord(null)}
                className="rounded-lg bg-white px-4 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Edit Habit Drawer */}
      <Drawer open={!!editingHabit} onClose={closeEditDrawer} width="max-w-[380px]">
        {editingHabit && (
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between border-b border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
              <div className="flex items-center gap-2">
                <Edit3 size={16} className="text-zinc-300" />
                <h2 className="text-[15px] font-semibold text-zinc-100 text-balance">Edit Habit</h2>
              </div>
              <button
                onClick={closeEditDrawer}
                aria-label="Close"
                className="rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5 flex-1 overflow-y-auto">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Habit Name
                </label>
                <input
                  value={editingHabit.name}
                  onChange={(e) =>
                    setEditingHabit({ ...editingHabit, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#2A2B35] bg-[#111215] px-3 py-2 text-[13px] text-zinc-200 outline-none focus:border-[#383A48]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Priority
                </label>
                <CustomSelect
                  value={editingHabit.priority || 'medium'}
                  onChange={(val) =>
                    setEditingHabit({ ...editingHabit, priority: val })
                  }
                  options={[
                    { value: 'high', label: 'High', color: '#F87171' },
                    { value: 'medium', label: 'Medium', color: '#FBBF24' },
                    { value: 'low', label: 'Low', color: '#34D399' },
                  ]}
                />
              </div>

              {/* Sub-habits / Checkpoints in Edit Drawer */}
              <div className="space-y-2">
                <label className="block text-[11px] font-medium text-zinc-400">
                  Sub-habits / Checkpoints ({editingHabit.subTasks?.length || 0})
                </label>

                {/* Input to add custom sub-habit in Edit Drawer */}
                <div className="flex items-center gap-2">
                  <input
                    value={editDrawerNewSub}
                    onChange={(e) => setEditDrawerNewSub(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleEditDrawerAddSub()}
                    placeholder="Type a sub-habit (e.g., Read 15 mins)..."
                    className="flex-1 rounded-lg border border-[#282932] bg-[#111215] px-3 py-1.5 text-[12px] text-zinc-200 outline-none focus:border-[#383A48]"
                  />
                  <button
                    type="button"
                    onClick={handleEditDrawerAddSub}
                    className="flex items-center gap-1 rounded-lg border border-[#2F313A] bg-[#22242B] px-3 py-1.5 text-[12px] font-medium text-zinc-200 hover:bg-[#2A2C35] hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus size={13} /> Add
                  </button>
                </div>

                {/* List of sub-habits in Edit Drawer - Edge to Edge */}
                {(editingHabit.subTasks || []).length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {editingHabit.subTasks.map((st, idx) => {
                      const isEditingThis = editDrawerEditingSubId === st.id
                      return (
                        <div
                          key={st.id || idx}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#272832] bg-[#14151B] px-3 py-2 text-[12px] text-zinc-200"
                        >
                          {isEditingThis ? (
                            <div className="flex flex-1 items-center gap-1.5 min-w-0">
                              <span className="text-zinc-500 font-mono text-[11px] shrink-0">{idx + 1}.</span>
                              <input
                                value={editDrawerEditingSubText}
                                onChange={(e) => setEditDrawerEditingSubText(e.target.value)}
                                autoFocus
                                className="flex-1 min-w-0 rounded border border-[#2F313D] bg-[#0E0F12] px-2 py-0.5 text-[12px] text-zinc-200 outline-none focus:border-[#424555]"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleEditDrawerSaveSubTitle(st.id)
                                  if (e.key === 'Escape') setEditDrawerEditingSubId(null)
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => handleEditDrawerSaveSubTitle(st.id)}
                                className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-black hover:bg-zinc-200 cursor-pointer shrink-0"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditDrawerEditingSubId(null)}
                                className="rounded px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-white cursor-pointer shrink-0"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <span className="text-zinc-500 font-mono text-[11px] shrink-0">{idx + 1}.</span>
                                <span className="truncate text-zinc-200">{st.label}</span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditDrawerEditingSubId(st.id)
                                    setEditDrawerEditingSubText(st.label)
                                  }}
                                  className="rounded p-1 text-zinc-400 hover:text-white hover:bg-[#202129] transition-colors cursor-pointer"
                                  title="Edit sub-habit title"
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEditDrawerRemoveSub(st.id)}
                                  className="rounded p-1 text-zinc-400 hover:text-red-400 hover:bg-[#202129] transition-colors cursor-pointer"
                                  title="Delete sub-habit"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
              <button
                onClick={closeEditDrawer}
                className="rounded-lg border border-[#2A2B35] bg-[#191A20] px-3.5 py-1.5 text-[12px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!editingHabit.name.trim()) return
                  updateHabit(editingHabit.id, {
                    name: editingHabit.name.trim(),
                    priority: editingHabit.priority,
                    subTasks: editingHabit.subTasks || [],
                  })
                  closeEditDrawer()
                }}
                className="rounded-lg bg-white px-4 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer"
              >
                Update Habit
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Create Habit Drawer */}
      <Drawer open={showNew} onClose={closeNewModal} width="max-w-[380px]">
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between border-b border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
            <h2 className="text-[15px] font-semibold text-zinc-100">New Habit</h2>
            <button
              onClick={closeNewModal}
              className="rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="space-y-4 px-6 py-5 flex-1 overflow-y-auto">
            {/* Habit Name */}
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Habit name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createHabit()}
                placeholder="e.g., Namaz, Morning Routine, Reading, Workout..."
                autoFocus
                className="w-full rounded-lg border border-[#2A2B35] bg-[#111215] px-3 py-2 text-[13px] text-zinc-200 outline-none focus:border-[#383A48]"
              />
            </div>

            {/* Priority & Routine Template Dropdowns */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Priority
                </label>
                <CustomSelect
                  value={priority}
                  onChange={setPriority}
                  options={[
                    { value: 'high', label: 'High', color: '#F87171' },
                    { value: 'medium', label: 'Medium', color: '#FBBF24' },
                    { value: 'low', label: 'Low', color: '#34D399' },
                  ]}
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Routine Template
                </label>
                <CustomSelect
                  value={selectedTemplate}
                  onChange={handleTemplateChange}
                  options={Object.entries(allTemplates).map(([k, v]) => ({
                    value: k,
                    label: v.label,
                  }))}
                />
              </div>
            </div>

            {/* Custom Sub-habits Builder */}
            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-zinc-400">
                Sub-habits / Checkpoints ({customSubTasks.length})
              </label>

              {/* Input to add custom sub-habit */}
              <div className="flex items-center gap-2">
                <input
                  value={newSubInput}
                  onChange={(e) => setNewSubInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddModalSub()}
                  placeholder="Type a sub-habit (e.g., Read 15 mins)..."
                  className="flex-1 rounded-lg border border-[#282932] bg-[#111215] px-3 py-1.5 text-[12px] text-zinc-200 outline-none focus:border-[#383A48]"
                />
                <button
                  type="button"
                  onClick={handleAddModalSub}
                  className="flex items-center gap-1 rounded-lg border border-[#2F313A] bg-[#22242B] px-3 py-1.5 text-[12px] font-medium text-zinc-200 hover:bg-[#2A2C35] hover:text-white transition-colors cursor-pointer"
                >
                  <Plus size={13} /> Add
                </button>
              </div>

              {/* List of sub-habits added - Edge to Edge */}
              {customSubTasks.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {customSubTasks.map((st, idx) => {
                    const isEditingThis = editingSubId === st.id
                    return (
                      <div
                        key={st.id || idx}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#272832] bg-[#14151B] px-3 py-2 text-[12px] text-zinc-200"
                      >
                        {isEditingThis ? (
                          <div className="flex flex-1 items-center gap-1.5 min-w-0">
                            <span className="text-zinc-500 font-mono text-[11px] shrink-0">{idx + 1}.</span>
                            <input
                              value={editingSubText}
                              onChange={(e) => setEditingSubText(e.target.value)}
                              autoFocus
                              className="flex-1 min-w-0 rounded border border-[#2F313D] bg-[#0E0F12] px-2 py-0.5 text-[12px] text-zinc-200 outline-none focus:border-[#424555]"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveSubEdit(st.id)
                                if (e.key === 'Escape') setEditingSubId(null)
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveSubEdit(st.id)}
                              className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-black hover:bg-zinc-200 cursor-pointer shrink-0"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSubId(null)}
                              className="rounded px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-white cursor-pointer shrink-0"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span className="text-zinc-500 font-mono text-[11px] shrink-0">{idx + 1}.</span>
                              <span className="truncate text-zinc-200">{st.label}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSubId(st.id)
                                  setEditingSubText(st.label)
                                }}
                                className="rounded p-1 text-zinc-400 hover:text-white hover:bg-[#202129] transition-colors cursor-pointer"
                                title="Edit sub-habit title"
                              >
                                <Edit3 size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveModalSub(st.id)}
                                className="rounded p-1 text-zinc-400 hover:text-red-400 hover:bg-[#202129] transition-colors cursor-pointer"
                                title="Delete sub-habit"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Template Action Row */}
              <div className="pt-1">
                {isCreatingTemplate ? (
                  <div className="flex items-center gap-2">
                    <input
                      value={templateNameInput}
                      onChange={(e) => setTemplateNameInput(e.target.value)}
                      placeholder="Template name..."
                      autoFocus
                      className="flex-1 rounded-lg border border-[#282932] bg-[#111215] px-3 py-1.5 text-[12px] text-zinc-200 outline-none focus:border-[#383A48]"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveTemplate()
                        if (e.key === 'Escape') setIsCreatingTemplate(false)
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleSaveTemplate}
                      className="rounded-lg bg-white px-3 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer shrink-0"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreatingTemplate(false)}
                      className="rounded-lg border border-[#2A2B35] bg-[#191A20] px-3 py-1.5 text-[12px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                ) : isEditingTemplateName && allTemplates[selectedTemplate]?.isCustom ? (
                  <div className="flex items-center gap-2">
                    <input
                      value={editTemplateNameValue}
                      onChange={(e) => setEditTemplateNameValue(e.target.value)}
                      placeholder="New template name..."
                      autoFocus
                      className="flex-1 rounded-lg border border-[#282932] bg-[#111215] px-3 py-1.5 text-[12px] text-zinc-200 outline-none focus:border-[#383A48]"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveRenamedTemplate()
                        if (e.key === 'Escape') setIsEditingTemplateName(false)
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleSaveRenamedTemplate}
                      className="rounded-lg bg-white px-3 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer shrink-0"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingTemplateName(false)}
                      className="rounded-lg border border-[#2A2B35] bg-[#191A20] px-3 py-1.5 text-[12px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    {selectedTemplate === 'custom' ? (
                      customSubTasks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setTemplateNameInput(name.trim() ? `${name.trim()} Routine` : '')
                            setIsCreatingTemplate(true)
                          }}
                          className="flex items-center gap-1.5 text-[11px] font-medium text-amber-400/90 hover:text-amber-300 transition-colors cursor-pointer"
                        >
                          <Sparkles size={12} />
                          <span>Create Routine Template</span>
                        </button>
                      )
                    ) : (
                      allTemplates[selectedTemplate]?.isCustom && (
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const currentTpl = routineTemplates.find((t) => t.id === selectedTemplate)
                                setEditTemplateNameValue(currentTpl?.name || '')
                                setIsEditingTemplateName(true)
                              }}
                              className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                            >
                              <Edit3 size={11} />
                              <span>Rename Template</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteRoutineTemplate(selectedTemplate)
                                setSelectedTemplate('custom')
                              }}
                              className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                            >
                              <Trash2 size={11} />
                              <span>Delete</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              updateRoutineTemplate(selectedTemplate, {
                                subs: customSubTasks.map((s) => ({
                                  id: s.id || 'sub-' + crypto.randomUUID().slice(0, 8),
                                  label: s.label,
                                })),
                              })
                            }}
                            className="flex items-center gap-1 rounded-lg border border-[#2F313A] bg-[#22242B] px-2.5 py-1 text-[11px] font-medium text-emerald-400 hover:bg-[#2A2C35] hover:text-emerald-300 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 size={12} />
                            <span>Update Template</span>
                          </button>
                        </div>
                      )
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
            <button
              onClick={closeNewModal}
              className="rounded-lg border border-[#2A2B35] bg-[#191A20] px-3.5 py-1.5 text-[12px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={createHabit}
              className="rounded-lg bg-white px-4 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer"
            >
              Create Habit
            </button>
          </div>
        </div>
      </Drawer>
    </div>
  )
}
