import { useState } from 'react'
import {
  Search,
  LayoutDashboard,
  ListTodo,
  FolderKanban,
  CalendarDays,
  LayoutGrid,
  Settings,
  Command,
  LogIn,
  Cloud,
  CloudCheck,
} from 'lucide-react'
import useStore from '../store'

const DotMatrixIcon = ({ size = 18 }) => {
  const cells = [
    [1,1,1,1],
    [1,1,1,1],
    [1,1,1,1],
    [1,1,1,1],
  ]
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className="shrink-0">
      {cells.map((row, r) =>
        row.map((_, c) => (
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

const NAV = [
  { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { key: 'tasks', label: 'Tasks', Icon: ListTodo },
  { key: 'projects', label: 'Projects', Icon: FolderKanban },
  { key: 'habits', label: 'Habits', Icon: DotMatrixIcon },
  { key: 'calendar', label: 'Calendar', Icon: CalendarDays },
  { key: 'widgets', label: 'Widgets', Icon: LayoutGrid },
]

export default function Sidebar({
  active,
  onNavigate,
  open,
  onClose,
  collapsed = false,
  onToggleCollapse,
}) {
  const settings = useStore((s) => s.settings)
  const user = useStore((s) => s.user)
  const cloudSyncStatus = useStore((s) => s.cloudSyncStatus)
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen)
  const [q, setQ] = useState('')

  const displayName = user?.displayName || settings?.userName || 'Alex Morgan'
  const userInitials = displayName
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AM'

  const filteredNav = q
    ? NAV.filter((n) => n.label.toLowerCase().includes(q.toLowerCase()))
    : NAV

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs md:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r border-[#1E1F26] bg-[#0E0F12] transition-all duration-200 ease-in-out md:translate-x-0 ${
          collapsed ? 'w-[68px]' : 'w-[240px]'
        } ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{
          top: 'var(--titlebar-height, 0px)',
        }}
      >
        {/* Header / Logo (Clickable to Collapse / Expand) */}
        <div
          className={`app-drag-region flex h-14 items-center border-b border-[#1E1F26] px-3 transition-all ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={onToggleCollapse}
            className="app-no-drag flex items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-[#1A1B22] cursor-pointer group w-full"
            title={collapsed ? 'Click logo to expand sidebar' : 'Click logo to collapse sidebar'}
            aria-label={collapsed ? 'Click logo to expand sidebar' : 'Click logo to collapse sidebar'}
          >
            <div className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[#2E303B] bg-[#1C1D24] text-white transition-all group-hover:border-zinc-400 group-hover:scale-105 shadow-xs mx-auto md:mx-0">
              <Command size={14} />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1 overflow-hidden">
                <span className="block text-[13px] font-semibold text-zinc-100 tracking-tight truncate">
                  TaskFlow Pro
                </span>
              </div>
            )}
          </button>
        </div>

        {/* Search */}
        {collapsed ? (
          <div className="p-2 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Search (Expand sidebar)"
              aria-label="Search"
              className="flex size-8 items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-[#16171C] transition-colors cursor-pointer"
            >
              <Search size={14} />
            </button>
          </div>
        ) : (
          <div className="p-3">
            <div className="flex items-center gap-2 rounded-lg border border-[#23242B] bg-[#141519] px-2.5 py-1.5 transition-colors focus-within:border-[#383A48]">
              <Search size={13} className="text-zinc-500" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search..."
                className="w-full bg-transparent text-[12px] text-zinc-200 placeholder:text-zinc-500 outline-none"
              />
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-2 overflow-y-auto no-scrollbar">
          {filteredNav.map(({ key, label, Icon }) => {
            const isActive = active === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onNavigate(key)
                  onClose()
                }}
                title={label}
                aria-label={label}
                className={`group flex w-full items-center rounded-lg transition-colors cursor-pointer ${
                  collapsed
                    ? 'justify-center p-2.5'
                    : 'gap-2.5 px-2.5 py-2 text-[13px] font-medium'
                } ${
                  isActive
                    ? 'bg-[#22242A] text-white border border-[#2F313A] shadow-sm'
                    : 'text-zinc-400 border border-transparent hover:bg-[#16171C] hover:text-zinc-200'
                }`}
              >
                <Icon
                  size={collapsed ? 18 : 16}
                  className={
                    isActive
                      ? 'text-white shrink-0'
                      : 'text-zinc-400 group-hover:text-zinc-200 shrink-0'
                  }
                />
                {!collapsed && <span className="truncate">{label}</span>}
              </button>
            )
          })}
        </nav>

        {/* Footer user / Auth Widget */}
        <div className="border-t border-[#1E1F26] p-2">
          {user ? (
            collapsed ? (
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings')
                    onClose()
                  }}
                  title={`${displayName} (${user.email || 'Logged in'}) · Settings`}
                  aria-label="Settings"
                  className="flex size-8 items-center justify-center rounded-full border border-emerald-500/50 bg-[#1C1D24] text-[10px] font-semibold text-zinc-200 hover:border-emerald-400 transition-colors cursor-pointer"
                >
                  {userInitials}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-xl border border-[#24252D] bg-[#141519] p-2.5 transition-colors hover:border-[#323440]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    className="size-7 rounded-full object-cover border border-emerald-500/50 shrink-0"
                  />
                ) : (
                  <div className="flex size-7 items-center justify-center rounded-full border border-emerald-500/50 bg-[#1C1D24] text-[10px] font-semibold text-zinc-200 shrink-0">
                    {userInitials}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-medium text-zinc-100">
                    {displayName}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <span
                      className={`size-1.5 rounded-full ${
                        cloudSyncStatus === 'synced'
                          ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                          : cloudSyncStatus === 'syncing'
                          ? 'bg-amber-400 animate-pulse'
                          : cloudSyncStatus === 'error'
                          ? 'bg-red-400'
                          : 'bg-zinc-500'
                      }`}
                    />
                    <span className="text-zinc-400 truncate">
                      {cloudSyncStatus === 'synced' && 'Cloud Synced'}
                      {cloudSyncStatus === 'syncing' && 'Syncing...'}
                      {cloudSyncStatus === 'error' && 'Sync Offline'}
                      {cloudSyncStatus === 'guest' && 'Local Mode'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings')
                    onClose()
                  }}
                  aria-label="Settings"
                  className="cursor-pointer text-zinc-400 transition-colors hover:text-zinc-200 p-1 rounded-lg hover:bg-[#202129]"
                  title="Settings & Account"
                >
                  <Settings size={14} />
                </button>
              </div>
            )
          ) : (
            // Guest mode: Prompt login
            collapsed ? (
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  title="Sign In / Create Account"
                  aria-label="Sign In"
                  className="flex size-8 items-center justify-center rounded-full border border-[#2E303B] bg-[#1C1D24] text-emerald-400 hover:border-emerald-400 hover:scale-105 transition-all cursor-pointer shadow-xs"
                >
                  <LogIn size={13} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="flex w-full items-center gap-2.5 rounded-xl border border-[#2A2B38] bg-[#161720] p-2.5 transition-all hover:bg-[#1E202B] hover:border-emerald-500/60 cursor-pointer group text-left shadow-xs"
              >
                <div className="flex size-7 items-center justify-center rounded-lg border border-[#2E303B] bg-[#1C1D24] text-emerald-400 group-hover:bg-emerald-500 group-hover:text-black transition-colors shrink-0">
                  <LogIn size={13} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-semibold text-zinc-100 group-hover:text-white">
                    Sign In / Sync
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">
                    Cloud backup & multi-device
                  </div>
                </div>
              </button>
            )
          )}
        </div>
      </aside>
    </>
  )
}
