import type { Manifest } from './manifest'

export interface LoadedPack {
  id: string
  dir: string
  manifest: Manifest
  warnings: string[]
}

export interface InvalidPack {
  id: string
  dir: string
  errors: string[]
}

export interface PackScan {
  packs: LoadedPack[]
  invalid: InvalidPack[]
}

const MODULE_KEY = /^([a-z0-9-]+)\/([a-z0-9-]+)$/

export function moduleKey(packId: string, moduleId: string): string {
  return `${packId}/${moduleId}`
}

export function parseModuleKey(key: string): { packId: string; moduleId: string } | null {
  const match = MODULE_KEY.exec(key)
  return match ? { packId: match[1], moduleId: match[2] } : null
}

export function isModuleKey(key: string): boolean {
  return MODULE_KEY.test(key)
}
