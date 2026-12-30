import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, SLOTS, TICK } from '../src/battle.ts';
import type { Board } from '../src/battle.ts';
import { CARDS, ITEMS, UNITS } from '../src/cards.ts';
import type { ItemDef, UnitDef } from '../src/cards.ts';
import { DAYS, Run, makeEnemy, rng } from '../src/run.ts';

/** board('walker:cannon+heart', null, 'hound') */
export function board(...spots: (string | null)[]): Board {
  const b: Board = Array(SLOTS).fill(null);
  spots.forEach((s, i) => {
    if (!s) return;
    const [u, gear] = s.split(':');
    b[i] = { unit: CARDS.get(u) as UnitDef, items: (gear?.split('+') ?? []).map(x => CARDS.get(x) as ItemDef) };
  });
  return b;
}
const me = (b: Battle, pos: number) => b.fighters.find(f => f.side === 0 && f.pos === pos)!;
const foe = (b: Battle, pos: number) => b.fighters.find(f => f.side === 1 && f.pos === pos)!;
const finish = (b: Battle) => { while (!b.done) b.step(); return b; };
const run = (b: Battle, seconds: number) => { for (let t = 0; t < seconds * 1000; t += TICK) b.step(); };

test('a unit strikes the enemy across from it after its cooldown', () => {
  const b = new Battle(board('golem'), board('golem'));
  run(b, 3.9); assert.equal(foe(b, 0).hp, 22);
  run(b, 0.1); assert.equal(foe(b, 0).hp, 17);
});

test('with no enemies left, strikes hit the hull', () => {
  const b = new Battle(board('rifleman'), board());
  run(b, 2); assert.equal(b.hull[1], 37);
});

test('items: weapon power, armor health, slower and faster', () => {
  const b = new Battle(board('duelist:cannon+collar+coil'), board('golem'));
  assert.equal(b.power(me(b, 0)), 10);
  assert.equal(me(b, 0).maxHp, 23);
  assert.equal(b.cooldown(me(b, 0)), 3000);
});

test('synergy: Cantor, Choirfurnace and the Choir bonus all count items', () => {
  const alone = new Battle(board('golem:rifle+heart'), board('hound'));
  assert.equal(alone.power(me(alone, 0)), 5 + 3 + 4);
  const choir = new Battle(board('golem:rifle+heart', 'cantor'), board('hound'));
  assert.equal(choir.power(me(choir, 0)), 5 + 3 + 4 + 2 + 2);
});

test('synergy: the mask counts as every faction', () => {
  const b = new Battle(board('king', 'golem:mask'), board('hound'));
  assert.equal(b.power(me(b, 1)), 5 + 2 + 3 + 1 - 1);
  assert.equal(b.cooldown(me(b, 0)), 4000);
});

test('Borrowed Heart saves its wearer once', () => {
  const b = new Battle(board('rifleman:heart'), board('walker'));
  run(b, 6); assert.equal(me(b, 0).hp, 1);
  run(b, 6); assert.equal(me(b, 0).alive, false);
});

test("Widow's Oath grows when allies die", () => {
  const b = new Battle(board('golem:sword', 'rifleman'), board());
  b.damage(me(b, 0), me(b, 1), 99);
  assert.equal(b.power(me(b, 0)), 5 + 2 + 2 + 3);
});

test('Swarm copies the unit across, Hound opens the fight', () => {
  const b = new Battle(board('swarm', 'hound'), board('walker'));
  assert.deepEqual([me(b, 0).atk, me(b, 0).cd, me(b, 0).hp], [13, 6, 30]);
  b.step(); assert.equal(foe(b, 0).hp, 26);
});

test('every fight ends, and neither side is favoured', () => {
  let first = 0, second = 0;
  for (let s = 0; s < 400; s++) {
    const r = rng(s), b = finish(new Battle(makeEnemy(1 + (s % DAYS), r), makeEnemy(1 + (s % DAYS), r)));
    assert.ok(b.time < 60_000);
    if (b.winner === 0) first++; if (b.winner === 1) second++;
  }
  assert.ok(Math.abs(first - second) < 60, `${first} vs ${second}`);
});

test('shop: buying, fitting, moving and selling', () => {
  const run = new Run(1);
  run.scrip = 20;
  run.shop = ['rifleman', 'hound', 'rifle', 'cannon', 'heart'].map(id => CARDS.get(id)!);
  assert.match(run.move({ at: 'shop', index: 2 }, 0)!, /go on a unit/);
  assert.equal(run.move({ at: 'shop', index: 0 }, 0), undefined);
  assert.equal(run.move({ at: 'shop', index: 2 }, 0), undefined);
  assert.match(run.move({ at: 'shop', index: 3 }, 0)!, /already has a weapon/);
  assert.match(run.move({ at: 'shop', index: 1 }, 0)!, /taken/);
  run.move({ at: 'shop', index: 1 }, 1);
  assert.equal(run.scrip, 20 - 2 - 2 - 3);
  run.move({ at: 'item', pos: 0, slot: 'weapon' }, 1);
  assert.equal(run.board[1]!.items[0].id, 'rifle');
  run.move({ at: 'board', pos: 1 }, 0);
  assert.equal(run.board[0]!.unit.id, 'hound');
  run.sell({ at: 'board', pos: 0 });
  assert.equal(run.scrip, 13 + 2 + 1);
  run.scrip = 0;
  assert.match(run.move({ at: 'shop', index: 4 }, 1)!, /costs 4/);
});

test('every card has text and a sensible price', () => {
  for (const c of [...UNITS, ...ITEMS]) assert.ok(c.text && c.cost > 0, c.id);
});
