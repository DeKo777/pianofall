import { app, BrowserWindow, dialog, ipcMain, session } from 'electron'
import { readFile } from 'fs/promises'
import { basename, join } from 'path'
import { setupUpdater } from './updater'

function createWindow(): void {
  const isMac = process.platform === 'darwin'

  const mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    backgroundColor: '#0b0f17',
    title: 'PianoFall',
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
  // Allow Web MIDI API (with & without SysEx) across macOS, Windows, Linux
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
      setupUpdater()
  createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
