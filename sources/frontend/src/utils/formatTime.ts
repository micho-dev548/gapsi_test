const pad = (n: number) => String(n).padStart(2, '0')

// ISO 8601 (creadoEn) → hh:mm en 24 h y hora local, p. ej. 18:30.
export function formatTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}
