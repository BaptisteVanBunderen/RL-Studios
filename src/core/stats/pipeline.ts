import { createCrossbarDedupe } from './dedupe'
import { MatchTracker, type TrackerOptions } from './MatchTracker'
import type { MatchState } from './match'
import { normalize } from './normalize'
import { isOverlayEvent, type OverlayEvent } from '../overlay/protocol'
import type { Language } from '../language'
import type { SessionAdjustment } from '../app/ipc'
import { SessionStore, type SessionState } from './session'

export interface PipelineHandlers {
  onMatch?: (match: MatchState | null) => void
  onSession?: (session: SessionState) => void
  onEvent?: (event: OverlayEvent) => void
}

export class StatsPipeline {
  readonly tracker: MatchTracker
  readonly store = new SessionStore()
  private readonly dedupe = createCrossbarDedupe()

  constructor(
    private readonly handlers: PipelineHandlers = {},
    trackerOptions: TrackerOptions = {}
  ) {
    this.tracker = new MatchTracker(trackerOptions)
  }

  get match(): MatchState | null {
    return this.tracker.match
  }

  get session(): SessionState {
    return this.store.state
  }

  feed(raw: string): void {
    const parsed = normalize(raw)
    const event = parsed && this.dedupe(parsed)
    if (!event) return

    const { matchChanged, result, statsDelta } = this.tracker.handle(event)

    if (matchChanged) this.handlers.onMatch?.(this.tracker.match)
    let sessionChanged = result !== null && this.store.add(result)
    if (statsDelta && this.store.addStats(statsDelta.delta, statsDelta.playlistId)) {
      sessionChanged = true
    }
    if (sessionChanged) this.handlers.onSession?.(this.store.state)
    if (isOverlayEvent(event) && !this.tracker.inHistoryReplay) this.handlers.onEvent?.(event)
  }

  adjustSession(values: SessionAdjustment, language?: Language): void {
    if (this.store.adjust(values, language)) this.handlers.onSession?.(this.store.state)
  }

  resetSession(): void {
    this.store.reset()
    this.handlers.onSession?.(this.store.state)
  }
}
