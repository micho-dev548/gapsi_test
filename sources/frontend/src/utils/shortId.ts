// Primeros 6 caracteres del id; el completo va en el title (FR-012).
export function shortId(id: string): string {
  return id.slice(0, 6)
}
