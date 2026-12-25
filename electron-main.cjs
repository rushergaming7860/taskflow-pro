const { app, BrowserWindow, shell, ipcMain, screen } = require('electron')
const path = require('path')

// Every build (dev, packaged, older installs) uses one profile. That keeps the
// same tasks in the widget and the full app, and it means the single-instance
// lock protects them together: opening TaskFlow from the Start menu while the
// widget is running focuses the already-open app instead of starting a second,
// broken copy.
app.setPath('userData', path.join(app.getPath('appData'), 'taskflow-pro'))

let mainWindow = null
let widgetWindow = null

const WIDGET_EXPANDED = { width: 380, height: 560 }
// Minimized state: a small box that hugs the screen edge.
const WIDGET_CHIP = { width: 56, height: 56 }
const WIDGET_MARGIN = 16

// Shared preferences for the widget, persisted to a JSON file in userData.
const fs = require('fs')
const prefsPath = () => path.join(app.getPath('userData'), 'widget-prefs.json')
let widgetPrefs = {
  openOnStartup: true,
  onlyWidgetOnStartup: true,
  widgetEnabled: true,
  dockSide: 'right',
  chip: false,
  width: WIDGET_EXPANDED.width,
  height: WIDGET_EXPANDED.height,
  // Absolute screen position of the minimized box once the user drags it.
  // null keeps the default edge-centered spot for the current dock side.
  chipX: null,
  chipY: null,
}

function loadWidgetPrefs() {
  try {
    const raw = fs.readFileSync(prefsPath(), 'utf8')
    widgetPrefs = { ...widgetPrefs, ...JSON.parse(raw) }
  } catch {
    // First run — defaults are fine.
  }
  // Always start expanded; the chip is a temporary on-screen state.
  widgetPrefs.chip = false
}

function saveWidgetPrefs(patch) {
  widgetPrefs = { ...widgetPrefs, ...patch }
  try {
    fs.mkdirSync(path.dirname(prefsPath()), { recursive: true })
    fs.writeFileSync(prefsPath(), JSON.stringify(widgetPrefs, null, 2))
  } catch (err) {
    console.warn('Failed to save widget prefs:', err.message)
  }
  return widgetPrefs
}

const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  // If another instance is already running, quit this one immediately
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    // Duplicate auto-start entries race at login. A widget-startup launch that
    // loses the single-instance race must stay invisible — otherwise every
    // extra login item would pop the full app open behind the widget.
    if (Array.isArray(argv) && argv.includes('--widget-startup')) return

    // Opening the app again: if the full app is already up, focus it. If only
    // the widget is running (login startup), bring up the full app.
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    } else {
      createMainWindow()
    }
  })

  app.whenReady().then(() => {
    loadWidgetPrefs()
    applyLoginItemSettings()

    // Resolution, scaling or monitor changes: keep the widget on screen.
    screen.on('display-metrics-changed', reflowWidgetForDisplay)
    screen.on('display-added', reflowWidgetForDisplay)
    screen.on('display-removed', reflowWidgetForDisplay)

    // A login-item launch passes --widget-startup: show only the widget.
    // A normal launch (double-clicking the app) opens the full app.
    const isWidgetStartup = process.argv.includes('--widget-startup')

    if (isWidgetStartup) {
      if (widgetPrefs.openOnStartup && widgetPrefs.widgetEnabled) {
        createWidgetWindow()
        if (!widgetPrefs.onlyWidgetOnStartup) createMainWindow()
      } else {
        createMainWindow()
      }
    } else {
      createMainWindow()
      if (
        widgetPrefs.openOnStartup &&
        widgetPrefs.widgetEnabled &&
        !widgetPrefs.onlyWidgetOnStartup
      ) {
        createWidgetWindow()
      }
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow()
      }
    })
  })
}

function applyLoginItemSettings() {
  try {
    // Windows/macOS: launch the app when the user logs in.
    const args = app.isPackaged
      ? ['--widget-startup']
      : [app.getAppPath(), '--widget-startup']
    app.setLoginItemSettings({
      openAtLogin: Boolean(widgetPrefs.openOnStartup),
      // The whole point of the login launch is to show the widget, so never
      // start hidden.
      openAsHidden: false,
      args,
    })
  } catch (err) {
    console.warn('Login item setup failed:', err.message)
  }
}

