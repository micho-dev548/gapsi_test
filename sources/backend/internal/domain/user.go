package domain

import "time"

// User es el usuario autenticado; ID = sub del ID token de Google (AD-10).
type User struct {
	ID           string
	Nombre       string
	Email        string
	Foto         string
	CreadoEn     time.Time
	UltimoAcceso time.Time
}
