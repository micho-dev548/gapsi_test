package firestore

import (
	"encoding/base64"

	"github.com/gapsi-test/backend/internal/domain"
)

// encodeCursor arma el cursor opaco: base64url (sin relleno) del id del último documento (AD-4).
func encodeCursor(id string) string {
	return base64.RawURLEncoding.EncodeToString([]byte(id))
}

// decodeCursor devuelve el id del documento o domain.ErrInvalidCursor si no es legible.
func decodeCursor(cursor string) (string, error) {
	raw, err := base64.RawURLEncoding.DecodeString(cursor)
	if err != nil {
		return "", domain.ErrInvalidCursor
	}
	id := string(raw)
	if !validDocID(id) {
		return "", domain.ErrInvalidCursor
	}
	return id, nil
}
