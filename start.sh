#!/usr/bin/env bash
# Start Asher-Save server (Node, zero dependencies)
# Usage: ./start.sh            -> foreground
#        PORT=8080 ./start.sh  -> custom port
set -euo pipefail

PORT="${PORT:-3000}"
HOST="${HOST:-0.0.0.0}"

export PORT
export HOST

echo "Starting Asher-Save on http://${HOST}:${PORT}"
exec node server.js
