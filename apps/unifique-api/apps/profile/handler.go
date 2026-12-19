package profile

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"errors"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"unifique-api/apps/auth"
	"unifique-api/internal/appstore"
	"unifique-api/internal/web"
)

const maxAvatarBytes = 2 << 20

type input struct {
	DisplayName   string `json:"displayName"`
	StatusMessage string `json:"statusMessage"`
	AvatarColor   string `json:"avatarColor"`
	AvatarData    string `json:"avatarData"`
}

func Handler(w http.ResponseWriter, r *http.Request) {
	email, ok := web.Session(w, r)
	if !ok {
		return
	}
	if strings.HasSuffix(strings.TrimRight(r.URL.Path, "/"), "/avatar") {
		avatarHandler(w, r, email)
		return
	}
	switch r.Method {
	case http.MethodGet:
		profile, err := appstore.GetProfile(email)
		if errors.Is(err, pgx.ErrNoRows) {
			name, _ := auth.SessionName(r)
			web.JSON(w, http.StatusOK, map[string]any{"email": email, "displayName": name, "statusMessage": "", "avatarColor": "#FFDB00", "avatarURL": ""})
			return
		}
		if err != nil {
			web.Err(w, http.StatusServiceUnavailable, "perfil indisponível")
			return
		}
		web.JSON(w, http.StatusOK, toResponse(profile))
	case http.MethodPut:
		var in input
		if err := json.NewDecoder(io.LimitReader(r.Body, 3<<20)).Decode(&in); err != nil {
			web.Err(w, http.StatusBadRequest, "corpo da requisição inválido")
			return
		}
		if !utf8.ValidString(in.DisplayName) || utf8.RuneCountInString(in.DisplayName) > 80 || utf8.RuneCountInString(in.StatusMessage) > 120 {
			web.Err(w, http.StatusBadRequest, "nome ou status acima do limite permitido")
			return
		}
		color := in.AvatarColor
		if color == "" {
			color = "#FFDB00"
		}
		if !allowedColor(color) {
			web.Err(w, http.StatusBadRequest, "cor de avatar inválida")
			return
		}
		var image []byte
		var mime string
		if in.AvatarData != "" {
			var err error
			image, mime, err = decodeAvatar(in.AvatarData)
			if err != nil {
				web.Err(w, http.StatusBadRequest, err.Error())
				return
			}
		}
		profile, err := appstore.SaveProfile(email, strings.TrimSpace(in.DisplayName), strings.TrimSpace(in.StatusMessage), color, image, mime, false)
		if err != nil {
			web.Err(w, http.StatusServiceUnavailable, "não foi possível salvar o perfil")
			return
		}
		web.JSON(w, http.StatusOK, toResponse(profile))
	default:
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
	}
}

func avatarHandler(w http.ResponseWriter, r *http.Request, email string) {
	if r.Method == http.MethodDelete {
		profile, err := appstore.GetProfile(email)
		if errors.Is(err, pgx.ErrNoRows) {
			name, _ := auth.SessionName(r)
			profile, err = appstore.SaveProfile(email, name, "", "#FFDB00", nil, "", true)
		} else if err == nil {
			profile, err = appstore.SaveProfile(email, profile.DisplayName, profile.StatusMessage, profile.AvatarColor, nil, "", true)
		}
		if err != nil {
			web.Err(w, http.StatusServiceUnavailable, "não foi possível remover o avatar")
			return
		}
		web.JSON(w, http.StatusOK, toResponse(profile))
		return
	}
	if r.Method != http.MethodGet {
		web.Err(w, http.StatusMethodNotAllowed, "método não permitido")
		return
	}
	profile, err := appstore.GetProfile(email)
	if err != nil || len(profile.AvatarData) == 0 {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", profile.AvatarMIME)
	w.Header().Set("Cache-Control", "private, max-age=300")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(profile.AvatarData)
}

func toResponse(profile appstore.Profile) map[string]any {
	avatarURL := ""
	if len(profile.AvatarData) > 0 {
		avatarURL = "/api/profile/avatar?v=" + profile.UpdatedAt.UTC().Format("20060102150405.000000000")
	}
	return map[string]any{
		"email": profile.Email, "displayName": profile.DisplayName,
		"statusMessage": profile.StatusMessage, "avatarColor": profile.AvatarColor,
		"avatarURL": avatarURL, "updatedAt": profile.UpdatedAt,
	}
}

func allowedColor(color string) bool {
	switch color {
	case "#FFDB00", "#1C1085", "#08CFE8", "#06A9EC", "#138A72", "#D94670":
		return true
	default:
		return false
	}
}

func decodeAvatar(dataURL string) ([]byte, string, error) {
	comma := strings.IndexByte(dataURL, ',')
	if comma < 0 {
		return nil, "", errors.New("imagem em formato inválido")
	}
	header, encoded := dataURL[:comma], dataURL[comma+1:]
	if !strings.HasSuffix(strings.ToLower(header), ";base64") {
		return nil, "", errors.New("a imagem deve estar codificada em base64")
	}
	declared := strings.TrimPrefix(strings.ToLower(strings.TrimSuffix(header, ";base64")), "data:")
	data, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil || len(data) == 0 || len(data) > maxAvatarBytes {
		return nil, "", errors.New("imagem vazia ou maior que 2 MB")
	}
	config, _, decodeErr := image.DecodeConfig(bytes.NewReader(data))
	if decodeErr != nil || config.Width < 1 || config.Height < 1 || config.Width > 4096 || config.Height > 4096 || int64(config.Width)*int64(config.Height) > 16_000_000 {
		return nil, "", errors.New("dimensões da imagem não são permitidas")
	}
	sniffed := http.DetectContentType(data)
	validSignature := (sniffed == "image/png" && strings.HasPrefix(string(data), "\x89PNG\r\n\x1a\n")) ||
		(sniffed == "image/jpeg" && len(data) >= 3 && data[0] == 0xff && data[1] == 0xd8 && data[2] == 0xff) ||
		(sniffed == "image/gif" && len(data) >= 6 && (string(data[:6]) == "GIF87a" || string(data[:6]) == "GIF89a"))
	if !validSignature || declared != sniffed {
		return nil, "", errors.New("use uma imagem PNG, JPEG ou GIF válida")
	}
	return data, sniffed, nil
}
