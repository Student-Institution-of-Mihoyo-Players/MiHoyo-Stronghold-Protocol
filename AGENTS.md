# AGENTS.md

Entry point for AI coding assistants (Codex, Claude Code, Cursor, Copilot …) working on this repository. It only
indexes the existing documents and their hard rules; when this file and a linked document disagree, the document wins.
Human contributors: [CONTRIBUTING.md](CONTRIBUTING.md) is the same material in full.

## What this is

A non-commercial browser remake originally built for Arknights「卫戍协议：盟约」(*Stronghold Protocol: Alliance*): a Node.js server (economy, rounds, rooms) and a deterministic battle sim shared by the server and the browser.

This fork (`MiHoYo-Stronghold-Protocol`) is evolving into a **MiHoYo / Honkai: Star Rail** edition of Stronghold Protocol — reusing most of the deterministic battle simulation engine and match/economy backend while adding Honkai: Star Rail characters, abilities, effects, and related content. Existing Arknights modes and mechanics aim to stay faithful to the official mode unless intentionally adapted for the fork.

## Read first

1. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — the code map: where things live, data flow, golden results,
   import boundaries, where common changes start.
2. The design team owns Honkai character kits, balance, and gameplay design. Use its approved specs when implementing plugin content.
   Start with the [plugin guide](docs/PLUGIN-GUIDE.md), [plugin reference](docs/PLUGINS.md), and [March 7th example](plugins/hsr-march-test/README.md).
3. The reference for the part you touch: [docs/SIM.md](docs/SIM.md) (battle engine API, hooks, test harness),
   [docs/META.md](docs/META.md) (match flow and economy), [docs/PROTOCOL.md](docs/PROTOCOL.md) (network and client combat),
   [docs/RENDER.md](docs/RENDER.md) (rendering and asset integration), [docs/DATA.md](docs/DATA.md) (generated data),
   [docs/I18N.md](docs/I18N.md) (interface strings), [docs/UI-STYLE.md](docs/UI-STYLE.md) (the look: colour roles, presets), `server/sim/content/kits/README.md` (operator kits).
4. Before editing battle simulation code, read [server/sim/AGENTS.md](server/sim/AGENTS.md) for a short settlement API usage guide.
5. [docs/CI.md](docs/CI.md) — the CI jobs, the test-sharding contract (`ci-shards.json`), how to re-weigh it, the
   timeout policy, and the ways a CI measurement lies.

## Hard rules

- **Formatting.** Use two spaces for JavaScript indentation; do not introduce Tab indentation.
- **Official first.** For the existing Arknights modes, rules come from the official data tables (`.cache/gamedata/excel/` after setup) and
  [PRTS](https://prts.wiki/). A detail no source settles is implemented the simplest way and marked `[ASSUMED]` in the
  code and the PR. Deliberate deviations from the official mode are the maintainer's decision only.
- **Determinism.** `server/sim/` is plain ESM that runs in Node and in browsers: no Node APIs, no `Math.random`, no
  clocks, and no engine-approximated Math functions (use `server/sim/detmath.js`; ESLint and
  `test/sim/detmath.test.js` enforce it).
- **Golden results.** A refactor must not change `test/golden/*.json`. An intended gameplay change runs
  `npm run golden:update` in the same commit, and the commit / PR names every moved scenario and why
  ([test/golden/README.md](test/golden/README.md)).
- **Generated data.** Never hand-edit `data/*.json`: change `tools/build-data.mjs` and regenerate.
- **No game art in git.** `public/assets/` is ignored; never commit extracted or downloaded game files.
- **Plugin media.** Before creating or updating a plugin, read [the plugin author instructions](plugins/AGENTS.md)
  and [plugin asset locations](docs/PLUGINS.md#plugin-asset-locations). Keep plugin-owned runtime media inside its
  plugin folder. For first-party plugins, keep the media Git-ignored and deliver it as a separate release ZIP.
- **Language.** Repository documentation, PRs, and agent defaults use **English** while **preserving full Chinese support** (both in-game UI/data packs and for Chinese-speaking contributors and agents).
- **Interface strings** go through `t('…')` (using Chinese msgids as source keys), with entries in every pack under `public/i18n/`
  (`node tools/i18n.mjs check --all --strict`). The UI defaults to English on first visit and prompts players to choose a language via the startup language picker.
- **Docs follow the code.** Update the engineering reference when implementation contracts change. The design team records gameplay decisions separately. Run `node --test test/docs-consistency.test.js test/docs-paths.test.js`.
- **Branch names and PR titles.** Name branches `[author]/[work-done-by-branch]` using the current user's chosen ID as
  the author. Ask once per user if their ID is unknown. Keep the ID in conversation context or in the Git-ignored
  `.work/branch-author` file for that user. Never commit the ID as a branching preference or use the agent or harness
  name as the author. Use `[PR-type]: [work done by PR]` for PR titles, for example `feat: add March7th plugin`.
- **Commits and PRs**: one topic per PR; a one-line message of what changed (Chinese or English) with the issue number;
  no attribution trailers (`Co-Authored-By:`, `Generated with …`). Follow the [PR template](.github/pull_request_template.md)
  for every PR description, including drafts prepared in chat. The PR description states what, why, the sources,
  the `[ASSUMED]` points, the tests you ran (paste the summary lines) and the golden moves. No ads, payments or other
  monetisation — the project stays non-commercial.

## Verify

Run the tests of what you touched first, then everything before opening the PR:

```bash
node --test test/<area>/<file>.test.js      # targeted
npm run ci                                  # the CI checks locally (tools/ci.mjs): npm test, smoke, lint, imports, types
npm run golden                              # golden results
```

Browser suites are off by default and need Chrome: `SP_E2E=1` (UI), `SP_REAL_E2E=1` (real match, needs assets),
`RENDER_E2E=1`, `SIM_E2E=1` — see CONTRIBUTING.md §2. Battle tests are easiest with the helpers described in
docs/SIM.md (the test harness section) and the patterns in `test/content/op_siege.test.js`.
