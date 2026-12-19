// Package notes expõe a API de anotações (UW Notes) - CRUD escopado por usuário.
package notes

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"

	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

type noteIn struct {
	Title         string `json:"title"`
	Content       string `json:"content"`
	ContentFormat string `json:"contentFormat"`
}

func normalizeContentFormat(in noteIn) (string, bool) {
	format := strings.TrimSpace(in.ContentFormat)
	if format == "" {
		var envelope struct {
			Type string `json:"type"`
		}
		if json.Unmarshal([]byte(in.Content), &envelope) == nil && envelope.Type == "doc" {
			return "prosemirror-json", true
		}
		return "legacy", true
	}
	if format != "legacy" && format != "prosemirror-json" {
		return "", false
	}
	if format == "prosemirror-json" {
		var envelope struct {
			Type    string `json:"type"`
			Content []any  `json:"content"`
		}
		if json.Unmarshal([]byte(in.Content), &envelope) != nil || envelope.Type != "doc" {
			return "", false
		}
	}
	return format, true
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
	notePath := strings.TrimPrefix(strings.TrimPrefix(r.URL.Path, "/api"), "/notes")
	segments := strings.Split(strings.Trim(notePath, "/"), "/")
	if len(segments) == 2 && segments[1] == "versions" && r.Method == http.MethodGet {
		versions, err := appstore.ListNoteVersions(email, segments[0])
		if err == appstore.ErrNotFound {
			web.Err(w, http.StatusNotFound, "nota não encontrada")
			return
		}
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao carregar histórico")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"versions": versions})
		return
	}
	if len(segments) == 4 && segments[1] == "versions" && segments[3] == "restore" && r.Method == http.MethodPost {
		note, err := appstore.RestoreNoteVersion(email, segments[0], segments[2])
		if err == appstore.ErrNotFound {
			web.Err(w, http.StatusNotFound, "versão não encontrada")
			return
		}
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao restaurar versão")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"note": note})
		return
	}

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
		format, valid := normalizeContentFormat(in)
		if !valid {
			web.Err(w, http.StatusBadRequest, "formato de conteúdo de nota inválido")
			return
		}
		n, err := appstore.CreateNote(email, in.Title, in.Content, format)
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
		format, valid := normalizeContentFormat(in)
		if !valid {
			web.Err(w, http.StatusBadRequest, "formato de conteúdo de nota inválido")
			return
		}
		n, err := appstore.UpdateNote(email, id, in.Title, in.Content, format)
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
