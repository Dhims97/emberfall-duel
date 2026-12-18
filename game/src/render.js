// Emberfall Duel — rendering. DOM cards so every value stays crisp and readable
// at thumbnail size; CSS does the sliding, flipping and snapping.

import { ELEMENTS, cardById } from './cards.js';
import { MAX_HP, previewPlay } from './state.js';
import { INTENT_LABEL, intentDamage } from './ai.js';

const $ = (id) => document.getElementById(id);

// Element glyphs drawn as shapes, never text alone: triangle, droplet,
// hexagon, spiral — each in its element colour.
export function elementIcon(element) {
  const c = ELEMENTS[element].color;
  const paths = {
    flame: `<path d="M32 4 C40 18 50 24 50 38 A18 18 0 1 1 14 38 C14 26 24 18 32 4Z" fill="${c}"/><path d="M32 26 C37 33 41 36 41 42 A9 9 0 1 1 23 42 C23 36 28 32 32 26Z" fill="#ffe9a8"/>`,
    tide: `<path d="M32 4 C32 4 14 28 14 40 A18 18 0 1 0 50 40 C50 28 32 4 32 4Z" fill="${c}"/><ellipse cx="25" cy="42" rx="5" ry="8" fill="#d9fffa" opacity=".75"/>`,
    stone: `<path d="M32 5 L54 18 L54 46 L32 59 L10 46 L10 18 Z" fill="${c}"/><path d="M32 16 L45 24 L45 40 L32 48 L19 40 L19 24 Z" fill="#eaf5cf" opacity=".8"/>`,
    gale: `<path d="M14 22 H42 A9 9 0 1 0 33 13" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M8 36 H50 A9 9 0 1 1 41 45" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".75"/><path d="M16 50 H36" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity=".5"/>`,
  };
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${paths[element]}</svg>`;
}

function bigNumber(card, fx) {
  // The card's own headline stat, combo-boosted — never a chain side-effect.
  if (card.damage) return fx ? fx.damage : card.damage;
  if (card.heal) return fx ? fx.heal : card.heal;
  if (card.shield) return fx ? fx.shield : card.shield;
  return card.ember || card.draw || 0;
}

export function cardHtml(state, id, index, playable) {
  const card = cardById(id);
  const el = ELEMENTS[card.element];
  const fx = playable ? previewPlay(state, card) : null;
  const afford = state.player.ember >= card.cost;
  const fan = (index - (state.player.hand.length - 1) / 2);
  const hint = fx && fx.chain ? `⚡ ${fx.chain.name}: ${fx.chain.text}`
    : fx && fx.resonance ? '⚡ Resonance +2' : '';
  return `<article class="card ${playable && !afford ? 'unaffordable' : ''}" tabindex="0" role="button"
    data-index="${index}" aria-label="${card.name}, cost ${card.cost}, ${card.text}"
    style="--color:${el.color};--deep:${el.deep};transform:rotate(${fan * 3.4}deg) translateY(${Math.abs(fan) * 7}px);animation-delay:${index * 70}ms">
    <div class="cost">${card.cost}</div>${playable ? `<div class="key">${index + 1}</div>` : ''}
    <div class="banner">${card.name}</div>
    <div class="art">${elementIcon(card.element)}<span class="big-num">${bigNumber(card, fx)}</span></div>
    <p class="text">${card.text}</p>
    ${hint ? `<div class="combo-hint">${hint}</div>` : ''}
  </article>`;
}

function playedHtml(card, foePlayed) {
  const el = ELEMENTS[card.element];
  return `<article class="played-card ${foePlayed ? 'foe-played' : ''}" style="--color:${el.color};--deep:${el.deep}">
    <div class="banner">${card.name}</div>
    <div class="art">${elementIcon(card.element)}</div>
    <p class="text">${card.text}</p></article>`;
}

export function render(state, lastPlayed = []) {
  const { player, foe } = state;
  $('foe-hp-fill').style.width = `${(foe.hp / MAX_HP) * 100}%`;
  $('player-hp-fill').style.width = `${(player.hp / MAX_HP) * 100}%`;
  $('foe-hp-text').textContent = `♥ ${foe.hp} / ${MAX_HP}`;
  $('player-hp-text').textContent = `♥ ${player.hp} / ${MAX_HP}`;
  $('foe-shield').textContent = foe.shield ? `· Shield ${foe.shield}` : '';
  $('player-shield').textContent = player.shield ? `· Shield ${player.shield}` : '';
  $('foe-pile').innerHTML = `Deck ${foe.deck.length} · Discard ${foe.discard.length}<br>Your deck ${player.deck.length} · Discard ${player.discard.length}`;
  $('turn-chip').textContent = `TURN ${state.turn}`;

  const intent = state.intent;
  const dmg = intentDamage(intent);
  const calm = !intent || dmg === 0;
  $('intent').className = calm ? 'calm' : '';
  $('intent').id = 'intent';
  if (intent) {
    const parts = [];
    if (dmg) parts.push(`${dmg} damage to you`);
    if (intent.shield) parts.push(`+${intent.shield} shield`);
    if (intent.heal) parts.push(`heals ${intent.heal}`);
    $('intent').innerHTML = `${INTENT_LABEL[intent.kind]}${dmg ? ` · ${dmg}` : ''}
      <small>${parts.length ? parts.join(' · ') : 'it waits — build your hand'}${intent.weaken ? ` · weakened −${intent.weaken}` : ''}</small>`;
  } else {
    $('intent').innerHTML = 'The Warden stirs<small>its plan appears on your turn</small>';
  }

  $('foe-hand').innerHTML = foe.hand.map((_, i) => {
    const fan = i - (foe.hand.length - 1) / 2;
    return `<div class="card-back" style="transform:rotate(${fan * -3}deg) translateY(${Math.abs(fan) * 5}px);animation-delay:${i * 60}ms">
      <svg viewBox="0 0 64 64"><path d="M32 6 C39 19 48 25 48 38 A16 16 0 1 1 16 38 C16 27 25 19 32 6Z" fill="#ffb03a"/></svg></div>`;
  }).join('');

  const playable = state.phase === 'player';
  $('player-hand').innerHTML = player.hand.map((id, i) => cardHtml(state, id, i, playable)).join('');

  $('ember').innerHTML = `<span class="ember-label">EMBER</span>` +
    Array.from({ length: player.maxEmber }, (_, i) =>
      `<span class="orb ${i < player.ember ? '' : 'spent'}"></span>`).join('') +
    `<span class="ember-label">${player.ember}/${player.maxEmber}</span>`;

  $('end-turn').disabled = !playable;
  $('end-turn').textContent = state.phase === 'foe' ? 'Warden acts…' : 'End Turn ⏎';

  if (lastPlayed.length) {
    $('played-zone').innerHTML = lastPlayed.map((p) => playedHtml(p.card, p.foe)).join('');
  }
  $('log').innerHTML = state.log.slice(-3).join('<br>');
  $('status').textContent = `Turn ${state.turn}. You ${player.hp} health, ${player.ember} ember. Warden ${foe.hp} health.`;
}

export function showBanner(text) {
  const b = $('banner');
  b.textContent = text;
  b.classList.remove('show');
  void b.offsetWidth; // restart the animation
  b.classList.add('show');
}

export function floater(anchorId, text, cls) {
  const anchor = $(anchorId).getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${anchor.left + anchor.width / 2 - 20 + (Math.random() * 50 - 25)}px`;
  el.style.top = `${anchor.top - 6}px`;
  document.getElementById('table').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function shakeTable() {
  const t = document.getElementById('table');
  t.classList.remove('shake');
  void t.offsetWidth;
  t.classList.add('shake');
}

export function seedEmbers() {
  const box = $('embers');
  if (box.childElementCount) return;
  for (let i = 0; i < 42; i++) {
    const s = document.createElement('i');
    const size = 3 + Math.random() * 7;
    s.style.width = s.style.height = `${size}px`;
    s.style.left = `${Math.random() * 100}%`;
    s.style.animationDuration = `${6 + Math.random() * 9}s`;
    s.style.animationDelay = `${-Math.random() * 12}s`;
    box.appendChild(s);
  }
}
