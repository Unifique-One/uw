package appstore

import (
	"errors"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type RoomMessage struct {
	ID          string    `json:"id"`
	SenderEmail string    `json:"senderEmail"`
	SenderName  string    `json:"senderName"`
	Text        string    `json:"text"`
	Reply       string    `json:"reply,omitempty"`
	CreatedAt   time.Time `json:"createdAt"`
}

func ListRoomMessages(roomID string, limit int) ([]RoomMessage, error) {
	if !ready() {
		return nil, errors.New("store indisponível")
	}
	if limit < 1 || limit > 500 {
		limit = 200
	}
	ctx, cancel := ctxTO()
	defer cancel()
	rows, err := pool.Query(ctx, `SELECT id,sender_email,sender_name,body,COALESCE(reply_to::text,''),created_at FROM meet_room_messages WHERE room_id=$1 ORDER BY created_at DESC LIMIT $2`, roomID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []RoomMessage{}
	for rows.Next() {
		var m RoomMessage
		if err := rows.Scan(&m.ID, &m.SenderEmail, &m.SenderName, &m.Text, &m.Reply, &m.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	for i, j := 0, len(out)-1; i < j; i, j = i+1, j-1 {
		out[i], out[j] = out[j], out[i]
	}
	return out, rows.Err()
}

func SaveRoomMessage(roomID, email, name, body, reply, id string) (RoomMessage, error) {
	if !ready() {
		return RoomMessage{}, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var m RoomMessage
	err := pool.QueryRow(ctx, `INSERT INTO meet_room_messages(id,room_id,sender_email,sender_name,body,reply_to) VALUES(NULLIF($6,'')::uuid,$1,$2,$3,$4,NULLIF($5,'')::uuid) ON CONFLICT(id) DO UPDATE SET id=EXCLUDED.id RETURNING id,sender_email,sender_name,body,COALESCE(reply_to::text,''),created_at`, roomID, email, name, body, reply, id).Scan(&m.ID, &m.SenderEmail, &m.SenderName, &m.Text, &m.Reply, &m.CreatedAt)
	return m, err
}

// Room é uma sala do UW Meet com controle de acesso por e-mail: o dono
// (quem criou) e a lista de e-mails convidados. Somente o dono ou um
// convidado consegue entrar na sala.
type Room struct {
	ID           string    `json:"id"`
	OwnerEmail   string    `json:"ownerEmail"`
	Invited      []string  `json:"invited"`
	Name         string    `json:"name"`
	Permanent    bool      `json:"permanent"`
	AccessDomain string    `json:"accessDomain,omitempty"`
	CreatedAt    time.Time `json:"createdAt"`
}

// CanAccess indica se o e-mail é o dono da sala ou um convidado.
func (r Room) CanAccess(email string) bool {
	email = strings.ToLower(strings.TrimSpace(email))
	if r.Permanent {
		return strings.HasSuffix(email, "@"+strings.ToLower(r.AccessDomain))
	}
	if strings.EqualFold(r.OwnerEmail, email) {
		return true
	}
	for _, e := range r.Invited {
		if strings.EqualFold(e, email) {
			return true
		}
	}
	return false
}

// SeedPermanentMeetRooms mantém as quatro salas corporativas com IDs estáveis.
func SeedPermanentMeetRooms() error {
	if !ready() {
		return errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	for _, room := range []struct{ id, name string }{
		{"datacenter", "Datacenter"}, {"privado", "Privado"},
		{"especialista", "Especialista"}, {"sala-de-guerra", "Sala de Guerra"},
	} {
		if _, err := pool.Exec(ctx, `INSERT INTO meet_rooms (id, owner_email, room_name, permanent, access_domain)
			VALUES ($1, 'meet@unifique.cloud', $2, true, 'redeunique.com.br')
			ON CONFLICT (id) DO UPDATE SET room_name=EXCLUDED.room_name, permanent=true, access_domain=EXCLUDED.access_domain`, room.id, room.name); err != nil {
			return err
		}
	}
	return nil
}

func CreatePermanentRoom(id, name, ownerEmail string) (Room, error) {
	if !ready() {
		return Room{}, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var room Room
	err := pool.QueryRow(ctx, `INSERT INTO meet_rooms(id, owner_email, room_name, permanent, access_domain)
		VALUES($1,$2,$3,true,'redeunique.com.br') RETURNING id,owner_email,invited,room_name,permanent,access_domain,created_at`, id, ownerEmail, strings.TrimSpace(name)).
		Scan(&room.ID, &room.OwnerEmail, &room.Invited, &room.Name, &room.Permanent, &room.AccessDomain, &room.CreatedAt)
	return room, err
}

func ListMeetRooms(email string) ([]Room, error) {
	if !ready() {
		return nil, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	rows, err := pool.Query(ctx, `SELECT id, owner_email, invited, room_name, permanent, access_domain, created_at
		FROM meet_rooms WHERE permanent=true OR owner_email=$1 OR $1=ANY(invited)
		ORDER BY permanent DESC, room_name, created_at DESC`, email)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Room{}
	for rows.Next() {
		var r Room
		if err := rows.Scan(&r.ID, &r.OwnerEmail, &r.Invited, &r.Name, &r.Permanent, &r.AccessDomain, &r.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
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
	err := pool.QueryRow(ctx, `INSERT INTO meet_rooms (id, owner_email, room_name) VALUES ($1,$2,$3)
		RETURNING id, owner_email, invited, room_name, permanent, access_domain, created_at`, id, ownerEmail, id).
		Scan(&r.ID, &r.OwnerEmail, &r.Invited, &r.Name, &r.Permanent, &r.AccessDomain, &r.CreatedAt)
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
	err := pool.QueryRow(ctx, `SELECT id, owner_email, invited, room_name, permanent, access_domain, created_at FROM meet_rooms WHERE id=$1`, id).
		Scan(&r.ID, &r.OwnerEmail, &r.Invited, &r.Name, &r.Permanent, &r.AccessDomain, &r.CreatedAt)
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
		WHERE id = $1 AND owner_email = $3 AND permanent=false
		RETURNING id, owner_email, invited, room_name, permanent, access_domain, created_at`, id, emails, ownerEmail).
		Scan(&r.ID, &r.OwnerEmail, &r.Invited, &r.Name, &r.Permanent, &r.AccessDomain, &r.CreatedAt)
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
