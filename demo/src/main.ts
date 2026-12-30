import { Battle, HULL, SLOTS, TICK } from './battle.ts';
import type { BattleEvent, Fighter } from './battle.ts';
import { FACTIONS } from './cards.ts';
import type { Card, Faction, ItemDef, Slot } from './cards.ts';
import { DAYS, LIVES, REROLL, Run } from './run.ts';
import type { Ref } from './run.ts';

const app = document.querySelector<HTMLDivElement>('#app')!;
const NO_ART = new Set(['collar', 'coil']);
const SLOT_NAMES: Record<Slot, string> = { weapon: 'Weapon', armor: 'Armor', implant: 'Implant' };

const wanted = Number(new URLSearchParams(location.search).get('seed'));
let run = new Run(wanted || newSeed());
let held: Ref | null = null;
let message = '';
let battle: Battle | null = null;
let speed = 1, paused = false, log: string[] = [], timer = 0;

function newSeed() { return 1 + Math.floor(Math.random() * 99999); }
const same = (a: Ref | null, b: Ref) => JSON.stringify(a) === JSON.stringify(b);
const attr = (ref: Ref) => `data-ref='${JSON.stringify(ref)}'`;
const art = (c: Card) => (NO_ART.has(c.id) ? `<div class="art none">${c.name}</div>` : `<div class="art" style="background-image:url(${import.meta.env.BASE_URL}art/${c.id}.jpg)"></div>`);
const kind = (c: Card) => (c.type === 'unit' ? FACTIONS[c.faction].name : SLOT_NAMES[c.slot]);
const style = (c: Card) => (c.type === 'unit' ? c.faction : 'gear');

// ---------- cards ----------

function chip(item: ItemDef, ref: Ref | null) {
  const tip = `${item.name} (${SLOT_NAMES[item.slot].toLowerCase()}): ${item.text}`;
  const image = NO_ART.has(item.id) ? '' : ` style="background-image:url(${import.meta.env.BASE_URL}art/${item.id}.jpg)"`;
  return ref
    ? `<button class="chip ${same(held, ref) ? 'held' : ''}" draggable="true" ${attr(ref)} title="${tip}" aria-label="${tip}"${image}>${image ? '' : item.name[0]}</button>`
    : `<span class="chip" title="${tip}"${image}>${image ? '' : item.name[0]}</span>`;
}

/** A unit on the board, before or during a fight. */
function unitCard(f: Fighter, b: Battle, ref: Ref | null) {
  const slots = (Object.keys(SLOT_NAMES) as Slot[]).map(s => {
    const item = f.items.find(i => i.slot === s);
    return item ? chip(item, ref && { at: 'item', pos: f.pos, slot: s }) : `<span class="chip empty" title="Empty ${s} slot">${SLOT_NAMES[s][0]}</span>`;
  }).join('');
  return `<div class="card ${f.unit.faction} ${ref && same(held, ref) ? 'held' : ''}" data-id="${f.id}" title="${f.unit.name}: ${f.unit.text}">
    <div class="grab" ${ref ? `role="button" tabindex="0" draggable="true" ${attr(ref)} aria-label="${f.unit.name}. ${f.unit.text}"` : ''}>
      ${art(f.unit)}<b class="name">${f.unit.name}</b><p class="rules">${f.unit.text}</p>
      <div class="bar charge"><i></i></div><div class="bar health"><i></i><span></span></div>
      <div class="stats"><span class="power" title="Power"></span><span class="cool" title="Seconds between strikes">${(b.cooldown(f) / 1000).toFixed(1)}s</span></div>
    </div><div class="chips">${slots}</div></div>`;
}

