#!/usr/bin/env bash

set -euo pipefail

if [[ -z "${MONGO_URI:-}" ]]; then
  echo "MONGO_URI is required"
  exit 1
fi

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
TARGET_DIR="${BACKUP_DIR}/mongo_${TIMESTAMP}"

mkdir -p "${TARGET_DIR}"

echo "Starting MongoDB backup to ${TARGET_DIR}"
mongodump --uri="${MONGO_URI}" --out="${TARGET_DIR}"

ARCHIVE_PATH="${TARGET_DIR}.tar.gz"
tar -czf "${ARCHIVE_PATH}" -C "${BACKUP_DIR}" "mongo_${TIMESTAMP}"
rm -rf "${TARGET_DIR}"

echo "Backup completed: ${ARCHIVE_PATH}"

if [[ -n "${BACKUP_RETENTION_DAYS:-}" ]]; then
  find "${BACKUP_DIR}" -name 'mongo_*.tar.gz' -mtime +"${BACKUP_RETENTION_DAYS}" -delete
  echo "Old backups pruned (>${BACKUP_RETENTION_DAYS} days)"
fi
