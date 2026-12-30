# Starhammer design notes

Copied from the FigJam board. Where the two disagree, the board is newer.

```text
STARHAMMER (WORKING TITLE)
A deckbuilding card game with MTG-style play and deep deck customization, set in our own hand-painted sci-fi universe. This is a brainstorm: everything here is a proposal and can be changed.

WHERE WE ARE
• Leaning: MTG-style play as the base
• Leaning: wargear slots, veterancy and scars, and rule-bending relics
• Leaning: hand-painted card art, in the vein of MTG and Hearthstone
• Open: core mode, tone, final name
• Parked: corruption (big power now, unpredictable mutation later)

CORE MODE: OPTIONS STILL FLOATING
Solo roguelike: MTG-style battles across a run, with Balatro-style relics
   Good: Small team can build it; wild combos are fine
   Hard: Needs good enemy design
Async PvP: Fight saved copies of other players' decks, like The Bazaar
   Good: PvP without live matches
   Hard: Needs an AI that plays decks well
Live PvP: Closest to real MTG
   Good: Deepest interaction
   Hard: Servers, matchmaking, constant balancing
Score-chaser: Closest to Balatro: build an engine, hit huge numbers
   Good: Simplest to prototype
   Hard: Loses the MTG battlefield
The battle rules below can be tested before we choose, because every mode except the score-chaser uses them.
=====
BATTLE RULES, DRAFT 0
• Each player has a flagship with 20 hull. Reduce the enemy flagship to 0 to win.
• Draw 5 cards to start, then 1 per turn.
• Supply instead of lands: once per turn, play any card face down as supply. No dead draws, but every card you bury is one you gave up.
• Units attack and block as in MTG. Damage on units clears at end of turn.
• Card types: Unit, Wargear, Order (one-shot effect), Site (stays in play), Relic (starts outside the deck).
• To test: do we allow plays on the opponent's turn, or only a few cards marked Ambush?

DECK CUSTOMIZATION
1. The deck
40 cards, up to 3 copies of each, one or two factions. A second faction gives more options but makes supply harder to manage.
2. Wargear slots
Units have up to three slots: weapon, armor, implant. Gear is fitted before battle and belongs to that specific copy.
3. Veterancy and scars
A unit that survives enough battles picks one of two traits. A unit that dies may return with a scar: a drawback that also opens a new option. Two copies of one card can end up completely different.
4. Relics
Five slots for cards that change the rules for your whole deck.
=====
EXAMPLE CARDS
• Indentured Rifleman (Tithe unit, 1/1, cost 1): When this dies, your next unit this turn costs 1 less.
• Bellows Cantor (Forge Choir unit, 2/3, cost 3): Wargear on your other units gives an extra +1 power.
• Vacant Knight (Hollow unit, 5/4, cost 5): When this destroys a unit, it gains one of that unit's keywords.
• Understudy Swarm (Carnival unit, 0/2, cost 2): Enters as a copy of a random unit in either discard pile.
• Ledger of Final Payment (Relic, no cost): You may pay 2 hull instead of 1 supply.
• Cracked Rose Window (Relic, no cost): The third card you play each turn is played twice.

FACTIONS
The Tithe
An empire where people are born owing a debt and serve in war to pay it. Plays as: swarm and sacrifice. Look: bone, gilding, relic boxes, wax-sealed contracts.
Forge Choir
Monks who believe machines wake only when sung to. Plays as: wargear combos. Look: organ pipes, brass, furnace light.
The Hollow
Knights whose armor outlived them, now moved by the things they hunted. Plays as: a few powerful units that grow. Look: empty dark armor, blank eye holes, violet light.
Brood Carnival
Insect-like aliens who treat war as theater and judge a battle by its audience. Plays as: copying, chaos and gambling. Look: masks, costumes, beetle shells.
=====
UNIVERSE AND TONE
Tone is open: fully grim, grim with dark humor, or pulpy and heroic. As with StarCraft, the goal is a familiar feeling with our own history, factions, names and symbols. Avoid close copies of Warhammer or Magic names, icons, unit designs, rules text and card frames. The working title is close to Warhammer, so check it before going public.

ART DIRECTION
• Locked: the style reference sheet (docs/art/style_reference.jpg) sets the look for everything. Clean, hand painted, easy to read.
• Large simple forms, soft matte brushwork, muted colors with one accent, one clear light, a nearly empty background.
• Grit comes from the subject, worn shapes and mood. Never from noise, scratches, grain or extra detail.
• Every design needs one odd, specific idea in a silhouette that reads at small size. No stock archetypes. Benchmarks: the cannon walker, the sword alien, the insect carrying four gas masks.
• Each faction keeps its own palette and lighting.
• Idea: scars and wargear are painted onto the figure, so customization is visible on the card.
Earlier moodboards and concepts on this board show how we got here.

FIRST PROTOTYPE
1. Two 40-card decks, Tithe and Forge Choir, on paper or in a tabletop simulator.
2. Play 10 games using only the battle rules.
3. Add wargear, then relics, then veterancy, one at a time.
4. Keep only what makes players want to rebuild their deck.

QUESTIONS FOR US
• Which core mode do we prototype first?
• Does customization last forever, or only for one run?
• How long is a battle: 5, 10 or 20 minutes?
• Which faction would each of us play first?
• What is the platform, and who does code and art?
```
