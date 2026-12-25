import { useEffect, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Command,
  ExternalLink,
  LayoutGrid,
  Minus,
  PanelRight,
  PanelLeft,
  ListTodo,
} from 'lucide-react'

const widgetAPI = typeof window !== 'undefined' ? window.widgetAPI : null

function Toggle({ checked, onChange, label, ariaLabel }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={ariaLabel || label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-emerald-500' : 'bg-[#2A2C35]'
      }`}
    >
      <span
        className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'left-4.5' : 'left-0.5'
        }`}
      />
    </button>
  )
}

function WidgetPreview() {
  return (
    <div className="w-[220px] shrink-0 rounded-xl border border-[#2B2D3A] bg-[#18191E] p-2.5 shadow-xl">
      <div className="flex items-center justify-between border-b border-[#24252D] pb-2">
        <div className="flex items-center gap-1.5 text-zinc-200">
          <ListTodo size={13} />
          <LayoutGrid size={13} className="text-zinc-500" />
        </div>
        <div className="flex items-center gap-1 text-zinc-500">
          <ExternalLink size={12} />
          <Minus size={12} />
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1">
        {[22, 23, 24, 25, 26, 27].map((d, i) => (
          <span
            key={d}
            className={`flex h-5 flex-1 items-center justify-center rounded text-[9px] font-medium ${
              i === 2 ? 'bg-white text-black font-semibold' : 'text-zinc-500'
            }`}
          >
            {d}
          </span>
        ))}
        <CalendarDays size={11} className="shrink-0 text-zinc-500" />
      </div>
      <div className="mt-2 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
        Today
      </div>
      <div className="flex items-center gap-1.5 py-1 text-[10px] text-zinc-200">
        <Circle size={10} className="text-zinc-500" />
        <span className="flex-1 truncate">Review sprint notes</span>
        <span className="size-1.5 rounded-full bg-amber-400" />
      </div>
      <div className="flex items-center gap-1.5 py-1 text-[10px] text-zinc-200">
        <Circle size={10} className="text-zinc-500" />
        <span className="flex-1 truncate">Ship widget update</span>
        <span className="size-1.5 rounded-full bg-rose-400" />
      </div>
      <div className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">
        Habits
      </div>
      <div className="flex items-center gap-1.5 py-1 text-[10px] text-zinc-200">
        <CheckCircle2 size={10} className="text-emerald-400" />
        <span className="flex-1 truncate">Morning reading</span>
        <span className="text-zinc-500">1/1</span>
      </div>
    </div>
  )
}

export default function WidgetsView() {
  const [prefs, setPrefs] = useState({
    openOnStartup: true,
    onlyWidgetOnStartup: true,
    widgetEnabled: true,
    dockSide: 'right',
    chip: false,
  })
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!widgetAPI) return
    let alive = true
    const refresh = async () => {
      const [p, v] = await Promise.all([widgetAPI.getPrefs(), widgetAPI.isVisible()])
      if (!alive) return
      if (p) setPrefs((cur) => ({ ...cur, ...p }))
      setVisible(Boolean(v))
    }
    refresh()
    const off = widgetAPI.onPrefsChanged((p) => {
      if (alive && p) setPrefs((cur) => ({ ...cur, ...p }))
    })
    return () => {
      alive = false
      off?.()
    }
  }, [])

  const enabled = Boolean(prefs.widgetEnabled)

  const setEnabled = (next) => {
    setPrefs((cur) => ({ ...cur, widgetEnabled: next }))
    setVisible(next)
    if (next) widgetAPI?.showWidget()
    else widgetAPI?.hideWidget()
  }

  const updatePrefs = (patch) => {
    setPrefs((cur) => ({ ...cur, ...patch }))
    widgetAPI?.setPrefs(patch)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl border border-[#2B2D3A] bg-[#1A1B22] text-white">
              <LayoutGrid size={18} />
            </div>
            <h1 className="text-[22px] font-semibold tracking-tight text-zinc-100">Widgets</h1>
          </div>
          <p className="mt-1.5 text-[12px] text-zinc-400">
            Control the always-on-top TaskFlow desktop widget.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
            enabled && visible
              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
              : 'border-[#2A2C35] bg-[#16171E] text-zinc-400'
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              enabled && visible ? 'bg-emerald-400' : 'bg-zinc-500'
            }`}
          />
          {enabled && visible ? 'Active' : 'Off'}
        </span>
      </div>

      {/* Desktop Widget card */}
      <div className="rounded-2xl border border-[#24252D] bg-[#16171E] p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#2E303B] bg-[#1C1D24] text-white">
              <Command size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold text-zinc-100">TaskFlow Desktop Widget</h2>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">
                Floating Tasks &amp; Habits panel with a date strip, quick add, and a minimize-to-edge box.
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px] text-zinc-400">
                <span className="rounded-md border border-[#2A2C35] bg-[#141519] px-2 py-0.5">
                  Always on top
                </span>
                <span className="rounded-md border border-[#2A2C35] bg-[#141519] px-2 py-0.5">
                  {prefs.dockSide === 'left' ? 'Docked left' : 'Docked right'}
                </span>
                <span className="rounded-md border border-[#2A2C35] bg-[#141519] px-2 py-0.5">
                  {prefs.width || 380} × {prefs.height || 560}
                </span>
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="text-[12px] font-medium text-zinc-300">{enabled ? 'On' : 'Off'}</span>
            <Toggle
              checked={enabled}
              onChange={setEnabled}
              label="TaskFlow Desktop Widget"
              ariaLabel="Toggle desktop widget"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-center border-t border-[#24252D] pt-5">
          <WidgetPreview />
        </div>
      </div>

      {/* Widget options */}
      <div className="rounded-2xl border border-[#24252D] bg-[#16171E] p-5">
        <h3 className="text-[13px] font-semibold text-zinc-100">Widget settings</h3>
        <div className="mt-3 divide-y divide-[#24252D]">
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <div className="text-[12px] font-medium text-zinc-200">Show widget at startup</div>
              <div className="text-[11px] text-zinc-500">
                Automatically open the widget when you sign in.
              </div>
            </div>
            <Toggle
              checked={prefs.openOnStartup}
              onChange={(v) => updatePrefs({ openOnStartup: v })}
              label="Show widget at startup"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <div className="text-[12px] font-medium text-zinc-200">Only widget at startup</div>
              <div className="text-[11px] text-zinc-500">
                Keep the full app closed until you open it from the widget.
              </div>
            </div>
            <Toggle
              checked={prefs.onlyWidgetOnStartup}
              onChange={(v) => updatePrefs({ onlyWidgetOnStartup: v })}
              label="Only widget at startup"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <div className="text-[12px] font-medium text-zinc-200">Default dock side</div>
              <div className="text-[11px] text-zinc-500">
                Which screen edge the minimized box attaches to.
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-[#2A2C35] bg-[#141519] p-1">
              {[
                { side: 'left', label: 'Left', Icon: PanelLeft },
                { side: 'right', label: 'Right', Icon: PanelRight },
              ].map(({ side, label, Icon }) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => {
                    updatePrefs({ dockSide: side })
                    widgetAPI?.dock(side)
                  }}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    prefs.dockSide === side
                      ? 'bg-white text-black'
                      : 'text-zinc-400 hover:bg-[#22242B] hover:text-zinc-200'
                  }`}
                >
                  <Icon size={13} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#24252D] pt-4">
          <button
            type="button"
            onClick={() => setEnabled(true)}
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25 cursor-pointer"
          >
            {enabled ? 'Bring widget forward' : 'Turn on widget'}
          </button>
        </div>
      </div>
    </div>
  )
}
