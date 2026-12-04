#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
docker build -t pdf-merger:latest -t pdf-merger:v1.0.1 -f Dockerfile .
