import { useState } from 'react'
import {
  Plus,
  ChevronRight,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  X,
  Play,
  Square,
  Trash2,
  ChevronDown,
  GripVertical,
  Columns3,
  List as ListIcon,
} from 'lucide-react'
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  verticalListSortingStrategy,
  arrayMove,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import useStore from '../store'
import { TimeBar, fmtShortDuration, fmtDisplayDate, Drawer, CustomDateInput, playCompletionChime } from '../components/ui'

const STEP_COLORS = ['#38BDF8', '#818CF8', '#FB923C', '#34D399', '#A78BFA']

function SortableVerticalStepItem({
  step,
  index,
  totalSteps,
  proj,
  isActive,
  isNextUp,
  toggleStep,
  toggleStepTimer,
  setEditingStep,
  updateProject,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
    zIndex: isDragging ? 50 : 1,
  }

  // Slim compact card for completed step in Board view
  if (step.completed) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="flex w-full flex-col items-center shrink-0"
      >
        <div className="group relative flex w-full items-center justify-between gap-2 rounded-xl border border-[#23242B] bg-[#16171D]/60 px-2.5 py-2 transition-all hover:border-[#323440] hover:bg-[#191A22]">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="cursor-grab active:cursor-grabbing p-0.5 text-zinc-600 hover:text-zinc-300 transition-colors shrink-0 opacity-40 group-hover:opacity-100"
              title="Drag to reorder step"
              aria-label="Drag to reorder step"
            >
              <GripVertical size={12} />
            </button>
            <span className="flex size-4 items-center justify-center rounded border border-[#262730] bg-[#141519] text-[9px] font-semibold shrink-0 text-zinc-500">
              {index + 1}
            </span>
            <span className="text-[11px] font-medium text-zinc-500 line-through truncate">
              {step.name}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* Action buttons visible on hover */}
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() =>
                  setEditingStep({ projectId: proj.id, step: { ...step } })
                }
                className="rounded p-1 text-zinc-500 transition-colors hover:bg-[#22242B] hover:text-zinc-300 cursor-pointer"
                title="Edit step"
                aria-label="Edit step"
              >
                <Edit3 size={11} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const updated = proj.steps.filter((s) => s.id !== step.id)
                  updateProject(proj.id, { steps: updated })
                }}
                className="rounded p-1 text-zinc-500 transition-colors hover:bg-red-950/20 hover:text-red-400 cursor-pointer"
                title="Delete step"
                aria-label="Delete step"
              >
                <Trash2 size={11} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleStep(proj.id, step)}
              className="cursor-pointer transition-transform hover:scale-110 p-0.5"
              title="Mark pending"
              aria-label="Mark pending"
            >
              <CheckCircle2 size={16} className="text-emerald-400" />
            </button>
          </div>
        </div>

        {/* Down arrow between steps in vertical board view */}
        {index < totalSteps - 1 && (
          <div className="flex items-center justify-center py-1 text-zinc-600">
            <ChevronDown size={15} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex w-full flex-col items-center shrink-0"
    >
      <div
        className={`group relative w-full rounded-xl border p-3 transition-all ${
          isNextUp
            ? 'border-zinc-500/40 bg-[#252731] shadow-xs'
            : 'border-[#282932] bg-[#202127] hover:border-[#363844]'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {/* Grip handle for drag reorder */}
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="cursor-grab active:cursor-grabbing p-0.5 text-zinc-500 hover:text-zinc-200 transition-colors"
              title="Drag to reorder step"
              aria-label="Drag to reorder step"
            >
              <GripVertical size={13} />
            </button>
            <span
              className="flex size-5 items-center justify-center rounded-md border border-[#2D2E38] bg-[#181920] text-[10px] font-semibold"
              style={{ color: STEP_COLORS[index % STEP_COLORS.length] }}
            >
              {index + 1}
            </span>
            {isNextUp && (
              <span className="flex items-center rounded border border-zinc-700/60 bg-[#191A20] px-1.5 py-0.5 text-[9px] font-medium text-zinc-300">
                Next Up
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleStep(proj.id, step)}
            className="cursor-pointer transition-transform hover:scale-110"
            title="Mark completed"
            aria-label="Mark completed"
          >
            <Circle size={16} className="text-zinc-600 group-hover:text-zinc-500" />
          </button>
        </div>

        <div className="text-[12px] font-medium text-zinc-200 group-hover:text-white truncate">
          {step.name}
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500 font-mono">
          <span>{fmtShortDuration(step.spentMinutes || 0)}</span>
          {step.deadline && <span>Due {fmtDisplayDate(step.deadline)}</span>}
        </div>

        {/* Quick Actions */}
        <div className="mt-2 flex gap-1.5">
          <button
            type="button"
            onClick={() => toggleStepTimer(proj, step)}
            className={`flex flex-1 items-center justify-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
              isActive
                ? 'border-red-500/40 bg-red-950/40 text-red-300 hover:bg-red-900/50 hover:border-red-500/60'
                : 'border-[#2D2E38] bg-[#181920] text-zinc-300 hover:bg-[#252630]'
            }`}
            title={isActive ? 'Click to stop timer and save logged time' : 'Start focus timer'}
          >
            {isActive ? (
              <>
                <Square size={10} className="fill-red-400 text-red-400" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play size={10} />
                <span>Start</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              setEditingStep({ projectId: proj.id, step: { ...step } })
            }
            className="rounded-md border border-[#2D2E38] bg-[#181920] px-2 py-1 text-[10px] text-zinc-400 transition-colors hover:text-zinc-200 hover:bg-[#252630] cursor-pointer"
            title="Edit step"
            aria-label="Edit step"
          >
            <Edit3 size={10} />
          </button>
          <button
            type="button"
            onClick={() => {
              const updated = proj.steps.filter((s) => s.id !== step.id)
              updateProject(proj.id, { steps: updated })
            }}
            className="rounded-md border border-[#2D2E38] bg-[#181920] px-2 py-1 text-[10px] text-zinc-500 transition-colors hover:text-red-400 hover:border-red-800/40 hover:bg-red-950/20 cursor-pointer"
            title="Delete step"
            aria-label="Delete step"
          >
            <Trash2 size={10} />
          </button>
        </div>
      </div>

      {/* Down arrow between steps in vertical board view */}
      {index < totalSteps - 1 && (
        <div className="flex items-center justify-center py-1.5 text-zinc-600">
          <ChevronDown size={15} />
        </div>
      )}
    </div>
  )
}

function SortableStepItem({
  step,
  index,
  totalSteps,
  proj,
  isActive,
  isNextUp,
  toggleStep,
  toggleStepTimer,
  setEditingStep,
  updateProject,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex w-full flex-col items-center gap-2 lg:flex-row lg:w-auto shrink-0"
    >
      <div
        className={`group relative w-full rounded-xl border p-3 transition-colors lg:w-48 ${
          step.completed
            ? 'border-[#23242B] bg-[#16171D]/70 hover:border-[#323440]'
            : isNextUp
            ? 'border-zinc-500/40 bg-[#252731] shadow-xs'
            : 'border-[#282932] bg-[#202127] hover:border-[#363844]'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {/* Grip handle for drag reorder */}
            <button
              type="button"
              {...attributes}
              {...listeners}
              className="cursor-grab active:cursor-grabbing p-0.5 text-zinc-500 hover:text-zinc-200 transition-colors"
              title="Drag to reorder step"
            >
              <GripVertical size={13} />
            </button>
            <span
              className="flex h-5 w-5 items-center justify-center rounded-md border border-[#2D2E38] bg-[#181920] text-[10px] font-semibold"
              style={{ color: STEP_COLORS[index % STEP_COLORS.length] }}
            >
              {index + 1}
            </span>
            {isNextUp && !step.completed && (
              <span className="flex items-center rounded border border-zinc-700/60 bg-[#191A20] px-1.5 py-0.5 text-[9px] font-medium text-zinc-300">
                Next Up
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleStep(proj.id, step)}
            className="cursor-pointer transition-transform hover:scale-110"
            title={step.completed ? 'Mark pending' : 'Mark completed'}
          >
            {step.completed ? (
              <CheckCircle2 size={16} className="text-emerald-400" />
            ) : (
              <Circle size={16} className="text-zinc-600 group-hover:text-zinc-500" />
            )}
          </button>
        </div>

        <div
          className={`text-[12px] font-medium truncate ${
            step.completed
              ? 'text-zinc-500 line-through'
              : 'text-zinc-200 group-hover:text-white'
          }`}
        >
          {step.name}
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500 font-mono">
          <span>{fmtShortDuration(step.spentMinutes || 0)}</span>
          {step.deadline && <span>Due {fmtDisplayDate(step.deadline)}</span>}
        </div>

        {/* Quick Actions */}
        <div className="mt-2 flex gap-1.5">
          <button
            type="button"
            onClick={() => toggleStepTimer(proj, step)}
            className={`flex flex-1 items-center justify-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
              isActive
                ? 'border-red-500/40 bg-red-950/40 text-red-300 hover:bg-red-900/50 hover:border-red-500/60'
                : 'border-[#2D2E38] bg-[#181920] text-zinc-300 hover:bg-[#252630]'
            }`}
            title={isActive ? 'Click to stop timer and save logged time' : 'Start focus timer'}
          >
            {isActive ? (
              <>
                <Square size={10} className="fill-red-400 text-red-400" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play size={10} />
                <span>Start</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              setEditingStep({ projectId: proj.id, step: { ...step } })
            }
            className="rounded-md border border-[#2D2E38] bg-[#181920] px-2 py-1 text-[10px] text-zinc-400 transition-colors hover:text-zinc-200 hover:bg-[#252630] cursor-pointer"
            title="Edit step"
          >
            <Edit3 size={10} />
          </button>
          <button
            type="button"
            onClick={() => {
              const updated = proj.steps.filter((s) => s.id !== step.id)
              updateProject(proj.id, { steps: updated })
            }}
            className="rounded-md border border-[#2D2E38] bg-[#181920] px-2 py-1 text-[10px] text-zinc-500 transition-colors hover:text-red-400 hover:border-red-800/40 hover:bg-red-950/20 cursor-pointer"
            title="Delete step"
          >
            <Trash2 size={10} />
          </button>
        </div>
      </div>

      {index < totalSteps - 1 && (
        <div className="flex items-center text-zinc-600">
          <ChevronRight size={15} className="hidden lg:block" />
          <div className="h-4 w-px bg-[#262730] lg:hidden" />
        </div>
      )}
    </div>
  )
}

function ProjectBoardColumn({
  proj,
  isStepTimerActive,
  toggleStep,
  toggleStepTimer,
  setEditingStep,
  updateProject,
  deleteProject,
  addingStepTo,
  setAddingStepTo,
  newStepName,
  setNewStepName,
  handleAddStep,
  sensors,
  handleStepDragEnd,
}) {
  const completedSteps = proj.steps.filter((s) => s.completed).length
  const totalSteps = proj.steps.length
  const pct = totalSteps ? Math.round((completedSteps / totalSteps) * 100) : 0
  const isAdding = addingStepTo === proj.id

  return (
    <div className="flex w-[300px] xl:w-[315px] shrink-0 h-[calc(100dvh-130px)] min-h-[600px] flex-col rounded-2xl border border-[#24252D] bg-[#18191E] p-4 transition-colors hover:border-[#323440] shadow-sm">
      {/* Project Header Row */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className="h-4 w-1 rounded-full shrink-0"
            style={{
              background: pct === 100 ? '#34D399' : pct > 0 ? '#FB923C' : '#71717A',
            }}
          />
          <h3 className="text-[14px] font-semibold text-zinc-100 truncate" title={proj.name}>
            {proj.name}
          </h3>
          <span className="rounded-md border border-[#2A2B35] bg-[#16171D] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-300 shrink-0">
            {pct}%
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setAddingStepTo(isAdding ? null : proj.id)}
            aria-label="Add step"
            className="flex items-center gap-1 rounded-lg border border-[#2F313A] bg-[#22242B] px-2 py-1 text-[10px] font-medium text-zinc-300 hover:bg-[#2A2C35] hover:text-white transition-colors cursor-pointer"
          >
            <Plus size={11} /> Add Step
          </button>
          <button
            type="button"
            onClick={() => deleteProject(proj.id)}
            aria-label="Delete project"
            className="rounded p-1 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
            title="Delete project"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Progress bar - Exactly same as list view */}
      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#181920] border border-[#252630] shrink-0">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: pct === 100 ? '#34D399' : '#D4D4D8',
          }}
        />
      </div>

      {/* Steps List (Vertical with down arrows, scrollable inside column) */}
      <div className="mt-3.5 flex-1 overflow-y-auto no-scrollbar">
        {totalSteps > 0 ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={(event) => handleStepDragEnd(proj, event)}
          >
            <SortableContext
              items={proj.steps.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col items-center">
                {(() => {
                  const nextUpStepId = proj.steps.find((s) => !s.completed)?.id
                  return proj.steps.map((step, i) => (
                    <SortableVerticalStepItem
                      key={step.id}
                      step={step}
                      index={i}
                      totalSteps={totalSteps}
                      proj={proj}
                      isActive={isStepTimerActive(proj.id, step.id)}
                      isNextUp={step.id === nextUpStepId}
                      toggleStep={toggleStep}
                      toggleStepTimer={toggleStepTimer}
                      setEditingStep={setEditingStep}
                      updateProject={updateProject}
                    />
                  ))
                })()}
              </div>
            </SortableContext>
          </DndContext>
        ) : (
          <div
            onClick={() => setAddingStepTo(proj.id)}
            className="flex min-h-[90px] items-center justify-center rounded-xl border border-dashed border-[#24252D] p-4 text-[11px] text-zinc-500 hover:border-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            + Add step
          </div>
        )}
      </div>

      {/* Inline Add Step Form */}
      {isAdding && (
        <div className="mt-3 flex items-center gap-1.5 shrink-0">
          <input
            value={newStepName}
            onChange={(e) => setNewStepName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddStep(proj.id)
            }}
            placeholder="Step name..."
            autoFocus
            className="flex-1 rounded-lg border border-[#2D2E3A] bg-[#121318] px-2.5 py-1.5 text-[11px] text-zinc-200 outline-none focus:border-[#3E4152] placeholder:text-zinc-500"
          />
          <button
            type="button"
            onClick={() => handleAddStep(proj.id)}
            className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-black hover:bg-zinc-200 transition-colors cursor-pointer shrink-0"
          >
            <Plus size={11} /> Add
          </button>
          <button
            type="button"
            onClick={() => {
              setAddingStepTo(null)
              setNewStepName('')
            }}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-[#22242B] transition-colors cursor-pointer shrink-0"
          >
            <X size={12} />
          </button>
        </div>
      )}
    </div>
  )
}

