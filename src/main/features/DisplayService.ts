import {
  Emitter,
  isValidAccelerator,
  type DisplayInfo,
  type DisplayState,
  type OverlaySettings,
  type Unsubscribe
} from '@core/index'
import type { ServiceContext } from './context'

const FALLBACK_DISPLAY: DisplayInfo = {
  id: 0,
  label: 'Principal — 1920 × 1080',
  workArea: { x: 0, y: 0, width: 1920, height: 1080 }
}

export class DisplayService {
  private visible = true
  private shortcutActive = false
  private readonly displayChanges = new Emitter<DisplayState>()
  private readonly overlayChanges = new Emitter<OverlaySettings>()

  constructor(
    private readonly ctx: ServiceContext,
    private readonly getDisplays: (() => DisplayInfo[]) | undefined,
    private readonly onLayoutChange: () => void
  ) {}

  state(): DisplayState {
    const displays = this.allDisplays()
    const chosen = this.ctx.config.config.displayId
    return { display: displays.find((d) => d.id === chosen) ?? displays[0], displays }
  }

  overlaySettings(): OverlaySettings {
    return {
      visible: this.visible,
      shortcut: this.ctx.config.config.shortcut,
      shortcutActive: this.shortcutActive
    }
  }

  async setDisplay(displayId: number | null): Promise<DisplayState> {
    if (displayId !== null && !this.allDisplays().some((d) => d.id === displayId)) {
      throw new Error(
        this.ctx.tr(
          'Écran introuvable : il a peut-être été débranché.',
          'Display not found: it may have been unplugged.'
        )
      )
    }
    await this.ctx.config.update((c) => {
      c.displayId = displayId
    })
    return this.refresh()
  }

  refresh(): DisplayState {
    const state = this.state()
    this.displayChanges.emit(state)
    this.onLayoutChange()
    return state
  }

  setVisible(visible: boolean): OverlaySettings {
    this.visible = visible
    return this.emitOverlays()
  }

  toggle(): OverlaySettings {
    return this.setVisible(!this.visible)
  }

  async setShortcut(shortcut: string | null): Promise<OverlaySettings> {
    if (shortcut !== null && !isValidAccelerator(shortcut)) {
      throw new Error(
        this.ctx.tr(
          'Raccourci invalide : un modificateur (Ctrl, Alt, Shift) et une touche.',
          'Invalid shortcut: a modifier (Ctrl, Alt, Shift) and a key are required.'
        )
      )
    }
    await this.ctx.config.update((c) => {
      c.shortcut = shortcut
    })
    return this.emitOverlays()
  }

  reportShortcutActive(active: boolean): void {
    if (active === this.shortcutActive) return
    this.shortcutActive = active
    this.emitOverlays()
  }

  onDisplay(listener: (state: DisplayState) => void): Unsubscribe {
    return this.displayChanges.on(listener)
  }

  onOverlays(listener: (settings: OverlaySettings) => void): Unsubscribe {
    return this.overlayChanges.on(listener)
  }

  private allDisplays(): DisplayInfo[] {
    const displays = this.getDisplays?.() ?? []
    return displays.length > 0 ? displays : [FALLBACK_DISPLAY]
  }

  private emitOverlays(): OverlaySettings {
    const settings = this.overlaySettings()
    this.overlayChanges.emit(settings)
    return settings
  }
}
