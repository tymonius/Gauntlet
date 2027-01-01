import { describe, expect, test } from 'vitest';
import { v070CanonicalContent } from '../content/v070';
import {
  V070GameActionError,
  createV070StarterGame,
  reduceV070SetupAction,
  type V070GameState,
} from './engine';
import { reduceV070TurnAction } from './turn-engine';
import { reduceV070BattleAction } from './battle-engine';
import {
  V070_EXECUTABLE_PROPOSAL_IDS,
  eligibleV070Proposals,
} from './diplomats';
import { viewV070GameForPlayer } from './views';

type StarterPair = {
  A: string;
  B: string;
};

const ambassadorPair: StarterPair = {
  A: 'diplomats-ambassador-open-channels',
  B: 'military-commandant-holdfast',
};

const senatorPair: StarterPair = {
  A: 'diplomats-senator-procedure-endures',
  B: 'military-commandant-holdfast',
};

function startedGame(pair: StarterPair = ambassadorPair): V070GameState {
  let state = createV070StarterGame({
    gameId: 'terms-test',
    seed: 'terms-seed',
    players: {
      A: { name: 'Diplomat', starterDeckId: pair.A },
      B: { name: 'Opponent', starterDeckId: pair.B },
    },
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
  state = reduceV070SetupAction(state, { type: 'roll_first_player', playerId: 'A', value: 6 });
  state = reduceV070SetupAction(state, { type: 'roll_first_player', playerId: 'B', value: 1 });
  return state;
}

function activeBattle(pair: StarterPair = ambassadorPair): V070GameState {
  let state = startedGame(pair);
  state.players.A.position = 2;
  state.players.B.position = 3;
  state.board.forEach(space => { space.occupant = null; });
  state.board[2].occupant = 'A';
  state.board[3].occupant = 'B';
  state.board[3].blank = true;

  state = reduceV070TurnAction(state, { type: 'resolve_capture', playerId: 'A' });
  state = reduceV070TurnAction(state, { type: 'draw_turn_card', playerId: 'A' });
  state = reduceV070TurnAction(state, { type: 'pass_opening', playerId: 'A' });
  state = reduceV070TurnAction(state, {
    type: 'choose_movement',
    playerId: 'A',
    choice: 'advance',
  });
  return state;
}

function proceedToOutcome(state: V070GameState): V070GameState {
  state = reduceV070BattleAction(state, { type: 'proceed_from_onset', playerId: 'A' });
  state = reduceV070BattleAction(state, { type: 'set_gambit', playerId: 'A' });
  state = reduceV070BattleAction(state, { type: 'set_gambit', playerId: 'B' });
  state = reduceV070BattleAction(state, { type: 'reveal_gambits', playerId: 'A' });
  state = reduceV070BattleAction(state, { type: 'choose_tactic', playerId: 'A' });
  state = reduceV070BattleAction(state, { type: 'choose_tactic', playerId: 'B' });
  state = reduceV070BattleAction(state, { type: 'reveal_tactics', playerId: 'A' });
  return state;
}

describe('v0.7.0 Diplomat Terms runtime', () => {
  test('binds nine released Proposals and the six-Article victory threshold', () => {
    expect(v070CanonicalContent.proposalsById.size).toBe(9);
    expect(v070CanonicalContent.content.faction_rules.diplomats.peace_treaty_threshold).toBe(6);
    expect(V070_EXECUTABLE_PROPOSAL_IDS).toEqual([
      'de-escalation',
      'orderly-withdrawal',
      'capitulation',
      'open-channels',
      'mutual-disarmament',
      'prisoner-exchange',
      'rebuilding-pact',
      'ultimatum',
      'diplomatic-recognition',
    ]);

    const state = startedGame();
    expect(state.players.A.diplomats).toEqual({
      influence: 1,
      ratifiedProposals: [],
      cordialityUsedTurn: null,
      politicalCapitalUsedTurn: null,
      detenteUsedTurn: null,
    });
    expect(state.players.B.diplomats).toBeNull();
  });

  test('gives a single Diplomat the Terms opportunity and requires it to resolve before Gambits', () => {
    let state = activeBattle();

    expect(() => reduceV070BattleAction(state, {
      type: 'proceed_from_onset',
      playerId: 'A',
    })).toThrow('Resolve or pass the current Terms opportunity');

    state = reduceV070BattleAction(state, { type: 'pass_terms', playerId: 'A' });
    expect(state.battleRuntime?.terms.stage).toBe('closed');

    state = reduceV070BattleAction(state, { type: 'proceed_from_onset', playerId: 'A' });
    expect(state.battleRuntime?.stage).toBe('set_gambits');
  });

  test('uses attacker-first Terms priority in a Diplomat mirror', () => {
    let state = createV070StarterGame({
      gameId: 'mirror',
      seed: 'mirror-seed',
      players: {
        A: { name: 'A', starterDeckId: 'diplomats-ambassador-open-channels' },
        B: { name: 'B', starterDeckId: 'diplomats-senator-procedure-endures' },
      },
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
    state = reduceV070SetupAction(state, { type: 'roll_first_player', playerId: 'A', value: 6 });
    state = reduceV070SetupAction(state, { type: 'roll_first_player', playerId: 'B', value: 1 });
    state.players.A.position = 2;
    state.players.B.position = 3;
    state.board.forEach(space => { space.occupant = null; });
    state.board[2].occupant = 'A';
    state.board[3].occupant = 'B';
    state = reduceV070TurnAction(state, { type: 'resolve_capture', playerId: 'A' });
    state = reduceV070TurnAction(state, { type: 'draw_turn_card', playerId: 'A' });
    state = reduceV070TurnAction(state, { type: 'pass_opening', playerId: 'A' });
    state = reduceV070TurnAction(state, { type: 'choose_movement', playerId: 'A', choice: 'advance' });

    state = reduceV070BattleAction(state, { type: 'pass_terms', playerId: 'A' });
    expect(state.battleRuntime?.terms.stage).toBe('opportunity');
    expect(state.battleRuntime?.terms.priorityPlayer).toBe('B');

    state = reduceV070BattleAction(state, { type: 'pass_terms', playerId: 'B' });
    expect(state.battleRuntime?.terms.stage).toBe('closed');
  });

  test('accepted Terms end during Onset, ratify once, return the Stake, and trigger Cordiality', () => {
    let state = activeBattle();
    const handBefore = state.players.A.zones.hand.length;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'orderly-withdrawal',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'accept',
    });

    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.players.A.position).toBe(2);
    expect(state.players.B.position).toBe(3);
    expect(state.turnState?.phase).toBe('denouement');
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual(['orderly-withdrawal']);
    expect(state.players.A.diplomats?.influence).toBe(2);
    expect(state.players.A.zones.hand.length).toBe(handBefore + 1);
    expect(state.events.some(event => event.type === 'cordiality_triggered')).toBe(true);
  });

  test.each([
    { refugePosition: 2, refugeTriggers: true },
    { refugePosition: 3, refugeTriggers: false },
  ])('accepted Orderly Withdrawal resolves draws in order with Refuge at $refugePosition', ({
    refugePosition,
    refugeTriggers,
  }) => {
    let state = activeBattle();
    state.board[refugePosition].territoryId = 'territory-refuge';
    state.board[refugePosition].blank = false;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'orderly-withdrawal',
    });
    const attackerHand = [...state.players.A.zones.hand];
    const attackerDrawCount = refugeTriggers ? 2 : 1;
    const attackerDraws = state.players.A.zones.drawPile.slice(0, attackerDrawCount);
    const defenderHand = [...state.players.B.zones.hand];
    const defenderDraw = state.players.B.zones.drawPile[0];
    const eventCount = state.events.length;
    expect(attackerDraws).toHaveLength(attackerDrawCount);
    expect(defenderDraw).toBeDefined();

    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'accept',
    });

    const events = state.events.slice(eventCount);
    expect(events.filter(event => event.type === 'cards_drawn')).toEqual([
      ...(refugeTriggers ? [expect.objectContaining({
        actor: 'A',
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      })] : []),
      expect.objectContaining({
        actor: 'B',
        payload: expect.objectContaining({ count: 1, purpose: 'Orderly Withdrawal accepted effect' }),
      }),
      expect.objectContaining({
        actor: 'A',
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      }),
    ]);
    expect(state.players.A.zones.hand).toEqual([...attackerHand, ...attackerDraws]);
    expect(state.players.B.zones.hand).toEqual([...defenderHand, defenderDraw]);
    for (const playerId of ['A', 'B'] as const) {
      expect(viewV070GameForPlayer(state, playerId).events.some(event =>
        event.type === 'drawn_card_identity' && event.actor !== playerId
      )).toBe(false);
    }
    expect(state.players.A.position).toBe(2);
    expect(state.players.B.position).toBe(3);
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual(['orderly-withdrawal']);
    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
    expect(events.map(event => event.type)).not.toContain('gambit_set');
    expect(events.map(event => event.type)).not.toContain('battle_outcome');
    expect(events.map(event => event.type)).not.toContain('battle_aftermath_complete');
  });

  test.each([
    { ambassadorRole: 'attacker', refugePosition: 2 },
    { ambassadorRole: 'attacker', refugePosition: 4 },
    { ambassadorRole: 'defender', refugePosition: 2 },
    { ambassadorRole: 'defender', refugePosition: 4 },
  ])('accepted De-escalation with the Ambassador as $ambassadorRole resolves draws in order with Refuge at $refugePosition', ({
    ambassadorRole,
    refugePosition,
  }) => {
    const defending = ambassadorRole === 'defender';
    const proposer = defending ? 'B' : 'A';
    const accepter = defending ? 'A' : 'B';
    const refugeRecipient = refugePosition === 2 ? 'A' : 'B';
    let state = activeBattle(defending ? { A: ambassadorPair.B, B: ambassadorPair.A } : ambassadorPair);
    state.board[refugePosition].territoryId = 'territory-refuge';
    state.board[refugePosition].blank = false;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: proposer,
      proposalId: 'de-escalation',
    });
    const attackerHand = [...state.players.A.zones.hand];
    const defenderHand = [...state.players.B.zones.hand];
    const attackerDrawCount = 1 + Number(refugeRecipient === 'A');
    const defenderDrawCount = 1 + Number(refugeRecipient === 'B');
    const attackerDraws = state.players.A.zones.drawPile.slice(0, attackerDrawCount);
    const defenderDraws = state.players.B.zones.drawPile.slice(0, defenderDrawCount);
    expect(attackerDraws).toHaveLength(attackerDrawCount);
    expect(defenderDraws).toHaveLength(defenderDrawCount);
    const eventCount = state.events.length;

    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: accepter,
      response: 'accept',
    });

    expect(state.players.A.position).toBe(2);
    expect(state.players.B.position).toBe(4);
    expect(state.board[2].occupant).toBe('A');
    expect(state.board[3].occupant).toBeNull();
    expect(state.board[4].occupant).toBe('B');
    expect(state.players.A.zones.hand).toEqual([...attackerHand, ...attackerDraws]);
    expect(state.players.B.zones.hand).toEqual([...defenderHand, ...defenderDraws]);
    expect(state.players[proposer].diplomats?.ratifiedProposals).toEqual(['de-escalation']);

    const events = state.events.slice(eventCount);
    expect(events.filter(event => event.type === 'cards_drawn')).toEqual([
      expect.objectContaining({
        actor: refugeRecipient,
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      expect.objectContaining({
        actor: accepter,
        payload: expect.objectContaining({ count: 1, purpose: 'De-escalation accepted effect' }),
      }),
      expect.objectContaining({
        actor: proposer,
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      }),
    ]);
    for (const playerId of ['A', 'B'] as const) {
      expect(viewV070GameForPlayer(state, playerId).events.some(event =>
        event.type === 'drawn_card_identity' && event.actor !== playerId
      )).toBe(false);
    }
    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
    expect(events.map(event => event.type)).not.toContain('gambit_set');
    expect(events.map(event => event.type)).not.toContain('battle_outcome');
    expect(events.map(event => event.type)).not.toContain('battle_aftermath_complete');
  });

  test.each([
    { leader: 'Senator', pair: senatorPair, cordialityDrawCount: 0 },
    { leader: 'Ambassador', pair: ambassadorPair, cordialityDrawCount: 1 },
  ])('accepted Capitulation with the defending $leader resolves Refuge before the Proposal draw', ({
    pair,
    cordialityDrawCount,
  }) => {
    let state = activeBattle({ A: pair.B, B: pair.A });
    state.board[4].territoryId = 'territory-refuge';
    state.board[4].blank = false;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'B',
      proposalId: 'capitulation',
    });
    const attackerHand = [...state.players.A.zones.hand];
    const defenderHand = [...state.players.B.zones.hand];
    const attackerDraw = state.players.A.zones.drawPile[0];
    const defenderDrawCount = 1 + cordialityDrawCount;
    const defenderDraws = state.players.B.zones.drawPile.slice(0, defenderDrawCount);
    expect(defenderDraws).toHaveLength(defenderDrawCount);
    const eventCount = state.events.length;

    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'A',
      response: 'accept',
    });

    expect(state.players.A.position).toBe(3);
    expect(state.players.B.position).toBe(4);
    expect(state.board.slice(2, 5).map(space => space.occupant)).toEqual([null, 'A', 'B']);
    expect(state.players.A.zones.hand).toEqual([...attackerHand, attackerDraw]);
    expect(state.players.B.zones.hand).toEqual([...defenderHand, ...defenderDraws]);
    expect(state.players.B.diplomats?.ratifiedProposals).toEqual(['capitulation']);

    const events = state.events.slice(eventCount);
    expect(events.filter(event => event.type === 'cards_drawn')).toEqual([
      expect.objectContaining({
        actor: 'B',
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      expect.objectContaining({
        actor: 'A',
        payload: expect.objectContaining({ count: 1, purpose: 'Capitulation accepted effect' }),
      }),
      ...(cordialityDrawCount ? [expect.objectContaining({
        actor: 'B',
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      })] : []),
    ]);
    for (const playerId of ['A', 'B'] as const) {
      expect(viewV070GameForPlayer(state, playerId).events.some(event =>
        event.type === 'drawn_card_identity' && event.actor !== playerId
      )).toBe(false);
    }
    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
    expect(events.map(event => event.type)).not.toContain('gambit_set');
    expect(events.map(event => event.type)).not.toContain('battle_outcome');
    expect(events.map(event => event.type)).not.toContain('battle_aftermath_complete');
  });

  test.each([
    { leader: 'Senator', pair: senatorPair, cordialityDrawCount: 0 },
    { leader: 'Ambassador', pair: ambassadorPair, cordialityDrawCount: 1 },
  ])('accepted Ultimatum with the $leader moves the defender to Refuge and the Diplomat to the contested position', ({
    pair,
    cordialityDrawCount,
  }) => {
    let state = activeBattle(pair);
    state.players.A.diplomats!.influence = 2;
    state.board[4].territoryId = 'territory-refuge';
    state.board[4].blank = false;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'ultimatum',
    });
    const attackerHand = [...state.players.A.zones.hand];
    const cordialityDraws = state.players.A.zones.drawPile.slice(0, cordialityDrawCount);
    const defenderHand = [...state.players.B.zones.hand];
    const defenderDraw = state.players.B.zones.drawPile[0];
    const eventCount = state.events.length;
    expect(defenderDraw).toBeDefined();
    expect(cordialityDraws).toHaveLength(cordialityDrawCount);

    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'accept',
    });

    expect(state.players.A.position).toBe(3);
    expect(state.players.B.position).toBe(4);
    expect(state.board.slice(2, 5).map(space => space.occupant)).toEqual([null, 'A', 'B']);
    expect(state.players.A.zones.hand).toEqual([...attackerHand, ...cordialityDraws]);
    expect(state.players.B.zones.hand).toEqual([...defenderHand, defenderDraw]);
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual(['ultimatum']);

    const events = state.events.slice(eventCount);
    expect(events.filter(event => event.type === 'cards_drawn')).toEqual([
      expect.objectContaining({
        actor: 'B',
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      ...cordialityDraws.map(() => expect.objectContaining({
        actor: 'A',
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      })),
    ]);
    for (const playerId of ['A', 'B'] as const) {
      expect(viewV070GameForPlayer(state, playerId).events.some(event =>
        event.type === 'drawn_card_identity' && event.actor !== playerId
      )).toBe(false);
    }
    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
    expect(events.map(event => event.type)).not.toContain('gambit_set');
    expect(events.map(event => event.type)).not.toContain('battle_outcome');
    expect(events.map(event => event.type)).not.toContain('battle_aftermath_complete');
  });

  test('accepting an already-ratified Ultimatum returns the Stake without another ratification reward', () => {
    let state = activeBattle(senatorPair);
    state.players.A.diplomats!.influence = 2;
    state.players.A.diplomats!.ratifiedProposals = ['ultimatum'];

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'ultimatum',
    });
    expect(state.players.A.diplomats?.influence).toBe(0);
    const eventCount = state.events.length;

    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'accept',
    });

    expect(state.players.A.diplomats?.influence).toBe(2);
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual(['ultimatum']);
    expect(state.events.slice(eventCount).map(event => event.type)).not.toContain('proposal_ratified');
    expect(state.players.A.position).toBe(3);
    expect(state.players.B.position).toBe(4);
    expect(state.board.slice(2, 5).map(space => space.occupant)).toEqual([null, 'A', 'B']);
    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
  });

  test('refused Ultimatum adds one to Battle Total and rewards the winning Diplomat', () => {
    let state = activeBattle(senatorPair);
    state.players.A.diplomats!.influence = 2;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'ultimatum',
    });
    expect(state.players.A.diplomats?.influence).toBe(0);
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });
    state = proceedToOutcome(state);
    state = reduceV070BattleAction(state, { type: 'use_leverage', playerId: 'A', bonus: 0 });
    state = reduceV070BattleAction(state, { type: 'submit_battle_dice', playerId: 'A', values: [4] });
    expect(state.players.A.diplomats?.influence).toBe(0);
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual([]);
    const eventCount = state.events.length;
    state = reduceV070BattleAction(state, { type: 'submit_battle_dice', playerId: 'B', values: [4] });

    expect(state.battleRuntime?.stage).toBe('aftermath');
    expect(state.battleRuntime?.participants.A.battleTotal).toBe(5);
    expect(state.battleRuntime?.participants.B.battleTotal).toBe(4);
    expect(state.players.A.diplomats?.influence).toBe(4);
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual(['ultimatum']);

    const outcomeEvents = state.events.slice(eventCount).filter(event => event.actor === 'A');
    expect(outcomeEvents.filter(event => event.type === 'influence_changed').map(event => event.payload))
      .toEqual([
        expect.objectContaining({ delta: 2, balance: 2, reason: 'Return imposed Stake' }),
        expect.objectContaining({ delta: 2, balance: 4, reason: 'imposed Proposal ratification' }),
      ]);
    expect(outcomeEvents.filter(event => event.type === 'proposal_ratified').map(event => event.payload))
      .toEqual([{ proposalId: 'ultimatum', source: 'imposed', influenceReward: 2 }]);
  });

  test('winning after refusal of an already-ratified Ultimatum returns only the Stake', () => {
    let state = activeBattle(senatorPair);
    state.players.A.diplomats!.influence = 2;
    state.players.A.diplomats!.ratifiedProposals = ['ultimatum'];

    const eventCount = state.events.length;
    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'ultimatum',
    });
    expect(state.players.A.diplomats?.influence).toBe(0);
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });
    state = proceedToOutcome(state);
    state = reduceV070BattleAction(state, { type: 'use_leverage', playerId: 'A', bonus: 0 });
    state = reduceV070BattleAction(state, { type: 'submit_battle_dice', playerId: 'A', values: [4] });
    expect(state.players.A.diplomats?.influence).toBe(0);
    const beforeOutcome = state.events.length;
    state = reduceV070BattleAction(state, { type: 'submit_battle_dice', playerId: 'B', values: [4] });

    expect(state.battle).toEqual(expect.objectContaining({ winner: 'A', loser: 'B' }));
    expect(state.battleRuntime?.stage).toBe('aftermath');
    expect(state.battleRuntime?.terms.stage).toBe('closed');
    expect(state.players.A.diplomats?.influence).toBe(2);
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual(['ultimatum']);
    expect(state.events.slice(eventCount).map(event => event.type)).not.toContain('proposal_ratified');
    expect(state.events.slice(beforeOutcome)
      .filter(event => event.actor === 'A' && event.type === 'influence_changed')
      .map(event => event.payload))
      .toEqual([expect.objectContaining({ delta: 2, balance: 2, reason: 'Return imposed Stake' })]);
  });

  test('the Ambassador forfeits the Stake and leaves Ultimatum unratified after losing refused Terms', () => {
    let state = activeBattle(ambassadorPair);
    state.players.A.diplomats!.influence = 2;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'ultimatum',
    });
    expect(state.players.A.diplomats?.influence).toBe(0);
    const eventCount = state.events.length;
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });
    state = proceedToOutcome(state);
    state = reduceV070BattleAction(state, { type: 'use_leverage', playerId: 'A', bonus: 0 });
    state = reduceV070BattleAction(state, { type: 'submit_battle_dice', playerId: 'A', values: [4] });
    state = reduceV070BattleAction(state, { type: 'submit_battle_dice', playerId: 'B', values: [6] });

    expect(state.battle).toEqual(expect.objectContaining({ winner: 'B', loser: 'A' }));
    expect(state.battleRuntime?.stage).toBe('aftermath');
    expect(state.battleRuntime?.terms.stage).toBe('closed');
    expect(state.battleRuntime?.participants.A.battleTotal).toBe(5);
    expect(state.battleRuntime?.participants.B.battleTotal).toBe(6);
    expect(state.players.A.diplomats?.influence).toBe(0);
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual([]);

    const outcomeEvents = state.events.slice(eventCount).filter(event => event.actor === 'A');
    expect(outcomeEvents.map(event => event.type)).not.toContain('influence_changed');
    expect(outcomeEvents.map(event => event.type)).not.toContain('proposal_ratified');
  });

  test.each([
    { cardsCommitted: 0, stakeLost: 2, invalidSubmission: 'none' },
    { cardsCommitted: 1, stakeLost: 1, invalidSubmission: 'none' },
    { cardsCommitted: 2, stakeLost: 0, invalidSubmission: 'none' },
    { cardsCommitted: 2, stakeLost: 0, invalidSubmission: 'over Stake' },
    { cardsCommitted: 2, stakeLost: 0, invalidSubmission: 'duplicate card instance' },
    { cardsCommitted: 2, stakeLost: 0, invalidSubmission: 'card already in Graveyard' },
    { cardsCommitted: 2, stakeLost: 0, invalidSubmission: 'opening discard in Discard Pile' },
    { cardsCommitted: 2, stakeLost: 0, invalidSubmission: 'opponent Hand card' },
  ])('the Senator commits $cardsCommitted Hand cards to Political Capital after losing refused Ultimatum (invalid submission: $invalidSubmission)', ({ cardsCommitted, stakeLost, invalidSubmission }) => {
    let state = activeBattle(senatorPair);
    state.players.A.diplomats!.influence = 2;
    if (invalidSubmission === 'card already in Graveyard') {
      const [card] = state.players.A.zones.hand.splice(0, 1);
      state.players.A.zones.graveyard.push(card);
    }

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'ultimatum',
    });
    expect(state.players.A.diplomats?.influence).toBe(0);
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });
    state = proceedToOutcome(state);
    state = reduceV070BattleAction(state, { type: 'use_leverage', playerId: 'A', bonus: 0 });
    state = reduceV070BattleAction(state, { type: 'submit_battle_dice', playerId: 'A', values: [4] });
    state = reduceV070BattleAction(state, { type: 'submit_battle_dice', playerId: 'B', values: [6] });

    expect(state.battle).toEqual(expect.objectContaining({ winner: 'B', loser: 'A' }));
    expect(state.battleRuntime?.stage).toBe('aftermath');
    expect(state.battleRuntime?.terms.stage).toBe('political_capital');
    expect(state.players.A.diplomats?.influence).toBe(0);

    const hand = [...state.players.A.zones.hand];
    const graveyard = [...state.players.A.zones.graveyard];
    const discardPile = [...state.players.A.zones.discardPile];
    const opponentHand = [...state.players.B.zones.hand];
    expect(hand.length).toBeGreaterThan(cardsCommitted);
    const firstRecoveryCard = hand.length - cardsCommitted;
    const recoveryCards = hand.slice(firstRecoveryCard);
    expect(new Set(recoveryCards).size).toBe(cardsCommitted);

    if (invalidSubmission !== 'none') {
      let submittedCards: string[];
      let expectedError = 'Political Capital may use at most one Hand card per staked Influence.';
      if (invalidSubmission === 'over Stake') {
        submittedCards = hand.slice(-3);
        expect(new Set(submittedCards).size).toBe(3);
      } else if (invalidSubmission === 'duplicate card instance') {
        submittedCards = [recoveryCards[0], recoveryCards[0]];
      } else {
        let cardsOutsideHand = discardPile;
        if (invalidSubmission === 'card already in Graveyard') {
          cardsOutsideHand = graveyard;
        } else if (invalidSubmission === 'opponent Hand card') {
          cardsOutsideHand = opponentHand;
        }
        const [cardOutsideHand] = cardsOutsideHand;
        expect(cardOutsideHand).toBeDefined();
        expect(hand).not.toContain(cardOutsideHand);
        submittedCards = [recoveryCards[0], cardOutsideHand];
        expectedError = 'Political Capital cards must come from the Diplomat’s Hand.';
      }
      const eventsBeforeAttempt = state.events.length;
      expect(() => reduceV070BattleAction(state, {
        type: 'resolve_political_capital',
        playerId: 'A',
        cardInstanceIds: submittedCards,
      })).toThrow(expectedError);
      expect(state.players.A.zones.hand).toEqual(hand);
      expect(state.players.A.zones.graveyard).toEqual(graveyard);
      expect(state.players.A.zones.discardPile).toEqual(discardPile);
      expect(state.players.B.zones.hand).toEqual(opponentHand);
      expect(state.players.A.diplomats?.influence).toBe(0);
      expect(state.battleRuntime?.terms.stage).toBe('political_capital');
      expect(state.battleRuntime?.terms.politicalCapitalPending).toBe(true);
      expect(state.events).toHaveLength(eventsBeforeAttempt);
    }

    state = reduceV070BattleAction(state, {
      type: 'resolve_political_capital',
      playerId: 'A',
      cardInstanceIds: recoveryCards,
    });

    expect(state.players.A.zones.hand).toEqual(hand.slice(0, firstRecoveryCard));
    expect(state.players.A.zones.graveyard).toEqual([...graveyard, ...recoveryCards]);
    expect(state.players.A.zones.discardPile).toEqual(discardPile);
    expect(state.players.B.zones.hand).toEqual(opponentHand);
    expect(state.players.A.diplomats?.influence).toBe(cardsCommitted);
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual([]);
    expect(state.battleRuntime?.terms.stage).toBe('closed');
    expect(state.events).toContainEqual(expect.objectContaining({
      type: 'political_capital_resolved',
      actor: 'A',
      payload: { cardsCommitted, stakeLost },
    }));

    const eventCount = state.events.length;
    state = reduceV070BattleAction(state, { type: 'complete_aftermath', playerId: 'A' });
    expect(state.battle).toBeNull();
    expect(state.events.slice(eventCount)).toContainEqual(expect.objectContaining({
      type: 'battle_aftermath_complete',
    }));
  });

  test('accepted Ultimatum from the defending Ambassador resolves Refuge before Cordiality', () => {
    let state = activeBattle({ A: ambassadorPair.B, B: ambassadorPair.A });
    state.players.B.diplomats!.influence = 2;
    state.board[2].territoryId = 'territory-refuge';
    state.board[2].blank = false;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'B',
      proposalId: 'ultimatum',
    });
    const attackerHand = [...state.players.A.zones.hand];
    const defenderHand = [...state.players.B.zones.hand];
    const attackerDraw = state.players.A.zones.drawPile[0];
    const defenderDraw = state.players.B.zones.drawPile[0];
    const eventCount = state.events.length;
    expect(attackerDraw).toBeDefined();
    expect(defenderDraw).toBeDefined();

    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'A',
      response: 'accept',
    });

    expect(state.players.A.position).toBe(2);
    expect(state.players.B.position).toBe(3);
    expect(state.board.slice(2, 5).map(space => space.occupant)).toEqual(['A', 'B', null]);
    expect(state.players.A.zones.hand).toEqual([...attackerHand, attackerDraw]);
    expect(state.players.B.zones.hand).toEqual([...defenderHand, defenderDraw]);
    expect(state.players.B.diplomats?.ratifiedProposals).toEqual(['ultimatum']);
    expect(state.players.B.diplomats?.influence).toBe(3);

    const events = state.events.slice(eventCount);
    expect(events.filter(event => event.type === 'cards_drawn')).toEqual([
      expect.objectContaining({
        actor: 'A',
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      expect.objectContaining({
        actor: 'B',
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      }),
    ]);
    for (const playerId of ['A', 'B'] as const) {
      expect(viewV070GameForPlayer(state, playerId).events.some(event =>
        event.type === 'drawn_card_identity' && event.actor !== playerId
      )).toBe(false);
    }
    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
    expect(events.map(event => event.type)).not.toContain('gambit_set');
    expect(events.map(event => event.type)).not.toContain('battle_outcome');
    expect(events.map(event => event.type)).not.toContain('battle_aftermath_complete');
  });

  test.each([
    { leader: 'Senator', pair: senatorPair, proposer: 'A', refugePosition: 2, cordialityDrawCount: 0 },
    { leader: 'Senator', pair: senatorPair, proposer: 'A', refugePosition: 4, cordialityDrawCount: 0 },
    { leader: 'Ambassador', pair: ambassadorPair, proposer: 'A', refugePosition: 2, cordialityDrawCount: 1 },
    { leader: 'Ambassador', pair: ambassadorPair, proposer: 'A', refugePosition: 4, cordialityDrawCount: 1 },
    { leader: 'Ambassador', pair: ambassadorPair, proposer: 'B', refugePosition: 2, cordialityDrawCount: 1 },
    { leader: 'Ambassador', pair: ambassadorPair, proposer: 'B', refugePosition: 4, cordialityDrawCount: 1 },
  ] as const)('accepted Open Channels from $leader ($proposer) reveals both Hands before withdrawal to Refuge at $refugePosition', ({
    pair,
    proposer,
    refugePosition,
    cordialityDrawCount,
  }) => {
    const accepter = proposer === 'A' ? 'B' : 'A';
    const refugeRecipient = refugePosition === 2 ? 'A' : 'B';
    let state = activeBattle(proposer === 'A' ? pair : { A: pair.B, B: pair.A });
    state.board[refugePosition].territoryId = 'territory-refuge';
    state.board[refugePosition].blank = false;

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: proposer,
      proposalId: 'open-channels',
    });
    const attackerHand = [...state.players.A.zones.hand];
    const defenderHand = [...state.players.B.zones.hand];
    const attackerDrawCount = Number(refugeRecipient === 'A') + (proposer === 'A' ? cordialityDrawCount : 1);
    const defenderDrawCount = Number(refugeRecipient === 'B') + (proposer === 'B' ? cordialityDrawCount : 1);
    const attackerDraws = state.players.A.zones.drawPile.slice(0, attackerDrawCount);
    const defenderDraws = state.players.B.zones.drawPile.slice(0, defenderDrawCount);
    expect(attackerDraws).toHaveLength(attackerDrawCount);
    expect(defenderDraws).toHaveLength(defenderDrawCount);
    const eventCount = state.events.length;

    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: accepter,
      response: 'accept',
    });

    const events = state.events.slice(eventCount);
    expect(events.filter(event =>
      event.type === 'hands_revealed' || event.type === 'cards_drawn' || event.type === 'territory_effect_applied'
    )).toEqual([
      expect.objectContaining({
        type: 'hands_revealed',
        visibility: 'public',
        payload: {
          A: attackerHand.map(instanceId => ({ instanceId, cardId: state.cardInstances[instanceId].cardId })),
          B: defenderHand.map(instanceId => ({ instanceId, cardId: state.cardInstances[instanceId].cardId })),
        },
      }),
      expect.objectContaining({
        type: 'cards_drawn',
        actor: refugeRecipient,
        payload: expect.objectContaining({ count: 1, purpose: 'Refuge' }),
      }),
      expect.objectContaining({
        type: 'territory_effect_applied',
        actor: refugeRecipient,
        payload: { territoryId: 'territory-refuge', effect: 'withdrawal_draw', territoryPosition: refugePosition },
      }),
      expect.objectContaining({
        type: 'cards_drawn',
        actor: accepter,
        payload: expect.objectContaining({ count: 1, purpose: 'Open Channels accepted effect' }),
      }),
      ...(cordialityDrawCount ? [expect.objectContaining({
        type: 'cards_drawn',
        actor: proposer,
        payload: expect.objectContaining({ count: 1, purpose: 'Ambassador Cordiality' }),
      })] : []),
    ]);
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
    expect(state.players[proposer].diplomats?.ratifiedProposals).toEqual(['open-channels']);
    expect(state.battle).toBeNull();
    expect(state.battleRuntime).toBeNull();
    expect(state.turnState?.phase).toBe('denouement');
    expect(events.map(event => event.type)).not.toContain('gambit_set');
    expect(events.map(event => event.type)).not.toContain('battle_outcome');
    expect(events.map(event => event.type)).not.toContain('battle_aftermath_complete');
  });

  test('Open Channels refusal reveals the opponent Hand privately and grants +1 Reserve', () => {
    let state = activeBattle();

    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'open-channels',
    });
    expect(state.players.A.diplomats?.influence).toBe(0);

    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });
    expect(state.battleRuntime?.participants.A.reserveBonus).toBe(1);

    state = reduceV070BattleAction(state, { type: 'proceed_from_onset', playerId: 'A' });
    state = reduceV070BattleAction(state, { type: 'set_gambit', playerId: 'A' });
    state = reduceV070BattleAction(state, { type: 'set_gambit', playerId: 'B' });

    expect(state.battleRuntime?.participants.A.reserve).toHaveLength(4);
    expect(state.battleRuntime?.participants.B.reserve).toHaveLength(3);

    const aView = viewV070GameForPlayer(state, 'A');
    const bView = viewV070GameForPlayer(state, 'B');
    expect(aView.events.some(event => event.type === 'hand_revealed')).toBe(true);
    expect(bView.events.some(event => event.type === 'hand_revealed')).toBe(false);
  });

  test('refused Orderly Withdrawal and Leverage modify battle total and impose a new Proposal on a win', () => {
    let state = activeBattle();
    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'orderly-withdrawal',
    });
    state = reduceV070BattleAction(state, {
      type: 'respond_to_terms',
      playerId: 'B',
      response: 'refuse',
    });

    state = proceedToOutcome(state);
    expect(state.battleRuntime?.participants.A.battleModifier).toBe(1);

    expect(() => reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'B',
      values: [2],
    })).toThrow('Resolve Leverage');

    state = reduceV070BattleAction(state, {
      type: 'use_leverage',
      playerId: 'A',
      bonus: 1,
    });
    expect(state.players.A.diplomats?.influence).toBe(0);
    expect(state.battleRuntime?.participants.A.battleModifier).toBe(2);

    state = reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'A',
      values: [4],
    });
    state = reduceV070BattleAction(state, {
      type: 'submit_battle_dice',
      playerId: 'B',
      values: [1],
    });

    expect(state.battleRuntime?.stage).toBe('aftermath');
    expect(state.players.A.diplomats?.ratifiedProposals).toEqual(['orderly-withdrawal']);
    expect(state.players.A.diplomats?.influence).toBe(2);
  });

  test('Senator Political Capital recovers staked Influence with Hand cards after losing refused Terms', () => {
    let state = activeBattle(senatorPair);
    state = reduceV070BattleAction(state, {
      type: 'offer_terms',
      playerId: 'A',
      proposalId: 'open-channels',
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

    expect(state.battleRuntime?.terms.stage).toBe('political_capital');
    expect(state.battleRuntime?.terms.politicalCapitalPending).toBe(true);
    expect(state.players.A.diplomats?.influence).toBe(0);

    const recoveryCard = state.players.A.zones.hand[0];
    state = reduceV070BattleAction(state, {
      type: 'resolve_political_capital',
      playerId: 'A',
      cardInstanceIds: [recoveryCard],
    });

    expect(state.players.A.diplomats?.influence).toBe(1);
    expect(state.players.A.diplomats?.politicalCapitalUsedTurn).toBe(state.turnNumber);
    expect(state.players.A.zones.graveyard).toContain(recoveryCard);
    expect(state.battleRuntime?.terms.politicalCapitalPending).toBe(false);

    state = reduceV070BattleAction(state, {
      type: 'complete_aftermath',
      playerId: 'A',
    });
    expect(state.battle).toBeNull();
  });

  test('wins Peace Treaty after Capture with six different ratified Proposals', () => {
    let state = startedGame();
    state.players.A.diplomats!.ratifiedProposals = [
      'de-escalation',
      'orderly-withdrawal',
      'capitulation',
      'open-channels',
      'mutual-disarmament',
      'ultimatum',
    ];

    state = reduceV070TurnAction(state, { type: 'resolve_capture', playerId: 'A' });

    expect(state.stage).toBe('ended');
    expect(state.winner).toBe('A');
    expect(state.turnState).toBeNull();
    expect(state.events.at(-1)).toEqual(expect.objectContaining({
      type: 'game_won',
      actor: 'A',
      payload: expect.objectContaining({
        route: 'peace_treaty',
        ratifiedProposals: 6,
      }),
    }));
  });
});
