export const LANGUAGES = ['fr', 'en'] as const
export type Language = (typeof LANGUAGES)[number]

export const DEFAULT_LANGUAGE: Language = 'fr'

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value)
}

export function pick(language: Language, fr: string, en: string): string {
  return language === 'en' ? en : fr
}

export function detectLanguage(locale: string | null | undefined): Language {
  return /^fr([-_]|$)/i.test(locale ?? '') ? 'fr' : 'en'
}
