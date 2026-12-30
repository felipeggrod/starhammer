// The fight. No drawing code in here, so it can be tested and re-used on its own.
import type { Faction, ItemDef, UnitDef } from './cards.ts';

export const SLOTS = 6;
export const TICK = 100; // ms of game time per step
export const HULL = 40;
const FATIGUE_AT = 30_000;

export interface Placed { unit: UnitDef; items: ItemDef[] }
export type Board = (Placed | null)[];
export type Side = 0 | 1;

export interface Fighter {
  id: number; side: Side; pos: number; unit: UnitDef; items: ItemDef[];
  atk: number; cd: number; hp: number; maxHp: number;
  bonus: number; shield: number; charge: number;
  strikes: number; alive: boolean; revived: boolean; ignoreHit: boolean;
}

export type BattleEvent =
  | { kind: 'strike'; from: Fighter; to: Fighter | null; amount: number }
  | { kind: 'hull'; side: Side; amount: number }
  | { kind: 'heal' | 'note'; who: Fighter; text: string }
  | { kind: 'death'; who: Fighter };

export class Battle {
  fighters: Fighter[] = [];
  hull: [number, number];
  time = 0;
  done = false;
  /** 0 = player, 1 = enemy, null = draw or still fighting */
  winner: Side | null = null;
  events: BattleEvent[] = [];
  fallen: [number, number] = [0, 0];

  constructor(player: Board, enemy: Board, hull: [number, number] = [HULL, HULL]) {
    this.hull = [...hull];
    ([player, enemy] as const).forEach((board, side) =>
      board.forEach((p, pos) => {
        if (!p) return;
        const hp = p.unit.hp + p.items.reduce((n, i) => n + (i.hp ?? 0), 0);
        this.fighters.push({
          id: side * SLOTS + pos, side: side as Side, pos, unit: p.unit, items: p.items,
          atk: p.unit.atk, cd: p.unit.cd, hp, maxHp: hp, bonus: 0, shield: 0, charge: 0,
          strikes: 0, alive: true, revived: false, ignoreHit: false,
        });
      }));
    for (const f of this.fighters) {
      f.ignoreHit = this.synergy(f, 'carnival');
      f.unit.hooks?.start?.(this, f);
    }
  }

  allies(f: Fighter) { return this.fighters.filter(o => o.alive && o.side === f.side && o !== f); }
  neighbours(f: Fighter) { return this.allies(f).filter(o => Math.abs(o.pos - f.pos) === 1); }
  across(f: Fighter) { return this.fighters.find(o => o.side !== f.side && o.pos === f.pos); }

  /** Two or more units of a faction on one side switch its bonus on. The fallen still count. */
  synergy(f: Fighter, faction: Faction) {
    return isFaction(f, faction) && this.fighters.filter(o => o.side === f.side && isFaction(o, faction)).length >= 2;
  }

  power(f: Fighter) {
    let n = f.atk + f.bonus + (f.unit.hooks?.power?.(this, f) ?? 0);
    for (const i of f.items) n += (i.power ?? 0) + (i.hooks?.power?.(this, f) ?? 0);
    if (this.synergy(f, 'choir')) n += f.items.length;
    for (const o of this.allies(f)) n += o.unit.hooks?.aura?.(this, o, f) ?? 0;
    return Math.max(0, n);
  }

  cooldown(f: Fighter) {
    let cd = f.cd * 1000;
    for (const i of f.items) cd += (i.slow ?? 0) * 1000;
    for (const i of f.items) cd *= i.speed ?? 1;
    if (this.synergy(f, 'hollow')) cd *= 0.8;
    return Math.max(500, cd);
  }

  hasten(f: Fighter, seconds: number) { f.charge += seconds * 1000; }

  heal(f: Fighter, amount: number) {
    const n = Math.min(amount, f.maxHp - f.hp);
    if (n <= 0) return;
    f.hp += n;
    this.events.push({ kind: 'heal', who: f, text: `+${n}` });
  }

  note(who: Fighter, text: string) { this.events.push({ kind: 'note', who, text }); }

  hitHull(side: Side, amount: number) {
    this.hull[side] -= amount;
    this.events.push({ kind: 'hull', side, amount });
  }

  target(f: Fighter) {
    return this.fighters
      .filter(o => o.alive && o.side !== f.side)
      .sort((a, b) => Math.abs(a.pos - f.pos) - Math.abs(b.pos - f.pos) || a.pos - b.pos)[0] ?? null;
  }

  damage(from: Fighter, to: Fighter, amount: number) {
    if (!to.alive || amount <= 0) return;
    if (to.ignoreHit) { to.ignoreHit = false; this.note(to, 'Missed'); return; }
    const blocked = Math.min(to.shield, amount);
    to.shield -= blocked;
    to.hp -= amount - blocked;
    if (to.hp > 0) return;
    if (!to.revived && to.items.some(i => i.revive)) {
      to.revived = true; to.hp = 1; this.note(to, 'Refuses to die');
      return;
    }
    to.hp = 0; to.alive = false;
    this.fallen[to.side]++;
    this.events.push({ kind: 'death', who: to });
    if (this.synergy(to, 'tithe')) this.hitHull(from.side, 3);
    to.unit.hooks?.death?.(this, to);
    for (const o of this.allies(to)) o.unit.hooks?.allyDeath?.(this, o);
    if (from.alive) from.unit.hooks?.kill?.(this, from);
  }

  private strike(f: Fighter) {
    const to = this.target(f);
    const amount = this.power(f) * (f.unit.hooks?.multiply?.(f) ?? 1);
    f.strikes++;
    this.events.push({ kind: 'strike', from: f, to, amount });
    if (!to) this.hitHull(f.side === 0 ? 1 : 0, amount);
    else {
      const splash = f.items.reduce((n, i) => n + (i.splash ?? 0), 0);
      const beside = splash ? this.neighbours(to) : [];
      this.damage(f, to, amount);
      for (const o of beside) this.damage(f, o, splash);
      f.unit.hooks?.strike?.(this, f, to);
    }
    for (const o of f.unit.hooks?.hastens ? this.neighbours(f) : []) this.hasten(o, f.unit.hooks!.hastens!);
    for (const i of f.items) if (i.healOnStrike) this.heal(f, i.healOnStrike);
  }

  /** Advance one step. Returns what happened, for the screen to show. */
  step(): BattleEvent[] {
    this.events = [];
    if (this.done) return this.events;
    this.time += TICK;
    // Take turns at going first, so neither side gains from being listed first.
    const first = (this.time / TICK) % 2;
    const order = [...this.fighters].sort((a, b) => (a.side === first ? 0 : 1) - (b.side === first ? 0 : 1) || a.pos - b.pos);
    for (const f of order) if (f.alive) f.charge += TICK;
    for (const f of order) {
      if (!f.alive || f.charge < this.cooldown(f)) continue;
      f.charge = 0;
      this.strike(f);
    }
    if (this.time > FATIGUE_AT && this.time % 1000 === 0) {
      const n = (this.time - FATIGUE_AT) / 1000;
      this.hitHull(0, n); this.hitHull(1, n);
    }
    const [a, b] = this.hull;
    if (a <= 0 || b <= 0) {
      this.done = true;
      this.winner = a <= 0 && b <= 0 ? null : a <= 0 ? 1 : 0;
    }
    return this.events;
  }
}

export function isFaction(f: Placed, faction: Faction) {
  return f.unit.faction === faction || f.items.some(i => i.allFactions);
}
