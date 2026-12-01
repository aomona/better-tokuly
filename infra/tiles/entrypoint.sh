#!/bin/sh
# Serves the basemap and keeps its archives in line with the settings.
#
#   /data/world.pmtiles    the whole planet up to TOKULY_MAP_WORLD_MAXZOOM (default 12, about 18 GB)
#   /data/region.pmtiles   the areas of TOKULY_MAP_REGIONS down to every street (zoom 15); absent when none
#   /assets                fonts and icons of the map style
#
# Beside each archive, `<name>.settings` says what it was made from. An archive
# whose settings changed (or one from before they were recorded) is made again
# on the next start, while the old one goes on being served; the server picks
# up the new one when it is there. Map data: OpenStreetMap via the Protomaps
# daily builds.
#
# Apps read each archive's zooms and bounds from its TileJSON (/tiles/world.json,
# /tiles/region.json), which names the tiles under TOKULY_PUBLIC_URL.
set -eu

WORLD_MAXZOOM="${TOKULY_MAP_WORLD_MAXZOOM:-12}"
REGIONS="${TOKULY_MAP_REGIONS:-}"
REGION_MAXZOOM=15
PUBLIC_URL="${TOKULY_PUBLIC_URL:?TOKULY_PUBLIC_URL: the address browsers reach the deployment at}"
ASSETS_URL="https://github.com/protomaps/basemaps-assets/archive/refs/heads/main.tar.gz"

# The newest planet build that exists: builds are published daily and kept for
# about a week, so walk back from today.
latest_build() {
  day=0
  while [ "$day" -lt 10 ]; do
    url="https://build.protomaps.com/$(date -u -d "@$(( $(date -u +%s) - day * 86400 ))" +%Y%m%d).pmtiles"
    if curl -fsSI -o /dev/null "$url"; then
      echo "$url"
      return 0
    fi
    day=$((day + 1))
  done
  return 1
}

# TOKULY_MAP_REGIONS as a GeoJSON MultiPolygon. Fails on anything that is not
# `min_lon,min_lat,max_lon,max_lat` boxes separated by `;`.
regions_geojson() {
  printf '%s\n' "$REGIONS" | awk -F';' '
    function bad(box) {
      print "tiles: TOKULY_MAP_REGIONS: \"" box "\" is not min_lon,min_lat,max_lon,max_lat" > "/dev/stderr"
      exit 1
    }
    {
      out = ""
      for (i = 1; i <= NF; i++) {
        if (split($i, c, ",") != 4) bad($i)
        for (k = 1; k <= 4; k++) if (c[k] !~ /^-?[0-9]+(\.[0-9]+)?$/) bad($i)
        if (c[1] + 0 >= c[3] + 0 || c[2] + 0 >= c[4] + 0) bad($i)
        out = out (out == "" ? "" : ",") \
          sprintf("[[[%s,%s],[%s,%s],[%s,%s],[%s,%s],[%s,%s]]]", c[1], c[2], c[3], c[2], c[3], c[4], c[1], c[4], c[1], c[2])
      }
      printf "{\"type\":\"MultiPolygon\",\"coordinates\":[%s]}\n", out
    }'
}

# Makes /data/<name>.pmtiles from <settings> unless it already was. Succeeds
# when it made a new one; a failed download keeps the old archive, and the next
# start tries again.
refresh() { # <name> <settings> <pmtiles extract options...>
  name="$1"; settings="$2"; shift 2
  if [ -s "/data/$name.pmtiles" ] && [ "$(cat "/data/$name.settings" 2>/dev/null || true)" = "$settings" ]; then
    return 1
  fi
  source="${TOKULY_MAP_SOURCE:-$(latest_build)}" || {
    echo "tiles: no planet build reachable; $name.pmtiles stays as it is" >&2
    return 1
  }
  echo "tiles: making $name.pmtiles ($settings) from $source ..."
  if ! pmtiles extract "$source" "/data/$name.pmtiles.partial" "$@"; then
    echo "tiles: $name.pmtiles could not be made; it stays as it is" >&2
    rm -f "/data/$name.pmtiles.partial"
    return 1
  fi
  mv "/data/$name.pmtiles.partial" "/data/$name.pmtiles"
  printf '%s\n' "$settings" >"/data/$name.settings"
}

fetch_assets() {
  [ -d /assets/fonts ] && [ -d /assets/sprites ] && return 0
  echo "tiles: fetching map fonts and icons ..."
  rm -rf /assets/.partial && mkdir -p /assets/.partial
  curl -fsSL "$ASSETS_URL" | tar -xz -C /assets/.partial --strip-components=1
  rm -rf /assets/fonts /assets/sprites
  mv /assets/.partial/fonts /assets/.partial/sprites /assets/
  rm -rf /assets/.partial
}

serve() {
  pmtiles serve /data --port 8080 --cors '*' --public-url "$PUBLIC_URL/tiles" &
  server=$!
}

# Checked before anything is served or downloaded: a typo stops the container.
if [ -n "$REGIONS" ]; then regions_geojson >/tmp/regions.geojson; fi

trap 'kill "$server" 2>/dev/null; exit 0' TERM INT
# What is already there is served at once; downloads can take hours.
serve

changed=false
if refresh world "maxzoom=$WORLD_MAXZOOM" --maxzoom="$WORLD_MAXZOOM"; then changed=true; fi
if [ -n "$REGIONS" ]; then
  if refresh region "regions=$REGIONS maxzoom=$REGION_MAXZOOM" --region=/tmp/regions.geojson --maxzoom="$REGION_MAXZOOM"; then
    changed=true
  fi
elif [ -e /data/region.pmtiles ]; then
  echo "tiles: no TOKULY_MAP_REGIONS; removing region.pmtiles"
  rm -f /data/region.pmtiles /data/region.settings
  changed=true
fi
fetch_assets || echo "tiles: map fonts and icons could not be fetched" >&2

# The server reads an archive's header once: start it again to serve new archives.
if [ "$changed" = true ]; then
  kill "$server"
  wait "$server" || true
  serve
fi
wait "$server"
