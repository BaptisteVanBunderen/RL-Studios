import {
  Emitter,
  MAX_SCALE,
  MIN_SCALE,
  parseModuleKey,
  positionSchema,
  resolveSettings,
  toPacksSnapshot,
  validateSettingValue,
  type ModuleManifest,
  type PacksSnapshot,
  type Position,
  type SettingValue,
  type Unsubscribe
} from '@core/index'
import type { OverlayServer } from '@server/index'
import type { PackLoader } from '../packs/PackLoader'
import type { ServiceContext } from './context'

export class ModuleService {
  private readonly changes = new Emitter<PacksSnapshot>()

  constructor(
    private readonly ctx: ServiceContext,
    private readonly packs: PackLoader,
    private readonly server: OverlayServer
  ) {}

  snapshot(): PacksSnapshot {
    return toPacksSnapshot(this.packs.result, this.ctx.config.config)
  }

  publish(): PacksSnapshot {
    const snapshot = this.snapshot()
    this.changes.emit(snapshot)
    return snapshot
  }

  onChange(listener: (packs: PacksSnapshot) => void): Unsubscribe {
    return this.changes.on(listener)
  }

  async reload(): Promise<PacksSnapshot> {
    await this.packs.scan()
    return this.publish()
  }

  async setEnabled(key: string, enabled: boolean): Promise<PacksSnapshot> {
    const { config, tr } = this.ctx
    const parsed = parseModuleKey(key)
    if (!parsed)
      throw new Error(
        tr(`Identifiant de module invalide : ${key}`, `Invalid module identifier: ${key}`)
      )

    const exists = this.packs
      .getPack(parsed.packId)
      ?.manifest.modules.some((m) => m.id === parsed.moduleId)
    if (enabled && !exists)
      throw new Error(tr(`Module introuvable : ${key}`, `Module not found: ${key}`))

    if (enabled || config.config.modules[key]) {
      await config.update((c) => {
        c.modules[key] = { ...c.modules[key], enabled }
      })
    }
    return this.publish()
  }

  async setPackEnabled(packId: string, enabled: boolean): Promise<PacksSnapshot> {
    const { config, tr } = this.ctx
    const pack = this.packs.getPack(packId)
    if (!pack) throw new Error(tr(`Pack introuvable : ${packId}`, `Pack not found: ${packId}`))

    const keys = pack.manifest.modules.map((m) => `${packId}/${m.id}`)
    await config.update((c) => {
      for (const key of keys) {
        if (enabled || c.modules[key]) c.modules[key] = { ...c.modules[key], enabled }
      }
    })
    return this.publish()
  }

  async setPlacement(
    key: string,
    placement: { position?: Position | null; scale?: number | null }
  ): Promise<PacksSnapshot> {
    const { config, tr } = this.ctx
    if (!this.findModule(key))
      throw new Error(tr(`Module introuvable : ${key}`, `Module not found: ${key}`))

    const { position, scale } = placement
    if (position && !positionSchema.safeParse(position).success) {
      throw new Error(
        tr(
          'Position invalide (ancre connue, décalages numériques attendus)',
          'Invalid position (known anchor and numeric offsets expected)'
        )
      )
    }
    if (
      typeof scale === 'number' &&
      !(Number.isFinite(scale) && scale >= MIN_SCALE && scale <= MAX_SCALE)
    ) {
      throw new Error(
        tr(
          `Échelle invalide : entre ${MIN_SCALE} et ${MAX_SCALE} attendu`,
          `Invalid scale: between ${MIN_SCALE} and ${MAX_SCALE} expected`
        )
      )
    }

    await config.update((c) => {
      const module = { ...c.modules[key], enabled: c.modules[key]?.enabled ?? false }
      if (position === null) delete module.position
      else if (position) module.position = { anchor: position.anchor, x: position.x, y: position.y }
      if (scale === null) delete module.scale
      else if (typeof scale === 'number') module.scale = scale
      c.modules[key] = module
    })
    return this.publish()
  }

  async setSetting(key: string, settingKey: string, value: SettingValue): Promise<PacksSnapshot> {
    const { config, tr, language } = this.ctx
    const module = this.findModule(key)
    if (!module) throw new Error(tr(`Module introuvable : ${key}`, `Module not found: ${key}`))

    const def = module.settings.find((s) => s.key === settingKey)
    if (!def)
      throw new Error(
        tr(`Réglage inconnu : ${key} › ${settingKey}`, `Unknown setting: ${key} › ${settingKey}`)
      )
    const check = validateSettingValue(def, value, language())
    if (!check.ok)
      throw new Error(
        tr(
          `Valeur refusée pour « ${def.label} » : ${check.error}`,
          `Value rejected for "${def.label}": ${check.error}`
        )
      )

    await config.update((c) => {
      const current = c.modules[key]
      c.modules[key] = {
        ...current,
        enabled: current?.enabled ?? false,
        settings: { ...current?.settings, [settingKey]: check.value }
      }
    })
    this.server.publishSettings(key, resolveSettings(module, config.config.modules[key]?.settings))
    return this.publish()
  }

  private findModule(key: string): ModuleManifest | undefined {
    const parsed = parseModuleKey(key)
    return parsed
      ? this.packs.getPack(parsed.packId)?.manifest.modules.find((m) => m.id === parsed.moduleId)
      : undefined
  }
}
