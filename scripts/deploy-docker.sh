#!/usr/bin/env bash
set -euo pipefail

# Zero-clutter Docker deploy script for TAuthenticator.
# Reuses the fixed tag "t-authenticator:latest" and automatically removes
# old dangling images + stale build cache so the server disk stays clean.
#
# Usage:
#   ./scripts/deploy-docker.sh           # Build, replace container, and prune old images
#   ./scripts/deploy-docker.sh --pull    # git pull first, then build & prune

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_DIR}"

if [[ "${1:-}" == "--pull" ]]; then
  echo "[1/4] Pulling latest source from git..."
  git pull --ff-only
else
  echo "[1/4] Using current local working tree (pass --pull to git pull first)."
fi

if [[ ! -f ".env" ]]; then
  echo "ERROR: .env file not found in ${PROJECT_DIR}." >&2
  echo "Run: cp .env.example .env && edit API_TOKEN before deploying." >&2
  exit 1
fi

echo "[2/4] Building t-authenticator:latest and recreating container..."
docker compose up -d --build --force-recreate --remove-orphans

echo "[3/4] Removing previous dangling t-authenticator images (other apps untouched)..."
docker image prune -f --filter "label=com.tauthenticator.app=t-authenticator"

echo "[4/4] Trimming stale Docker build cache..."
docker builder prune -f --filter "until=24h" >/dev/null 2>&1 || true

echo ""
echo "Active TAuthenticator image(s):"
docker images t-authenticator
echo ""
docker compose ps
