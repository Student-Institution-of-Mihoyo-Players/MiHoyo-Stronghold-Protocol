# Aglaea · Golden Thread

Aglaea is a tier-5 melee Charger with one block, Beast Garden and Combo. Enable Currency Protocol and Aglaea in a room on a server with script plugin support. The script implements the character in both her normal and elite forms.

Her first damaging primary strike marks an enemy. Further primary strikes that remove HP from it grant +6 ASPD each, up to +36. Changing targets, losing the enemy, going three seconds without renewing the mark, or leaving the field breaks the thread. Her skill starts with 8 of 16 SP and runs for eight seconds. Every second successful strike against an already marked target during the skill adds one Garmentmaker slash for 50% ATK as Arts damage. Each attack advances the thread once. The Charger profession grants 1 DP per enemy she kills.

## Media and testing

The supplied 1402 chibi rig supplies the idle and expressions. The combat clips, rapier and golden slash are authored for this plugin. Rebuild them with `python3 local-art/aglaea-spine-3.8/build-media.py <1402-directory>`. The avatar, portrait, illustration and enhanced basic attack icon come from the [BWiki character page](https://wiki.biligame.com/sr/阿格莱雅). The four dubs use the character's turn start, return, danger alert, basic attack, ultimate activation, downed and victory recordings from the [BWiki voice catalogue](https://wiki.biligame.com/sr/阿格莱雅/语音). Original game materials belong to their respective rights holders.

Run `node tools/plugin.mjs pack hsr-aglaea`, `node tools/plugin.mjs check hsr-aglaea --strict` and `node tools/plugin.mjs test hsr-aglaea` after changing the plugin. Package local media with `npm run package:plugin-assets -- hsr-aglaea`. Install the matching media archive with `npm run setup -- --no-assets --no-local --no-scenes --plugin-assets <zip-or-directory>`.
