const electronInstaller = require('electron-winstaller')
const path = require('path')

async function buildInstaller() {
  console.log('Building Windows Setup Installer (Setup.exe)...')
  try {
    await electronInstaller.createWindowsInstaller({
      appDirectory: path.join(__dirname, 'dist-desktop', 'TaskFlow Pro-win32-x64'),
      outputDirectory: path.join(__dirname, 'dist-installer'),
      authors: 'TaskFlow Pro Team',
      exe: 'TaskFlow Pro.exe',
      setupExe: 'TaskFlowPro-Setup.exe',
      title: 'TaskFlow Pro',
      description: 'Personal Productivity and Task Management Desktop Application',
      noMsi: true,
    })
    console.log('Installer successfully generated in dist-installer/TaskFlowPro-Setup.exe')
  } catch (e) {
    console.error('Installer build error:', e.message)
    process.exit(1)
  }
}

buildInstaller()
