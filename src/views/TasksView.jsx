import { useState, useMemo, useRef, useEffect } from 'react'
import {
  List as ListIcon,
  Plus,
  Columns3,
  CheckCircle2,
  Search,
  RotateCcw,
  X,
  ChevronDown,
  Check,
  Edit3,
  Play,
  Trash2,
  FolderKanban,
} from 'lucide-react'
import useStore, { statusColumns, todayISO } from '../store'
import TaskCard from '../components/TaskCard'
import TaskModal from '../components/TaskModal'
import CustomDatePicker from '../components/CustomDatePicker'
import { PriorityTag, Avatar, fmtShortDuration, fmtDisplayDate, StatusBadge, playCompletionChime } from '../components/ui'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  useDroppable,
} from '@dnd-kit/core'
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

function CustomPriorityDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const options = [
    { key: 'all', label: 'All Priorities', color: '#94A3B8' },
    { key: 'high', label: 'High', color: '#F87171' },
    { key: 'medium', label: 'Medium', color: '#FBBF24' },
    { key: 'low', label: 'Low', color: '#34D399' },
  ]

  const selected = options.find((o) => o.key === value) || options[0]

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex h-[34px] items-center gap-2 rounded-lg border border-[#2A2B35] bg-[#141519] px-2.5 text-[11px] font-medium text-zinc-300 hover:border-[#383A48] hover:text-white transition-colors cursor-pointer shadow-xs"
      >
        <span
          className="size-1.5 rounded-full shrink-0"
          style={{ background: selected.color }}
        />
        <span>{selected.label}</span>
        <ChevronDown
          size={12}
          className={`text-zinc-400 transition-transform duration-150 ml-0.5 ${open ? 'rotate-180 text-white' : ''}`}
        />
      </button>

      {open && (
        <div className="anim-scale absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-[95] min-w-[135px] rounded-xl border border-[#2B2D3A] bg-[#16171E] p-1 shadow-2xl">
          {options.map((opt) => {
            const isSel = opt.key === value
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  onChange(opt.key)
                  setOpen(false)
                }}
                className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-[#22242D] text-white'
                    : 'text-zinc-300 hover:bg-[#1E1F27] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="size-2 rounded-full shrink-0"
                    style={{ background: opt.color }}
                  />
                  <span>{opt.label}</span>
                </div>
                {isSel && <Check size={12} className="text-emerald-400 shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function SortableCard({ task, onEdit }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 50 : 1,
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="touch-none">
      <TaskCard task={task} onEdit={onEdit} />
    </div>
  )
}

function KanbanColumn({
  col,
  colTasks,
  onEditTask,
  openNewInCol,
  setModal,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: col.key,
  })

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-1 min-w-[260px] h-[calc(100dvh-130px)] min-h-[600px] flex-col rounded-2xl border p-3.5 transition-colors shadow-sm ${
        isOver
          ? 'border-[#38BDF8]/60 bg-[#161B24]'
          : 'border-[#23242B] bg-[#17181D]'
      }`}
    >
      <div className="mb-3 flex items-center justify-between px-1 shrink-0">
        <div className="flex items-center gap-2">
          <span
            className="h-3.5 w-1 rounded-full"
            style={{ background: col.color }}
          />
          <span className="text-[13px] font-semibold text-zinc-200">
            {col.label}
          </span>
          <span className="rounded-md bg-[#222329] px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-zinc-400 border border-[#2D2E38]">
            {colTasks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => openNewInCol(col.key)}
          className="rounded p-1 text-zinc-500 hover:text-zinc-300 hover:bg-[#202127] cursor-pointer"
          aria-label="Add task"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        <SortableContext
          items={colTasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-2 min-h-[90px]">
            {colTasks.map((task) => (
              <SortableCard
                key={task.id}
                task={task}
                onEdit={onEditTask || ((t) => setModal({ open: true, task: t }))}
              />
            ))}

            {colTasks.length === 0 && !isOver && (
              <div
                onClick={() => openNewInCol(col.key)}
                className="flex flex-1 min-h-[90px] items-center justify-center rounded-xl border border-dashed border-[#24252D] p-4 text-[11px] text-zinc-600 hover:border-zinc-500 hover:text-zinc-400 transition-colors cursor-pointer"
              >
                + Add task
              </div>
            )}
          </div>
        </SortableContext>
      </div>
    </div>
  )
}

function Kanban({ tasks, onEditTask }) {
  const reorderTasks = useStore((s) => s.reorderTasks)
  const moveTask = useStore((s) => s.moveTask)
  const [modal, setModal] = useState(null) // { open, task }
  const [activeTask, setActiveTask] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  )

  const findTask = (id) => tasks.find((t) => t.id === id)

  const getDestinationStatus = (overId) => {
    if (!overId) return null
    if (statusColumns.some((c) => c.key === overId)) {
      return overId
    }
    const overTask = tasks.find((t) => t.id === overId)
    if (overTask) {
      return overTask.status
    }
    return null
  }

  const handleDragStart = (e) => setActiveTask(findTask(e.active.id))

  const handleDragOver = (e) => {
    const { active, over } = e
    if (!over) return
    const activeItem = findTask(active.id)
    if (!activeItem) return

    const destCol = getDestinationStatus(over.id)
    if (destCol && activeItem.status !== destCol) {
      reorderTasks(active.id, over.id, destCol)
    }
  }

  const handleDragEnd = (e) => {
    const { active, over } = e
    if (over && active.id !== over.id) {
      const activeItem = findTask(active.id)
      const destCol = getDestinationStatus(over.id)
      if (activeItem) {
        reorderTasks(active.id, over.id, destCol || activeItem.status)
        if (destCol === 'done' && activeItem.status !== 'done') {
          playCompletionChime()
        }
      }
    } else if (over && active.id === over.id) {
      const destCol = getDestinationStatus(over.id)
      const activeItem = findTask(active.id)
      if (activeItem && destCol && activeItem.status !== destCol) {
        moveTask(activeItem.id, destCol)
      }
    }
    setActiveTask(null)
  }

  const openNewInCol = (colKey) => {
    setModal({ open: true, task: null, presetStatus: colKey })
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveTask(null)}
      >
        <div className="flex gap-4 overflow-x-auto pb-3 no-scrollbar min-w-0">
          {statusColumns.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key)
            return (
              <KanbanColumn
                key={col.key}
                col={col}
                colTasks={colTasks}
                onEditTask={onEditTask}
                openNewInCol={openNewInCol}
                setModal={setModal}
                activeTask={activeTask}
              />
            )
          })}
        </div>
        <DragOverlay>
          {activeTask ? (
            <div className="rotate-1 scale-102 shadow-2xl">
              <TaskCard task={activeTask} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <TaskModal
        open={modal?.open || false}
        onClose={() => setModal(null)}
        task={modal?.task}
        presetStatus={modal?.presetStatus}
      />
    </>
  )
}

function CompletedHistoryCards({ tasks, onEdit }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-emerald-400" />
          <h2 className="text-[14px] font-semibold text-zinc-100">
            Completed Tasks Archive
          </h2>
          <span className="rounded-md border border-[#2D2E37] bg-[#222329] px-2 py-0.5 font-mono tabular-nums text-[11px] text-zinc-300">
            {tasks.length} completed
          </span>
        </div>
        <div className="text-[11px] text-zinc-500 font-mono tabular-nums">
          Total: {fmtShortDuration(tasks.reduce((a, t) => a + (t.spentMinutes || 0), 0))} logged
        </div>
      </div>

      {tasks.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tasks.map((task) => (
            <div
              key={task.id}
              onClick={() => onEdit(task)}
              className="group flex flex-col justify-between rounded-2xl border border-[#24252D] bg-[#18191E] p-4 transition-colors hover:border-[#383A48] cursor-pointer shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-3.5 w-1 rounded-full bg-emerald-400 shrink-0" />
                    <span className="text-[13px] font-semibold text-zinc-200 truncate group-hover:text-white">
                      {task.title}
                    </span>
                  </div>
                  <PriorityTag priority={task.priority} />
                </div>

                <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] text-zinc-500">
                  <span>End: {fmtDisplayDate(task.deadline || task.scheduleDate) || 'Completed'}</span>
                  <span>{fmtShortDuration(task.spentMinutes || 0)} logged</span>
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between border-t border-[#23242B] pt-2.5 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1 font-medium text-emerald-400">
                    <CheckCircle2 size={13} /> Completed
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      useStore.getState().moveTask(task.id, 'in_progress')
                    }}
                    className="flex items-center gap-1 rounded-md border border-[#2B2C36] bg-[#141519] px-2 py-0.5 text-[9px] font-medium text-zinc-400 hover:text-white hover:border-[#383A48] transition-colors cursor-pointer"
                    title="Reopen task to In Progress"
                  >
                    <RotateCcw size={10} /> Reopen
                  </button>
                </div>
                <Avatar initials={task.assignedTo || 'AM'} size="sm" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#282932] bg-[#16171D]/40 p-12 text-center text-[12px] text-zinc-500">
          No completed tasks in history.
        </div>
      )}
    </div>
  )
}

function ListView({ tasks, onEditTask }) {
  const startTimer = useStore((s) => s.startTimer)
  const deleteTask = useStore((s) => s.deleteTask)
  const projects = useStore((s) => s.projects)

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#23242B] bg-[#17181D]">
      {/* Table header with equal spacing between Status, Priority, and End Date */}
      <div className="grid min-w-[760px] grid-cols-[minmax(260px,1fr)_125px_125px_125px_150px] items-center border-b border-[#23242B] bg-[#141519] px-4 py-2.5 text-[11px] font-semibold text-zinc-400">
        <div>Task</div>
        <div>Status</div>
        <div>Priority</div>
        <div>End Date</div>
        <div className="text-right pr-1">Time & Actions</div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-[#202128]">
        {tasks.map((task) => {
          const linkedProj = task.projectId ? projects.find((p) => p.id === task.projectId) : null
          return (
            <div
              key={task.id}
              className="group grid min-w-[760px] grid-cols-[minmax(260px,1fr)_125px_125px_125px_150px] items-center px-4 py-3 text-[12px] transition-colors hover:bg-[#1E1F25]"
            >
              <div className="flex items-center gap-3 pr-4 min-w-0">
                <Avatar initials={task.assignedTo || 'AM'} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-medium text-zinc-200 group-hover:text-white truncate">
                      {task.title}
                    </span>
                    {linkedProj && (
                      <span className="inline-flex items-center gap-1 rounded bg-cyan-950/40 border border-cyan-800/40 px-1.5 py-0.2 text-[9px] font-medium text-cyan-300 shrink-0">
                        <FolderKanban size={9} /> {linkedProj.name}
                      </span>
                    )}
                  </div>
                  {task.notes && (
                    <div className="line-clamp-1 text-[11px] text-zinc-500">
                      {task.notes.replace(/<[^>]*>/g, '')}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <StatusBadge status={task.status} />
              </div>
              <div>
                <PriorityTag priority={task.priority} />
              </div>
              <div className="font-mono text-[11px] text-zinc-400">
                {fmtDisplayDate(task.deadline || task.scheduleDate) || '—'}
              </div>
              <div className="flex items-center justify-end gap-2.5 pr-1">
                <span className="font-mono text-[12px] tabular-nums text-zinc-300">
                  {fmtShortDuration(task.spentMinutes || 0)}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      startTimer(task.id, task.title, { type: 'task', taskId: task.id })
                    }}
                    className="rounded-md p-1.5 text-zinc-400 hover:text-white hover:bg-[#2A2B35] transition-colors cursor-pointer"
                    title="Start timer"
                    aria-label="Start timer"
                  >
                    <Play size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onEditTask(task)
                    }}
                    className="rounded-md p-1.5 text-zinc-400 hover:text-white hover:bg-[#2A2B35] transition-colors cursor-pointer"
                    title="Edit task"
                    aria-label="Edit task"
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteTask(task.id)
                    }}
                    className="rounded-md p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    title="Delete task"
                    aria-label="Delete task"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          )
        })}

        {tasks.length === 0 && (
          <div className="p-8 text-center text-[12px] text-zinc-500">
            No tasks found for the selected filter.
          </div>
        )}
      </div>
    </div>
  )
}

export default function TasksView() {
  const tasks = useStore((s) => s.tasks)
  const taskView = useStore((s) => s.taskView)
  const setTaskView = useStore((s) => s.setTaskView)
  const [modal, setModal] = useState(null)

  // Timeline / Date filter state
  const [timeFilter, setTimeFilter] = useState('all') // 'all' | 'today' | 'week' | 'history'
  const [specificDate, setSpecificDate] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')

  // Filter tasks based on search, priority, timeline or specific chosen date
  const filteredTasks = useMemo(() => {
    let list = tasks

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.notes && t.notes.toLowerCase().includes(q))
      )
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      list = list.filter((t) => t.priority === priorityFilter)
    }

    const todayStr = todayISO()

    // Week boundaries
    const today = new Date()
    const day = (today.getDay() + 6) % 7
    const mon = new Date(today)
    mon.setDate(today.getDate() - day)
    const sun = new Date(mon)
    sun.setDate(mon.getDate() + 6)
    const monStr = mon.toISOString().split('T')[0]
    const sunStr = sun.toISOString().split('T')[0]

    // If user picked a specific date in the calendar input
    if (specificDate) {
      return list.filter(
        (t) => t.scheduleDate === specificDate || t.deadline === specificDate
      )
    }

    if (timeFilter === 'today') {
      return list.filter(
        (t) => t.scheduleDate === todayStr || t.deadline === todayStr
      )
    } else if (timeFilter === 'week') {
      return list.filter((t) => {
        const d = t.scheduleDate || t.deadline
        return d && d >= monStr && d <= sunStr
      })
    } else if (timeFilter === 'history') {
      return list.filter((t) => t.status === 'done')
    }

    return list
  }, [tasks, timeFilter, specificDate, searchQuery, priorityFilter])

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100">Tasks</h1>
          <p className="text-[12px] text-zinc-400">
            Plan, track, and finish your work.
          </p>
        </div>
        {/* Search, Board / List switcher & New Task Action */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Search Input */}
          <div className="flex h-[34px] items-center gap-1.5 rounded-lg border border-[#24252D] bg-[#141519] px-2.5 text-[11px]">
            <Search size={12} className="text-zinc-400 shrink-0" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-28 sm:w-36 bg-transparent text-zinc-200 placeholder:text-zinc-500 outline-none text-[11px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
                aria-label="Clear search"
              >
                <X size={11} />
              </button>
            )}
          </div>

          <div className="flex h-[34px] w-[136px] items-center rounded-lg border border-[#24252D] bg-[#141519] p-0.5">
            {[
              { k: 'kanban', Icon: Columns3, label: 'Board' },
              { k: 'list', Icon: ListIcon, label: 'List' },
            ].map(({ k, Icon, label }) => (
              <button
                key={k}
                onClick={() => setTaskView(k)}
                className={`flex-1 h-full flex items-center justify-center gap-1.5 rounded-md text-[11px] font-medium border transition-all duration-200 ease-out cursor-pointer ${
                  taskView === k
                    ? 'bg-[#22242B] text-white border-[#323544] shadow-sm'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-[#1B1C22]/50'
                }`}
              >
                <Icon size={12} /> {label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setModal({ open: true, task: null })}
            className="flex h-[34px] w-[130px] items-center justify-center gap-1.5 rounded-lg bg-white text-[11px] font-semibold text-black transition-colors hover:bg-zinc-200 shadow-sm cursor-pointer"
          >
            <Plus size={13} /> New Task
          </button>
        </div>
      </div>

      {/* Timeline Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#24252D] bg-[#17181D] px-3.5 py-2">
        {/* Quick filter tabs */}
        <div className="flex flex-wrap items-center gap-1">
          {[
            { k: 'all', label: 'All' },
            { k: 'today', label: 'Today' },
            { k: 'week', label: 'This Week' },
            { k: 'history', label: 'Completed' },
          ].map(({ k, label }) => (
            <button
              key={k}
              onClick={() => {
                setTimeFilter(k)
                setSpecificDate('')
              }}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                timeFilter === k && !specificDate
                  ? 'bg-[#22242B] text-white border border-[#2F313A]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Priority filter & Custom Date Picker */}
        <div className="flex items-center gap-2">
          {/* Custom Dark SaaS Priority dropdown */}
          <CustomPriorityDropdown
            value={priorityFilter}
            onChange={setPriorityFilter}
          />

          <CustomDatePicker
            value={specificDate}
            onChange={(dateStr) => {
              setSpecificDate(dateStr)
              if (dateStr) setTimeFilter('all')
            }}
            placeholder={todayISO()}
          />
          <span className="text-[11px] font-mono tabular-nums text-zinc-500 pl-0.5">
            {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Main Task View - If Completed History is selected, show only Done tasks */}
      {timeFilter === 'history' ? (
        taskView === 'list' ? (
          <ListView
            tasks={filteredTasks}
            onEditTask={(t) => setModal({ open: true, task: t })}
          />
        ) : (
          <CompletedHistoryCards
            tasks={filteredTasks}
            onEdit={(t) => setModal({ open: true, task: t })}
          />
        )
      ) : taskView === 'kanban' ? (
        <Kanban
          tasks={filteredTasks}
          onEditTask={(t) => setModal({ open: true, task: t })}
        />
      ) : (
        <ListView
          tasks={filteredTasks}
          onEditTask={(t) => setModal({ open: true, task: t })}
        />
      )}

      <TaskModal
        open={modal?.open || false}
        onClose={() => setModal(null)}
        task={modal?.task}
      />
    </div>
  )
}
