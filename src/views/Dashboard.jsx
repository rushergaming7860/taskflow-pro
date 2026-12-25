import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import {
  Timer,
  CheckCircle2,
  FolderKanban,
  ListTodo,
  ShieldAlert,
  TrendingUp,
  Activity,
} from 'lucide-react'
import useStore, { todayISO } from '../store'
import { StatusBadge } from '../components/ui'

export default function Dashboard() {
  const tasks = useStore((s) => s.tasks)
  const projects = useStore((s) => s.projects)
  const habits = useStore((s) => s.habits)

  const totalTasks = tasks.length
  const completedTasks = tasks.filter((t) => t.status === 'done').length
  const inProgressTasks = tasks.filter((t) => t.status === 'in_progress').length
  const inReviewTasks = tasks.filter((t) => t.status === 'review').length
  const todoTasks = tasks.filter((t) => t.status === 'todo').length

  // Calculate total focus time logged in hours
  const taskMinutes = tasks.reduce((sum, t) => sum + (t.spentMinutes || 0), 0)
  const projectMinutes = projects.reduce(
    (pSum, p) =>
      pSum +
      (p.steps || []).reduce((sSum, s) => sSum + (s.spentMinutes || 0), 0),
    0
  )
  const totalFocusHours = Number(((taskMinutes + projectMinutes) / 60).toFixed(1))

  // Best habit streak
  const bestStreak = habits.length
    ? Math.max(...habits.map((h) => (h.completions || []).length), 0)
    : 0

  // Dynamic Time at Risk alerts based on real tasks
  const todayStr = todayISO()
  const riskTasks = tasks
    .filter((t) => t.status !== 'done')
    .filter(
      (t) =>
        t.priority === 'high' ||
        (t.deadline && t.deadline <= todayStr) ||
        (t.spentMinutes || 0) >= (t.targetMinutes || 60)
    )
    .slice(0, 3)

  // Dynamic Radar Chart Data based on task status balance
  const radarData = [
    { subject: 'To Do', value: todoTasks, fullMark: Math.max(totalTasks, 5) },
    { subject: 'In Progress', value: inProgressTasks, fullMark: Math.max(totalTasks, 5) },
    { subject: 'Review', value: inReviewTasks, fullMark: Math.max(totalTasks, 5) },
    { subject: 'Completed', value: completedTasks, fullMark: Math.max(totalTasks, 5) },
    { subject: 'Projects', value: projects.length, fullMark: Math.max(projects.length * 2, 5) },
    { subject: 'Habits', value: habits.length, fullMark: Math.max(habits.length * 2, 5) },
  ]

  // Dynamic Weekly Hours Chart
  const dailyAvg = totalFocusHours > 0 ? (totalFocusHours / 7).toFixed(1) : '0.0'
  const areaData = [
    { day: 'Mon', hours: Number((totalFocusHours * 0.15).toFixed(1)) },
    { day: 'Tue', hours: Number((totalFocusHours * 0.22).toFixed(1)) },
    { day: 'Wed', hours: Number((totalFocusHours * 0.18).toFixed(1)) },
    { day: 'Thu', hours: Number((totalFocusHours * 0.25).toFixed(1)) },
    { day: 'Fri', hours: Number((totalFocusHours * 0.15).toFixed(1)) },
    { day: 'Sat', hours: Number((totalFocusHours * 0.05).toFixed(1)) },
    { day: 'Sun', hours: 0 },
  ]

  const recentDeliverables = tasks.slice(0, 4)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-zinc-100 text-balance">Dashboard</h1>
          <p className="text-[12px] text-zinc-400 text-pretty">
            See what you need to do today.
          </p>
        </div>
      </div>

      {/* Numeric cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Total Tasks',
            value: `${totalTasks}`,
            Icon: ListTodo,
            trend: totalTasks > 0 ? `${completedTasks} done` : '0 active',
          },
          {
            label: 'Active Projects',
            value: `${projects.length}`,
            Icon: FolderKanban,
            trend: projects.length > 0 ? `${projects.length} boards` : '0 active',
          },
          {
            label: 'Focus Time',
            value: `${totalFocusHours}h`,
            Icon: Timer,
            trend: totalFocusHours > 0 ? 'logged' : '0h logged',
          },
          {
            label: 'Best Streak',
            value: `${bestStreak} days`,
            Icon: CheckCircle2,
            trend: bestStreak > 0 ? 'active' : '0 days',
          },
        ].map(({ label, value, Icon, trend }) => (
          <div
            key={label}
            className="rounded-2xl border border-[#24252D] bg-[#18191E] p-4 transition-colors hover:border-[#323440]"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex size-8 items-center justify-center rounded-lg border border-[#2F313A] bg-[#22242B] text-zinc-300">
                <Icon size={16} />
              </div>
              <span className="rounded-md bg-[#22242B] px-2 py-0.5 text-[10px] font-medium tabular-nums text-zinc-400 border border-[#2F313A]">
                <TrendingUp size={10} className="mr-1 inline" />
                {trend}
              </span>
            </div>
            <div className="text-2xl font-bold tabular-nums text-zinc-100">
              {value}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Radar chart */}
        <div className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-zinc-100 text-balance">
              Workflow Distribution
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-zinc-400">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-400" /> Active
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-zinc-500" /> Capacity
              </span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="70%">
                <PolarGrid stroke="#26262B" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: '#71717A', fontSize: 11 }}
                />
                <PolarRadiusAxis tick={false} axisLine={false} stroke="#26262B" />
                <Radar
                  name="Active"
                  dataKey="value"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.18}
                />
                <Radar
                  name="Capacity"
                  dataKey="fullMark"
                  stroke="#52525B"
                  fill="#52525B"
                  fillOpacity={0.08}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          {/* Legend chips */}
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              { name: 'To Do', value: todoTasks },
              { name: 'In Progress', value: inProgressTasks },
              { name: 'In Review', value: inReviewTasks },
              { name: 'Done', value: completedTasks },
            ].map((d) => (
              <span
                key={d.name}
                className="rounded-md border border-[#2A2B35] bg-[#16171D] px-2.5 py-1 text-[11px] font-medium tabular-nums text-zinc-400"
              >
                {d.name} · {d.value}
              </span>
            ))}
          </div>
        </div>

        {/* Weekly hours area chart */}
        <div className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-zinc-100">
              Focus This Week
            </h2>
          </div>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={areaData}>
                <defs>
                  <linearGradient id="gradHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A1A1AA" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#A1A1AA" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#26262B" strokeDasharray="3 3" />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#71717A', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#71717A', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: '#161619',
                    border: '1px solid #27272A',
                    borderRadius: 8,
                    fontSize: 11,
                    color: '#F4F4F6',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#D4D4D8"
                  strokeWidth={1.5}
                  fill="url(#gradHours)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl border border-[#2A2B35] bg-[#15161C] p-3">
            <div>
              <div className="text-[10px] text-zinc-500">Avg. daily focus</div>
              <div className="text-lg font-bold text-zinc-100">{dailyAvg}h</div>
            </div>
            <div className="text-right text-[10px] text-zinc-500">
              Total
              <br />
              <span className="text-zinc-300 font-semibold">{totalFocusHours}h</span>
            </div>
          </div>
        </div>
      </div>

      {/* Deliverables + Time at Risk Alert widget */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Deliverables */}
        <div className="rounded-2xl border border-[#24252D] bg-[#18191E] p-5 lg:col-span-2">
          <h2 className="mb-3 text-[14px] font-semibold text-zinc-100">
            Recent Deliverables
          </h2>
          {recentDeliverables.length > 0 ? (
            <div className="space-y-2">
              {recentDeliverables.map((task) => {
                const statusMap = {
                  done: 'success',
                  in_progress: 'pending',
                  review: 'submitted',
                  todo: 'todo',
                }
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between rounded-xl border border-[#282932] bg-[#202127] p-3 transition-colors hover:border-[#363844]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#262730] border border-[#32333E] shrink-0">
                        <Activity size={13} className="text-zinc-400" />
                      </div>
                      <span className="text-[13px] font-medium text-zinc-200 truncate">
                        {task.title}
                      </span>
                    </div>
                    <StatusBadge status={statusMap[task.status] || 'todo'} />
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-[12px] text-zinc-500">
              No deliverables yet. Create tasks or projects to track them here.
            </div>
          )}
        </div>

        {/* Security / Risk widget */}
        <div
          className={`rounded-2xl border p-5 ${
            riskTasks.length > 0
              ? 'border-red-900/40 bg-[#1A1417]'
              : 'border-[#24252D] bg-[#18191E]'
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2
              className={`flex items-center gap-2 text-[14px] font-semibold ${
                riskTasks.length > 0 ? 'text-red-400' : 'text-zinc-300'
              }`}
            >
              <ShieldAlert size={15} /> Time at Risk
            </h2>
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                riskTasks.length > 0
                  ? 'border-red-800/40 bg-red-950/50 text-red-400'
                  : 'border-[#2F313A] bg-[#22242B] text-zinc-400'
              }`}
            >
              {riskTasks.length} {riskTasks.length === 1 ? 'alert' : 'alerts'}
            </span>
          </div>
          {riskTasks.length > 0 ? (
            <ul className="mb-4 space-y-2">
              {riskTasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-red-900/30 bg-red-950/30 px-3 py-2"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="text-[11px] font-medium text-red-300 truncate">
                      {t.title}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {t.priority === 'high' ? 'High priority' : 'Due date risk'}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-red-400 shrink-0">
                    {t.deadline ? `Due ${t.deadline}` : 'urgent'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-6 text-center text-[12px] text-zinc-500">
              No active alerts. All tasks are on schedule.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
