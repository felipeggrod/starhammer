// The run between fights: shop, money, moving cards, and who you fight each day.
import { ITEMS, UNITS } from './cards.ts';
import type { Card, ItemDef, Slot, UnitDef } from './cards.ts';
import { SLOTS } from './battle.ts';
import type { Board, Side } from './battle.ts';

export const DAYS = 8;
export const LIVES = 3;
export const REROLL = 1;

export type Rng = () => number;
export function rng(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(r: Rng, list: T[]) => list[Math.floor(r() * list.length)];

/** Where a card is: in the shop, on the board, or fitted to a unit. */
export type Ref =
  | { at: 'shop'; index: number }
  | { at: 'board'; pos: number }
  | { at: 'item'; pos: number; slot: Slot };

export class Run {
  day = 1; lives = LIVES; wins = 0; scrip = 11;
  board: Board = Array(SLOTS).fill(null);
  shop: (Card | null)[] = [];
  enemy: Board = [];
  readonly seed: number;
  private r: Rng;

  constructor(seed: number) {
    this.seed = seed;
    this.r = rng(seed);
    this.stock();
    this.enemy = makeEnemy(this.day, rng(seed * 1000 + this.day));
  }

  get over() { return this.lives <= 0 || this.day > DAYS; }

  private stock() {
    // Big units show up from day 3, once they are affordable.
    const units = UNITS.filter(u => u.cost <= 4 + this.day);
    this.shop = [pick(this.r, units), pick(this.r, units), pick(this.r, units), pick(this.r, ITEMS), pick(this.r, ITEMS)];
  }

  reroll() {
    if (this.scrip < REROLL) return 'Not enough scrip to reroll.';
    this.scrip -= REROLL;
    this.stock();
  }

  card(ref: Ref): Card | null {
    if (ref.at === 'shop') return this.shop[ref.index];
    if (ref.at === 'board') return this.board[ref.pos]?.unit ?? null;
    return this.board[ref.pos]?.items.find(i => i.slot === ref.slot) ?? null;
  }

  /** Put a card on a board slot. Returns the reason if it can't be done. */
  move(ref: Ref, pos: number): string | undefined {
    const card = this.card(ref);
    if (!card) return 'That card is gone.';
    const here = this.board[pos];
    if (ref.at === 'shop' && card.cost > this.scrip) return `${card.name} costs ${card.cost} scrip. You have ${this.scrip}.`;
    if (card.type === 'item') {
      if (!here) return 'Items go on a unit.';
      if (ref.at === 'item' && ref.pos === pos) return;
      if (here.items.some(i => i.slot === card.slot)) return `${here.unit.name} already has ${card.slot === 'weapon' ? 'a weapon' : card.slot === 'armor' ? 'armor' : 'an implant'}. Move or sell it first.`;
      this.take(ref);
      here.items.push(card);
      return;
    }
    if (ref.at === 'board') {
      [this.board[pos], this.board[ref.pos]] = [this.board[ref.pos], here];
      return;
    }
    if (here) return 'That spot is taken. Pick an empty one, or sell the unit there.';
    this.take(ref);
    this.board[pos] = { unit: card, items: [] };
  }

  private take(ref: Ref) {
    if (ref.at === 'shop') { this.scrip -= this.shop[ref.index]!.cost; this.shop[ref.index] = null; }
    if (ref.at === 'item') { const p = this.board[ref.pos]!; p.items = p.items.filter(i => i.slot !== ref.slot); }
  }

  /** Half price back, rounded up. A unit is sold together with its items. */
  sellValue(ref: Ref) {
    const half = (c: Card) => Math.ceil(c.cost / 2);
    if (ref.at === 'shop') return 0;
    const p = this.board[ref.pos];
    if (!p) return 0;
    if (ref.at === 'item') { const i = p.items.find(x => x.slot === ref.slot); return i ? half(i) : 0; }
    return half(p.unit) + p.items.reduce((n, i) => n + half(i), 0);
  }

  sell(ref: Ref) {
    this.scrip += this.sellValue(ref);
    if (ref.at === 'board') this.board[ref.pos] = null;
    else this.take(ref);
  }

  finish(winner: Side | null) {
    if (winner === 0) this.wins++;
    if (winner === 1) this.lives--;
    this.day++;
    if (this.over) return;
    this.scrip += 6 + this.day;
    this.stock();
    this.enemy = makeEnemy(this.day, rng(this.seed * 1000 + this.day));
  }
}

/** Spends a daily budget on units first, then gear. */
export function makeEnemy(day: number, r: Rng): Board {
  let money = Math.round(4 + day * 5 + day * day * 0.5);
  const units: UnitDef[] = [];
  const count = Math.min(SLOTS, 1 + Math.ceil(day / 1.6));
  while (units.length < count) {
    const can = UNITS.filter(u => u.cost <= money && u.cost <= 4 + day);
    if (!can.length) break;
    const u = pick(r, can);
    units.push(u); money -= u.cost;
  }
  const board: Board = Array(SLOTS).fill(null);
  const from = Math.floor((SLOTS - units.length) / 2);
  units.forEach((unit, i) => { board[from + i] = { unit, items: [] }; });
  for (let tries = 0; tries < 30; tries++) {
    const p = pick(r, board.filter(x => x !== null));
    const fits: ItemDef[] = ITEMS.filter(i => i.cost <= money && !p.items.some(o => o.slot === i.slot));
    if (!fits.length) continue;
    const item = pick(r, fits);
    p.items.push(item); money -= item.cost;
  }
  return board;
}
