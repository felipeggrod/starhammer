// Every card in the game. To add one, copy an entry and change it.
// Hooks are optional: a card with only numbers works too.
import type { Battle, Fighter } from './battle.ts';

export type Faction = 'tithe' | 'choir' | 'hollow' | 'carnival';
export type Slot = 'weapon' | 'armor' | 'implant';

export interface UnitHooks {
  start?(b: Battle, me: Fighter): void;
  strike?(b: Battle, me: Fighter, target: Fighter): void;
  kill?(b: Battle, me: Fighter): void;
  death?(b: Battle, me: Fighter): void;
  allyDeath?(b: Battle, me: Fighter): void;
  /** Extra power for this unit */
  power?(b: Battle, me: Fighter): number;
  /** Extra power this unit gives to an ally */
  aura?(b: Battle, me: Fighter, ally: Fighter): number;
  /** Multiplies the damage of the coming strike */
  multiply?(me: Fighter): number;
  /** Seconds of charge given to neighbours on every strike */
  hastens?: number;
}

export interface UnitDef {
  type: 'unit'; id: string; name: string; faction: Faction; cost: number;
  atk: number; hp: number; cd: number; text: string; hooks?: UnitHooks;
}

export interface ItemDef {
  type: 'item'; id: string; name: string; slot: Slot; cost: number; text: string;
  power?: number; hp?: number;
  /** Seconds added to the cooldown */
  slow?: number;
  /** Cooldown multiplier: 0.75 means 25% faster */
  speed?: number;
  splash?: number; healOnStrike?: number; revive?: boolean; allFactions?: boolean;
  hooks?: { power?(b: Battle, wearer: Fighter): number };
}

export type Card = UnitDef | ItemDef;

export const FACTIONS: Record<Faction, { name: string; bonus: string }> = {
  tithe: { name: 'Tithe', bonus: 'When a Tithe unit dies, deal 3 to the enemy hull.' },
  choir: { name: 'Forge Choir', bonus: 'Every item on a Choir unit gives it +1 power.' },
  hollow: { name: 'Hollow', bonus: 'Hollow units strike 20% faster.' },
  carnival: { name: 'Carnival', bonus: 'Carnival units ignore the first hit they take.' },
};

