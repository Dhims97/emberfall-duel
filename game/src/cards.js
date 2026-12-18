// Emberfall Duel — the card pool. Four elements, told apart by colour AND shape:
// Flame (triangle, orange), Tide (droplet, teal), Stone (hexagon, moss), Gale (spiral, violet).
// Every card is one clear decision: hit, guard, mend, draw, or set up a combo.

export const ELEMENTS = {
  flame: { name: 'Flame', color: '#ff7a2f', deep: '#8a2b06', shape: 'triangle' },
  tide:  { name: 'Tide',  color: '#2fd4c4', deep: '#075e57', shape: 'droplet' },
  stone: { name: 'Stone', color: '#a8c256', deep: '#44551a', shape: 'hexagon' },
  gale:  { name: 'Gale',  color: '#b78cff', deep: '#4a2a86', shape: 'spiral' },
};

// Element chains: playing the second element right after the first in one turn
// triggers a named bonus. Shown on the card before you commit to it.
export const CHAINS = {
  'gale>flame':  { name: 'Wildfire',  text: '+3 damage',        bonus: { damage: 3 } },
  'flame>tide':  { name: 'Steam Veil', text: '+3 healing',      bonus: { heal: 3 } },
  'tide>stone':  { name: 'Mudwall',   text: '+4 shield',        bonus: { shield: 4 } },
  'stone>gale':  { name: 'Dustdevil', text: 'draw 1 card',      bonus: { draw: 1 } },
};

export const CARDS = [
  // Flame — raw damage, feeds on Gale.
  { id: 'ember-jab',   name: 'Ember Jab',   element: 'flame', cost: 1, damage: 4,  text: 'Deal 4 damage.' },
  { id: 'kindling',    name: 'Kindling',    element: 'flame', cost: 0, ember: 1, draw: 1, text: 'Gain 1 ember + draw.' },
  { id: 'wildfire',    name: 'Wildfire',    element: 'flame', cost: 3, damage: 9,  text: 'Deal 9 damage.' },
  { id: 'ashen-brand', name: 'Ashen Brand', element: 'flame', cost: 2, damage: 5, weaken: 2, text: 'Deal 5. Foe intent −2.' },
  // Tide — sustain and control, feeds on Flame.
  { id: 'splash',      name: 'Splash',      element: 'tide',  cost: 1, damage: 3, heal: 2, text: 'Deal 3. Heal 2.' },
  { id: 'deep-mend',   name: 'Deep Mend',   element: 'tide',  cost: 2, heal: 8,    text: 'Heal 8.' },
  { id: 'frostbind',   name: 'Frostbind',   element: 'tide',  cost: 2, damage: 3, weaken: 4, text: 'Deal 3. Foe intent −4.' },
  { id: 'undertow',    name: 'Undertow',    element: 'tide',  cost: 3, damage: 6, heal: 4, text: 'Deal 6. Heal 4.' },
  // Stone — shield wall, feeds on Tide.
  { id: 'pebble',      name: 'Pebble Toss', element: 'stone', cost: 0, damage: 2,  text: 'Deal 2 damage.' },
  { id: 'bulwark',     name: 'Bulwark',     element: 'stone', cost: 2, shield: 10, text: 'Gain 10 shield.' },
  { id: 'quake',       name: 'Quake Slam',  element: 'stone', cost: 4, damage: 11, shield: 4, text: 'Deal 11. Gain 4 shield.' },
  { id: 'rampart',     name: 'Rampart',     element: 'stone', cost: 1, shield: 6,  text: 'Gain 6 shield.' },
  // Gale — tempo and draw, feeds on Stone.
  { id: 'gust',        name: 'Gust',        element: 'gale',  cost: 1, damage: 3, draw: 1, text: 'Deal 3. Draw 1.' },
  { id: 'second-wind', name: 'Second Wind', element: 'gale',  cost: 1, heal: 3, draw: 1, text: 'Heal 3. Draw 1.' },
  { id: 'cyclone',     name: 'Cyclone',     element: 'gale',  cost: 3, damage: 7, draw: 2, text: 'Deal 7. Draw 2.' },
  { id: 'zephyr',      name: 'Zephyr Step', element: 'gale',  cost: 0, draw: 1, shield: 2, text: 'Draw 1. Gain 2 shield.' },
];

const BY_ID = new Map(CARDS.map((c) => [c.id, c]));
export const cardById = (id) => BY_ID.get(id);

// Each duelist's 26-card deck: two copies of the commons, one of the heavies.
export function buildDeck() {
  const recipe = {
    'ember-jab': 3, 'kindling': 2, 'wildfire': 1, 'ashen-brand': 2,
    'splash': 3, 'deep-mend': 1, 'frostbind': 2, 'undertow': 1,
    'pebble': 2, 'bulwark': 1, 'quake': 1, 'rampart': 2,
    'gust': 2, 'second-wind': 1, 'cyclone': 1, 'zephyr': 1,
  };
  const deck = [];
  for (const [id, n] of Object.entries(recipe)) for (let i = 0; i < n; i++) deck.push(id);
  return deck;
}