/* ─────────────────────────────  MAIN WINDOW  ───────────────────────────── */

function createMainWindow(initialSection) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
    if (initialSection) {
      const send = () => {
        if (!mainWindow || mainWindow.isDestroyed()) return
        mainWindow.webContents.send('app:navigate', initialSection)
      }
      if (mainWindow.webContents.isLoading()) {
        mainWindow.webContents.once('did-finish-load', send)
      } else {
        send()
      }
    }
    return mainWindow
  }

  const iconPath = path.join(__dirname, 'build', 'icon.ico')

  const win = new BrowserWindow({
    width: 1380,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    frame: false,
    title: 'TaskFlow Pro',
    icon: iconPath,
    backgroundColor: '#111215',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  mainWindow = win

  win.on('maximize', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('window-is-maximized', true)
    }
  })

  win.on('unmaximize', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('window-is-maximized', false)
    }
  })

  win.on('closed', () => {
    mainWindow = null
  })

  // Open external links in default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  // A black window almost always means the page never finished loading. Log it
  // so a bad packaged build is visible in the console instead of silent.
  win.webContents.on('did-fail-load', (_event, code, description, url) => {
    console.error('Main window failed to load:', code, description, url)
  })
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error('Main window renderer gone:', details?.reason)
  })

  // Load the built app in dist. When opened from the widget we pass the
  // target section so the renderer can start on it directly.
  const indexPath = path.join(__dirname, 'dist', 'index.html')
  if (initialSection) {
    win.loadFile(indexPath, { search: `section=${encodeURIComponent(initialSection)}` })
  } else {
    win.loadFile(indexPath)
  }
  return win
}

/* ─────────────────────────────  MAIN WINDOW CONTROLS  ───────────────────────────── */

ipcMain.on('window-minimize', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize()
})

ipcMain.on('window-maximize-toggle', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow.maximize()
  }
})

ipcMain.on('window-close', () => {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close()
})

/* ─────────────────────────────  WIDGET WINDOW  ───────────────────────────── */

