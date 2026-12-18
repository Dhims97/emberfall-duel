// Emberfall Duel — pure game state and rules. No DOM here: the renderer reads
// this, the AI plans against it, and the same code resolves both duelists.

import { buildDeck, cardById, CHAINS } from './cards.js';

export const MAX_HP = 34;
export const HAND_LIMIT = 8;

// Small deterministic RNG so ?seed= deals the same duel every time.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffled(ids, rng) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeDuelist(name, rng) {
  return {
    name, hp: MAX_HP, shield: 0,
    deck: shuffled(buildDeck(), rng), hand: [], discard: [],
    ember: 0, maxEmber: 3,
  };
}

export function newDuel(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    rng, turn: 1, phase: 'title', // title | player | foe | won | lost
    player: makeDuelist('You', rng),
    foe: makeDuelist('The Warden', rng),
    intent: null,          // the foe's telegraphed plan for its next turn
    lastElement: null,     // last element the active duelist played this turn
    elementCounts: {},     // elements played this turn, for Resonance
    log: [],
    stats: { dealt: 0, taken: 0, healed: 0, combos: 0, cardsPlayed: 0 },
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.foe, 5);
  return state;
}

export function drawCards(state, who, n) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (who.hand.length >= HAND_LIMIT) break;
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffled(who.discard, state.rng);
      who.discard = [];
    }
    who.hand.push(who.deck.pop());
    drawn++;
  }
  return drawn;
}

// Ember grows as the duel heats up: 3, then +1 every two turns, capped at 6.
export function emberForTurn(turn) {
  return Math.min(6, 3 + Math.floor((turn - 1) / 2));
}

export function startTurn(state, who) {
  who.maxEmber = emberForTurn(state.turn);
  who.ember = who.maxEmber;
  who.shield = 0; // shield only guards through the opponent's turn
  state.lastElement = null;
  state.elementCounts = {};
}

// What a card would do right now, combos included — the UI shows this before
// you play it, and the AI scores its options with the same numbers.
export function previewPlay(state, card) {
  const out = {
    damage: card.damage || 0, heal: card.heal || 0, shield: card.shield || 0,
    draw: card.draw || 0, ember: card.ember || 0, weaken: card.weaken || 0,
    resonance: false, chain: null,
  };
  if ((state.elementCounts[card.element] || 0) >= 1) {
    // Resonance: the second card of an element in one turn hits harder.
    out.resonance = true;
    if (out.damage) out.damage += 2;
    if (out.heal) out.heal += 2;
    if (out.shield) out.shield += 2;
    if (!card.damage && !card.heal && !card.shield) out.draw += 1;
  }
  const chain = state.lastElement && CHAINS[`${state.lastElement}>${card.element}`];
  if (chain) {
    out.chain = chain;
    for (const [k, v] of Object.entries(chain.bonus)) out[k] += v;
  }
  return out;
}

// Resolve one card from `who`'s hand against `target`. Returns an event list
// the renderer turns into floaters, shakes and sounds.
export function playCard(state, who, target, handIndex) {
  const id = who.hand[handIndex];
  const card = cardById(id);
  if (!card || card.cost > who.ember) return null;
  const fx = previewPlay(state, card);
  who.ember -= card.cost;
  who.hand.splice(handIndex, 1);
  who.discard.push(id);
  state.elementCounts[card.element] = (state.elementCounts[card.element] || 0) + 1;
  state.lastElement = card.element;

  const events = [{ type: 'play', who: who.name, card, fx }];
  if (fx.resonance || fx.chain) {
    state.stats.combos++;
    events.push({ type: 'combo', name: fx.chain ? fx.chain.name : 'Resonance', element: card.element });
  }
  if (fx.damage > 0) {
    const blocked = Math.min(target.shield, fx.damage);
    target.shield -= blocked;
    const through = fx.damage - blocked;
    target.hp = Math.max(0, target.hp - through);
    events.push({ type: 'damage', target: target.name, amount: through, blocked });
    if (who === state.player) state.stats.dealt += through; else state.stats.taken += through;
  }
  if (fx.heal > 0) {
    const healed = Math.min(MAX_HP - who.hp, fx.heal);
    who.hp += healed;
    events.push({ type: 'heal', target: who.name, amount: healed });
    if (who === state.player) state.stats.healed += healed;
  }
  if (fx.shield > 0) {
    who.shield += fx.shield;
    events.push({ type: 'shield', target: who.name, amount: fx.shield });
  }
  if (fx.ember > 0) who.ember += fx.ember;
  if (fx.draw > 0) drawCards(state, who, fx.draw);
  if (fx.weaken > 0 && state.intent && who === state.player) {
    state.intent.weaken = (state.intent.weaken || 0) + fx.weaken;
    events.push({ type: 'weaken', amount: fx.weaken });
  }
  if (who === state.player) state.stats.cardsPlayed++;
  if (target.hp <= 0) state.phase = target === state.foe ? 'won' : 'lost';
  return events;
}
