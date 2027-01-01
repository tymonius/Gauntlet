// Checks every rule statement and every depicted component in the introduction
// against the canonical gameplay data, and the timeline for narration overlaps.
// usage: node tools/onboarding-video/intro/validate.mjs [--mod=path/to/official/Mod.json]
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const S = JSON.parse(fs.readFileSync(path.join(here, 'script.json'))), A = JSON.parse(fs.readFileSync(path.join(root, 'packages/game-data/current-game.json'))), g = A.gameplay, b = g.battlefield;
const guide = fs.readFileSync(path.join(root, 'packages/rules/player-guide/player-guide.md'), 'utf8'), text = Object.fromEntries(S.lines.map(l => [l.id, l.text])); let n = 0;
const ok = (id, cond, why) => { assert.ok(text[id] || id.startsWith('_'), 'missing line ' + id); assert.ok(cond, `${id}: ${why}`); n++; };
assert.equal(A.version, S.gameVersion, 'Rules version changed: re-review the script before rendering');
ok('noway', b.movement_rules.tokens_cannot_pass.includes('cannot move through or past'), 'tokens cannot pass');
ok('title', guide.includes('two-player tactical card-and-territory game'), 'two-player');
ok('leaders', g.factions.length === 6 && g.factions.every(f => f.leaders.length === 2) && A.leaders.length === 12, 'six factions, two Leaders each');
ok('side', g.deck_construction.factions_per_deck === 1 && g.deck_construction.leaders_per_deck === 1, 'one faction, one Leader');
for (const f of g.factions) ok('side', ['f1', 'f2', 'f3'].some(k => text[k].includes(f.name.replace(/^The /, ''))), `${f.name} is called by its own name`);
ok('three', g.deck_construction.territories_per_player === 3, 'three Territories each');
ok('line', b.gauntlet === 'Six Territory Cards arranged in one column.', 'six in one column');
ok('line', g.setup.territory_reveal.simultaneous === true, 'all six revealed together, as animated');
ok('ends', b.starting_position.includes("player's own end"), 'opposite ends');
ok('faces', guide.includes('a Territory faces the player who controls it'), 'orientation shows control');
const card = name => g.cards.find(c => c.name === name), eff = (name, label) => card(name)?.effects.find(e => e.label === label)?.text ?? '';
ok('prepare', eff('Supplies', 'Asset').includes('+2 Cards'), 'Supplies prepares');
ok('faster', eff('Forced March', 'Action').includes('one additional Position'), 'Forced March moves further');
ok('save', eff('Rallying Cry', 'Gambit/Tactic').includes('+1 Battle Total'), 'Rallying Cry helps in battle');
ok('choosing', ['Supplies', 'Forced March', 'Rallying Cry'].every(x => card(x).effects.length > 1), 'every card shown has more than one use');
for (const [id, name] of [['prepare', 'Supplies'], ['faster', 'Forced March'], ['save', 'Rallying Cry']]) ok(id, text[id].includes(name), `${name} is named as it is shown`);
ok('three', g.setup.steps.arrange_territories.includes('secretly arrange'), 'Territories are laid in secret');
ok('_standalone', !/lesson|next,|tutorial|chapter/i.test(Object.values(text).join(' ')), 'the film stands alone');
ok('advance', b.movement_rules.choices.advance.includes("opponent") && b.movement_rules.normal_distance === 1, 'single-step advance; entering starts a battle');
ok('battle', g.battle.commitment_order.face_state.includes('face down'), 'hidden cards'); ok('battle', guide.includes('each player rolls a die'), 'a die each');
ok('win', g.battle.normal_result.losing_defender.includes('retreats one Position'), 'loser retreats one');
ok('hold', b.capture.startsWith('During Capture') && g.turn.sequence[0] === 'capture' && b.occupation.includes('does not itself change control'), 'capture comes at the start of a later turn');
ok('push', b.capture.includes('at most one Territory per turn'), 'one Territory at a time, in order'); ok('run', b.capture.includes('immediately run the Gauntlet and win'), 'full control wins');
// The dice and cards shown: General 5 + Rallying Cry 1 beats Ambassador 3 + New Recruits 1.
ok('_battle', eff('New Recruits', 'Gambit/Tactic') === '+1 Battle Total.' && 5 + 1 > 3 + 1, 'depicted result follows the cards and dice');
const T = Object.fromEntries(g.territories.map(t => [t.name, t.text])); ok('_refuge', !/battle/i.test(T.Refuge), 'contested Territory has no battle effect to omit');
const names = d => JSON.stringify(d);
for (const [leader, cards, terr] of [['general', ['Supplies', 'Forced March', 'Rallying Cry', 'Consolidation'], ['Arena: No Quarter', "King's Road", "Smuggler's Run"]], ['ambassador', ['New Recruits', 'Stand Ground'], ['Refuge', 'Supply Depot', 'Command Tent']]]) {
  const d = A.starterDecks.decks.find(x => x.leaderId.endsWith(leader)); ok('_deck', d && [...cards, ...terr].every(x => names(d).includes(x)), `${leader} starter holds every depicted card: ${[...cards, ...terr].filter(x => !names(d).includes(x))}`); }
S.lines.reduce((p, l) => { assert.ok(l.at >= p + .3, `narration overlap at ${l.id}`); return l.at + l.dur; }, 0); assert.ok(S.lines.at(-1).at + S.lines.at(-1).dur < S.duration);
const mod = process.argv.find(a => a.startsWith('--mod='))?.slice(6);
if (mod) { const m = JSON.parse(fs.readFileSync(mod)); const z = m.SnapPoints.filter(s => s.Tags?.includes('gauntlet-territory') && Math.abs(s.Position.z) < 10).map(s => -s.Position.z).sort((a, b) => b - a); assert.deepEqual(z, [0, 1, 2, 3, 4, 5].map(i => 7.5 - 3 * i), 'Territory positions match the released table');
  const has = (x, zz) => m.SnapPoints.some(s => Math.abs(s.Position.x - x) < .02 && Math.abs(s.Position.z - zz) < .02); for (const [x, zz] of [[-15.95, -2.15], [-15.95, 2.15], [-1.6, -14.25], [1.6, -14.25], [7.65, -13.4]]) assert.ok(has(x, zz), 'released snap point ' + x + ',' + zz); console.log('released tabletop layout matches'); }
console.log(`${n} claims and depictions verified against ${A.version}; ${S.lines.length} narration lines, no overlaps`);
