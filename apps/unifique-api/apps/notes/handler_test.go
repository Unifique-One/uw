package notes

import "testing"

func TestNormalizeContentFormatDetectsStructuredAndLegacyFormats(t *testing.T) {
	cases := []struct {
		name  string
		input noteIn
		want  string
		valid bool
	}{
		{name: "ProseMirror document", input: noteIn{Content: `{"type":"doc","content":[]}`}, want: "prosemirror-json", valid: true},
		{name: "legacy html", input: noteIn{Content: `<h1>legacy</h1>`}, want: "legacy", valid: true},
		{name: "explicit invalid JSON", input: noteIn{Content: `<p>not json</p>`, ContentFormat: "prosemirror-json"}, valid: false},
		{name: "unknown format", input: noteIn{ContentFormat: "binary"}, valid: false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got, valid := normalizeContentFormat(tc.input)
			if valid != tc.valid || got != tc.want {
				t.Fatalf("normalizeContentFormat() = (%q,%v), want (%q,%v)", got, valid, tc.want, tc.valid)
			}
		})
	}
}
