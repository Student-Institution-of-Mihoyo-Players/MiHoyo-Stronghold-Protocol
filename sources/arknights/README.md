# Arknights data inputs

The JSON snapshots in this directory preserve the source records used by the existing Arknights modes.
`tools/build-data.mjs` uses the base and version-specific tables to generate `data/`. Asset planning and
the Node battle simulator also read a subset of the base tables. `tools/package.mjs` lists the tables
required in player bundles, and regression tests use additional snapshots.

Follow each record's source metadata when reviewing a data correction. See [DATA.md](../../docs/DATA.md)
for the builder and version profiles. The design team maintains the Honkai character and gameplay specs.
