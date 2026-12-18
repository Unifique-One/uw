package appstore

import (
	"errors"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type Contact struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Phone     string    `json:"phone"`
	Company   string    `json:"company"`
	Notes     string    `json:"notes"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

func ListContacts(owner string) ([]Contact, error) {
	if !ready() {
		return nil, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	rows, err := pool.Query(ctx, `SELECT id::text,name,email,phone,company,notes,created_at,updated_at FROM uw_contacts WHERE owner_email=$1 ORDER BY lower(name),created_at DESC`, owner)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Contact{}
	for rows.Next() {
		var c Contact
		if err := rows.Scan(&c.ID, &c.Name, &c.Email, &c.Phone, &c.Company, &c.Notes, &c.CreatedAt, &c.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

func SaveContact(owner, id, name, email, phone, company, notes string) (Contact, error) {
	if !ready() {
		return Contact{}, errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	var c Contact
	if id == "" {
		err := pool.QueryRow(ctx, `INSERT INTO uw_contacts(owner_email,name,email,phone,company,notes) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING id::text,name,email,phone,company,notes,created_at,updated_at`, owner, strings.TrimSpace(name), strings.ToLower(strings.TrimSpace(email)), strings.TrimSpace(phone), strings.TrimSpace(company), strings.TrimSpace(notes)).Scan(&c.ID, &c.Name, &c.Email, &c.Phone, &c.Company, &c.Notes, &c.CreatedAt, &c.UpdatedAt)
		return c, err
	}
	err := pool.QueryRow(ctx, `UPDATE uw_contacts SET name=$1,email=$2,phone=$3,company=$4,notes=$5,updated_at=now() WHERE owner_email=$6 AND id=$7::uuid RETURNING id::text,name,email,phone,company,notes,created_at,updated_at`, strings.TrimSpace(name), strings.ToLower(strings.TrimSpace(email)), strings.TrimSpace(phone), strings.TrimSpace(company), strings.TrimSpace(notes), owner, id).Scan(&c.ID, &c.Name, &c.Email, &c.Phone, &c.Company, &c.Notes, &c.CreatedAt, &c.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return Contact{}, ErrNotFound
	}
	return c, err
}

func DeleteContact(owner, id string) error {
	if !ready() {
		return errors.New("store indisponível")
	}
	ctx, cancel := ctxTO()
	defer cancel()
	tag, err := pool.Exec(ctx, `DELETE FROM uw_contacts WHERE owner_email=$1 AND id=$2::uuid`, owner, id)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return ErrNotFound
	}
	return nil
}
