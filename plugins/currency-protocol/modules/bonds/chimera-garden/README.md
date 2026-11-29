# Beast Garden (奇兽花园)

This is the first bond module in the shared `currency-protocol` plugin. It owns the bond ID, activation thresholds, counting mode, icon reference, and later the bond-specific preparation/battle implementation.

## Development boundary

Character contributors keep each character in a separate content plugin during development. Each character declares `bond_x_currency_protocol_chimera_garden` and depends on the shared `currency-protocol` plugin for match testing. Do not merge the character files or their art into this folder yet. Consolidation into one player-facing plugin is a later packaging step.

## Initial design

- Count characters on the board (`BOARD`).
- Thresholds: 3 and 6.
- At 3: unlock the Chimera shop. Character purchases add 2 progress; activation grants one Chimera, then each 40 progress grants one more.
- At 6: increase the chance that the special shop appears.

[ASSUMED] The workbook discussion settled on 3/6, +2 progress per purchased character, and a Chimera at activation and every 40 progress. The exact 6-member shop-rate bonus and whether progress is match-wide or per player still need a final numeric/rules pass. This initial module only registers the bond record and icon; shop UI, progress tracking, Chimera inventory, and battle effects are not implemented yet.

No character is bound to this bond yet. That keeps the module reusable and lets future roster entries join the same bond without making March 7th a required member.
