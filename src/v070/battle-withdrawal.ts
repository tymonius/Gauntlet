import { drawIntoHand } from './card-draw';
import { appendV070Event, type V070GameState } from './engine';
import { resolveV070Withdrawal, type PlayerId, type V070BattleState } from './rules';
import {
  territoryAtV070Position,
  V070_REFUGE_ID,
  v070PrintedTerritoryEffectActive,
} from './territories-core';

export function resolveV070GameWithdrawal(
  state: V070GameState,
  battle: V070BattleState,
  withdrawingPlayers: readonly PlayerId[],
): V070BattleState {
  const result = resolveV070Withdrawal(battle, withdrawingPlayers);
  for (const playerId of [battle.attacker, battle.defender]) {
    if (!withdrawingPlayers.includes(playerId)) continue;
    const destination = result.positions[playerId];
    if (destination === battle.positions[playerId]) continue;
    const territory = territoryAtV070Position(state, destination);
    if (territory?.territoryId !== V070_REFUGE_ID
      || !v070PrintedTerritoryEffectActive(state, territory, playerId, 'battle')) {
      continue;
    }

    drawIntoHand(state, playerId, 1, 'Refuge');
    appendV070Event(state, {
      type: 'territory_effect_applied',
      actor: playerId,
      visibility: 'public',
      payload: {
        territoryId: V070_REFUGE_ID,
        effect: 'withdrawal_draw',
        territoryPosition: destination,
      },
    });
  }
  return result;
}
