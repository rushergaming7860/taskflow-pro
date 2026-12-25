import { useState, useEffect } from 'react'
import { Menu, ShieldCheck, X } from 'lucide-react'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import FloatingTimer from './components/FloatingTimer'
import AuthModal from './components/AuthModal'
import WidgetView from './components/WidgetView'
import Dashboard from './views/Dashboard'
import TasksView from './views/TasksView'
import ProjectsView from './views/ProjectsView'
import HabitsView from './views/HabitsView'
import CalendarView from './views/CalendarView'
import WidgetsView from './views/WidgetsView'
import Settings from './views/Settings'
import useStore from './store'
import { auth, onAuthStateChanged } from './firebase'

const IS_WIDGET =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('mode') === 'widget'

// The widget window is a transparent, oversized "stage": the page itself must
// never paint a background or a scrollbar, not even for a single frame.
if (IS_WIDGET && typeof document !== 'undefined') {
  document.documentElement.classList.add('widget-mode')
}

// When the widget opens a specific section, the main window is loaded with
// ?section=tasks (etc.) so it can start on that page.
const INITIAL_SECTION =
  typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('section')
    : null

function App() {
  const [active, setActive] = useState(INITIAL_SECTION || 'dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [recoveryInfo, setRecoveryInfo] = useState(null)

  const isAuthModalOpen = useStore((s) => s.isAuthModalOpen)
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen)
  const setUser = useStore((s) => s.setUser)
  const checkTimerRecovery = useStore((s) => s.checkTimerRecovery)

  // Crash protection: Detect and recover active timer session on boot
  useEffect(() => {
    const recovered = checkTimerRecovery()
    if (recovered) {
      setRecoveryInfo(recovered)
      const timerId = setTimeout(() => setRecoveryInfo(null), 8000)
      return () => clearTimeout(timerId)
    }
  }, [checkTimerRecovery])

  useEffect(() => {
    if (!auth) return
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser)
    })
    return () => unsubscribe()
  }, [setUser])

  // The widget can ask the full app to jump straight to a section.
  useEffect(() => {
    if (IS_WIDGET) return
    const off = window.electronAPI?.onAppNavigate?.((section) => {
      if (section) setActive(section)
    })
    return off
  }, [])

  const PAGES = {
    dashboard: <Dashboard />,
    tasks: <TasksView />,
    projects: <ProjectsView />,
    habits: <HabitsView />,
    calendar: <CalendarView />,
    widgets: <WidgetsView />,
    settings: <Settings />,
  }

  // The widget is a tiny always-on-top window; it gets its own minimal layout.
  if (IS_WIDGET) return <WidgetView />

  return (
    <div className="min-h-dvh flex flex-col bg-[#111215] text-zinc-100 selection:bg-zinc-700 selection:text-white">
      {/* Top Custom Desktop TitleBar */}
      <TitleBar />

      <div className="relative flex-1 flex">
        <Sidebar
          active={active}
          onNavigate={setActive}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(!collapsed)}
        />

        {/* Mobile-only menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          className="fixed top-11 left-3 z-30 rounded-lg p-2 bg-[#1C1D24] border border-[#2D2E38] text-zinc-400 transition-colors hover:bg-[#252630] hover:text-zinc-200 md:hidden cursor-pointer shadow-lg"
        >
          <Menu size={18} />
        </button>

        {/* Main content workspace */}
        <div
          className={`flex-1 transition-[padding] duration-200 ease-in-out ${
            collapsed ? 'md:pl-[68px]' : 'md:pl-[240px]'
          }`}
        >
          <main className="px-4 py-5 md:px-8 md:py-6">
            <div key={active} className="anim-fade">
              {PAGES[active] || <Dashboard />}
            </div>
          </main>
        </div>
      </div>

      <FloatingTimer />

      {/* Timer Crash Recovery Notification Toast */}
      {recoveryInfo && (
        <div className="fixed top-12 right-6 z-[90] flex items-center gap-3 rounded-2xl border border-emerald-500/50 bg-[#161820] p-4 shadow-2xl anim-scale text-zinc-100 max-w-[380px]">
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
            <ShieldCheck size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-zinc-100">
              Session Auto-Recovered
            </div>
            <div className="text-[11px] text-zinc-400">
              Recovered <span className="text-emerald-400 font-mono font-medium">{recoveryInfo.minutes} mins</span> on{' '}
              <span className="text-zinc-200 font-medium">"{recoveryInfo.taskTitle}"</span> from unexpected shutdown.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRecoveryInfo(null)}
            className="text-zinc-500 hover:text-zinc-200 p-1 rounded-lg hover:bg-[#202129] cursor-pointer shrink-0"
            title="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Firebase Multi-User Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  )
}

export default App
