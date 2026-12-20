import { contextBridge, ipcRenderer } from 'electron'
import type { UpdateState } from '../main/updater'

const api = {
  platform: process.platform,
  getLocale: async (): Promise<string> => {
    return ipcRenderer.invoke('app:getLocale')
  },
  openMidiDialog: async (): Promise<{ name: string; data: Uint8Array } | null> => {
    return ipcRenderer.invoke('dialog:openMidi')
  },
  getUpdateState: async (): Promise<UpdateState> => {
    return ipcRenderer.invoke('updater:getState')
  },
  checkForUpdates: async (): Promise<UpdateState> => {
    return ipcRenderer.invoke('updater:check')
  },
  downloadUpdate: async (): Promise<UpdateState> => {
    return ipcRenderer.invoke('updater:download')
  },
  installUpdate: async (): Promise<void> => {
    return ipcRenderer.invoke('updater:install')
  },
  onUpdateStatus: (callback: (state: UpdateState) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: UpdateState) => {
      callback(state)
    }
    ipcRenderer.on('updater:status', listener)
    return () => {
      ipcRenderer.removeListener('updater:status', listener)
    }
  },
  openExternal: async (url: string): Promise<void> => {
    return ipcRenderer.invoke('shell:openExternal', url)
  }
}

contextBridge.exposeInMainWorld('electronAPI', api)
