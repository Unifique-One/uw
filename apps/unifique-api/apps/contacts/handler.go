package contacts

import (
	"encoding/json"
	"io"
	"net/http"
	"net/mail"
	"strings"

	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

type contactInput struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Email   string `json:"email"`
	Phone   string `json:"phone"`
	Company string `json:"company"`
	Notes   string `json:"notes"`
}

func Handler(w http.ResponseWriter, r *http.Request) {
	owner, ok := web.Session(w, r)
	if !ok {
		return
	}
	id := strings.Trim(strings.TrimPrefix(strings.TrimPrefix(r.URL.Path, "/api"), "/contacts"), "/")
	switch r.Method {
	case http.MethodGet:
		if id != "" {
			web.Err(w, http.StatusNotFound, "contato não encontrado")
			return
		}
		contacts, err := appstore.ListContacts(owner)
		if err != nil {
			web.Err(w, http.StatusServiceUnavailable, "UW Contacts indisponível")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"contacts": contacts})
	case http.MethodPost, http.MethodPut:
		var in contactInput
		if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&in); err != nil {
			web.Err(w, http.StatusBadRequest, "corpo inválido")
			return
		}
		if id != "" {
			in.ID = id
		}
		in.Name = strings.TrimSpace(in.Name)
		in.Email = strings.TrimSpace(in.Email)
		if in.Name == "" || len(in.Name) > 160 || len(in.Email) > 254 || len(in.Phone) > 80 || len(in.Company) > 160 || len(in.Notes) > 2000 {
			web.Err(w, http.StatusBadRequest, "revise os campos do contato")
			return
		}
		if in.Email != "" {
			if _, err := mail.ParseAddress(in.Email); err != nil {
				web.Err(w, http.StatusBadRequest, "e-mail inválido")
				return
			}
		}
		c, err := appstore.SaveContact(owner, in.ID, in.Name, in.Email, in.Phone, in.Company, in.Notes)
		if err == appstore.ErrNotFound {
			web.Err(w, http.StatusNotFound, "contato não encontrado")
			return
		}
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao salvar contato")
			return
		}
		status := http.StatusOK
		if r.Method == http.MethodPost {
			status = http.StatusCreated
		}
		web.JSON(w, status, map[string]any{"contact": c})
	case http.MethodDelete:
		if id == "" {
			web.Err(w, http.StatusBadRequest, "informe o contato")
			return
		}
		if err := appstore.DeleteContact(owner, id); err == appstore.ErrNotFound {
			web.Err(w, http.StatusNotFound, "contato não encontrado")
		} else if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao excluir contato")
		} else {
			web.JSON(w, http.StatusOK, map[string]bool{"deleted": true})
		}
	default:
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
	}
}
