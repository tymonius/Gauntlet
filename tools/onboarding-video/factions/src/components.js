// Adds the six factions' released components to the introduction's tabletop set.
export const FACTIONS = ['military', 'diplomats', 'financiers', 'intelligence', 'mystics', 'inquisition'];
// Player Token colours from the released Tabletop Simulator save (sRGB)
export const TOKEN = { military: [.62, .149, .173], diplomats: [.149, .31, .569], financiers: [.133, .439, .267], intelligence: [.157, .157, .153], mystics: [.365, .204, .494], inquisition: [.651, .478, .153] };
// Leader offset (fraction of card height still covered) that lines its edge up with the printed value; measured from the released trackers
const line = { command: v => .747 - .173 * (v - 1), conviction: v => .746 - .173 * (v - 1), intel: v => .860 - .0572 * (v - 1), progress: v => .833 - .0863 * (v - 1), capital: v => .872 - .0465 * (v - 1) };
export const expose = (k, v) => v <= 0 ? 0 : v < 1 ? v * (1 - line[k](1)) * 3.5 : (1 - line[k](v)) * 3.5;

const PROPS = ['de-escalation', 'ultimatum', 'open-channels', 'mutual-disarmament', 'prisoner-exchange', 'rebuilding-pact'], RITES = ['blood', 'consecration', 'crossing', 'echoes', 'equivalence', 'shattering'];
const TERR = ['poisonous-gas', 'garrison', 'ruined-storehouse', 'field-hospital', 'high-ground', 'old-battlefield', 'training-grounds', 'toll-bridge', 'arena-spoils-of-war', 'arena-grand-melee'];
const CARDS = ['invasion', 'give-chase', 'capital-gains', 'compound-interest', 'speculation', 'spies', 'assassins', 'reconnaissance', 'dark-omens', 'fate-s-toll', 'grave-ward', 'necromancy', 'accusation', 'confession'];

export async function addFactions(w) {
  const { tx, tl } = w.kit, card = w.c.card, U = 'back-intelligence';
  const names = [...PROPS.flatMap(n => ['prop-' + n, 'treaty-' + n]), ...RITES.flatMap(n => ['rite-' + n, 'done-' + n]), 'ritual', 'ritual-back', 'deed', 'ledger', 'trk-command', 'trk-capital', 'trk-intel', 'trk-progress', 'trk-conviction', ...TERR.map(n => 'terr-' + n), ...CARDS.map(n => 'card-' + n)];
  await Promise.all(names.map(async n => tx[n] = await tl(n + '.jpg')));
  w.sym = {}; await Promise.all(FACTIONS.map(async f => w.sym[f] = await tl('sym-' + f + '.png')));
  const cache = {};
  // K(key, face, back): one physical card; the same key always returns the same card
  w.K = (key, face = key, back = U) => cache[key] ??= card(face, back);
  w.T = n => cache['T:' + n] ??= card('terr-' + n, U, true);
  const order = [['military', 0, 1], ['diplomats', 0, 1], ['financiers', 1, 0], ['intelligence', 1, 0], ['mystics', 1, 0], ['inquisition', 0, 1]];
  w.L = Object.fromEntries(order.map(([f, a, b], i) => [f, [w.c.leaders[i][a], w.c.leaders[i][b]]]));
  w.token = (m, f) => m.material.color.setRGB(...TOKEN[f], 'srgb'); w.dieCol = (m, f) => m.userData.col.setRGB(...TOKEN[f], 'srgb');
  // neutral dressing: each player's Draw and Discard Piles only, so no Leader contradicts the faction being shown
  w.PROPS = PROPS; w.RITES = RITES;
}