export const UNITS: UnitDef[] = [
  { type: 'unit', id: 'rifleman', name: 'Indentured Rifleman', faction: 'tithe', cost: 2, atk: 3, hp: 9, cd: 2,
    text: 'On death, your other units charge 1s.',
    hooks: { death: (b, me) => b.allies(me).forEach(o => b.hasten(o, 1)) } },
  { type: 'unit', id: 'bishop', name: 'Arrears Bishop', faction: 'tithe', cost: 4, atk: 4, hp: 18, cd: 4,
    text: 'When another of your units dies, repair 5 hull.',
    hooks: { allyDeath: (b, me) => { b.hull[me.side] += 5; b.note(me, '+5 hull'); } } },
  { type: 'unit', id: 'walker', name: 'Reliquary Strider', faction: 'tithe', cost: 7, atk: 13, hp: 30, cd: 6,
    text: 'Each strike charges its neighbours by 1s.',
    hooks: { hastens: 1 } },
  { type: 'unit', id: 'cantor', name: 'Bellows Cantor', faction: 'choir', cost: 3, atk: 2, hp: 13, cd: 3,
    text: 'Items on your other units give +1 more power each.',
    hooks: { aura: (_b, _me, ally) => ally.items.length } },
  { type: 'unit', id: 'golem', name: 'Choirfurnace', faction: 'choir', cost: 5, atk: 5, hp: 22, cd: 4,
    text: '+2 power for each item on it.',
    hooks: { power: (_b, me) => me.items.length * 2 } },
  { type: 'unit', id: 'monk', name: 'Fork Adept', faction: 'choir', cost: 2, atk: 2, hp: 10, cd: 2.5,
    text: 'At the start, neighbours gain a 4 shield for each item on them.',
    hooks: { start: (b, me) => b.neighbours(me).forEach(o => { o.shield += o.items.length * 4; }) } },
  { type: 'unit', id: 'hound', name: 'Husk Hound', faction: 'hollow', cost: 3, atk: 4, hp: 10, cd: 2,
    text: 'Starts the fight fully charged.',
    hooks: { start: (b, me) => { me.charge = b.cooldown(me); } } },
  { type: 'unit', id: 'knight', name: 'Vacant Knight', faction: 'hollow', cost: 5, atk: 7, hp: 22, cd: 4,
    text: 'On a kill, gain 3 power and heal 6.',
    hooks: { kill: (b, me) => { me.bonus += 3; b.note(me, '+3 power'); b.heal(me, 6); } } },
  { type: 'unit', id: 'king', name: 'The Unseated King', faction: 'hollow', cost: 7, atk: 8, hp: 28, cd: 5,
    text: 'Your other Hollow units have +3 power.',
    hooks: { aura: (_b, _me, ally) => (ally.unit.faction === 'hollow' || ally.items.some(i => i.allFactions) ? 3 : 0) } },
  { type: 'unit', id: 'swarm', name: 'Understudy Swarm', faction: 'carnival', cost: 4, atk: 3, hp: 12, cd: 3,
    text: 'Copies the base power, health and speed of the unit across from it.',
    hooks: { start: (b, me) => {
      const o = b.across(me);
      if (!o) return;
      me.atk = o.unit.atk; me.cd = o.unit.cd;
      me.maxHp += o.unit.hp - me.unit.hp; me.hp = me.maxHp;
      b.note(me, `Copies ${o.unit.name}`);
    } } },
  { type: 'unit', id: 'duelist', name: 'Intermission Duelist', faction: 'carnival', cost: 3, atk: 4, hp: 11, cd: 3,
    text: 'Its first strike deals triple damage.',
    hooks: { multiply: me => (me.strikes === 0 ? 3 : 1) } },
  { type: 'unit', id: 'moth', name: 'Moth of Many Faces', faction: 'carnival', cost: 4, atk: 4, hp: 17, cd: 3,
    text: 'Each strike steals 1 power from its target.',
    hooks: { strike: (b, me, t) => { if (t.alive && b.power(t) > 0) { t.bonus--; me.bonus++; } } } },
];

export const ITEMS: ItemDef[] = [
  { type: 'item', id: 'rifle', name: 'Dowry Rifle', slot: 'weapon', cost: 2, power: 3, text: '+3 power.' },
  { type: 'item', id: 'cannon', name: 'Organ Cannon', slot: 'weapon', cost: 4, power: 6, slow: 1, splash: 4,
    text: '+6 power, but 1s slower. Strikes also deal 4 to the units beside the target.' },
  { type: 'item', id: 'sword', name: "Widow's Oath", slot: 'weapon', cost: 3, power: 2,
    text: '+2 power, and +3 more for each of your units that has died.',
    hooks: { power: (b, w) => b.fallen[w.side] * 3 } },
  { type: 'item', id: 'collar', name: 'Riveted Collar', slot: 'armor', cost: 2, hp: 12, text: '+12 health.' },
  { type: 'item', id: 'mask', name: "Understudy's Mask", slot: 'armor', cost: 2, hp: 5, allFactions: true,
    text: '+5 health. The wearer counts as every faction.' },
  { type: 'item', id: 'heart', name: 'Borrowed Heart', slot: 'implant', cost: 4, revive: true,
    text: 'The first time the wearer would die, it survives with 1 health.' },
  { type: 'item', id: 'lantern', name: 'Vigil Lantern', slot: 'implant', cost: 3, healOnStrike: 4,
    text: 'The wearer heals 4 after each strike.' },
  { type: 'item', id: 'coil', name: 'Tuning Coil', slot: 'implant', cost: 3, speed: 0.75,
    text: 'The wearer strikes 25% faster.' },
];

export const CARDS = new Map<string, Card>([...UNITS, ...ITEMS].map(c => [c.id, c]));
