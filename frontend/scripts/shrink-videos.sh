#!/bin/sh
# Re-encode public mp4s (max 1280px wide, H.264 CRF 28, faststart). Originals go to ../.media-backup.
cd "$(dirname "$0")/.." || exit 1
find public -name "*.mp4" -not -path "public/uploads/*" | while read -r f; do
  [ -e "../.media-backup/$f" ] && { echo "done $f"; continue; }
  tmp="$f.tmp.mp4"; bak="../.media-backup/$f"
  ffmpeg -nostdin -y -loglevel error -i "$f" -vf "scale='min(1280,iw)':-2" -c:v libx264 -crf 28 -preset medium -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 96k "$tmp" || { rm -f "$tmp"; continue; }
  if [ "$(stat -c%s "$tmp")" -lt "$(stat -c%s "$f")" ]; then mkdir -p "$(dirname "$bak")"; cp "$f" "$bak"; mv "$tmp" "$f"; echo "shrunk $f"; else rm -f "$tmp"; echo "kept $f"; fi
done
