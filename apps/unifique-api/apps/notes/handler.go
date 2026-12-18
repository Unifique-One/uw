// Package notes expõe a API de anotações (UW Notes) - CRUD escopado por usuário.
package notes

import (
	"encoding/json"
	"io"
	"net/http"

	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

type noteIn struct {
	Title   string `json:"title"`
	Content string `json:"content"`
}

func decode(w http.ResponseWriter, r *http.Request, in *noteIn) bool {
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(in); err != nil {
		web.Err(w, http.StatusBadRequest, "corpo da requisição inválido")
		return false
	}
	return true
}

// Handler roteia /notes e /api/notes (e /{id}).
func Handler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	id, isCollection := web.ParseID(r.URL.Path, "/notes")

	switch {
	case isCollection && r.Method == http.MethodGet:
		notes, err := appstore.ListNotes(email)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao listar notas")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"notes": notes})

	case isCollection && r.Method == http.MethodPost:
		var in noteIn
		if !decode(w, r, &in) {
			return
		}
		n, err := appstore.CreateNote(email, in.Title, in.Content)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao criar nota")
			return
		}
		web.JSON(w, http.StatusCreated, map[string]any{"note": n})

	case !isCollection && r.Method == http.MethodGet:
		notes, err := appstore.ListNotes(email)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao carregar nota")
			return
		}
		for _, n := range notes {
			if n.ID == id {
				web.JSON(w, http.StatusOK, map[string]any{"note": n})
				return
			}
		}
		web.Err(w, http.StatusNotFound, "nota não encontrada")

	case !isCollection && r.Method == http.MethodPut:
		var in noteIn
		if !decode(w, r, &in) {
			return
		}
		n, err := appstore.UpdateNote(email, id, in.Title, in.Content)
		if err == appstore.ErrNotFound {
			web.Err(w, http.StatusNotFound, "nota não encontrada")
			return
		}
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao salvar nota")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"note": n})

	case !isCollection && r.Method == http.MethodDelete:
		if err := appstore.DeleteNote(email, id); err != nil {
			if err == appstore.ErrNotFound {
				web.Err(w, http.StatusNotFound, "nota não encontrada")
				return
			}
			web.Err(w, http.StatusInternalServerError, "falha ao excluir nota")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"status": "deleted"})

	default:
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
	}
}
