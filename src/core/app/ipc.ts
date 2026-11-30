import { z } from 'zod'
import type { AppConfig } from './config'
import { IPC_EVENTS, IPC_INVOKE } from './ipcChannels'
import type { ManifestTopic, ModuleCategory, Position, SettingDefinition } from '../packs/manifest'
import { ID_PATTERN, positionSchema } from '../packs/manifest'
import { isModuleKey, moduleKey, type PackScan } from '../packs/packs'
import type { Rect } from '../overlay/placement'
import { isValidAccelerator } from './accelerator'
import { LANGUAGES, type Language } from '../language'
import { isValidPacketSendRate, type GameSetupInfo } from '../stats/gameSetup'
import type { ConnectionStatus } from '../overlay/protocol'
import type { SessionState } from '../stats/session'
import { resolveSettings, type SettingValue } from '../packs/settings'

export { IPC_EVENTS, IPC_INVOKE }

export interface ModuleSummary {
  key: string
  id: string
  name: string
  description: string
  enabled: boolean
  size: { width: number; height: number }
  position: Position
  defaultPosition: Position
  scale: number
  data: ManifestTopic[]
  category: ModuleCategory | null
  settings: SettingDefinition[]
  values: Record<string, SettingValue>
}

export interface PackSummary {
  id: string
  name: string
  description: string
  author: string
  version: string
  preview: string | null
  warnings: string[]
  modules: ModuleSummary[]
}

export interface InvalidPackSummary {
  id: string
  errors: string[]
}

export interface PacksSnapshot {
  packs: PackSummary[]
  invalid: InvalidPackSummary[]
}

export interface DisplayInfo {
  id: number
  label: string
  workArea: Rect
}

export interface DisplayState {
  display: DisplayInfo
  displays: DisplayInfo[]
}

export interface OverlaySettings {
  visible: boolean
  shortcut: string | null
  shortcutActive: boolean
}

export interface AppState {
  connection: ConnectionStatus
  session: SessionState
  packs: PacksSnapshot
  display: DisplayInfo
  displays: DisplayInfo[]
  overlays: OverlaySettings
  language: Language
  gamePort: number
  overlayBaseUrl: string
}

export function toPacksSnapshot(scan: PackScan, config: Pick<AppConfig, 'modules'>): PacksSnapshot {
  return {
    packs: scan.packs.map((pack) => {
      return {
        id: pack.id,
        name: pack.manifest.name,
        description: pack.manifest.description,
        author: pack.manifest.author,
        version: pack.manifest.version,
        preview: pack.manifest.preview ?? null,
        warnings: pack.warnings,
        modules: pack.manifest.modules.map((module) => {
          const key = moduleKey(pack.id, module.id)
          return {
            key,
            id: module.id,
            name: module.name,
            description: module.description,
            enabled: config.modules[key]?.enabled === true,
            size: module.size,
            position: config.modules[key]?.position ?? module.defaultPosition,
            defaultPosition: module.defaultPosition,
            scale: config.modules[key]?.scale ?? 1,
            data: module.data,
            category: module.category ?? null,
            settings: module.settings,
            values: resolveSettings(module, config.modules[key]?.settings)
          }
        })
      }
    }),
    invalid: scan.invalid.map((p) => ({ id: p.id, errors: p.errors }))
  }
}

export interface InvokeMap {
  [IPC_INVOKE.getState]: { args: []; result: AppState }
  [IPC_INVOKE.reloadPacks]: { args: []; result: PacksSnapshot }
  [IPC_INVOKE.setModuleEnabled]: {
    args: [moduleKey: string, enabled: boolean]
    result: PacksSnapshot
  }
  [IPC_INVOKE.resetSession]: { args: []; result: SessionState }
  [IPC_INVOKE.setPackEnabled]: { args: [packId: string, enabled: boolean]; result: PacksSnapshot }
  [IPC_INVOKE.setModulePlacement]: {
    args: [moduleKey: string, placement: ModulePlacementChange]
    result: PacksSnapshot
  }
  [IPC_INVOKE.adjustSession]: { args: [values: SessionAdjustment]; result: SessionState }
  [IPC_INVOKE.openOverlaysFolder]: { args: []; result: void }
  [IPC_INVOKE.setModuleSetting]: {
    args: [moduleKey: string, settingKey: string, value: SettingValue]
    result: PacksSnapshot
  }
  [IPC_INVOKE.getGameSetup]: { args: []; result: GameSetupInfo }
  [IPC_INVOKE.detectGame]: { args: []; result: GameSetupInfo }
  [IPC_INVOKE.setGameDir]: { args: [dir: string | null]; result: GameSetupInfo }
  [IPC_INVOKE.pickGameDir]: { args: []; result: GameSetupInfo | null }
  [IPC_INVOKE.configureStatsApi]: { args: [packetSendRate: number]; result: GameSetupInfo }
  [IPC_INVOKE.restoreStatsApi]: { args: []; result: GameSetupInfo }
  [IPC_INVOKE.restartGame]: { args: []; result: void }
  [IPC_INVOKE.closeGame]: { args: []; result: void }
  [IPC_INVOKE.setGameHud]: { args: [visible: boolean]; result: void }
  [IPC_INVOKE.setDisplay]: { args: [displayId: number | null]; result: DisplayState }
  [IPC_INVOKE.setOverlaysVisible]: { args: [visible: boolean]; result: OverlaySettings }
  [IPC_INVOKE.setShortcut]: { args: [shortcut: string | null]; result: OverlaySettings }
  [IPC_INVOKE.startEditMode]: { args: []; result: void }
  [IPC_INVOKE.stopEditMode]: { args: []; result: void }
  [IPC_INVOKE.setLanguage]: { args: [language: Language]; result: Language }
}

