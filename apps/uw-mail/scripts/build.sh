#!/usr/bin/env bash
# Projeto: UNIFIQUE WORKSPACE / UW Mail
# Finalidade: build da imagem OCI personalizada (Bulwark + branding UNIFIQUE)
# Versao: 1.0.0
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
IMAGE_NAME="${IMAGE_NAME:-localhost/uw-mail:dev}"
BULWARK_IMAGE="${BULWARK_IMAGE:-ghcr.io/bulwarkmail/webmail:1.22.2}"
CONTAINERFILE="${APP_DIR}/Containerfile"

log() { printf '[uw-mail][build] %s\n' "$*"; }
err() { printf '[uw-mail][build][erro] %s\n' "$*" >&2; }

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || { err "comando obrigatorio nao encontrado: $1"; exit 127; }
}

main() {
  require_cmd podman
  [ -f "${CONTAINERFILE}" ] || { err "Containerfile nao encontrado: ${CONTAINERFILE}"; exit 1; }
  [ -d "${APP_DIR}/branding" ] || { err "diretorio de branding nao encontrado: ${APP_DIR}/branding"; exit 1; }

  log "imagem base: ${BULWARK_IMAGE}"
  log "imagem destino: ${IMAGE_NAME}"
  podman build \
    --pull=never \
    --build-arg "BULWARK_IMAGE=${BULWARK_IMAGE}" \
    --build-arg "UW_VERSION=${UW_VERSION:-dev}" \
    --build-arg "UW_REVISION=${UW_REVISION:-$(git -C "${APP_DIR}/../.." rev-parse --short HEAD 2>/dev/null || echo local)}" \
    --build-arg "UW_BUILD_DATE=${UW_BUILD_DATE:-$(date -u +%Y-%m-%dT%H:%M:%SZ)}" \
    -t "${IMAGE_NAME}" \
    -f "${CONTAINERFILE}" \
    "${APP_DIR}"
  log "build concluido: ${IMAGE_NAME}"
}

main "$@"
