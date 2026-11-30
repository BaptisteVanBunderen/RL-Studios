import { mkdir } from 'node:fs/promises'
import {
  Emitter,
  StatsPipeline,
  DEFAULT_LANGUAGE,
  isLanguage,
  pick,
  resolveSettings,
  type AppState,
  type ConnectionStatus,
  type DisplayInfo,
  type DisplayState,
  type GameSetupInfo,
  type Language,
  type OverlaySettings,
  type PacksSnapshot,
  type Position,
  type SessionAdjustment,
  type SessionState,
  type SettingValue,
  type Unsubscribe
} from '@core/index'
import { nullGameHost, type GameConnection, type GameHost, type LinkStatus } from '@game/index'
import { OverlayServer, type PackSource } from '@server/index'
import { ConfigStore } from './config/ConfigStore'
import { DisplayService } from './features/DisplayService'
import { GameService } from './features/GameService'
import { ModuleService } from './features/ModuleService'
import type { ServiceContext } from './features/context'
import { PackLoader } from './packs/PackLoader'

export interface ServicesOptions {
  configFile: string
  overlaysDir: string
  userOverlaysDir?: string
  sdkSource: string
  getDisplays?: () => DisplayInfo[]
  overlayPort?: number
  gameWebPort?: number
  systemLanguage?: Language
  gameHost?: GameHost
}

export function toConnectionStatus(link: LinkStatus): ConnectionStatus {
  return link === 'connected' ? 'connected' : 'game-closed'
}

export class Services {
  readonly config: ConfigStore
  readonly packs: PackLoader
  readonly userOverlaysDir: string
  readonly server: OverlayServer
  readonly pipeline: StatsPipeline
  readonly configRecovered: boolean
  private readonly modules: ModuleService
  private readonly display: DisplayService
  private readonly game: GameService
  private language: Language
  private started = false
  private readonly sessionChanges = new Emitter<SessionState>()
  private readonly languageChanges = new Emitter<Language>()

  constructor(options: ServicesOptions) {
    this.config = new ConfigStore(options.configFile)
    this.configRecovered = this.config.load().recovered
    this.language = this.config.config.language ?? options.systemLanguage ?? DEFAULT_LANGUAGE
    this.userOverlaysDir = options.userOverlaysDir ?? options.overlaysDir
    this.packs = new PackLoader(
      options.userOverlaysDir
        ? [options.overlaysDir, options.userOverlaysDir]
        : [options.overlaysDir]
    )

    const ctx: ServiceContext = {
      config: this.config,
      language: () => this.language,
      tr: (fr, en) => this.tr(fr, en)
    }

    const packSource: PackSource = {
      getPack: (id) => this.packs.getPack(id),
      getSettings: (packId, moduleId) => {
        const module = this.packs.getPack(packId)?.manifest.modules.find((m) => m.id === moduleId)
        return module
          ? resolveSettings(module, this.config.config.modules[`${packId}/${moduleId}`]?.settings)
          : {}
      }
    }
    this.server = new OverlayServer({
      port: options.overlayPort ?? this.config.config.overlayPort,
      packs: packSource,
      sdkSource: options.sdkSource
    })

    this.modules = new ModuleService(ctx, this.packs, this.server)
    this.display = new DisplayService(ctx, options.getDisplays, () => this.modules.publish())

    this.pipeline = new StatsPipeline(
      {
        onMatch: (match) => {
          this.server.publish('match', match)
          this.rememberLocalPlayer()
        },
        onSession: (session) => {
          this.server.publish('session', session)
          this.sessionChanges.emit(session)
        },
        onEvent: (event) => this.server.publish('event', event)
      },
      { localPlayerId: this.config.config.localPlayerId }
    )

    this.game = new GameService(
      ctx,
      options.gameHost ?? nullGameHost,
      this.server,
      options.gameWebPort ?? this.config.config.gameWebPort,
      (raw) => this.pipeline.feed(raw)
    )

    this.server.publish('session', this.pipeline.session)
    this.server.publish('match', null)
    this.server.publish('connection', { status: this.game.status })
  }

  get connection(): GameConnection {
    return this.game.connection
  }

  async start(): Promise<void> {
    if (this.started) return
    await mkdir(this.userOverlaysDir, { recursive: true })
    await this.packs.scan()
    await this.server.start()
    this.started = true
    await this.game.start()
  }

  async stop(): Promise<void> {
    this.game.stop()
    await this.server.stop()
    await this.config.flush()
    this.started = false
  }

