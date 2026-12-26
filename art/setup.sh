#!/usr/bin/env bash
# Everything art/make needs, on a bare Linux container: Python with Blender's module, a C++ compiler, Node packages, a browser; then the shared pictures and the stage.
# Only package registries are asked (PyPI, npm, and apt or the browser's own download if one is missing). Safe to run again: it skips what is there. About 1 GB of disk.
set -euo pipefail; A="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; cd "$A"; C="${ART_CACHE:-$A/.cache/}"; [[ "$C" == */ ]] || C="$C/"; mkdir -p "$C"; export ART_CACHE="$C" PYTHONDONTWRITEBYTECODE=1
say() { printf '%4ds  %s\n' "$SECONDS" "$*"; }; have() { command -v "$1" >/dev/null 2>&1; }; SUDO=""; [ "$(id -u)" = 0 ] || SUDO="$(command -v sudo || true)"
apt_get() { have apt-get || { echo "missing: $* (and there is no apt-get here to fetch it)"; exit 1; }; say "apt: $*"; $SUDO apt-get install -y -q "$@" >/dev/null 2>&1 || { $SUDO apt-get update -q >/dev/null 2>&1; $SUDO apt-get install -y -q "$@" >/dev/null; }; }
have node || { echo "Node 20 or newer is needed (the island itself needs it too)"; exit 1; }
# 1 Python 3.13 and bpy 5.3.1 (Blender as a module; it accepts exactly this Python)
if ! .venv/bin/python -c 'import bpy, numpy, PIL' >/dev/null 2>&1; then
  rm -rf .venv; P="$(command -v python3.13 || true)"
  if [ -n "$P" ] && "$P" -m venv .venv >/dev/null 2>&1; then .venv/bin/python -m pip install -q --disable-pip-version-check -r requirements.txt
  else have uv || { have pip3 || have python3 || apt_get python3-pip; python3 -m pip install -q --user --break-system-packages uv; export PATH="$HOME/.local/bin:$PATH"; }; rm -rf .venv; uv venv -q -p 3.13 .venv; uv pip install -q -p .venv/bin/python -r requirements.txt; fi
fi
if ! .venv/bin/python -c 'import bpy' 2>"$C/bpy.log"; then apt_get libxrender1 libxi6 libxkbcommon0 libsm6 libice6 libgl1 libegl1 libxxf86vm1 libxfixes3 libgomp1; .venv/bin/python -c 'import bpy'; fi
say "python: $(.venv/bin/python -c 'import bpy,numpy,PIL,sys; print(sys.version.split()[0],"bpy",bpy.app.version_string,"numpy",numpy.__version__,"pillow",PIL.__version__)' | tail -1)"
# 2 the light tracer
have g++ || have clang++ || apt_get g++
CXX="$(command -v g++ || command -v clang++)"; [ "$C/trace" -nt kit/trace.cpp ] || "$CXX" -O3 -march=native -std=c++17 -pthread kit/trace.cpp -o "$C/trace"; say "tracer: $CXX"
# 3 Node packages of the kit
node -e 'for (const p of ["esbuild","meshoptimizer","three","playwright-core"]) if (!require("fs").existsSync(`node_modules/${p}/package.json`)) process.exit(1)' || npm ci --no-audit --no-fund --silent; say "node packages"
# 4 a Chromium (software drawing is enough). CHROME=/path wins
if [ -n "${CHROME:-}" ]; then echo "$CHROME" > "$C/chrome"
elif [ ! -s "$C/chrome" ]; then
  for b in /opt/pw-browsers/chromium "$(command -v chromium || true)" "$(command -v google-chrome || true)" "$(command -v chromium-browser || true)"; do [ -n "$b" ] && "$b" --version >/dev/null 2>&1 && { echo "$b" > "$C/chrome"; break; }; done
  if [ ! -s "$C/chrome" ]; then say "fetching a browser"; { node node_modules/playwright-core/cli.js install chromium-headless-shell >/dev/null 2>&1 && : > "$C/chrome"; } || { apt_get chromium; command -v chromium > "$C/chrome"; }; fi
fi; say "browser: $(cat "$C/chrome" | grep . || echo "playwright's own")"
# 5 shared pictures, then the stage (the sample's beach and things)
[ -f "$C/tex/hau_d.png" ] && [ "$C/tex/hau_d.png" -nt kit/tex.py ] || { say "painting the shared pictures (about a minute)"; .venv/bin/python kit/tex.py >"$C/tex.log" 2>&1 || { tail -5 "$C/tex.log"; exit 1; }; }
[ -f "$C/stage.glb" ] && [ "$C/stage.glb" -nt kit/nature.py ] || .venv/bin/python kit/stagebuild.py | tail -1
say "ready. Read art/RULES.md, then: art/make coconut"
