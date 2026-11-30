import { z } from 'zod'
import { isValidAccelerator } from './accelerator'
import { LANGUAGES, type Language } from '../language'
import { positionSchema, type Position } from '../packs/manifest'
import { isModuleKey } from '../packs/packs'

export const DEFAULT_OVERLAY_PORT = 49200
export const DEFAULT_GAME_PORT = 49124

export const DEFAULT_SHORTCUT = 'Ctrl+Shift+F9'

export const MIN_SCALE = 0.25
export const MAX_SCALE = 4

export interface ModuleConfig {
  enabled: boolean
  position?: Position
  scale?: number
  settings?: Record<string, unknown>
}

export interface AppConfig {
  version: number
  overlayPort: number
  gameWebPort: number
  localPlayerId: string | null
  gameDir: string | null
  language: Language | null
  displayId: number | null
  shortcut: string | null
  modules: Record<string, ModuleConfig>
}

const port = (fallback: number): z.ZodCatch<z.ZodNumber> =>
  z.number().int().min(1024).max(65535).catch(fallback)

const baseSchema = z.object({
  version: z.number().int().catch(1),
  overlayPort: port(DEFAULT_OVERLAY_PORT),
  gameWebPort: port(DEFAULT_GAME_PORT),
  localPlayerId: z.string().min(1).nullable().catch(null),
  gameDir: z.string().min(1).max(1024).nullable().catch(null),
  language: z.enum(LANGUAGES).nullable().catch(null),
  displayId: z.number().int().nullable().catch(null),
  shortcut: z.string().refine(isValidAccelerator).nullable().catch(DEFAULT_SHORTCUT)
})

const moduleSchema = z.looseObject({
  enabled: z.boolean().catch(false),
  position: positionSchema.optional().catch(undefined),
  scale: z.number().min(MIN_SCALE).max(MAX_SCALE).optional().catch(undefined),
  settings: z.record(z.string(), z.unknown()).optional().catch(undefined)
})

export function defaultConfig(): AppConfig {
  return {
    version: 1,
    overlayPort: DEFAULT_OVERLAY_PORT,
    gameWebPort: DEFAULT_GAME_PORT,
    localPlayerId: null,
    gameDir: null,
    language: null,
    displayId: null,
    shortcut: DEFAULT_SHORTCUT,
    modules: {}
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseConfig(raw: unknown): AppConfig {
  const input = isRecord(raw) ? raw : {}
  const base = baseSchema.parse(input)

  const modules: Record<string, ModuleConfig> = {}
  if (isRecord(input.modules)) {
    for (const [key, value] of Object.entries(input.modules)) {
      if (!isModuleKey(key)) continue
      modules[key] = moduleSchema.parse(isRecord(value) ? value : {})
    }
  }

  const extras = Object.fromEntries(Object.entries(input).filter(([k]) => !(k in base)))
  return { ...extras, ...base, modules }
}
