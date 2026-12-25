import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import {
  saveUserDataToFirestore,
  subscribeToUserFirestore,
  logoutUser,
} from './firebase'

let unsubscribeFirestore = null
let cloudSyncTimeout = null

function scheduleCloudSync(get) {
  const user = get().user
  if (!user || !user.uid) return
  if (cloudSyncTimeout) clearTimeout(cloudSyncTimeout)
  get().setCloudSyncStatus('syncing')
  cloudSyncTimeout = setTimeout(async () => {
    try {
      const state = get()
      const payload = {
        tasks: state.tasks || [],
        projects: state.projects || [],
        habits: state.habits || [],
        routineTemplates: state.routineTemplates || [],
        settings: state.settings || {},
        dashboardData: state.dashboardData || {},
      }
      await saveUserDataToFirestore(user.uid, payload)
      get().setCloudSyncStatus('synced')
    } catch (e) {
      console.error('Cloud sync error:', e)
      get().setCloudSyncStatus('error')
    }
  }, 800)
}

const now = () => Date.now()

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function seedTasks() {
  return [
    // --- To Do ---
    {
      id: uuid(),
      title: 'Draft OpenAPI specs for v2 endpoints',
      priority: 'high',
      status: 'todo',
      notes: '<p>Document authentication, workspace membership, and real-time event streaming endpoints.</p>',
      targetMinutes: 90,
      spentMinutes: 0,
      assignedTo: 'AM',
      deadline: addDaysToISO(2),
      scheduleDate: addDaysToISO(2),
      time: '11:00',
      createdAt: now() - 86400000 * 2,
    },
    {
      id: uuid(),
      title: 'Prepare sprint retrospective slides',
      priority: 'low',
      status: 'todo',
      notes: '<p>Gather sprint velocity metrics and customer feedback takeaways.</p>',
      targetMinutes: 45,
      spentMinutes: 0,
      assignedTo: 'JL',
      deadline: addDaysToISO(3),
      scheduleDate: addDaysToISO(3),
      time: '15:30',
      createdAt: now() - 86400000,
    },
    {
      id: uuid(),
      title: 'Security audit on external npm dependencies',
      priority: 'medium',
      status: 'todo',
      notes: '<p>Scan bundle with Snyk and update vulnerable transitive dependencies.</p>',
      targetMinutes: 60,
      spentMinutes: 0,
      assignedTo: 'MK',
      deadline: addDaysToISO(5),
      scheduleDate: todayISO(),
      time: '16:00',
      createdAt: now(),
    },
    {
      id: uuid(),
      title: 'Design token migration for Dark High-Contrast mode',
      priority: 'low',
      status: 'todo',
      notes: '<p>Align CSS variables with WCAG 2.1 AAA contrast ratios across modals and dropdowns.</p>',
      targetMinutes: 45,
      spentMinutes: 0,
      assignedTo: 'SR',
      deadline: addDaysToISO(4),
      scheduleDate: addDaysToISO(4),
      time: '17:00',
      createdAt: now(),
    },

    // --- In Progress ---
    {
      id: uuid(),
      title: 'Real-time WebSocket sync engine',
      priority: 'high',
      status: 'in_progress',
      notes: '<p>Implement client-side optimistic UI updates and server reconciliation with conflict resolution.</p>',
      targetMinutes: 180,
      spentMinutes: 85,
      assignedTo: 'AM',
      deadline: todayISO(),
      scheduleDate: todayISO(),
      time: '10:00',
      createdAt: now() - 86400000 * 3,
    },
    {
      id: uuid(),
      title: 'Tone-on-tone dark theme illustrations',
      priority: 'medium',
      status: 'in_progress',
      notes: '<p>Create custom SVGs for empty states, streak celebratory modals, and onboarding steps.</p>',
      targetMinutes: 120,
      spentMinutes: 60,
      assignedTo: 'JL',
      deadline: todayISO(),
      scheduleDate: todayISO(),
      time: '14:00',
      createdAt: now() - 86400000 * 2,
    },
    {
      id: uuid(),
      title: 'PostgreSQL query optimization for habits heatmap',
      priority: 'high',
      status: 'in_progress',
      notes: '<p>Add composite index on (user_id, date, completed) to speed up 12-week query.</p>',
      targetMinutes: 100,
      spentMinutes: 45,
      assignedTo: 'MK',
      deadline: addDaysToISO(1),
      scheduleDate: addDaysToISO(1),
      time: '16:00',
      createdAt: now() - 86400000,
    },

    // --- In Review ---
    {
      id: uuid(),
      title: 'PR #148: Supabase Biometric Auth & Multi-tenant Roles',
      priority: 'high',
      status: 'review',
      notes: '<p>Includes WebAuthn biometric fallback and JWT claims verification middleware.</p>',
      targetMinutes: 75,
      spentMinutes: 70,
      assignedTo: 'SR',
      deadline: todayISO(),
      scheduleDate: todayISO(),
      time: '17:30',
      createdAt: now() - 86400000 * 2,
    },
    {
      id: uuid(),
      title: 'Landing page copy & value proposition overhaul',
      priority: 'medium',
      status: 'review',
      notes: '<p>Revised hero headline: The Intelligent Command Center for Modern Engineering Teams.</p>',
      targetMinutes: 60,
      spentMinutes: 50,
      assignedTo: 'JL',
      deadline: addDaysToISO(1),
      scheduleDate: addDaysToISO(1),
      time: '12:00',
      createdAt: now() - 86400000,
    },
    {
      id: uuid(),
      title: 'Redis cache cluster eviction & telemetry hooks',
      priority: 'high',
      status: 'review',
      notes: '<p>Benchmarked LRU cache eviction and added OpenTelemetry spans for cache misses.</p>',
      targetMinutes: 60,
      spentMinutes: 55,
      assignedTo: 'AM',
      deadline: todayISO(),
      scheduleDate: todayISO(),
      time: '18:15',
      createdAt: now() - 86400000,
    },

    // --- Done ---
    {
      id: uuid(),
      title: 'Production Vite build pipeline & Oxlint integration',
      priority: 'high',
      status: 'done',
      notes: '<p>Replaced ESLint with fast Oxlint and enabled tree-shaking for Lucide icons.</p>',
      targetMinutes: 120,
      spentMinutes: 115,
      assignedTo: 'MK',
      deadline: addDaysToISO(-1),
      scheduleDate: addDaysToISO(-1),
      time: '09:30',
      createdAt: now() - 86400000 * 4,
    },
    {
      id: uuid(),
      title: 'Interactive 12-week consistency heatmap with day inspector',
      priority: 'high',
      status: 'done',
      notes: '<p>Added modal popup allowing users to drill down into exact completion timestamps.</p>',
      targetMinutes: 150,
      spentMinutes: 140,
      assignedTo: 'AM',
      deadline: addDaysToISO(-1),
      scheduleDate: addDaysToISO(-1),
      time: '13:00',
      createdAt: now() - 86400000 * 3,
    },
    {
      id: uuid(),
      title: 'Customer cohort interviews on weekly sprint planning',
      priority: 'low',
      status: 'done',
      notes: '<p>Interviewed 8 engineering leads. Key insight: Calendar week view is heavily preferred for daily standups.</p>',
      targetMinutes: 90,
      spentMinutes: 90,
      assignedTo: 'SR',
      deadline: addDaysToISO(-3),
      scheduleDate: addDaysToISO(-3),
      time: '15:00',
      createdAt: now() - 86400000 * 5,
    },
  ]
}

