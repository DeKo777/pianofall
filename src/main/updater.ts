import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { autoUpdater } from 'electron-updater'

export const GITHUB_OWNER = 'DeKo777'
export const GITHUB_REPO = 'pianofall'
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`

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

interface GitHubReleaseAsset {
  name: string
  browser_download_url: string
}

interface GitHubReleaseResponse {
  tag_name?: string
  html_url?: string
  body?: string
  assets?: GitHubReleaseAsset[]
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

export function setupUpdater(): void {
  const currentVersion = app.getVersion()
  // Unsigned macOS apps cannot use Squirrel.Mac in-place install, so we use GitHub Releases download on macOS & dev mode
  const useNativeAutoUpdater = app.isPackaged && process.platform !== 'darwin'

  let state: UpdateState = {
    status: 'idle',
    currentVersion,
    releaseUrl: `${GITHUB_REPO_URL}/releases`,
    canAutoInstall: useNativeAutoUpdater
  }

  const broadcast = (next: UpdateState) => {
    state = next
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send('updater:status', state)
      }
    }
  }

  if (useNativeAutoUpdater) {
    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = true

    autoUpdater.on('checking-for-update', () => {
      broadcast({
        ...state,
        status: 'checking',
        errorMessage: undefined
      })
    })

    autoUpdater.on('update-available', (info) => {
      broadcast({
        status: 'available',
        currentVersion,
        latestVersion: info.version,
        releaseUrl: `${GITHUB_REPO_URL}/releases/tag/v${info.version}`,
        releaseNotes: typeof info.releaseNotes === 'string' ? info.releaseNotes : undefined,
        canAutoInstall: true
      })
    })

    autoUpdater.on('update-not-available', () => {
      broadcast({
        status: 'not-available',
        currentVersion,
        latestVersion: currentVersion,
        releaseUrl: `${GITHUB_REPO_URL}/releases`,
        canAutoInstall: true
      })
    })

    autoUpdater.on('download-progress', (progress) => {
      broadcast({
        ...state,
        status: 'downloading',
        downloadProgress: Math.round(progress.percent)
      })
    })

    autoUpdater.on('update-downloaded', (info) => {
      broadcast({
        status: 'downloaded',
        currentVersion,
        latestVersion: info.version,
        downloadProgress: 100,
        releaseUrl: `${GITHUB_REPO_URL}/releases/tag/v${info.version}`,
        canAutoInstall: true
      })
    })

    autoUpdater.on('error', (err) => {
      broadcast({
        ...state,
        status: 'error',
        errorMessage: err?.message || 'Update check failed'
      })
    })
  }

  const checkViaGitHubApi = async (): Promise<UpdateState> => {
    broadcast({
      ...state,
      status: 'checking',
      errorMessage: undefined
    })

    try {
      const response = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'PianoFall-Updater'
          }
        }
      )

      if (response.status === 404) {
        // Repository has no published releases yet
        broadcast({
          status: 'not-available',
          currentVersion,
          latestVersion: currentVersion,
          releaseUrl: `${GITHUB_REPO_URL}/releases`,
          canAutoInstall: false
        })
        return state
      }

      if (!response.ok) {
        throw new Error(`GitHub API HTTP ${response.status}`)
      }

      const data = (await response.json()) as GitHubReleaseResponse
      const latestTag = (data.tag_name || '').replace(/^v/i, '')

      if (latestTag && compareSemver(latestTag, currentVersion) > 0) {
        const assets = data.assets ?? []
        const archHint = process.arch === 'arm64' ? 'arm64' : 'x64'
        const preferredAsset =
          process.platform === 'darwin'
            ? assets.find((a) => a.name.endsWith('.dmg') && a.name.includes(archHint)) ??
              assets.find((a) => a.name.endsWith('.dmg'))
            : process.platform === 'win32'
              ? assets.find((a) => a.name.endsWith('.exe'))
              : assets.find((a) => a.name.endsWith('.AppImage'))

        broadcast({
          status: 'available',
          currentVersion,
          latestVersion: latestTag,
          releaseUrl: preferredAsset?.browser_download_url || data.html_url || `${GITHUB_REPO_URL}/releases`,
          releaseNotes: data.body?.trim() || undefined,
          canAutoInstall: false
        })
      } else {
        broadcast({
          status: 'not-available',
          currentVersion,
          latestVersion: latestTag || currentVersion,
          releaseUrl: data.html_url || `${GITHUB_REPO_URL}/releases`,
          canAutoInstall: false
        })
      }
      return state
    } catch (err) {
      broadcast({
        ...state,
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'Network error'
      })
      return state
    }
  }

  ipcMain.handle('updater:getState', () => state)

  ipcMain.handle('updater:check', async () => {
    if (useNativeAutoUpdater) {
      try {
        await autoUpdater.checkForUpdates()
        return state
      } catch {
        return checkViaGitHubApi()
      }
    }
    return checkViaGitHubApi()
  })

  ipcMain.handle('updater:download', async () => {
    if (useNativeAutoUpdater && state.canAutoInstall) {
      await autoUpdater.downloadUpdate()
      return state
    }
    const targetUrl = state.releaseUrl || `${GITHUB_REPO_URL}/releases`
    await shell.openExternal(targetUrl)
    return state
  })

  ipcMain.handle('updater:install', () => {
    if (useNativeAutoUpdater && state.status === 'downloaded') {
      autoUpdater.quitAndInstall()
    }
  })

  ipcMain.handle('shell:openExternal', async (_event, url: string) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url)
    }
  })

  // Quiet background check 5 seconds after launch in packaged builds
  if (app.isPackaged) {
    setTimeout(() => {
      if (useNativeAutoUpdater) {
        void autoUpdater.checkForUpdates().catch(() => {})
      } else {
        void checkViaGitHubApi()
      }
    }, 5000)
  }
}
