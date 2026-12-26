#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
npm test
python3 -m pytest -q tests/test_repository_standard.py