export function seedProjects() {
  return [
    {
      id: 'proj-1',
      name: 'AI Analytics Dashboard 2.0',
      createdAt: now() - 86400000 * 10,
      steps: [
        {
          id: uuid(),
          name: 'User Journey Mapping & Wireframing',
          completed: true,
          startDate: addDaysToISO(-7),
          deadline: addDaysToISO(-5),
          targetMinutes: 120,
          spentMinutes: 110,
        },
        {
          id: uuid(),
          name: 'High-Fidelity Component System',
          completed: true,
          startDate: addDaysToISO(-5),
          deadline: addDaysToISO(-2),
          targetMinutes: 180,
          spentMinutes: 165,
        },
        {
          id: uuid(),
          name: 'FastAPI Data Pipeline & Aggregation',
          completed: false,
          startDate: addDaysToISO(-1),
          deadline: addDaysToISO(2),
          targetMinutes: 240,
          spentMinutes: 135,
        },
        {
          id: uuid(),
          name: 'Staging Benchmark & Load Testing',
          completed: false,
          startDate: addDaysToISO(2),
          deadline: addDaysToISO(6),
          targetMinutes: 180,
          spentMinutes: 0,
        },
      ],
    },
    {
      id: 'proj-2',
      name: 'TaskFlow Mobile App MVP',
      createdAt: now() - 86400000 * 8,
      steps: [
        {
          id: uuid(),
          name: 'Expo & React Native Architecture',
          completed: true,
          startDate: addDaysToISO(-6),
          deadline: addDaysToISO(-3),
          targetMinutes: 120,
          spentMinutes: 100,
        },
        {
          id: uuid(),
          name: 'WatermelonDB Offline Sync Engine',
          completed: true,
          startDate: addDaysToISO(-3),
          deadline: addDaysToISO(-1),
          targetMinutes: 200,
          spentMinutes: 190,
        },
        {
          id: uuid(),
          name: 'Push Notifications & Reminders',
          completed: false,
          startDate: todayISO(),
          deadline: addDaysToISO(3),
          targetMinutes: 150,
          spentMinutes: 50,
        },
        {
          id: uuid(),
          name: 'App Store & Play Store Submission',
          completed: false,
          startDate: addDaysToISO(3),
          deadline: addDaysToISO(7),
          targetMinutes: 120,
          spentMinutes: 0,
        },
      ],
    },
    {
      id: 'proj-3',
      name: 'Growth & Content Engine',
      createdAt: now() - 86400000 * 6,
      steps: [
        {
          id: uuid(),
          name: 'SaaS Pricing & Plan Restructuring',
          completed: true,
          startDate: addDaysToISO(-5),
          deadline: addDaysToISO(-2),
          targetMinutes: 90,
          spentMinutes: 90,
        },
        {
          id: uuid(),
          name: 'Stripe Customer Portal & Invoicing',
          completed: true,
          startDate: addDaysToISO(-2),
          deadline: todayISO(),
          targetMinutes: 150,
          spentMinutes: 140,
        },
        {
          id: uuid(),
          name: 'Onboarding Email Retention Drip',
          completed: false,
          startDate: todayISO(),
          deadline: addDaysToISO(4),
          targetMinutes: 120,
          spentMinutes: 30,
        },
      ],
    },
    {
      id: 'proj-4',
      name: 'Cloud Infrastructure & CI/CD',
      createdAt: now() - 86400000 * 5,
      steps: [
        {
          id: uuid(),
          name: 'Kubernetes Cluster & Ingress Setup',
          completed: true,
          startDate: addDaysToISO(-5),
          deadline: addDaysToISO(-3),
          targetMinutes: 120,
          spentMinutes: 120,
        },
        {
          id: uuid(),
          name: 'Automated GitHub Actions Docker Matrix',
          completed: true,
          startDate: addDaysToISO(-3),
          deadline: addDaysToISO(-1),
          targetMinutes: 90,
          spentMinutes: 85,
        },
        {
          id: uuid(),
          name: 'Zero-Downtime Blue/Green Deployment',
          completed: false,
          startDate: todayISO(),
          deadline: addDaysToISO(2),
          targetMinutes: 150,
          spentMinutes: 45,
        },
        {
          id: uuid(),
          name: 'Distributed Tracing with Grafana & Loki',
          completed: false,
          startDate: addDaysToISO(2),
          deadline: addDaysToISO(5),
          targetMinutes: 120,
          spentMinutes: 0,
        },
      ],
    },
  ]
}

