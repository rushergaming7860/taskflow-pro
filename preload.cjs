const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  minimize: () => ipcRenderer.send('window-minimize'),
  toggleMaximize: () => ipcRenderer.send('window-maximize-toggle'),
  close: () => ipcRenderer.send('window-close'),
  onMaximized: (callback) => {
    ipcRenderer.on('window-is-maximized', (_event, isMax) => callback(isMax))
  },
  onAppNavigate: (callback) => {
    const handler = (_event, section) => callback(section)
    ipcRenderer.on('app:navigate', handler)
    return () => ipcRenderer.removeListener('app:navigate', handler)
  },
})

// Widget-only API (used by the small always-on-top dashboard panel).
contextBridge.exposeInMainWorld('widgetAPI', {
  isWidget: true,
  openMainApp: () => ipcRenderer.send('widget:open-main'),
  openSection: (section) => ipcRenderer.send('widget:open-section', section),
  getPrefs: () => ipcRenderer.invoke('widget:get-prefs'),
  setPrefs: (patch) => ipcRenderer.invoke('widget:set-prefs', patch),
  setChip: (chip) => ipcRenderer.send('widget:set-chip', chip),
  resize: (bounds) => ipcRenderer.send('widget:resize', bounds),
  moveStage: (pos) => ipcRenderer.send('widget:move-stage', pos),
  beginChipDrag: () => ipcRenderer.send('widget:begin-chip-drag'),
  endChipDrag: () => ipcRenderer.send('widget:end-chip-drag'),
  dock: (side) => ipcRenderer.send('widget:dock', side),
  close: () => ipcRenderer.send('widget:close'),
  showWidget: () => ipcRenderer.send('widget:show'),
  hideWidget: () => ipcRenderer.send('widget:hide'),
  isVisible: () => ipcRenderer.invoke('widget:is-visible'),
  getBounds: () => ipcRenderer.invoke('widget:get-bounds'),
  getLayout: () => ipcRenderer.invoke('widget:get-layout'),
  setMode: (mode) => ipcRenderer.send('widget:set-mode', mode),
  onLayoutChanged: (callback) => {
    const handler = (_event, layout) => callback(layout)
    ipcRenderer.on('widget:layout', handler)
    return () => ipcRenderer.removeListener('widget:layout', handler)
  },
  onPrefsChanged: (callback) => {
    const handler = (_event, prefs) => callback(prefs)
    ipcRenderer.on('widget:prefs-changed', handler)
    return () => ipcRenderer.removeListener('widget:prefs-changed', handler)
  },
})
