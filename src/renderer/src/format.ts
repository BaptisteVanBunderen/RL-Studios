export function formatStreak(streak: number): string {
  if (streak > 0) return `+${streak}`
  if (streak < 0) return `−${Math.abs(streak)}`
  return '0'
}
