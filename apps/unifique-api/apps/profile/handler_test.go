package profile

import (
	"encoding/base64"
	"strings"
	"testing"
)

const onePixelGIF = "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

func TestDecodeAvatarAcceptsGIFAndPreservesType(t *testing.T) {
	dataURL := "data:image/gif;base64," + onePixelGIF
	data, mime, err := decodeAvatar(dataURL)
	if err != nil {
		t.Fatalf("decodeAvatar() error = %v", err)
	}
	if mime != "image/gif" || len(data) == 0 {
		t.Fatalf("unexpected decoded avatar: mime=%q bytes=%d", mime, len(data))
	}
}

func TestDecodeAvatarRejectsMIMEConfusionAndOversize(t *testing.T) {
	if _, _, err := decodeAvatar("data:image/png;base64," + onePixelGIF); err == nil {
		t.Fatal("expected declared MIME mismatch to fail")
	}
	oversize := base64.StdEncoding.EncodeToString(make([]byte, maxAvatarBytes+1))
	if _, _, err := decodeAvatar("data:image/gif;base64," + oversize); err == nil || !strings.Contains(err.Error(), "2 MB") {
		t.Fatalf("expected size limit error, got %v", err)
	}
}

func TestAllowedColorUsesWorkspacePalette(t *testing.T) {
	if !allowedColor("#1C1085") || allowedColor("url(javascript:alert(1))") {
		t.Fatal("avatar color validation did not enforce the palette")
	}
}
