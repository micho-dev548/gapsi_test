package domain

// Page es una página de resultados con cursor opaco (INV-6).
// NextCursor es nil en la última página.
type Page[T any] struct {
	Items      []T
	NextCursor *string
}
