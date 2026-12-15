#!/bin/bash
# Emite/renova o certificado Let's Encrypt e aponta o nginx para ele.
# Uso: /opt/unifique/scripts/renew-certs.sh [--force]
set -euo pipefail

DOMAIN="cloud.unifique.cloud"
DOMAINS="-d cloud.unifique.cloud -d cloud-auth.unifique.cloud -d cloud-adm.unifique.cloud"
WEBROOT=/var/www/letsencrypt
CONF=/etc/nginx/conf.d/unifique-cloud.conf
LIVE="/etc/letsencrypt/live/${DOMAIN}"

# Emite/renova (só renova se estiver perto de expirar)
if [ "${1:-}" == "--force" ]; then
  certbot certonly --webroot -w "$WEBROOT" $DOMAINS --agree-tos --email rsdenck@redeunifique.com.br --no-eff-email --force-renewal -n
else
  certbot certonly --webroot -w "$WEBROOT" $DOMAINS --agree-tos --email rsdenck@redeunifique.com.br --no-eff-email -n || true
fi

# Aponta o nginx para os certificados do Let's Encrypt
sed -i 's|/etc/nginx/ssl/unifique.crt|'"$LIVE"'/fullchain.pem|g' "$CONF"
sed -i 's|/etc/nginx/ssl/unifique.key|'"$LIVE"'/privkey.pem|g' "$CONF"

nginx -t
nginx -s reload
echo "Certificado emitido/renovado e nginx recarregado."