function shopCard(c: Card | null, index: number) {
  if (!c) return '<div class="shop-card sold">Sold</div>';
  const ref: Ref = { at: 'shop', index };
  const numbers = c.type === 'unit' ? `<span>${c.atk} power</span><span>${c.hp} health</span><span>${c.cd}s</span>` : '';
  return `<button class="shop-card ${style(c)} ${same(held, ref) ? 'held' : ''} ${c.cost > run.scrip ? 'dear' : ''}" draggable="true" ${attr(ref)}>
    ${art(c)}<span class="info"><b>${c.name}</b><small>${kind(c)}</small><span class="numbers">${numbers}</span><span class="text">${c.text}</span></span><span class="cost">${c.cost}</span></button>`;
}

// ---------- screen ----------

/** Can the card in hand go on this spot? */
function fits(pos: number) {
  const card = held && run.card(held), there = run.board[pos];
  if (!card) return false;
  if (card.type === 'unit') return !there || held!.at === 'board';
  return !!there && !there.items.some(i => i.slot === card.slot);
}

function row(b: Battle, side: 0 | 1) {
  return Array.from({ length: SLOTS }, (_, pos) => {
    const f = b.fighters.find(x => x.side === side && x.pos === pos);
    const mine = side === 0 && !battle;
    return `<div class="slot ${mine && fits(pos) ? 'fits' : ''}" ${mine ? `data-pos="${pos}"` : ''} ${mine && !f ? `role="button" tabindex="0" aria-label="Empty spot ${pos + 1}"` : ''}>${f ? unitCard(f, b, mine ? { at: 'board', pos } : null) : mine ? '<span>Empty</span>' : ''}</div>`;
  }).join('');
}

function bonuses(b: Battle, side: 0 | 1) {
  return (Object.keys(FACTIONS) as Faction[]).filter(k => b.fighters.some(f => f.side === side && b.synergy(f, k)))
    .map(k => `<span class="bonus ${k}"><b>${FACTIONS[k].name}</b> ${FACTIONS[k].bonus}</span>`).join('') || (side === 0 ? '<span class="bonus">Field two units of one faction to switch on its bonus.</span>' : '');
}

const hullBar = (side: 0 | 1, name: string) => `<div class="hull" data-hull="${side}"><b>${name}</b><div class="bar"><i></i><span></span></div></div>`;

function detail() {
  const c = held && run.card(held);
  if (!c) return `<p>${message || 'Pick a card, then pick where it goes. Or drag it.'}</p>`;
  const sell = held!.at !== 'shop' ? `<button data-do="sell">Sell for ${run.sellValue(held!)}</button>` : '';
  return `<p><b>${c.name}</b> ${message || (c.type === 'item' ? 'Pick a unit to fit it to.' : held!.at === 'shop' ? 'Pick an empty spot.' : 'Pick a spot to move or swap.')}</p>${sell}<button data-do="drop">Cancel</button>`;
}

