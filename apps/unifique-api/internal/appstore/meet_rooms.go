package appstore

import (
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
)

// Room é uma sala do UW Meet com controle de acesso por e-mail: o dono
// (quem criou) e a lista de e-mails convidados. Somente o dono ou um
// convidado consegue entrar na sala.
type Room struct {
	ID         string    `json:"id"`
	OwnerEmail string    `json:"ownerEmail"`
	Invited    []string  `json:"invited"`
	CreatedAt  time.Time `json:"createdAt"`
}

// CanAccess indica se o e-mail é o dono da sala ou um convidado.
func (r Room) CanAccess(email string) bool {
	if r.OwnerEmail == email {
		return true
	}
	for _, e := range r.Invited {
		if e == email {
			return true
		}
	}
	return false
}

// IsOwner indica se o e-mail é o dono (anfitrião) da sala.
func (r Room) IsOwner(email string) bool { return r.OwnerEmail == email }

// CreateRoom cria uma sala com o ID informado e dono = e-mail da sessão.
func CreateRoom(id, ownerEmail string) (Room, error) {
	if !ready() {
		return Room{}, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var r Room
	err := pool.QueryRow(ctx, `INSERT INTO meet_rooms (id, owner_email) VALUES ($1,$2)
		RETURNING id, owner_email, invited, created_at`, id, ownerEmail).
		Scan(&r.ID, &r.OwnerEmail, &r.Invited, &r.CreatedAt)
	return r, err
}

// GetRoom retorna a sala pelo ID (ErrNotFound se não existir).
func GetRoom(id string) (Room, error) {
	if !ready() {
		return Room{}, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var r Room
	err := pool.QueryRow(ctx, `SELECT id, owner_email, invited, created_at FROM meet_rooms WHERE id=$1`, id).
		Scan(&r.ID, &r.OwnerEmail, &r.Invited, &r.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return Room{}, ErrNotFound
	}
	if err != nil {
		return Room{}, err
	}
	if r.Invited == nil {
		r.Invited = []string{}
	}
	return r, nil
}

// AddRoomInvites acrescenta e-mails à lista de convidados da sala. Só o dono
// pode convidar (o WHERE garante owner_email); retorna ErrNotFound se a sala
// não existe ou o e-mail não é o dono.
func AddRoomInvites(id, ownerEmail string, emails []string) (Room, error) {
	if !ready() {
		return Room{}, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var r Room
	err := pool.QueryRow(ctx, `UPDATE meet_rooms
		SET invited = (SELECT array_agg(DISTINCT x) FROM unnest(invited || $2::text[]) AS x)
		WHERE id = $1 AND owner_email = $3
		RETURNING id, owner_email, invited, created_at`, id, emails, ownerEmail).
		Scan(&r.ID, &r.OwnerEmail, &r.Invited, &r.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return Room{}, ErrNotFound
	}
	if err != nil {
		return Room{}, err
	}
	if r.Invited == nil {
		r.Invited = []string{}
	}
	return r, nil
}