function ProjectsView() {
  const projects = useStore((s) => s.projects)
  const addProject = useStore((s) => s.addProject)
  const deleteProject = useStore((s) => s.deleteProject)
  const updateProject = useStore((s) => s.updateProject)
  const updateStep = useStore((s) => s.updateStep)
  const startTimer = useStore((s) => s.startTimer)
  const closeTimer = useStore((s) => s.closeTimer)
  const timer = useStore((s) => s.timer)
  const projectView = useStore((s) => s.projectView)
  const setProjectView = useStore((s) => s.setProjectView)

  // New Project Modal State
  const [showNewProject, setShowNewProject] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [modalSteps, setModalSteps] = useState([])
  const [modalStepInput, setModalStepInput] = useState('')

  // Inline Step and Details State
  const [addingStepTo, setAddingStepTo] = useState(null)
  const [newStepName, setNewStepName] = useState('')
  const [expandedDetails, setExpandedDetails] = useState({})
  const [editingStep, setEditingStep] = useState(null) // { projectId, step }

  // Add a step in the Create Project modal
  const handleAddModalStep = () => {
    if (!modalStepInput.trim()) return
    setModalSteps((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: modalStepInput.trim(),
        completed: false,
        startDate: '',
        deadline: '',
        targetMinutes: 60,
        spentMinutes: 0,
      },
    ])
    setModalStepInput('')
  }

  // Remove a step in the modal
  const handleRemoveModalStep = (stepId) => {
    setModalSteps((prev) => prev.filter((s) => s.id !== stepId))
  }

  // Create Project handler
  const handleCreateProject = () => {
    if (!newProjectName.trim()) return
    const id = crypto.randomUUID()
    const projName = newProjectName.trim()

    addProject({
      id,
      name: projName,
      steps: modalSteps.map((s) => ({ ...s })),
    })

    // Reset modal state
    setNewProjectName('')
    setModalSteps([])
    setModalStepInput('')
    setShowNewProject(false)
  }

  const toggleStep = (projectId, step) => {
    const willBeCompleted = !step.completed
    updateStep(projectId, step.id, { completed: willBeCompleted })
    if (willBeCompleted) {
      playCompletionChime()
    }
  }

  const handleAddStep = (projectId) => {
    if (!newStepName.trim()) return
    const proj = projects.find((p) => p.id === projectId)
    if (!proj) return
    updateProject(projectId, {
      steps: [
        ...proj.steps,
        {
          id: crypto.randomUUID(),
          name: newStepName.trim(),
          completed: false,
          targetMinutes: 60,
          spentMinutes: 0,
        },
      ],
    })
    setNewStepName('')
    setAddingStepTo(null)
  }

  const handleSaveStep = () => {
    if (!editingStep) return
    updateStep(editingStep.projectId, editingStep.step.id, {
      name: editingStep.step.name,
      deadline: editingStep.step.deadline,
      startDate: editingStep.step.startDate,
      targetMinutes: editingStep.step.targetMinutes,
    })
    setEditingStep(null)
  }

  const handleDeleteStep = () => {
    if (!editingStep) return
    const proj = projects.find((p) => p.id === editingStep.projectId)
    if (!proj) return
    const updatedSteps = proj.steps.filter((s) => s.id !== editingStep.step.id)
    updateProject(proj.id, { steps: updatedSteps })
    setEditingStep(null)
  }

  const toggleStepTimer = (proj, step) => {
    const isThisActive =
      timer.active &&
      timer.context?.type === 'step' &&
      timer.context?.projectId === proj.id &&
      timer.taskId === step.id

    if (isThisActive) {
      // Stop and save logged focus time directly from the step button
      closeTimer()
    } else {
      const idx = proj.steps.findIndex((s) => s.id === step.id)
      startTimer(step.id, `${proj.name} · ${step.name}`, {
        type: 'step',
        projectId: proj.id,
        stepId: step.id,
        stepIndex: idx,
      })
    }
  }

  const toggleDetails = (id) => {
    setExpandedDetails((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  const handleStepDragEnd = (proj, event) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = proj.steps.findIndex((s) => s.id === active.id)
    const newIndex = proj.steps.findIndex((s) => s.id === over.id)
    if (oldIndex !== -1 && newIndex !== -1) {
      const newSteps = arrayMove(proj.steps, oldIndex, newIndex)
      updateProject(proj.id, { steps: newSteps })
    }
  }

  const isStepTimerActive = (projId, stepId) => {
    return (
      timer.active &&
      timer.context?.type === 'step' &&
      timer.context?.projectId === projId &&
      timer.taskId === stepId
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100 text-balance">Projects</h1>
          <p className="text-[12px] text-zinc-400 text-pretty">
            Manage your projects and steps.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Board / List Switcher */}
          <div className="flex h-[34px] w-[136px] items-center rounded-lg border border-[#24252D] bg-[#141519] p-0.5">
            {[
              { k: 'board', Icon: Columns3, label: 'Board' },
              { k: 'list', Icon: ListIcon, label: 'List' },
            ].map(({ k, Icon, label }) => (
              <button
                key={k}
                type="button"
                onClick={() => setProjectView(k)}
                className={`flex-1 h-full flex items-center justify-center gap-1.5 rounded-md text-[11px] font-medium border transition-all duration-200 ease-out cursor-pointer ${
                  projectView === k
                    ? 'bg-[#22242B] text-white border-[#323544] shadow-sm'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-[#1B1C22]/50'
                }`}
              >
                <Icon size={12} /> {label}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setNewProjectName('')
              setModalSteps([])
              setModalStepInput('')
              setShowNewProject(true)
            }}
            className="flex h-[34px] w-[130px] items-center justify-center gap-1.5 rounded-lg bg-white text-[11px] font-semibold text-black transition-colors hover:bg-zinc-200 shadow-sm cursor-pointer"
          >
            <Plus size={13} /> New Project
          </button>
        </div>
      </div>

      {projectView === 'board' ? (
        projects.length > 0 ? (
          /* BOARD VIEW - Projects side-by-side as columns (up to 4 across), steps listed vertically inside */
          <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar items-start min-w-0">
            {projects.map((proj) => (
              <ProjectBoardColumn
                key={proj.id}
                proj={proj}
                isStepTimerActive={isStepTimerActive}
                toggleStep={toggleStep}
                toggleStepTimer={toggleStepTimer}
                setEditingStep={setEditingStep}
                updateProject={updateProject}
                deleteProject={deleteProject}
                addingStepTo={addingStepTo}
                setAddingStepTo={setAddingStepTo}
                newStepName={newStepName}
                setNewStepName={setNewStepName}
                handleAddStep={handleAddStep}
                sensors={sensors}
                handleStepDragEnd={handleStepDragEnd}
              />
            ))}
          </div>
        ) : (
          /* BOARD EMPTY STATE - Matches Kanban Column Structure */
          <div className="flex gap-4 overflow-x-auto pb-4 items-start min-w-0">
            <div className="flex w-[300px] xl:w-[315px] shrink-0 h-[calc(100dvh-130px)] min-h-[600px] flex-col rounded-2xl border border-[#23242B] bg-[#17181D] p-3.5 transition-colors shadow-sm">
              <div className="mb-3 flex items-center justify-between px-1 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="h-3.5 w-1 rounded-full bg-amber-400" />
                  <span className="text-[13px] font-semibold text-zinc-200">
                    Projects
                  </span>
                  <span className="rounded-md bg-[#222329] px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-zinc-400 border border-[#2D2E38]">
                    0
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewProjectName('')
                    setModalSteps([])
                    setModalStepInput('')
                    setShowNewProject(true)
                  }}
                  className="rounded p-1 text-zinc-500 hover:text-zinc-300 hover:bg-[#202127] cursor-pointer"
                  aria-label="Add project"
                >
                  <Plus size={14} />
                </button>
              </div>

              <div
                onClick={() => {
                  setNewProjectName('')
                  setModalSteps([])
                  setModalStepInput('')
                  setShowNewProject(true)
                }}
                className="flex min-h-[90px] items-center justify-center rounded-xl border border-dashed border-[#24252D] p-4 text-[11px] text-zinc-600 hover:border-zinc-500 hover:text-zinc-400 transition-colors cursor-pointer"
              >
                + Add project
              </div>
            </div>
          </div>
        )
      ) : (
        /* LIST VIEW */
        projects.length > 0 ? (
          <div className="space-y-4">
            {projects.map((proj) => {
              const completedSteps = proj.steps.filter((s) => s.completed).length
              const totalSteps = proj.steps.length
              const pct = totalSteps ? Math.round((completedSteps / totalSteps) * 100) : 0
              const totalSpent = proj.steps.reduce((acc, s) => acc + (s.spentMinutes || 0), 0)
              const isExpanded = !!expandedDetails[proj.id]
              const isAdding = addingStepTo === proj.id

              return (
                <div
                  key={proj.id}
                  className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5 transition-colors hover:border-[#323440]"
                >
                  {/* Project Header Row (Line 1) */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* Vertical line indicator matching Tasks */}
                      <span
                        className="h-4 w-1 rounded-full shrink-0"
                        style={{
                          background: pct === 100 ? '#34D399' : pct > 0 ? '#FB923C' : '#71717A',
                        }}
                      />
                      <h3 className="text-[15px] font-semibold text-zinc-100">
                        {proj.name}
                      </h3>
                      <span className="rounded-md border border-[#2A2B35] bg-[#16171D] px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-300">
                        {pct}%
                      </span>
                      <span className="rounded-md border border-[#2F313A] bg-[#22242B] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                        {totalSteps > 0
                          ? `${completedSteps} of ${totalSteps} steps completed`
                          : 'No steps added yet'}
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                        <Clock size={11} /> {fmtShortDuration(totalSpent)} total logged
                      </span>
                    </div>

                    {/* Right actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setAddingStepTo(isAdding ? null : proj.id)}
                        className="flex items-center gap-1 rounded-lg border border-[#2F313A] bg-[#22242B] px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-[#2A2C35] hover:text-white transition-colors cursor-pointer"
                      >
                        <Plus size={12} /> Add Step
                      </button>
                      <button
                        onClick={() => toggleDetails(proj.id)}
                        className="flex items-center gap-1.5 rounded-lg border border-[#2A2B35] bg-[#16171D] px-2.5 py-1 text-[11px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 transition-colors cursor-pointer"
                      >
                        <ChevronDown
                          size={12}
                          className={`transition-transform duration-250 ease-out ${
                            isExpanded ? 'rotate-180 text-zinc-200' : 'text-zinc-400'
                          }`}
                        />
                        {isExpanded ? 'Hide Details' : 'Details'}
                      </button>
                      <button
                        onClick={() => deleteProject(proj.id)}
                        className="rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
                        title="Delete project"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar (Line 2) */}
                  <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#181920] border border-[#252630]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        background: pct === 100 ? '#34D399' : '#D4D4D8',
                      }}
                    />
                  </div>

                  {/* Steps Flowchart Pipeline (Line 3) - Drag and Drop Reorderable */}
                  {totalSteps > 0 ? (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(event) => handleStepDragEnd(proj, event)}
                    >
                      <SortableContext
                        items={proj.steps.map((s) => s.id)}
                        strategy={horizontalListSortingStrategy}
                      >
                        <div className="mt-4 flex flex-col items-center gap-2 overflow-x-auto pb-1 lg:flex-row lg:items-stretch">
                          {(() => {
                            const nextUpStepId = proj.steps.find((s) => !s.completed)?.id
                            return proj.steps.map((step, i) => {
                              return (
                                <SortableStepItem
                                  key={step.id}
                                  step={step}
                                  index={i}
                                  totalSteps={totalSteps}
                                  proj={proj}
                                  isActive={isStepTimerActive(proj.id, step.id)}
                                  isNextUp={step.id === nextUpStepId}
                                  toggleStep={toggleStep}
                                  toggleStepTimer={toggleStepTimer}
                                  setEditingStep={setEditingStep}
                                  updateProject={updateProject}
                                />
                              )
                            })
                          })()}
                        </div>
                      </SortableContext>
                    </DndContext>
                  ) : (
                    /* Empty state when project has no steps */
                    <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-[#282932] bg-[#141519]/60 px-4 py-3">
                      <span className="text-[12px] text-zinc-400">
                        No steps added yet. Define your workflow steps for this project.
                      </span>
                      <button
                        onClick={() => setAddingStepTo(proj.id)}
                        className="flex items-center gap-1 rounded-lg border border-[#2F313A] bg-[#22242B] px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-[#2A2C35] hover:text-white transition-colors cursor-pointer"
                      >
                        <Plus size={12} /> Add Step
                      </button>
                    </div>
                  )}

                  {/* Inline Add Step Form with smooth transition */}
                  <div className={`accordion-wrapper ${isAdding ? 'expanded mt-3.5' : 'collapsed'}`}>
                    <div className="accordion-inner">
                      <div className="flex items-center gap-2">
                        <input
                          value={newStepName}
                          onChange={(e) => setNewStepName(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddStep(proj.id)}
                          placeholder="Step name (e.g., API Architecture)..."
                          autoFocus={isAdding}
                          className="flex-1 rounded-xl border border-[#2B2D38] bg-[#121318] px-3.5 py-2 text-[12px] text-zinc-200 outline-none focus:border-[#3E4152] placeholder:text-zinc-500 shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddStep(proj.id)}
                          className="flex items-center gap-1 rounded-xl bg-white px-3.5 py-2 text-[12px] font-semibold text-black hover:bg-zinc-200 transition-colors cursor-pointer shadow-xs shrink-0"
                        >
                          <Plus size={13} /> Add
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingStepTo(null)
                            setNewStepName('')
                          }}
                          className="rounded-xl p-2 text-zinc-400 hover:text-zinc-200 hover:bg-[#22242B] transition-colors cursor-pointer shrink-0"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details Table with smooth transition */}
                  <div className={`accordion-wrapper ${isExpanded ? 'expanded mt-4' : 'collapsed'}`}>
                    <div className="accordion-inner">
                      <div className="overflow-hidden rounded-xl border border-[#23242B] bg-[#141519]">
                        <div className="border-b border-[#23242B] bg-[#111215] px-4 py-2.5 text-[11px] font-semibold text-zinc-400">
                          Step Progression &amp; Time Logs
                        </div>
                        {totalSteps > 0 ? (
                          <div className="divide-y divide-[#202128]">
                            {proj.steps.map((step) => (
                              <div
                                key={step.id}
                                className="flex flex-col gap-3 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#1A1B22] transition-colors"
                              >
                                <div className="flex items-center gap-3">
                                  <button
                                    onClick={() => toggleStep(proj.id, step)}
                                    className="cursor-pointer transition-transform hover:scale-110"
                                  >
                                    {step.completed ? (
                                      <CheckCircle2 size={16} className="text-emerald-400" />
                                    ) : (
                                      <Circle size={16} className="text-zinc-600" />
                                    )}
                                  </button>
                                  <div>
                                    <div
                                      className={`text-[13px] font-medium ${
                                        step.completed ? 'text-zinc-500 line-through' : 'text-zinc-200'
                                      }`}
                                    >
                                      {step.name}
                                    </div>
                                    <div className="text-[10px] text-zinc-500">
                                      {step.startDate && <>Start {fmtDisplayDate(step.startDate)} · </>}
                                      {step.deadline && <>Due {fmtDisplayDate(step.deadline)}</>}
                                      {!step.startDate && !step.deadline && 'No dates set'}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="w-28">
                                    <TimeBar
                                      spent={step.spentMinutes || 0}
                                      target={step.targetMinutes || 60}
                                    />
                                  </div>
                                  {(() => {
                                    const isActive = isStepTimerActive(proj.id, step.id)
                                    return (
                                      <button
                                        type="button"
                                        onClick={() => toggleStepTimer(proj, step)}
                                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                                          isActive
                                            ? 'border-red-500/40 bg-red-950/40 text-red-300 hover:bg-red-900/50 hover:border-red-500/60'
                                            : 'border-[#2D2E38] bg-[#181920] text-zinc-200 hover:bg-[#252630]'
                                        }`}
                                        title={
                                          isActive
                                            ? 'Click to stop timer and save logged time'
                                            : 'Start focus timer'
                                        }
                                      >
                                        {isActive ? (
                                          <>
                                            <Square size={11} className="fill-red-400 text-red-400" />
                                            <span>Stop</span>
                                          </>
                                        ) : (
                                          <>
                                            <Play size={11} />
                                            <span>Start</span>
                                          </>
                                        )}
                                      </button>
                                    )
                                  })()}
                                  <button
                                    onClick={() =>
                                      setEditingStep({ projectId: proj.id, step: { ...step } })
                                    }
                                    className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-4 text-center text-[12px] text-zinc-500">
                            No steps defined yet. Use "+ Add Step" above to add steps.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div
            onClick={() => {
              setNewProjectName('')
              setModalSteps([])
              setModalStepInput('')
              setShowNewProject(true)
            }}
            className="flex min-h-[70px] items-center justify-center rounded-2xl border border-dashed border-[#24252D] bg-[#18191E] p-4 text-[12px] text-zinc-500 hover:border-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            + Add project
          </div>
        )
      )}

      {/* New Project Drawer */}
      <Drawer open={showNewProject} onClose={() => setShowNewProject(false)} width="max-w-[380px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
          <h2 className="text-[15px] font-semibold text-zinc-100">New Project</h2>
          <button
            onClick={() => setShowNewProject(false)}
            className="rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5 flex-1 overflow-y-auto">
          {/* Project Name */}
          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              Project name
            </label>
            <input
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleCreateProject()
                }
              }}
              placeholder="What is this project about?"
              autoFocus
              className="w-full rounded-lg border border-[#2A2B35] bg-[#111215] px-3 py-2 text-[13px] text-zinc-200 outline-none focus:border-[#383A48]"
            />
          </div>

          {/* Custom Steps Builder in Modal */}
          <div className="space-y-2">
            <label className="block text-[11px] font-medium text-zinc-400">
              Project steps ({modalSteps.length})
            </label>

            {/* Input to add step */}
            <div className="flex items-center gap-2">
              <input
                value={modalStepInput}
                onChange={(e) => setModalStepInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddModalStep()
                  }
                }}
                placeholder="Step name..."
                className="flex-1 rounded-lg border border-[#282932] bg-[#111215] px-3 py-1.5 text-[12px] text-zinc-200 outline-none focus:border-[#383A48]"
              />
              <button
                type="button"
                onClick={handleAddModalStep}
                className="flex items-center gap-1 rounded-lg border border-[#2F313A] bg-[#22242B] px-3 py-1.5 text-[12px] font-medium text-zinc-200 hover:bg-[#2A2C35] hover:text-white transition-colors cursor-pointer"
              >
                <Plus size={13} /> Add Step
              </button>
            </div>

            {/* List of steps added */}
            {modalSteps.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1">
                {modalSteps.map((st, idx) => (
                  <div
                    key={st.id}
                    className="flex items-center gap-1.5 rounded-md border border-[#2B2C36] bg-[#1A1B22] px-2.5 py-1 text-[11px] text-zinc-300"
                  >
                    <span className="text-zinc-500 font-mono text-[10px]">{idx + 1}.</span>
                    <span>{st.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveModalStep(st.id)}
                      className="text-zinc-500 hover:text-red-400 transition-colors ml-0.5 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
          <button
            onClick={() => setShowNewProject(false)}
            className="rounded-lg border border-[#2A2B35] bg-[#191A20] px-3.5 py-1.5 text-[12px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleCreateProject}
            className="rounded-lg bg-white px-4 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer"
          >
            Create Project
          </button>
        </div>
      </Drawer>

      {/* Edit Step Drawer */}
      <Drawer open={!!editingStep} onClose={() => setEditingStep(null)} width="max-w-[380px]">
        {editingStep && (
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
              <h2 className="text-[15px] font-semibold text-zinc-100">Edit Step</h2>
              <button
                onClick={() => setEditingStep(null)}
                className="rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Content */}
            <div className="space-y-4 px-6 py-5 flex-1 overflow-y-auto">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Step name
                </label>
                <input
                  value={editingStep.step.name}
                  onChange={(e) =>
                    setEditingStep({
                      ...editingStep,
                      step: { ...editingStep.step, name: e.target.value },
                    })
                  }
                  placeholder="Step name"
                  className="w-full rounded-lg border border-[#2A2B35] bg-[#111215] px-3 py-2 text-[13px] text-zinc-200 outline-none focus:border-[#383A48]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Start date
                  </label>
                  <CustomDateInput
                    value={editingStep.step.startDate || ''}
                    onChange={(val) =>
                      setEditingStep({
                        ...editingStep,
                        step: { ...editingStep.step, startDate: val },
                      })
                    }
                    placeholder="Pick start date"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                    Due date
                  </label>
                  <CustomDateInput
                    value={editingStep.step.deadline || ''}
                    onChange={(val) =>
                      setEditingStep({
                        ...editingStep,
                        step: { ...editingStep.step, deadline: val },
                      })
                    }
                    placeholder="Pick due date"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                  Estimated time
                </label>
                <input
                  type="number"
                  placeholder="Minutes"
                  value={editingStep.step.targetMinutes || 0}
                  onChange={(e) =>
                    setEditingStep({
                      ...editingStep,
                      step: { ...editingStep.step, targetMinutes: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-lg border border-[#2A2B35] bg-[#111215] px-3 py-1.5 text-[12px] text-zinc-200 outline-none focus:border-[#383A48]"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[#24252D] px-6 py-4 bg-[#16171D] shrink-0">
              <button
                type="button"
                onClick={handleDeleteStep}
                className="flex items-center gap-1 rounded-lg border border-red-900/40 bg-red-950/30 px-3 py-1.5 text-[12px] font-medium text-red-400 hover:bg-red-900/50 hover:text-red-200 transition-colors cursor-pointer"
              >
                <Trash2 size={13} /> Delete
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditingStep(null)}
                  className="rounded-lg border border-[#2A2B35] bg-[#191A20] px-3.5 py-1.5 text-[12px] font-medium text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveStep}
                  className="rounded-lg bg-white px-4 py-1.5 text-[12px] font-semibold text-black hover:bg-zinc-200 shadow-sm cursor-pointer"
                >
                  Save Step
                </button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}

export default ProjectsView
