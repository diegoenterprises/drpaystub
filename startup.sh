#!/usr/bin/env bash
# The release supplies the browser and its dependencies before service startup.
set -euo pipefail
cd "$(dirname "$0")"
exec node app.js
