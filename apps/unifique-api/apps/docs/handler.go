// Package docs expõe a API de documentos (UW Docs) - CRUD escopado por usuário.
// MVP: conteúdo em texto/markdown. Edição colaborativa real (DOCX/ODT via
// Collabora Online + WOPI) é uma fase posterior do roadmap.
package docs

import (
	"encoding/json"
	"io"
	"net/http"

	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

type docIn struct {
	Title   string `json:"title"`
	Content string `json:"content"`
}

func decode(w http.ResponseWriter, r *http.Request, in *docIn) bool {
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(in); err != nil {
		web.Err(w, http.StatusBadRequest, "corpo da requisição inválido")
		return false
	}
	return true
}

// Handler roteia /docs e /api/docs (e /{id}).
func Handler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	id, isCollection := web.ParseID(r.URL.Path, "/docs")

	switch {
	case isCollection && r.Method == http.MethodGet:
		docs, err := appstore.ListDocs(email)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao listar documentos")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"documents": docs})

	case isCollection && r.Method == http.MethodPost:
		var in docIn
		if !decode(w, r, &in) {
			return
		}
		d, err := appstore.CreateDoc(email, in.Title, in.Content)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao criar documento")
			return
		}
		web.JSON(w, http.StatusCreated, map[string]any{"document": d})

	case !isCollection && r.Method == http.MethodGet:
		docs, err := appstore.ListDocs(email)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao carregar documento")
			return
		}
		for _, d := range docs {
			if d.ID == id {
				web.JSON(w, http.StatusOK, map[string]any{"document": d})
				return
			}
		}
		web.Err(w, http.StatusNotFound, "documento não encontrado")

	case !isCollection && r.Method == http.MethodPut:
		var in docIn
		if !decode(w, r, &in) {
			return
		}
		d, err := appstore.UpdateDoc(email, id, in.Title, in.Content)
		if err == appstore.ErrNotFound {
			web.Err(w, http.StatusNotFound, "documento não encontrado")
			return
		}
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao salvar documento")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"document": d})

	case !isCollection && r.Method == http.MethodDelete:
		if err := appstore.DeleteDoc(email, id); err != nil {
			if err == appstore.ErrNotFound {
				web.Err(w, http.StatusNotFound, "documento não encontrado")
				return
			}
			web.Err(w, http.StatusInternalServerError, "falha ao excluir documento")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"status": "deleted"})

	default:
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
	}
}
