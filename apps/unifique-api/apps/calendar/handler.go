// Package calendar expõe a API de eventos (UW Calendar) - CRUD escopado por
// usuário. MVP com agenda própria em postgres; a sincronização com Stalwart
// (roadmap) é uma fase posterior.
package calendar

import (
	"encoding/json"
	"io"
	"net/http"
	"time"

	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

type eventIn struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	StartsAt    string `json:"startsAt"`
	EndsAt      string `json:"endsAt"`
	AllDay      bool   `json:"allDay"`
}

func parseEvent(in eventIn) (appstore.Event, error) {
	e := appstore.Event{Title: in.Title, Description: in.Description, AllDay: in.AllDay}
	start, err := time.Parse(time.RFC3339, in.StartsAt)
	if err != nil {
		return e, err
	}
	e.StartsAt = start
	endStr := in.EndsAt
	if endStr == "" {
		endStr = in.StartsAt
	}
	end, err := time.Parse(time.RFC3339, endStr)
	if err != nil {
		return e, err
	}
	e.EndsAt = end
	return e, nil
}

// parseRange lê ?from=&to= (RFC3339 ou data); padrão: ±1 ano.
func parseRange(r *http.Request) (time.Time, time.Time) {
	q := r.URL.Query()
	parse := func(s string, def time.Time) time.Time {
		if s == "" {
			return def
		}
		if t, err := time.Parse(time.RFC3339, s); err == nil {
			return t
		}
		if t, err := time.Parse("2006-01-02", s); err == nil {
			return t
		}
		return def
	}
	now := time.Now()
	from := parse(q.Get("from"), now.AddDate(-1, 0, 0))
	to := parse(q.Get("to"), now.AddDate(1, 0, 0))
	return from, to
}

// Handler roteia /calendar/events e /api/calendar/events (e /{id}).
func Handler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	id, isCollection := web.ParseID(r.URL.Path, "/calendar/events")

	switch {
	case isCollection && r.Method == http.MethodGet:
		from, to := parseRange(r)
		events, err := appstore.ListEvents(email, from, to)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao listar eventos")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"events": events})

	case isCollection && r.Method == http.MethodPost:
		var in eventIn
		if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&in); err != nil {
			web.Err(w, http.StatusBadRequest, "corpo da requisição inválido")
			return
		}
		e, err := parseEvent(in)
		if err != nil {
			web.Err(w, http.StatusBadRequest, "datas inválidas (use ISO 8601)")
			return
		}
		created, err := appstore.CreateEvent(email, e)
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao criar evento")
			return
		}
		web.JSON(w, http.StatusCreated, map[string]any{"event": created})

	case !isCollection && r.Method == http.MethodPut:
		var in eventIn
		if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&in); err != nil {
			web.Err(w, http.StatusBadRequest, "corpo da requisição inválido")
			return
		}
		e, err := parseEvent(in)
		if err != nil {
			web.Err(w, http.StatusBadRequest, "datas inválidas (use ISO 8601)")
			return
		}
		e.ID = id
		updated, err := appstore.UpdateEvent(email, e)
		if err == appstore.ErrNotFound {
			web.Err(w, http.StatusNotFound, "evento não encontrado")
			return
		}
		if err != nil {
			web.Err(w, http.StatusInternalServerError, "falha ao salvar evento")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"event": updated})

	case !isCollection && r.Method == http.MethodDelete:
		if err := appstore.DeleteEvent(email, id); err != nil {
			if err == appstore.ErrNotFound {
				web.Err(w, http.StatusNotFound, "evento não encontrado")
				return
			}
			web.Err(w, http.StatusInternalServerError, "falha ao excluir evento")
			return
		}
		web.JSON(w, http.StatusOK, map[string]any{"status": "deleted"})

	default:
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
	}
}

// InfoHandler responde na base /calendar (health do módulo).
func InfoHandler(w http.ResponseWriter, r *http.Request) {
	web.JSON(w, http.StatusOK, map[string]any{"module": "calendar", "status": "ok"})
}