function render() {
  const focus = document.activeElement?.getAttribute('data-ref');
  const b = battle ?? new Battle(run.board, run.enemy);
  const status = `<header><h1>Starhammer <small>block-out</small></h1>
    <span>Day <b>${Math.min(run.day, DAYS)}</b> of ${DAYS}</span><span>Lives <b>${run.lives}</b> of ${LIVES}</span><span>Wins <b>${run.wins}</b></span><span class="scrip">Scrip <b>${run.scrip}</b></span>
    <a href="?seed=${run.seed}" title="Open this link to play the same run again">Seed ${run.seed}</a></header>`;
  const field = `<main>
    <div class="line">${hullBar(1, 'Enemy hull')}<div class="bonuses">${bonuses(b, 1)}</div></div>
    <section class="row enemy" aria-label="Enemy units">${row(b, 1)}</section>
    <section class="row mine" aria-label="Your units">${row(b, 0)}</section>
    <div class="line">${hullBar(0, 'Your hull')}<div class="bonuses">${bonuses(b, 0)}</div></div></main>`;
  let foot: string;
  if (battle) {
    const result = battle.winner === 0 ? 'You won the day.' : battle.winner === 1 ? 'You lost the day, and a life.' : 'Both ships went down. No life lost.';
    foot = `<footer class="fight"><div class="controls">${battle.done
      ? `<h2>${result}</h2><button class="go" data-do="next">Continue</button>`
      : `<button data-do="pause">${paused ? 'Resume' : 'Pause'}</button>${[1, 2, 4].map(n => `<button data-do="speed" data-n="${n}" aria-pressed="${speed === n}">x${n}</button>`).join('')}<button data-do="skip">Skip to result</button>`}</div><ol class="log"></ol></footer>`;
  } else if (run.over) {
    foot = `<footer class="end"><h2>${run.lives > 0 ? `Run cleared with ${run.wins} wins.` : `Your ship is lost on day ${run.day - 1}, with ${run.wins} wins.`}</h2><button class="go" data-do="new">New run</button></footer>`;
  } else {
    foot = `<footer><div class="controls"><div class="detail" aria-live="polite">${detail()}</div><button data-do="reroll" ${run.scrip < REROLL ? 'disabled' : ''}>Reroll for ${REROLL}</button><button class="go" data-do="fight" ${run.board.some(Boolean) ? '' : 'disabled'}>Fight</button></div>
    <section class="shop" aria-label="Shop">${run.shop.map(shopCard).join('')}</section></footer>`;
  }
  app.innerHTML = status + field + foot;
  update(b);
  if (focus) [...app.querySelectorAll<HTMLElement>('[data-ref]')].find(e => e.dataset.ref === focus)?.focus();
}

/** Refresh the moving parts only, so a fight doesn't rebuild the page every step. */
function update(b: Battle) {
  for (const f of b.fighters) {
    const el = app.querySelector<HTMLElement>(`[data-id="${f.id}"]`);
    if (!el) continue;
    el.classList.toggle('dead', !f.alive);
    el.querySelector<HTMLElement>('.charge i')!.style.width = `${Math.min(100, (100 * f.charge) / b.cooldown(f))}%`;
    el.querySelector<HTMLElement>('.health i')!.style.width = `${(100 * f.hp) / f.maxHp}%`;
    el.querySelector('.health span')!.textContent = `${f.hp}${f.shield ? ` +${f.shield}` : ''}`;
    el.querySelector('.power')!.textContent = String(b.power(f));
  }
  for (const side of [0, 1] as const) {
    const el = app.querySelector<HTMLElement>(`[data-hull="${side}"]`)!, n = Math.max(0, b.hull[side]);
    el.querySelector<HTMLElement>('i')!.style.width = `${Math.min(100, (100 * n) / HULL)}%`;
    el.querySelector('span')!.textContent = String(n);
  }
  const list = app.querySelector('.log');
  if (list) list.innerHTML = log.slice(-7).reverse().map(t => `<li>${t}</li>`).join('');
}

// ---------- fight ----------

const who = (f: Fighter) => `${f.side === 0 ? 'Your' : 'Enemy'} ${f.unit.name.replace(/^The /, '')}`;

function pop(target: Element | null, text: string, cls: string) {
  if (!target) return;
  const el = document.createElement('span');
  el.className = `pop ${cls}`; el.textContent = text;
  target.append(el);
  setTimeout(() => el.remove(), 900 / speed);
}

function show(events: BattleEvent[]) {
  for (const e of events) {
    const at = (f: Fighter) => app.querySelector(`[data-id="${f.id}"]`);
    if (e.kind === 'strike') {
      const el = at(e.from);
      el?.classList.remove('strike'); void (el as HTMLElement)?.offsetWidth; el?.classList.add('strike');
      if (e.to) pop(at(e.to), `-${e.amount}`, 'hit');
      log.push(`${who(e.from)} hits ${e.to ? who(e.to).replace('Your', 'your').replace('Enemy', 'enemy') : e.from.side === 0 ? 'the enemy hull' : 'your hull'} for ${e.amount}.`);
    } else if (e.kind === 'hull') pop(app.querySelector(`[data-hull="${e.side}"]`), `-${e.amount}`, 'hit');
    else if (e.kind === 'death') log.push(`${who(e.who)} dies.`);
    else { pop(at(e.who), e.text, e.kind); if (e.kind === 'note') log.push(`${who(e.who)}: ${e.text}.`); }
  }
}

