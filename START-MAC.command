#!/bin/bash
# Startar RAZZIA på Mac och Linux. Dubbelklicka på filen eller kör den i en terminal.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null 2>&1; then
  printf '\n  Node.js saknas på datorn. Det behövs för att spela med andra.\n\n  1. Sidan för nedladdning öppnas nu. Installera därifrån.\n  2. Öppna START-MAC igen när det är klart.\n\n  Vill du bara spela själv? Öppna RAZZIA.html i stället.\n\n'
  open https://nodejs.org/en/download 2>/dev/null || xdg-open https://nodejs.org/en/download 2>/dev/null
  read -r -p "  Tryck på Retur för att stänga. "
  exit 1
fi
node spel/server.mjs --open "$@"
