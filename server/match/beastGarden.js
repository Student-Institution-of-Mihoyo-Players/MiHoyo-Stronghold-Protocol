// Data-driven Chimera shop state. A garden is declared on a bond record; species and
// battle effects belong to content, while this module owns only the shared economy rules.

export function gardenEntries(gd) {
  return gd.bondIds.flatMap((bondId) => {
    const config = gd.bond(bondId)?.garden;
    if (!config || !Array.isArray(config.species) || !config.species.length) return [];
    return [{ bondId, config }];
  });
}

export function gardenState(ps, bondId) {
  return ps.gardens[bondId] ||= { rewardsGranted: 0, pending: 0, firstGranted: false, inventory: {}, overlays: [] };
}

function pickSpecies(config, rng) {
  const species = config.species.filter((s) => s && typeof s.id === 'string' && s.id && (s.weight ?? 1) > 0);
  return rng.weighted(species, (s) => s.weight ?? 1)?.id ?? null;
}

/** Draw only the visible covers. The shop's underlying slots are never replaced. */
export function drawGardenOverlays(ps, { rolled = false } = {}) {
  for (const { bondId, config } of gardenEntries(ps.gd)) {
    const state = gardenState(ps, bondId);
    const count = ps.shop.slots.length;
    if (state.pending > 0) {
      state.overlays = Array.from({ length: count }, () => pickSpecies(config, ps.m.rngShop));
    } else if (rolled && (ps.bonds[bondId]?.tier ?? 0) >= (config.overlayTier ?? 2)) {
      state.overlays = Array.from({ length: count }, () =>
        ps.m.rngShop.chance(config.overlayChance ?? 0) ? pickSpecies(config, ps.m.rngShop) : null);
    } else if (rolled) {
      state.overlays = Array(count).fill(null);
    }
  }
  if ((ps.isBot || ps.autoplay) && !ps._claimingChimeras) {
    ps._claimingChimeras = true;
    try {
      for (const { bondId } of gardenEntries(ps.gd)) {
        const state = gardenState(ps, bondId);
        let limit = 128;
        // loop-cap: at most 128 automatic claims for this bond.
        while (limit-- > 0) {
          const slot = state.overlays.findIndex(Boolean);
          if (slot < 0 || !claimGarden(ps, bondId, slot)) break;
        }
      }
    } finally { ps._claimingChimeras = false; }
  }
  ps.dirty();
}

export function syncGardens(ps) {
  for (const { bondId, config } of gardenEntries(ps.gd)) {
    const state = gardenState(ps, bondId);
    const earned = Math.floor((ps.layers[bondId] ?? 0) / config.progressGoal);
    if (ps.bonds[bondId]?.active && earned > state.rewardsGranted) {
      state.pending += earned - state.rewardsGranted;
      state.rewardsGranted = earned;
    }
    if (ps.bonds[bondId]?.active && !state.firstGranted) {
      state.firstGranted = true;
      state.pending++;
    }
    if (state.pending && !state.overlays.some(Boolean)) drawGardenOverlays(ps);
  }
}

export function claimGarden(ps, bondId, slot) {
  const entry = gardenEntries(ps.gd).find((g) => g.bondId === bondId);
  const state = ps.gardens[bondId];
  if (!entry || !state || !Number.isInteger(slot) || slot < 0 || slot >= ps.shop.slots.length) return false;
  const id = state.overlays[slot];
  if (!id || !entry.config.species.some((s) => s.id === id)) return false;
  state.inventory[id] = (state.inventory[id] ?? 0) + 1;
  if (state.pending > 0) {
    state.pending--;
    if (state.pending) drawGardenOverlays(ps);
    else state.overlays = Array(ps.shop.slots.length).fill(null);
  } else {
    state.overlays[slot] = null;
  }
  ps.dirty();
  return true;
}

export function gardenView(ps) {
  return gardenEntries(ps.gd).map(({ bondId, config }) => {
    const state = gardenState(ps, bondId);
    const speciesView = (s) => ({ id: s.id, name: s.name, nameEn: s.nameEn,
      description: s.description, descriptionEn: s.descriptionEn, visual: s.visual, roam: s.roam,
      speech: s.battle?.speech, battle: s.battle ? { cadence: s.battle.cadence,
        targetSide: s.battle.targetSide, area: s.battle.area, effect: s.battle.effect } : null });
    const species = config.species.map(speciesView);
    return {
      bondId, progress: ps.layers[bondId] ?? 0, goal: config.progressGoal, pending: state.pending,
      active: !!ps.bonds[bondId]?.active, inventory: { ...state.inventory },
      species,
      overlays: state.overlays.map((id) => species.find((s) => s.id === id) ?? null),
    };
  });
}

/** A Chimera is battle content, never a deployable unit or a shared-pool piece. */
export function gardenBattleInput(ps) {
  const out = [];
  for (const { bondId, config } of gardenEntries(ps.gd)) {
    if (!ps.bonds[bondId]?.active) continue;
    const inventory = gardenState(ps, bondId).inventory;
    for (const species of config.species) {
      const count = Math.min(32, Math.max(0, Math.trunc(inventory[species.id] ?? 0)));
      for (let i = 0; i < count; i++) out.push({ key: `${bondId}:${species.id}:${i}`, bondId,
        speciesId: species.id, visual: species.visual, battle: species.battle });
    }
  }
  return out;
}
