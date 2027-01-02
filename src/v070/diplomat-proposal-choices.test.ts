import { describe, expect, test } from 'vitest';
import {
  createV070StarterGame,
  reduceV070SetupAction,
  type V070GameState,
  type V070PlayerZones,
} from './engine';
import { reduceV070TurnAction } from './turn-engine';
import { reduceV070BattleAction } from './battle-engine';
import { viewV070GameForPlayer } from './views';
import { bankableV070AssetInstanceIds } from './assets';
import {
  eligibleV070Proposals,
} from './diplomats';
import { refreshV070ControlledTerritories } from './front-line';
import type { PlayerId } from './rules';

const diplomatStarter = 'diplomats-ambassador-open-channels';
const senatorStarter = 'diplomats-senator-procedure-endures';
const militaryStarter = 'military-commandant-holdfast';

function setupGame(
  diplomatStarterId = diplomatStarter,
  firstPlayer: PlayerId = 'A',
  diplomatId: PlayerId = 'A',
): V070GameState {
  const diplomat = { name: 'Diplomat', starterDeckId: diplomatStarterId };
  const opponent = { name: 'Opponent', starterDeckId: militaryStarter };
  let state = createV070StarterGame({
    gameId: `proposal-choice-${diplomatStarterId}-${firstPlayer}`,
    seed: `proposal-choice-seed-${diplomatStarterId}-${firstPlayer}`,
    players: diplomatId === 'A' ? { A: diplomat, B: opponent } : { A: opponent, B: diplomat },
  });

  for (const playerId of ['A', 'B'] as const) {
    state = reduceV070SetupAction(state, {
      type: 'choose_opening_discard',
      playerId,
      cardInstanceId: state.players[playerId].openingSelection[0],
    });
  }
  for (const playerId of ['A', 'B'] as const) {
    state = reduceV070SetupAction(state, {
      type: 'arrange_territories',
      playerId,
      territoryIds: state.players[playerId].territoryCandidates,
    });
  }

  state = reduceV070SetupAction(state, {
    type: 'roll_first_player',
    playerId: 'A',
    value: firstPlayer === 'A' ? 6 : 1,
  });
  state = reduceV070SetupAction(state, {
    type: 'roll_first_player',
    playerId: 'B',
    value: firstPlayer === 'B' ? 6 : 1,
  });
  return state;
}

function startProposalBattle(
  diplomatStarterId = diplomatStarter,
  diplomatId: PlayerId = 'A',
): V070GameState {
  let state = setupGame(diplomatStarterId, 'A', diplomatId);
  state.players.A.position = 2;
  state.players.B.position = 3;
  state.board.forEach(space => { space.occupant = null; });
  state.board[2].occupant = 'A';
  state.board[3].occupant = 'B';
  state.board[3].blank = true;

  state = reduceV070TurnAction(state, { type: 'resolve_capture', playerId: 'A' });
  state = reduceV070TurnAction(state, { type: 'draw_turn_card', playerId: 'A' });
  state = reduceV070TurnAction(state, { type: 'pass_opening', playerId: 'A' });
  return reduceV070TurnAction(state, {
    type: 'choose_movement',
    playerId: 'A',
    choice: 'advance',
  });
}

function startDiplomatDefendingCounterattack(
  finalTerritory = false,
): V070GameState {
  let state = setupGame(diplomatStarter, 'B');

  if (finalTerritory) {
    for (const territory of state.board) {
      territory.controller = territory.position <= 4 ? 'A' : 'B';
      territory.occupant = null;
    }
    // A occupies B's final Territory while B is beyond its own end.
    // B may Advance back into the Gauntlet and initiate a Counterattack from
    // that legal off-board Position.
    state.players.A.position = 5;
    state.players.B.position = 6;
    state.board[5].occupant = 'A';
    state.board[5].blank = true;
  } else {
    state.players.A.position = 2;
    state.players.B.position = 3;
    state.board.forEach(space => { space.occupant = null; });
    state.board[2].controller = 'B';
    state.board[2].occupant = 'A';
    state.board[2].blank = true;
    state.board[3].occupant = 'B';
  }
  refreshV070ControlledTerritories(state);

  state = reduceV070TurnAction(state, { type: 'resolve_capture', playerId: 'B' });
  state = reduceV070TurnAction(state, { type: 'draw_turn_card', playerId: 'B' });
  state = reduceV070TurnAction(state, { type: 'pass_opening', playerId: 'B' });
  state = reduceV070TurnAction(state, {
    type: 'choose_movement',
    playerId: 'B',
    choice: 'advance',
  });
  state.players.A.diplomats!.influence = 2;
  return state;
}

