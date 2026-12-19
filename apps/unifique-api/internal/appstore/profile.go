package appstore

import (
	"errors"
	"time"
)

type Profile struct {
	Email         string    `json:"email"`
	DisplayName   string    `json:"displayName"`
	StatusMessage string    `json:"statusMessage"`
	AvatarColor   string    `json:"avatarColor"`
	AvatarData    []byte    `json:"-"`
	AvatarMIME    string    `json:"-"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

func GetProfile(email string) (Profile, error) {
	if !ready() {
		return Profile{}, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var profile Profile
	err := pool.QueryRow(ctx, `SELECT owner_email,display_name,status_message,avatar_color,avatar_data,avatar_mime,updated_at
		FROM uw_profiles WHERE owner_email=$1`, email).Scan(&profile.Email, &profile.DisplayName, &profile.StatusMessage, &profile.AvatarColor, &profile.AvatarData, &profile.AvatarMIME, &profile.UpdatedAt)
	return profile, err
}

func SaveProfile(email, displayName, statusMessage, avatarColor string, avatar []byte, mime string, clearAvatar bool) (Profile, error) {
	if !ready() {
		return Profile{}, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var profile Profile
	err := pool.QueryRow(ctx, `INSERT INTO uw_profiles(owner_email,display_name,status_message,avatar_color,avatar_data,avatar_mime)
		VALUES($1,$2,$3,$4,$5,$6)
		ON CONFLICT(owner_email) DO UPDATE SET
		 display_name=EXCLUDED.display_name,
		 status_message=EXCLUDED.status_message,
		 avatar_color=EXCLUDED.avatar_color,
		 avatar_data=CASE WHEN $7 THEN NULL WHEN $5::bytea IS NOT NULL THEN $5 ELSE uw_profiles.avatar_data END,
		 avatar_mime=CASE WHEN $7 THEN '' WHEN $5::bytea IS NOT NULL THEN $6 ELSE uw_profiles.avatar_mime END,
		 updated_at=now()
		RETURNING owner_email,display_name,status_message,avatar_color,avatar_data,avatar_mime,updated_at`, email, displayName, statusMessage, avatarColor, avatar, mime, clearAvatar).
		Scan(&profile.Email, &profile.DisplayName, &profile.StatusMessage, &profile.AvatarColor, &profile.AvatarData, &profile.AvatarMIME, &profile.UpdatedAt)
	return profile, err
}
