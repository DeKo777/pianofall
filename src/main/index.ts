import { app, BrowserWindow, dialog, ipcMain, nativeImage, session } from 'electron'
import { existsSync } from 'fs'
import { readFile } from 'fs/promises'
import { basename, join } from 'path'
import { setupUpdater } from './updater'

// Allow Web Audio to start immediately on hardware MIDI input without requiring a prior mouse click
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

function resolveAppIconPath(): string | undefined {
  const candidates = [
    join(__dirname, '../../build/icon.png'),
    join(app.getAppPath(), 'build/icon.png'),
    join(process.resourcesPath, 'build/icon.png')
  ]
  return candidates.find((p) => existsSync(p))
}

function createWindow(): void {
  const isMac = process.platform === 'darwin'
  const iconPath = resolveAppIconPath()
  app.setName('Chelsea')

  if (isMac && iconPath && app.dock) {
    try {
      app.dock.setIcon(nativeImage.createFromPath(iconPath))
    } catch {
      // Ignore dock icon failures
    }
  }

  const mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 920,
    minHeight: 600,
    backgroundColor: '#fff4f8',
    title: 'Chelsea',
    icon: iconPath,
    show: false,
    ...(isMac
      ? {
          titleBarStyle: 'hiddenInset',
          trafficLightPosition: { x: 14, y: 16 }
        }
      : {
          autoHideMenuBar: true
        }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    if (permission === 'midi' || permission === 'midiSysex') {
      return true
    }
    return true
  })

  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'midi' || permission === 'midiSysex') {
      callback(true)
      return
    }
    callback(true)
  })

  ipcMain.handle('app:getLocale', () => {
    return app.getLocale()
  })

  ipcMain.handle('dialog:openMidi', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Open MIDI File',
      properties: ['openFile'],
      filters: [
        { name: 'MIDI Files', extensions: ['mid', 'midi'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    const filePath = result.filePaths[0]
    const buffer = await readFile(filePath)
    return {
      name: basename(filePath),
      data: new Uint8Array(buffer)
    }
  })

  setupUpdater()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
