#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
docker build -t pdf-atelier:latest -f Dockerfile .