function createWidgetWindow() {
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.show()
    widgetWindow.focus()
    return widgetWindow
  }

  const { workArea } = widgetDisplay()
  const layout = widgetLayout(workArea)

  const win = new BrowserWindow({
    width: layout.stage.width,
    height: layout.stage.height,
    x: layout.stage.x,
    y: layout.stage.y,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    title: 'TaskFlow Widget',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  widgetWindow = win
  widgetLayoutState = layout
  win.setAlwaysOnTop(true, 'screen-saver')
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  applyWidgetShape('expanded')

  win.on('moved', () => {
    if (widgetBoundsGuard || widgetDragging) return
    clearTimeout(widgetMoveTimer)
    widgetMoveTimer = setTimeout(reanchorWidgetAfterMove, 240)
  })

  win.on('closed', () => {
    clearTimeout(widgetMoveTimer)
    widgetMoveTimer = null
    widgetLayoutState = null
    if (widgetSizeSaveTimer) {
      clearTimeout(widgetSizeSaveTimer)
      widgetSizeSaveTimer = null
    }
    widgetWindow = null
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  const indexPath = path.join(__dirname, 'dist', 'index.html')
  win.loadFile(indexPath, { search: 'mode=widget' })

  return win
}

const WIDGET_MIN = { width: 300, height: 360 }

function clampWidgetWidth(width) {
  const w = Number(width) || WIDGET_EXPANDED.width
  return Math.max(WIDGET_MIN.width, Math.min(w, 760))
}

function clampWidgetHeight(height, workArea) {
  const h = Number(height) || WIDGET_EXPANDED.height
  const maxH = workArea
    ? Math.max(WIDGET_MIN.height, workArea.height - WIDGET_MARGIN * 2)
    : 900
  return Math.max(WIDGET_MIN.height, Math.min(h, maxH))
}

// The widget window is a transparent "stage" that contains both the expanded
// card and the small edge box. Keeping the window at this union size means the
// native window never has to be resized during the shrink/expand animation -
// the whole transition is done with a compositor-friendly CSS transform, which
// is what makes it smooth instead of steppy.
function widgetLayout(workArea) {
  const width = clampWidgetWidth(widgetPrefs.width)
  const height = clampWidgetHeight(widgetPrefs.height, workArea)
  const left = widgetPrefs.dockSide === 'left'

  const defaultX = left
    ? workArea.x + WIDGET_MARGIN
    : workArea.x + workArea.width - width - WIDGET_MARGIN
  const defaultY = workArea.y + workArea.height - height - WIDGET_MARGIN

  const wantX = Number.isFinite(widgetPrefs.posX) ? widgetPrefs.posX : defaultX
  const wantY = Number.isFinite(widgetPrefs.posY) ? widgetPrefs.posY : defaultY

  const x = Math.min(Math.max(Math.round(wantX), workArea.x), workArea.x + workArea.width - width)
  const y = Math.min(
    Math.max(Math.round(wantY), workArea.y),
    workArea.y + workArea.height - height
  )

  const content = { x, y, width, height }

  // The minimized box keeps the exact spot the user dropped it on. Until it is
  // dragged it defaults to the edge that matches the dock side.
  let chipX
  let chipY
  if (Number.isFinite(widgetPrefs.chipX) && Number.isFinite(widgetPrefs.chipY)) {
    chipX = Math.min(
      Math.max(Math.round(widgetPrefs.chipX), workArea.x),
      workArea.x + workArea.width - WIDGET_CHIP.width
    )
    chipY = Math.min(
      Math.max(Math.round(widgetPrefs.chipY), workArea.y),
      workArea.y + workArea.height - WIDGET_CHIP.height
    )
  } else {
    chipX = left ? workArea.x : workArea.x + workArea.width - WIDGET_CHIP.width
    chipY = workArea.y + Math.round((workArea.height - WIDGET_CHIP.height) / 2)
  }

  const chip = { x: chipX, y: chipY, width: WIDGET_CHIP.width, height: WIDGET_CHIP.height }

  // Which sides of the box touch a screen edge. The renderer flattens those
  // corners so the box always looks like it belongs to that edge.
  const chipEdges = {
    left: chip.x <= workArea.x + 2,
    right: chip.x + chip.width >= workArea.x + workArea.width - 2,
    top: chip.y <= workArea.y + 2,
    bottom: chip.y + chip.height >= workArea.y + workArea.height - 2,
  }

  const stageX = Math.min(content.x, chip.x)
  const stageY = Math.min(content.y, chip.y)
  const stage = {
    x: stageX,
    y: stageY,
    width: Math.max(content.x + content.width, chip.x + chip.width) - stageX,
    height: Math.max(content.y + content.height, chip.y + chip.height) - stageY,
  }

  return { stage, content, chip, chipEdges, workArea, dock: left ? 'left' : 'right' }
}

let widgetLayoutState = null
let widgetBoundsGuard = false
let widgetMoveTimer = null
let widgetDragging = false

// Which monitor the widget belongs to. The expanded stage is the union of the
// card and the minimized box, so it can straddle two monitors; pick by the part
// the user is actually looking at instead of the union's center.
function widgetDisplay() {
  const chipMode = widgetShapeMode === 'chip'
  if (
    chipMode &&
    Number.isFinite(widgetPrefs.chipX) &&
    Number.isFinite(widgetPrefs.chipY)
  ) {
    return screen.getDisplayNearestPoint({
      x: widgetPrefs.chipX + WIDGET_CHIP.width / 2,
      y: widgetPrefs.chipY + WIDGET_CHIP.height / 2,
    })
  }
  if (Number.isFinite(widgetPrefs.posX) && Number.isFinite(widgetPrefs.posY)) {
    return screen.getDisplayNearestPoint({
      x: widgetPrefs.posX + clampWidgetWidth(widgetPrefs.width) / 2,
      y: widgetPrefs.posY + clampWidgetHeight(widgetPrefs.height, null) / 2,
    })
  }
  return screen.getPrimaryDisplay()
}

function currentWidgetLayout() {
  if (!widgetWindow || widgetWindow.isDestroyed()) return null
  return widgetLayout(widgetDisplay().workArea)
}

function broadcastWidgetLayout(layout) {
  if (!layout || !widgetWindow || widgetWindow.isDestroyed()) return
  widgetWindow.webContents.send('widget:layout', layout)
}

// The window is an oversized transparent "stage" so the shrink/expand can run
// as one GPU transform without the native window ever being resized. The
// invisible part of that stage must not paint pixels or swallow clicks, so the
// window is clipped to the visible part with a native window region.
const WIDGET_SHAPES = ['expanded', 'chip', 'animating']
let widgetShapeMode = 'expanded'

function applyWidgetShape(mode = widgetShapeMode) {
  if (!widgetWindow || widgetWindow.isDestroyed()) return
  if (typeof widgetWindow.setShape !== 'function') return
  const layout = widgetLayoutState || currentWidgetLayout()
  if (!layout) return

  widgetShapeMode = WIDGET_SHAPES.includes(mode) ? mode : 'expanded'

  const local = (rect) => ({
    x: Math.round(rect.x - layout.stage.x),
    y: Math.round(rect.y - layout.stage.y),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  })

  // While the card is mid-flight it needs to be visible outside its resting
  // rectangle, so the whole stage stays drawable for those few hundred ms.
  const rects =
    widgetShapeMode === 'animating'
      ? [{ x: 0, y: 0, width: Math.round(layout.stage.width), height: Math.round(layout.stage.height) }]
      : [local(widgetShapeMode === 'chip' ? layout.chip : layout.content)]

  try {
    widgetWindow.setShape(rects)
  } catch (error) {
    console.warn('widget setShape failed:', error.message)
  }
}

function applyWidgetLayout() {
  const layout = currentWidgetLayout()
  if (!layout) return null
  widgetLayoutState = layout
  widgetBoundsGuard = true
  widgetWindow.setBounds(layout.stage, false)
  setTimeout(() => {
    widgetBoundsGuard = false
  }, 120)
  broadcastWidgetLayout(layout)
  applyWidgetShape()
  return layout
}

// A monitor or resolution change can shrink the usable work area while the
// widget is parked near an edge. Re-clamp it so it never ends up off-screen or
// stranded mid-animation at a stale stage rectangle. Only an explicit position
// is rewritten; a docked widget keeps deriving its spot from the new edge.
function reflowWidgetForDisplay() {
  if (!widgetWindow || widgetWindow.isDestroyed()) return
  const workArea = screen.getDisplayMatching(widgetWindow.getBounds()).workArea
  const width = clampWidgetWidth(widgetPrefs.width)
  const height = clampWidgetHeight(widgetPrefs.height, workArea)
  const patch = {}
  let changed = false

  if (width !== widgetPrefs.width) {
    widgetPrefs.width = width
    patch.width = width
    changed = true
  }
  if (height !== widgetPrefs.height) {
    widgetPrefs.height = height
    patch.height = height
    changed = true
  }

  if (Number.isFinite(widgetPrefs.chipX) && Number.isFinite(widgetPrefs.chipY)) {
    const chipX = Math.min(
      Math.max(widgetPrefs.chipX, workArea.x),
      workArea.x + workArea.width - WIDGET_CHIP.width
    )
    const chipY = Math.min(
      Math.max(widgetPrefs.chipY, workArea.y),
      workArea.y + workArea.height - WIDGET_CHIP.height
    )
    if (chipX !== widgetPrefs.chipX || chipY !== widgetPrefs.chipY) {
      widgetPrefs.chipX = chipX
      widgetPrefs.chipY = chipY
      patch.chipX = chipX
      patch.chipY = chipY
      changed = true
    }
  }

  applyWidgetLayout()

  if (widgetLayoutState) {
    if (Number.isFinite(widgetPrefs.posX) && widgetPrefs.posX !== widgetLayoutState.content.x) {
      widgetPrefs.posX = widgetLayoutState.content.x
      patch.posX = widgetPrefs.posX
      changed = true
    }
    if (Number.isFinite(widgetPrefs.posY) && widgetPrefs.posY !== widgetLayoutState.content.y) {
      widgetPrefs.posY = widgetLayoutState.content.y
      patch.posY = widgetPrefs.posY
      changed = true
    }
  }

  if (changed) {
    saveWidgetPrefs(patch)
    broadcastWidgetPrefs()
  }
}

// After the user drags the widget, re-anchor the transparent stage around the
// card's new position so the small edge box still lands on the screen edge.
function reanchorWidgetAfterMove() {
  if (!widgetWindow || widgetWindow.isDestroyed() || !widgetLayoutState) return
  const bounds = widgetWindow.getBounds()
  const dx = bounds.x - widgetLayoutState.stage.x
  const dy = bounds.y - widgetLayoutState.stage.y
  if (!dx && !dy) return

  widgetPrefs.posX = widgetLayoutState.content.x + dx
  widgetPrefs.posY = widgetLayoutState.content.y + dy
  saveWidgetPrefs({ posX: widgetPrefs.posX, posY: widgetPrefs.posY })
  applyWidgetLayout()
}

/* ─────────────────────────────  IPC: WIDGET  ───────────────────────────── */

ipcMain.handle('widget:get-prefs', () => widgetPrefs)

ipcMain.handle('widget:get-layout', () => currentWidgetLayout())

ipcMain.handle('widget:set-prefs', (_event, patch = {}) => {
  const next = saveWidgetPrefs(patch)
  if (typeof next.openOnStartup === 'boolean') applyLoginItemSettings()
  if (typeof patch.dockSide === 'string') {
    // Docking to a new side resets any dragged position.
    widgetPrefs.posX = null
    widgetPrefs.posY = null
    widgetPrefs.chipX = null
    widgetPrefs.chipY = null
    saveWidgetPrefs({ posX: null, posY: null, chipX: null, chipY: null })
    applyWidgetLayout()
  }
  if (patch.width || patch.height) applyWidgetLayout()
  broadcastWidgetPrefs()
  return next
})

ipcMain.on('widget:open-main', () => {
  createMainWindow()
})

ipcMain.on('widget:open-section', (_event, section) => {
  if (typeof section !== 'string' || !section) return

  if (mainWindow && !mainWindow.isDestroyed()) {
    // Main app is already running: focus it and switch sections.
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
    const send = () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app:navigate', section)
      }
    }
    if (mainWindow.webContents.isLoading()) {
      mainWindow.webContents.once('did-finish-load', send)
    } else {
      send()
    }
    return
  }

  createMainWindow(section)
})

ipcMain.on('widget:set-chip', (_event, chip) => {
  // The renderer animates the shrink/expand itself; this only records the
  // state (and keeps the settings panel in sync).
  saveWidgetPrefs({ chip: Boolean(chip) })
  broadcastWidgetPrefs()
})

// 'expanded' | 'chip' | 'animating' — decides which part of the transparent
// stage window is drawable and clickable.
ipcMain.on('widget:set-mode', (_event, mode) => {
  if (typeof mode !== 'string') return
  applyWidgetShape(mode)
})

let widgetSizeSaveTimer = null

ipcMain.on('widget:resize', (_event, next = {}) => {
  if (!widgetWindow || widgetWindow.isDestroyed()) return
  const display = screen.getDisplayMatching(widgetWindow.getBounds())
  const workArea = display.workArea

  const maxW = Math.min(760, workArea.width - WIDGET_MARGIN * 2)
  const maxH = workArea.height - WIDGET_MARGIN * 2
  const width = Math.max(
    WIDGET_MIN.width,
    Math.min(Math.round(Number(next.width) || WIDGET_EXPANDED.width), maxW)
  )
  const height = Math.max(
    WIDGET_MIN.height,
    Math.min(Math.round(Number(next.height) || WIDGET_EXPANDED.height), maxH)
  )

  let x = Math.round(Number(next.x))
  let y = Math.round(Number(next.y))
  if (!Number.isFinite(x)) {
    x = widgetPrefs.dockSide === 'left'
      ? workArea.x + WIDGET_MARGIN
      : workArea.x + workArea.width - width - WIDGET_MARGIN
  }
  if (!Number.isFinite(y)) {
    y = workArea.y + workArea.height - height - WIDGET_MARGIN
  }
  x = Math.min(Math.max(x, workArea.x), workArea.x + workArea.width - width)
  y = Math.min(Math.max(y, workArea.y), workArea.y + workArea.height - height)

  widgetPrefs.width = width
  widgetPrefs.height = height
  widgetPrefs.posX = x
  widgetPrefs.posY = y

  applyWidgetLayout()

  // Persist once the drag settles instead of on every mouse move.
  if (widgetSizeSaveTimer) clearTimeout(widgetSizeSaveTimer)
  widgetSizeSaveTimer = setTimeout(() => {
    saveWidgetPrefs({
      width: widgetPrefs.width,
      height: widgetPrefs.height,
      posX: widgetPrefs.posX,
      posY: widgetPrefs.posY,
    })
    broadcastWidgetPrefs()
  }, 250)
})

ipcMain.on('widget:dock', (_event, side) => {
  if (side !== 'left' && side !== 'right') return
  widgetPrefs.posX = null
  widgetPrefs.posY = null
  widgetPrefs.chipX = null
  widgetPrefs.chipY = null
  saveWidgetPrefs({ dockSide: side, posX: null, posY: null, chipX: null, chipY: null })
  applyWidgetLayout()
  broadcastWidgetPrefs()
})

// The box starts a drag: remember where it sits inside the stage so the box
// can stay under the pointer even when the OS refuses to push the window past
// the edge of the screen.
let chipDragOffset = null

ipcMain.on('widget:begin-chip-drag', () => {
  if (!widgetLayoutState) return
  chipDragOffset = {
    x: widgetLayoutState.chip.x - widgetLayoutState.stage.x,
    y: widgetLayoutState.chip.y - widgetLayoutState.stage.y,
  }
})

ipcMain.on('widget:move-stage', (_event, next = {}) => {
  if (!widgetWindow || widgetWindow.isDestroyed()) return
  const x = Math.round(Number(next.x))
  const y = Math.round(Number(next.y))
  if (!Number.isFinite(x) || !Number.isFinite(y)) return
  widgetDragging = true
  const prev = widgetLayoutState
  // Move with an explicit size: at fractional display scales a bare position
  // change can add a pixel to the window on every frame, which would make the
  // stage grow during a drag.
  if (prev) {
    widgetWindow.setBounds(
      { x, y, width: prev.stage.width, height: prev.stage.height },
      false
    )
  } else {
    widgetWindow.setPosition(x, y, false)
  }

  // Windows keeps top-level windows from being pushed completely off-screen,
  // so a big transparent stage near the bottom or right edge gets pulled back.
  // When that happens, slide the box inside the stage instead of letting it
  // stop following the pointer.
  if (!prev || !chipDragOffset) return
  const bounds = widgetWindow.getBounds()
  if (bounds.x === x && bounds.y === y) return

  const width = bounds.width
  const height = bounds.height
  const wantX = x + chipDragOffset.x
  const wantY = y + chipDragOffset.y
  const chipX = Math.min(Math.max(wantX, bounds.x), bounds.x + width - WIDGET_CHIP.width)
  const chipY = Math.min(Math.max(wantY, bounds.y), bounds.y + height - WIDGET_CHIP.height)

  widgetLayoutState = {
    ...prev,
    stage: { x: bounds.x, y: bounds.y, width, height },
    chip: { x: chipX, y: chipY, width: WIDGET_CHIP.width, height: WIDGET_CHIP.height },
    chipEdges: {
      left: chipX <= prev.workArea.x + 2,
      right: chipX + WIDGET_CHIP.width >= prev.workArea.x + prev.workArea.width - 2,
      top: chipY <= prev.workArea.y + 2,
      bottom: chipY + WIDGET_CHIP.height >= prev.workArea.y + prev.workArea.height - 2,
    },
  }
  broadcastWidgetLayout(widgetLayoutState)
  applyWidgetShape('chip')
})

// The minimized box is dragged by moving the whole transparent stage while it
// is clipped to just the box. On release the screen position is recorded, the
// card is moved into the matching screen quadrant, and the stage is re-anchored
// around the new union.
ipcMain.on('widget:end-chip-drag', () => {
  widgetDragging = false
  chipDragOffset = null
  if (!widgetWindow || widgetWindow.isDestroyed() || !widgetLayoutState) return

  const bounds = widgetWindow.getBounds()
  const dx = bounds.x - widgetLayoutState.stage.x
  const dy = bounds.y - widgetLayoutState.stage.y
  const absX = widgetLayoutState.chip.x + dx
  const absY = widgetLayoutState.chip.y + dy

  // Pick the monitor under the box itself (not the whole transparent stage,
  // which can reach across a monitor border). This keeps a drop near the right
  // edge of one screen on that screen instead of jumping to the next one.
  const display = screen.getDisplayNearestPoint({
    x: absX + WIDGET_CHIP.width / 2,
    y: absY + WIDGET_CHIP.height / 2,
  })
  const workArea = display.workArea
  const chipW = WIDGET_CHIP.width
  const chipH = WIDGET_CHIP.height
  let chipX = Math.min(
    Math.max(Math.round(absX), workArea.x),
    workArea.x + workArea.width - chipW
  )
  let chipY = Math.min(
    Math.max(Math.round(absY), workArea.y),
    workArea.y + workArea.height - chipH
  )

  // The box always sticks to a screen edge after a drag. Near a corner it
  // snaps to both edges (a real corner); dropped in open space it snaps to the
  // single closest edge instead of floating.
  const edgeLeft = chipX - workArea.x
  const edgeRight = workArea.x + workArea.width - (chipX + chipW)
  const edgeTop = chipY - workArea.y
  const edgeBottom = workArea.y + workArea.height - (chipY + chipH)
  const EDGE_SNAP = 44
  const nearLeft = edgeLeft <= EDGE_SNAP
  const nearRight = edgeRight <= EDGE_SNAP
  const nearTop = edgeTop <= EDGE_SNAP
  const nearBottom = edgeBottom <= EDGE_SNAP
  if (nearLeft || nearRight || nearTop || nearBottom) {
    if (nearLeft) chipX = workArea.x
    else if (nearRight) chipX = workArea.x + workArea.width - chipW
    if (nearTop) chipY = workArea.y
    else if (nearBottom) chipY = workArea.y + workArea.height - chipH
  } else {
    const closest = Math.min(edgeLeft, edgeRight, edgeTop, edgeBottom)
    if (closest === edgeLeft) {
      chipX = workArea.x
    } else if (closest === edgeRight) {
      chipX = workArea.x + workArea.width - chipW
    } else if (closest === edgeTop) {
      chipY = workArea.y
    } else {
      chipY = workArea.y + workArea.height - chipH
    }
  }

  // The card opens from the box itself: its top follows the box's top when the
  // box is on the top edge (and its bottom follows the bottom edge), instead of
  // jumping to a fixed corner of the screen.
  const touchesLeft = chipX <= workArea.x + 2
  const touchesRight = chipX + chipW >= workArea.x + workArea.width - 2
  const touchesTop = chipY <= workArea.y + 2
  const touchesBottom = chipY + chipH >= workArea.y + workArea.height - 2
  const width = clampWidgetWidth(widgetPrefs.width)
  const height = clampWidgetHeight(widgetPrefs.height, workArea)
  const maxX = workArea.x + workArea.width - width
  const maxY = workArea.y + workArea.height - height

  let x
  if (touchesLeft) x = workArea.x
  else if (touchesRight) x = maxX
  else x = Math.min(Math.max(chipX, workArea.x), maxX)

  let y
  if (touchesTop) y = workArea.y
  else if (touchesBottom) y = maxY
  else y = Math.min(Math.max(Math.round(chipY + chipH / 2 - height / 2), workArea.y), maxY)

  const left = x + width / 2 < workArea.x + workArea.width / 2

  saveWidgetPrefs({
    chipX,
    chipY,
    posX: x,
    posY: y,
    dockSide: left ? 'left' : 'right',
  })
  applyWidgetLayout()
  broadcastWidgetPrefs()
})

ipcMain.on('widget:close', () => {
  if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.close()
})

ipcMain.handle('widget:is-visible', () => Boolean(widgetWindow && !widgetWindow.isDestroyed()))

ipcMain.on('widget:show', () => {
  if (!widgetPrefs.widgetEnabled) {
    saveWidgetPrefs({ widgetEnabled: true })
    applyLoginItemSettings()
    broadcastWidgetPrefs()
  }
  createWidgetWindow()
})

ipcMain.on('widget:hide', () => {
  if (widgetPrefs.widgetEnabled) {
    saveWidgetPrefs({ widgetEnabled: false })
    applyLoginItemSettings()
    broadcastWidgetPrefs()
  }
  if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.close()
})

ipcMain.handle('widget:get-bounds', () => {
  if (!widgetWindow || widgetWindow.isDestroyed()) return null
  return widgetWindow.getBounds()
})

function broadcastWidgetPrefs() {
  const windows = BrowserWindow.getAllWindows()
  windows.forEach((win) => {
    if (!win.isDestroyed()) win.webContents.send('widget:prefs-changed', widgetPrefs)
  })
}

/* ─────────────────────────────  APP LIFECYCLE  ───────────────────────────── */

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
