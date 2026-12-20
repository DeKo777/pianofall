export interface UpdateState {
  status:
    | 'idle'
    | 'checking'
    | 'available'
    | 'not-available'
    | 'downloading'
    | 'downloaded'
    | 'error'
  currentVersion: string
  latestVersion?: string
  downloadProgress?: number
  releaseUrl?: string
  releaseNotes?: string
  canAutoInstall: boolean
  errorMessage?: string
}

export interface ElectronAPI {
  platform: NodeJS.Platform
  getLocale: () => Promise<string>
  openMidiDialog: () => Promise<{ name: string; data: Uint8Array } | null>
  getUpdateState: () => Promise<UpdateState>
  checkForUpdates: () => Promise<UpdateState>
  downloadUpdate: () => Promise<UpdateState>
  installUpdate: () => Promise<void>
  onUpdateStatus: (callback: (state: UpdateState) => void) => () => void
  openExternal: (url: string) => Promise<void>
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}
