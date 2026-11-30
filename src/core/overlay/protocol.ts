import type { ClockEvent, GameEvent, ReplayCreatedEvent, UpdateEvent } from '../stats/events'
import type { MatchState } from '../stats/match'
import type { SessionState } from '../stats/session'

export const PROTOCOL_VERSION = 1

export type ConnectionStatus = 'game-closed' | 'api-disabled' | 'connected'

export type OverlayEvent = Exclude<GameEvent, UpdateEvent | ClockEvent | ReplayCreatedEvent>

export function isOverlayEvent(event: GameEvent): event is OverlayEvent {
  return event.type !== 'update' && event.type !== 'clock' && event.type !== 'replayCreated'
}

export interface TopicPayloads {
  settings: Record<string, unknown>
  session: SessionState
  match: MatchState | null
  event: OverlayEvent
  connection: { status: ConnectionStatus }
}

export type TopicName = keyof TopicPayloads

export const TOPIC_NAMES: readonly TopicName[] = [
  'settings',
  'session',
  'match',
  'event',
  'connection'
]

export const STATE_TOPICS: readonly TopicName[] = ['session', 'match', 'connection']

export type PublishableTopic = Exclude<TopicName, 'settings'>

export interface OverlayMessage<T extends TopicName = TopicName> {
  v: typeof PROTOCOL_VERSION
  type: T
  payload: TopicPayloads[T]
}

export function isTopicName(value: string): value is TopicName {
  return (TOPIC_NAMES as readonly string[]).includes(value)
}
