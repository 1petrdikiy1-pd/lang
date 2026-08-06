#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p dist
rm -f dist/focus-serbian.zip
zip -q dist/focus-serbian.zip index.html styles.css app.js content.js vocabulary-extra.js vocabulary-more.js vocabulary-medical.js INSTALL_MAC.md START_HERE.md README.md RESEARCH.md DEPLOYMENT.md Dockerfile macos/FocusSerbian.swift macos/README.md
echo "Создан dist/focus-serbian.zip"
