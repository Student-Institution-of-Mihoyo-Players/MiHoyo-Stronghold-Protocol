# HSR - March 7th Test

A first HSR shop character for the five room versions listed in `plugin.json`. March is a tier-2 high-ground ranged unit. Frostguard shields the lowest-HP injured ally in her attack range for 30% of her max HP in normal form and 40% in elite form, for up to six seconds.

Edit `data/operator.json` in VS Code. `forms` controls the two sets of stats and ranges. `skills` and `forms.elite.skills` provide the skill values, and `kit.dsl` specifies when to apply the shield. The normal and elite forms share March's avatar, shop portrait, and full illustration from `assets/art/march7/`. The battle model in `assets/spine/march7/` uses the seated rig for `Idle`, all six emotes, `Attack`, and Frostguard (`Skill_1`). The attack release is marked by `OnAttack` at frame 8. The 列车同行（测试） bond is defined in `data/bond.json`.

Open the Studio URL from the server terminal and use **试一场** to check basic attacks. In a solo room, enable the plugin from the room's **插件** panel before starting. If the room already had this plugin enabled, click **重新应用** to load the latest files. Upgrade the shop to level 2 and refresh for March. To see the shield in a match, deploy her on high ground facing an ally who can take damage.

The authoring files in [`local-art/march7-spine-3.8/`](../../local-art/march7-spine-3.8/) include the converted idle rig and combat keyframes. From the repository root, run `node local-art/march7-spine-3.8/build-combat-clips.mjs` to rebuild the model after editing the keyframes. Run `node tools/plugin.mjs pack hsr-march-test` after changing the art or Spine files to refresh the lock, then run `node tools/plugin.mjs check hsr-march-test --strict`.