export function seedHabits() {
  const today = todayISO()
  const pastDays = (n) => {
    const arr = []
    for (let i = 1; i <= n; i++) {
      arr.push(addDaysToISO(-i))
    }
    return arr
  }

  const yesterdayRecords = {
    fajr: '05:30',
    zuhr: '13:15',
    asr: '16:45',
    maghrib: '19:10',
    isha: '20:30',
  }

  return [
    {
      id: 'habit-1',
      name: 'Daily Prayers (Namaz)',
      priority: 'high',
      subTasks: [
        { id: 'fajr', label: 'Fajr' },
        { id: 'zuhr', label: 'Zuhr' },
        { id: 'asr', label: 'Asr' },
        { id: 'maghrib', label: 'Maghrib' },
        { id: 'isha', label: 'Isha' },
      ],
      records: {
        [addDaysToISO(-3)]: yesterdayRecords,
        [addDaysToISO(-2)]: yesterdayRecords,
        [addDaysToISO(-1)]: yesterdayRecords,
        [today]: {
          fajr: '05:25',
          zuhr: '13:10',
          asr: '16:45',
        },
      },
      completions: pastDays(18),
      createdAt: now() - 86400000 * 20,
    },
    {
      id: 'habit-2',
      name: 'Morning Routine & Fitness',
      priority: 'medium',
      subTasks: [
        { id: 'hydrate', label: 'Hydrate 500ml Water' },
        { id: 'workout', label: '30m HIIT Workout' },
        { id: 'meditate', label: '10m Mindfulness' },
        { id: 'cold_shower', label: 'Cold Shower' },
      ],
      records: {
        [addDaysToISO(-2)]: { hydrate: '07:00', workout: '07:30', meditate: '08:05', cold_shower: '08:20' },
        [addDaysToISO(-1)]: { hydrate: '07:05', workout: '07:35', meditate: '08:10', cold_shower: '08:25' },
        [today]: {
          hydrate: '07:00',
          workout: '07:30',
          meditate: '08:00',
          cold_shower: '08:15',
        },
      },
      completions: [...pastDays(23), today],
      createdAt: now() - 86400000 * 25,
    },
    {
      id: 'habit-3',
      name: 'Deep Work & Problem Solving',
      priority: 'high',
      subTasks: [
        { id: 'leetcode', label: 'Daily Algorithm Challenge' },
        { id: 'sysdesign', label: 'System Design Reading' },
        { id: 'focus_block', label: '90m Zero Distraction Block' },
      ],
      records: {
        [addDaysToISO(-1)]: { leetcode: '09:30', sysdesign: '11:00', focus_block: '14:30' },
        [today]: {
          leetcode: '09:15',
          sysdesign: '11:30',
        },
      },
      completions: pastDays(10),
      createdAt: now() - 86400000 * 14,
    },
    {
      id: 'habit-4',
      name: 'Evening Reflection & Reading',
      priority: 'low',
      subTasks: [
        { id: 'review_tasks', label: 'Plan Tomorrow Top 3' },
        { id: 'reading', label: 'Read 20 Pages Non-Fiction' },
        { id: 'sleep_on_time', label: 'Screen Off by 11:30 PM' },
      ],
      records: {
        [addDaysToISO(-1)]: { review_tasks: '21:30', reading: '22:00', sleep_on_time: '23:15' },
        [addDaysToISO(-2)]: { review_tasks: '21:40', reading: '22:15', sleep_on_time: '23:25' },
      },
      completions: pastDays(13),
      createdAt: now() - 86400000 * 15,
    },
    {
      id: 'habit-5',
      name: 'Code Review & Open Source',
      priority: 'medium',
      subTasks: [
        { id: 'pr_review', label: 'Review 2 Team PRs' },
        { id: 'refactor', label: 'Clean 1 Code Smell / Tech Debt' },
        { id: 'docs', label: 'Update Project Documentation' },
      ],
      records: {
        [addDaysToISO(-1)]: { pr_review: '11:00', refactor: '15:30', docs: '17:00' },
        [today]: {
          pr_review: '11:15',
        },
      },
      completions: pastDays(7),
      createdAt: now() - 86400000 * 10,
    },
  ]
}

