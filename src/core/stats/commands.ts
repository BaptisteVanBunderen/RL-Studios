export type GameCommand =
  | { command: 'SetHUDVisibility'; data: { bVisible: boolean } }
  | { command: 'SetMatchPaused'; data: { bPaused: boolean } }

export function buildCommandMessage(command: GameCommand): string {
  return JSON.stringify({ Command: command.command, Data: command.data })
}
