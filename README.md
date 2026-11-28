# Stronghold Protocol: Alliance · 卫戍协议：盟约

An **unofficial, non-commercial browser remake** originally built for *Arknights*' seasonal auto-chess tower-defense mode *Stronghold Protocol: Alliance* (「卫戍协议：盟约」): play solo or 1–4 player co-op right in your browser.

> [!NOTE]
> **Fork Roadmap (`MiHoYo-Stronghold-Protocol`)**: This repository is forked from the *Arknights* *Stronghold Protocol: Alliance* remake and is evolving into a **MiHoYo / Honkai: Star Rail** edition of Stronghold Protocol — reusing most of the deterministic battle simulation engine and match/economy backend while adding *Honkai: Star Rail* characters, abilities, effects, and content. Existing *Arknights* modes and mechanics remain playable and continue to preserve full multi-language support (including Chinese).

![version](https://img.shields.io/badge/version-0.4.0-2ea44f)
![license](https://img.shields.io/badge/code%20license-GPL--3.0--or--later-blue)
![node](https://img.shields.io/badge/node-22%20%7C%2024-339933)

## Notice

> [!IMPORTANT]
> - This project is an **unofficial fan-made project** and has **no affiliation, authorization, or endorsement** from Shanghai Hypergryph Network Technology Co., Ltd. (Hypergryph), Yostar, HoYoverse / miHoYo, or any of their affiliates.
> - All *Arknights* and *Stronghold Protocol* names, characters, artwork, music, sound effects, text, and game data (as well as any future third-party IP assets) remain the copyright of their respective rights holders. They are **not** covered by this project's GPL-3.0 license; the GPL applies solely to original code written by this project.
> - Strictly for learning, research, and personal non-commercial use. **All forms of monetization are prohibited**, including selling this project or bundles, paid downloads or distribution, paid hosting/servers/rooms, ads, tips/donations, memberships, or any commercial use.
> - Source code in this repository does not include game art or audio files (only official-table-derived data and a few screenshots, which are likewise excluded from GPL); full bundles in [Releases](../../releases/latest) include assets for player convenience (lite bundles omit them and fetch them from public mirrors on first launch). Downloading or running the project implies agreement with these terms. Do not use or separately redistribute game assets outside this project. Full terms: [NOTICE.md](NOTICE.md).
> - Rights holders may open an Issue to request immediate removal of infringing content.
> - Provided **"AS IS" with no warranty** of any kind; use at your own risk.

Chinese summary: [below](#中文说明-chinese).

| Team Room | Strategy Draft | Rest Phase (Shop / Alliance) |
|---|---|---|
| ![Room](docs/img/room.jpg) | ![Strategy](docs/img/band-draft.jpg) | ![Rest Phase](docs/img/prep.jpg) |
| **Facing Wheel** | **Combat** | **Final Assault** |
| ![Facing](docs/img/facing-wheel.jpg) | ![Combat](docs/img/combat.jpg) | ![Final Assault](docs/img/final-assault.jpg) |

## Contents

- [Notice](#notice) · [Overview](#overview) · [Features](#features)
- [Quick Start](#quick-start): [Release Bundles (Recommended)](#option-1-release-bundles-recommended) · [From Source](#option-2-run-from-source) · [System Requirements](#system-requirements) · [Ports & Configuration](#ports--configuration) · [Playing with Friends (LAN)](#playing-with-friends-lan)
- [Plugins](#plugins) · [Multiplayer Hosting Options](#multiplayer-hosting-options) · [Controls](#controls) · [Documentation](#documentation) · [Development & Testing](#development--testing) · [Project Structure](#project-structure)
- [License](#license) · [Credits & Sources](#credits--sources) · [Contributing](#contributing)

## Overview

*Stronghold Protocol: Alliance* combines auto-chess and tower defense: during the Rest Phase, recruit operators, place formations, and equip items at the Dispatch Center; during combat, operators deploy automatically to hold off enemy waves from the Red Gates, while leaked enemies cost LP. This project recreates the mode in the browser using rules and values checked against official data tables and PRTS.

- **Solo Simulation** (single player) and **Team Simulation** (1–4 player **co-op**, no PvP; empty seats can be filled with AI teammates).
- Powered by a lightweight Node.js server: **combat simulates inside each player's browser** (just like the official mode), while the server handles economy and rounds — a low-power mini-PC or VPS can easily host.
- **Languages & Startup Picker**: Defaults to **English** and prompts first-time visitors on startup with a language picker (`English`, `中文`, `日本語`, `한국어`, `繁體中文`, plus community packs), saving your choice in the browser while preserving full Chinese UI and game-data support.
- Current version `0.4.0`: adds official release *Regulation: Sequence I* (`规程·序列Ⅰ`, launched Nov 8, now the lobby default): Solo Regulation Levels 1–20 and Blitz Simulation, Directives, 5-slot Equipment Bay, per-match Alliance Draft pool, official battlefield scenes, and seasonal visuals; plus UI Themes (including official themes; "Almighty" Closure theme pack imported in Settings), CN 2.7.91 operators, and many fixes. Five official versions are supported; see [CHANGELOG.md](CHANGELOG.md).

## Features

- **Complete Match Loop**: Match Briefing -> Strategy Draft (40 Strategies) -> 14 Rounds -> Ending Titles; in Perilous and above, meeting conditions unlocks Round 15 *Hidden Core*.
- **4 Difficulties**: Standard / Perilous / Dire / Ultimate, each with separate Solo and Team parameters taken from official data.
- **Rest Phase**: Recruit, refresh, freeze, and upgrade the Dispatch Center; Bench and temporary Bench; drag from Bench onto the board to deploy and choose facing with the **Facing Wheel**. Team Simulations share the operator pool.
- **Elite Promotion**: 3 copies of the same operator automatically promote into an **Elite**, granting one free higher-tier recruitment.
- **Operators & Loadout**: 112 recruitable operators (+ Elites) with skills, talents, and Attributes; customize carried skills (all 283 skills implemented) and Elite modules pre-match, or toggle to the event-style Card View (`Squad Allocation`).
- **Alliances & Stacks**: 23 Alliances (8 core faction Alliances + add-on Alliances), stacks persist all match up to 999 per Alliance.
- **Equipment & Improv**: Equipment and Arts items combine from duplicates or grant extra Alliance effects in special pairings; **equipped items are locked onto the operator**. Key rounds open **Improv choices** (equipment, Funds, operators, stacks, bounties, etc.).
- **Automated Combat**: Skills trigger using official trigger rules; blocking works by contact radius and passes seamlessly when a blocker falls; Elemental Injury and Elemental Bursts; player-placed summons; shift force/weight physics; downed operators remain on their tile with a redeploy countdown.
- **Terrain & Enemies**: Roadblocks, Firing Platforms, Originium Flow Generators, Mire, Thermal Vents, Rising Tide, aerial and Low-Altitude Hovering enemies, and Bounty enemies.
- **Unite**: When someone leaks enemies while a teammate achieves a flawless clear, the flawless teammate's squad deploys to intercept the leaked enemies.
- **Final Assault & Hidden Core**: Two players share one boss battlefield while the whole team chips down one shared boss HP bar; 10 enemy Leaders, ~5×3-tile hitboxes for giant Leaders, and official hit-cap mechanics.
- **Results**: Official-style personal combat report and Team Summary, **Protocol Certifications** (official 60 levels + Daily Defense Target tracked locally), and 6 ending titles (*Bastion Star*, *Undying Alliance*, *Rock Solid*, etc.).
- **Reconnect & Resume**: Team Simulation players can **reconnect within 10 minutes** (your existing formation auto-battles while offline, or hand control over via "AFK AI"); Solo Simulation progress saves in the same browser for **24 hours**.
- **UI Polish**: When enemies leak, the top bar marks pending LP loss in red with `−N` (deducted on settlement); clicking, dragging, and equipping snap to ground tiles; purchasing, upgrading, and **Improv choices** require two clicks to confirm; solo matches have untimed prep phases.
- **Visuals & Audio**: Real Spine chibis, official BGM & SFX, emotes (6 packs × 6), battle VFX, and optional official 3D board (with textures extracted from a local game client).
- **Desktop & Mobile**: Touch drag-and-drop and long-press details, landscape recommended; lower quality presets in Settings; Screen Margins ("Notch / Curved Screen Fit") and UI Scale controls for mobile devices.

## Quick Start

### Option 1: Release Bundles (Recommended)

Two bundles are available on [Releases](../../releases/latest) with identical code and dependencies. Existing `0.2.x` installs can upgrade using just the small update zip:

- **Full Bundle** `Stronghold-Protocol-v<version>.zip` (~800 MB, ~1.16 GB extracted): includes all artwork/audio (CN/JP/EN/KR and regional operator voice lines, official 3D board textures, official battlefield scenes, and official battle VFX) — unzip and play immediately offline. **Recommended.**
- **Lite Bundle** `Stronghold-Protocol-v<version>-lite.zip` (~25 MB): omits art assets; automatically downloads art, Spine models, audio, fonts, emotes, and tutorial images (~720 MB, resumable) from public mirrors on first startup. Local-client extras like the 3D board are excluded (`node tools/setup.mjs --scenes` can fetch/extract scenes locally).
- **Update Bundle** `Stronghold-Protocol-v<version>-update.zip` (available from `0.2.1+`, typically a few MB): contains only files changed from earlier `0.2.x` releases. Stop the server (`scripts\install-service-windows.ps1 -Stop` if running as a service), merge `Stronghold-Protocol` over your existing folder replacing matching files (use copy/paste on Windows; on macOS use `unzip -o` rather than Finder drag-and-drop — see [docs/DEPLOY.md](docs/DEPLOY.md)), and launch normally. Startup verifies files and removes deprecated ones. For fresh installs, use the Full or Lite bundle.

Both bundles include runtime/deployment scripts plus plugin creator tools, templates, Schemas, plugin docs, and combat test helpers. Complete dev test suites and design docs remain in the source repo.

1. **Install Node.js 22 or 24 (LTS)**
   - Windows: run `winget install OpenJS.NodeJS.LTS` in PowerShell, or download from <https://nodejs.org/en/download>.
   - macOS: `brew install node@22` or use the official installer.
   - Linux: distro package manager, `nvm`, or `fnm`.
2. **Download**: grab the latest Full (or Lite) zip from [Releases](../../releases/latest) and extract to a short path (avoid OneDrive-synced folders on Windows).
3. **Start**
   - Windows: double-click **`scripts\start-windows.bat`**. Click "Run" if warned, and allow **Private networks** in the Windows Firewall prompt.
   - macOS / Linux: run `./scripts/start.sh` (or `bash scripts/start.sh`) inside the extracted folder.
4. Your browser opens `http://localhost:3000` automatically. Share the LAN address printed in the terminal with friends on the same network. Close the window (or press `Ctrl+C`) to stop.

### Option 2: Run from Source

```bash
git clone https://github.com/Student-Institution-of-Mihoyo-Players/MiHoYo-Stronghold-Protocol.git
cd MiHoYo-Stronghold-Protocol
npm install        # installs deps (postinstall copies pixi / preact / three to public/vendor)
npm run setup      # verifies environment and downloads ~720 MB of art/audio from public mirrors (resumable)
npm start          # starts server: http://localhost:3000
```

You can also run the launcher scripts directly (`scripts\start-windows.bat` on Windows, `scripts/start.sh` on macOS/Linux): on first run they install dependencies, fetch assets, start the server, and open the browser. All five official versions are enabled by default (`Regulation: Sequence I` selected in lobby, switchable via top-right "Version"). Set `SP_VERSIONS=act2autochess` to restrict to Season 2 Part 2 only (see [docs/DEPLOY.md](docs/DEPLOY.md) §11).

- **Local Client Assets (Optional)**: Official 3D boards, official battle VFX (`0.3.0`), certain HUD icons (comms button/emote frames, module icons), Heated/Blaze Originium Slugs, and 39 summon models can be extracted from a local *Arknights* PC client (Windows native, or CrossOver / PlayCover on macOS). `npm run setup` prompts to extract if a client is detected (requires Python 3.8+, installs into isolated `.venv-extract`); re-run later with `node tools/setup.mjs --local` or `--game "<path>"`. Without a client, clean fallbacks are used (2D board, matching icons, tinted slugs, summon portraits). Headless Linux VPS servers can copy `public/assets/local/` and `data/local-assets.json` from a matching Full Bundle (see [docs/DEPLOY.md](docs/DEPLOY.md)).
- Asset downloads try GitHub first and automatically fall back to jsDelivr mirrors on failure.
- Run `npm run doctor` (`node tools/doctor.mjs`) anytime to diagnose Node version, asset completeness, occupied ports, LAN IPs, and firewall rules.

### System Requirements

| Component | Requirement |
|---|---|
| Host Machine | Windows / macOS / Linux, Node.js 22 or 24 (LTS); ~1.2–1.4 GB disk space (~1.16 GB for Full Bundle extracted); ~100 MB idle RAM + a few MB per match |
| Players | Modern WebGL-capable browser (Chrome / Edge / Firefox / Safari), desktop, phone, or tablet (landscape) |
| Network | First load downloads tens of MB of assets per player (cached in browser afterward); match traffic is tiny. Players who already have assets can open **Download Manager -> Import Asset Pack** on the title screen to import an asset zip, Full Bundle zip, or local `public/assets` folder over HTTPS / `localhost` ([docs/DEPLOY.md](docs/DEPLOY.md) §2.5) |

On weak GPUs, lower quality in **Settings**, or append `?board=2d` (force 2D board) or `?render=fallback` (non-WebGL fallback) to the URL.

### Ports & Configuration

Listens on **TCP 3000** by default. Pass `--port 3001` or set `PORT` to change it. To pin an Alliance Key on a private server, pass `--room-code ARK1` (`npm start -- --room-code ARK1`); this lasts for the current process only.

| Env Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Listening port |
| `HOST` | `::` | Bind address (`::` dual-stack IPv6+IPv4; `0.0.0.0` IPv4 only; `127.0.0.1` loopback behind reverse proxy) |
| `SP_COMBAT` | `client` | `client`: players simulate combat locally in-browser (minimal server CPU); `server`: server simulates & streams |
| `SP_VERIFY` | `off` | Server re-verification of client combat results: `off` / `sample` (~1/8) / `all` (higher CPU) |
| `SP_BOT_REHEARSAL` | unset (server) | `host`: lets room host's browser rehearse AI teammate placements in a Worker; unset/`server` stays on server. Gameplay-plugin rooms stay on server |
| `SP_P2P` | unset (off) | Set `1`/`true` to relay signed public state (`m.public`) over WebRTC in Team rooms with WebSocket watchdog fallback ([docs/DEPLOY.md §2.6](docs/DEPLOY.md#26-p2p-public-state-relay)) |
| `SP_P2P_ICE_SERVERS` | `[]` | Optional STUN/TURN JSON array when `SP_P2P` is enabled ([docs/DEPLOY.md §2.6](docs/DEPLOY.md#26-p2p-public-state-relay)) |
| `TRUST_PROXY` | `auto` | Trust `X-Forwarded-For`: `auto` (loopback/LAN proxies only), `1` (always), `0` (never) |
| `DEBUG` | empty | Set non-empty for verbose logs |
| `SP_NO_BROWSER` | empty | Set `1` to prevent launcher scripts from opening a browser automatically |
| `SP_BOT_EMOTES` | empty | AI teammate reactive emotes during matches; set `0` to disable globally |
| `SP_ASSET_INDEX` | empty | Content-hashed asset URLs for long-term browser caching (enabled by default since `0.2.6`, cached in `.cache/asset-hashes.json`); set `0` to disable |
| `SP_VERSIONS` | unset (all 5 official versions enabled) | Restrict enabled official versions (`act2autochess` hides the version picker; or comma-separated IDs like `act1autochess,act2autochess@V2_1`). `SP_VERSION_DEFAULT` sets default; `SP_MAX_VERSION_HOSTS` caps child processes. See [DEPLOY.md](docs/DEPLOY.md) §11 |
| `SP_BOT_STRATEGY_SEATS` | unset | Per-seat AI strategy overrides: comma-separated `seat:id` (`0–3`), e.g. `1:ioleta,3:adaptive`; validated on startup. See [BOT_STRATEGIES.md](docs/BOT_STRATEGIES.md) |
| `SP_BOT_STRATEGY` / `SP_EXTERNAL_AI_*` / `SP_LLM_*` | unset (built-in AI) | External AI & advisor modes are dev-branch only; release bundles and Docker images ignore them and log one notice. See [DEPLOY.md](docs/DEPLOY.md) |

`--room-code` takes a 4-character alphanumeric code (not persisted across restarts; one active room per key). Fixed keys are easier to guess — use only on private/LAN servers.

Examples: macOS/Linux `PORT=8080 npm start`; PowerShell `$env:PORT=8080; npm start`; cmd `set "PORT=8080" && npm start`. Health check: `GET /healthz`.

### Playing with Friends (LAN)

1. Open the page -> enter your nickname -> **Team Simulation** -> **Create Team** (uses your last selected difficulty; host can change difficulty, add/remove AI teammates, or kick players pre-match).
2. Share the 4-letter **Alliance Key**, or copy the invite link `http://<address>:3000/?room=KEY`.
3. Once everyone clicks **Ready**, the host starts the match.
4. Friends on the same Wi-Fi/router open the LAN URL printed in the server console (e.g. `http://192.168.x.x:3000`). If unreachable, check your firewall (allow Private networks on Windows, or run `npm run doctor`); guest Wi-Fi often blocks peer connections via AP isolation.

On refresh or disconnect, Team rooms hold your seat for 10 minutes and Solo runs persist for 24 hours. Rooms and matches live in memory — **restarting the server ends all active matches**.

## Plugins

Supported since `0.3.0`; disabled by default for pure vanilla play.

- **Server Owners**: place plugin folders in `plugins/` or install via `node tools/plugin.mjs install <zip-path-or-https-url>` (remote URLs require `--sha256`). Studio also supports installing from community catalogs and importing Forge workshop packs. Owners can restrict allowed plugins via `plugins/config.json`.
- **Room Hosts**: use the top **Vanilla / Plugins ×N** pill in the room to toggle cosmetic/gameplay plugins, tweak settings, or switch modes. Gameplay plugins sync and hash-verify across all players, mark rooms **Unofficial**, and exclude stats from default totals.
- **Personal Settings**: **Settings -> Cosmetic Plugins / UI Plugins** apply only to your own browser; individual players cannot inject gameplay plugins into someone else's room.
- **Create Your Own**: open the `Studio:` URL printed on startup (`/studio/`) to pick templates, bind official targets, drag-and-drop assets, live-preview, run trial battles/replays, and pack/share plugins. Studio is restricted to localhost/LAN and edits require the studio key.

Script execution is off by default. Owners can enable sandboxed scripts via `SP_PLUGIN_SCRIPTS=sandbox` (`--scripts sandbox`, or `scripts\start-windows-sandbox.bat` on Windows); native trusted mode requires code audit, pinned lock hashes, player consent, and `trusted-force` for public bind addresses. See [docs/DEPLOY.md](docs/DEPLOY.md), [Plugin Beginner Guide](docs/PLUGIN-GUIDE.md), [Plugin Reference](docs/PLUGINS.md), and [Plugin API](docs/PLUGIN-API.md).

## Multiplayer Hosting Options

When friends are not on the same LAN, common setups include (tools listed are examples only with no affiliation; check each provider's docs and terms): see **[docs/DEPLOY.md](docs/DEPLOY.md)** for full instructions (firewalls, startup services, reverse proxies/HTTPS, Docker).

| Method | How it works | Best for |
|---|---|---|
| **Same LAN** | Share the LAN IP printed at startup | Same home, dorm, or office |
| **Virtual LAN Mesh** | Tools like Tailscale, ZeroTier, or EasyTier: host and friends install the client and join the same virtual network, connecting to `http://<virtual-ip>:3000` | Regular friend groups; avoids public internet exposure (cross-region traffic may relay) |
| **Tunnel / Reverse Tunnel** | Only host runs a tunnel client (self-hosted `frp`, temporary `cloudflared tunnel --url http://localhost:3000`, etc.) and friends open the URL | No router access / no public IP (free tiers have lower bandwidth on first asset load) |
| **Cloud VPS / Server** | Run a release bundle or the repo's `Dockerfile` behind Caddy / Nginx with HTTPS | Dedicated always-on hosting across regions |

General notes:

- Optional **P2P Public State Relay** (`SP_P2P=1`, off by default): hands signed `m.public` snapshots to one relay browser to forward over WebRTC. A ~2.5s watchdog still re-sends latest snapshots over each receiver's WebSocket so delivery stays reliable and ordered; private state, inputs, and combat results stay on WebSocket. Works best over HTTPS; opt out per browser via `?p2p=off`. See [DEPLOY.md §2.6](docs/DEPLOY.md#26-p2p-public-state-relay).
- Requires **a single persistent Node.js process + WebSocket** (`/ws`) mounted at the root path `/`; serverless hosts (Vercel) and static hosts (GitHub Pages) will not work. Reverse proxies must forward WebSocket upgrades.
- There is **no account system**: anyone with the URL can join. Keep invite URLs private among friends to reduce both griefing and asset copyright exposure.

## Controls

| Action | How |
|---|---|
| Buy / Upgrade Dispatch Center / Improv choices | Click once to select, click again to confirm (`D` to upgrade) |
| Deploy / Move Operators | Drag from Bench onto a board tile -> drag up/right/down/left on the Facing Wheel and release; release in center or click Cancel to abort. While dragging, units snap to ground tiles under your pointer whenever valid |
| Change Facing | Drag an already-deployed operator back onto its own tile and choose a new direction |
| Sell / Retreat / Discard | Select a unit -> bottom buttons **Sell +1** / **Retreat**, or drag board units back to Bench to retreat. Bench items can only be discarded; **equipped items are locked onto the operator** (returned to Bench on sell or Elite promotion) |
| Equip Items / Arts | Drag item onto an operator's tile (2 slots max; replacing opens a prompt that discards the replaced item); drag Arts onto a tile and pick direction |
| Inspect Details | Right-click or long-press any unit/card (live stats: green = buffed, red = debuffed vs base) |
| Hotkeys | `W` buy hovered shop card · `R` refresh · `F` freeze · `D` upgrade · `Q` retreat / `X` sell (selected first, else hovered) · `Space` ready · `Esc` cancel/close; remappable under **Settings -> Keybindings** ([Playing Guide §11](docs/PLAYING.md#11-hotkeys)) |
| Facing Wheel Keyboard | Arrow keys to preview · `Enter` to confirm · `Esc` to cancel |
| Pause (Solo Simulation) | During combat (including Final Assault / Hidden Core), click **Pause** in the top bar or press `Space`, then click Resume (`Space`); Team Simulation combat cannot be paused |
| Emotes | Bottom-left **Comms** button; swipe/arrow left-right to switch themes (1s cooldown) |
| Lobby Background & Music | Top-left image button in Lobby: 4 generated scenes (Night Patrol / Frostfield / Emberwild / Silence) or custom local image/video/music (stored only in your browser) |
| Spectate | After your combat finishes (or in Rest Phase), click a teammate's portrait on the left -> **Spectate**; non-playing friends can enter an Alliance Key under **Team Simulation -> Spectate** (up to 2 spectator seats per room) |
| Local Stats | Top-right **Stats** on Title/Room, or **Achievement Stats -> Full Stats** in Lobby: win rate, strategy clears, titles, combat totals, and clickable match history (matches abandoned before clearing Round 1 are excluded; [Playing Guide §13](docs/PLAYING.md#13-local-stats)) |
| Profile Portrait Operator | Click **Change Art** on your Room seat card to pick an operator displayed to teammates |

For complete rules, numbers, and tips, see **[docs/PLAYING.md](docs/PLAYING.md)** (or the in-game 📖 Guide button).

## Documentation

| Doc | Contents |
|---|---|
| [CHANGELOG.md](CHANGELOG.md) | Release notes, bug fixes, and verified non-issues per version |
| [docs/PLAYING.md](docs/PLAYING.md) | Complete Player Guide: match flow, economy, recruitment & promotion, placement, Unite, Alliances, Final Assault, titles |
| [docs/PLUGINS.md](docs/PLUGINS.md) · [docs/PLUGIN-GUIDE.md](docs/PLUGIN-GUIDE.md) | Plugin specification, installation & policy; beginner guide, DSL, and studio trial runs |
| [docs/DEPLOY.md](docs/DEPLOY.md) | Deployment Guide: Windows hosting & services, firewalls, mesh LAN / tunnels, reverse proxy + HTTPS, Docker, systemd, troubleshooting |
| [docs/WINDOWS.md](docs/WINDOWS.md) | Windows Portable Bundle: building a zero-install package (`scripts/make-windows-bundle.mjs`), contents, and licensing |
| [docs/DESIGN.md](docs/DESIGN.md) | Architecture & Contracts index (`docs/design/` current rules, `docs/history/` per-release revisions & evidence) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Code Map: server, protocol, shared browser/server sim, directory layout, data flow, Golden safety net, where to start |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contributor Guide: dev setup, tests, fidelity rules, commit/PR conventions, adding Custom Squad operators |
| [docs/SIM.md](docs/SIM.md) | Battle Simulation Engine reference: hooks, SkillSpec format, class defaults |
| [docs/META.md](docs/META.md) | Match & Economy Engine: phase loop, shop, Unite, Final Assault implementation details |
| [docs/DATA.md](docs/DATA.md) | Game data generated from official tables |
| [docs/ASSETS.md](docs/ASSETS.md) | Asset sources, layout, and manifests |
| [docs/I18N.md](docs/I18N.md) | Localization: English default + startup language picker, Chinese msgid architecture, game-text overlays, adding languages ([docs/PACKS.md](docs/PACKS.md)) |
| [docs/BALANCE.md](docs/BALANCE.md) | Difficulty model & measurements |
| [docs/research/](docs/research/00-INDEX.md) | Official rules, data, and UI research notes |

## Development & Testing

```bash
npm run dev                 # node --watch: auto-restart server on edits
npm test                    # unit + integration tests (~3,170 tests; tests missing assets/Chrome auto-skip; bare node --test picks up helpers)
SP_E2E=1 node --test test/ui/mock.e2e.test.js        # browser E2E suite (requires Chrome / CHROME_PATH)
SP_REAL_E2E=1 node --test test/ui/real.e2e.test.js   # browser E2E with real match (requires Chrome + assets)
RENDER_E2E=1 node --test 'test/render/*.browser.test.js'   # renderer tests (some require locally extracted board textures)
GOLDEN_FULL=1 node --test test/golden.test.js           # Golden corpus: seeded battle & bot match digests
node tools/perfbench.mjs --cpu 1,4,6 --profile             # frame-time benchmark in Chrome with CPU throttling (requires Chrome + assets)
```

- Game data is generated from official tables via `npm run build-data` (`tools/build-data.mjs`); never hand-edit `data/*.json`.
- Performance profiler: `/dev/battle-perf.html` runs real battles captured from seeded bot matches (`node tools/capture-specs.mjs` -> `public/dev/perf/`) inside the client runner/renderer with live frame-time stats.
- Pure refactors must not alter `test/golden/*.json`; intentional gameplay changes run `npm run golden:update`, inspect diffs, and commit together ([test/golden/README.md](test/golden/README.md)).
- PRs and pushes to `main` automatically run 16 Ubuntu test shards, full Golden, Node 24 guards, tooling, and server smoke tests (`.github/workflows/ci.yml`); manual Full CI also covers Windows (`.github/workflows/full-ci.yml`).
- See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) to locate where any rule or feature lives.

## Project Structure

| Path | Contents |
|---|---|
| `server/` | Entry `index.js`; Node HTTP static server + WebSocket (`/ws`, under `http/`), lobby, match engine (`match/`), battle sim (`sim/`, shared with browser) |
| `shared/` | Shared constants, network protocol, i18n, plugin manifests/validation |
| `public/` | Browser client (native ESM: PixiJS + pixi-spine, three.js 3D board, Preact + htm UI) |
| `data/` | Official-table generated JSON game data and asset manifest `assets.json` |
| `tools/` | `setup.mjs` / `doctor.mjs`, asset fetcher `fetch-assets.mjs`, data/i18n builders, local client extractor `local-extract/` |
| `scripts/` | Launch scripts (Windows / macOS / Linux), Windows service/bundle helpers |
| `docs/` | Documentation and research |
| `test/` | `node:test` suites |

## License

- **Code**: Original source code in this repository is licensed under **GPL-3.0-or-later** ([LICENSE](LICENSE)), with an additional permission under GPL Section 7 allowing combination with Spine Runtimes in `pixi-spine` ([NOTICE.md](NOTICE.md)).
- **Game assets excluded**: Artwork, audio, text, and game data belonging to *Arknights* (or future third-party IP additions) belong to their respective rights holders and are not covered by GPL. See [Notice](#notice) and [NOTICE.md](NOTICE.md).
- **Third-party components** keep their own licenses: npm packages (`node_modules`), `tools/local-extract/aklz4.py` (BSD-3-Clause), and fonts. Full list: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Credits & Sources

- Game Data: [Kengxxiao/ArknightsGameData](https://github.com/Kengxxiao/ArknightsGameData).
- Asset Sources: [yuanyan3060/ArknightsGameResource](https://github.com/yuanyan3060/ArknightsGameResource), [fexli/ArknightsResource](https://github.com/fexli/ArknightsResource), [isHarryh/Ark-Models](https://github.com/isHarryh/Ark-Models), [ArknightsAssets/ArknightsAssets2](https://github.com/ArknightsAssets/ArknightsAssets2); fonts from [TimWangZi/The-font-of-Arknights](https://github.com/TimWangZi/The-font-of-Arknights) and Google Fonts (Noto Sans SC). See [docs/ASSETS.md](docs/ASSETS.md).
- Mechanics Reference: [PRTS Arknights Wiki](https://prts.wiki/).
- LZ4AK Unpacker: `tools/local-extract/aklz4.py` adapted from [isHarryh/Ark-Unpacker](https://github.com/isHarryh/Ark-Unpacker) (BSD-3-Clause via MooncellWiki/UnityPy); Unity asset parsing uses [UnityPy](https://github.com/K0lb3/UnityPy) (MIT).
- Libraries: [PixiJS](https://pixijs.com/) (MIT), [pixi-spine](https://github.com/pixijs/spine) (MIT; bundled Spine Runtime governed by [Spine Runtimes License](https://esotericsoftware.com/spine-runtimes-license)), [three.js](https://threejs.org/) (MIT), [Preact](https://preactjs.com/) + [htm](https://github.com/developit/htm) (MIT), [ws](https://github.com/websockets/ws) (MIT).

Thanks to all maintainers of these projects and Hypergryph for creating the original mode.

## Contributing

Issues (bug reports, rule discrepancies, suggestions) and Pull Requests are welcome:

- Setup, tests, fidelity guidelines, and commit/PR rules: [CONTRIBUTING.md](CONTRIBUTING.md).
- Run `npm test` before submitting and keep relevant docs in sync. Both English and Chinese contributions remain welcome; repository documentation defaults to English while preserving full Chinese support.
- Contributions are licensed under `GPL-3.0-or-later`.
- Never commit game assets (`public/assets/` is gitignored).
- Keep the project strictly non-commercial (no ads, paid tiers, tips/donations, or monetization features).

---

## 中文说明 (Chinese)

本项目最初为《明日方舟》自走棋塔防玩法「卫戍协议：盟约」的**非官方同人网页复刻版**，支持单人及 1–4 人联机合作。本仓库分支（`MiHoYo-Stronghold-Protocol`）计划在此基础上复用确定性战斗模拟与对局后端，逐步演进为 **米哈游 / 《崩坏：星穹铁道》主题版本**的卫戍协议；同时完整保留了现有明日方舟玩法与简体中文支持。

- **语言切换**：首次打开页面时会弹出语言选择窗口（后台默认英文），可一键选择 **中文**、**English**、**日本語**、**한국어** 或 **繁體中文** 并保存在本地浏览器中；随时可在标题页或设置中切换，界面与游戏文本均完整支持官方简体中文。
- **参与贡献**：欢迎提交中文或英文 Issue 与 PR，贡献规范与环境准备见 [CONTRIBUTING.md](CONTRIBUTING.md)。
- **版权与免责**：非官方非商业项目，与鹰角网络、Yostar 及米哈游 / HoYoverse 无任何关联；游戏素材与数据版权归原权利人所有，严禁任何商业用途或盈利行为，完整条款见 [NOTICE.md](NOTICE.md)。