function proceedToOutcome(state: V070GameState): V070GameState {
  const attacker = state.battle!.attacker;
  const defender = state.battle!.defender;
  state = reduceV070BattleAction(state, { type: 'proceed_from_onset', playerId: attacker });
  state = reduceV070BattleAction(state, { type: 'set_gambit', playerId: attacker });
  state = reduceV070BattleAction(state, { type: 'set_gambit', playerId: defender });
  state = reduceV070BattleAction(state, { type: 'reveal_gambits', playerId: attacker });
  state = reduceV070BattleAction(state, { type: 'choose_tactic', playerId: attacker });
  state = reduceV070BattleAction(state, { type: 'choose_tactic', playerId: defender });
  state = reduceV070BattleAction(state, { type: 'reveal_tactics', playerId: attacker });
  return state;
}

function relocateCard(
  state: V070GameState,
  playerId: PlayerId,
  cardId: string,
  target: keyof Pick<V070PlayerZones, 'hand' | 'discardPile' | 'graveyard' | 'assetBank'>,
): string {
  const instance = Object.values(state.cardInstances)
    .find(candidate => candidate.owner === playerId && candidate.cardId === cardId);
  if (!instance) throw new Error(`Missing ${playerId} card ${cardId}`);

  const player = state.players[playerId];
  for (const zone of [
    player.zones.drawPile,
    player.zones.hand,
    player.zones.discardPile,
    player.zones.graveyard,
    player.zones.assetBank,
    player.zones.removed,
  ]) {
    const index = zone.indexOf(instance.instanceId);
    if (index >= 0) zone.splice(index, 1);
  }
  player.zones[target].push(instance.instanceId);
  return instance.instanceId;
}

