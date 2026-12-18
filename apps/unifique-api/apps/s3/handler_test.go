package s3

import "testing"

func TestValidBucket(t *testing.T) {
	for _, tc := range []struct {
		name string
		ok   bool
	}{
		{"customer-data", true},
		{"", false},
		{"path/bucket", false},
		{"bad\\x00name", false},
	} {
		if got := validBucket(tc.name); got != tc.ok {
			t.Fatalf("validBucket(%q) = %v, want %v", tc.name, got, tc.ok)
		}
	}
}

func TestEndpointIsFixedHTTPS(t *testing.T) {
	t.Setenv("UW_S3_ENDPOINT", "http://attacker.example")
	got, err := endpoint()
	if err != nil || got != "api-ecs-s3.unifique.cloud" {
		t.Fatalf("endpoint() = %q, %v", got, err)
	}
}
