const SPEED = 'plugin:hsr-aglaea:weave-speed';
const SLASH = 'plugin:hsr-aglaea:garmentmaker';

function clearThread(thread) {
  thread.target = null;
  thread.stacks = 0;
  thread.pair = 0;
}

function cutThread(battle, unit) {
  clearThread(unit.mem.aglaea);
  battle.removeBuff(unit, SPEED);
}

function weave(battle, unit, target, hit) {
  const thread = unit.mem.aglaea;
  // The attack loop aggregates body hits after HP settlement, then reports splash,
  // chains and any extra targets separately. Only its first body target can weave.
  if (hit.kind !== 'main' || hit.attackId === thread.lastAttack || !unit.alive) return;
  thread.lastAttack = hit.attackId;
  if (thread.target && thread.target !== target) {
    cutThread(battle, unit);
  }
  if (hit.dealt <= 0 || !target.alive || target.side !== 'enemy') return;
  const continuing = thread.target === target;
  thread.target = target;
  if (continuing) thread.stacks = Math.min(6, thread.stacks + 1);
  battle.addBuff(unit, {
    key: SPEED, duration: 3, mods: { aspd: 6 * thread.stacks },
    onExpire() { clearThread(thread); },
  });
  if (!continuing || !unit.skill.active) return;
  thread.pair++;
  if (thread.pair < 2) return;
  thread.pair = 0;
  battle.fx('plugin', { x: target.x, y: target.y, id: target.id, skill: SLASH });
  battle.dealDamage({ source: unit, target, type: 'arts', amount: unit.s.atk * 0.5,
    isSkill: true, isAttack: false, tags: ['skill', 'aglaea:garmentmaker'] });
}

export default function setup(sp) {
  sp.kits.register('char_x_hsr_aglaea_one', () => ({
    trait: { onEachHit: weave },
    skill: {
      kind: 'duration', allyTargets: false,
      onEnd({ unit }) { unit.mem.aglaea.pair = 0; },
    },
    install(battle, unit) {
      const thread = unit.mem.aglaea = { target: null, stacks: 0, pair: 0, lastAttack: 0 };
      battle.on('death', ({ unit: departed }) => {
        if (departed === unit || departed === thread.target) cutThread(battle, unit);
      }, { owner: unit });
    },
  }));
}
