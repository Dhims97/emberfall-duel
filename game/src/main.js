// Emberfall Duel — flow and input. You duel the Warden: read its telegraphed
// intent, spend ember on element cards, chain Gale→Flame→Tide→Stone→Gale for
// named combos, and drop it to 0 before it does the same to you.

import { ELEMENTS, cardById } from './cards.js';
import { newDuel, startTurn, playCard, drawCards } from './state.js';
import { planIntent, intentDamage } from './ai.js';
import { render, showBanner, floater, shakeTable, seedEmbers, cardHtml } from './render.js';
import { sound } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');
let state = newDuel(seed);
let busy = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const overlay = document.getElementById('overlay');

function logLine(html) {
  state.log.push(html);
  if (state.log.length > 6) state.log.shift();
}

function announceEvents(events, foeActing) {
  for (const ev of events || []) {
    if (ev.type === 'combo') { showBanner(`⚡ ${ev.name.toUpperCase()}`); sound.combo(); }
    if (ev.type === 'damage') {
      const anchor = ev.target === 'You' ? 'player-bar' : 'foe-bar';
      if (ev.amount > 0) floater(anchor, `−${ev.amount}`, 'dmg');
      if (ev.blocked > 0) floater(anchor, `🛡 −${ev.blocked}`, 'blocked');
      sound.hit(ev.amount >= 8);
      if (ev.amount >= 8) shakeTable();
    }
    if (ev.type === 'heal' && ev.amount > 0) {
      floater(ev.target === 'You' ? 'player-bar' : 'foe-bar', `+${ev.amount} ♥`, 'heal');
      sound.heal();
    }
    if (ev.type === 'shield') {
      floater(ev.target === 'You' ? 'player-bar' : 'foe-bar', `+${ev.amount} 🛡`, 'shield');
      sound.shield();
    }
    if (ev.type === 'weaken') logLine(`You weaken the Warden's plan by <b>${ev.amount}</b>.`);
  }
  void foeActing;
}

async function playerPlay(index) {
  if (busy || state.phase !== 'player') return;
  const id = state.player.hand[index];
  if (!id || cardById(id).cost > state.player.ember) return;
  busy = true;
  const events = playCard(state, state.player, state.foe, index);
  sound.play();
  logLine(`You play <b>${cardById(id).name}</b>.`);
  render(state, [{ card: cardById(id), foe: false }]);
  announceEvents(events, false);
  await sleep(430);
  busy = false;
  if (state.phase === 'won') return endDuel(true);
  render(state);
}

async function endTurn() {
  if (busy || state.phase !== 'player') return;
  busy = true;
  state.phase = 'foe';
  render(state, []);
  document.getElementById('played-zone').innerHTML = '';
  await sleep(520);

  // The Warden executes the exact plan it telegraphed, card by card.
  const plan = state.intent;
  startTurn(state, state.foe);
  state.foe.ember += 1; // the Warden burns hotter: +1 ember, as telegraphed
  const played = [];
  for (const step of plan ? plan.plays : []) {
    const idx = state.foe.hand.indexOf(step.id);
    if (idx < 0) continue;
    // Weaken shaves the first damage card, matching the telegraphed total.
    const events = playCard(state, state.foe, state.player, idx);
    if (plan.weaken > 0 && events) {
      const dmgEv = events.find((e) => e.type === 'damage');
      if (dmgEv && dmgEv.amount + dmgEv.blocked > 0) {
        const shave = Math.min(plan.weaken, dmgEv.amount);
        state.player.hp += shave;
        dmgEv.amount -= shave;
        plan.weaken -= shave;
        logLine(`Weakened — <b>${shave}</b> damage never lands.`);
      }
    }
    played.push({ card: cardById(step.id), foe: true });
    sound.play();
    logLine(`Warden plays <b>${cardById(step.id).name}</b>.`);
    render(state, played.slice(-3));
    announceEvents(events, true);
    await sleep(780);
    if (state.phase === 'lost') { busy = false; return endDuel(false); }
  }
  if (!plan || plan.plays.length === 0) logLine('The Warden watches, and waits.');

  drawCards(state, state.foe, 2);
  state.turn++;
  startTurn(state, state.player);
  drawCards(state, state.player, 2);
  state.intent = planIntent(state);
  state.phase = 'player';
  sound.turn();
  logLine(`— Turn <b>${state.turn}</b>. The Warden plans: <b>${intentDamage(state.intent)} damage</b>.`);
  document.getElementById('played-zone').innerHTML = '';
  render(state, []);
  busy = false;
}

function statsHtml() {
  const s = state.stats;
  return `<div class="stats">
    <span><b>${state.turn}</b>turns</span>
    <span><b>${s.dealt}</b>damage dealt</span>
    <span><b>${s.combos}</b>combos</span>
    <span><b>${s.cardsPlayed}</b>cards played</span>
  </div>`;
}

