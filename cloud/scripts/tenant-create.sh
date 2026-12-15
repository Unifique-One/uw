#!/usr/bin/env bash
set -euo pipefail
NAME="${1:?uso: tenant-create.sh <nome> [slug]}"
SLUG="${2:-$(echo "$NAME" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]/-/g; s/--*/-/g; s/^-//; s/-$//')}"
REG="/opt/unifique/data/tenants.json"
ID="unq-$(date +%s)-$(openssl rand -hex 3)-${SLUG}"
export TENANT_ID="$ID" TENANT_NAME="$NAME" TENANT_SLUG="$SLUG" REG
python3 - <<'PY'
import json, os
reg=os.environ['REG']
d=json.load(open(reg))
ids={t['id'] for t in d['tenants']}
slugs={t.get('slug') for t in d['tenants']}
tid=os.environ['TENANT_ID']
if tid in ids: raise SystemExit('id collision')
if os.environ['TENANT_SLUG'] in slugs: raise SystemExit('slug exists')
d['tenants'].append({'id':tid,'name':os.environ['TENANT_NAME'],'slug':os.environ['TENANT_SLUG'],'created_at':__import__('datetime').datetime.utcnow().isoformat()+'Z'})
open(reg,'w').write(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
print(tid)
PY
