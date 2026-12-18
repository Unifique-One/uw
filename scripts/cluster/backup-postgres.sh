#!/usr/bin/env bash
set -euo pipefail
umask 077
cd /opt/uw
dir=backups/postgres
mkdir -p "$dir"
tmp=$(mktemp "$dir/.dump.XXXXXXXX")
trap 'rm -f "$tmp"' EXIT
ssh -o BatchMode=yes -o StrictHostKeyChecking=yes uw-cp01 \
  'k3s kubectl -n unifique-infra exec deploy/postgres -- pg_dumpall -U keycloak' | gzip > "$tmp"
gzip -t "$tmp"
gzip -dc "$tmp" | tail -10 | grep -F 'PostgreSQL database cluster dump complete' >/dev/null
out="$dir/$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
mv -n "$tmp" "$out"
sha256sum "$out" > "$out.sha256"
sha256sum -c "$out.sha256"
