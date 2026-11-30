import { BrowserWindow, shell } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import type { Rect } from '@core/index'
import { loadClientPage } from './clientPage'

export function createEditWindow(area: Rect, icon: string): BrowserWindow {
  const window = new BrowserWindow({
    ...area,
    show: false,
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    title: 'RL Studio — placement des overlays',
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true
    }
  })
  window.setAlwaysOnTop(true, 'screen-saver')
  window.setBounds(area)

  window.once('ready-to-show', () => {
    window.show()
    window.focus()
  })
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  const ownPages =
    is.dev && process.env['ELECTRON_RENDERER_URL']
      ? process.env['ELECTRON_RENDERER_URL']
      : 'file://'
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(ownPages)) event.preventDefault()
  })

  loadClientPage(window, 'edit')
  return window
}
