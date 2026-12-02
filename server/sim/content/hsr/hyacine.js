const ICA = 'token_x_hsr_hyacine_ica';

// Other max-HP effects preserve HP percentage. After Rain preserves absolute HP
// when its aura enters or leaves, including when another stat modifier is active.
function changeCap(ally, change) {
  const before = ally.s.maxHp;
  const hp = ally.hp;
  change();
  const after = ally.s.maxHp;
  if (before !== after) ally.hp = Math.min(hp, after);
}

export function hyacineKit(bb) {
  let ica = null;
  const cooldown = new WeakMap();
  const affected = new Map();
  function syncAura(battle, unit, allies) {
    const eligible = new Set(allies);
    for (const [ally, buff] of affected) {
      if (eligible.has(ally)) continue;
      changeCap(ally, () => battle.removeBuff(ally, buff));
      affected.delete(ally);
    }
    for (const ally of eligible) {
      if (affected.has(ally) && ally.buffs.includes(affected.get(ally))) continue;
      changeCap(ally, () => affected.set(ally, battle.addBuff(ally, {
        key: 'hyacine:afterRain:' + unit.id, source: unit, mods: { hpMul: 1 + bb.cap },
      })));
    }
  }
  return {
    install(battle, unit) {
      battle.on('deploy', ({ unit: deployed }) => {
        if (deployed !== unit || ica?.alive) return;
        ica = battle.spawnToken(unit, ICA, unit.tileR, unit.tileC, { companion: true, untargetable: true, position: { x: unit.x + 0.32, y: unit.y - 0.22 },
          kit: { trait: { noAttack: true } } });
      }, { owner: unit });
      battle.on('death', ({ unit: departed }) => {
        if (departed === unit && ica?.alive) battle.retreat(ica, { permanent: true, reason: 'expired' });
      }, { owner: unit });
      battle.on('tick', () => {
        if (!ica?.alive) return;
        ica.tileR = unit.tileR;
        ica.tileC = unit.tileC;
        ica.x = unit.x + 0.32;
        ica.y = unit.y - 0.22;
        if (unit.skill.active) syncAura(battle, unit, battle.alliesInGrid(unit).filter(a => a !== ica));
      }, { owner: unit });
      battle.on('damageApplied', ({ source, credit, target, hpRemoved }) => {
        if (!ica?.alive || !unit.alive || (source ?? credit)?.side !== 'enemy' || target.side !== 'ally'
          || target === ica || target.hp <= 0 || hpRemoved <= 0 || !battle.alliesInGrid(unit).includes(target)
          || (cooldown.get(target) ?? 0) > battle.time + 1e-9) return;
        cooldown.set(target, battle.time + 2);
        const healed = battle.heal({ source: ica, target, amount: unit.maxHp * bb.rescue });
        if (healed > 0 && unit.skill.active) battle.applyStrongest(target, 'hyacine:haste', {
          duration: 4, source: ica, value: bb.haste, mods: v => ({ aspd: v }),
        });
      }, { owner: unit });
    },
    skill: {
      kind: 'duration', heal: true, trigger: { rule: 'SEARCH' },
      onStart({ battle, unit }) {
        const allies = battle.alliesInGrid(unit).filter(a => a !== ica);
        syncAura(battle, unit, allies);
        for (const target of allies) battle.heal({ source: unit, target, amount: unit.maxHp * bb.burst });
      },
      onEnd({ battle, unit }) { syncAura(battle, unit, []); },
    },
  };
}
