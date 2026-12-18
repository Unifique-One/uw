package auth

import "regexp"

var (
	emailRe     = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
	subdomainRe = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$`)
	validPlans  = map[string]bool{"gratuito": true, "essencial": true, "profissional": true, "premium": true, "empresarial": true}
)

func validEmail(v string) bool     { return emailRe.MatchString(v) }
func validSubdomain(v string) bool { return subdomainRe.MatchString(v) }
func validPlan(v string) bool      { return validPlans[v] }
