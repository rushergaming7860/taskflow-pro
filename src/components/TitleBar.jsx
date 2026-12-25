import { useState, useEffect } from 'react'
import { Minus, Square, Copy, X, Command } from 'lucide-react'

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false)
  const isElectron = typeof window !== 'undefined' && Boolean(window.electronAPI?.isElectron)

  useEffect(() => {
    if (isElectron) {
      document.documentElement.style.setProperty('--titlebar-height', '36px')
    } else {
      document.documentElement.style.setProperty('--titlebar-height', '0px')
    }

    if (window.electronAPI?.onMaximized) {
      window.electronAPI.onMaximized((maxState) => {
        setIsMaximized(maxState)
      })
    }
  }, [isElectron])

  if (!isElectron) {
    return null
  }

  return (
    <header className="app-drag-region sticky top-0 left-0 right-0 z-[60] flex h-9 w-full items-center justify-between border-b border-[#1E1F26] bg-[#0E0F12] select-none">
      {/* Empty Left / Middle drag area */}
      <div className="flex-1 h-full" />

      {/* Right side Window Control Buttons */}
      <div className="app-no-drag flex items-center h-full">
        <button
          type="button"
          onClick={() => window.electronAPI?.minimize()}
          aria-label="Minimize Window"
          className="flex h-full w-11 items-center justify-center text-zinc-400 hover:bg-[#1C1D24] hover:text-zinc-100 transition-colors cursor-pointer"
        >
          <Minus size={13} strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => window.electronAPI?.toggleMaximize()}
          aria-label={isMaximized ? 'Restore Window' : 'Maximize Window'}
          className="flex h-full w-11 items-center justify-center text-zinc-400 hover:bg-[#1C1D24] hover:text-zinc-100 transition-colors cursor-pointer"
        >
          {isMaximized ? (
            <Copy size={11} strokeWidth={2} className="rotate-90" />
          ) : (
            <Square size={11} strokeWidth={2} />
          )}
        </button>
        <button
          type="button"
          onClick={() => window.electronAPI?.close()}
          aria-label="Close Window"
          className="flex h-full w-12 items-center justify-center text-zinc-400 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
        >
          <X size={14} strokeWidth={2} />
        </button>
      </div>
    </header>
  )
}
