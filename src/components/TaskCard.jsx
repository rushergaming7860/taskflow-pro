import { CalendarDays, Clock, CalendarClock, Play, Edit3, CheckCircle2, Circle, Trash2, FolderKanban, Repeat } from 'lucide-react'
import useStore from '../store'
import { PriorityTag, Avatar, TimeBar, playCompletionChime, fmtShortDuration, fmtDisplayDate, fmtShortDate } from './ui'
import { useState } from 'react'

export default function TaskCard({ task, onEdit }) {
  const startTimer = useStore((s) => s.startTimer)
  const moveTask = useStore((s) => s.moveTask)
  const deleteTask = useStore((s) => s.deleteTask)
  const projects = useStore((s) => s.projects)
  const [played, setPlayed] = useState(false)
  const [justCompleted, setJustCompleted] = useState(false)

  // Find linked project name if any
  const linkedProject = task.projectId ? projects.find((p) => p.id === task.projectId) : null

  const handlePlay = (e) => {
    e.stopPropagation()
    startTimer(task.id, task.title, { type: 'task', taskId: task.id })
    setPlayed(true)
    setTimeout(() => setPlayed(false), 1500)
  }

  const handleToggleDone = (e) => {
    e.stopPropagation()
    if (task.status === 'done') {
      moveTask(task.id, 'todo')
    } else {
      moveTask(task.id, 'done')
      playCompletionChime()
      setJustCompleted(true)
      setTimeout(() => setJustCompleted(false), 1200)
    }
  }

  const handleDelete = (e) => {
    e.stopPropagation()
    deleteTask(task.id)
  }

  return (
    <div
      onClick={() => onEdit(task)}
      className={`group relative rounded-xl border p-3.5 transition-all duration-200 cursor-pointer shadow-sm ${
        justCompleted
          ? 'border-emerald-500/80 bg-emerald-950/30 shadow-[0_0_18px_rgba(16,185,129,0.3)]'
          : task.status === 'done'
          ? 'border-[#23242B] bg-[#17181D]/80 hover:border-[#323440] hover:bg-[#1A1B22]'
          : 'border-[#282932] bg-[#202127] hover:border-[#3E4050] hover:bg-[#242630]'
      }`}
    >
      {/* Tags row */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={handleToggleDone}
            aria-label={task.status === 'done' ? 'Mark incomplete' : 'Mark done'}
            className="text-zinc-500 hover:text-emerald-400 transition-colors p-0.5 cursor-pointer shrink-0"
            title={task.status === 'done' ? 'Reopen task' : 'Mark done'}
          >
            {task.status === 'done' ? (
              <CheckCircle2 size={15} className="text-emerald-400" />
            ) : (
              <Circle size={15} className="hover:text-emerald-400" />
            )}
          </button>
          <PriorityTag priority={task.priority} />
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handlePlay}
            aria-label="Start timer for task"
            className="shrink-0 rounded-md p-1 text-zinc-400 transition-colors hover:bg-[#2A2B35] hover:text-white cursor-pointer"
            title="Start timer"
          >
            {played ? (
              <Clock size={13} className="text-emerald-400" />
            ) : (
              <Play size={13} />
            )}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(task)
            }}
            aria-label="Edit task"
            className="shrink-0 rounded-md p-1 text-zinc-400 transition-all opacity-0 group-hover:opacity-100 hover:bg-[#2A2B35] hover:text-white cursor-pointer"
            title="Edit task"
          >
            <Edit3 size={13} />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            aria-label="Delete task"
            className="shrink-0 rounded-md p-1 text-zinc-500 transition-all opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
            title="Delete task"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Project Badge if linked */}
      {linkedProject && (
        <div className="mb-1.5 inline-flex items-center gap-1 rounded-md border border-cyan-800/40 bg-cyan-950/30 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
          <FolderKanban size={10} />
          <span className="truncate max-w-[200px]">{linkedProject.name}</span>
        </div>
      )}

      <h4
        className={`text-[13px] font-medium leading-snug break-words break-all transition-colors ${
          task.status === 'done' ? 'text-zinc-500 line-through' : 'text-zinc-100 group-hover:text-white'
        }`}
        style={{ overflowWrap: 'anywhere' }}
      >
        {task.title}
      </h4>

      {/* End Date & Recurrence Row */}
      {(task.deadline || (task.recurrence && task.recurrence !== 'none')) && (
        <div className="mt-2 flex items-center justify-between gap-1.5 text-[10px] text-zinc-400">
          {task.deadline ? (
            <div className="flex items-center gap-1 min-w-0">
              <CalendarClock size={10} className="shrink-0" />
              <span className="truncate">End {fmtDisplayDate(task.deadline)}</span>
            </div>
          ) : (
            <div />
          )}
          {task.recurrence && task.recurrence !== 'none' && (
            <span
              className="inline-flex items-center gap-1 text-[10px] text-zinc-400 font-medium capitalize shrink-0"
              title={`Repeats ${task.recurrence}`}
            >
              <Repeat size={10} className="text-zinc-400" /> {task.recurrence}
            </span>
          )}
        </div>
      )}

      {/* Time spent */}
      <TimeBar spent={task.spentMinutes || 0} target={task.targetMinutes || 60} />

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between border-t border-[#2A2B35] pt-2.5">
        <Avatar initials={task.assignedTo || 'AM'} size={22} />
        <div className="flex items-center gap-1 text-[10px] text-zinc-400">
          <Clock size={10} />
          <span className="tabular-nums font-medium">{fmtShortDuration(task.spentMinutes || 0)}</span> logged
        </div>
      </div>
    </div>
  )
}