// Local calendar date (not UTC). Using toISOString here shifted "today" back a
// day for timezones ahead of UTC — a task scheduled for today would vanish from
// the Today list until 05:30 local time.
function toLocalISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`
}

export function addDaysToISO(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return toLocalISO(d)
}

export function addDaysToDate(dateStr, days) {
  if (!dateStr) return addDaysToISO(days)
  const parts = dateStr.split('-')
  if (parts.length < 3) return addDaysToISO(days)
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  d.setDate(d.getDate() + days)
  return toLocalISO(d)
}

export function todayISO() {
  return toLocalISO(new Date())
}

export const statusColumns = [
  { key: 'todo', label: 'To Do', color: '#38BDF8' },
  { key: 'in_progress', label: 'In Progress', color: '#FB923C' },
  { key: 'review', label: 'In Review', color: '#A78BFA' },
  { key: 'done', label: 'Done', color: '#34D399' },
]

export const priorityInfo = {
  high: { label: 'High', color: '#F87171' },
  medium: { label: 'Medium', color: '#FBBF24' },
  low: { label: 'Low', color: '#34D399' },
}

const useStore = create(
  persist(
    (set, get) => ({
      // ============ AUTHENTICATION & CLOUD SYNC ============
      user: null,
      authLoading: true,
      cloudSyncStatus: 'guest', // 'guest' | 'syncing' | 'synced' | 'error'
      isAuthModalOpen: false,

      setAuthModalOpen: (open) => set({ isAuthModalOpen: open }),
      setCloudSyncStatus: (status) => set({ cloudSyncStatus: status }),

      setUser: (user) => {
        if (unsubscribeFirestore) {
          unsubscribeFirestore()
          unsubscribeFirestore = null
        }

        if (user && user.uid) {
          const userObj = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || user.email?.split('@')[0] || 'User',
            photoURL: user.photoURL || null,
          }
          set({ user: userObj, authLoading: false, cloudSyncStatus: 'syncing' })

          // Subscribe to real-time Cloud Firestore updates
          unsubscribeFirestore = subscribeToUserFirestore(
            user.uid,
            (cloudData) => {
              if (cloudData) {
                set((s) => ({
                  tasks: cloudData.tasks || [],
                  projects: cloudData.projects || [],
                  habits: cloudData.habits || [],
                  routineTemplates: cloudData.routineTemplates || [],
                  settings: {
                    ...(s.settings || {}),
                    ...(cloudData.settings || {}),
                    userName: userObj.displayName,
                  },
                  cloudSyncStatus: 'synced',
                }))
              } else {
                // First-time user setup: save starting workspace to Firestore
                const s = get()
                const initialPayload = {
                  tasks: s.tasks.length ? s.tasks : seedTasks(),
                  projects: s.projects.length ? s.projects : seedProjects(),
                  habits: s.habits.length ? s.habits : seedHabits(),
                  routineTemplates: s.routineTemplates || [],
                  settings: {
                    ...(s.settings || {}),
                    userName: userObj.displayName,
                  },
                }
                saveUserDataToFirestore(user.uid, initialPayload).then(() => {
                  set({
                    tasks: initialPayload.tasks,
                    projects: initialPayload.projects,
                    habits: initialPayload.habits,
                    settings: initialPayload.settings,
                    cloudSyncStatus: 'synced',
                  })
                })
              }
            },
            (err) => {
              console.warn('Firestore subscription status:', err?.message)
              set({ cloudSyncStatus: 'error' })
            }
          )
        } else {
          set({ user: null, authLoading: false, cloudSyncStatus: 'guest' })
        }
      },

      logout: async () => {
        if (unsubscribeFirestore) {
          unsubscribeFirestore()
          unsubscribeFirestore = null
        }
        await logoutUser()
        set({
          user: null,
          cloudSyncStatus: 'guest',
          tasks: [],
          projects: [],
          habits: [],
          routineTemplates: [],
          settings: {
            userName: 'Guest User',
            workspace: 'Local Workspace',
            notifications: true,
            taskSound: true,
            theme: 'Dark',
            startPage: 'Dashboard',
          },
        })
      },

      manualSync: async () => {
        const user = get().user
        if (!user || !user.uid) return
        set({ cloudSyncStatus: 'syncing' })
        try {
          const s = get()
          await saveUserDataToFirestore(user.uid, {
            tasks: s.tasks,
            projects: s.projects,
            habits: s.habits,
            routineTemplates: s.routineTemplates,
            settings: s.settings,
          })
          set({ cloudSyncStatus: 'synced' })
        } catch (err) {
          console.error('Manual sync error:', err)
          set({ cloudSyncStatus: 'error' })
        }
      },

      // ============ TIMER (global & crash-protected) ============
      timer: {
        active: false,
        running: false,
        taskId: null,
        taskTitle: '',
        context: null, // { type: 'task' } | { type: 'step', projectId, stepId, stepIndex }
        startedAt: null, // timestamp ms
        elapsedMs: 0, // accumulated
        lastHeartbeat: null,
        incrementalMinutesCommitted: 0,
        notes: '',
      },

      startTimer: (taskId, taskTitle, context = null) => {
        const t = get().timer
        if (t.active) {
          get().commitRemainingTime()
          get().closeTimer()
        }
        const currentTime = now()
        set({
          timer: {
            active: true,
            running: true,
            taskId,
            taskTitle,
            context,
            startedAt: currentTime,
            elapsedMs: 0,
            lastHeartbeat: currentTime,
            incrementalMinutesCommitted: 0,
            notes: '',
          },
        })
      },

      // Periodic heartbeat called every second: auto-commits every elapsed minute in real-time
      heartbeatTimer: () => {
        const t = get().timer
        if (!t.active || !t.running) return
        const currentTime = now()
        const totalElapsed = t.elapsedMs + (t.startedAt ? (currentTime - t.startedAt) : 0)
        const totalMinutes = Math.floor(totalElapsed / 60000)
        const alreadyCommitted = t.incrementalMinutesCommitted || 0
        const deltaMinutes = totalMinutes - alreadyCommitted

        if (deltaMinutes > 0) {
          // Commit minutes in real-time directly to task or project step
          get().applyMinutesToTarget(t, deltaMinutes)
          set({
            timer: {
              ...t,
              lastHeartbeat: currentTime,
              incrementalMinutesCommitted: totalMinutes,
            },
          })
        } else {
          // Keep heartbeat timestamp alive
          set({
            timer: {
              ...t,
              lastHeartbeat: currentTime,
            },
          })
        }
      },

      applyMinutesToTarget: (timerObj, minutes) => {
        if (minutes <= 0) return
        if (timerObj.context && timerObj.context.type === 'step') {
          const p = get().projects.find((x) => x.id === timerObj.context.projectId)
          if (p) {
            const step = timerObj.context.stepId
              ? p.steps.find((s) => s.id === timerObj.context.stepId)
              : p.steps[timerObj.context.stepIndex]
            if (step) {
              const spent = (step.spentMinutes || 0) + minutes
              get().updateStep(p.id, step.id, { spentMinutes: spent })
            }
          }
        } else if (timerObj.taskId) {
          const task = get().tasks.find((x) => x.id === timerObj.taskId)
          if (task) {
            const spent = (task.spentMinutes || 0) + minutes
            get().updateTask(task.id, { spentMinutes: spent })
          }
        }
      },

      commitRemainingTime: () => {
        const t = get().timer
        if (!t.active) return
        const totalElapsed = get().currentElapsed()
        const totalMinutes = Math.round(totalElapsed / 60000)
        const alreadyCommitted = t.incrementalMinutesCommitted || 0
        const deltaMinutes = totalMinutes - alreadyCommitted

        if (deltaMinutes > 0) {
          get().applyMinutesToTarget(t, deltaMinutes)
          set((s) => ({
            timer: {
              ...s.timer,
              incrementalMinutesCommitted: totalMinutes,
              lastHeartbeat: now(),
            },
          }))
        }
      },

      pauseTimer: () => {
        const t = get().timer
        if (!t.active) return
        const elapsed = get().currentElapsed()
        get().commitRemainingTime()
        set({
          timer: {
            ...get().timer,
            running: false,
            elapsedMs: elapsed,
            startedAt: null,
            lastHeartbeat: now(),
          },
        })
      },

      resumeTimer: () => {
        const t = get().timer
        if (!t.active || t.running) return
        const currentTime = now()
        set({
          timer: {
            ...t,
            running: true,
            startedAt: currentTime,
            lastHeartbeat: currentTime,
          },
        })
      },

      resetTimer: () => {
        const t = get().timer
        if (!t.active) return
        set({
          timer: {
            ...t,
            running: false,
            elapsedMs: 0,
            startedAt: null,
            lastHeartbeat: now(),
            incrementalMinutesCommitted: 0,
          },
        })
      },

      closeTimer: () => {
        get().commitRemainingTime()
        set({
          timer: {
            active: false,
            running: false,
            taskId: null,
            taskTitle: '',
            context: null,
            startedAt: null,
            elapsedMs: 0,
            lastHeartbeat: null,
            incrementalMinutesCommitted: 0,
            notes: '',
          },
        })
      },

      checkTimerRecovery: () => {
        const t = get().timer
        if (!t || !t.active) return null

        if (t.running && t.startedAt) {
          const lastBeat = t.lastHeartbeat || t.startedAt
          const elapsedBeforeCrash = (t.elapsedMs || 0) + Math.max(0, lastBeat - t.startedAt)
          const minutesBeforeCrash = Math.round(elapsedBeforeCrash / 60000)
          const alreadyCommitted = t.incrementalMinutesCommitted || 0
          const uncommittedDelta = Math.max(0, minutesBeforeCrash - alreadyCommitted)

          if (uncommittedDelta > 0) {
            get().applyMinutesToTarget(t, uncommittedDelta)
          }

          set({
            timer: {
              ...t,
              running: false,
              startedAt: null,
              elapsedMs: elapsedBeforeCrash,
              lastHeartbeat: now(),
              incrementalMinutesCommitted: Math.max(alreadyCommitted, minutesBeforeCrash),
            },
          })

          if (minutesBeforeCrash > 0) {
            return {
              recovered: true,
              taskTitle: t.taskTitle || 'Task / Project Step',
              minutes: minutesBeforeCrash,
            }
          }
        }
        return null
      },

      currentElapsed: () => {
        const t = get().timer
        if (t.running && t.startedAt) {
          return t.elapsedMs + (now() - t.startedAt)
        }
        return t.elapsedMs
      },

      setTimerNotes: (notes) => {
        const t = get().timer
        set({ timer: { ...t, notes } })
      },

      // ============ TASKS ============
      tasks: seedTasks(),
      taskView: 'kanban', // 'kanban' | 'list'

      setTaskView: (v) => set({ taskView: v }),

      addTask: (task) => {
        set((s) => ({ tasks: [...s.tasks, task] }))
        scheduleCloudSync(get)
      },

      updateTask: (id, changes) => {
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...changes } : t)),
        }))
        scheduleCloudSync(get)
      },

      deleteTask: (id) => {
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }))
        scheduleCloudSync(get)
      },

      reorderTasks: (activeId, overId, newStatus = null) => {
        const state = get()
        const oldIndex = state.tasks.findIndex((t) => t.id === activeId)
        const newIndex = state.tasks.findIndex((t) => t.id === overId)
        if (oldIndex === -1) return

        let updatedTasks = [...state.tasks]
        if (newStatus && updatedTasks[oldIndex].status !== newStatus) {
          updatedTasks[oldIndex] = { ...updatedTasks[oldIndex], status: newStatus }
        }

        if (newIndex !== -1 && oldIndex !== newIndex) {
          const [movedItem] = updatedTasks.splice(oldIndex, 1)
          updatedTasks.splice(newIndex, 0, movedItem)
        }

        set({ tasks: updatedTasks })
        scheduleCloudSync(get)
      },

      moveTask: (id, status) => {
        const state = get()
        const target = state.tasks.find((t) => t.id === id)
        if (!target) return

        // If moving to done and task has recurrence (daily/weekly), generate next recurring task
        if (status === 'done' && target.status !== 'done' && target.recurrence && target.recurrence !== 'none') {
          const daysToAdd = target.recurrence === 'weekly' ? 7 : 1
          const nextStart = target.scheduleDate ? addDaysToDate(target.scheduleDate, daysToAdd) : addDaysToISO(daysToAdd)
          const nextEnd = target.deadline ? addDaysToDate(target.deadline, daysToAdd) : addDaysToISO(daysToAdd)

          const nextTask = {
            ...target,
            id: 'task_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
            status: 'todo',
            spentMinutes: 0,
            scheduleDate: nextStart,
            deadline: nextEnd,
            createdAt: now(),
          }

          // Mark current as done and add the new recurring cycle task
          set((s) => ({
            tasks: [
              ...s.tasks.map((t) => (t.id === id ? { ...t, status: 'done' } : t)),
              nextTask,
            ],
          }))
          scheduleCloudSync(get)
          return
        }

        get().updateTask(id, { status })
      },

      // ============ PROJECTS ============
      projects: seedProjects(),
      activeProjectId: null,
      projectView: 'board', // 'board' | 'list'

      setProjectView: (v) => set({ projectView: v }),

      addProject: (project) => {
        const p = { ...project, createdAt: now() }
        set((s) => ({
          projects: [...s.projects, p],
          activeProjectId: project.id,
        }))
        scheduleCloudSync(get)
        return p
      },

      deleteProject: (id) => {
        set((s) => ({
          projects: s.projects.filter((p) => p.id !== id),
        }))
        scheduleCloudSync(get)
      },

      setActiveProject: (id) => set({ activeProjectId: id }),

      updateProject: (id, changes) => {
        set((s) => ({
          projects: s.projects.map((p) => (p.id === id ? { ...p, ...changes } : p)),
        }))
        scheduleCloudSync(get)
      },

      addStep: (projectId, step) => {
        set((s) => ({
          projects: s.projects.map((p) => {
            if (p.id !== projectId) return p
            return {
              ...p,
              steps: [...p.steps, { ...step, id: step.id || uuid(), createdAt: now() }],
            }
          }),
        }))
        scheduleCloudSync(get)
      },

      deleteStep: (projectId, stepId) => {
        set((s) => ({
          projects: s.projects.map((p) => {
            if (p.id !== projectId) return p
            return {
              ...p,
              steps: p.steps.filter((st) => st.id !== stepId),
            }
          }),
        }))
        scheduleCloudSync(get)
      },

      updateStep: (projectId, stepId, changes) => {
        set((s) => ({
          projects: s.projects.map((p) => {
            if (p.id !== projectId) return p
            return {
              ...p,
              steps: p.steps.map((st) =>
                st.id === stepId ? { ...st, ...changes } : st
              ),
            }
          }),
        }))
        scheduleCloudSync(get)
      },

      // ============ HABITS ============
      habits: seedHabits(),

      addHabit: (habit) => {
        set((s) => ({ habits: [...s.habits, habit] }))
        scheduleCloudSync(get)
      },

      deleteHabit: (id) => {
        set((s) => ({ habits: s.habits.filter((h) => h.id !== id) }))
        scheduleCloudSync(get)
      },

      updateHabit: (id, changes) => {
        set((s) => ({
          habits: s.habits.map((h) => (h.id === id ? { ...h, ...changes } : h)),
        }))
        scheduleCloudSync(get)
      },

      toggleSubTask: (habitId, subId = 'main') => {
        const h = get().habits.find((x) => x.id === habitId)
        if (!h) return
        const key = subId || 'main'
        const today = todayISO()
        const dayRecord = h.records[today] || {}
        const updatedDay = { ...dayRecord }
        if (updatedDay[key]) {
          delete updatedDay[key]
        } else {
          updatedDay[key] = hhmm()
        }
        const records = { ...h.records, [today]: updatedDay }
        const totalSubs = h.subTasks?.length || 1
        const doneCount = Object.keys(updatedDay).length
        const completedToday = doneCount >= totalSubs && doneCount > 0
        let completions = [...h.completions]
        if (completedToday && !completions.includes(today)) {
          completions = [...completions, today]
        } else if (!completedToday) {
          completions = completions.filter((d) => d !== today)
        }
        get().updateHabit(habitId, { records, completions })
      },

      addSubTask: (habitId, label) => {
        const subId = 'sub-' + crypto.randomUUID().slice(0, 8)
        set((s) => ({
          habits: s.habits.map((h) => {
            if (h.id !== habitId) return h
            return {
              ...h,
              subTasks: [...(h.subTasks || []), { id: subId, label: label.trim() }],
            }
          }),
        }))
        scheduleCloudSync(get)
      },

      deleteSubTask: (habitId, subId) => {
        set((s) => ({
          habits: s.habits.map((h) => {
            if (h.id !== habitId) return h
            return {
              ...h,
              subTasks: (h.subTasks || []).filter((st) => st.id !== subId),
            }
          }),
        }))
        scheduleCloudSync(get)
      },

      // ============ ROUTINE TEMPLATES ============
      routineTemplates: [],

      addRoutineTemplate: (template) => {
        set((s) => ({
          routineTemplates: [...(s.routineTemplates || []), template],
        }))
        scheduleCloudSync(get)
      },

      updateRoutineTemplate: (id, changes) => {
        set((s) => ({
          routineTemplates: (s.routineTemplates || []).map((t) =>
            t.id === id ? { ...t, ...changes } : t
          ),
        }))
        scheduleCloudSync(get)
      },

      deleteRoutineTemplate: (id) => {
        set((s) => ({
          routineTemplates: (s.routineTemplates || []).filter((t) => t.id !== id),
        }))
        scheduleCloudSync(get)
      },

      // ============ SETTINGS ============
      settings: {
        userName: 'Alex Morgan',
        workspace: 'Personal Workspace',
        notifications: true,
        taskSound: true,
        theme: 'Dark',
        startPage: 'Dashboard',
      },
      updateSettings: (changes) => {
        set((s) => ({ settings: { ...(s.settings || {}), ...changes } }))
        scheduleCloudSync(get)
      },

      // ============ DASHBOARD ============
      dashboardData: {
        timeLoggedToday: 4.5,
        tasksCompleted: 24,
        activeProjects: 6,
        pendingTasks: 12,
      },

      // ============ TIME COMMIT ============
      commitTime: (elapsedMs) => {
        const t = get().timer
        if (!t.active || elapsedMs <= 0) return
        const minutes = Math.round(elapsedMs / 60000)
        if (t.context && t.context.type === 'step') {
          const p = get().projects.find((x) => x.id === t.context.projectId)
          if (p) {
            const step = t.context.stepId
              ? p.steps.find((s) => s.id === t.context.stepId)
              : p.steps[t.context.stepIndex]
            if (step) {
              const spent = (step.spentMinutes || 0) + minutes
              get().updateStep(p.id, step.id, { spentMinutes: spent })
            }
          }
        } else if (t.taskId) {
          const task = get().tasks.find((x) => x.id === t.taskId)
          if (task) {
            const spent = (task.spentMinutes || 0) + minutes
            get().updateTask(task.id, { spentMinutes: spent })
          }
        }
      },

      // ============ CLEAR & RESET ============
      clearAllData: () => {
        set({
          tasks: [],
          projects: [],
          habits: [],
        })
      },
      resetToDemoData: () => {
        set({
          tasks: seedTasks(),
          projects: seedProjects(),
          habits: seedHabits(),
        })
      },
    }),
    {
      name: 'taskflow-pro-v4',
      partialize: (s) => ({
        tasks: s.tasks,
        taskView: s.taskView,
        projects: s.projects,
        activeProjectId: s.activeProjectId,
        projectView: s.projectView,
        habits: s.habits,
        routineTemplates: s.routineTemplates,
        settings: s.settings,
        dashboardData: s.dashboardData,
        timer: {
          active: s.timer.active,
          running: s.timer.running,
          taskId: s.timer.taskId,
          taskTitle: s.timer.taskTitle,
          context: s.timer.context,
          startedAt: s.timer.startedAt,
          elapsedMs: s.timer.elapsedMs,
          lastHeartbeat: s.timer.lastHeartbeat,
          incrementalMinutesCommitted: s.timer.incrementalMinutesCommitted,
          notes: s.timer.notes,
        },
      }),
    }
  )
)

export default useStore

// Keep the main app and the floating widget in sync: when one window writes
// the persisted store, the other rehydrates from localStorage.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'taskflow-pro-v4' && useStore.persist?.rehydrate) {
      useStore.persist.rehydrate()
    }
  })
}

function hhmm() {
  const d = new Date()
  const h = d.getHours().toString().padStart(2, '0')
  const m = d.getMinutes().toString().padStart(2, '0')
  return `${h}:${m}`
}