function start() {
  held = null; message = ''; log = []; paused = false;
  battle = new Battle(run.board, run.enemy);
  render();
  show(battle.events);
  let last = performance.now(), owed = 0;
  clearInterval(timer);
  timer = window.setInterval(() => {
    const now = performance.now(), passed = Math.min(now - last, 500);
    last = now;
    if (!battle || paused) return;
    owed += passed * speed;
    while (owed >= TICK && !battle.done) { owed -= TICK; show(battle.step()); }
    if (battle.done) { clearInterval(timer); render(); } else update(battle);
  }, 50);
}

// ---------- input ----------

function place(pos: number) {
  if (!held) return;
  message = run.move(held, pos) ?? '';
  if (!message) held = null;
  render();
}

function choose(ref: Ref) {
  if (battle || run.over) return;
  const card = held && run.card(held);
  // With something in hand, clicking a unit means "put it here".
  if (card && ref.at !== 'shop' && !same(held, ref) && !(held!.at === 'shop' && card.type === 'unit')) return place(ref.pos);
  message = '';
  held = same(held, ref) ? null : ref;
  render();
}

const actions: Record<string, (el: HTMLElement) => void> = {
  fight: start,
  reroll: () => { held = null; message = run.reroll() ?? ''; render(); },
  sell: () => { if (held) run.sell(held); held = null; message = ''; render(); },
  drop: () => { held = null; message = ''; render(); },
  pause: () => { paused = !paused; render(); },
  speed: el => { speed = Number(el.dataset.n); render(); },
  skip: () => { clearInterval(timer); while (!battle!.done) show(battle!.step()); render(); },
  next: () => { run.finish(battle!.winner); battle = null; render(); },
  new: () => { run = new Run(newSeed()); history.replaceState(null, '', location.pathname); render(); },
};

function press(target: Element) {
  const el = target.closest<HTMLElement>('[data-do], [data-ref], [data-pos]');
  if (!el) return;
  if (el.dataset.do) return actions[el.dataset.do](el);
  if (el.dataset.ref) return choose(JSON.parse(el.dataset.ref) as Ref);
  place(Number(el.dataset.pos));
}
app.addEventListener('click', e => press(e.target as Element));
app.addEventListener('keydown', e => {
  if (e.key === 'Escape' && held) actions.drop(app);
  if ((e.key === 'Enter' || e.key === ' ') && (e.target as Element).getAttribute('role') === 'button') { e.preventDefault(); press(e.target as Element); }
});

app.addEventListener('dragstart', e => {
  const el = (e.target as Element).closest<HTMLElement>('[data-ref]');
  if (!el || battle || run.over) return e.preventDefault();
  held = JSON.parse(el.dataset.ref!) as Ref; message = '';
  e.dataTransfer!.setData('text/plain', '');
  // Only mark the spots. Rebuilding the page here would cancel the drag.
  app.querySelectorAll<HTMLElement>('[data-pos]').forEach(slot => slot.classList.toggle('fits', fits(Number(slot.dataset.pos))));
});
app.addEventListener('dragend', () => { if (held) { held = null; render(); } });
for (const type of ['dragenter', 'dragover'] as const) app.addEventListener(type, e => { if (held && (e.target as Element).closest('[data-pos]')) e.preventDefault(); });
app.addEventListener('drop', e => {
  const el = (e.target as Element).closest<HTMLElement>('[data-pos]');
  if (!el) return;
  e.preventDefault();
  place(Number(el.dataset.pos));
});

render();
