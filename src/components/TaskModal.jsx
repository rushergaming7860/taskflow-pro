import { useEffect, useState } from 'react'
import { X, CalendarDays, Trash2, Flag, Clock, Repeat } from 'lucide-react'
import useStore, { statusColumns, priorityInfo, todayISO } from '../store'
import { Drawer, CustomSelect, CustomDateInput } from './ui'
import RichTextEditor from './RichTextEditor'

export default function TaskModal({ open, onClose, task, presetStatus }) {
  const addTask = useStore((s) => s.addTask)
  const updateTask = useStore((s) => s.updateTask)
  const deleteTask = useStore((s) => s.deleteTask)

  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState('medium')
  const [status, setStatus] = useState('todo')
  const [notes, setNotes] = useState('')
  const [targetMinutes, setTargetMinutes] = useState(60)
  const [deadline, setDeadline] = useState('')
  const [recurrence, setRecurrence] = useState('none') // 'none' | 'daily' | 'weekly'

  useEffect(() => {
    if (!open) return
    setTitle(task?.title || '')
    setPriority(task?.priority || 'medium')
    setStatus(task?.status || presetStatus || 'todo')
    setNotes(task?.notes || '')
    setTargetMinutes(task?.targetMinutes || 60)
    setDeadline(task ? (task.deadline || '') : todayISO())
    setRecurrence(task?.recurrence || 'none')
  }, [open, task, presetStatus])

  const save = () => {
    if (!title.trim()) return
    const payload = {
      title: title.trim(),
      priority,
      status,
      notes,
      targetType: 'hours',
      targetMinutes: Number(targetMinutes) || 60,
      deadline,
      scheduleDate: deadline,
      assignedTo: task?.assignedTo || 'AM',
      spentMinutes: task?.spentMinutes || 0,
      recurrence,
      projectId: task?.projectId || null,
    }

    if (task) {
      updateTask(task.id, payload)
    } else {
      addTask({
        id: 'task_' + Date.now(),
        ...payload,
        createdAt: Date.now(),
      })
    }
    onClose()
  }

  const handleStartTimer = () => {
    if (!title.trim()) return
    const id = task?.id || 'task_' + Date.now()
    const payload = {
      title: title.trim(),
      priority,
      status: 'in_progress',
      notes,
      targetType,
      targetMinutes: Number(targetMinutes) || 60,
      deadline,
      scheduleDate,
      assignedTo,
      spentMinutes: Number(spentMinutes) || 0,
    }
    if (task) {
      updateTask(task.id, payload)
    } else {
      addTask({ id, ...payload, createdAt: Date.now() })
    }
    startTimer(id, title.trim(), { type: 'task', taskId: id })
    onClose()
  }

  return (
    <Drawer open={open} onClose={onClose} width="max-w-[380px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
        <div>
          <h2 className="text-[15px] font-semibold text-zinc-100">
            {task ? 'Edit Task' : 'New Task'}
          </h2>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {task ? 'Edit task details.' : 'Add a new task.'}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-[#22242B] hover:text-white cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <div className="space-y-3.5 px-5 py-4 flex-1 overflow-y-auto">
        {/* Title */}
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            Task Name
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Design homepage, Review PR..."
            autoFocus
            className="w-full rounded-lg border border-[#2A2B35] bg-[#121216] px-3 py-2 text-[13px] font-medium text-zinc-100 outline-none transition-all focus:border-[#3B3D4D] placeholder:text-zinc-600"
          />
        </div>

        {/* Priority & Status */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
              <Flag size={11} /> Priority
            </label>
            <CustomSelect
              value={priority}
              onChange={setPriority}
              options={Object.entries(priorityInfo).map(([k, v]) => ({
                value: k,
                label: v.label,
                color: v.color,
              }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">Status</label>
            <CustomSelect
              value={status}
              onChange={setStatus}
              options={statusColumns.map((c) => ({
                value: c.key,
                label: c.label,
                color: c.color,
              }))}
            />
          </div>
        </div>

        {/* Repeat & End Date */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
              <Repeat size={11} /> Repeat
            </label>
            <CustomSelect
              value={recurrence}
              onChange={setRecurrence}
              options={[
                { value: 'none', label: 'No repeat' },
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
              ]}
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
              <CalendarDays size={11} /> End Date
            </label>
            <CustomDateInput
              value={deadline}
              onChange={setDeadline}
              placeholder="Pick date"
            />
          </div>
        </div>

        {/* Time Estimate */}
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
            <Clock size={11} /> Time Estimate
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <input
                type="number"
                min={0}
                value={targetMinutes}
                onChange={(e) => setTargetMinutes(Number(e.target.value))}
                placeholder="60"
                className="w-full h-[36px] rounded-lg border border-[#2A2B35] bg-[#121317] pl-3 pr-11 text-[12px] font-medium text-zinc-100 outline-none focus:border-[#383A48] tabular-nums"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-500 font-mono">
                mins
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {[15, 30, 60, 120].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setTargetMinutes(mins)}
                  className={`h-[36px] px-2 rounded-lg border text-[10px] font-mono transition-colors cursor-pointer ${
                    targetMinutes === mins
                      ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 font-semibold'
                      : 'border-[#2A2B35] bg-[#121317] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-400">
            Notes
          </label>
          <RichTextEditor value={notes} onChange={setNotes} placeholder="Add notes..." />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
        {task ? (
          <button
            onClick={() => { deleteTask(task.id); onClose() }}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-red-400 transition-colors hover:bg-red-500/10 cursor-pointer"
          >
            <Trash2 size={13} /> Delete
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="rounded-lg border border-[#2B2D38] bg-[#191A22] px-3.5 py-1.5 text-[12px] font-medium text-zinc-400 transition-colors hover:bg-[#22242F] hover:text-zinc-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={save}
            className="rounded-lg bg-white px-4 py-1.5 text-[12px] font-semibold text-black transition-colors hover:bg-zinc-200 shadow-sm cursor-pointer"
          >
            {task ? 'Save' : 'Create'}
          </button>
        </div>
      </div>
    </Drawer>
  )
}