describe('v0.7.0 choice-bearing Diplomat Proposals', () => {
  test.each([
    { proposer: 'A', acceptingPlayer: 'B', refugePosition: 2 },
    { proposer: 'A', acceptingPlayer: 'B', refugePosition: 4 },
    { proposer: 'B', acceptingPlayer: 'A', refugePosition: 2 },
    { proposer: 'B', acceptingPlayer: 'A', refugePosition: 4 },
  ] as const)('Mutual Disarmament from $proposer resolves both discards before the Proposal, Refuge at $refugePosition, and Cordiality draws', ({
    proposer,
    acceptingPlayer,
    refugePosition,
  }) => {
    let state = startProposalBattle(diplomatStarter, proposer);
    expect(state.battle).toMatchObject({ attacker: 'A', defender: 'B' });
    const refugeRecipient = refugePosition === 2 ? 'A' : 'B';
    const attackerDrawCount = 1 + Number(refugeRecipient === 'A');
    const defenderDrawCount = 1 + Number(refugeRecipient === 'B');
    state.board[refugePosition].territoryId = 'territory-refuge';
    state.board[refugePosition].blank = false;

    const [aDiscard, ...remainingAttackerHand] = state.players.A.zones.hand;
    const [bDiscard, ...remainingDefenderHand] = state.players.B.zones.hand;
    const discards = { A: aDiscard, B: bDiscard };
    const acceptingHand = [...state.players[acceptingPlayer].zones.hand];
    const attackerDraws = state.players.A.zones.drawPile.slice(0, attackerDrawCount);
    const defenderDraws = state.players.B.zones.drawPile.slice(0, defenderDrawCount);
    expect(attackerDraws).toHaveLength(attackerDrawCount);
    expect(defenderDraws).toHaveLength(defenderDrawCount);
    const eventCount = state.events.length;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: proposer,
      proposalId: 'mutual-disarmament',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: acceptingPlayer,
      response: 'accept',
    });

    expect(state.battleRuntime?.terms.proposalChoice).toEqual(expect.objectContaining({
      kind: 'mutual_disarmament_accepted',
      playerId: proposer,
      optional: false,
    }));

    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: proposer,
      cardInstanceId: discards[proposer],
    });
    expect(state.battleRuntime?.terms.proposalChoice).toMatchObject({ playerId: acceptingPlayer, optional: false });
    expect(state.players[acceptingPlayer].zones.hand).toEqual(acceptingHand);
    expect(state.battle?.positions).toEqual({ A: 3, B: 3 });

    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: acceptingPlayer,
      cardInstanceId: discards[acceptingPlayer],
    });

    expect(state.events.slice(eventCount).filter(event =>
      event.type === 'card_discarded'
      || event.type === 'cards_drawn'
      || event.type === 'territory_effect_applied'
    )).toEqual([
      expect.objectContaining({
        type: 'card_discarded', actor: proposer, payload: expect.objectContaining({ instanceId: discards[proposer] }),
      }),
      expect.objectContaining({
        type: 'card_discarded', actor: acceptingPlayer, payload: expect.objectContaining({ instanceId: discards[acceptingPlayer] }),
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: acceptingPlayer,
        payload: expect.objectContaining({ count: 1, purpose: 'Mutual Disarmament accepted effect' }),
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: refugeRecipient,
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      expect.objectContaining({
        type: 'territory_effect_applied', actor: refugeRecipient,
        payload: { territoryId: 'territory-refuge', effect: 'withdrawal_draw', territoryPosition: refugePosition },
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: proposer,
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      }),
    ]);
    expect(state.players.A.zones.discardPile).toContain(aDiscard);
    expect(state.players.B.zones.discardPile).toContain(bDiscard);
    expect(state.players.A.zones.hand).toEqual([...remainingAttackerHand, ...attackerDraws]);
    expect(state.players.B.zones.hand).toEqual([...remainingDefenderHand, ...defenderDraws]);
    for (const playerId of ['A', 'B'] as const) {
      expect(viewV070GameForPlayer(state, playerId).events.some(event =>
        event.type === 'drawn_card_identity' && event.actor !== playerId
      )).toBe(false);
    }
    expect(state.players.A.position).toBe(2);
    expect(state.players.B.position).toBe(4);
    expect(state.board.slice(2, 5).map(space => space.occupant)).toEqual(['A', null, 'B']);
    expect(state.battle).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
    expect(state.players[proposer].diplomats?.ratifiedProposals).toEqual(['mutual-disarmament']);
    expect(state.players[proposer].diplomats?.influence).toBe(2);
  });

  test('Mutual Disarmament refused may trade one Hand card for +1 Reserve', () => {
    let state = startProposalBattle();
    const discarded = state.players.A.zones.hand[0];

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'mutual-disarmament',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });

    expect(state.battleRuntime?.terms.stage).toBe('proposal_choice');
    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: 'A',
      cardInstanceId: discarded,
    });
    expect(state.battleRuntime?.terms.stage).toBe('refused');
    expect(state.battleRuntime?.participants.A.reserveBonus).toBe(1);

    state = reduceV070BattleAction(state, { type: 'proceed_from_onset', playerId: 'A' });
    state = reduceV070BattleAction(state, { type: 'set_gambit', playerId: 'A' });
    state = reduceV070BattleAction(state, { type: 'set_gambit', playerId: 'B' });
    expect(state.battleRuntime?.participants.A.reserve).toHaveLength(4);
  });

  test.each([
    { proposer: 'A', acceptingPlayer: 'B', refugePosition: 2 },
    { proposer: 'A', acceptingPlayer: 'B', refugePosition: 4 },
    { proposer: 'B', acceptingPlayer: 'A', refugePosition: 2 },
    { proposer: 'B', acceptingPlayer: 'A', refugePosition: 4 },
  ] as const)('Prisoner Exchange from $proposer resolves both Graveyard choices before withdrawal to Refuge at $refugePosition and Cordiality', ({
    proposer,
    acceptingPlayer,
    refugePosition,
  }) => {
    let state = startProposalBattle(diplomatStarter, proposer);
    expect(state.battle).toMatchObject({ attacker: 'A', defender: 'B' });
    const refugeRecipient = refugePosition === 2 ? 'A' : 'B';
    const attackerDrawCount = Number(refugeRecipient === 'A') + Number(proposer === 'A');
    const defenderDrawCount = Number(refugeRecipient === 'B') + Number(proposer === 'B');
    state.board[refugePosition].territoryId = 'territory-refuge';
    state.board[refugePosition].blank = false;

    const [aGrave, ...attackerHand] = state.players.A.zones.hand;
    const [bGrave, ...defenderHand] = state.players.B.zones.hand;
    const graveCards = { A: aGrave, B: bGrave };
    state.players.A.zones.hand.shift();
    state.players.A.zones.graveyard.push(aGrave);
    state.players.B.zones.hand.shift();
    state.players.B.zones.graveyard.push(bGrave);
    const attackerDraws = state.players.A.zones.drawPile.slice(0, attackerDrawCount);
    const defenderDraws = state.players.B.zones.drawPile.slice(0, defenderDrawCount);
    expect(attackerDraws).toHaveLength(attackerDrawCount);
    expect(defenderDraws).toHaveLength(defenderDrawCount);
    const eventCount = state.events.length;

    expect(eligibleV070Proposals(state, proposer)).toContain('prisoner-exchange');

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: proposer,
      proposalId: 'prisoner-exchange',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: acceptingPlayer,
      response: 'accept',
    });
    expect(state.battleRuntime?.terms.proposalChoice).toMatchObject({
      kind: 'prisoner_exchange_accepted',
      playerId: proposer,
      optional: true,
    });
    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: proposer,
      cardInstanceId: graveCards[proposer],
    });
    expect(state.battleRuntime?.terms.proposalChoice).toMatchObject({ playerId: acceptingPlayer, optional: true });
    expect(state.players[proposer].zones.discardPile).toContain(graveCards[proposer]);
    expect(state.players[acceptingPlayer].zones.graveyard).toContain(graveCards[acceptingPlayer]);
    expect(state.players.A.zones.hand).toEqual(attackerHand);
    expect(state.players.B.zones.hand).toEqual(defenderHand);
    expect(state.battle?.positions).toEqual({ A: 3, B: 3 });

    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: acceptingPlayer,
      cardInstanceId: graveCards[acceptingPlayer],
    });

    expect(state.events.slice(eventCount).filter(event =>
      event.type === 'graveyard_card_recycled'
      || event.type === 'cards_drawn'
      || event.type === 'territory_effect_applied'
    )).toEqual([
      expect.objectContaining({
        type: 'graveyard_card_recycled', actor: proposer,
        payload: expect.objectContaining({ instanceId: graveCards[proposer] }),
      }),
      expect.objectContaining({
        type: 'graveyard_card_recycled', actor: acceptingPlayer,
        payload: expect.objectContaining({ instanceId: graveCards[acceptingPlayer] }),
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: refugeRecipient,
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      expect.objectContaining({
        type: 'territory_effect_applied', actor: refugeRecipient,
        payload: { territoryId: 'territory-refuge', effect: 'withdrawal_draw', territoryPosition: refugePosition },
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: proposer,
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      }),
    ]);
    expect(state.players.A.zones.graveyard).not.toContain(aGrave);
    expect(state.players.A.zones.discardPile).toContain(aGrave);
    expect(state.players.B.zones.graveyard).not.toContain(bGrave);
    expect(state.players.B.zones.discardPile).toContain(bGrave);
    expect(state.players.A.zones.hand).toEqual([...attackerHand, ...attackerDraws]);
    expect(state.players.B.zones.hand).toEqual([...defenderHand, ...defenderDraws]);
    for (const playerId of ['A', 'B'] as const) {
      expect(viewV070GameForPlayer(state, playerId).events.some(event =>
        event.type === 'drawn_card_identity' && event.actor !== playerId
      )).toBe(false);
    }
    expect(state.players.A.position).toBe(2);
    expect(state.players.B.position).toBe(4);
    expect(state.board.slice(2, 5).map(space => space.occupant)).toEqual(['A', null, 'B']);
    expect(state.battle).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
    expect(state.players[proposer].diplomats?.ratifiedProposals).toEqual(['prisoner-exchange']);
    expect(state.players[proposer].diplomats?.influence).toBe(2);
  });

  test('Prisoner Exchange refused-loss choice follows Senator Political Capital and may recycle the recovered card', () => {
    let state = startProposalBattle(senatorStarter);
    const aExistingGrave = relocateCard(state, 'A', 'neutral-new-recruits', 'graveyard');
    const bGrave = state.players.B.zones.hand[0];
    state.players.B.zones.hand.splice(0, 1);
    state.players.B.zones.graveyard.push(bGrave);

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'prisoner-exchange',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });
    state = proceedToOutcome(state);
    state = reduceV070BattleAction(state, {
      type: 'use_leverage',
      playerId: 'A',
      bonus: 0,
    });
    const politicalCapitalCard = state.players.A.zones.hand[0];

    state = reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'A',
      values: [1],
    });
    state = reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'B',
      values: [6],
    });

    expect(state.battleRuntime?.terms.stage).toBe('political_capital');
    expect(state.battleRuntime?.terms.deferredAfterPoliticalCapital).toBe('prisoner_exchange_refused');

    state = reduceV070BattleAction(state, {
      type: 'resolve_political_capital',
      playerId: 'A',
      cardInstanceIds: [politicalCapitalCard],
    });

    expect(state.battleRuntime?.terms.proposalChoice).toEqual(expect.objectContaining({
      kind: 'prisoner_exchange_refused',
      playerId: 'A',
    }));
    expect(state.players.A.zones.graveyard).toContain(politicalCapitalCard);
    expect(state.players.A.zones.graveyard).toContain(aExistingGrave);

    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: 'A',
      cardInstanceId: politicalCapitalCard,
    });
    expect(state.players.A.zones.graveyard).not.toContain(politicalCapitalCard);
    expect(state.players.A.zones.discardPile).toContain(politicalCapitalCard);
    expect(state.battleRuntime?.terms.stage).toBe('closed');
  });

  test.each([
    { proposer: 'A', acceptingPlayer: 'B', refugePosition: 2 },
    { proposer: 'A', acceptingPlayer: 'B', refugePosition: 4 },
    { proposer: 'B', acceptingPlayer: 'A', refugePosition: 2 },
    { proposer: 'B', acceptingPlayer: 'A', refugePosition: 4 },
  ] as const)('Rebuilding Pact from $proposer banks both Assets before withdrawal to Refuge at $refugePosition and Cordiality', ({
    proposer,
    acceptingPlayer,
    refugePosition,
  }) => {
    let state = startProposalBattle(diplomatStarter, proposer);
    expect(state.battle).toMatchObject({ attacker: 'A', defender: 'B' });
    const refugeRecipient = refugePosition === 2 ? 'A' : 'B';
    const attackerDrawCount = Number(refugeRecipient === 'A') + Number(proposer === 'A');
    const defenderDrawCount = Number(refugeRecipient === 'B') + Number(proposer === 'B');
    state.board[refugePosition].territoryId = 'territory-refuge';
    state.board[refugePosition].blank = false;

    const oldAsset = relocateCard(state, proposer, 'neutral-counterintelligence', 'assetBank');
    relocateCard(state, proposer, 'neutral-reinforcements', 'assetBank');
    relocateCard(state, proposer, 'neutral-stand-ground', 'assetBank');
    const newAsset = relocateCard(state, proposer, 'neutral-supplies', 'hand');
    const acceptingAsset = relocateCard(state, acceptingPlayer, 'neutral-counterintelligence', 'hand');
    const assets = { [proposer]: newAsset, [acceptingPlayer]: acceptingAsset };
    const remainingAttackerHand = state.players.A.zones.hand.filter(id => id !== assets.A);
    const remainingDefenderHand = state.players.B.zones.hand.filter(id => id !== assets.B);
    const acceptingHand = [...state.players[acceptingPlayer].zones.hand];
    const attackerDraws = state.players.A.zones.drawPile.slice(0, attackerDrawCount);
    const defenderDraws = state.players.B.zones.drawPile.slice(0, defenderDrawCount);
    expect(attackerDraws).toHaveLength(attackerDrawCount);
    expect(defenderDraws).toHaveLength(defenderDrawCount);
    const eventCount = state.events.length;

    expect(state.players[proposer].zones.assetBank).toHaveLength(state.players[proposer].controlledTerritories.length);
    expect(bankableV070AssetInstanceIds(state, proposer)).toContain(newAsset);
    expect(eligibleV070Proposals(state, proposer)).toContain('rebuilding-pact');

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: proposer,
      proposalId: 'rebuilding-pact',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: acceptingPlayer,
      response: 'accept',
    });
    expect(state.battleRuntime?.terms.proposalChoice).toMatchObject({
      kind: 'rebuilding_pact_accepted',
      playerId: proposer,
      optional: true,
    });
    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: proposer,
      cardInstanceId: newAsset,
      replaceAssetInstanceId: oldAsset,
    });
    expect(state.battleRuntime?.terms.proposalChoice).toMatchObject({ playerId: acceptingPlayer, optional: true });
    expect(state.battle?.positions).toEqual({ A: 3, B: 3 });
    expect(state.players[proposer].zones.hand).toEqual(proposer === 'A' ? remainingAttackerHand : remainingDefenderHand);
    expect(state.players[acceptingPlayer].zones.hand).toEqual(acceptingHand);

    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: acceptingPlayer,
      cardInstanceId: acceptingAsset,
    });

    expect(state.events.slice(eventCount).filter(event =>
      event.type === 'asset_banked'
      || event.type === 'cards_drawn'
      || event.type === 'territory_effect_applied'
    )).toEqual([
      expect.objectContaining({
        type: 'asset_banked', actor: proposer, payload: expect.objectContaining({ instanceId: newAsset }),
      }),
      expect.objectContaining({
        type: 'asset_banked', actor: acceptingPlayer, payload: expect.objectContaining({ instanceId: acceptingAsset }),
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: refugeRecipient,
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      expect.objectContaining({
        type: 'territory_effect_applied', actor: refugeRecipient,
        payload: { territoryId: 'territory-refuge', effect: 'withdrawal_draw', territoryPosition: refugePosition },
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: proposer,
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      }),
    ]);
    expect(state.battle).toBeNull();
    expect(state.players[proposer].zones.assetBank).toContain(newAsset);
    expect(state.players[proposer].zones.assetBank).not.toContain(oldAsset);
    expect(state.players[proposer].zones.discardPile).toContain(oldAsset);
    expect(state.players[acceptingPlayer].zones.assetBank).toContain(acceptingAsset);
    expect(state.players.A.zones.hand).toEqual([...remainingAttackerHand, ...attackerDraws]);
    expect(state.players.B.zones.hand).toEqual([...remainingDefenderHand, ...defenderDraws]);
    for (const playerId of ['A', 'B'] as const) {
      expect(viewV070GameForPlayer(state, playerId).events.some(event =>
        event.type === 'drawn_card_identity' && event.actor !== playerId
      )).toBe(false);
    }
    expect(state.players.A.position).toBe(2);
    expect(state.players.B.position).toBe(4);
    expect(state.board.slice(2, 5).map(space => space.occupant)).toEqual(['A', null, 'B']);
    expect(state.turnState?.phase).toBe('denouement');
    expect(state.players[proposer].diplomats?.ratifiedProposals).toEqual(['rebuilding-pact']);
    expect(state.players[proposer].diplomats?.influence).toBe(2);
  });

  test('Rebuilding Pact refused creates its optional banking window in the Aftermath', () => {
    let state = startProposalBattle();
    const asset = relocateCard(state, 'A', 'neutral-counterintelligence', 'hand');

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'rebuilding-pact',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });
    state = proceedToOutcome(state);
    state = reduceV070BattleAction(state, { type: 'use_leverage', playerId: 'A', bonus: 0 });
    state = reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'A',
      values: [1],
    });
    state = reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'B',
      values: [6],
    });

    expect(state.battleRuntime?.terms.proposalChoice?.kind).toBe('rebuilding_pact_refused');
    state = reduceV070BattleAction(state, {
      type: 'resolve_proposal_choice',
      playerId: 'A',
      cardInstanceId: asset,
    });
    expect(state.players.A.zones.assetBank).toContain(asset);
    expect(state.players.A.diplomats?.ratifiedProposals).not.toContain('rebuilding-pact');

    state = reduceV070BattleAction(state, {
      type: 'complete_aftermath',
      playerId: 'A',
    });
    expect(state.battle).toBeNull();
  });

  test('Diplomatic Recognition is eligible only while the Diplomat defends a Counterattack', () => {
    let attack = startProposalBattle();
    attack.players.A.diplomats!.influence = 2;
    expect(eligibleV070Proposals(attack, 'A')).not.toContain('diplomatic-recognition');

    const defense = startDiplomatDefendingCounterattack();
    expect(defense.battle?.attacker).toBe('B');
    expect(defense.battle?.defender).toBe('A');
    expect(eligibleV070Proposals(defense, 'A')).toContain('diplomatic-recognition');
  });

  test('accepted Diplomatic Recognition captures before the attacker withdraws to Refuge and draws two more', () => {
    let state = startDiplomatDefendingCounterattack();
    state.board[3].territoryId = 'territory-refuge';
    state.board[3].blank = false;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'diplomatic-recognition',
    });
    const attackerHand = [...state.players.B.zones.hand];
    const attackerDrawPile = [...state.players.B.zones.drawPile];
    const attackerDraws = attackerDrawPile.slice(0, 3);
    expect(attackerDraws).toHaveLength(3);
    const eventCount = state.events.length;
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'accept',
    });

    expect(state.events.slice(eventCount).filter(event =>
      event.type === 'territory_captured'
      || event.type === 'cards_drawn'
      || event.type === 'territory_effect_applied'
    )).toEqual([
      expect.objectContaining({
        type: 'territory_captured', actor: 'A',
        payload: expect.objectContaining({ position: 2, previousController: 'B', controller: 'A' }),
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: 'B', payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      expect.objectContaining({
        type: 'territory_effect_applied', actor: 'B',
        payload: { territoryId: 'territory-refuge', effect: 'withdrawal_draw', territoryPosition: 3 },
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: 'B',
        payload: expect.objectContaining({ count: 2, purpose: 'Diplomatic Recognition accepted effect' }),
      }),
      expect.objectContaining({
        type: 'cards_drawn', actor: 'A',
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      }),
    ]);
    expect(state.battle).toBeNull();
    expect(state.board[2].controller).toBe('A');
    expect(state.players.A.position).toBe(2);
    expect(state.players.B.position).toBe(3);
    expect(state.board.slice(2, 4).map(space => space.occupant)).toEqual(['A', 'B']);
    expect(state.players.B.zones.hand).toEqual([...attackerHand, ...attackerDraws]);
    expect(state.players.B.zones.drawPile).toEqual(attackerDrawPile.slice(3));
    expect(state.turnState?.phase).toBe('denouement');
    expect(state.players.A.diplomats?.ratifiedProposals).toContain('diplomatic-recognition');
    expect(state.players.A.diplomats?.influence).toBe(3);
  });

  test('Diplomatic Recognition refused advances the Front Line on a Diplomat win and gives no impose reward', () => {
    let state = startDiplomatDefendingCounterattack();

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'diplomatic-recognition',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });
    state = proceedToOutcome(state);
    state = reduceV070BattleAction(state, { type: 'use_leverage', playerId: 'A', bonus: 0 });
    state = reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'B',
      values: [1],
    });
    state = reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'A',
      values: [6],
    });

    expect(state.battleRuntime?.stage).toBe('aftermath');
    expect(state.board[2].controller).toBe('A');
    expect(state.players.A.diplomats?.ratifiedProposals).toContain('diplomatic-recognition');
    expect(state.players.A.diplomats?.influence).toBe(2);
  });

  test('Diplomatic Recognition Front Line advance immediately wins on the opponent final Territory', () => {
    let state = startDiplomatDefendingCounterattack(true);
    const bHandBefore = state.players.B.zones.hand.length;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'diplomatic-recognition',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'accept',
    });

    expect(state.stage).toBe('ended');
    expect(state.winner).toBe('A');
    expect(state.board[5].controller).toBe('A');
    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.players.B.zones.hand.length).toBe(bHandBefore);
    expect(state.events.at(-1)).toEqual(expect.objectContaining({
      type: 'game_won',
      actor: 'A',
      payload: expect.objectContaining({
        route: 'final_territory_capture',
        source: 'diplomatic_recognition',
      }),
    }));
  });
});
