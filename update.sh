#!/usr/bin/env bash
# Haalt de open prijsbestanden op en bouwt site/laadpunten.json opnieuw.
set -euo pipefail
raw=$(mktemp -d); base=https://charging.appmire.be/api/export
for i in 1 2 3 4 5 6 7; do for f in ocpi/BE-00$i-locations.json ocpi/BE-00$i-tariffs.json ndjson/BE-00$i.ndjson; do
curl -fsS --compressed --retry 3 --retry-delay 10 -m 170 -o "$raw/$(basename "$f")" "$base/$f"; done; done
python3 -I build_data.py "$raw" "$raw/nieuw.json"
mv "$raw/nieuw.json" site/laadpunten.json
