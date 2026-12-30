# Guide for AI assistants

You are helping two friends explore a card game called Starhammer (working title). Nothing is final. Offer ideas and variations, and don't treat any design, name or number as locked, except the art style below.

## Start here

1. Read [`docs/DESIGN.md`](docs/DESIGN.md) for the rules, factions and open questions.
2. Look at the images in [`docs/art/`](docs/art). They are the latest art from the board.
3. Read `demo/src/cards.ts`. It is the clearest description of how the game plays now.
4. Open the FigJam board if you can: https://www.figma.com/board/1auE9vUOZyfvQ53WSZKPnd

## Reading the board

The board is a canvas, so fetching its URL as a web page returns almost nothing. Use one of these:

- **Figma's own MCP server or connector**, if your user has one connected. The file key is `1auE9vUOZyfvQ53WSZKPnd`.
- **A browser you control.** Open the link, wait for it to load, press `Shift+1` to see everything, then zoom in.
- **Neither?** Use `docs/`, or ask your user for screenshots.

Anyone with the link can edit the board. Look, but don't move, change or delete anything unless your user asks you to.

From top to bottom:

| Area | What it is |
|---|---|
| Top | Early moodboards and concepts. History, not the current look |
| Left | Design notes in four text columns |
| Right | Moodboards for card frames and Magic art from different eras |
| Middle | Card frames. The slim ones with jewel slots are the current ones |
| Lower | Three screen mockups: Bazaar, Magic and Balatro layouts |
| Bottom | The style reference, then the design sheets |

## Art style (locked)

`docs/art/style_reference.jpg` sets the look for everything.

- Clean, hand painted, easy to read. Large simple forms and soft matte brushwork.
- Muted colors with one accent, one clear light, a nearly empty background.
- Grit comes from the subject, worn shapes and mood. Never add noise, scratches, grain or extra detail.
- Give every design one odd, specific idea that reads at small size. No stock archetypes.
- Good examples: the four-legged cannon walker, the hunched alien with a sword, the insect carrying gas masks.
- Bad examples from the same sheet: the skeleton dog and the generic blacksmith. Copy the sheet's finish, not those designs.

### What is in `docs/art/`

| File | What it shows |
|---|---|
| `style_reference.jpg` | The locked style |
| `designs_a.jpg`, `designs_b.jpg` | Two takes on the same eight cards: bishop, golem, adept, king, hound, knight, drop pod, heart |
| `designs_c.jpg` | New takes: rifleman (3), cantor (3), field surgeon (2) |
| `screen_*.jpg` | The three layouts with the A designs |
| `screen_*_b.jpg` | The same layouts with the B designs, plus the first rifleman, cantor and surgeon from C |

No take has been picked yet. This folder can be ahead of the board.

When you generate images, attach that file as the style reference. Don't feed the board's moodboards to image tools: they contain other people's art, and some of it forbids AI use.

Keep names, symbols and unit designs our own. A familiar feeling is the goal, not copies of Warhammer, Magic, StarCraft or The Bazaar.

## The demo

Live at https://felipeggrod.github.io/starhammer/. It does not update by itself: run `npm run deploy` after changing the demo.

TypeScript and Vite, no framework. In `demo/`:

| File | What it does |
|---|---|
| `src/cards.ts` | Every unit, item and faction bonus. **Start here to add or change cards** |
| `src/battle.ts` | The fight. No drawing code |
| `src/run.ts` | Shop, money, moving cards, daily enemies |
| `src/main.ts`, `src/style.css` | The screen |
| `test/battle.test.ts` | Rules tests |
| `test/bot.ts` | Plays 1,500 careless runs and prints win rates |

```sh
npm install
npm run dev        # play it
npm test           # check the rules
npm run build      # type check and build
node test/bot.ts   # check the difficulty after changing numbers
npm run deploy     # update the live page (needs push access)
```

A card needs an entry in `cards.ts` and a picture at `public/art/<id>.jpg`. For a card without a picture, add its id to `NO_ART` in `main.ts`. Special behaviour goes in `hooks`; see the existing cards for examples. Add `?seed=123` to the address to replay the same run.

## Not in the demo yet

Relics, veterancy and scars, one-shot order cards, a hand and deck, and other players' boards. The design notes describe the ideas.
