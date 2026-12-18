// The Warden — an opponent you can read and counter. At the start of your turn
// it commits to a plan from its real hand and telegraphs it as an intent:
// the exact damage, shield and healing coming your way unless you weaken it,
// shield up, or finish it first. No hidden dice.

import { cardById } from './cards.js';
import { previewPlay, emberForTurn, MAX_HP } from './state.js';

// Score one card for the Warden right now. It favours lethal, then damage,
// guards when hurt or when your hand looks heavy, and mends when low.
function scoreCard(state, card) {
  const foe = state.foe, you = state.player;
  const fx = previewPlay(state, card);
  let s = fx.damage * 2.2 + fx.shield * 1.1 + fx.draw * 1.6 + fx.ember * 1.4;
  const missing = MAX_HP - foe.hp;
  s += Math.min(fx.heal, missing) * (foe.hp <= 12 ? 2.4 : 1.0);
  if (fx.damage >= you.hp + you.shield) s += 60;          // take the kill
  if (foe.hp <= 10 && fx.shield > 0) s += 6;              // turtle when dying
  if (you.shield >= 8 && fx.damage > 0) s -= 3;           // don't waste hits into a wall
  s += (fx.resonance || fx.chain) ? 2.5 : 0;              // it loves combos too
  s -= card.cost * 0.35;
  return s;
}

// Plan the Warden's next turn against a snapshot of the combo trackers, so the
// telegraphed numbers match what it will actually do.
export function planIntent(state) {
  const foe = state.foe;
  const sim = {
    ...state,
    elementCounts: {}, lastElement: null,
    foe: { ...foe }, player: { ...state.player },
  };
  let ember = emberForTurn(state.turn) + 1; // the Warden burns hotter: +1 ember
  const hand = [...foe.hand];
  const plays = [];
  for (let guard = 0; guard < 8; guard++) {
    let best = -1, bestScore = 0.4; // it passes on junk rather than dump its hand
    hand.forEach((id, i) => {
      const card = cardById(id);
      if (card.cost > ember) return;
      const s = scoreCard(sim, card);
      if (s > bestScore) { bestScore = s; best = i; }
    });
    if (best < 0) break;
    const card = cardById(hand[best]);
    const fx = previewPlay(sim, card);
    plays.push({ id: card.id, fx });
    ember -= card.cost + 0 - (fx.ember || 0);
    sim.elementCounts[card.element] = (sim.elementCounts[card.element] || 0) + 1;
    sim.lastElement = card.element;
    sim.foe.hp = Math.min(MAX_HP, sim.foe.hp + (fx.heal || 0));
    sim.foe.shield += fx.shield || 0;
    hand.splice(best, 1);
    // Draws are unknown cards; the plan stops at what it can honestly promise.
  }
  const total = plays.reduce((t, p) => ({
    damage: t.damage + (p.fx.damage || 0),
    shield: t.shield + (p.fx.shield || 0),
    heal: t.heal + (p.fx.heal || 0),
  }), { damage: 0, shield: 0, heal: 0 });
  const kind = total.damage >= 9 ? 'onslaught' : total.damage > 0 ? 'strike'
    : total.heal > 0 ? 'mend' : total.shield > 0 ? 'guard' : 'watching';
  return { plays, ...total, kind, weaken: 0 };
}

export const INTENT_LABEL = {
  onslaught: 'ONSLAUGHT', strike: 'STRIKE', mend: 'MEND',
  guard: 'GUARD', watching: 'WATCHING',
};

// Effective incoming damage after your weaken cards.
export function intentDamage(intent) {
  if (!intent) return 0;
  return Math.max(0, intent.damage - (intent.weaken || 0));
}
