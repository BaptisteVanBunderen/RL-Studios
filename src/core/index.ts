export { parseCaptureText } from './stats/frames'
export type { RawFrame } from './stats/frames'
export { normalize } from './stats/normalize'
export { createCrossbarDedupe } from './stats/dedupe'
export type * from './stats/events'
export type * from './stats/match'
export { MatchTracker } from './stats/MatchTracker'
export type { TrackerOptions, TrackerUpdate } from './stats/MatchTracker'
export { SessionStore, EXCLUDED_PLAYLIST_IDS, emptySession } from './stats/session'
export type { SessionState, SessionStats, LastResult } from './stats/session'
export { StatsPipeline } from './stats/pipeline'
export type { PipelineHandlers } from './stats/pipeline'
export {
  PROTOCOL_VERSION,
  TOPIC_NAMES,
  STATE_TOPICS,
  isOverlayEvent,
  isTopicName
} from './overlay/protocol'
export type {
  ConnectionStatus,
  OverlayEvent,
  OverlayMessage,
  PublishableTopic,
  TopicName,
  TopicPayloads
} from './overlay/protocol'
export { Emitter } from './emitter'
export {
  ANCHORS,
  ID_PATTERN,
  MANIFEST_TOPICS,
  MODULE_CATEGORIES,
  isSafeRelativePath,
  manifestSchema,
  parseManifest,
  positionSchema,
  settingDefaults
} from './packs/manifest'
export type {
  Anchor,
  Manifest,
  ManifestResult,
  ManifestTopic,
  ModuleCategory,
  ModuleManifest,
  Position,
  SettingDefinition
} from './packs/manifest'
export { isModuleKey, moduleKey, parseModuleKey } from './packs/packs'
export type { InvalidPack, LoadedPack, PackScan } from './packs/packs'
export {
  DEFAULT_GAME_PORT,
  DEFAULT_OVERLAY_PORT,
  DEFAULT_SHORTCUT,
  MAX_SCALE,
  MIN_SCALE,
  defaultConfig,
  parseConfig
} from './app/config'
export {
  DEFAULT_PACKET_SEND_RATE,
  MAX_PACKET_SEND_RATE,
  STATS_API_SECTION,
  applyStatsApiIni,
  deriveConnectionStatus,
  isValidPacketSendRate,
  launcherFromPath,
  parseStatsApiIni
} from './stats/gameSetup'
export type {
  GameInstall,
  GameLauncher,
  GameSetupInfo,
  StatsApiChange,
  StatsApiIni,
  StatsApiSettings
} from './stats/gameSetup'
export { buildCommandMessage } from './stats/commands'
export type { GameCommand } from './stats/commands'
export { resolveSettings, validateSettingValue } from './packs/settings'
export type { SettingCheck, SettingValue } from './packs/settings'
export { parseInlines, parseMarkdown } from './markdown'
export type { Block, Inline } from './markdown'
export { DEFAULT_LANGUAGE, LANGUAGES, detectLanguage, isLanguage, pick } from './language'
export type { Language } from './language'
export { SNAP_DISTANCE, moveRect, scaleFromDrag } from './overlay/editing'
export { acceleratorFromKey, isValidAccelerator } from './app/accelerator'
export type { KeyInput } from './app/accelerator'
export { diffKeys, offsetFromPosition, placeInArea, scaledSize } from './overlay/placement'
export type { Rect, Size } from './overlay/placement'
export type { AppConfig, ModuleConfig } from './app/config'
export {
  IPC_EVENTS,
  IPC_INVOKE,
  adjustSessionArgs,
  configureStatsApiArgs,
  setGameDirArgs,
  setDisplayArgs,
  setLanguageArgs,
  setGameHudArgs,
  setOverlaysVisibleArgs,
  setShortcutArgs,
  setModuleEnabledArgs,
  setModulePlacementArgs,
  setModuleSettingArgs,
  setPackEnabledArgs,
  toPacksSnapshot
} from './app/ipc'
export type {
  AppState,
  DisplayInfo,
  DisplayState,
  EventMap,
  InvalidPackSummary,
  InvokeMap,
  ModulePlacementChange,
  ModuleSummary,
  OverlaySettings,
  PackSummary,
  PacksSnapshot,
  RlStudioApi,
  SessionAdjustment,
  Unsubscribe
} from './app/ipc'