function endDuel(won) {
  state.phase = won ? 'won' : 'lost';
  state.intent = null;
  render(state);
  if (won) sound.win(); else sound.lose();
  const stars = won ? (state.player.hp >= 20 ? '★★★' : state.player.hp >= 10 ? '★★☆' : '★☆☆') : '';
  overlay.innerHTML = `<div class="panel">
    ${won ? `<div class="stars">${stars}</div><h2>VICTORY</h2>
      <p class="sub">The Warden crumbles into ash. The ember is yours — ${state.player.hp} ♥ to spare.</p>`
    : `<h2>DEFEAT</h2>
      <p class="sub">The Warden stands over the ashes. Read its intent, guard the big turns, chain your elements.</p>`}
    ${statsHtml()}
    <button class="big-btn" id="again-btn" type="button">${won ? 'Duel Again' : 'Try Again'} (R)</button>
    <p class="keys">1–8 play a card · Enter end turn · M mute</p>
  </div>`;
  overlay.classList.add('open');
  document.getElementById('again-btn').addEventListener('click', () => startDuel());
}

function titleScreen() {
  state.phase = 'title';
  render(state);
  const fanIds = ['wildfire', 'undertow', 'quake', 'cyclone'];
  const fanState = { ...state, player: { ...state.player, hand: fanIds, ember: 9 } };
  overlay.innerHTML = `<div class="panel">
    <h1>EMBERFALL<br>DUEL</h1>
    <p class="sub">A card duel of four elements against the Warden. Drop it from <b>34 ♥</b> to zero.</p>
    <div class="title-fan">${fanIds.map((id, i) => cardHtml(fanState, id, i, false)).join('')}</div>
    <div class="rules">
      <div class="rule"><b>👁 READ THE INTENT</b>The Warden telegraphs its exact next turn. Guard the big hits, weaken them, or race it.</div>
      <div class="rule"><b>⚡ CHAIN ELEMENTS</b>Gale→Flame Wildfire, Flame→Tide Steam, Tide→Stone Mudwall, Stone→Gale Dustdevil. Same element twice: Resonance +2.</div>
      <div class="rule"><b>◆ SPEND EMBER</b>Ember refills and grows each turn. Shield lasts one enemy turn. Draw keeps the combos coming.</div>
    </div>
    <button class="big-btn" id="start-btn" type="button">Begin the Duel</button>
    <p class="keys">Click a card or press 1–8 · Enter ends your turn · M mute</p>
  </div>`;
  overlay.classList.add('open');
  document.getElementById('start-btn').addEventListener('click', () => startDuel());
}

function startDuel() {
  state = newDuel(seed + Math.floor(Math.random() * 100000));
  overlay.classList.remove('open');
  overlay.innerHTML = '';
  startTurn(state, state.player);
  state.intent = planIntent(state);
  state.phase = 'player';
  logLine('The Warden telegraphs its plan. <b>Your move.</b>');
  sound.deal();
  render(state, []);
}

// Screenshot poses (?shot=table|title|win|loss): real game states, staged so
// every screenshot shows the duel at its clearest.
function stageShot(kind) {
  if (kind === 'title') { titleScreen(); return; }
  startDuel();
  if (kind === 'table') {
    state.turn = 4;
    state.player.hp = 23; state.player.shield = 6;
    state.foe.hp = 19; state.foe.shield = 4;
    state.player.hand = ['gust', 'wildfire', 'bulwark', 'splash', 'kindling', 'cyclone'];
    state.foe.hand = ['ember-jab', 'rampart', 'splash', 'pebble', 'second-wind'];
    startTurn(state, state.player);
    state.player.ember = 4;
    state.lastElement = 'gale';
    state.elementCounts = { gale: 1 };
    state.intent = planIntent(state);
    logLine('You chain <b>Gust</b> — Wildfire is primed. ⚡');
    logLine('The Warden plans its strike. Guard or race it?');
    render(state, [{ card: cardById('gust'), foe: false }]);
    showBanner('⚡ WILDFIRE PRIMED');
  } else if (kind === 'win') {
    state.turn = 7;
    state.player.hp = 17; state.foe.hp = 0;
    state.stats = { dealt: 34, taken: 13, healed: 9, combos: 5, cardsPlayed: 16 };
    render(state, [{ card: cardById('wildfire'), foe: false }]);
    endDuel(true);
  } else if (kind === 'loss') {
    state.turn = 6;
    state.player.hp = 0; state.foe.hp = 12;
    state.stats = { dealt: 18, taken: 30, healed: 4, combos: 2, cardsPlayed: 13 };
    render(state, [{ card: cardById('quake'), foe: true }]);
    endDuel(false);
  }
}

document.getElementById('player-hand').addEventListener('click', (e) => {
  const el = e.target.closest('.card');
  if (el) playerPlay(Number(el.dataset.index));
});
document.getElementById('end-turn').addEventListener('click', endTurn);
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '8') playerPlay(Number(e.key) - 1);
  else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (state.phase === 'title' || state.phase === 'won' || state.phase === 'lost') startDuel();
    else endTurn();
  } else if (e.key === 'r' || e.key === 'R') startDuel();
  else if (e.key === 'm' || e.key === 'M') sound.toggleMute();
});

seedEmbers();
if (shot) stageShot(shot);
else titleScreen();
void ELEMENTS;
