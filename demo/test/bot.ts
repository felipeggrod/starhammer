// Rough balance check: node test/bot.ts
// A careless shopper buys whatever fits. It should win some runs, not most.
import { Battle, SLOTS } from '../src/battle.ts';
import { DAYS, Run, rng } from '../src/run.ts';

const N = 1500, won = Array(DAYS + 1).fill(0), met = Array(DAYS + 1).fill(0);
let clears = 0, length = 0, fights = 0;
for (let s = 0; s < N; s++) {
  const run = new Run(s), r = rng(s + 9e6);
  while (!run.over) {
    for (let i = 0; i < 60; i++) run.move({ at: 'shop', index: Math.floor(r() * 5) }, Math.floor(r() * SLOTS));
    const b = new Battle(run.board, run.enemy);
    while (!b.done) b.step();
    met[run.day]++; if (b.winner === 0) won[run.day]++;
    length += b.time; fights++;
    run.finish(b.winner);
  }
  if (run.lives > 0) clears++;
}
console.log('win rate by day', won.slice(1).map((w, i) => `${i + 1}:${Math.round((100 * w) / met[i + 1])}%`).join(' '));
console.log(`runs cleared ${Math.round((100 * clears) / N)}%, average fight ${(length / fights / 1000).toFixed(1)}s`);
