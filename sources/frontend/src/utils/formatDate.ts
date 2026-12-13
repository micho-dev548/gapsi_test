// Meses fijos en español: Intl varía según el motor ("sept", puntos), esto no.
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const pad = (n: number) => String(n).padStart(2, '0')

// ISO 8601 (creadoEn) → dd-mmm-yy en hora local, p. ej. 12-dic-26.
export function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${pad(date.getDate())}-${MESES[date.getMonth()]}-${pad(date.getFullYear() % 100)}`
}
