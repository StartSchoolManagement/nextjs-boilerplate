const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

/**
 * Short relative time: "now", "5m", "3h", "2d", then "Dec 7" (with the year
 * when it differs). Uses UTC so the output never depends on a locale or zone.
 * Call it on the server only; the result is plain text in the HTML.
 */
export function formatRelativeTime(iso: string, now: number = Date.now()): string {
  const date = new Date(iso)
  const seconds = Math.max(0, Math.floor((now - date.getTime()) / 1000))

  if (seconds < 60) return 'now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d`

  const label = `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`
  const year = date.getUTCFullYear()
  return year === new Date(now).getUTCFullYear() ? label : `${label}, ${year}`
}
