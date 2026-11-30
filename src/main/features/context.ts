import type { Language } from '@core/index'
import type { ConfigStore } from '../config/ConfigStore'

export interface ServiceContext {
  readonly config: ConfigStore
  language(): Language
  tr(fr: string, en: string): string
}