  getState(): AppState {
    return {
      connection: this.game.status,
      session: this.pipeline.session,
      packs: this.modules.snapshot(),
      ...this.display.state(),
      overlays: this.display.overlaySettings(),
      language: this.language,
      gamePort: this.game.port,
      overlayBaseUrl: this.overlayBaseUrl()
    }
  }

  overlayBaseUrl(): string {
    const port = this.server.isRunning ? this.server.port : this.config.config.overlayPort
    return `http://127.0.0.1:${port}`
  }

  tr(fr: string, en: string): string {
    return pick(this.language, fr, en)
  }

  async setLanguage(language: Language): Promise<Language> {
    if (!isLanguage(language)) throw new Error(this.tr('Langue inconnue', 'Unknown language'))
    if (language !== this.language) {
      this.language = language
      await this.config.update((c) => {
        c.language = language
      })
      this.languageChanges.emit(language)
    }
    return language
  }

  reloadPacks(): Promise<PacksSnapshot> {
    return this.modules.reload()
  }

  setModuleEnabled(key: string, enabled: boolean): Promise<PacksSnapshot> {
    return this.modules.setEnabled(key, enabled)
  }

  setPackEnabled(packId: string, enabled: boolean): Promise<PacksSnapshot> {
    return this.modules.setPackEnabled(packId, enabled)
  }

  setModulePlacement(
    key: string,
    placement: { position?: Position | null; scale?: number | null }
  ): Promise<PacksSnapshot> {
    return this.modules.setPlacement(key, placement)
  }

  setModuleSetting(key: string, settingKey: string, value: SettingValue): Promise<PacksSnapshot> {
    return this.modules.setSetting(key, settingKey, value)
  }

  setDisplay(displayId: number | null): Promise<DisplayState> {
    return this.display.setDisplay(displayId)
  }

  refreshDisplays(): DisplayState {
    return this.display.refresh()
  }

  setOverlaysVisible(visible: boolean): OverlaySettings {
    return this.display.setVisible(visible)
  }

  toggleOverlays(): OverlaySettings {
    return this.display.toggle()
  }

  setShortcut(shortcut: string | null): Promise<OverlaySettings> {
    return this.display.setShortcut(shortcut)
  }

  reportShortcutActive(active: boolean): void {
    this.display.reportShortcutActive(active)
  }

  getGameSetup(): Promise<GameSetupInfo> {
    return this.game.getSetup()
  }

  detectGame(): Promise<GameSetupInfo> {
    return this.game.getSetup()
  }

  setGameDir(dir: string | null): Promise<GameSetupInfo> {
    return this.game.setGameDir(dir)
  }

  configureStatsApi(packetSendRate: number): Promise<GameSetupInfo> {
    return this.game.configureStatsApi(packetSendRate)
  }

  restoreStatsApi(): Promise<GameSetupInfo> {
    return this.game.restoreStatsApi()
  }

  restartGame(): Promise<void> {
    return this.game.restart()
  }

  closeGame(): Promise<void> {
    return this.game.close()
  }

  setGameHud(visible: boolean): void {
    this.game.setHud(visible)
  }

  adjustSession(values: SessionAdjustment): SessionState {
    this.pipeline.adjustSession(values, this.language)
    return this.pipeline.session
  }

  resetSession(): SessionState {
    this.pipeline.resetSession()
    return this.pipeline.session
  }

  onSession(listener: (session: SessionState) => void): Unsubscribe {
    return this.sessionChanges.on(listener)
  }

  onConnection(listener: (status: ConnectionStatus) => void): Unsubscribe {
    return this.game.onConnection(listener)
  }

  onPacks(listener: (packs: PacksSnapshot) => void): Unsubscribe {
    return this.modules.onChange(listener)
  }

  onDisplay(listener: (state: DisplayState) => void): Unsubscribe {
    return this.display.onDisplay(listener)
  }

  onOverlays(listener: (settings: OverlaySettings) => void): Unsubscribe {
    return this.display.onOverlays(listener)
  }

  onLanguage(listener: (language: Language) => void): Unsubscribe {
    return this.languageChanges.on(listener)
  }

  private rememberLocalPlayer(): void {
    const id = this.pipeline.tracker.localPlayerId
    if (id !== null && id !== this.config.config.localPlayerId) {
      void this.config.update((c) => {
        c.localPlayerId = id
      })
    }
  }
}
