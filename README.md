# Starhammer (working title)

A deckbuilding card game in our own grim, hand-painted sci-fi universe. Everything here is a work in progress.

- **Board with moodboards, art and notes:** https://www.figma.com/board/1auE9vUOZyfvQ53WSZKPnd
- **Play the block-out in your browser:** https://felipeggrod.github.io/starhammer/
- **Its code:** [`demo/`](demo)
- **Design notes:** [`docs/DESIGN.md`](docs/DESIGN.md)
- **Using an AI assistant?** Point it at [`AGENTS.md`](AGENTS.md)

![Bazaar-style screen mockup](docs/art/screen_bazaar_b.jpg)

## Play the block-out

**[Play it here](https://felipeggrod.github.io/starhammer/)**, no install needed. It works best on a computer.

To run it from the code, you need [Node.js](https://nodejs.org) 22.18 or newer.

```sh
git clone https://github.com/felipeggrod/starhammer.git
cd starhammer/demo
npm install
npm run dev
```

Open the address it prints.

### How to play

1. Buy units with scrip and put them in your row. Click a card and then a spot, or drag it.
2. Fit items to your units. Each unit has one weapon, one armor and one implant slot.
3. Press **Fight**. Units charge up and strike the enemy across from them on their own. When a side has no units left, its hull takes the hits.
4. Clear 8 days before you lose 3 lives. You see the enemy before each fight, so plan against it.

### Combos to try

- **Choirfurnace** full of items, with **Bellows Cantor** beside it: every item counts several times.
- **Understudy's Mask** makes its wearer count as every faction, so it can switch on a bonus or gain the King's power.
- **Widow's Oath** on a tough unit, surrounded by cheap **Indentured Riflemen** who are meant to die.
- **Reliquary Strider** in the middle: each strike charges both neighbours.

The numbers, art and layout are placeholders.
