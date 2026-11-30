import { copyFileSync, readFileSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { Emitter, defaultConfig, parseConfig, type AppConfig, type Unsubscribe } from '@core/index'

export class ConfigStore {
  private current: AppConfig = defaultConfig()
  private writing: Promise<void> = Promise.resolve()
  private readonly changes = new Emitter<AppConfig>()

  constructor(private readonly file: string) {}

  get config(): Readonly<AppConfig> {
    return this.current
  }

  get path(): string {
    return this.file
  }

  load(): { recovered: boolean } {
    let text: string
    try {
      text = readFileSync(this.file, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.error(`ConfigStore : lecture impossible de ${this.file}`, error)
      }
      this.current = defaultConfig()
      return { recovered: false }
    }

    try {
      this.current = parseConfig(JSON.parse(text.replace(/^\uFEFF/, '')))
      return { recovered: false }
    } catch (error) {
      console.error(`ConfigStore : ${this.file} illisible, valeurs par défaut utilisées`, error)
      try {
        copyFileSync(this.file, `${this.file}.bak`)
      } catch {}
      this.current = defaultConfig()
      return { recovered: true }
    }
  }

  update(change: (config: AppConfig) => AppConfig | void): Promise<void> {
    const next = structuredClone(this.current)
    this.current = change(next) ?? next
    this.changes.emit(this.current)
    return this.save()
  }

  onChange(listener: (config: AppConfig) => void): Unsubscribe {
    return this.changes.on(listener)
  }

  flush(): Promise<void> {
    return this.writing
  }

  private save(): Promise<void> {
    const json = JSON.stringify(this.current, null, 2) + '\n'
    this.writing = this.writing.then(async () => {
      try {
        await mkdir(dirname(this.file), { recursive: true })
        const temp = `${this.file}.tmp`
        await writeFile(temp, json, 'utf8')
        await rename(temp, this.file)
      } catch (error) {
        console.error(`ConfigStore : écriture impossible de ${this.file}`, error)
      }
    })
    return this.writing
  }
}
