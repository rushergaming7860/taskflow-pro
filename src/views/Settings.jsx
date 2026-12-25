import { useState, useEffect } from 'react'
import {
  Save,
  User,
  Bell,
  Palette,
  Database,
  Trash2,
  Check,
  Download,
  Upload,
  Sparkles,
  Volume2,
  Cloud,
  CloudCheck,
  LogIn,
  LogOut,
  RefreshCw,
  Key,
  ShieldCheck,
  LayoutDashboard,
} from 'lucide-react'
import useStore from '../store'
import { getSavedFirebaseConfig, saveCustomFirebaseConfig, initFirebase } from '../firebase'

const widgetAPI =
  typeof window !== 'undefined' && window.widgetAPI ? window.widgetAPI : null

export default function Settings() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)
  const clearAllData = useStore((s) => s.clearAllData)
  const resetToDemoData = useStore((s) => s.resetToDemoData)

  const [form, setForm] = useState({
    userName: settings?.userName || 'Alex Morgan',
    workspace: settings?.workspace || 'Personal Workspace',
    notifications: settings?.notifications ?? true,
    taskSound: settings?.taskSound ?? true,
    theme: settings?.theme || 'Dark',
    startPage: settings?.startPage || 'Dashboard',
  })
  const [saved, setSaved] = useState(false)
  const [message, setMessage] = useState('')

  // Sync state if store changes externally
  useEffect(() => {
    if (settings) {
      setForm({
        userName: settings.userName || 'Alex Morgan',
        workspace: settings.workspace || 'Personal Workspace',
        notifications: settings.notifications ?? true,
        taskSound: settings.taskSound ?? true,
        theme: settings.theme || 'Dark',
        startPage: settings.startPage || 'Dashboard',
      })
    }
  }, [settings])

  const user = useStore((s) => s.user)
  const cloudSyncStatus = useStore((s) => s.cloudSyncStatus)
  const setAuthModalOpen = useStore((s) => s.setAuthModalOpen)
  const logout = useStore((s) => s.logout)
  const manualSync = useStore((s) => s.manualSync)

  const [syncing, setSyncing] = useState(false)
  const [showFbConfig, setShowFbConfig] = useState(false)
  const [fbConfig, setFbConfig] = useState(() => getSavedFirebaseConfig())
  const [fbConfigSaved, setFbConfigSaved] = useState(false)

  // Desktop widget preferences (stored by the Electron main process).
  const [widgetPrefs, setWidgetPrefs] = useState({
    openOnStartup: true,
    onlyWidgetOnStartup: true,
    dockSide: 'right',
  })

  useEffect(() => {
    if (!widgetAPI) return
    widgetAPI.getPrefs().then((p) => p && setWidgetPrefs((cur) => ({ ...cur, ...p })))
  }, [])

  const updateWidgetPrefs = (patch) => {
    setWidgetPrefs((p) => ({ ...p, ...patch }))
    widgetAPI?.setPrefs(patch)
  }

  const handleSyncNow = async () => {
    setSyncing(true)
    await manualSync()
    setTimeout(() => setSyncing(false), 800)
  }

  const handleSaveFirebaseConfig = (e) => {
    e.preventDefault()
    saveCustomFirebaseConfig(fbConfig)
    initFirebase(fbConfig)
    setFbConfigSaved(true)
    setTimeout(() => setFbConfigSaved(false), 2500)
  }

  const save = () => {
    updateSettings({
      userName: form.userName.trim() || (user?.displayName || 'Alex Morgan'),
      workspace: form.workspace.trim() || 'Personal Workspace',
      notifications: form.notifications,
      taskSound: form.taskSound,
      theme: form.theme,
      startPage: form.startPage,
    })
    setMessage('Saved')
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleClearAll = () => {
    if (
      window.confirm(
        'Clear all data?\n\nThis will remove all your tasks, projects, and habits so you can start completely fresh with an empty workspace.'
      )
    ) {
      clearAllData()
      setMessage('All data cleared')
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    }
  }

  const handleLoadDemo = () => {
    if (
      window.confirm(
        'Load sample demo data with example tasks, projects, and habits?'
      )
    ) {
      resetToDemoData()
      setMessage('Demo data loaded')
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    }
  }

  const initials = (user?.displayName || form.userName || 'User')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'AM'

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Header Row with Save Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F2027] pb-4">
        <div>
          <h1 className="text-xl font-bold text-zinc-100">Settings</h1>
          <p className="text-[12px] text-zinc-400">
            Manage your account, cloud sync, audio chimes, and workspace preferences.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {saved && (
            <span className="flex items-center gap-1 text-[12px] font-semibold text-emerald-400 anim-scale">
              <Check size={14} /> {message || 'Saved'}
            </span>
          )}
          <button
            onClick={save}
            className="flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-[12px] font-semibold text-black transition-all hover:bg-zinc-200 shadow-sm active:scale-95 cursor-pointer"
          >
            <Save size={13} /> Save Changes
          </button>
        </div>
      </div>

      {/* 2-Column Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* Column 1: Account / Cloud Sync & Appearance */}
        <div className="space-y-5">
          {/* Card 1: Cloud Sync & Account */}
          <div className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="flex items-center gap-2 text-[14px] font-semibold text-zinc-100">
                <Cloud size={16} className="text-emerald-400" /> Firebase Cloud Account
              </h2>
              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                user
                  ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/40'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
              }`}>
                <span className={`size-1.5 rounded-full ${user ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
                {user ? 'Multi-User Cloud Active' : 'Local Guest Mode'}
              </span>
            </div>

            {user ? (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3.5 rounded-xl border border-[#23242B] bg-[#141519] p-3">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      className="size-11 rounded-xl object-cover border border-[#2F313A] shrink-0"
                    />
                  ) : (
                    <div className="flex size-11 items-center justify-center rounded-xl border border-emerald-500/50 bg-[#1C1D24] text-sm font-bold text-white shrink-0">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-zinc-100 truncate">
                      {user.displayName || 'TaskFlow User'}
                    </span>
                    <span className="block text-[11px] text-zinc-400 truncate">
                      {user.email || 'Google Account'}
                    </span>
                    <span className="mt-0.5 inline-block text-[9px] font-mono text-zinc-500 truncate">
                      UID: {user.uid}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncNow}
                    disabled={syncing}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-[#2A2B35] bg-[#141519] py-2 text-[11px] font-medium text-zinc-200 hover:bg-[#202127] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw size={12} className={syncing ? 'animate-spin text-emerald-400' : ''} />
                    {syncing ? 'Syncing to Cloud...' : 'Sync Now'}
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-red-900/40 bg-red-950/20 px-3 py-2 text-[11px] font-medium text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer"
                  >
                    <LogOut size={12} /> Log Out
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[12px] text-zinc-400 leading-relaxed">
                  Sign in with Google or create an account to backup your tasks, habits, and project timelines securely in Cloud Firestore and sync seamlessly across all your devices.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 px-4 text-[12px] font-semibold text-black hover:bg-zinc-200 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
                >
                  <LogIn size={14} /> Sign In or Create Account
                </button>
              </div>
            )}

            {/* Custom Firebase Keys Accordion */}
            <div className="mt-4 pt-3 border-t border-[#23242B]">
              <button
                type="button"
                onClick={() => setShowFbConfig(!showFbConfig)}
                className="flex w-full items-center justify-between text-[11px] font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Key size={12} /> Custom Firebase Project Config
                </span>
                <span className="text-[10px] font-mono text-zinc-500">
                  {showFbConfig ? 'Hide' : 'Configure'}
                </span>
              </button>

              {showFbConfig && (
                <form onSubmit={handleSaveFirebaseConfig} className="mt-3 space-y-2.5 anim-fade">
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500">API Key</label>
                    <input
                      type="text"
                      value={fbConfig.apiKey || ''}
                      onChange={(e) => setFbConfig({ ...fbConfig, apiKey: e.target.value })}
                      placeholder="AIzaSy..."
                      className="w-full rounded-md border border-[#2A2B35] bg-[#111215] px-2.5 py-1 text-[11px] font-mono text-zinc-200 outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500">Project ID</label>
                      <input
                        type="text"
                        value={fbConfig.projectId || ''}
                        onChange={(e) => setFbConfig({ ...fbConfig, projectId: e.target.value })}
                        placeholder="my-taskflow-app"
                        className="w-full rounded-md border border-[#2A2B35] bg-[#111215] px-2.5 py-1 text-[11px] font-mono text-zinc-200 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-zinc-500">Auth Domain</label>
                      <input
                        type="text"
                        value={fbConfig.authDomain || ''}
                        onChange={(e) => setFbConfig({ ...fbConfig, authDomain: e.target.value })}
                        placeholder="my-taskflow.firebaseapp.com"
                        className="w-full rounded-md border border-[#2A2B35] bg-[#111215] px-2.5 py-1 text-[11px] font-mono text-zinc-200 outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    {fbConfigSaved ? (
                      <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                        <Check size={12} /> Config saved!
                      </span>
                    ) : <span />}
                    <button
                      type="submit"
                      className="rounded-md border border-[#2E303C] bg-[#22242D] px-3 py-1 text-[11px] font-medium text-zinc-200 hover:bg-[#2A2C38] cursor-pointer"
                    >
                      Save Custom Keys
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Card 2: Appearance */}
          <div className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5 shadow-sm">
            <h2 className="mb-3.5 flex items-center gap-2 text-[14px] font-semibold text-zinc-100">
              <Palette size={15} className="text-zinc-400" /> Appearance &amp; Startup
            </h2>
            <div className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">Theme</label>
                <div className="flex gap-2">
                  {['Dark', 'Light', 'System'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm({ ...form, theme: t })}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                        form.theme === t
                          ? 'border-[#383A48] bg-[#22242B] text-white shadow-sm'
                          : 'border-[#262732] bg-[#141519] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-zinc-400">Default Start Page</label>
                <div className="flex flex-wrap gap-2">
                  {['Dashboard', 'Tasks', 'Projects', 'Habits', 'Calendar'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setForm({ ...form, startPage: p })}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                        form.startPage === p
                          ? 'border-[#383A48] bg-[#22242B] text-white shadow-sm'
                          : 'border-[#262732] bg-[#141519] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* Card 2b: Desktop Widget */}
          <div className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5 shadow-sm">
            <h2 className="mb-1.5 flex items-center gap-2 text-[14px] font-semibold text-zinc-100">
              <LayoutDashboard size={15} className="text-zinc-400" /> Desktop Widget
            </h2>
            <p className="mb-3.5 text-[11px] text-zinc-400 leading-relaxed">
              A small always-on-top panel for today&apos;s tasks and habits. Open the full app from the widget anytime.
            </p>
            <div className="space-y-2.5">
              <div
                onClick={() => updateWidgetPrefs({ openOnStartup: !widgetPrefs.openOnStartup })}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#262732] bg-[#141519] p-3 transition-colors hover:border-[#353744]"
              >
                <div>
                  <div className="text-[12px] font-medium text-zinc-200">Launch widget at login</div>
                  <div className="text-[10px] text-zinc-500">Widget appears when the laptop starts</div>
                </div>
                <button
                  type="button"
                  aria-label="Toggle widget at login"
                  onClick={(e) => {
                    e.stopPropagation()
                    updateWidgetPrefs({ openOnStartup: !widgetPrefs.openOnStartup })
                  }}
                  className={`relative h-5 w-9 rounded-full transition-colors cursor-pointer ${
                    widgetPrefs.openOnStartup ? 'bg-white' : 'bg-[#181920] border border-[#2D2E38]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-4 rounded-full transition-all ${
                      widgetPrefs.openOnStartup ? 'left-[18px] bg-black' : 'left-0.5 bg-zinc-500'
                    }`}
                  />
                </button>
              </div>

              <div
                onClick={() => updateWidgetPrefs({ onlyWidgetOnStartup: !widgetPrefs.onlyWidgetOnStartup })}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#262732] bg-[#141519] p-3 transition-colors hover:border-[#353744]"
              >
                <div>
                  <div className="text-[12px] font-medium text-zinc-200">Startup: widget only</div>
                  <div className="text-[10px] text-zinc-500">Do not auto-open the full app on login</div>
                </div>
                <button
                  type="button"
                  aria-label="Toggle widget only startup"
                  onClick={(e) => {
                    e.stopPropagation()
                    updateWidgetPrefs({ onlyWidgetOnStartup: !widgetPrefs.onlyWidgetOnStartup })
                  }}
                  className={`relative h-5 w-9 rounded-full transition-colors cursor-pointer ${
                    widgetPrefs.onlyWidgetOnStartup ? 'bg-white' : 'bg-[#181920] border border-[#2D2E38]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-4 rounded-full transition-all ${
                      widgetPrefs.onlyWidgetOnStartup ? 'left-[18px] bg-black' : 'left-0.5 bg-zinc-500'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#262732] bg-[#141519] p-3">
                <div>
                  <div className="text-[12px] font-medium text-zinc-200">Dock side</div>
                  <div className="text-[10px] text-zinc-500">Where the widget sits on screen</div>
                </div>
                <div className="flex rounded-lg border border-[#2A2B35] bg-[#111215] p-0.5">
                  {['left', 'right'].map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => updateWidgetPrefs({ dockSide: side })}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                        widgetPrefs.dockSide === side
                          ? 'bg-[#22242B] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {side}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Column 2: Sounds & Data Management */}
        <div className="space-y-5">
          {/* Card 3: Sounds */}
          <div className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5 shadow-sm">
            <h2 className="mb-3.5 flex items-center gap-2 text-[14px] font-semibold text-zinc-100">
              <Volume2 size={15} className="text-zinc-400" /> Audio &amp; Chimes
            </h2>
            <div className="space-y-2.5">
              <div
                onClick={() => setForm({ ...form, notifications: !form.notifications })}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#262732] bg-[#141519] p-3 transition-colors hover:border-[#353744]"
              >
                <div>
                  <div className="text-[12px] font-medium text-zinc-200">Timer Chime</div>
                  <div className="text-[10px] text-zinc-500">Play crystal sound when focus timer finishes</div>
                </div>
                <button
                  type="button"
                  aria-label="Toggle timer chime"
                  onClick={(e) => {
                    e.stopPropagation()
                    setForm({ ...form, notifications: !form.notifications })
                  }}
                  className={`relative h-5 w-9 rounded-full transition-colors cursor-pointer ${
                    form.notifications ? 'bg-white' : 'bg-[#181920] border border-[#2D2E38]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-4 rounded-full transition-all ${
                      form.notifications ? 'left-[18px] bg-black' : 'left-0.5 bg-zinc-500'
                    }`}
                  />
                </button>
              </div>

              <div
                onClick={() => setForm({ ...form, taskSound: !form.taskSound })}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#262732] bg-[#141519] p-3 transition-colors hover:border-[#353744]"
              >
                <div>
                  <div className="text-[12px] font-medium text-zinc-200">Task Done Sound</div>
                  <div className="text-[10px] text-zinc-500">Play chime on marking tasks / steps completed</div>
                </div>
                <button
                  type="button"
                  aria-label="Toggle task sound"
                  onClick={(e) => {
                    e.stopPropagation()
                    setForm({ ...form, taskSound: !form.taskSound })
                  }}
                  className={`relative h-5 w-9 rounded-full transition-colors cursor-pointer ${
                    form.taskSound ? 'bg-white' : 'bg-[#181920] border border-[#2D2E38]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-4 rounded-full transition-all ${
                      form.taskSound ? 'left-[18px] bg-black' : 'left-0.5 bg-zinc-500'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Card 4: Data Management */}
          <div className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5 shadow-sm">
            <h2 className="mb-2 flex items-center gap-2 text-[14px] font-semibold text-zinc-100">
              <Database size={15} className="text-zinc-400" /> Data &amp; Backup
            </h2>
            <p className="mb-3.5 text-[11px] text-zinc-400">
              Your tasks, projects, habits, and time logs are saved locally in your browser.
            </p>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                type="button"
                onClick={() => {
                  const data = JSON.stringify(useStore.getState(), null, 2)
                  const blob = new Blob([data], { type: 'application/json' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = 'taskflow-data.json'
                  a.click()
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-[#2A2B35] bg-[#141519] px-3 py-2 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-[#202127] cursor-pointer"
              >
                <Download size={12} /> Export Backup
              </button>
              <label className="flex items-center justify-center gap-1.5 rounded-lg border border-[#2A2B35] bg-[#141519] px-3 py-2 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-[#202127] cursor-pointer">
                <Upload size={12} /> Import Backup
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const reader = new FileReader()
                    reader.onload = (ev) => {
                      try {
                        const parsed = JSON.parse(ev.target?.result)
                        if (parsed.tasks) useStore.setState(parsed)
                        window.location.reload()
                      } catch (err) {
                        console.error('Failed to import data', err)
                      }
                    }
                    reader.readAsText(file)
                  }}
                />
              </label>
            </div>

            <div className="space-y-2 border-t border-[#23242B] pt-3">
              <button
                type="button"
                onClick={handleClearAll}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-800/40 bg-[#28181C] px-3 py-1.5 text-[11px] font-medium text-red-300 transition-colors hover:bg-[#341C22] cursor-pointer"
              >
                <Trash2 size={12} /> Clear All Data (Fresh Start)
              </button>
              <button
                type="button"
                onClick={handleLoadDemo}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2A2B35] bg-[#141519] px-3 py-1.5 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-[#202127] hover:text-zinc-200 cursor-pointer"
              >
                <Sparkles size={12} /> Load Sample Demo Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
