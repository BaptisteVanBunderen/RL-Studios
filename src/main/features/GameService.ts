import {
  Emitter,
  deriveConnectionStatus,
  isValidPacketSendRate,
  type ConnectionStatus,
  type GameInstall,
  type GameSetupInfo,
  type StatsApiIni,
  type Unsubscribe
} from '@core/index'
import {
  GameCloseTimeoutError,
  GameConnection,
  readStatsApiIni,
  restoreStatsApiIni,
  toInstall,
  writeStatsApiIni,
  type GameHost
} from '@game/index'
import type { OverlayServer } from '@server/index'
import type { ServiceContext } from './context'

const PROCESS_POLL_MS = 2000

export class GameService {
  readonly connection: GameConnection
  status: ConnectionStatus = 'game-closed'
  private linkConnected = false
  private processRunning = false
  private busy = false
  private frameTimes: number[] = []
  private timer: ReturnType<typeof setInterval> | null = null
  private readonly changes = new Emitter<ConnectionStatus>()

  constructor(
    private readonly ctx: ServiceContext,
    private readonly host: GameHost,
    private readonly server: OverlayServer,
    readonly port: number,
    onFrame: (raw: string) => void
  ) {
    this.connection = new GameConnection({ port })
    this.connection.onFrame((frame) => {
      this.noteFrame()
      onFrame(frame.raw)
    })
    this.connection.onStatus((link) => {
      this.linkConnected = link === 'connected'
      this.refreshStatus()
    })
  }

  async start(): Promise<void> {
    await this.refreshProcess()
    this.timer = setInterval(() => void this.refreshProcess(), PROCESS_POLL_MS)
    this.timer.unref()
    this.connection.start()
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.connection.stop()
  }

  onConnection(listener: (status: ConnectionStatus) => void): Unsubscribe {
    return this.changes.on(listener)
  }

  async getSetup(): Promise<GameSetupInfo> {
    const candidates = await this.host.detectInstalls()
    const install = await this.chooseInstall(candidates)
    let ini: StatsApiIni = { found: false }
    if (install) ini = await readStatsApiIni(install.dir).catch(() => ({ found: false }) as const)
    return {
      install,
      candidates,
      ini,
      processRunning: this.processRunning,
      packetsPerSecond: this.packetsPerSecond(),
      overlayClients: this.server.clientCount
    }
  }

  async setGameDir(dir: string | null): Promise<GameSetupInfo> {
    if (dir !== null && !(await toInstall(dir))) {
      throw new Error(
        this.ctx.tr(
          'Ce dossier ne contient pas Rocket League (sous-dossier TAGame\\Config introuvable). Choisis le dossier qui contient « TAGame » et « Binaries ».',
          'This folder does not contain Rocket League (TAGame\\Config subfolder not found). Choose the folder that contains "TAGame" and "Binaries".'
        )
      )
    }
    await this.ctx.config.update((c) => {
      c.gameDir = dir
    })
    return this.getSetup()
  }

  async configureStatsApi(packetSendRate: number): Promise<GameSetupInfo> {
    if (!isValidPacketSendRate(packetSendRate)) {
      throw new Error(
        this.ctx.tr(
          'Paquets par seconde : entier de 0 à 120 attendu',
          'Packets per second: integer from 0 to 120 expected'
        )
      )
    }
    const install = await this.requireInstall()
    await writeStatsApiIni(install.dir, { packetSendRate }, this.ctx.language())
    return this.getSetup()
  }

  async restoreStatsApi(): Promise<GameSetupInfo> {
    const install = await this.requireInstall()
    await restoreStatsApiIni(install.dir, this.ctx.language())
    return this.getSetup()
  }

  async restart(): Promise<void> {
    await this.exclusive(async () => {
      const { launcher } = await this.requireInstall()
      if (!launcher) {
        throw new Error(
          this.ctx.tr(
            'Boutique du jeu inconnue (ni Steam ni Epic) : lance Rocket League toi-même.',
            'Unknown game store (neither Steam nor Epic): launch Rocket League yourself.'
          )
        )
      }
      await this.closeProcess()
      await this.host.launch(launcher)
    })
  }

  close(): Promise<void> {
    return this.exclusive(() => this.closeProcess())
  }

  private async exclusive(action: () => Promise<void>): Promise<void> {
    if (this.busy)
      throw new Error(
        this.ctx.tr(
          'Une fermeture ou une relance est déjà en cours',
          'A close or restart is already in progress'
        )
      )
    this.busy = true
    try {
      await action()
    } finally {
      this.busy = false
    }
  }

  private async closeProcess(): Promise<void> {
    try {
      await this.host.closeGame()
    } catch (error) {
      if (!(error instanceof GameCloseTimeoutError)) throw error
      throw new Error(
        this.ctx.tr(
          'Le jeu ne se ferme pas : ferme-le toi-même puis réessaie.',
          'The game does not close: close it yourself and try again.'
        )
      )
    }
    await this.refreshProcess()
  }

  setHud(visible: boolean): void {
    const sent = this.connection.send({ command: 'SetHUDVisibility', data: { bVisible: visible } })
    if (!sent)
      throw new Error(
        this.ctx.tr(
          "Le jeu n'est pas connecté : impossible d'envoyer la commande.",
          'The game is not connected: the command cannot be sent.'
        )
      )
  }

  private async chooseInstall(candidates: GameInstall[]): Promise<GameInstall | null> {
    const chosen = this.ctx.config.config.gameDir
    if (chosen) {
      const install = await toInstall(chosen)
      if (install) return install
    }
    return candidates[0] ?? null
  }

  private async requireInstall(): Promise<GameInstall> {
    const install = await this.chooseInstall(await this.host.detectInstalls())
    if (!install)
      throw new Error(
        this.ctx.tr(
          'Installation de Rocket League introuvable : choisis son dossier.',
          'Rocket League installation not found: choose its folder.'
        )
      )
    return install
  }

  private async refreshProcess(): Promise<void> {
    try {
      this.processRunning = await this.host.isRunning()
    } catch {
      this.processRunning = false
    }
    this.refreshStatus()
  }

  private refreshStatus(): void {
    const status = deriveConnectionStatus(this.linkConnected, this.processRunning)
    if (status === this.status) return
    this.status = status
    this.server.publish('connection', { status })
    this.changes.emit(status)
  }

  private noteFrame(): void {
    const now = Date.now()
    this.frameTimes.push(now)
    while (this.frameTimes.length > 0 && this.frameTimes[0] < now - 2000) this.frameTimes.shift()
  }

  private packetsPerSecond(): number {
    const since = Date.now() - 1000
    return this.frameTimes.filter((t) => t >= since).length
  }
}
