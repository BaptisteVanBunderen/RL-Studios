import { pick, type Language } from '../language'
import type { MatchResult, MatchStats } from './match'

export interface LastResult {
  won: boolean
  playlistId: number | null
}

export interface SessionState {
  wins: number
  losses: number
  streak: number
  bestStreak: number
  lastResult: LastResult | null
  stats: SessionStats
}

export type SessionStats = MatchStats

function emptyStats(): SessionStats {
  return { goals: 0, assists: 0, saves: 0, shots: 0, demos: 0, demosTaken: 0 }
}

export const EXCLUDED_PLAYLIST_IDS: readonly number[] = [9]

export function emptySession(): SessionState {
  return {
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    lastResult: null,
    stats: emptyStats()
  }
}

export class SessionStore {
  private session: SessionState = emptySession()
  private readonly counted = new Set<string>()

  get state(): SessionState {
    return {
      ...this.session,
      lastResult: this.session.lastResult && { ...this.session.lastResult },
      stats: { ...this.session.stats }
    }
  }

  add(result: MatchResult): boolean {
    if (result.playlistId !== null && EXCLUDED_PLAYLIST_IDS.includes(result.playlistId))
      return false

    if (result.matchGuid !== '') {
      if (this.counted.has(result.matchGuid)) return false
      this.counted.add(result.matchGuid)
    }

    const s = this.session
    if (result.won) {
      s.wins++
      s.streak = s.streak > 0 ? s.streak + 1 : 1
      s.bestStreak = Math.max(s.bestStreak, s.streak)
    } else {
      s.losses++
      s.streak = s.streak < 0 ? s.streak - 1 : -1
    }
    s.lastResult = { won: result.won, playlistId: result.playlistId }
    return true
  }

  addStats(delta: SessionStats, playlistId: number | null): boolean {
    if (playlistId !== null && EXCLUDED_PLAYLIST_IDS.includes(playlistId)) return false
    let changed = false
    for (const key of Object.keys(delta) as (keyof SessionStats)[]) {
      if (delta[key] > 0) {
        this.session.stats[key] += delta[key]
        changed = true
      }
    }
    return changed
  }

  reset(): void {
    this.session = emptySession()
  }

  adjust(
    values: { wins?: number; losses?: number; streak?: number },
    language: Language = 'fr'
  ): boolean {
    const { wins, losses, streak } = values
    if (wins !== undefined && !isCount(wins))
      throw new Error(
        pick(
          language,
          'Victoires : entier de 0 à 9999 attendu',
          'Wins: integer from 0 to 9999 expected'
        )
      )
    if (losses !== undefined && !isCount(losses)) {
      throw new Error(
        pick(
          language,
          'Défaites : entier de 0 à 9999 attendu',
          'Losses: integer from 0 to 9999 expected'
        )
      )
    }
    if (streak !== undefined && !(Number.isInteger(streak) && Math.abs(streak) <= MAX_COUNT)) {
      throw new Error(
        pick(
          language,
          'Série : entier de -9999 à 9999 attendu',
          'Streak: integer from -9999 to 9999 expected'
        )
      )
    }

    const before = JSON.stringify(this.session)
    const s = this.session
    if (wins !== undefined) s.wins = wins
    if (losses !== undefined) s.losses = losses
    if (streak !== undefined) {
      s.streak = streak
      s.bestStreak = Math.max(s.bestStreak, streak)
    }
    return JSON.stringify(s) !== before
  }
}

const MAX_COUNT = 9999

function isCount(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= MAX_COUNT
}
