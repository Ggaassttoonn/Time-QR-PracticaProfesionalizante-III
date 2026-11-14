#!/usr/bin/env bash
# Backup diario automatizado de la base PostgreSQL (time-qr-db) para resguardar
# pagos reales, entradas y auditoria de webhooks. Retiene los ultimos 7 dias.
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKUP_DIR="${PROJECT_DIR}/backups"
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
OUT_FILE="${BACKUP_DIR}/timeqr-db-${TIMESTAMP}.sql.gz"

docker exec time-qr-db sh -c 'pg_dump -U "${POSTGRES_USER:-timeqr}" -d "${POSTGRES_DB:-timeqr}"' | gzip -9 > "${OUT_FILE}"
chmod 600 "${OUT_FILE}"

# Retener solo los ultimos 7 backups para cuidar el cupo de disco
ls -1t "${BACKUP_DIR}"/timeqr-db-*.sql.gz 2>/dev/null | tail -n +8 | xargs -r rm -f
