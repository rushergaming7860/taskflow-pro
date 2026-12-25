import { useEffect, useState, useRef } from 'react'
import {
  Pause,
  Play,
  RotateCcw,
  StickyNote,
  X,
  GripHorizontal,
  Minimize2,
  Maximize2,
  Hourglass,
  Timer as TimerIcon,
} from 'lucide-react'
import useStore from '../store'
import { fmtDuration, playPomodoroChime } from './ui'

export default function FloatingTimer() {
  const timer = useStore((s) => s.timer)
  const pauseTimer = useStore((s) => s.pauseTimer)
  const resumeTimer = useStore((s) => s.resumeTimer)
  const resetTimer = useStore((s) => s.resetTimer)
  const closeTimer = useStore((s) => s.closeTimer)
  const setTimerNotes = useStore((s) => s.setTimerNotes)

  const [, force] = useState(0)
  const [showNotes, setShowNotes] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [timerMode, setTimerMode] = useState('stopwatch') // 'stopwatch' | 'pomodoro'
  const [pomodoroTargetMs] = useState(25 * 60 * 1000) // 25 mins
  const [pomodoroDoneNotified, setPomodoroDoneNotified] = useState(false)

  // Draggable position state
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef({ startMouseX: 0, startMouseY: 0, startPosX: 0, startPosY: 0, hasMoved: false })
  const notesRef = useRef(null)

  const handlePointerDown = (e) => {
    // Don't initiate drag if clicking on interactive controls
    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('textarea')) {
      return
    }
    e.preventDefault()
    setIsDragging(true)
    dragStartRef.current = {
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startPosX: pos.x,
      startPosY: pos.y,
      hasMoved: false,
    }

    const onPointerMove = (ev) => {
      const dx = ev.clientX - dragStartRef.current.startMouseX
      const dy = ev.clientY - dragStartRef.current.startMouseY
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragStartRef.current.hasMoved = true
      }
      setPos({
        x: dragStartRef.current.startPosX + dx,
        y: dragStartRef.current.startPosY + dy,
      })
    }

    const onPointerUp = () => {
      setIsDragging(false)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }

  const heartbeatTimer = useStore((s) => s.heartbeatTimer)
  const commitRemainingTime = useStore((s) => s.commitRemainingTime)

  useEffect(() => {
    if (!showNotes) return
    const handleDown = (e) => {
      if (notesRef.current && !notesRef.current.contains(e.target)) {
        setShowNotes(false)
      }
    }
    document.addEventListener('mousedown', handleDown)
    return () => document.removeEventListener('mousedown', handleDown)
  }, [showNotes])

  // Heartbeat interval: triggers re-render + real-time auto-commit
  useEffect(() => {
    if (!timer.active || !timer.running) return
    const iv = setInterval(() => {
      force((x) => x + 1)
      heartbeatTimer()
    }, 1000)
    return () => clearInterval(iv)
  }, [timer.active, timer.running, heartbeatTimer])

  // System exit / beforeunload guard to commit any pending fractional time
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (useStore.getState().timer.active) {
        useStore.getState().commitRemainingTime()
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && useStore.getState().timer.active) {
        useStore.getState().commitRemainingTime()
      }
    })
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [])

  if (!timer.active) return null

  const elapsed = useStore.getState().currentElapsed()

  // Calculate display time based on mode
  let displayMs = elapsed
  let isPomoFinished = false
  if (timerMode === 'pomodoro') {
    const remaining = Math.max(0, pomodoroTargetMs - elapsed)
    displayMs = remaining
    if (remaining === 0 && !pomodoroDoneNotified && timer.running) {
      playPomodoroChime()
      setPomodoroDoneNotified(true)
      pauseTimer()
    }
    isPomoFinished = remaining === 0
  }

  const timeStr = fmtDuration(displayMs)

  return (
    <div
      style={{
        transform: `translate(${pos.x}px, ${pos.y}px)`,
        userSelect: isDragging ? 'none' : 'auto',
      }}
      className="fixed bottom-6 right-6 z-[950] touch-none transition-shadow shadow-2xl"
    >
      {isMinimized ? (
        /* Collapsed Compact Pill (Draggable or Clickable) */
        <div
          onPointerDown={handlePointerDown}
          onClick={() => {
            if (!dragStartRef.current.hasMoved) {
              setIsMinimized(false)
            }
          }}
          className="flex items-center gap-2 rounded-full border border-emerald-500/40 bg-[#16171E]/95 px-3 py-1.5 backdrop-blur-md cursor-grab active:cursor-grabbing hover:border-emerald-400 shadow-xl transition-all select-none"
          title="Drag to reposition or click to expand focus timer"
        >
          <span className="relative flex size-2 pointer-events-none">
            <span className="timer-live-dot absolute inline-flex size-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
          </span>
          <span className="font-mono text-[12px] font-semibold text-emerald-400 tabular-nums pointer-events-none">
            {timeStr}
          </span>
          <Maximize2 size={11} className="text-zinc-400 ml-1 pointer-events-none" />
        </div>
      ) : (
        /* Full Floating Timer Box with Drag Handle & Pomodoro Toggle */
        <div
          onPointerDown={handlePointerDown}
          className="flex items-center gap-2.5 rounded-full border border-[#2B2D38] bg-[#181920]/95 px-3 py-1.5 shadow-2xl backdrop-blur-md select-none cursor-default"
        >
          {/* Drag Handle */}
          <div
            className="cursor-grab active:cursor-grabbing p-1 text-zinc-500 hover:text-zinc-300 transition-colors"
            title="Drag timer anywhere on screen"
          >
            <GripHorizontal size={14} />
          </div>

          <span className="relative flex size-2">
            <span
              className={`timer-live-dot absolute inline-flex size-full rounded-full ${
                isPomoFinished ? 'bg-amber-400' : 'bg-emerald-400'
              } opacity-60`}
            />
            <span
              className={`relative inline-flex size-2 rounded-full ${
                isPomoFinished ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
            />
          </span>

          <div className="min-w-0 max-w-[140px]">
            <div className="truncate text-[11px] font-medium text-zinc-200">
              {timer.taskTitle}
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
              <span className={isPomoFinished ? 'text-amber-400 font-bold' : 'text-zinc-300'}>
                {timeStr}
              </span>
              {timerMode === 'pomodoro' && (
                <span className="text-[9px] text-amber-400/80 font-sans">25m</span>
              )}
            </div>
          </div>

          {/* Mode Switcher Toggle: Stopwatch vs Pomodoro */}
          <button
            type="button"
            onClick={() => {
              setTimerMode(timerMode === 'stopwatch' ? 'pomodoro' : 'stopwatch')
              setPomodoroDoneNotified(false)
            }}
            className="rounded-full p-1 text-zinc-400 hover:bg-[#252632] hover:text-zinc-200 transition-colors cursor-pointer"
            title={timerMode === 'stopwatch' ? 'Switch to 25m Pomodoro' : 'Switch to Stopwatch'}
          >
            {timerMode === 'stopwatch' ? <Hourglass size={13} /> : <TimerIcon size={13} className="text-amber-400" />}
          </button>

          {/* Play / Pause */}
          {timer.running ? (
            <button
              onClick={pauseTimer}
              aria-label="Pause timer"
              className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-black transition-colors hover:bg-zinc-200 cursor-pointer"
            >
              <Pause size={11} /> Pause
            </button>
          ) : (
            <button
              onClick={() => {
                resumeTimer()
                setPomodoroDoneNotified(false)
              }}
              aria-label="Resume timer"
              className="flex items-center gap-1 rounded-full border border-[#2F313A] bg-[#22242B] px-2.5 py-1 text-[10px] font-medium text-zinc-100 transition-colors hover:bg-[#2A2C35] cursor-pointer"
            >
              <Play size={11} /> Resume
            </button>
          )}

          {/* Reset */}
          <button
            onClick={() => {
              resetTimer()
              setPomodoroDoneNotified(false)
            }}
            title="Reset timer"
            aria-label="Reset timer"
            className="rounded-full p-1 text-zinc-400 transition-colors hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>

          {/* Notes Popover */}
          <div className="relative" ref={notesRef}>
            <button
              onClick={() => setShowNotes((v) => !v)}
              title="Session Notes"
              aria-label="Session Notes"
              className="rounded-full p-1 text-zinc-400 transition-colors hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
            >
              <StickyNote size={13} />
            </button>

            {showNotes && (
              <div className="absolute bottom-full right-0 mb-3 w-64 rounded-xl border border-[#2A2B35] bg-[#16171D] p-3 shadow-2xl anim-scale">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400 select-none">
                  <StickyNote size={12} /> Session Notes
                </div>
                <textarea
                  value={timer.notes}
                  onChange={(e) => setTimerNotes(e.target.value)}
                  placeholder="Add a note about this session..."
                  className="w-full resize-none rounded-lg border border-[#2A2B35] bg-[#111215] p-2 text-[12px] text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-[#383A48]"
                  rows={3}
                />
              </div>
            )}
          </div>

          {/* Minimize Button */}
          <button
            onClick={() => setIsMinimized(true)}
            title="Minimize timer"
            aria-label="Minimize timer"
            className="rounded-full p-1 text-zinc-400 transition-colors hover:bg-[#22242B] hover:text-zinc-200 cursor-pointer"
          >
            <Minimize2 size={13} />
          </button>

          {/* Close & Save Button */}
          <button
            onClick={closeTimer}
            title="Close and save time"
            aria-label="Close and save time"
            className="rounded-full p-1 text-zinc-400 transition-colors hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
