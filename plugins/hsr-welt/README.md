# HSR · Welt Yang

Welt is a tier-3 high-ground Core Caster with the Support bond (助力). His ranged attacks deal Arts damage. Gravitational Shock rolls a 25% chance to stun a surviving enemy for 0.8 seconds whenever Welt successfully deals Arts damage.

Gravitational Singularity automatically casts when Welt has 18 SP and a target in range. He starts with 12 SP. The black hole stays where the priority enemy was at cast time. For five seconds, targetable enemies within 1.5 tiles have 45% lower movement speed. Enemies entering the area are picked up by the next pulse. The ground ring shows the slow area and the accretion disk and lensed-light arcs are drawn procedurally. Both regular and elite Welt use the same kit. Balance, rarity and bond are provisional ([ASSUMED]).

## Play

Enable **HSR · Welt Yang** in the room's Plugins panel. Reach shop level 3, refresh for Welt, then deploy him on high ground facing the approaching enemies. For a quick check, run the dummy scenario in Plugin Studio and replay the battle past six seconds.

The supplied Welt chibi Spine pose was rendered to a transparent full-body image and a cropped avatar. The battle currently uses the game's avatar fallback. The local PNGs and Ogg files are Git-ignored. To restore the artwork and Chinese voices to a clean checkout, extract `hsr-welt-1.0.0-assets.zip` into `plugins/hsr-welt/`. To install the complete local plugin ZIP, use `node tools/plugin.mjs install <path-to-zip>` with this fork's renderer and simulation changes present.

## Chinese battle voices

The local plugin uses six clips from the [Fandom Chinese voice-over index](https://honkai-star-rail.fandom.com/wiki/Welt/Voice-Overs/Chinese). The first operator to deploy speaks the opening line if it is Welt. On each black hole cast, the voice bank picks one of three variants: Ultimate Unleash at normal speed, Ultimate Unleash at 2×, or Ultimate Activate. The 2× clip is a voice variant. Perfect battle results use Battle Won if Welt is selected as the settlement speaker.

Choose **Chinese** in the voice settings and reapply the plugin in a room that already had it enabled. The basic attack line uses SFX volume. Opening, skill, and settlement lines use voice volume.

The media ZIP contains the files under `assets/art/welt/` and `voice/`. Run `node tools/plugin.mjs pack hsr-welt --zip` after replacing media to refresh the lock and local installation ZIP.
