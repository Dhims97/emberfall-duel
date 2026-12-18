# Emberfall Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Dhims97/emberfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Dhims97/emberfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card duel that runs offline in a desktop browser from
static files — built for the [make.fun "Make the best card game" bounty](https://make.fun/bounty/best-card-game-20261218-0000).

## The game

You duel **the Warden** across a volcanic card table. Both duelists start at
34 ♥ with a 26-card deck of four elements — Flame, Tide, Stone, Gale — told
apart by colour *and* shape. Spend ember (it refills and grows each turn) on
strikes, shields, mends and draws.

- **Read the intent.** The Warden telegraphs its exact next turn — damage,
  shield, healing — planned from its real hand. Guard the big hits, weaken
  them with Ashen Brand / Frostbind, or race it to zero.
- **Chain elements.** Gale→Flame *Wildfire* (+3 damage), Flame→Tide
  *Steam Veil* (+3 healing), Tide→Stone *Mudwall* (+4 shield),
  Stone→Gale *Dustdevil* (draw). A second card of the same element in one
  turn triggers *Resonance* +2. Combo hints glow on the card before you commit.
- **Feel.** Cards deal, fan, lift on hover and slam into the arena; damage
  floats, the table shakes on heavy hits, embers rise, and every sound is
  synthesized with WebAudio — no assets, no network.

Controls: click a card or press **1–8**, **Enter** ends your turn, **R**
restarts, **M** mutes.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No build step,
no dependencies, no network requests.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output and writes `dossier.json` with the vendored
make.fun library in `vendor/makefun-game.ts`.

## Layout

- `game/src/cards.js` — the card pool, elements and combo chains
- `game/src/state.js` — pure rules: decks, ember, resonance, resolution
- `game/src/ai.js` — the Warden's readable, telegraphed planning
- `game/src/render.js` — DOM cards, floaters, banners, the ember table
- `game/src/audio.js` — synthesized sound kit
- `game/src/main.js` — flow, input, title / victory / defeat screens

MIT licensed. Built with an AI agent for make.fun.
