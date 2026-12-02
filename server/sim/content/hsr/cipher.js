import { enemiesInGrid } from '../kits/shared/tier1.js';

export function cipherKit(bb) {
  let patron = null;
  let ledger = 0;
  let mark;
  function select(battle, unit) {
    const candidates = unit.alive && unit.deployed ? enemiesInGrid(battle, unit, null) : [];
    // The list already uses ordinary targeting priority, including stable ties.
    const next = candidates.reduce((best, e) => !best || e.maxHp > best.maxHp ? e : best, null);
    if (patron === next) return patron;
    if (patron && mark) battle.removeBuff(patron, mark);
    patron = next;
    if (patron) {
      const mul = 1 + bb.vulnerability;
      mark = battle.addBuff(patron, { key: 'cipher:' + unit.id + ':patronMark', source: unit, visible: true,
        mods: { physTakenMul: mul, artsTakenMul: mul } });
    }
    return patron;
  }
  return {
    trait: { splashRadius: 1, splashScale: 0.5 },
    install(battle, unit) {
      battle.on('tick', () => select(battle, unit), { owner: unit });
      // Include arrivals and range changes in the interval before the next tick.
      battle.on('hit', ({ target }) => { if (target.side === 'enemy') select(battle, unit); }, { owner: unit });
      battle.on('death', ({ unit: departed }) => {
        if (departed === unit || departed === patron) select(battle, unit);
      }, { owner: unit });
      battle.on('damageApplied', ({ credit, target, dmg, hpRemoved }) => {
        if (target === patron && credit?.side === 'ally' && (dmg.type === 'phys' || dmg.type === 'arts')) {
          ledger += bb.record * hpRemoved;
        }
      }, { owner: unit });
    },
    skill: {
      kind: 'instant', trigger: { rule: 'SEARCH' },
      onStart({ battle, unit }) {
        const main = select(battle, unit);
        if (!main) return;
        const targets = [main, ...battle.foesInRadius(main.x, main.y, 1).filter(e => e !== main)];
        const total = ledger;
        ledger = 0;
        for (const target of targets) {
          battle.applyStrongest(target, 'cipher:weak', { source: unit, duration: 6, value: bb.weak,
            mods: v => ({ dmgDealtMul: 1 - v }) });
          const amount = total * (0.75 / targets.length + (target === main ? 0.25 : 0));
          if (amount > 0) battle.dealDamage({ source: unit, target, amount, type: 'true',
            calculation: 'resolved', attackType: 'NONE', isSkill: true });
        }
      },
    },
  };
}