export interface ModulePlacementChange {
  position?: Position | null
  scale?: number | null
}

export interface SessionAdjustment {
  wins?: number
  losses?: number
  streak?: number
}

export interface EventMap {
  [IPC_EVENTS.connection]: ConnectionStatus
  [IPC_EVENTS.session]: SessionState
  [IPC_EVENTS.packs]: PacksSnapshot
  [IPC_EVENTS.display]: DisplayState
  [IPC_EVENTS.overlays]: OverlaySettings
  [IPC_EVENTS.language]: Language
}

export type Unsubscribe = () => void

export interface RlStudioApi {
  getState(): Promise<AppState>
  reloadPacks(): Promise<PacksSnapshot>
  setModuleEnabled(moduleKey: string, enabled: boolean): Promise<PacksSnapshot>
  resetSession(): Promise<SessionState>
  setPackEnabled(packId: string, enabled: boolean): Promise<PacksSnapshot>
  setModulePlacement(moduleKey: string, placement: ModulePlacementChange): Promise<PacksSnapshot>
  adjustSession(values: SessionAdjustment): Promise<SessionState>
  openOverlaysFolder(): Promise<void>
  setModuleSetting(
    moduleKey: string,
    settingKey: string,
    value: SettingValue
  ): Promise<PacksSnapshot>
  getGameSetup(): Promise<GameSetupInfo>
  detectGame(): Promise<GameSetupInfo>
  setGameDir(dir: string | null): Promise<GameSetupInfo>
  pickGameDir(): Promise<GameSetupInfo | null>
  configureStatsApi(packetSendRate: number): Promise<GameSetupInfo>
  restoreStatsApi(): Promise<GameSetupInfo>
  restartGame(): Promise<void>
  closeGame(): Promise<void>
  setGameHud(visible: boolean): Promise<void>
  setDisplay(displayId: number | null): Promise<DisplayState>
  setOverlaysVisible(visible: boolean): Promise<OverlaySettings>
  setShortcut(shortcut: string | null): Promise<OverlaySettings>
  startEditMode(): Promise<void>
  stopEditMode(): Promise<void>
  setLanguage(language: Language): Promise<Language>
  onConnection(listener: (status: ConnectionStatus) => void): Unsubscribe
  onSession(listener: (session: SessionState) => void): Unsubscribe
  onPacks(listener: (packs: PacksSnapshot) => void): Unsubscribe
  onDisplay(listener: (state: DisplayState) => void): Unsubscribe
  onOverlays(listener: (settings: OverlaySettings) => void): Unsubscribe
  onLanguage(listener: (language: Language) => void): Unsubscribe
}

export const setModuleEnabledArgs = z.tuple([
  z.string().refine(isModuleKey, { error: 'clé de module invalide (attendu : pack/module)' }),
  z.boolean()
])

export const setPackEnabledArgs = z.tuple([
  z.string().regex(ID_PATTERN, { error: 'identifiant de pack invalide' }),
  z.boolean()
])

export const setModulePlacementArgs = z.tuple([
  z.string().refine(isModuleKey, { error: 'clé de module invalide (attendu : pack/module)' }),
  z.strictObject({
    position: positionSchema.nullable().optional(),
    scale: z.number().nullable().optional()
  })
])

export const adjustSessionArgs = z.tuple([
  z.strictObject({
    wins: z.number().optional(),
    losses: z.number().optional(),
    streak: z.number().optional()
  })
])

export const setModuleSettingArgs = z.tuple([
  z.string().refine(isModuleKey, { error: 'clé de module invalide (attendu : pack/module)' }),
  z.string().min(1).max(64),
  z.union([z.boolean(), z.number(), z.string().max(1000)])
])

export const setGameDirArgs = z.tuple([z.string().min(1).max(1024).nullable()])

export const configureStatsApiArgs = z.tuple([
  z.number().refine(isValidPacketSendRate, { error: 'paquets par seconde : entier de 0 à 120' })
])

export const setGameHudArgs = z.tuple([z.boolean()])

export const setDisplayArgs = z.tuple([z.number().int().nullable()])

export const setOverlaysVisibleArgs = z.tuple([z.boolean()])

export const setShortcutArgs = z.tuple([
  z
    .string()
    .max(40)
    .refine(isValidAccelerator, { error: 'raccourci invalide (ex. Ctrl+Shift+F9)' })
    .nullable()
])

export const setLanguageArgs = z.tuple([z.enum(LANGUAGES)])
