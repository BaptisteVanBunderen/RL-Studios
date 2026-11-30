import { realpath, stat } from 'node:fs/promises'
import { join, sep } from 'node:path'

export interface ResolvedFile {
  path: string
  isFile: boolean
  size: number
}

export async function resolveInside(
  root: string,
  relative: string | readonly string[]
): Promise<ResolvedFile | null> {
  const segments = (typeof relative === 'string' ? relative.split(/[\\/]/) : relative).filter(
    (s) => s !== '' && s !== '.'
  )
  if (segments.some((s) => s === '..' || s.includes('\0'))) return null

  try {
    const realRoot = await realpath(root)
    const real = await realpath(join(realRoot, ...segments))
    if (real !== realRoot && !real.startsWith(realRoot + sep)) return null
    const info = await stat(real)
    return { path: real, isFile: info.isFile(), size: info.size }
  } catch {
    return null
  }
}
