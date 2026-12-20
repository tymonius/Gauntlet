import { v070CanonicalContent } from '../content/v070';
import { v073CollectFollowUpGrants, v073CreateFollowUpQueue } from '../v073/follow-up-movement';
import {
  advanceV070TurnPhase,
  applyV070BattleOutcome,
  defenderHasV070DefensiveEdge,
  proceedV070ToGambits,
  resolveV070BattleOutcome,
  retreatV070Position,
  type PlayerId,
  type V070BattleOutcome,
} from './rules';
import { resolveV070GameWithdrawal } from './battle-withdrawal';
import {
  V070GameActionError,
  appendV070Event,
  type V070GameState,
} from './engine';
import {
  completeV070RelentlessPursuitTransition,
  drawV070Cards,
} from './turn-engine';
import {
  applyV070BattleCardAdditionalRetreats,
  resolveV070AftermathDrawEffects,
  resolveV070SupportedRevealEffects,
  resolveV070UnbrokenRanksCommand,
} from './battle-effects';
import {
  activeV070OverlayAtBattleOnset,
  placeV070OverlayFromBattle,
  placeV070RuinsOverlayFromBattle,
  resolveV070OverlayAfterBattle,
} from './overlays';
import { insertV070TerritoryAtFrontLine } from './gauntlet';
import {
  advanceV070FrontLine,
  nextV070FrontLineTarget,
} from './front-line';
import {
  applyV070Leverage,
  initializeV070TermsWindow,
  offerV070Terms,
  passV070Terms,
  respondToV070Terms,
  resolveV070PoliticalCapital,
  resolveV070ProposalChoice,
  useV070DiplomaticLatitude,
  useV070DiplomaticDivination,
  useV070TradeConcessions,
  useV070GoodFaith,
  useV070NonbindingResolution,
  useV070GunboatDiplomacy,
  useV070NeutralObserversAfterRefusal,
  resolveV070TermsCardChoice,
  useV070PlenipotentiaryAfterRefusal,
  settleV070RefusedTermsOutcome,
  settleV070RefusedTermsWithoutWinner,
  v070LeverageRequiresDecision,
  v070PoliticalCapitalPending,
  v070ProposalChoicePending,
  v070TermsReadyForGambits,
} from './diplomats';
import {
  createV070BattleRuntime,
  type V070BattleCardCommitment,
  type V070BattleCardPostClearAftermathEffect,
  type V070BattleCardPostRollExchange,
  type V070BattleCardPostRollReroll,
  type V070BattleRuntime
} from './battle-types';
import {
  replaceableV070AssetInstanceIds,
  resolveV070AssetLimitRemoval,
} from './assets';
import {
  applyV070ResistanceAssetOnsetEffects,
  bankV070ResistanceFromBattle,
  v070ResistanceBattleBankNeedsReplacementChoice,
  v070ResistanceBattleBankReplacementInstanceIds,
} from './resistance';
import {
  V070_REARGUARD_ID,
  bankV070RearguardFromBattle,
} from './rearguard';
import { applyV070FogOfWarOverlayAtBattleOnset } from './fog-of-war';
import {
  recordV070ExecutiveHostileTakeoverEligibility,
  resolveV070CapitalGainsOnBattleLoss,
  v070DeedOwner,
} from './financiers';
import {
  recordV070IntelligenceBattleOutcomeForMission,
  useV070RangerFieldcraft,
} from './intelligence';
import {
  clearV070AccursedWagersForCurrentBattle,
  v070AccursedWagersForCurrentBattle,
} from './accursed-wager';
import {
  activeV070PrintedBattleTerritory,
  applyV070CoreBattleTerritoryEffects,
  chooseV070DisruptedSupplyLinesActiveAsset,
  applyV070AdvancedBattleTerritoryEffects,
  applyV070NoQuarterAdditionalRetreat,
  V070_ARENA_SPOILS_OF_WAR_ID,
  V070_FIELD_HOSPITAL_ID,
  V070_OLD_BATTLEFIELD_ID,
  V070_POISONOUS_GAS_ID,
  assertV070GraveyardExitAllowed,
  v070DisruptedSupplyLinesSelectionRequired,
  v070MonasteryBlocksGraveyardExit,
} from './territories';
import { releaseV070SmugglersRunStashForUse } from './smugglers-run';
import {
  useV070SanctionsBlockadeInAftermath,
  useV070SanctionsCensureAfterRefusal,
  useV070SanctionsEmbargoAfterRefusal,
} from './sanctions';
import { openV070BlockadeChoicesForPositionChange } from './movement-triggers';
import {
  openV070PathsOfShadowBattleChoice,
  resolveV070PathsOfShadowBattleChoice,
} from './paths-of-shadow-battle';
import {
  observeV070NormalBattleRetreat,
  v070NormalBattleRetreatApplied,
  v070PlayerRetreatedInBattle,
} from './retreat-step';
import {
  clearV070AssetFaceState,
  isV070AssetActive,
} from './asset-face-state';
import {
  applyV070BlasphemyForBattleReveal,
  applyV070NormalAftermathConviction,
  v070CondemnationAppliesToPlayerTactic,
} from './inquisition';
import {
  applyV070RetributionUse,
  markV070RetributionProcessed,
  resolveV070RetributionResponse,
  v070RetributionEligibleInstanceIds,
} from './retribution';
import {
  gainV070MilitaryCommandForBattleWin,
  useV070CommandantEntrench,
  useV070CommandantFortify,
  useV070CommandantRepel,
  useV070GeneralRally,
  useV070GeneralRout,
  v070GeneralRoutAvailableAtEndOfAftermath,
} from './military';
import {
  useV070GrandInquisitorFinalJudgment,
  useV070WitchHunterRelentlessPursuit,
  v070GrandInquisitorFinalJudgmentAvailable,
  v070WitchHunterRelentlessPursuitAvailable,
} from './inquisition-leaders';
import {
  resolveV070PurgeHandChoice,
  type V070PurgePrintedCost,
} from './purge';
import {
  applyV070MysticConvergence,
  applyV070MysticShatteringAtDiceEntry,
  completeV070MysticBloodAfterBattleWin,
  completeV070MysticEchoesAfterBattleWin,
  completeV070MysticConsecrationAfterBattleWin,
  passV070GuardiansOfTheCircle,
  prepareV070MysticLossInterruption,
  recordV070MysticBattleEffectApplied,
  reconcileV070MysticEquivalenceHand,
  reconcileV070MysticCrossingOccupation,
  resolveV070MysticEquivalencePrintedPlay,
  v070MysticEquivalenceRevealedCard,
  recordV070MysticCrossingEligibility,
  recordV070MysticQualifyingHandSacrifice,
  passV070MysticInvocation,
  resolveV070MateriaPrimaAfterAftermath,
  resolveV070MysticRitualVictory,
  resolveV070MysticShatteringAtOutcome,
  useV070GuardiansOfTheCircle,
  useV070MysticInvocation,
  useV070MysticTransmutation,
  v070MysticInvocationPendingPlayers,
} from './mystics';
import {
  V070_GRAVE_WARD_ID,
  V070_NECROMANCY_ID,
  V070_SOUL_FOR_SOUL_ID,
} from './post-clear-mystic-cards';
import {
  V070_FATES_TOLL_ID,
  V070_VALOR_ID,
} from './post-roll-reroll-cards';
import { V070_REVOLUTION_ID } from './post-roll-exchange-cards';
import {
  beginV070FinancierAftermathEffect,
  declineV070FinancierAftermathEffect,
  pendingV070FinancierAftermathChoice,
  v070FinancierAftermathEffectEligible,
  v070FinancierAftermathEffectIsOptional,
  v070FinancierAftermathEffects,
} from './financier-aftermath-battle';
import {
  resolveV070GuiltByAssociationAftermath,
  v070GuiltByAssociationAftermathEffects,
  v070GuiltByAssociationTargetInstanceIds,
} from './guilt-by-association-battle';
import {
  resolveV070HellfireAftermathEffect,
  v070HellfireAftermathEffectEligible,
  v070HellfireAftermathEffects,
} from './hellfire-battle';
import {
  resolveV070RedemptionAftermath,
  v070RedemptionAftermathEffects,
  v070RedemptionTargetInstanceIds,
} from './redemption-battle';
import {
  declineV070WarCrimesAftermathEffect,
  resolveV070WarCrimesAftermathEffect,
  v070WarCrimesAftermathEffectEligible,
  v070WarCrimesAftermathEffects,
  v070WarCrimesForcesTacticGraveyard,
} from './war-crimes-battle';
import {
  applyV070PlenipotentiaryBattleOutcome,
  declineV070PlenipotentiaryAftermathEffect,
  resolveV070PlenipotentiaryAftermathEffect,
  v070PlenipotentiaryAftermathEffectEligible,
  v070PlenipotentiaryAftermathEffectIsOptional,
  v070PlenipotentiaryAftermathEffects,
  v070PlenipotentiaryAftermathTargetInstanceIds,
} from './plenipotentiary-battle';
import {
  recordV070VictoryResultBenefit,
  v070VictoryResultBenefitProhibited,
} from './victory-result-restrictions';

export const V070_NORMAL_BATTLE_DICE = 1 as const;

export type V070BattleAction =
  | { type: 'pass_terms'; playerId: PlayerId }
  | { type: 'offer_terms'; playerId: PlayerId; proposalId: string }
  | { type: 'respond_to_terms'; playerId: PlayerId; response: 'accept' | 'refuse' }
  | {
      type: 'use_diplomatic_latitude';
      playerId: PlayerId;
      cardInstanceId: string;
      secondProposalId: string;
    }
  | { type: 'use_plenipotentiary'; playerId: PlayerId; cardInstanceId: string }
  | {
      type: 'use_diplomatic_divination';
      playerId: PlayerId;
      cardInstanceId: string;
      prediction: 'accept' | 'refuse';
    }
  | { type: 'use_trade_concessions'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'use_good_faith'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'use_nonbinding_resolution'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'use_gunboat_diplomacy'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'use_neutral_observers'; playerId: PlayerId; cardInstanceId: string }
  | {
      type: 'use_sanctions_blockade';
      playerId: PlayerId;
      cardInstanceId: string;
      territoryPosition: number;
    }
  | {
      type: 'use_sanctions_censure';
      playerId: PlayerId;
      cardInstanceId: string;
      replaceAssetInstanceId?: string;
    }
  | {
      type: 'use_sanctions_embargo';
      playerId: PlayerId;
      cardInstanceId: string;
      replaceAssetInstanceId?: string;
    }
  | {
      type: 'resolve_asset_limit_removal';
      playerId: PlayerId;
      instanceIds: readonly string[];
    }
  | {
      type: 'resolve_terms_card_choice';
      playerId: PlayerId;
      choice?:
        | 'ratify'
        | 'decline_ratification'
        | 'draw_two'
        | 'bank_asset'
        | 'place_overlay'
        | 'decline_overlay';
      cardInstanceId?: string;
      replaceAssetInstanceId?: string;
    }
  | {
      type: 'resolve_proposal_choice';
      playerId: PlayerId;
      cardInstanceId?: string;
      replaceAssetInstanceId?: string;
      proposalId?: string;
    }
  | { type: 'use_leverage'; playerId: PlayerId; bonus: number }
  | { type: 'resolve_political_capital'; playerId: PlayerId; cardInstanceIds: readonly string[] }
  | { type: 'proceed_from_onset'; playerId: PlayerId }
  | { type: 'set_gambit'; playerId: PlayerId; cardInstanceId?: string }
  | { type: 'set_smugglers_run_gambit'; playerId: PlayerId }
  | { type: 'reveal_gambits'; playerId: PlayerId }
  | { type: 'choose_tactic'; playerId: PlayerId; cardInstanceId?: string }
  | { type: 'reveal_tactics'; playerId: PlayerId }
  | { type: 'submit_battle_dice'; playerId: PlayerId; values: readonly number[] }
  | {
      type: 'resolve_battle_post_roll_reroll';
      playerId: PlayerId;
      sourceInstanceId: string;
      value: number;
      costInstanceId?: string;
    }
  | {
      type: 'pass_battle_post_roll_reroll';
      playerId: PlayerId;
      sourceInstanceId: string;
    }
  | {
      type: 'resolve_battle_post_roll_exchange';
      playerId: PlayerId;
      sourceInstanceId: string;
    }
  | {
      type: 'pass_battle_post_roll_exchange';
      playerId: PlayerId;
      sourceInstanceId: string;
    }
  | { type: 'submit_tiebreak_roll'; playerId: PlayerId; value: number }
  | { type: 'use_safe_conduct'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'pass_loss_replacement'; playerId: PlayerId }
  | {
      type: 'resolve_paths_of_shadow_battle';
      playerId: PlayerId;
      territoryPosition?: number;
      discardInstanceId?: string;
    }
  | {
      type: 'resolve_accursed_wager_discard';
      playerId: PlayerId;
      cardInstanceId: string;
    }
  | {
      type: 'resolve_battle_aftermath_controlled_effect';
      playerId: PlayerId;
      sourceInstanceId: string;
      targetInstanceId?: string;
      replaceAssetInstanceId?: string;
    }
  | {
      type: 'pass_battle_aftermath_controlled_effect';
      playerId: PlayerId;
      sourceInstanceId: string;
    }
  | {
      type: 'resolve_battle_aftermath_hand_discard';
      playerId: PlayerId;
      cardInstanceId: string;
    }
  | {
      type: 'resolve_battle_post_clear_aftermath_effect';
      playerId: PlayerId;
      sourceInstanceId: string;
      targetInstanceId?: string;
      handInstanceId?: string;
      graveyardInstanceId?: string;
      targetInstanceIds?: readonly string[];
    }
  | {
      type: 'pass_battle_post_clear_aftermath_effect';
      playerId: PlayerId;
      sourceInstanceId: string;
    }
  | {
      type: 'pass_retribution_asset';
      playerId: PlayerId;
      assetInstanceId: string;
    }
  | {
      type: 'resolve_retribution_response';
      playerId: PlayerId;
      choice: 'asset' | 'conviction';
      assetInstanceId?: string;
    }
  | {
      type: 'resolve_territory_aftermath_choice';
      playerId: PlayerId;
      cardInstanceId?: string;
    }
  | {
      type: 'resolve_training_grounds_redraw';
      playerId: PlayerId;
      use: boolean;
    }
  | {
      type: 'resolve_poisonous_gas_reserve_graveyard';
      playerId: PlayerId;
      cardInstanceId: string;
    }
  | {
      type: 'choose_disrupted_supply_lines_active_asset';
      playerId: PlayerId;
      assetInstanceId: string;
    }
  | { type: 'use_general_rally'; playerId: PlayerId }
  | { type: 'use_commandant_entrench'; playerId: PlayerId }
  | { type: 'use_commandant_repel'; playerId: PlayerId }
  | { type: 'use_commandant_fortify'; playerId: PlayerId }
  | { type: 'use_general_rout'; playerId: PlayerId }
  | {
      type: 'use_mystic_transmutation';
      playerId: PlayerId;
      cardInstanceId: string;
    }
  | {
      type: 'use_mystic_invocation';
      playerId: PlayerId;
      targetInstanceId: string;
    }
  | { type: 'pass_mystic_invocation'; playerId: PlayerId }
  | {
      type: 'use_guardians_of_the_circle';
      playerId: PlayerId;
      cardInstanceId: string;
    }
  | { type: 'pass_guardians_of_the_circle'; playerId: PlayerId }
  | {
      type: 'use_grand_inquisitor_final_judgment';
      playerId: PlayerId;
      printedCost: V070PurgePrintedCost;
      discardMode?: 'top' | 'combined';
      targetInstanceIds?: readonly string[];
      assetInstanceId?: string;
    }
  | { type: 'pass_grand_inquisitor_final_judgment'; playerId: PlayerId }
  | { type: 'use_witch_hunter_relentless_pursuit'; playerId: PlayerId }
  | { type: 'pass_witch_hunter_relentless_pursuit'; playerId: PlayerId }
  | {
      type: 'resolve_inquisition_purge_hand_choice';
      playerId: PlayerId;
      targetInstanceId: string;
    }
  | {
      type: 'use_ranger_fieldcraft';
      playerId: PlayerId;
      territoryPosition: number;
    }
  | { type: 'complete_aftermath'; playerId: PlayerId };

export function reduceV070BattleAction(
  state: V070GameState,
  action: V070BattleAction,
): V070GameState {
  if (state.stage !== 'playing' || !state.battle || !state.activePlayer) {
    throw new V070GameActionError('Battle actions require an active v0.7.0 battle.');
  }
  if (action.playerId !== state.battle.attacker && action.playerId !== state.battle.defender) {
    throw new V070GameActionError('Only battle participants may act in this battle.');
  }
  const disruptedSelectionPlayers = [
    state.battle.attacker,
    state.battle.defender,
  ].filter(playerId =>
    v070DisruptedSupplyLinesSelectionRequired(state, playerId)
  );
  if (disruptedSelectionPlayers.length > 0
    && action.type !== 'use_ranger_fieldcraft'
    && (
      action.type !== 'choose_disrupted_supply_lines_active_asset'
      || !disruptedSelectionPlayers.includes(action.playerId)
    )) {
    throw new V070GameActionError(
      'Choose each required active Asset for Disrupted Supply Lines before continuing the battle.',
    );
  }
  if (state.battleRuntime?.pendingPathsOfShadowBattleChoice
    && action.type !== 'resolve_paths_of_shadow_battle') {
    throw new V070GameActionError(
      'Resolve or decline the pending Paths of Shadow loss replacement before continuing the battle.',
    );
  }
  if (state.battleRuntime?.pendingAccursedWager
    && action.type !== 'resolve_accursed_wager_discard') {
    throw new V070GameActionError(
      'Resolve the pending Accursed Wager discard before continuing the Aftermath.',
    );
  }
  if (state.battleRuntime?.pendingBattleAftermathControlledEffectChoice
    && action.type !== 'resolve_battle_aftermath_controlled_effect'
    && action.type !== 'pass_battle_aftermath_controlled_effect'
    && action.type !== 'pass_retribution_asset') {
    throw new V070GameActionError(
      'Resolve the pending shared-timing Aftermath card effect before continuing the Aftermath.',
    );
  }
  if (state.battleRuntime?.aftermathCardsCleared
    && state.battleRuntime.battleCardAftermathHandDiscardRequirements.length > 0
    && action.type !== 'resolve_battle_aftermath_hand_discard') {
    throw new V070GameActionError(
      'Resolve the pending Aftermath hand discard before continuing the Aftermath.',
    );
  }
  if (state.battleRuntime?.pendingBattlePostRollChoice
    && action.type !== 'resolve_battle_post_roll_reroll'
    && action.type !== 'pass_battle_post_roll_reroll'
    && action.type !== 'use_mystic_invocation'
    && action.type !== 'pass_mystic_invocation') {
    throw new V070GameActionError(
      'Resolve the pending post-roll reroll effect before continuing the battle.',
    );
  }
  if (state.battleRuntime?.pendingBattlePostRollExchangeChoice
    && action.type !== 'resolve_battle_post_roll_exchange'
    && action.type !== 'pass_battle_post_roll_exchange') {
    throw new V070GameActionError(
      'Resolve the pending post-reroll exchange effect before continuing the battle.',
    );
  }
  if (state.battleRuntime?.pendingBattlePostClearAftermathChoice
    && action.type !== 'resolve_battle_post_clear_aftermath_effect'
    && action.type !== 'pass_battle_post_clear_aftermath_effect'
    && action.type !== 'use_mystic_invocation'
    && action.type !== 'pass_mystic_invocation') {
    throw new V070GameActionError(
      'Resolve the pending post-clear Aftermath effect before continuing the Aftermath.',
    );
  }
  if (state.battleRuntime?.pendingRetributionResponse
    && action.type !== 'resolve_retribution_response') {
    throw new V070GameActionError(
      'Resolve the pending Retribution response before continuing the Aftermath.',
    );
  }
  if (state.battleRuntime?.pendingTerritoryAftermathChoice
    && action.type !== 'resolve_territory_aftermath_choice') {
    throw new V070GameActionError(
      'Resolve the pending Territory Aftermath choice before continuing the Aftermath.',
    );
  }
  if (state.battleRuntime?.pendingPoisonousGasAftermath
    && action.type !== 'resolve_poisonous_gas_reserve_graveyard') {
    throw new V070GameActionError(
      'Resolve the pending Poisonous Gas Reserve loss before continuing the Aftermath.',
    );
  }
  const invocationPlayers = v070MysticInvocationPendingPlayers(state);
  if (invocationPlayers.length > 0) {
    const resolvingInvocation =
      (action.type === 'use_mystic_invocation'
        || action.type === 'pass_mystic_invocation')
      && invocationPlayers.includes(action.playerId);
    if (!resolvingInvocation) {
      throw new V070GameActionError(
        'Resolve or decline the pending Mystics Invocation before continuing the battle.',
      );
    }
  }
  if (state.battleRuntime?.stage === 'choose_tactics'
    && state.battleRuntime.trainingGroundsRedrawPlayer
    && !state.battleRuntime.trainingGroundsRedrawResolved
    && action.type !== 'resolve_training_grounds_redraw') {
    throw new V070GameActionError(
      'Resolve the pending Training Grounds Reserve redraw choice before choosing Tactics.',
    );
  }
  if (state.pendingAssetLimitChoice && action.type !== 'resolve_asset_limit_removal') {
    throw new V070GameActionError(
      'Resolve the pending Asset-limit Removal before continuing the battle.',
    );
  }
  if (state.pendingSanctionChoices.length > 0) {
    throw new V070GameActionError(
      'Resolve the pending Sanction movement choice before continuing the battle.',
    );
  }
  if (state.pendingPurgeChoice
    && action.type !== 'resolve_inquisition_purge_hand_choice') {
    throw new V070GameActionError(
      'Resolve the pending Final Judgment Purge choice before continuing the battle.',
    );
  }
  if (state.battleRuntime?.guardiansWindowOpen
    && action.type !== 'use_guardians_of_the_circle'
    && action.type !== 'pass_guardians_of_the_circle') {
    throw new V070GameActionError(
      'Resolve or decline the pending Guardians of the Circle opportunity before continuing.',
    );
  }
  if (state.battleRuntime?.finalJudgmentWindowOpen
    && action.type !== 'use_grand_inquisitor_final_judgment'
    && action.type !== 'pass_grand_inquisitor_final_judgment') {
    throw new V070GameActionError(
      'Resolve or decline the pending Final Judgment opportunity before continuing.',
    );
  }
  if (state.battleRuntime?.relentlessPursuitWindowOpen
    && action.type !== 'use_witch_hunter_relentless_pursuit'
    && action.type !== 'pass_witch_hunter_relentless_pursuit') {
    throw new V070GameActionError(
      'Resolve or decline the pending Relentless Pursuit opportunity before continuing.',
    );
  }
  if (state.battleRuntime?.routWindowOpen
    && action.type !== 'use_general_rout'
    && action.type !== 'complete_aftermath') {
    throw new V070GameActionError(
      'Resolve or decline the pending General Rout opportunity before continuing.',
    );
  }

  if (state.v073GiveChaseBattleRestriction?.owner === state.battle.attacker
    && (action.type === 'use_general_rally'
      || action.type === 'use_general_rout'
      || action.type === 'use_commandant_entrench'
      || action.type === 'use_commandant_repel'
      || action.type === 'use_commandant_fortify')) {
    throw new V070GameActionError('Give Chase prohibits Orders in the battle it initiated.');
  }

  const next = structuredClone(state) as V070GameState;

  if (action.type === 'use_ranger_fieldcraft' && !next.battleRuntime) {
    useV070RangerFieldcraft(
      next,
      action.playerId,
      action.territoryPosition,
    );
    ensureBattleRuntime(next);
    reconcileV070MysticEquivalenceHand(next);
    reconcileV070MysticCrossingOccupation(next);
    return next;
  }

  ensureBattleRuntime(next);

  switch (action.type) {
    case 'pass_terms':
      passV070Terms(next, action.playerId);
      break;
    case 'offer_terms':
      offerV070Terms(next, action.playerId, action.proposalId);
      break;
    case 'respond_to_terms':
      respondToV070Terms(next, action.playerId, action.response);
      break;
    case 'use_diplomatic_latitude':
      useV070DiplomaticLatitude(
        next,
        action.playerId,
        action.cardInstanceId,
        action.secondProposalId,
      );
      break;
    case 'use_plenipotentiary':
      useV070PlenipotentiaryAfterRefusal(next, action.playerId, action.cardInstanceId);
      break;
    case 'use_diplomatic_divination':
      useV070DiplomaticDivination(next, action.playerId, action.cardInstanceId, action.prediction);
      break;
    case 'use_trade_concessions':
      useV070TradeConcessions(next, action.playerId, action.cardInstanceId);
      break;
    case 'use_good_faith':
      useV070GoodFaith(next, action.playerId, action.cardInstanceId);
      break;
    case 'use_nonbinding_resolution':
      useV070NonbindingResolution(next, action.playerId, action.cardInstanceId);
      break;
    case 'use_gunboat_diplomacy':
      useV070GunboatDiplomacy(next, action.playerId, action.cardInstanceId);
      break;
    case 'use_neutral_observers':
      useV070NeutralObserversAfterRefusal(next, action.playerId, action.cardInstanceId);
      break;
    case 'use_sanctions_blockade':
      useV070SanctionsBlockadeInAftermath(
        next,
        action.playerId,
        action.cardInstanceId,
        action.territoryPosition,
      );
      break;
    case 'use_sanctions_censure':
      useV070SanctionsCensureAfterRefusal(
        next,
        action.playerId,
        action.cardInstanceId,
        action.replaceAssetInstanceId,
      );
      break;
    case 'use_sanctions_embargo':
      useV070SanctionsEmbargoAfterRefusal(
        next,
        action.playerId,
        action.cardInstanceId,
        action.replaceAssetInstanceId,
      );
      break;
    case 'resolve_asset_limit_removal':
      resolveV070AssetLimitRemoval(next, action.playerId, action.instanceIds);
      break;
    case 'resolve_terms_card_choice':
      resolveV070TermsCardChoice(
        next,
        action.playerId,
        action.choice,
        action.cardInstanceId,
        action.replaceAssetInstanceId,
      );
      break;
    case 'resolve_proposal_choice':
      resolveV070ProposalChoice(
        next,
        action.playerId,
        action.cardInstanceId,
        action.replaceAssetInstanceId,
        action.proposalId,
      );
      break;
    case 'use_leverage':
      applyV070Leverage(next, action.playerId, action.bonus);
      break;
    case 'resolve_political_capital':
      resolveV070PoliticalCapital(next, action.playerId, action.cardInstanceIds);
      break;
    case 'proceed_from_onset':
      proceedFromOnset(next, action.playerId);
      break;
    case 'set_gambit':
      setGambit(next, action.playerId, action.cardInstanceId);
      break;
    case 'set_smugglers_run_gambit':
      setSmugglersRunGambit(next, action.playerId);
      break;
    case 'reveal_gambits':
      revealBattleRole(next, action.playerId, 'gambit');
      break;
    case 'choose_tactic':
      chooseTactic(next, action.playerId, action.cardInstanceId);
      break;
    case 'reveal_tactics':
      revealBattleRole(next, action.playerId, 'tactic');
      break;
    case 'submit_battle_dice':
      submitBattleDice(next, action.playerId, action.values);
      break;
    case 'resolve_battle_post_roll_reroll':
      resolveBattlePostRollReroll(
        next,
        action.playerId,
        action.sourceInstanceId,
        action.value,
        action.costInstanceId,
      );
      break;
    case 'pass_battle_post_roll_reroll':
      passBattlePostRollReroll(
        next,
        action.playerId,
        action.sourceInstanceId,
      );
      break;
    case 'resolve_battle_post_roll_exchange':
      resolveBattlePostRollExchange(
        next,
        action.playerId,
        action.sourceInstanceId,
      );
      break;
    case 'pass_battle_post_roll_exchange':
      passBattlePostRollExchange(
        next,
        action.playerId,
        action.sourceInstanceId,
      );
      break;
    case 'submit_tiebreak_roll':
      submitTiebreak(next, action.playerId, action.value);
      break;
    case 'use_safe_conduct':
      useSafeConduct(next, action.playerId, action.cardInstanceId);
      break;
    case 'pass_loss_replacement':
      passLossReplacement(next, action.playerId);
      break;
    case 'resolve_paths_of_shadow_battle': {
      const resolved = resolveV070PathsOfShadowBattleChoice(
        next,
        action.playerId,
        action.territoryPosition,
        action.discardInstanceId,
      );
      finalizeOutcome(
        next,
        resolved.outcome,
        resolved.replacementPosition === null
          ? undefined
          : {
              playerId: action.playerId,
              position: resolved.replacementPosition,
              sourceInstanceId: resolved.sourceInstanceId,
            },
      );
      break;
    }
    case 'resolve_accursed_wager_discard':
      resolveAccursedWagerDiscard(
        next,
        action.playerId,
        action.cardInstanceId,
      );
      break;
    case 'resolve_battle_aftermath_controlled_effect':
      resolveBattleAftermathControlledEffectChoice(
        next,
        action.playerId,
        action.sourceInstanceId,
        action.targetInstanceId,
        action.replaceAssetInstanceId,
      );
      break;
    case 'pass_battle_aftermath_controlled_effect':
      passBattleAftermathControlledEffectChoice(
        next,
        action.playerId,
        action.sourceInstanceId,
      );
      break;
    case 'resolve_battle_aftermath_hand_discard':
      resolveBattleAftermathHandDiscard(
        next,
        action.playerId,
        action.cardInstanceId,
      );
      break;
    case 'resolve_battle_post_clear_aftermath_effect':
      resolveBattlePostClearAftermathEffectChoice(
        next,
        action.playerId,
        action.sourceInstanceId,
        {
          targetInstanceId: action.targetInstanceId,
          handInstanceId: action.handInstanceId,
          graveyardInstanceId: action.graveyardInstanceId,
          targetInstanceIds: action.targetInstanceIds,
        },
      );
      break;
    case 'pass_battle_post_clear_aftermath_effect':
      passBattlePostClearAftermathEffectChoice(
        next,
        action.playerId,
        action.sourceInstanceId,
      );
      break;
    case 'pass_retribution_asset':
      passRetributionControlledEffect(
        next,
        action.playerId,
        action.assetInstanceId,
      );
      break;
    case 'resolve_retribution_response':
      resolveRetributionResponseInAftermath(
        next,
        action.playerId,
        action.choice,
        action.assetInstanceId,
      );
      break;
    case 'resolve_territory_aftermath_choice':
      resolveTerritoryAftermathChoice(
        next,
        action.playerId,
        action.cardInstanceId,
      );
      break;
    case 'resolve_training_grounds_redraw':
      resolveTrainingGroundsRedraw(
        next,
        action.playerId,
        action.use,
      );
      break;
    case 'resolve_poisonous_gas_reserve_graveyard':
      resolvePoisonousGasReserveGraveyard(
        next,
        action.playerId,
        action.cardInstanceId,
      );
      break;
    case 'choose_disrupted_supply_lines_active_asset':
      chooseV070DisruptedSupplyLinesActiveAsset(
        next,
        action.playerId,
        action.assetInstanceId,
      );
      break;
    case 'use_general_rally':
      useV070GeneralRally(next, action.playerId);
      break;
    case 'use_commandant_entrench':
      useV070CommandantEntrench(next, action.playerId);
      break;
    case 'use_commandant_repel':
      useV070CommandantRepel(next, action.playerId);
      break;
    case 'use_commandant_fortify': {
      const result = useV070CommandantFortify(next, action.playerId);
      if (result.reachedOpponentEnd) {
        requireRuntime(next).pendingGameVictory = {
          winner: action.playerId,
          route: 'final_territory_capture',
        };
      }
      break;
    }
    case 'use_general_rout':
      useGeneralRoutAtEndOfAftermath(next, action.playerId);
      break;
    case 'use_mystic_transmutation':
      useV070MysticTransmutation(
        next,
        action.playerId,
        action.cardInstanceId,
      );
      break;
    case 'use_mystic_invocation':
      useV070MysticInvocation(
        next,
        action.playerId,
        action.targetInstanceId,
      );
      if (next.battleRuntime?.stage === 'outcome'
        && next.battleRuntime.battlePostRollComplete === false) {
        resumePostRollAfterInvocation(next, action.playerId);
      } else if (next.battleRuntime?.stage === 'aftermath'
        && next.battleRuntime.aftermathCardsCleared) {
        completeAftermathInternal(next, null);
      }
      break;
    case 'pass_mystic_invocation':
      passV070MysticInvocation(next, action.playerId);
      if (next.battleRuntime?.stage === 'outcome'
        && next.battleRuntime.battlePostRollComplete === false) {
        resumePostRollAfterInvocation(next, action.playerId);
      } else if (next.battleRuntime?.stage === 'aftermath'
        && next.battleRuntime.aftermathCardsCleared) {
        completeAftermathInternal(next, null);
      }
      break;
    case 'use_guardians_of_the_circle':
      useV070GuardiansOfTheCircle(
        next,
        action.playerId,
        action.cardInstanceId,
      );
      break;
    case 'pass_guardians_of_the_circle':
      passV070GuardiansOfTheCircle(next, action.playerId);
      break;
    case 'use_grand_inquisitor_final_judgment':
      useGrandInquisitorFinalJudgmentAtEndOfAftermath(
        next,
        action.playerId,
        action.printedCost,
        {
          discardMode: action.discardMode,
          targetInstanceIds: action.targetInstanceIds,
          assetInstanceId: action.assetInstanceId,
        },
      );
      break;
    case 'pass_grand_inquisitor_final_judgment':
      passGrandInquisitorFinalJudgment(next, action.playerId);
      break;
    case 'use_witch_hunter_relentless_pursuit':
      useWitchHunterRelentlessPursuitAtEndOfAftermath(
        next,
        action.playerId,
      );
      break;
    case 'pass_witch_hunter_relentless_pursuit':
      passWitchHunterRelentlessPursuit(next, action.playerId);
      break;
    case 'resolve_inquisition_purge_hand_choice':
      resolveFinalJudgmentPurgeHandChoice(
        next,
        action.playerId,
        action.targetInstanceId,
      );
      break;
    case 'use_ranger_fieldcraft': {
      const runtime = requireRuntime(next);
      if (runtime.stage !== 'onset' && runtime.stage !== 'aftermath') {
        throw new V070GameActionError(
          'Fieldcraft may be used during a battle only before the relevant printed Territory effect resolves.',
        );
      }
      useV070RangerFieldcraft(
        next,
        action.playerId,
        action.territoryPosition,
      );
      break;
    }
    case 'complete_aftermath':
      completeAftermath(next, action.playerId);
      break;
  }

  reconcileV070MysticEquivalenceHand(next);
  reconcileV070MysticCrossingOccupation(next);
  return next;
}

export function cardEligibleForV070BattleRole(
  cardId: string,
  role: 'gambit' | 'tactic',
): boolean {
  const card = v070CanonicalContent.cardsById.get(cardId);
  if (!card) return false;

  return card.effects.some(effect => {
    if (effect.label === 'Gambit/Tactic') return true;
    return role === 'gambit'
      ? effect.label === 'Gambit'
      : effect.label === 'Tactic';
  });
}

export function requiredV070BattleDice(runtime: V070BattleRuntime, playerId: PlayerId): number {
  const participant = runtime.participants[playerId];
  const net = participant.advantage - participant.disadvantage;
  return V070_NORMAL_BATTLE_DICE + Math.abs(net);
}

export function selectV070BattleDie(runtime: V070BattleRuntime, playerId: PlayerId): number {
  const participant = runtime.participants[playerId];
  const required = requiredV070BattleDice(runtime, playerId);
  if (participant.battleDice.length !== required) {
    throw new V070GameActionError(`${playerId} must roll exactly ${required} battle die/dice.`);
  }

  const net = participant.advantage - participant.disadvantage;
  if (net > 0) return Math.max(...participant.battleDice);
  if (net < 0) return Math.min(...participant.battleDice);
  return participant.battleDice[0];
}

function ensureBattleRuntime(state: V070GameState): V070BattleRuntime {
  if (!state.battleRuntime) {
    state.battleRuntime = createV070BattleRuntime();
    if (!state.battle) throw new V070GameActionError('There is no active battle.');
    state.battleRuntime.activeOverlayAtOnset = activeV070OverlayAtBattleOnset(
      state,
      state.battle.contestedPosition,
    );
    const contestedTerritory = state.board.find(
      territory => territory.position === state.battle!.contestedPosition,
    );
    state.battleRuntime.contestedDeedOwnerAtOnset = contestedTerritory
      ? v070DeedOwner(state, contestedTerritory.territoryInstanceId)
      : null;
    applyV070MysticConvergence(state);
    applyV070CoreBattleTerritoryEffects(state);
    applyV070AdvancedBattleTerritoryEffects(state);
    applyV070FogOfWarOverlayAtBattleOnset(state);
    applyV070ResistanceAssetOnsetEffects(state);
    if (state.v073GiveChaseBattleRestriction?.owner === state.battle.attacker) {
      state.battleRuntime.participants[state.battle.attacker].reserveBonus -=
        state.v073GiveChaseBattleRestriction.reservePenalty;
    }
    initializeV070TermsWindow(state);
  }
  return state.battleRuntime;
}

function proceedFromOnset(state: V070GameState, playerId: PlayerId): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'onset');
  if (playerId !== battle.attacker) {
    throw new V070GameActionError('The attacker advances the shared battle procedure out of Onset.');
  }
  if (!v070TermsReadyForGambits(state)) {
    throw new V070GameActionError('Resolve or pass the current Terms opportunity before leaving Onset.');
  }

  const blockers = unsupportedOnsetFeatures(state);
  if (blockers.length > 0) {
    throw new V070GameActionError(
      `Cannot leave Onset while unimplemented current effects are available: ${blockers.join(', ')}.`,
    );
  }

  state.battle = proceedV070ToGambits(battle);
  runtime.stage = 'set_gambits';
  appendV070Event(state, {
    type: 'battle_onset_complete',
    actor: playerId,
    visibility: 'public',
  });
}

function unsupportedOnsetFeatures(state: V070GameState): string[] {
  const battle = requireBattle(state);
  const result: string[] = [];

  for (const playerId of [battle.attacker, battle.defender]) {
    const player = state.players[playerId];

    for (const instanceId of player.zones.assetBank) {
      if (!isV070AssetActive(state, instanceId)) continue;
      const cardId = state.cardInstances[instanceId]?.cardId;
      const card = cardId ? v070CanonicalContent.cardsById.get(cardId) : undefined;
      const onsetAsset = card?.effects.find(effect =>
        effect.label === 'Asset' && /during onset|before gambits are set|after terms are refused|after the opponent refuses/i.test(effect.text),
      );
      const implementedOnsetAsset = cardId === 'diplomats-plenipotentiary'
        || cardId === 'diplomats-neutral-observers';
      if (onsetAsset && card && !implementedOnsetAsset) result.push(`${playerId}:${card.name}`);
    }
  }

  return result;
}

function setSmugglersRunGambit(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const instanceId = releaseV070SmugglersRunStashForUse(
    state,
    playerId,
    'battle',
  );
  setGambit(state, playerId, instanceId);
}

function setGambit(
  state: V070GameState,
  playerId: PlayerId,
  instanceId: string | undefined,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'set_gambits');
  const order = runtime.gambitOrderOverride;
  const expectedPlayer = order?.nextPlayer
    ?? normalNextGambitPlayer(state);
  if (expectedPlayer && expectedPlayer !== playerId) {
    throw new V070GameActionError(
      `${expectedPlayer} must make the next Gambit choice.`,
    );
  }

  const participant = runtime.participants[playerId];
  const battle = requireBattle(state);
  const gambitProhibited =
    (battle.attackerGambitProhibited
      && playerId === battle.attacker)
    || runtime.gambitProhibitedPlayers.includes(playerId);
  if (gambitProhibited && instanceId !== undefined) {
    const message = battle.attackerGambitProhibited
      && playerId === battle.attacker
        ? 'The attacker cannot set a Gambit in this battle.'
        : `${playerId} cannot set a Gambit in this battle.`;
    throw new V070GameActionError(message);
  }

  const ableMandates = (state.turnState?.gambitMandates ?? []).filter(
    mandate =>
      mandate.playerId === playerId
      && state.players[playerId].zones.hand.includes(mandate.instanceId)
      && cardEligibleForV070BattleRole(
        state.cardInstances[mandate.instanceId]?.cardId ?? '',
        'gambit',
      )
      && !gambitProhibited,
  );
  if (instanceId !== undefined
    && ableMandates.some(mandate => mandate.instanceId !== instanceId)) {
    throw new V070GameActionError(
      'Confession requires every still-able mandated Gambit instruction to be satisfied if the player sets a Gambit.',
    );
  }

  if (participant.gambit !== undefined) {
    throw new V070GameActionError(`${playerId} has already made a Gambit choice.`);
  }

  if (instanceId === undefined) {
    participant.gambit = null;
    appendV070Event(state, {
      type: 'gambit_passed',
      actor: playerId,
      visibility: 'public',
    });
  } else {
    const player = state.players[playerId];
    const index = player.zones.hand.indexOf(instanceId);
    if (index < 0) throw new V070GameActionError('A Gambit must be set from the player’s Hand.');

    const cardId = requireCardInstance(state, instanceId).cardId;
    if (!cardEligibleForV070BattleRole(cardId, 'gambit')) {
      throw new V070GameActionError(`${cardId} is not eligible to be set as a Gambit.`);
    }

    player.zones.hand.splice(index, 1);
    participant.gambit = commitment(instanceId, playerId, 'gambit', 'hand');
    const forcedFaceUp = v070MysticEquivalenceRevealedCard(
      state, playerId, instanceId,
    ) || Boolean(
      order
      && playerId === order.firstPlayer
      && order.firstCommitmentFaceUp,
    );
    if (forcedFaceUp) participant.gambit.faceUp = true;

    appendV070Event(state, {
      type: 'gambit_set',
      actor: playerId,
      visibility: 'public',
      payload: { faceDown: !forcedFaceUp },
    });
    appendV070Event(state, {
      type: 'gambit_identity',
      actor: playerId,
      visibility: forcedFaceUp ? 'public' : playerId,
      payload: { instanceId, cardId },
    });
  }

  if (order) {
    if (playerId === order.firstPlayer) {
      order.nextPlayer = order.secondPlayer;
      return;
    }
    if (playerId === order.secondPlayer) {
      order.nextPlayer = null;
    }
  }

  if (bothBattleChoicesMade(runtime, 'gambit')) formReserves(state);
}

function formReserves(state: V070GameState): void {
  const runtime = requireRuntime(state);

  for (const playerId of ['A', 'B'] as const) {
    const result = drawV070Cards(
      state,
      playerId,
      Math.max(0, v070CanonicalContent.content.battle.normal_reserve_size
        + runtime.participants[playerId].reserveBonus),
      'battle_reserve',
    );
    runtime.participants[playerId].reserve = result.drawn;

    appendV070Event(state, {
      type: 'reserve_formed',
      actor: playerId,
      visibility: 'public',
      payload: {
        count: result.drawn.length,
        reshuffles: result.reshuffles,
        exhausted: result.exhausted,
      },
    });
    appendV070Event(state, {
      type: 'reserve_identity',
      actor: playerId,
      visibility: playerId,
      payload: { cardInstanceIds: [...result.drawn] },
    });
  }

  runtime.stage = 'reveal_gambits';
}

function revealBattleRole(
  state: V070GameState,
  playerId: PlayerId,
  role: 'gambit' | 'tactic',
): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  const expectedStage = role === 'gambit' ? 'reveal_gambits' : 'reveal_tactics';
  requireRuntimeStage(runtime, expectedStage);
  if (playerId !== battle.attacker) {
    throw new V070GameActionError(`The attacker advances the shared ${role} reveal procedure.`);
  }

  const commitments = (['A', 'B'] as const)
    .flatMap(owner => {
      const participant = runtime.participants[owner];
      const normal = participant[role];
      if (role === 'gambit') {
        return [
          ...(normal ? [normal] : []),
          ...participant.additionalGambits,
        ];
      }
      return [
        ...(normal ? [normal] : []),
        ...participant.additionalTactics,
      ];
    })
    .filter((item): item is V070BattleCardCommitment => Boolean(item));

  for (const item of commitments) {
    item.faceUp = true;
    const cardId = requireCardInstance(state, item.instanceId).cardId;
    appendV070Event(state, {
      type: `${role}_revealed`,
      actor: item.owner,
      visibility: 'public',
      payload: {
        instanceId: item.instanceId,
        cardId,
      },
    });
    applyV070BlasphemyForBattleReveal(
      state,
      item.owner,
      cardId,
      role,
    );
  }

  const unsupported = resolveV070SupportedRevealEffects(
    state,
    commitments,
    expectedStage,
  );
  if (unsupported.length > 0) {
    runtime.unsupportedEffects.push(...unsupported);
    runtime.stage = 'halted';
    appendV070Event(state, {
      type: 'battle_halted_unsupported_effect',
      visibility: 'public',
      payload: {
        effects: unsupported.map(effect => ({
          owner: effect.owner,
          cardId: effect.cardId,
          role: effect.role,
          label: effect.label,
          text: effect.text,
          encounteredAt: effect.encounteredAt,
        })),
      },
    });
    return;
  }

  // Completion follows a supported printed battle-card play, not the
  // face-down commitment step or a merely attempted/unsupported effect.
  for (const item of commitments) {
    resolveV070MysticEquivalencePrintedPlay(
      state, item.owner, item.instanceId,
      role === 'gambit' ? 'Gambit' : 'Tactic',
    );
  }

  runtime.stage = role === 'gambit' ? 'choose_tactics' : 'outcome';
  if (role === 'gambit') {
    openTrainingGroundsRedrawChoice(state);
  } else {
    applyV070MysticShatteringAtDiceEntry(state);
  }
}

function openTrainingGroundsRedrawChoice(
  state: V070GameState,
): void {
  const runtime = requireRuntime(state);
  const playerId = runtime.trainingGroundsRedrawPlayer;
  if (!playerId || runtime.trainingGroundsRedrawResolved) return;

  const reserveCount = runtime.participants[playerId].reserve.length;
  if (reserveCount === 0) {
    runtime.trainingGroundsRedrawResolved = true;
    appendV070Event(state, {
      type: 'training_grounds_redraw_unavailable',
      actor: playerId,
      visibility: 'public',
      payload: { reserveCount: 0 },
    });
    return;
  }

  appendV070Event(state, {
    type: 'training_grounds_redraw_pending',
    actor: playerId,
    visibility: 'public',
    payload: {
      playerId,
      reserveCount,
      optional: true,
    },
  });
}

function resolveTrainingGroundsRedraw(
  state: V070GameState,
  playerId: PlayerId,
  use: boolean,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'choose_tactics');
  if (runtime.trainingGroundsRedrawPlayer !== playerId
    || runtime.trainingGroundsRedrawResolved) {
    throw new V070GameActionError(
      'No Training Grounds Reserve redraw is pending for that player.',
    );
  }

  const participant = runtime.participants[playerId];
  const oldReserve = [...participant.reserve];
  runtime.trainingGroundsRedrawResolved = true;

  if (!use) {
    appendV070Event(state, {
      type: 'training_grounds_redraw_declined',
      actor: playerId,
      visibility: 'public',
      payload: { reserveCount: oldReserve.length },
    });
    return;
  }

  participant.reserve = [];
  state.players[playerId].zones.discardPile.push(...oldReserve);
  for (const instanceId of oldReserve) {
    appendV070Event(state, {
      type: 'card_discarded',
      actor: playerId,
      visibility: 'public',
      payload: {
        instanceId,
        cardId: state.cardInstances[instanceId]?.cardId,
        purpose: 'Training Grounds Reserve redraw',
      },
    });
  }

  const result = drawV070Cards(
    state,
    playerId,
    oldReserve.length,
    'training_grounds_reserve_redraw',
  );
  participant.reserve = result.drawn;

  appendV070Event(state, {
    type: 'training_grounds_redraw_resolved',
    actor: playerId,
    visibility: 'public',
    payload: {
      discardedCount: oldReserve.length,
      drawnCount: result.drawn.length,
      reshuffles: result.reshuffles,
      exhausted: result.exhausted,
    },
  });
  appendV070Event(state, {
    type: 'reserve_identity',
    actor: playerId,
    visibility: playerId,
    payload: {
      cardInstanceIds: [...result.drawn],
      purpose: 'Training Grounds',
    },
  });
}

function chooseTactic(
  state: V070GameState,
  playerId: PlayerId,
  instanceId: string | undefined,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'choose_tactics');
  if (runtime.trainingGroundsRedrawPlayer
    && !runtime.trainingGroundsRedrawResolved) {
    throw new V070GameActionError(
      'Resolve Training Grounds before choosing Tactics.',
    );
  }

  const expectedPlayer = nextTacticChoicePlayer(state);
  if (expectedPlayer && expectedPlayer !== playerId) {
    throw new V070GameActionError(
      `${expectedPlayer} must make the next Tactic choice.`,
    );
  }

  const participant = runtime.participants[playerId];
  const poisonousGas =
    runtime.activePrintedTerritoryAtOnset?.territoryId ===
      V070_POISONOUS_GAS_ID;
  const usedGambit = Boolean(
    participant.gambit
    || participant.additionalGambits.length > 0,
  );
  if (poisonousGas && usedGambit && instanceId !== undefined) {
    throw new V070GameActionError(
      'Poisonous Gas allows a player to employ Gambits or Tactics, but not both.',
    );
  }
  if (participant.tacticChoicesMade >= participant.tacticLimit) {
    throw new V070GameActionError(
      `${playerId} has already made all allowed Tactic choices.`,
    );
  }

  const choiceNumber = participant.tacticChoicesMade + 1;
  if (instanceId === undefined) {
    if (choiceNumber === 1) participant.tactic = null;
    participant.tacticChoicesMade += 1;
    appendV070Event(state, {
      type: 'tactic_passed',
      actor: playerId,
      visibility: 'public',
      payload: {
        choiceNumber,
        tacticLimit: participant.tacticLimit,
      },
    });
  } else {
    const index = participant.reserve.indexOf(instanceId);
    if (index < 0) {
      throw new V070GameActionError(
        'A normal Tactic must be chosen from Reserve.',
      );
    }

    const cardId = requireCardInstance(state, instanceId).cardId;
    if (!cardEligibleForV070BattleRole(cardId, 'tactic')) {
      throw new V070GameActionError(
        `${cardId} is not eligible to be chosen as a Tactic.`,
      );
    }

    participant.reserve.splice(index, 1);
    const chosen = commitment(instanceId, playerId, 'tactic', 'reserve');
    if (choiceNumber === 1) {
      participant.tactic = chosen;
    } else {
      participant.additionalTactics.push(chosen);
    }
    participant.tacticChoicesMade += 1;

    appendV070Event(state, {
      type: 'tactic_chosen',
      actor: playerId,
      visibility: 'public',
      payload: {
        faceDown: true,
        choiceNumber,
        tacticLimit: participant.tacticLimit,
      },
    });
    appendV070Event(state, {
      type: 'tactic_identity',
      actor: playerId,
      visibility: playerId,
      payload: {
        instanceId,
        cardId,
        choiceNumber,
      },
    });
  }

  const tacticOrder = runtime.tacticOrderOverride;
  if (tacticOrder) {
    if (playerId === tacticOrder.firstPlayer
      && participant.tacticChoicesMade >= participant.tacticLimit) {
      tacticOrder.nextPlayer = tacticOrder.secondPlayer;
    } else if (playerId === tacticOrder.secondPlayer
      && participant.tacticChoicesMade >= participant.tacticLimit) {
      tacticOrder.nextPlayer = null;
    }
  }

  if (bothBattleChoicesMade(runtime, 'tactic')) {
    runtime.stage = 'reveal_tactics';
  }
}

function submitBattleDice(
  state: V070GameState,
  playerId: PlayerId,
  values: readonly number[],
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'outcome');
  if (v070LeverageRequiresDecision(state)) {
    throw new V070GameActionError('Resolve Leverage, including a +0 pass, before battle dice are rolled.');
  }
  const participant = runtime.participants[playerId];
  if (participant.battleDice.length > 0) {
    throw new V070GameActionError(`${playerId} has already submitted battle dice.`);
  }

  const required = requiredV070BattleDice(runtime, playerId);
  if (values.length !== required) {
    throw new V070GameActionError(`${playerId} must roll exactly ${required} battle die/dice.`);
  }
  for (const value of values) assertDie(value);

  participant.battleDice = [...values];
  participant.selectedBattleDie = selectV070BattleDie(runtime, playerId);
  participant.battleTotal = participant.selectedBattleDie + participant.battleModifier;

  appendV070Event(state, {
    type: 'battle_dice_rolled',
    actor: playerId,
    visibility: 'public',
    payload: {
      values: [...values],
      selected: participant.selectedBattleDie,
      modifier: participant.battleModifier,
      battleTotal: participant.battleTotal,
    },
  });

  if (openFatesTollAfterRoll(state, playerId)) return;
  if (bothBattleTotalsReady(runtime)) {
    resumeBattlePostRollResolution(state);
  }
}

function fatesTollAvailable(
  state: V070GameState,
  effect: V070BattleCardPostRollReroll,
): boolean {
  return effect.sourceCardId === V070_FATES_TOLL_ID
    && state.players[effect.owner].zones.hand.length > 0;
}

function valorAvailable(
  state: V070GameState,
  effect: V070BattleCardPostRollReroll,
): boolean {
  if (effect.sourceCardId !== V070_VALOR_ID) return false;
  const runtime = requireRuntime(state);
  const own = runtime.participants[effect.owner].battleTotal;
  const opposing =
    runtime.participants[otherPlayer(effect.owner)].battleTotal;
  return own !== null && opposing !== null && own < opposing;
}

function takeBattlePostRollReroll(
  state: V070GameState,
  effect: V070BattleCardPostRollReroll,
): void {
  const runtime = requireRuntime(state);
  const index = runtime.battleCardPostRollRerolls.findIndex(
    candidate =>
      candidate.owner === effect.owner
      && candidate.sourceInstanceId === effect.sourceInstanceId,
  );
  if (index < 0) {
    throw new V070GameActionError(
      'That post-roll reroll effect is no longer pending.',
    );
  }
  runtime.battleCardPostRollRerolls.splice(index, 1);
}

function postRollEffectsFor(
  state: V070GameState,
  playerId: PlayerId,
  cardId: string,
): V070BattleCardPostRollReroll[] {
  return requireRuntime(state).battleCardPostRollRerolls.filter(
    effect =>
      effect.owner === playerId
      && effect.sourceCardId === cardId,
  );
}

function openPostRollChoice(
  state: V070GameState,
  playerId: PlayerId,
  effects: V070BattleCardPostRollReroll[],
  timing: 'after_you_roll' | 'after_battle_dice',
): boolean {
  if (effects.length === 0) return false;
  const runtime = requireRuntime(state);
  runtime.pendingBattlePostRollChoice = {
    playerId,
    candidateSourceInstanceIds: effects.map(
      effect => effect.sourceInstanceId,
    ),
  };
  appendV070Event(state, {
    type: 'battle_post_roll_reroll_choice_pending',
    actor: playerId,
    visibility: 'public',
    payload: {
      playerId,
      timing,
      candidateCount: effects.length,
    },
  });
  appendV070Event(state, {
    type: 'battle_post_roll_reroll_choice_options',
    actor: playerId,
    visibility: playerId,
    payload: {
      timing,
      effects: effects.map(effect => ({
        sourceInstanceId: effect.sourceInstanceId,
        sourceCardId: effect.sourceCardId,
        costInstanceIds:
          effect.sourceCardId === V070_FATES_TOLL_ID
            ? [...state.players[playerId].zones.hand]
            : [],
      })),
    },
  });
  return true;
}

function pruneUnavailableFatesTollForPlayer(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const runtime = requireRuntime(state);
  const retained: V070BattleCardPostRollReroll[] = [];
  for (const effect of runtime.battleCardPostRollRerolls) {
    if (effect.owner !== playerId
      || effect.sourceCardId !== V070_FATES_TOLL_ID
      || fatesTollAvailable(state, effect)) {
      retained.push(effect);
      continue;
    }
    appendV070Event(state, {
      type: 'battle_post_roll_reroll_unavailable',
      actor: effect.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: effect.sourceInstanceId,
        sourceCardId: effect.sourceCardId,
        timing: 'after_you_roll',
      },
    });
  }
  runtime.battleCardPostRollRerolls = retained;
}

function openFatesTollAfterRoll(
  state: V070GameState,
  playerId: PlayerId,
): boolean {
  pruneUnavailableFatesTollForPlayer(state, playerId);
  return openPostRollChoice(
    state,
    playerId,
    postRollEffectsFor(state, playerId, V070_FATES_TOLL_ID),
    'after_you_roll',
  );
}

function pruneUnavailableValor(
  state: V070GameState,
): void {
  const runtime = requireRuntime(state);
  const retained: V070BattleCardPostRollReroll[] = [];
  for (const effect of runtime.battleCardPostRollRerolls) {
    if (effect.sourceCardId !== V070_VALOR_ID
      || valorAvailable(state, effect)) {
      retained.push(effect);
      continue;
    }
    appendV070Event(state, {
      type: 'battle_post_roll_reroll_unavailable',
      actor: effect.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: effect.sourceInstanceId,
        sourceCardId: effect.sourceCardId,
        timing: 'after_battle_dice',
      },
    });
  }
  runtime.battleCardPostRollRerolls = retained;
}

function nextValorPlayer(
  state: V070GameState,
  previousPlayer: PlayerId | null,
): PlayerId | null {
  const battle = requireBattle(state);
  const hasValor = (playerId: PlayerId) =>
    postRollEffectsFor(state, playerId, V070_VALOR_ID).length > 0;

  if (previousPlayer === null) {
    if (hasValor(battle.attacker)) return battle.attacker;
    if (hasValor(battle.defender)) return battle.defender;
    return null;
  }
  const other =
    previousPlayer === battle.attacker
      ? battle.defender
      : battle.attacker;
  if (hasValor(other)) return other;
  if (hasValor(previousPlayer)) return previousPlayer;
  return null;
}

function resumeBattlePostRollResolution(
  state: V070GameState,
): void {
  const runtime = requireRuntime(state);
  if (!bothBattleTotalsReady(runtime)) return;
  if (runtime.pendingBattlePostRollChoice
    || runtime.pendingBattlePostRollExchangeChoice) return;
  if (v070MysticInvocationPendingPlayers(state).length > 0) return;

  for (const playerId of ['A', 'B'] as const) {
    pruneUnavailableFatesTollForPlayer(state, playerId);
    if (postRollEffectsFor(
      state,
      playerId,
      V070_FATES_TOLL_ID,
    ).length > 0) {
      throw new V070GameActionError(
        "Resolve Fate's Toll immediately after its owner's roll before completing the Battle Dice step.",
      );
    }
  }

  pruneUnavailableValor(state);

  const preferred = runtime.battlePostRollNextPlayer;
  const preferredStillHasValor = preferred
    ? postRollEffectsFor(state, preferred, V070_VALOR_ID).length > 0
    : false;
  const nextPlayer = preferredStillHasValor
    ? preferred
    : nextValorPlayer(state, null);
  if (nextPlayer) {
    runtime.battlePostRollNextPlayer = nextPlayer;
    if (openPostRollChoice(
      state,
      nextPlayer,
      postRollEffectsFor(state, nextPlayer, V070_VALOR_ID),
      'after_battle_dice',
    )) return;
  }

  runtime.battlePostRollNextPlayer = null;
  if (advanceBattlePostRollExchangeEffects(state)) return;

  runtime.battlePostRollComplete = true;
  resolveOrEnterTiebreak(state);
}

function resumePostRollAfterInvocation(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const runtime = requireRuntime(state);
  if (runtime.stage !== 'outcome' || runtime.battlePostRollComplete) {
    return;
  }
  if (openFatesTollAfterRoll(state, playerId)) return;
  if (bothBattleTotalsReady(runtime)) {
    resumeBattlePostRollResolution(state);
  }
}

function resolveBattlePostRollReroll(
  state: V070GameState,
  playerId: PlayerId,
  sourceInstanceId: string,
  value: number,
  costInstanceId?: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'outcome');
  assertDie(value);

  const pending = runtime.pendingBattlePostRollChoice;
  if (!pending
    || pending.playerId !== playerId
    || !pending.candidateSourceInstanceIds.includes(sourceInstanceId)) {
    throw new V070GameActionError(
      'That post-roll reroll effect is not pending for this player.',
    );
  }

  const effect = runtime.battleCardPostRollRerolls.find(
    candidate =>
      candidate.owner === playerId
      && candidate.sourceInstanceId === sourceInstanceId,
  );
  if (!effect) {
    throw new V070GameActionError(
      'That post-roll reroll effect is no longer available.',
    );
  }

  if (effect.sourceCardId === V070_FATES_TOLL_ID) {
    if (!fatesTollAvailable(state, effect)) {
      throw new V070GameActionError(
        "Fate's Toll is no longer payable.",
      );
    }
    if (!costInstanceId) {
      throw new V070GameActionError(
        "Fate's Toll requires one other card from your Hand.",
      );
    }
    const hand = state.players[playerId].zones.hand;
    const index = hand.indexOf(costInstanceId);
    if (index < 0) {
      throw new V070GameActionError(
        "Fate's Toll must put one card currently in your Hand in your Graveyard.",
      );
    }
    hand.splice(index, 1);
    state.players[playerId].zones.graveyard.push(costInstanceId);
    appendV070Event(state, {
      type: 'card_moved_to_graveyard',
      actor: playerId,
      visibility: 'public',
      payload: {
        instanceId: costInstanceId,
        cardId: state.cardInstances[costInstanceId]?.cardId ?? null,
        purpose: "Fate's Toll battle reroll",
      },
    });
    recordV070MysticQualifyingHandSacrifice(
      state,
      playerId,
      "Fate's Toll",
    );
  } else if (effect.sourceCardId === V070_VALOR_ID) {
    if (!valorAvailable(state, effect)) {
      throw new V070GameActionError(
        'Valor requires your current battle total to be lower than the opponent\'s.',
      );
    }
    if (costInstanceId !== undefined) {
      throw new V070GameActionError(
        'Valor does not require a Hand-card cost.',
      );
    }
  } else {
    throw new V070GameActionError(
      'That card is not a supported post-roll reroll effect.',
    );
  }

  const participant = runtime.participants[playerId];
  const previousSelected = participant.selectedBattleDie;
  const previousTotal = participant.battleTotal;
  participant.selectedBattleDie = value;
  participant.battleTotal = value + participant.battleModifier;

  takeBattlePostRollReroll(state, effect);
  runtime.pendingBattlePostRollChoice = null;

  appendV070Event(state, {
    type: 'battle_die_rerolled',
    actor: playerId,
    visibility: 'public',
    payload: {
      sourceInstanceId,
      sourceCardId: effect.sourceCardId,
      previousSelected,
      rerolledSelected: value,
      modifier: participant.battleModifier,
      previousBattleTotal: previousTotal,
      battleTotal: participant.battleTotal,
      costInstanceId: costInstanceId ?? null,
    },
  });

  if (effect.sourceCardId === V070_FATES_TOLL_ID) {
    recordV070MysticBattleEffectApplied(
      state,
      playerId,
      sourceInstanceId,
    );
    if (v070MysticInvocationPendingPlayers(state).length > 0) return;
    if (openFatesTollAfterRoll(state, playerId)) return;
    if (bothBattleTotalsReady(runtime)) {
      resumeBattlePostRollResolution(state);
    }
    return;
  }

  runtime.battlePostRollNextPlayer =
    nextValorPlayer(state, playerId);
  resumeBattlePostRollResolution(state);
}

function passBattlePostRollReroll(
  state: V070GameState,
  playerId: PlayerId,
  sourceInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'outcome');
  const pending = runtime.pendingBattlePostRollChoice;
  if (!pending
    || pending.playerId !== playerId
    || !pending.candidateSourceInstanceIds.includes(sourceInstanceId)) {
    throw new V070GameActionError(
      'That optional post-roll reroll is not pending.',
    );
  }

  const effect = runtime.battleCardPostRollRerolls.find(
    candidate =>
      candidate.owner === playerId
      && candidate.sourceInstanceId === sourceInstanceId,
  );
  if (!effect) {
    throw new V070GameActionError(
      'That post-roll reroll is no longer available.',
    );
  }

  takeBattlePostRollReroll(state, effect);
  runtime.pendingBattlePostRollChoice = null;
  appendV070Event(state, {
    type: 'battle_post_roll_reroll_declined',
    actor: playerId,
    visibility: 'public',
    payload: {
      sourceInstanceId,
      sourceCardId: effect.sourceCardId,
    },
  });

  if (effect.sourceCardId === V070_FATES_TOLL_ID) {
    if (openFatesTollAfterRoll(state, playerId)) return;
    if (bothBattleTotalsReady(runtime)) {
      resumeBattlePostRollResolution(state);
    }
    return;
  }

  runtime.battlePostRollNextPlayer =
    nextValorPlayer(state, playerId);
  resumeBattlePostRollResolution(state);
}

function postRollExchangeEffectsFor(
  state: V070GameState,
  playerId: PlayerId,
): V070BattleCardPostRollExchange[] {
  return requireRuntime(state).battleCardPostRollExchanges.filter(
    effect =>
      effect.owner === playerId
      && effect.sourceCardId === V070_REVOLUTION_ID,
  );
}

function takeBattlePostRollExchange(
  state: V070GameState,
  effect: V070BattleCardPostRollExchange,
): void {
  const runtime = requireRuntime(state);
  const index = runtime.battleCardPostRollExchanges.findIndex(
    candidate =>
      candidate.owner === effect.owner
      && candidate.sourceInstanceId === effect.sourceInstanceId,
  );
  if (index < 0) {
    throw new V070GameActionError(
      'That post-reroll exchange effect is no longer pending.',
    );
  }
  runtime.battleCardPostRollExchanges.splice(index, 1);
}

function nextPostRollExchangePlayer(
  state: V070GameState,
  previousPlayer: PlayerId | null,
): PlayerId | null {
  const battle = requireBattle(state);
  const hasExchange = (playerId: PlayerId) =>
    postRollExchangeEffectsFor(state, playerId).length > 0;

  if (previousPlayer === null) {
    if (hasExchange(battle.attacker)) return battle.attacker;
    if (hasExchange(battle.defender)) return battle.defender;
    return null;
  }

  const other =
    previousPlayer === battle.attacker
      ? battle.defender
      : battle.attacker;
  if (hasExchange(other)) return other;
  if (hasExchange(previousPlayer)) return previousPlayer;
  return null;
}

function openBattlePostRollExchangeChoice(
  state: V070GameState,
  playerId: PlayerId,
): boolean {
  const effects = postRollExchangeEffectsFor(state, playerId);
  if (effects.length === 0) return false;

  const runtime = requireRuntime(state);
  runtime.pendingBattlePostRollExchangeChoice = {
    playerId,
    candidateSourceInstanceIds: effects.map(
      effect => effect.sourceInstanceId,
    ),
  };
  appendV070Event(state, {
    type: 'battle_post_roll_exchange_choice_pending',
    actor: playerId,
    visibility: 'public',
    payload: {
      playerId,
      timing: 'after_all_rerolls',
      candidateCount: effects.length,
    },
  });
  appendV070Event(state, {
    type: 'battle_post_roll_exchange_choice_options',
    actor: playerId,
    visibility: playerId,
    payload: {
      sourceInstanceIds: effects.map(
        effect => effect.sourceInstanceId,
      ),
      sourceCardId: V070_REVOLUTION_ID,
    },
  });
  return true;
}

function advanceBattlePostRollExchangeEffects(
  state: V070GameState,
): boolean {
  const runtime = requireRuntime(state);
  if (runtime.pendingBattlePostRollExchangeChoice) return true;

  const preferred = runtime.battlePostRollExchangeNextPlayer;
  const preferredStillHasExchange = preferred
    ? postRollExchangeEffectsFor(state, preferred).length > 0
    : false;
  const nextPlayer = preferredStillHasExchange
    ? preferred
    : nextPostRollExchangePlayer(state, null);

  if (!nextPlayer) {
    runtime.battlePostRollExchangeNextPlayer = null;
    return false;
  }

  runtime.battlePostRollExchangeNextPlayer = nextPlayer;
  return openBattlePostRollExchangeChoice(state, nextPlayer);
}

function resolveBattlePostRollExchange(
  state: V070GameState,
  playerId: PlayerId,
  sourceInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'outcome');
  const pending = runtime.pendingBattlePostRollExchangeChoice;
  if (!pending
    || pending.playerId !== playerId
    || !pending.candidateSourceInstanceIds.includes(sourceInstanceId)) {
    throw new V070GameActionError(
      'That post-reroll exchange effect is not pending for this player.',
    );
  }

  const effect = runtime.battleCardPostRollExchanges.find(
    candidate =>
      candidate.owner === playerId
      && candidate.sourceInstanceId === sourceInstanceId
      && candidate.sourceCardId === V070_REVOLUTION_ID,
  );
  if (!effect) {
    throw new V070GameActionError(
      'That Revolution exchange effect is no longer available.',
    );
  }

  const battle = requireBattle(state);
  const attacker = runtime.participants[battle.attacker];
  const defender = runtime.participants[battle.defender];
  if (attacker.selectedBattleDie === null
    || defender.selectedBattleDie === null) {
    throw new V070GameActionError(
      'Revolution requires both final selected die results.',
    );
  }

  const before = {
    attackerSelected: attacker.selectedBattleDie,
    defenderSelected: defender.selectedBattleDie,
    attackerTotal: attacker.battleTotal,
    defenderTotal: defender.battleTotal,
  };

  const attackerSelected = attacker.selectedBattleDie;
  attacker.selectedBattleDie = defender.selectedBattleDie;
  defender.selectedBattleDie = attackerSelected;
  attacker.battleTotal =
    attacker.selectedBattleDie + attacker.battleModifier;
  defender.battleTotal =
    defender.selectedBattleDie + defender.battleModifier;

  takeBattlePostRollExchange(state, effect);
  runtime.pendingBattlePostRollExchangeChoice = null;
  runtime.battlePostRollExchangeNextPlayer =
    nextPostRollExchangePlayer(state, playerId);

  appendV070Event(state, {
    type: 'battle_selected_dice_exchanged',
    actor: playerId,
    visibility: 'public',
    payload: {
      sourceInstanceId,
      sourceCardId: V070_REVOLUTION_ID,
      before,
      after: {
        attackerSelected: attacker.selectedBattleDie,
        defenderSelected: defender.selectedBattleDie,
        attackerTotal: attacker.battleTotal,
        defenderTotal: defender.battleTotal,
      },
      attackerModifier: attacker.battleModifier,
      defenderModifier: defender.battleModifier,
    },
  });

  resumeBattlePostRollResolution(state);
}

function passBattlePostRollExchange(
  state: V070GameState,
  playerId: PlayerId,
  sourceInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'outcome');
  const pending = runtime.pendingBattlePostRollExchangeChoice;
  if (!pending
    || pending.playerId !== playerId
    || !pending.candidateSourceInstanceIds.includes(sourceInstanceId)) {
    throw new V070GameActionError(
      'That optional post-reroll exchange effect is not pending.',
    );
  }

  const effect = runtime.battleCardPostRollExchanges.find(
    candidate =>
      candidate.owner === playerId
      && candidate.sourceInstanceId === sourceInstanceId
      && candidate.sourceCardId === V070_REVOLUTION_ID,
  );
  if (!effect) {
    throw new V070GameActionError(
      'That Revolution exchange effect is no longer available.',
    );
  }

  takeBattlePostRollExchange(state, effect);
  runtime.pendingBattlePostRollExchangeChoice = null;
  runtime.battlePostRollExchangeNextPlayer =
    nextPostRollExchangePlayer(state, playerId);

  appendV070Event(state, {
    type: 'battle_post_roll_exchange_declined',
    actor: playerId,
    visibility: 'public',
    payload: {
      sourceInstanceId,
      sourceCardId: V070_REVOLUTION_ID,
    },
  });

  resumeBattlePostRollResolution(state);
}

function resolveOrEnterTiebreak(state: V070GameState): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  const attackerTotal = requireBattleTotal(runtime, battle.attacker);
  const defenderTotal = requireBattleTotal(runtime, battle.defender);

  if (attackerTotal === defenderTotal && !defenderHasV070DefensiveEdge(battle)) {
    runtime.stage = 'tiebreak';
    appendV070Event(state, {
      type: 'battle_tiebreak_required',
      visibility: 'public',
      payload: { attackerTotal, defenderTotal },
    });
    return;
  }

  const outcome = resolveV070BattleOutcome({
    attacker: battle.attacker,
    defender: battle.defender,
    attackerTotal,
    defenderTotal,
    defenderHasDefensiveEdge: defenderHasV070DefensiveEdge(battle),
  });
  applyOutcome(state, outcome);
}

function submitTiebreak(state: V070GameState, playerId: PlayerId, value: number): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'tiebreak');
  assertDie(value);

  const own = runtime.participants[playerId].tiebreakRolls;
  const other = runtime.participants[otherPlayer(playerId)].tiebreakRolls;
  if (own.length > other.length) {
    throw new V070GameActionError(`${playerId} has already submitted a roll for this Tiebreak round.`);
  }
  own.push(value);

  appendV070Event(state, {
    type: 'battle_tiebreak_roll',
    actor: playerId,
    visibility: 'public',
    payload: { round: own.length, value },
  });

  const attackerRolls = runtime.participants[battle.attacker].tiebreakRolls;
  const defenderRolls = runtime.participants[battle.defender].tiebreakRolls;
  if (attackerRolls.length !== defenderRolls.length) return;

  const index = attackerRolls.length - 1;
  if (attackerRolls[index] === defenderRolls[index]) {
    appendV070Event(state, {
      type: 'battle_tiebreak_tied',
      visibility: 'public',
      payload: { round: index + 1, value: attackerRolls[index] },
    });
    return;
  }

  const tiebreakRolls = attackerRolls.map((attackerRoll, round) =>
    [attackerRoll, defenderRolls[round]] as [number, number],
  );
  const outcome = resolveV070BattleOutcome({
    attacker: battle.attacker,
    defender: battle.defender,
    attackerTotal: requireBattleTotal(runtime, battle.attacker),
    defenderTotal: requireBattleTotal(runtime, battle.defender),
    defenderHasDefensiveEdge: false,
    tiebreakRolls,
  });
  applyOutcome(state, outcome);
}

function applyOutcome(state: V070GameState, outcome: V070BattleOutcome): void {
  const runtime = requireRuntime(state);
  if (safeConductAvailable(state, outcome.loser)) {
    runtime.pendingOutcome = outcome;
    runtime.stage = 'loss_replacement';

    appendV070Event(state, {
      type: 'loss_replacement_pending',
      actor: outcome.loser,
      visibility: 'public',
      payload: {
        playerId: outcome.loser,
        source: 'safe_conduct',
        wouldLoseTo: outcome.winner,
      },
    });
    return;
  }

  if (openV070PathsOfShadowBattleChoice(state, outcome)) {
    return;
  }

  finalizeOutcome(state, outcome);
}

function useSafeConduct(
  state: V070GameState,
  playerId: PlayerId,
  cardInstanceId: string,
): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'loss_replacement');

  const pending = runtime.pendingOutcome;
  if (!pending || pending.loser !== playerId) {
    throw new V070GameActionError('Safe Conduct is not pending for that player.');
  }
  if (!safeConductAvailable(state, playerId)) {
    throw new V070GameActionError('Safe Conduct is not available for this loss.');
  }

  const player = state.players[playerId];
  const index = player.zones.assetBank.indexOf(cardInstanceId);
  if (index < 0
    || state.cardInstances[cardInstanceId]?.cardId !== 'diplomats-safe-conduct'
    || !isV070AssetActive(state, cardInstanceId)) {
    throw new V070GameActionError('Choose a banked Safe Conduct to use.');
  }

  player.zones.assetBank.splice(index, 1);
  clearV070AssetFaceState(state, cardInstanceId);
  player.zones.discardPile.push(cardInstanceId);

  state.battle = resolveV070GameWithdrawal(state, battle, [playerId]);
  openBattlePositionChangeSanctions(state, state.battle.positions);
  runtime.pendingOutcome = null;
  runtime.stage = 'aftermath';

  appendV070Event(state, {
    type: 'safe_conduct_used',
    actor: playerId,
    visibility: 'public',
    payload: {
      cardInstanceId,
      wouldHaveLostTo: pending.winner,
      positions: structuredClone(state.battle.positions),
    },
  });

  settleV070RefusedTermsWithoutWinner(state);
}

function passLossReplacement(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'loss_replacement');

  const pending = runtime.pendingOutcome;
  if (!pending || pending.loser !== playerId) {
    throw new V070GameActionError('That player does not have the pending loss replacement.');
  }

  runtime.pendingOutcome = null;
  appendV070Event(state, {
    type: 'loss_replacement_passed',
    actor: playerId,
    visibility: 'public',
    payload: { source: 'safe_conduct' },
  });
  if (openV070PathsOfShadowBattleChoice(state, pending)) {
    return;
  }
  finalizeOutcome(state, pending);
}

function safeConductAvailable(
  state: V070GameState,
  playerId: PlayerId,
): boolean {
  const runtime = requireRuntime(state);
  const terms = runtime.terms;
  if (terms.stage !== 'refused'
    || terms.response !== 'refused'
    || terms.offerer !== playerId) {
    return false;
  }

  return state.players[playerId].zones.assetBank.some(instanceId =>
    state.cardInstances[instanceId]?.cardId === 'diplomats-safe-conduct'
    && isV070AssetActive(state, instanceId)
  );
}

function finalizeOutcome(
  state: V070GameState,
  outcome: V070BattleOutcome,
  normalRetreatReplacement?: {
    playerId: PlayerId;
    position: number;
    sourceInstanceId: string | null;
  },
): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  const resolution = applyV070BattleOutcome(battle, outcome);
  state.battle = resolution.state;

  if (normalRetreatReplacement) {
    if (normalRetreatReplacement.playerId !== outcome.loser) {
      throw new V070GameActionError(
        'A normal Retreat replacement must belong to the losing player.',
      );
    }
    const from = battle.contestedPosition;
    const to = normalRetreatReplacement.position;
    state.battle.positions[outcome.loser] = to;

    // The pure outcome helper has already computed the normal Retreat
    // position, but Paths of Shadow replaces that Retreat before any Retreat
    // observer sees it. Retreat +N modifies that identified normal Retreat,
    // so those modifiers do not become a separate Retreat after replacement.
    runtime.normalRetreatStepObserved = true;
    runtime.normalRetreatStepApplied = false;

    appendV070Event(state, {
      type: 'paths_of_shadow_battle_movement',
      actor: outcome.loser,
      visibility: 'public',
      payload: {
        playerId: outcome.loser,
        sourceInstanceId:
          normalRetreatReplacement.sourceInstanceId,
        from,
        to,
        movementKind: 'ordinary_effect_movement',
        replacedNormalRetreat: true,
      },
    });
  } else {
    observeV070NormalBattleRetreat(state);
  }
  // Shattering's Retreat +1 modifies the normal Retreat rather than creating
  // movement after a Paths of Shadow replacement.
  resolveV070MysticShatteringAtOutcome(
    state, outcome.winner, outcome.loser,
  );
  recordV070IntelligenceBattleOutcomeForMission(state, outcome);
  recordV070ExecutiveHostileTakeoverEligibility(
    state,
    outcome.winner,
    battle.attacker,
    battle.contestedPosition,
  );
  recordV070MysticCrossingEligibility(
    state,
    outcome.winner,
    battle.attacker,
    battle.contestedPosition,
  );
  completeV070MysticEchoesAfterBattleWin(state, outcome.winner);
  completeV070MysticBloodAfterBattleWin(state, outcome.winner);
  completeV070MysticConsecrationAfterBattleWin(state, outcome.winner);
  resolveV070MysticRitualVictory(state, outcome.winner);
  gainV070MilitaryCommandForBattleWin(state, outcome.winner);
  resolveV070UnbrokenRanksCommand(state, outcome.winner);
  applyV070NoQuarterAdditionalRetreat(state);
  applyV070BattleCardAdditionalRetreats(state);
  openBattlePositionChangeSanctions(state, state.battle.positions);
  runtime.pendingOutcome = null;
  runtime.stage = 'aftermath';

  appendV070Event(state, {
    type: 'battle_outcome',
    visibility: 'public',
    payload: {
      winner: outcome.winner,
      loser: outcome.loser,
      method: outcome.method,
      tiebreakRounds: outcome.tiebreakRounds,
    },
  });
  resolveV070AftermathDrawEffects(state, outcome.winner);

  if (!runtime.pendingGameVictory) {
    prepareV070MysticLossInterruption(state, outcome.loser);
  }

  resolveV070CapitalGainsOnBattleLoss(state, outcome.loser);
  applyV070PlenipotentiaryBattleOutcome(state, outcome);
  settleV070RefusedTermsOutcome(state, outcome);
  if (state.stage === 'ended') return;
  if (resolution.victory) completeAftermathInternal(state, resolution.victory.winner);
}

function openBattlePositionChangeSanctions(
  state: V070GameState,
  positions: Record<PlayerId, number>,
): void {
  for (const playerId of ['A', 'B'] as const) {
    const from = state.players[playerId].position;
    const to = positions[playerId];
    if (from !== null && from !== to) {
      openV070BlockadeChoicesForPositionChange(state, playerId, from, to);
    }
  }
}

function openAccursedWagerAftermathChoice(
  state: V070GameState,
  immediateWinner: PlayerId | null,
): boolean {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  const actionWagers = v070AccursedWagersForCurrentBattle(state);
  const sourceInstanceIds = [
    ...actionWagers.map(wager => wager.sourceActionInstanceId),
    ...runtime.battleAccursedWagerInstanceIds,
  ];
  if (sourceInstanceIds.length === 0) return false;

  if (!battle.loser) {
    clearV070AccursedWagersForCurrentBattle(
      state,
      'battle ended without a losing player',
    );
    runtime.battleAccursedWagerInstanceIds = [];
    return false;
  }

  const loser = battle.loser;
  const hand = state.players[loser].zones.hand;
  if (hand.length === 0) {
    appendV070Event(state, {
      type: 'accursed_wager_no_discard',
      actor: loser,
      visibility: 'public',
      payload: {
        loser,
        sourceActionInstanceIds: [...sourceInstanceIds],
        reason: 'loser_hand_empty',
      },
    });
    clearV070AccursedWagersForCurrentBattle(
      state,
      'losing player had no card in Hand',
    );
    runtime.battleAccursedWagerInstanceIds = [];
    return false;
  }

  runtime.pendingAccursedWager = {
    loser,
    remainingSourceActionInstanceIds: [...sourceInstanceIds],
    immediateWinner,
  };
  appendV070Event(state, {
    type: 'accursed_wager_discard_pending',
    actor: loser,
    visibility: 'public',
    payload: {
      loser,
      sourceActionInstanceId:
        runtime.pendingAccursedWager.remainingSourceActionInstanceIds[0],
      remainingCount:
        runtime.pendingAccursedWager.remainingSourceActionInstanceIds.length,
      candidateCount: hand.length,
    },
  });
  appendV070Event(state, {
    type: 'accursed_wager_discard_options',
    actor: loser,
    visibility: loser,
    payload: {
      sourceActionInstanceId:
        runtime.pendingAccursedWager.remainingSourceActionInstanceIds[0],
      targetInstanceIds: [...hand],
    },
  });
  return true;
}

function resolveAccursedWagerDiscard(
  state: V070GameState,
  playerId: PlayerId,
  cardInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  const pending = runtime.pendingAccursedWager;
  if (!pending || pending.loser !== playerId) {
    throw new V070GameActionError(
      'No Accursed Wager discard is pending for that player.',
    );
  }

  const hand = state.players[playerId].zones.hand;
  const index = hand.indexOf(cardInstanceId);
  if (index < 0) {
    throw new V070GameActionError(
      'Accursed Wager must put one card from the losing player’s Hand in their Graveyard.',
    );
  }

  const sourceActionInstanceId =
    pending.remainingSourceActionInstanceIds[0];
  hand.splice(index, 1);
  state.players[playerId].zones.graveyard.push(cardInstanceId);
  appendV070Event(state, {
    type: 'card_graveyarded',
    actor: playerId,
    visibility: 'public',
    payload: {
      instanceId: cardInstanceId,
      cardId: state.cardInstances[cardInstanceId]?.cardId,
      purpose: 'Accursed Wager',
      sourceActionInstanceId,
    },
  });
  appendV070Event(state, {
    type: 'accursed_wager_resolved',
    actor: playerId,
    visibility: 'public',
    payload: {
      loser: playerId,
      sourceActionInstanceId,
      discardedInstanceId: cardInstanceId,
      discardedCardId: state.cardInstances[cardInstanceId]?.cardId,
    },
  });

  pending.remainingSourceActionInstanceIds.shift();

  if (pending.remainingSourceActionInstanceIds.length > 0
    && state.players[playerId].zones.hand.length > 0) {
    appendV070Event(state, {
      type: 'accursed_wager_discard_pending',
      actor: playerId,
      visibility: 'public',
      payload: {
        loser: playerId,
        sourceActionInstanceId:
          pending.remainingSourceActionInstanceIds[0],
        remainingCount: pending.remainingSourceActionInstanceIds.length,
        candidateCount: state.players[playerId].zones.hand.length,
      },
    });
    appendV070Event(state, {
      type: 'accursed_wager_discard_options',
      actor: playerId,
      visibility: playerId,
      payload: {
        sourceActionInstanceId:
          pending.remainingSourceActionInstanceIds[0],
        targetInstanceIds: [...state.players[playerId].zones.hand],
      },
    });
    return;
  }

  if (pending.remainingSourceActionInstanceIds.length > 0) {
    appendV070Event(state, {
      type: 'accursed_wager_no_discard',
      actor: playerId,
      visibility: 'public',
      payload: {
        loser: playerId,
        sourceActionInstanceIds: [
          ...pending.remainingSourceActionInstanceIds,
        ],
        reason: 'loser_hand_exhausted',
      },
    });
  }

  const immediateWinner = pending.immediateWinner;
  runtime.pendingAccursedWager = null;
  clearV070AccursedWagersForCurrentBattle(
    state,
    'Accursed Wager Aftermath resolved',
  );
  runtime.battleAccursedWagerInstanceIds = [];
  completeAftermathInternal(state, immediateWinner);
}

function poisonousGasTactics(
  runtime: V070BattleRuntime,
  playerId: PlayerId,
): V070BattleCardCommitment[] {
  const participant = runtime.participants[playerId];
  return [
    ...(participant.tactic ? [participant.tactic] : []),
    ...participant.additionalTactics,
  ];
}

function openPoisonousGasAftermathChoice(
  state: V070GameState,
  immediateWinner: PlayerId | null,
): boolean {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  if (runtime.poisonousGasAftermathResolved
    || runtime.pendingPoisonousGasAftermath) {
    return Boolean(runtime.pendingPoisonousGasAftermath);
  }
  if (runtime.activePrintedTerritoryAtOnset?.territoryId !==
    V070_POISONOUS_GAS_ID) {
    return false;
  }

  const needingChoice: PlayerId[] = [];
  for (const playerId of [battle.attacker, battle.defender]) {
    if (poisonousGasTactics(runtime, playerId).length > 0) continue;
    const candidates = runtime.participants[playerId].reserve;
    if (candidates.length > 0) {
      needingChoice.push(playerId);
    } else {
      appendV070Event(state, {
        type: 'poisonous_gas_reserve_loss_unavailable',
        actor: playerId,
        visibility: 'public',
        payload: {
          playerId,
          reason: 'reserve_empty',
        },
      });
    }
  }

  if (needingChoice.length === 0) {
    runtime.poisonousGasAftermathResolved = true;
    return false;
  }

  const playerId = needingChoice[0];
  const candidates = [
    ...runtime.participants[playerId].reserve,
  ];
  runtime.pendingPoisonousGasAftermath = {
    playerId,
    candidateInstanceIds: candidates,
    remainingPlayerIds: needingChoice.slice(1),
    immediateWinner,
  };
  appendV070Event(state, {
    type: 'poisonous_gas_reserve_loss_pending',
    actor: playerId,
    visibility: 'public',
    payload: {
      playerId,
      candidateCount: candidates.length,
      mandatory: true,
    },
  });
  appendV070Event(state, {
    type: 'poisonous_gas_reserve_loss_options',
    actor: playerId,
    visibility: playerId,
    payload: {
      candidateInstanceIds: candidates,
    },
  });
  return true;
}

function resolvePoisonousGasReserveGraveyard(
  state: V070GameState,
  playerId: PlayerId,
  cardInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  const pending = runtime.pendingPoisonousGasAftermath;
  if (!pending || pending.playerId !== playerId) {
    throw new V070GameActionError(
      'No Poisonous Gas Reserve loss is pending for that player.',
    );
  }

  const currentReserve = runtime.participants[playerId].reserve;
  if (!pending.candidateInstanceIds.includes(cardInstanceId)
    || !currentReserve.includes(cardInstanceId)) {
    throw new V070GameActionError(
      'Poisonous Gas must choose a card still in that player’s Reserve.',
    );
  }

  if (!runtime.poisonousGasReserveGraveyardInstanceIds
    .includes(cardInstanceId)) {
    runtime.poisonousGasReserveGraveyardInstanceIds.push(
      cardInstanceId,
    );
  }

  appendV070Event(state, {
    type: 'poisonous_gas_reserve_loss_selected',
    actor: playerId,
    visibility: 'public',
    payload: {
      playerId,
      instanceId: cardInstanceId,
      cardId: state.cardInstances[cardInstanceId]?.cardId,
    },
  });

  const remaining = [...pending.remainingPlayerIds];
  const immediateWinner = pending.immediateWinner;
  runtime.pendingPoisonousGasAftermath = null;

  while (remaining.length > 0) {
    const nextPlayer = remaining.shift()!;
    const candidates = [
      ...runtime.participants[nextPlayer].reserve,
    ];
    if (candidates.length === 0) {
      appendV070Event(state, {
        type: 'poisonous_gas_reserve_loss_unavailable',
        actor: nextPlayer,
        visibility: 'public',
        payload: {
          playerId: nextPlayer,
          reason: 'reserve_empty',
        },
      });
      continue;
    }
    runtime.pendingPoisonousGasAftermath = {
      playerId: nextPlayer,
      candidateInstanceIds: candidates,
      remainingPlayerIds: remaining,
      immediateWinner,
    };
    appendV070Event(state, {
      type: 'poisonous_gas_reserve_loss_pending',
      actor: nextPlayer,
      visibility: 'public',
      payload: {
        playerId: nextPlayer,
        candidateCount: candidates.length,
        mandatory: true,
      },
    });
    appendV070Event(state, {
      type: 'poisonous_gas_reserve_loss_options',
      actor: nextPlayer,
      visibility: nextPlayer,
      payload: {
        candidateInstanceIds: candidates,
      },
    });
    return;
  }

  runtime.poisonousGasAftermathResolved = true;
  completeAftermathInternal(state, immediateWinner);
}

function poisonousGasAftermathDestination(
  state: V070GameState,
  playerId: PlayerId,
  instanceId: string,
  role: 'tactic' | 'reserve',
  normalDestination: 'discard' | 'graveyard',
): 'discard' | 'graveyard' {
  const runtime = requireRuntime(state);
  if (runtime.activePrintedTerritoryAtOnset?.territoryId !==
    V070_POISONOUS_GAS_ID) {
    return normalDestination;
  }
  if (role === 'tactic') return 'graveyard';
  if (runtime.poisonousGasReserveGraveyardInstanceIds
    .includes(instanceId)) {
    return 'graveyard';
  }
  return normalDestination;
}

function territoryAftermathCandidates(
  state: V070GameState,
  kind: 'field_hospital' | 'old_battlefield' | 'spoils_of_war',
  playerId: PlayerId,
): string[] {
  const runtime = requireRuntime(state);
  const participant = runtime.participants[playerId];

  if (kind === 'old_battlefield' || kind === 'spoils_of_war') {
    return [...participant.reserve];
  }

  const candidates: string[] = [];
  if (participant.gambit) {
    candidates.push(participant.gambit.instanceId);
  }
  for (const additional of participant.additionalGambits) {
    candidates.push(additional.instanceId);
  }
  if (participant.tactic
    && v070CondemnationAppliesToPlayerTactic(state, playerId)) {
    candidates.push(participant.tactic.instanceId);
  }
  return candidates;
}

function openTerritoryAftermathChoice(
  state: V070GameState,
  immediateWinner: PlayerId | null,
): boolean {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  if (runtime.territoryAftermathChoiceResolved
    || runtime.pendingTerritoryAftermathChoice) {
    return Boolean(runtime.pendingTerritoryAftermathChoice);
  }

  const territory = activeV070PrintedBattleTerritory(state);
  if (!territory) return false;

  let kind:
    | 'field_hospital'
    | 'old_battlefield'
    | 'spoils_of_war'
    | null = null;
  let playerId: PlayerId | null = null;

  if (territory.territoryId === V070_FIELD_HOSPITAL_ID) {
    kind = 'field_hospital';
    playerId = territory.controller;
  } else if (territory.territoryId === V070_OLD_BATTLEFIELD_ID) {
    kind = 'old_battlefield';
    playerId = territory.controller;
  } else if (territory.territoryId === V070_ARENA_SPOILS_OF_WAR_ID
    && battle.winner) {
    kind = 'spoils_of_war';
    playerId = battle.winner;
  }

  if (!kind || !playerId) return false;

  const candidates = territoryAftermathCandidates(
    state,
    kind,
    playerId,
  );
  if (candidates.length === 0) {
    runtime.territoryAftermathChoiceResolved = true;
    appendV070Event(state, {
      type: 'territory_aftermath_choice_unavailable',
      actor: playerId,
      visibility: 'public',
      payload: {
        kind,
        playerId,
        territoryInstanceId: territory.territoryInstanceId,
        territoryId: territory.territoryId,
      },
    });
    return false;
  }

  runtime.pendingTerritoryAftermathChoice = {
    kind,
    playerId,
    candidateInstanceIds: [...candidates],
    immediateWinner,
  };
  appendV070Event(state, {
    type: 'territory_aftermath_choice_pending',
    actor: playerId,
    visibility: 'public',
    payload: {
      kind,
      playerId,
      territoryInstanceId: territory.territoryInstanceId,
      territoryId: territory.territoryId,
      candidateCount: candidates.length,
      optional: true,
    },
  });
  appendV070Event(state, {
    type: 'territory_aftermath_choice_options',
    actor: playerId,
    visibility: playerId,
    payload: {
      kind,
      candidateInstanceIds: [...candidates],
    },
  });
  return true;
}

function resolveTerritoryAftermathChoice(
  state: V070GameState,
  playerId: PlayerId,
  cardInstanceId?: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  const pending = runtime.pendingTerritoryAftermathChoice;
  if (!pending || pending.playerId !== playerId) {
    throw new V070GameActionError(
      'No Territory Aftermath choice is pending for that player.',
    );
  }

  if (cardInstanceId === undefined) {
    runtime.pendingTerritoryAftermathChoice = null;
    runtime.territoryAftermathChoiceResolved = true;
    appendV070Event(state, {
      type: 'territory_aftermath_choice_declined',
      actor: playerId,
      visibility: 'public',
      payload: {
        kind: pending.kind,
        playerId,
      },
    });
    completeAftermathInternal(state, pending.immediateWinner);
    return;
  }

  const currentCandidates = territoryAftermathCandidates(
    state,
    pending.kind,
    playerId,
  );
  if (!pending.candidateInstanceIds.includes(cardInstanceId)
    || !currentCandidates.includes(cardInstanceId)) {
    throw new V070GameActionError(
      'The chosen Territory Aftermath card is no longer an eligible candidate.',
    );
  }

  const override = pending.kind === 'field_hospital'
    ? {
        source: 'Field Hospital' as const,
        playerId,
        instanceId: cardInstanceId,
        destination: 'discard' as const,
      }
    : pending.kind === 'old_battlefield'
      ? {
          source: 'Old Battlefield' as const,
          playerId,
          instanceId: cardInstanceId,
          destination: 'graveyard' as const,
        }
      : {
          source: 'Arena: Spoils of War' as const,
          playerId,
          instanceId: cardInstanceId,
          destination: 'hand' as const,
        };

  runtime.pendingTerritoryAftermathChoice = null;
  runtime.territoryAftermathChoiceResolved = true;
  runtime.territoryAftermathOverride = override;

  appendV070Event(state, {
    type: 'territory_aftermath_choice_resolved',
    actor: playerId,
    visibility: 'public',
    payload: {
      kind: pending.kind,
      playerId,
      source: override.source,
      destination: override.destination,
    },
  });
  appendV070Event(state, {
    type: 'territory_aftermath_choice_identity',
    actor: playerId,
    visibility: playerId,
    payload: {
      kind: pending.kind,
      instanceId: cardInstanceId,
      cardId: state.cardInstances[cardInstanceId]?.cardId,
    },
  });

  completeAftermathInternal(state, pending.immediateWinner);
}

function territoryAftermathDestination(
  runtime: V070BattleRuntime,
  playerId: PlayerId,
  instanceId: string,
  normalDestination: 'discard' | 'graveyard',
): 'discard' | 'graveyard' | 'hand' | 'draw_top' {
  const cardOverride =
    runtime.battleCardAftermathDestinationOverrides.find(
      override =>
        override.playerId === playerId
        && override.instanceId === instanceId,
    );
  if (cardOverride) return cardOverride.destination;

  // Contraband's replacement defaults to the Graveyard, but an explicit
  // destination created by the chosen card's own effect takes precedence.
  if (runtime.contrabandBattleTargetInstanceIds?.includes(instanceId)) {
    return 'graveyard';
  }

  const territoryOverride = runtime.territoryAftermathOverride;
  return territoryOverride
    && territoryOverride.playerId === playerId
    && territoryOverride.instanceId === instanceId
      ? territoryOverride.destination
      : normalDestination;
}

type V070BattleAftermathControlledEffectRef = {
  owner: PlayerId;
  sourceInstanceId: string;
  kind:
    | 'overlay'
    | 'destination'
    | 'territory'
    | 'capture'
    | 'asset'
    | 'retribution'
    | 'financier'
    | 'guilt_by_association'
    | 'hellfire'
    | 'redemption'
    | 'war_crimes'
    | 'plenipotentiary';
};

function battleAftermathDestinationChoiceCandidates(
  state: V070GameState,
  sourceInstanceId: string,
): string[] {
  const runtime = requireRuntime(state);
  const choice = runtime.battleCardAftermathDestinationChoices.find(
    candidate => candidate.sourceInstanceId === sourceInstanceId,
  );
  if (!choice) return [];

  const participant = runtime.participants[choice.owner];
  if (choice.candidateSource === 'reserve') {
    return [...participant.reserve];
  }
  if (choice.candidateSource === 'other_battle_cards') {
    return [
      ...(participant.gambit ? [participant.gambit.instanceId] : []),
      ...participant.additionalGambits.map(gambit => gambit.instanceId),
      ...(participant.tactic ? [participant.tactic.instanceId] : []),
      ...participant.additionalTactics.map(tactic => tactic.instanceId),
      ...participant.reserve,
    ].filter(instanceId => instanceId !== choice.sourceInstanceId);
  }

  return [
    ...(participant.tactic ? [participant.tactic.instanceId] : []),
    ...participant.additionalTactics.map(tactic => tactic.instanceId),
  ].filter(instanceId => instanceId !== choice.sourceInstanceId);
}

function pruneIneligibleBattleAftermathControlledEffects(
  state: V070GameState,
): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);

  runtime.battleCardAftermathDestinationChoices =
    runtime.battleCardAftermathDestinationChoices.filter(choice => {
      if (choice.condition === 'owner_win'
        && battle.winner !== choice.owner) {
        return false;
      }
      if (choice.condition === 'owner_loss_after_retreat') {
        if (battle.loser !== choice.owner
          || !v070PlayerRetreatedInBattle(state, choice.owner)) {
          return false;
        }
        if (choice.sourceCardId === 'neutral-strategic-withdrawal'
          && !v070NormalBattleRetreatApplied(state)) {
          return false;
        }
        const current = battle.positions[choice.owner];
        if (retreatV070Position(
          choice.owner,
          current,
          battle.territoryCount,
        ) === current) {
          return false;
        }
      }
      return battleAftermathDestinationChoiceCandidates(
        state,
        choice.sourceInstanceId,
      ).length > 0;
    });

  runtime.battleCardAftermathOverlayPlacements =
    runtime.battleCardAftermathOverlayPlacements.filter(placement => {
      if (placement.condition === 'always') return true;
      if (placement.condition === 'owner_win') {
        return battle.winner === placement.owner;
      }
      return battle.loser === placement.owner
        && v070PlayerRetreatedInBattle(state, placement.owner);
    });
  runtime.battleCardAftermathTerritoryInsertions =
    runtime.battleCardAftermathTerritoryInsertions.filter(insertion =>
      insertion.condition !== 'owner_win_as_attacker'
      || (
        battle.winner === insertion.owner
        && battle.attacker === insertion.owner
      )
    );
  runtime.battleCardAftermathCaptures =
    runtime.battleCardAftermathCaptures.filter(capture => {
      if (capture.condition === 'owner_win_as_attacker'
        && (
          battle.winner !== capture.owner
          || battle.attacker !== capture.owner
        )) {
        return false;
      }
      if (capture.condition === 'owner_loss_after_retreat'
        && (
          battle.loser !== capture.owner
          || battle.defender !== capture.owner
          || !v070PlayerRetreatedInBattle(state, capture.owner)
        )) {
        return false;
      }
      const capturePlayer = capture.capturePlayer ?? capture.owner;
      if (v070VictoryResultBenefitProhibited(
        state,
        capturePlayer,
        'capture',
      )) {
        return false;
      }
      if (capture.requiresOpponentControlAtOnset
        && !battle.defenderControlsContested) {
        return false;
      }
      if (capture.requiresDeedOwnedAtOnset
        && runtime.contestedDeedOwnerAtOnset !== capture.owner) {
        return false;
      }
      return true;
    });
  runtime.battleCardAftermathAssetBanks =
    runtime.battleCardAftermathAssetBanks.filter(bank => {
      if (bank.condition === 'owner_win') {
        return battle.winner === bank.owner;
      }
      return battle.loser === bank.owner
        && v070PlayerRetreatedInBattle(state, bank.owner);
    });
  if (runtime.financierAftermathEffects) {
    runtime.financierAftermathEffects =
      runtime.financierAftermathEffects.filter(effect =>
        v070FinancierAftermathEffectEligible(state, effect)
      );
  }
  if (runtime.guiltByAssociationAftermathEffects) {
    runtime.guiltByAssociationAftermathEffects =
      runtime.guiltByAssociationAftermathEffects.filter(effect =>
        v070GuiltByAssociationTargetInstanceIds(
          state,
          effect.owner,
          effect.sourceInstanceId,
        ).length > 0
      );
  }
  if (runtime.hellfireAftermathEffects) {
    runtime.hellfireAftermathEffects =
      runtime.hellfireAftermathEffects.filter(effect =>
        v070HellfireAftermathEffectEligible(state, effect)
      );
  }
  if (runtime.redemptionBattleEffects) {
    runtime.redemptionBattleEffects =
      runtime.redemptionBattleEffects.filter(effect =>
        v070RedemptionTargetInstanceIds(
          state,
          effect.owner,
          effect.sourceInstanceId,
        ).length > 0
      );
  }
  if (runtime.warCrimesAftermathEffects) {
    runtime.warCrimesAftermathEffects =
      runtime.warCrimesAftermathEffects.filter(effect =>
        v070WarCrimesAftermathEffectEligible(state, effect)
      );
  }
  if (runtime.plenipotentiaryAftermathEffects) {
    runtime.plenipotentiaryAftermathEffects =
      runtime.plenipotentiaryAftermathEffects.filter(effect =>
        v070PlenipotentiaryAftermathEffectEligible(state, effect)
      );
  }
}

function remainingBattleAftermathControlledEffects(
  state: V070GameState,
): V070BattleAftermathControlledEffectRef[] {
  const runtime = requireRuntime(state);
  const battle = requireBattle(state);
  return [
    ...runtime.battleCardAftermathDestinationChoices.map(choice => ({
      owner: choice.owner,
      sourceInstanceId: choice.sourceInstanceId,
      kind: 'destination' as const,
    })),
    ...runtime.battleCardAftermathOverlayPlacements.map(placement => ({
      owner: placement.owner,
      sourceInstanceId: placement.sourceInstanceId,
      kind: 'overlay' as const,
    })),
    ...runtime.battleCardAftermathTerritoryInsertions.map(insertion => ({
      owner: insertion.owner,
      sourceInstanceId: insertion.sourceInstanceId,
      kind: 'territory' as const,
    })),
    ...runtime.battleCardAftermathCaptures.map(capture => ({
      owner: capture.owner,
      sourceInstanceId: capture.sourceInstanceId,
      kind: 'capture' as const,
    })),
    ...runtime.battleCardAftermathAssetBanks.map(bank => ({
      owner: bank.owner,
      sourceInstanceId: bank.sourceInstanceId,
      kind: 'asset' as const,
    })),
    ...v070FinancierAftermathEffects(state).map(effect => ({
      owner: effect.owner,
      sourceInstanceId: effect.sourceInstanceId,
      kind: 'financier' as const,
    })),
    ...v070GuiltByAssociationAftermathEffects(state).map(effect => ({
      owner: effect.owner,
      sourceInstanceId: effect.sourceInstanceId,
      kind: 'guilt_by_association' as const,
    })),
    ...v070HellfireAftermathEffects(state).map(effect => ({
      owner: effect.owner,
      sourceInstanceId: effect.sourceInstanceId,
      kind: 'hellfire' as const,
    })),
    ...v070RedemptionAftermathEffects(state).map(effect => ({
      owner: effect.owner,
      sourceInstanceId: effect.sourceInstanceId,
      kind: 'redemption' as const,
    })),
    ...v070WarCrimesAftermathEffects(state).map(effect => ({
      owner: effect.owner,
      sourceInstanceId: effect.sourceInstanceId,
      kind: 'war_crimes' as const,
    })),
    ...v070PlenipotentiaryAftermathEffects(state).map(effect => ({
      owner: effect.owner,
      sourceInstanceId: effect.sourceInstanceId,
      kind: 'plenipotentiary' as const,
    })),
    ...v070RetributionEligibleInstanceIds(state, battle.defender)
      .map(sourceInstanceId => ({
        owner: battle.defender,
        sourceInstanceId,
        kind: 'retribution' as const,
      })),
  ];
}

function nextBattleAftermathControlledEffectPlayer(
  state: V070GameState,
  previousPlayer: PlayerId | null,
): PlayerId | null {
  const battle = requireBattle(state);
  const effects = remainingBattleAftermathControlledEffects(state);
  const hasEffect = (playerId: PlayerId) =>
    effects.some(effect => effect.owner === playerId);

  if (previousPlayer === null) {
    if (hasEffect(battle.attacker)) return battle.attacker;
    if (hasEffect(battle.defender)) return battle.defender;
    return null;
  }

  const other =
    previousPlayer === battle.attacker
      ? battle.defender
      : battle.attacker;
  if (hasEffect(other)) return other;
  if (hasEffect(previousPlayer)) return previousPlayer;
  return null;
}

function applyBattleAftermathControlledEffect(
  state: V070GameState,
  effect: V070BattleAftermathControlledEffectRef,
  immediateWinner: PlayerId | null,
  targetInstanceId?: string,
  replaceAssetInstanceId?: string,
): void {
  const runtime = requireRuntime(state);

  if (effect.kind !== 'asset'
    && effect.kind !== 'plenipotentiary'
    && replaceAssetInstanceId) {
    throw new V070GameActionError(
      'Asset replacement applies only to an Aftermath effect that banks an Asset.',
    );
  }
  if (effect.kind !== 'destination'
    && effect.kind !== 'guilt_by_association'
    && effect.kind !== 'redemption'
    && effect.kind !== 'plenipotentiary'
    && targetInstanceId) {
    throw new V070GameActionError(
      'A target card applies only to an Aftermath effect that chooses a card.',
    );
  }

  if (effect.kind === 'retribution') {
    applyV070RetributionUse(
      state,
      effect.owner,
      effect.sourceInstanceId,
      immediateWinner,
    );
    return;
  }

  if (effect.kind === 'financier') {
    beginV070FinancierAftermathEffect(
      state,
      effect.owner,
      effect.sourceInstanceId,
    );
    return;
  }

  if (effect.kind === 'hellfire') {
    resolveV070HellfireAftermathEffect(
      state,
      effect.owner,
      effect.sourceInstanceId,
    );
    return;
  }

  if (effect.kind === 'war_crimes') {
    resolveV070WarCrimesAftermathEffect(
      state,
      effect.owner,
      effect.sourceInstanceId,
    );
    return;
  }

  if (effect.kind === 'plenipotentiary') {
    resolveV070PlenipotentiaryAftermathEffect(
      state,
      effect.owner,
      effect.sourceInstanceId,
      targetInstanceId,
      replaceAssetInstanceId,
    );
    return;
  }

  if (effect.kind === 'redemption') {
    const candidates = v070RedemptionTargetInstanceIds(
      state,
      effect.owner,
      effect.sourceInstanceId,
    );
    const selected = targetInstanceId
      ?? (candidates.length === 1 ? candidates[0] : undefined);
    if (!selected || !candidates.includes(selected)) {
      throw new V070GameActionError(
        'Choose a Tactic protected by Redemption.',
      );
    }
    resolveV070RedemptionAftermath(
      state,
      effect.owner,
      effect.sourceInstanceId,
      selected,
    );
    return;
  }

  if (effect.kind === 'guilt_by_association') {
    const candidates = v070GuiltByAssociationTargetInstanceIds(
      state,
      effect.owner,
      effect.sourceInstanceId,
    );
    const selected = targetInstanceId
      ?? (candidates.length === 1 ? candidates[0] : undefined);
    if (!selected || !candidates.includes(selected)) {
      throw new V070GameActionError(
        'Choose a card the opponent controlled in this battle for Guilt by Association.',
      );
    }
    resolveV070GuiltByAssociationAftermath(
      state,
      effect.owner,
      effect.sourceInstanceId,
      selected,
    );
    return;
  }

  if (effect.kind === 'destination') {
    const index = runtime.battleCardAftermathDestinationChoices.findIndex(
      choice =>
        choice.owner === effect.owner
        && choice.sourceInstanceId === effect.sourceInstanceId,
    );
    if (index < 0) {
      throw new V070GameActionError(
        'That battle destination effect is no longer pending.',
      );
    }
    const choice = runtime.battleCardAftermathDestinationChoices[index];
    const candidates = battleAftermathDestinationChoiceCandidates(
      state,
      choice.sourceInstanceId,
    );
    const selected = targetInstanceId
      ?? (candidates.length === 1 && !choice.optional
        ? candidates[0]
        : undefined);
    if (!selected || !candidates.includes(selected)) {
      throw new V070GameActionError(
        'Choose an eligible card for that Aftermath destination effect.',
      );
    }

    runtime.battleCardAftermathDestinationChoices.splice(index, 1);

    if (choice.beforeDestination === 'move_one_position_toward_own_end') {
      const battle = requireBattle(state);
      const from = battle.positions[choice.owner];
      const to = retreatV070Position(
        choice.owner,
        from,
        battle.territoryCount,
      );
      if (to === from) {
        throw new V070GameActionError(
          'That Aftermath movement cannot move farther toward your own end.',
        );
      }

      battle.positions[choice.owner] = to;
      openV070BlockadeChoicesForPositionChange(
        state,
        choice.owner,
        from,
        to,
      );
      state.players[choice.owner].position = to;
      syncBoardOccupants(state);

      appendV070Event(state, {
        type: 'battle_card_aftermath_movement',
        actor: choice.owner,
        visibility: 'public',
        payload: {
          sourceInstanceId: choice.sourceInstanceId,
          sourceCardId: choice.sourceCardId,
          from,
          to,
          movementKind: 'ordinary_effect_movement',
          direction: 'toward_own_end',
        },
      });
    }

    runtime.battleCardAftermathDestinationOverrides.push({
      sourceCardId: choice.sourceCardId,
      playerId: choice.owner,
      instanceId: selected,
      destination: choice.destination,
    });
    if (choice.afterDestination === 'discard_one_from_hand') {
      runtime.battleCardAftermathHandDiscardRequirements.push({
        owner: choice.owner,
        sourceInstanceId: choice.sourceInstanceId,
        sourceCardId: choice.sourceCardId,
        prompted: false,
      });
    }
    appendV070Event(state, {
      type: 'battle_card_aftermath_destination_selected',
      actor: choice.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: choice.sourceInstanceId,
        sourceCardId: choice.sourceCardId,
        targetInstanceId: selected,
        targetCardId: state.cardInstances[selected]?.cardId ?? null,
        destination: choice.destination,
      },
    });
    return;
  }

  if (effect.kind === 'asset') {
    const index = runtime.battleCardAftermathAssetBanks.findIndex(
      bank =>
        bank.owner === effect.owner
        && bank.sourceInstanceId === effect.sourceInstanceId,
    );
    if (index < 0) {
      throw new V070GameActionError(
        'That battle Asset-banking effect is no longer pending.',
      );
    }
    const bank = runtime.battleCardAftermathAssetBanks[index];
    const banked = bank.sourceCardId === V070_REARGUARD_ID
      ? bankV070RearguardFromBattle(
          state,
          bank.owner,
          bank.sourceInstanceId,
          replaceAssetInstanceId,
        )
      : bankV070ResistanceFromBattle(
          state,
          bank.owner,
          bank.sourceInstanceId,
          replaceAssetInstanceId,
        );
    runtime.battleCardAftermathAssetBanks.splice(index, 1);
    appendV070Event(state, {
      type: banked
        ? 'battle_card_aftermath_asset_banked'
        : 'battle_card_aftermath_asset_bank_unresolved',
      actor: bank.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: bank.sourceInstanceId,
        sourceCardId: bank.sourceCardId,
        condition: bank.condition,
        banked,
      },
    });
    return;
  }

  if (effect.kind === 'overlay') {
    const index = runtime.battleCardAftermathOverlayPlacements.findIndex(
      placement =>
        placement.owner === effect.owner
        && placement.sourceInstanceId === effect.sourceInstanceId,
    );
    if (index < 0) {
      throw new V070GameActionError(
        'That battle Overlay effect is no longer pending.',
      );
    }
    const [placement] =
      runtime.battleCardAftermathOverlayPlacements.splice(index, 1);
    const territory = state.board.find(
      candidate =>
        candidate.territoryInstanceId === placement.territoryInstanceId,
    );
    if (!territory) {
      appendV070Event(state, {
        type: 'battle_card_aftermath_overlay_unavailable',
        actor: placement.owner,
        visibility: 'public',
        payload: {
          sourceInstanceId: placement.sourceInstanceId,
          sourceCardId: placement.sourceCardId,
          territoryInstanceId: placement.territoryInstanceId,
          reason: 'contested_territory_missing',
        },
      });
      return;
    }

    const source = `${placement.sourceCardId} battle Aftermath`;
    if (placement.asRuins) {
      placeV070RuinsOverlayFromBattle(
        state,
        placement.owner,
        placement.sourceInstanceId,
        territory.position,
        source,
      );
    } else {
      placeV070OverlayFromBattle(
        state,
        placement.owner,
        placement.sourceInstanceId,
        territory.position,
        source,
      );
    }
    appendV070Event(state, {
      type: 'battle_card_aftermath_overlay_placed',
      actor: placement.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: placement.sourceInstanceId,
        sourceCardId: placement.sourceCardId,
        territoryInstanceId: placement.territoryInstanceId,
        territoryPosition: territory.position,
        condition: placement.condition,
        asRuins: Boolean(placement.asRuins),
      },
    });
    return;
  }

  if (effect.kind === 'capture') {
    const index = runtime.battleCardAftermathCaptures.findIndex(
      capture =>
        capture.owner === effect.owner
        && capture.sourceInstanceId === effect.sourceInstanceId,
    );
    if (index < 0) {
      throw new V070GameActionError(
        'That battle capture effect is no longer pending.',
      );
    }
    const [capture] = runtime.battleCardAftermathCaptures.splice(index, 1);
    const territory = state.board.find(
      candidate =>
        candidate.territoryInstanceId === capture.territoryInstanceId,
    );

    let captured = false;
    let reachedOpponentEnd = false;
    const capturePlayer = capture.capturePlayer ?? capture.owner;
    const nextTarget = nextV070FrontLineTarget(state, capturePlayer);
    if (territory
      && territory.controller !== capturePlayer
      && nextTarget?.territoryInstanceId === capture.territoryInstanceId) {
      const result = advanceV070FrontLine(
        state,
        capturePlayer,
        1,
        `${capture.sourceCardId} battle Aftermath`,
      );
      captured = result.captures.some(
        item => item.position === territory.position,
      );
      reachedOpponentEnd = result.reachedOpponentEnd;
    }

    if (capture.sourceToGraveyard) {
      runtime.battleCardAftermathDestinationOverrides.push({
        sourceCardId: capture.sourceCardId,
        playerId: capture.owner,
        instanceId: capture.sourceInstanceId,
        destination: 'graveyard',
      });
    }

    if (captured) {
      recordV070VictoryResultBenefit(
        state,
        capturePlayer,
        'capture',
      );
      const battle = requireBattle(state);
      battle.occupier = null;
      if (reachedOpponentEnd) {
        runtime.pendingGameVictory = {
          winner: capturePlayer,
          route: 'final_territory_capture',
        };
      }
    }

    appendV070Event(state, {
      type: 'battle_card_aftermath_capture_resolved',
      actor: capture.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: capture.sourceInstanceId,
        sourceCardId: capture.sourceCardId,
        territoryInstanceId: capture.territoryInstanceId,
        territoryPosition: territory?.position ?? null,
        captured,
        reachedOpponentEnd,
        deedOwnerAtOnset: runtime.contestedDeedOwnerAtOnset,
        capturePlayer,
      },
    });
    return;
  }

  const index = runtime.battleCardAftermathTerritoryInsertions.findIndex(
    insertion =>
      insertion.owner === effect.owner
      && insertion.sourceInstanceId === effect.sourceInstanceId,
  );
  if (index < 0) {
    throw new V070GameActionError(
      'That battle Territory-insertion effect is no longer pending.',
    );
  }
  const [insertion] =
    runtime.battleCardAftermathTerritoryInsertions.splice(index, 1);
  const result = insertV070TerritoryAtFrontLine(
    state,
    insertion.owner,
    {
      territoryInstanceId: insertion.sourceInstanceId,
      territoryId: insertion.sourceCardId,
      contributedBy: insertion.owner,
      blank: true,
    },
    `${insertion.sourceCardId} battle Aftermath`,
  );

  appendV070Event(state, {
    type: 'battle_card_aftermath_territory_inserted',
    actor: insertion.owner,
    visibility: 'public',
    payload: {
      sourceInstanceId: insertion.sourceInstanceId,
      sourceCardId: insertion.sourceCardId,
      insertedPosition: result.insertedPosition,
      location: insertion.location,
      condition: insertion.condition,
      playerTokenMovementOccurred:
        result.playerTokenMovementOccurred,
      enteredTerritory: result.enteredTerritory,
    },
  });
}

function battleAftermathControlledEffectIsOptional(
  state: V070GameState,
  effect: V070BattleAftermathControlledEffectRef,
): boolean {
  const runtime = state.battleRuntime;
  if (!runtime) return false;
  if (effect.kind === 'overlay') {
    return runtime.battleCardAftermathOverlayPlacements.some(
      placement =>
        placement.owner === effect.owner
        && placement.sourceInstanceId === effect.sourceInstanceId
        && placement.optional === true,
    );
  }
  if (effect.kind === 'destination') {
    return runtime.battleCardAftermathDestinationChoices.some(
      choice =>
        choice.owner === effect.owner
        && choice.sourceInstanceId === effect.sourceInstanceId
        && choice.optional,
    );
  }
  if (effect.kind === 'financier') {
    const financier = v070FinancierAftermathEffects(state).find(
      candidate =>
        candidate.owner === effect.owner
        && candidate.sourceInstanceId === effect.sourceInstanceId,
    );
    return financier
      ? v070FinancierAftermathEffectIsOptional(financier)
      : false;
  }
  if (effect.kind === 'war_crimes') return true;
  if (effect.kind === 'plenipotentiary') {
    const plenipotentiary = v070PlenipotentiaryAftermathEffects(state).find(
      candidate =>
        candidate.owner === effect.owner
        && candidate.sourceInstanceId === effect.sourceInstanceId,
    );
    return plenipotentiary
      ? v070PlenipotentiaryAftermathEffectIsOptional(plenipotentiary)
      : false;
  }
  return false;
}

function battleAftermathControlledEffectNeedsChoice(
  state: V070GameState,
  effect: V070BattleAftermathControlledEffectRef,
): boolean {
  if (effect.kind === 'retribution'
    || battleAftermathControlledEffectIsOptional(state, effect)) {
    return true;
  }
  if (effect.kind === 'destination') {
    return battleAftermathDestinationChoiceCandidates(
      state,
      effect.sourceInstanceId,
    ).length > 1;
  }
  if (effect.kind === 'guilt_by_association') {
    return v070GuiltByAssociationTargetInstanceIds(
      state,
      effect.owner,
      effect.sourceInstanceId,
    ).length > 1;
  }
  if (effect.kind === 'redemption') {
    return v070RedemptionTargetInstanceIds(
      state,
      effect.owner,
      effect.sourceInstanceId,
    ).length > 1;
  }
  return effect.kind === 'asset'
    && v070ResistanceBattleBankNeedsReplacementChoice(
      state,
      effect.owner,
    );
}

function openBattleAftermathControlledEffectChoice(
  state: V070GameState,
  playerId: PlayerId,
  candidates: V070BattleAftermathControlledEffectRef[],
  immediateWinner: PlayerId | null,
): void {
  const runtime = requireRuntime(state);
  runtime.pendingBattleAftermathControlledEffectChoice = {
    playerId,
    candidateSourceInstanceIds: candidates.map(
      effect => effect.sourceInstanceId,
    ),
    immediateWinner,
  };
  appendV070Event(state, {
    type: 'battle_aftermath_controlled_effect_choice_pending',
    actor: playerId,
    visibility: 'public',
    payload: {
      playerId,
      candidateCount: candidates.length,
    },
  });
  appendV070Event(state, {
    type: 'battle_aftermath_controlled_effect_choice_options',
    actor: playerId,
    visibility: playerId,
    payload: {
      sourceInstanceIds: candidates.map(
        effect => effect.sourceInstanceId,
      ),
      optionalSourceInstanceIds: candidates
        .filter(effect =>
          battleAftermathControlledEffectIsOptional(state, effect)
        )
        .map(effect => effect.sourceInstanceId),
      destinationTargetOptions: candidates
        .filter(effect => effect.kind === 'destination')
        .map(effect => ({
          sourceInstanceId: effect.sourceInstanceId,
          targetInstanceIds: battleAftermathDestinationChoiceCandidates(
            state,
            effect.sourceInstanceId,
          ),
        })),
      guiltByAssociationTargetOptions: candidates
        .filter(effect => effect.kind === 'guilt_by_association')
        .map(effect => ({
          sourceInstanceId: effect.sourceInstanceId,
          targetInstanceIds: v070GuiltByAssociationTargetInstanceIds(
            state,
            effect.owner,
            effect.sourceInstanceId,
          ),
        })),
      redemptionTargetOptions: candidates
        .filter(effect => effect.kind === 'redemption')
        .map(effect => ({
          sourceInstanceId: effect.sourceInstanceId,
          targetInstanceIds: v070RedemptionTargetInstanceIds(
            state,
            effect.owner,
            effect.sourceInstanceId,
          ),
        })),
      plenipotentiaryTargetOptions: candidates
        .filter(effect => effect.kind === 'plenipotentiary')
        .map(effect => {
          const plenipotentiary = v070PlenipotentiaryAftermathEffects(state)
            .find(candidate =>
              candidate.owner === effect.owner
              && candidate.sourceInstanceId === effect.sourceInstanceId
            );
          return {
            sourceInstanceId: effect.sourceInstanceId,
            proposalId: plenipotentiary?.proposalId ?? null,
            targetInstanceIds: plenipotentiary
              ? v070PlenipotentiaryAftermathTargetInstanceIds(
                  state,
                  plenipotentiary,
                )
              : [],
            replaceAssetInstanceIds:
              plenipotentiary?.proposalId === 'rebuilding-pact'
                ? replaceableV070AssetInstanceIds(state, effect.owner)
                : [],
          };
        }),
      assetReplacementOptions: candidates
        .filter(effect => effect.kind === 'asset')
        .map(effect => ({
          sourceInstanceId: effect.sourceInstanceId,
          replaceAssetInstanceIds:
            v070ResistanceBattleBankReplacementInstanceIds(
              state,
              effect.owner,
            ),
        })),
    },
  });
}

function advanceBattleAftermathControlledEffects(
  state: V070GameState,
  immediateWinner: PlayerId | null,
): boolean {
  const runtime = requireRuntime(state);
  pruneIneligibleBattleAftermathControlledEffects(state);

  if (runtime.pendingBattleAftermathControlledEffectChoice) return true;

  let nextPlayer =
    runtime.battleAftermathControlledEffectNextPlayer
    ?? nextBattleAftermathControlledEffectPlayer(state, null);

  while (nextPlayer) {
    runtime.battleAftermathControlledEffectNextPlayer = nextPlayer;
    const candidates = remainingBattleAftermathControlledEffects(state)
      .filter(effect => effect.owner === nextPlayer);

    if (candidates.length > 1
      || (candidates.length === 1
        && battleAftermathControlledEffectNeedsChoice(
          state,
          candidates[0],
        ))) {
      openBattleAftermathControlledEffectChoice(
        state,
        nextPlayer,
        candidates,
        immediateWinner,
      );
      return true;
    }

    if (candidates.length === 1) {
      applyBattleAftermathControlledEffect(
        state,
        candidates[0],
        immediateWinner,
        undefined,
      );
      if (runtime.pendingRetributionResponse) return true;
      if (pendingV070FinancierAftermathChoice(state)) {
        runtime.battleAftermathControlledEffectNextPlayer =
          nextBattleAftermathControlledEffectPlayer(state, nextPlayer);
        return true;
      }
    }

    nextPlayer =
      nextBattleAftermathControlledEffectPlayer(state, nextPlayer);
  }

  runtime.battleAftermathControlledEffectNextPlayer = null;
  return false;
}

function resolveBattleAftermathControlledEffectChoice(
  state: V070GameState,
  playerId: PlayerId,
  sourceInstanceId: string,
  targetInstanceId?: string,
  replaceAssetInstanceId?: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  const pending = runtime.pendingBattleAftermathControlledEffectChoice;
  if (!pending || pending.playerId !== playerId) {
    throw new V070GameActionError(
      'No shared-timing Aftermath card-effect choice is pending for that player.',
    );
  }
  if (!pending.candidateSourceInstanceIds.includes(sourceInstanceId)) {
    throw new V070GameActionError(
      'That card is not an eligible shared-timing Aftermath effect.',
    );
  }

  const effect = remainingBattleAftermathControlledEffects(state)
    .find(candidate =>
      candidate.owner === playerId
      && candidate.sourceInstanceId === sourceInstanceId
    );
  if (!effect) {
    throw new V070GameActionError(
      'That shared-timing Aftermath effect is no longer available.',
    );
  }

  const immediateWinner = pending.immediateWinner;
  runtime.pendingBattleAftermathControlledEffectChoice = null;
  applyBattleAftermathControlledEffect(
    state,
    effect,
    immediateWinner,
    targetInstanceId,
    replaceAssetInstanceId,
  );
  if (runtime.pendingRetributionResponse) return;
  if (pendingV070FinancierAftermathChoice(state)) {
    runtime.battleAftermathControlledEffectNextPlayer =
      nextBattleAftermathControlledEffectPlayer(state, playerId);
    return;
  }
  runtime.battleAftermathControlledEffectNextPlayer =
    nextBattleAftermathControlledEffectPlayer(state, playerId);
  completeAftermathInternal(state, immediateWinner);
}

function passBattleAftermathControlledEffectChoice(
  state: V070GameState,
  playerId: PlayerId,
  sourceInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  const pending = runtime.pendingBattleAftermathControlledEffectChoice;
  if (!pending
    || pending.playerId !== playerId
    || !pending.candidateSourceInstanceIds.includes(sourceInstanceId)) {
    throw new V070GameActionError(
      'That optional shared-timing Aftermath effect is not pending.',
    );
  }

  const effect = remainingBattleAftermathControlledEffects(state)
    .find(candidate =>
      candidate.owner === playerId
      && candidate.sourceInstanceId === sourceInstanceId
    );
  if (!effect || !battleAftermathControlledEffectIsOptional(state, effect)) {
    throw new V070GameActionError(
      'That shared-timing Aftermath effect is not optional.',
    );
  }

  if (effect.kind === 'overlay') {
    runtime.battleCardAftermathOverlayPlacements =
      runtime.battleCardAftermathOverlayPlacements.filter(
        placement =>
          placement.owner !== playerId
          || placement.sourceInstanceId !== sourceInstanceId,
      );
  }
  if (effect.kind === 'destination') {
    runtime.battleCardAftermathDestinationChoices =
      runtime.battleCardAftermathDestinationChoices.filter(
        choice =>
          choice.owner !== playerId
          || choice.sourceInstanceId !== sourceInstanceId,
      );
  }
  if (effect.kind === 'financier') {
    declineV070FinancierAftermathEffect(
      state,
      playerId,
      sourceInstanceId,
    );
  }
  if (effect.kind === 'war_crimes') {
    declineV070WarCrimesAftermathEffect(
      state,
      playerId,
      sourceInstanceId,
    );
  }
  if (effect.kind === 'plenipotentiary') {
    declineV070PlenipotentiaryAftermathEffect(
      state,
      playerId,
      sourceInstanceId,
    );
  }

  const immediateWinner = pending.immediateWinner;
  runtime.pendingBattleAftermathControlledEffectChoice = null;
  appendV070Event(state, {
    type: 'battle_aftermath_controlled_effect_declined',
    actor: playerId,
    visibility: 'public',
    payload: {
      sourceInstanceId,
      sourceCardId: state.cardInstances[sourceInstanceId]?.cardId ?? null,
    },
  });
  runtime.battleAftermathControlledEffectNextPlayer =
    nextBattleAftermathControlledEffectPlayer(state, playerId);
  completeAftermathInternal(state, immediateWinner);
}

type V070PostClearEffectResolution = {
  targetInstanceId?: string;
  handInstanceId?: string;
  graveyardInstanceId?: string;
  targetInstanceIds?: readonly string[];
};

function otherGambitsInGraveyard(
  state: V070GameState,
  effect: V070BattleCardPostClearAftermathEffect,
): string[] {
  if (v070MonasteryBlocksGraveyardExit(state)) return [];
  const participant = requireRuntime(state).participants[effect.owner];
  return [
    ...(participant.gambit ? [participant.gambit] : []),
    ...participant.additionalGambits,
  ]
    .map(commitment => commitment.instanceId)
    .filter(instanceId =>
      instanceId !== effect.sourceInstanceId
      && state.players[effect.owner].zones.graveyard.includes(instanceId)
    );
}

function necromancyGraveyardCandidates(
  state: V070GameState,
  owner: PlayerId,
): string[] {
  if (v070MonasteryBlocksGraveyardExit(state)) return [];
  return state.players[owner].zones.graveyard.filter(instanceId =>
    state.cardInstances[instanceId]?.cardId !== V070_NECROMANCY_ID
  );
}

function battlePostClearEffectAvailable(
  state: V070GameState,
  effect: V070BattleCardPostClearAftermathEffect,
): boolean {
  if (effect.sourceCardId === V070_GRAVE_WARD_ID) {
    return otherGambitsInGraveyard(state, effect).length > 0;
  }
  if (effect.sourceCardId === V070_SOUL_FOR_SOUL_ID) {
    return otherGambitsInGraveyard(state, effect).length > 0
      && state.players[effect.owner].zones.hand.length > 0;
  }
  if (effect.sourceCardId === V070_NECROMANCY_ID) {
    return true;
  }
  return false;
}

function pruneUnavailableBattlePostClearEffects(
  state: V070GameState,
): void {
  const runtime = requireRuntime(state);
  const retained: V070BattleCardPostClearAftermathEffect[] = [];
  for (const effect of runtime.battleCardPostClearAftermathEffects) {
    if (battlePostClearEffectAvailable(state, effect)) {
      retained.push(effect);
      continue;
    }
    appendV070Event(state, {
      type: 'battle_post_clear_aftermath_effect_unavailable',
      actor: effect.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: effect.sourceInstanceId,
        sourceCardId: effect.sourceCardId,
        reason: 'no_valid_option',
      },
    });
  }
  runtime.battleCardPostClearAftermathEffects = retained;
}

function remainingBattlePostClearEffects(
  state: V070GameState,
): V070BattleCardPostClearAftermathEffect[] {
  return requireRuntime(state).battleCardPostClearAftermathEffects;
}

function nextBattlePostClearEffectPlayer(
  state: V070GameState,
  previousPlayer: PlayerId | null,
): PlayerId | null {
  const battle = requireBattle(state);
  const effects = remainingBattlePostClearEffects(state);
  const hasEffect = (playerId: PlayerId) =>
    effects.some(effect => effect.owner === playerId);

  if (previousPlayer === null) {
    if (hasEffect(battle.attacker)) return battle.attacker;
    if (hasEffect(battle.defender)) return battle.defender;
    return null;
  }

  const other =
    previousPlayer === battle.attacker
      ? battle.defender
      : battle.attacker;
  if (hasEffect(other)) return other;
  if (hasEffect(previousPlayer)) return previousPlayer;
  return null;
}

function battlePostClearEffectNeedsChoice(
  state: V070GameState,
  effect: V070BattleCardPostClearAftermathEffect,
): boolean {
  if (effect.sourceCardId === V070_GRAVE_WARD_ID) {
    return otherGambitsInGraveyard(state, effect).length > 1;
  }
  if (effect.sourceCardId === V070_SOUL_FOR_SOUL_ID) {
    return true;
  }
  if (effect.sourceCardId === V070_NECROMANCY_ID) {
    return necromancyGraveyardCandidates(state, effect.owner).length > 0;
  }
  return false;
}

function postClearEffectPrivateOptions(
  state: V070GameState,
  effect: V070BattleCardPostClearAftermathEffect,
): Record<string, unknown> {
  if (effect.sourceCardId === V070_GRAVE_WARD_ID) {
    return {
      sourceInstanceId: effect.sourceInstanceId,
      sourceCardId: effect.sourceCardId,
      targetInstanceIds: otherGambitsInGraveyard(state, effect),
    };
  }
  if (effect.sourceCardId === V070_SOUL_FOR_SOUL_ID) {
    return {
      sourceInstanceId: effect.sourceInstanceId,
      sourceCardId: effect.sourceCardId,
      optional: true,
      handInstanceIds: [...state.players[effect.owner].zones.hand],
      graveyardInstanceIds: otherGambitsInGraveyard(state, effect),
    };
  }
  return {
    sourceInstanceId: effect.sourceInstanceId,
    sourceCardId: effect.sourceCardId,
    targetInstanceIds: necromancyGraveyardCandidates(
      state,
      effect.owner,
    ),
    minTargets: 0,
    maxTargets: 3,
  };
}

function openBattlePostClearAftermathChoice(
  state: V070GameState,
  playerId: PlayerId,
  effects: V070BattleCardPostClearAftermathEffect[],
): void {
  const runtime = requireRuntime(state);
  runtime.pendingBattlePostClearAftermathChoice = {
    playerId,
    candidateSourceInstanceIds: effects.map(
      effect => effect.sourceInstanceId,
    ),
  };
  appendV070Event(state, {
    type: 'battle_post_clear_aftermath_choice_pending',
    actor: playerId,
    visibility: 'public',
    payload: {
      playerId,
      candidateCount: effects.length,
    },
  });
  appendV070Event(state, {
    type: 'battle_post_clear_aftermath_choice_options',
    actor: playerId,
    visibility: playerId,
    payload: {
      effects: effects.map(effect =>
        postClearEffectPrivateOptions(state, effect)
      ),
    },
  });
}

function takeBattlePostClearEffect(
  state: V070GameState,
  effect: V070BattleCardPostClearAftermathEffect,
): void {
  const runtime = requireRuntime(state);
  const index = runtime.battleCardPostClearAftermathEffects.findIndex(
    candidate =>
      candidate.owner === effect.owner
      && candidate.sourceInstanceId === effect.sourceInstanceId,
  );
  if (index < 0) {
    throw new V070GameActionError(
      'That post-clear Aftermath effect is no longer pending.',
    );
  }
  runtime.battleCardPostClearAftermathEffects.splice(index, 1);
}

function applyBattlePostClearAftermathEffect(
  state: V070GameState,
  effect: V070BattleCardPostClearAftermathEffect,
  resolution: V070PostClearEffectResolution,
): void {
  takeBattlePostClearEffect(state, effect);
  const player = state.players[effect.owner];

  if (effect.sourceCardId === V070_GRAVE_WARD_ID) {
    const candidates = otherGambitsInGraveyard(state, effect);
    const target = resolution.targetInstanceId;
    if (!target || !candidates.includes(target)) {
      throw new V070GameActionError(
        'Grave Ward must choose one other Gambit you set in this battle that is still in your Graveyard.',
      );
    }
    assertV070GraveyardExitAllowed(state, 'Grave Ward');
    player.zones.graveyard.splice(
      player.zones.graveyard.indexOf(target),
      1,
    );
    player.zones.discardPile.push(target);
    appendV070Event(state, {
      type: 'grave_ward_gambit_recovered',
      actor: effect.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: effect.sourceInstanceId,
        targetInstanceId: target,
        targetCardId: state.cardInstances[target]?.cardId ?? null,
      },
    });
  } else if (effect.sourceCardId === V070_SOUL_FOR_SOUL_ID) {
    const graveyardCandidates = otherGambitsInGraveyard(state, effect);
    const handInstanceId = resolution.handInstanceId;
    const graveyardInstanceId = resolution.graveyardInstanceId;
    if (!handInstanceId
      || !player.zones.hand.includes(handInstanceId)) {
      throw new V070GameActionError(
        'Soul for Soul must choose one card currently in your Hand.',
      );
    }
    if (!graveyardInstanceId
      || !graveyardCandidates.includes(graveyardInstanceId)) {
      throw new V070GameActionError(
        'Soul for Soul must choose one other Gambit you set in this battle that is still in your Graveyard.',
      );
    }

    assertV070GraveyardExitAllowed(state, 'Soul for Soul');
    player.zones.hand.splice(
      player.zones.hand.indexOf(handInstanceId),
      1,
    );
    player.zones.graveyard.splice(
      player.zones.graveyard.indexOf(graveyardInstanceId),
      1,
    );
    player.zones.graveyard.push(handInstanceId);
    player.zones.hand.push(graveyardInstanceId);

    appendV070Event(state, {
      type: 'hand_graveyard_cards_exchanged',
      actor: effect.owner,
      visibility: 'public',
      payload: {
        purpose: 'Soul for Soul battle effect',
        sourceInstanceId: effect.sourceInstanceId,
        handToGraveyardInstanceId: handInstanceId,
        handToGraveyardCardId:
          state.cardInstances[handInstanceId]?.cardId ?? null,
        graveyardToHandInstanceId: graveyardInstanceId,
        graveyardToHandCardId:
          state.cardInstances[graveyardInstanceId]?.cardId ?? null,
      },
    });
    recordV070MysticQualifyingHandSacrifice(
      state,
      effect.owner,
      'Soul for Soul',
    );
  } else if (effect.sourceCardId === V070_NECROMANCY_ID) {
    const targets = [...(resolution.targetInstanceIds ?? [])];
    if (new Set(targets).size !== targets.length || targets.length > 3) {
      throw new V070GameActionError(
        'Necromancy may choose up to three different Graveyard cards.',
      );
    }
    const candidates = necromancyGraveyardCandidates(
      state,
      effect.owner,
    );
    if (targets.some(instanceId => !candidates.includes(instanceId))) {
      throw new V070GameActionError(
        'Necromancy may choose only non-Necromancy cards currently in your Graveyard.',
      );
    }
    if (targets.length > 0) {
      assertV070GraveyardExitAllowed(state, 'Necromancy');
    }

    const handToGraveyard = player.zones.hand.splice(0);
    player.zones.graveyard.push(...handToGraveyard);
    for (const instanceId of targets) {
      const index = player.zones.graveyard.indexOf(instanceId);
      if (index < 0) {
        throw new V070GameActionError(
          'A chosen Necromancy card is no longer in your Graveyard.',
        );
      }
      player.zones.graveyard.splice(index, 1);
      player.zones.hand.push(instanceId);
    }

    appendV070Event(state, {
      type: 'necromancy_reclaim_resolved',
      actor: effect.owner,
      visibility: 'public',
      payload: {
        purpose: 'Necromancy battle effect',
        sourceInstanceId: effect.sourceInstanceId,
        handToGraveyard: handToGraveyard.map(instanceId => ({
          instanceId,
          cardId: state.cardInstances[instanceId]?.cardId ?? null,
        })),
        reclaimed: targets.map(instanceId => ({
          instanceId,
          cardId: state.cardInstances[instanceId]?.cardId ?? null,
        })),
      },
    });
    if (handToGraveyard.length > 0) {
      recordV070MysticQualifyingHandSacrifice(
        state,
        effect.owner,
        'Necromancy',
      );
    }
  } else {
    throw new V070GameActionError(
      'Unknown post-clear Mystics battle effect.',
    );
  }

  appendV070Event(state, {
    type: 'battle_post_clear_aftermath_effect_resolved',
    actor: effect.owner,
    visibility: 'public',
    payload: {
      sourceInstanceId: effect.sourceInstanceId,
      sourceCardId: effect.sourceCardId,
    },
  });
  recordV070MysticBattleEffectApplied(
    state,
    effect.owner,
    effect.sourceInstanceId,
  );
}

function automaticBattlePostClearResolution(
  state: V070GameState,
  effect: V070BattleCardPostClearAftermathEffect,
): V070PostClearEffectResolution {
  if (effect.sourceCardId === V070_GRAVE_WARD_ID) {
    const [targetInstanceId] = otherGambitsInGraveyard(state, effect);
    return { targetInstanceId };
  }
  if (effect.sourceCardId === V070_NECROMANCY_ID) {
    return { targetInstanceIds: [] };
  }
  throw new V070GameActionError(
    'That post-clear Aftermath effect requires a player choice.',
  );
}

function advanceBattlePostClearAftermathEffects(
  state: V070GameState,
): boolean {
  const runtime = requireRuntime(state);
  if (!runtime.aftermathCardsCleared) return false;

  pruneUnavailableBattlePostClearEffects(state);
  if (runtime.pendingBattlePostClearAftermathChoice) return true;
  if (v070MysticInvocationPendingPlayers(state).length > 0) return true;

  let nextPlayer =
    runtime.battlePostClearAftermathNextPlayer
    ?? nextBattlePostClearEffectPlayer(state, null);

  while (nextPlayer) {
    runtime.battlePostClearAftermathNextPlayer = nextPlayer;
    const effects = remainingBattlePostClearEffects(state)
      .filter(effect => effect.owner === nextPlayer);

    if (effects.length > 1
      || (effects.length === 1
        && battlePostClearEffectNeedsChoice(state, effects[0]))) {
      openBattlePostClearAftermathChoice(
        state,
        nextPlayer,
        effects,
      );
      return true;
    }

    if (effects.length === 1) {
      applyBattlePostClearAftermathEffect(
        state,
        effects[0],
        automaticBattlePostClearResolution(state, effects[0]),
      );
      if (v070MysticInvocationPendingPlayers(state).length > 0) {
        return true;
      }
    }

    pruneUnavailableBattlePostClearEffects(state);
    nextPlayer =
      nextBattlePostClearEffectPlayer(state, nextPlayer);
  }

  runtime.battlePostClearAftermathNextPlayer = null;
  return false;
}

function resolveBattlePostClearAftermathEffectChoice(
  state: V070GameState,
  playerId: PlayerId,
  sourceInstanceId: string,
  resolution: V070PostClearEffectResolution,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  if (!runtime.aftermathCardsCleared) {
    throw new V070GameActionError(
      'Post-clear Aftermath effects resolve only after battle cards are cleared.',
    );
  }

  const pending = runtime.pendingBattlePostClearAftermathChoice;
  if (!pending
    || pending.playerId !== playerId
    || !pending.candidateSourceInstanceIds.includes(sourceInstanceId)) {
    throw new V070GameActionError(
      'That post-clear Aftermath effect is not pending for this player.',
    );
  }

  const effect = remainingBattlePostClearEffects(state).find(
    candidate =>
      candidate.owner === playerId
      && candidate.sourceInstanceId === sourceInstanceId,
  );
  if (!effect) {
    throw new V070GameActionError(
      'That post-clear Aftermath effect is no longer available.',
    );
  }

  runtime.pendingBattlePostClearAftermathChoice = null;
  applyBattlePostClearAftermathEffect(
    state,
    effect,
    resolution,
  );
  runtime.battlePostClearAftermathNextPlayer =
    nextBattlePostClearEffectPlayer(state, playerId);
  completeAftermathInternal(state, null);
}

function passBattlePostClearAftermathEffectChoice(
  state: V070GameState,
  playerId: PlayerId,
  sourceInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  const pending = runtime.pendingBattlePostClearAftermathChoice;
  if (!pending
    || pending.playerId !== playerId
    || !pending.candidateSourceInstanceIds.includes(sourceInstanceId)) {
    throw new V070GameActionError(
      'That optional post-clear Aftermath effect is not pending.',
    );
  }

  const effect = remainingBattlePostClearEffects(state).find(
    candidate =>
      candidate.owner === playerId
      && candidate.sourceInstanceId === sourceInstanceId,
  );
  if (!effect || effect.sourceCardId !== V070_SOUL_FOR_SOUL_ID) {
    throw new V070GameActionError(
      'Only Soul for Soul may be declined at this post-clear timing.',
    );
  }

  takeBattlePostClearEffect(state, effect);
  runtime.pendingBattlePostClearAftermathChoice = null;
  appendV070Event(state, {
    type: 'battle_post_clear_aftermath_effect_declined',
    actor: playerId,
    visibility: 'public',
    payload: {
      sourceInstanceId,
      sourceCardId: effect.sourceCardId,
    },
  });
  runtime.battlePostClearAftermathNextPlayer =
    nextBattlePostClearEffectPlayer(state, playerId);
  completeAftermathInternal(state, null);
}

function openBattleAftermathHandDiscard(
  state: V070GameState,
): boolean {
  const runtime = requireRuntime(state);
  if (!runtime.aftermathCardsCleared) return false;

  const pending = runtime.battleCardAftermathHandDiscardRequirements[0];
  if (!pending) return false;

  const hand = state.players[pending.owner].zones.hand;
  if (hand.length === 0) {
    throw new V070GameActionError(
      'A required Aftermath hand discard has no eligible card.',
    );
  }

  if (!pending.prompted) {
    pending.prompted = true;
    appendV070Event(state, {
      type: 'battle_card_aftermath_hand_discard_pending',
      actor: pending.owner,
      visibility: 'public',
      payload: {
        sourceInstanceId: pending.sourceInstanceId,
        sourceCardId: pending.sourceCardId,
        candidateCount: hand.length,
      },
    });
    appendV070Event(state, {
      type: 'battle_card_aftermath_hand_discard_options',
      actor: pending.owner,
      visibility: pending.owner,
      payload: {
        sourceInstanceId: pending.sourceInstanceId,
        sourceCardId: pending.sourceCardId,
        candidateInstanceIds: [...hand],
      },
    });
  }

  return true;
}

function resolveBattleAftermathHandDiscard(
  state: V070GameState,
  playerId: PlayerId,
  cardInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  if (!runtime.aftermathCardsCleared) {
    throw new V070GameActionError(
      'Aftermath hand discards resolve only after battle-card cleanup.',
    );
  }

  const pending = runtime.battleCardAftermathHandDiscardRequirements[0];
  if (!pending || pending.owner !== playerId) {
    throw new V070GameActionError(
      'No Aftermath hand discard is pending for that player.',
    );
  }

  const hand = state.players[playerId].zones.hand;
  const index = hand.indexOf(cardInstanceId);
  if (index < 0) {
    throw new V070GameActionError(
      'The Aftermath discard must choose a card currently in your Hand.',
    );
  }

  hand.splice(index, 1);
  state.players[playerId].zones.discardPile.push(cardInstanceId);
  runtime.battleCardAftermathHandDiscardRequirements.shift();

  appendV070Event(state, {
    type: 'battle_card_aftermath_hand_card_discarded',
    actor: playerId,
    visibility: 'public',
    payload: {
      sourceInstanceId: pending.sourceInstanceId,
      sourceCardId: pending.sourceCardId,
      cardInstanceId,
      cardId: state.cardInstances[cardInstanceId]?.cardId ?? null,
    },
  });

  completeAftermathInternal(state, null);
}

function passRetributionControlledEffect(
  state: V070GameState,
  playerId: PlayerId,
  assetInstanceId: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  const pending = runtime.pendingBattleAftermathControlledEffectChoice;
  if (!pending
    || pending.playerId !== playerId
    || !pending.candidateSourceInstanceIds.includes(assetInstanceId)
    || state.cardInstances[assetInstanceId]?.cardId !== 'inquisition-retribution'
  ) {
    throw new V070GameActionError(
      'That Retribution is not an eligible shared-timing Aftermath effect.',
    );
  }

  const stillBanked = state.players[playerId].zones.assetBank.includes(
    assetInstanceId,
  );
  if (stillBanked
    && !v070RetributionEligibleInstanceIds(state, playerId)
      .includes(assetInstanceId)) {
    throw new V070GameActionError(
      'That Retribution is no longer eligible to be declined.',
    );
  }

  const immediateWinner = pending.immediateWinner;
  runtime.pendingBattleAftermathControlledEffectChoice = null;
  markV070RetributionProcessed(
    state,
    playerId,
    assetInstanceId,
    stillBanked ? 'declined' : 'negated',
  );
  runtime.battleAftermathControlledEffectNextPlayer = stillBanked
    ? playerId
    : nextBattleAftermathControlledEffectPlayer(state, playerId);
  completeAftermathInternal(state, immediateWinner);
}

function resolveRetributionResponseInAftermath(
  state: V070GameState,
  playerId: PlayerId,
  choice: 'asset' | 'conviction',
  assetInstanceId?: string,
): void {
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  const pending = runtime.pendingRetributionResponse;
  if (!pending) {
    throw new V070GameActionError('No Retribution response is pending.');
  }
  const owner = pending.owner;
  const immediateWinner = resolveV070RetributionResponse(
    state,
    playerId,
    choice,
    assetInstanceId,
  );
  runtime.battleAftermathControlledEffectNextPlayer =
    nextBattleAftermathControlledEffectPlayer(state, owner);
  completeAftermathInternal(state, immediateWinner);
}

function placeAftermathCard(
  state: V070GameState,
  playerId: PlayerId,
  instanceId: string,
  destination: 'discard' | 'graveyard' | 'hand' | 'draw_top',
  graveyarded: string[],
): void {
  // Give Chase's printed battle text sends the card to its Graveyard
  // following the Aftermath whether or not the optional Advance is taken.
  if (destination === 'discard'
    && state.cardInstances[instanceId]?.cardId === 'military-give-chase') {
    destination = 'graveyard';
  }
  if (state.overlays.some(overlay => overlay.instanceId === instanceId)
    || state.board.some(
      territory => territory.territoryInstanceId === instanceId,
    )
    || state.players[playerId].zones.assetBank.includes(instanceId)) {
    return;
  }
  if (destination === 'graveyard') {
    state.players[playerId].zones.graveyard.push(instanceId);
    graveyarded.push(instanceId);
    return;
  }
  if (destination === 'hand') {
    state.players[playerId].zones.hand.push(instanceId);
    return;
  }
  if (destination === 'draw_top') {
    state.players[playerId].zones.drawPile.unshift(instanceId);
    return;
  }
  state.players[playerId].zones.discardPile.push(instanceId);
}

function completeAftermath(state: V070GameState, playerId: PlayerId): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  requireRuntimeStage(runtime, 'aftermath');
  if (v070PoliticalCapitalPending(state)) {
    throw new V070GameActionError('Resolve Senator Political Capital before completing the Aftermath.');
  }
  if (v070ProposalChoicePending(state)) {
    throw new V070GameActionError('Resolve the pending Proposal choice before completing the Aftermath.');
  }
  if (playerId !== battle.attacker) {
    throw new V070GameActionError('The attacker advances the shared Aftermath procedure.');
  }

  if (runtime.routWindowOpen) {
    runtime.routWindowOpen = false;
    finalizeCompletedAftermath(state);
    return;
  }

  completeAftermathInternal(state, null);
}

function completeAftermathInternal(
  state: V070GameState,
  immediateWinner: PlayerId | null,
): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);

  if (immediateWinner && !runtime.pendingGameVictory) {
    runtime.pendingGameVictory = {
      winner: immediateWinner,
      route: 'last_stand',
    };
  }

  if (!runtime.aftermathPositionsSynchronized) {
    state.players.A.position = battle.positions.A;
    state.players.B.position = battle.positions.B;
    syncBoardOccupants(state);
    runtime.aftermathPositionsSynchronized = true;
  }

  if (!runtime.aftermathCardsCleared) {
    if (openAccursedWagerAftermathChoice(state, immediateWinner)) return;
    if (openPoisonousGasAftermathChoice(state, immediateWinner)) return;
    if (openTerritoryAftermathChoice(state, immediateWinner)) return;

    if (advanceBattleAftermathControlledEffects(
      state,
      immediateWinner,
    )) return;

    const graveyardedDuringAftermath: Record<PlayerId, string[]> = {
      A: [],
      B: [],
    };

    for (const playerId of ['A', 'B'] as const) {
      const participant = runtime.participants[playerId];
      if (participant.gambit) {
        const instanceId = participant.gambit.instanceId;
        placeAftermathCard(
          state,
          playerId,
          instanceId,
          territoryAftermathDestination(runtime, playerId, instanceId, 'graveyard'),
          graveyardedDuringAftermath[playerId],
        );
      }
      for (const additional of participant.additionalGambits) {
        const instanceId = additional.instanceId;
        placeAftermathCard(
          state,
          playerId,
          instanceId,
          territoryAftermathDestination(runtime, playerId, instanceId, 'graveyard'),
          graveyardedDuringAftermath[playerId],
        );
      }
      if (participant.tactic) {
        const instanceId = participant.tactic.instanceId;
        const condemned = v070CondemnationAppliesToPlayerTactic(state, playerId);
        const warCrimes =
          v070WarCrimesForcesTacticGraveyard(state, playerId);
        placeAftermathCard(
          state,
          playerId,
          instanceId,
          territoryAftermathDestination(
            runtime,
            playerId,
            instanceId,
            poisonousGasAftermathDestination(
              state,
              playerId,
              instanceId,
              'tactic',
              condemned || warCrimes ? 'graveyard' : 'discard',
            ),
          ),
          graveyardedDuringAftermath[playerId],
        );
        if (condemned) {
          appendV070Event(state, {
            type: 'condemnation_applied',
            actor: otherPlayer(playerId),
            visibility: 'public',
            payload: {
              tacticOwner: playerId,
              instanceId,
              cardId: state.cardInstances[instanceId]?.cardId,
            },
          });
        }
      }
      for (const additionalTactic of participant.additionalTactics) {
        const instanceId = additionalTactic.instanceId;
        const condemned = v070CondemnationAppliesToPlayerTactic(state, playerId);
        const warCrimes =
          v070WarCrimesForcesTacticGraveyard(state, playerId);
        placeAftermathCard(
          state,
          playerId,
          instanceId,
          territoryAftermathDestination(
            runtime,
            playerId,
            instanceId,
            poisonousGasAftermathDestination(
              state,
              playerId,
              instanceId,
              'tactic',
              condemned || warCrimes ? 'graveyard' : 'discard',
            ),
          ),
          graveyardedDuringAftermath[playerId],
        );
        if (condemned) {
          appendV070Event(state, {
            type: 'condemnation_applied',
            actor: otherPlayer(playerId),
            visibility: 'public',
            payload: {
              tacticOwner: playerId,
              instanceId,
              cardId: state.cardInstances[instanceId]?.cardId,
            },
          });
        }
      }
      for (const instanceId of participant.reserve) {
        placeAftermathCard(
          state,
          playerId,
          instanceId,
          territoryAftermathDestination(
            runtime,
            playerId,
            instanceId,
            poisonousGasAftermathDestination(state, playerId, instanceId, 'reserve', 'discard'),
          ),
          graveyardedDuringAftermath[playerId],
        );
      }
    }

    for (const playerId of ['A', 'B'] as const) {
      applyV070NormalAftermathConviction(
        state,
        playerId,
        graveyardedDuringAftermath[otherPlayer(playerId)],
      );
    }

    resolveV070OverlayAfterBattle(
      state,
      battle.contestedPosition,
      runtime.activeOverlayAtOnset,
    );
    runtime.aftermathCardsCleared = true;
  }

  if (openBattleAftermathHandDiscard(state)) return;
  if (v070MysticInvocationPendingPlayers(state).length > 0) return;
  if (advanceBattlePostClearAftermathEffects(state)) return;
  if (v070MysticInvocationPendingPlayers(state).length > 0) return;

  if (runtime.pendingGameVictory) {
    finalizeCompletedAftermath(state);
    return;
  }

  const finalJudgmentPlayer =
    v070GrandInquisitorFinalJudgmentAvailable(state);
  if (finalJudgmentPlayer) {
    runtime.finalJudgmentWindowOpen = true;
    appendV070Event(state, {
      type: 'inquisition_leader_window_opened',
      actor: finalJudgmentPlayer,
      visibility: 'public',
      payload: {
        ability: 'Final Judgment',
        timing: 'after_battle_cards_cleared',
      },
    });
    return;
  }

  const relentlessPursuitPlayer =
    v070WitchHunterRelentlessPursuitAvailable(state);
  if (relentlessPursuitPlayer) {
    runtime.relentlessPursuitWindowOpen = true;
    appendV070Event(state, {
      type: 'inquisition_leader_window_opened',
      actor: relentlessPursuitPlayer,
      visibility: 'public',
      payload: {
        ability: 'Relentless Pursuit',
        timing: 'after_battle_cards_cleared',
      },
    });
    return;
  }

  // The accepted candidate rule only takes over when a live Countercharge or
  // Give Chase battle/Asset grant is present. Ordinary Rout-only battles keep
  // their established end-of-Aftermath path.
  const followUps = v073CollectFollowUpGrants(state);
  if (followUps.some(grant => grant.kind !== 'general-rout')) {
    state.v073FollowUpQueue = v073CreateFollowUpQueue(followUps);
    appendV070Event(state, {
      type: 'follow_up_movement_window_opened',
      visibility: 'public',
      payload: { candidates: followUps.map(grant => ({
        kind: grant.kind, owner: grant.owner, key: grant.key,
        optional: grant.optional,
      })) },
    });
    finalizeCompletedAftermath(state);
    return;
  }

  if (v070GeneralRoutAvailableAtEndOfAftermath(state)) {
    runtime.routWindowOpen = true;
    appendV070Event(state, {
      type: 'military_order_window_opened',
      actor: battle.attacker,
      visibility: 'public',
      payload: { order: 'Rout', timing: 'end_of_aftermath' },
    });
    return;
  }

  finalizeCompletedAftermath(state);
}

function useGrandInquisitorFinalJudgmentAtEndOfAftermath(
  state: V070GameState,
  playerId: PlayerId,
  printedCost: V070PurgePrintedCost,
  options: {
    discardMode?: 'top' | 'combined';
    targetInstanceIds?: readonly string[];
    assetInstanceId?: string;
  },
): void {
  const runtime = requireRuntime(state);
  if (!runtime.finalJudgmentWindowOpen
    || v070GrandInquisitorFinalJudgmentAvailable(state) !== playerId) {
    throw new V070GameActionError(
      'Final Judgment is not pending for that player.',
    );
  }

  const result = useV070GrandInquisitorFinalJudgment(
    state,
    playerId,
    printedCost,
    options,
  );
  runtime.finalJudgmentWindowOpen = false;
  if (!result.pendingChoice) {
    completeAftermathInternal(state, null);
  }
}

function passGrandInquisitorFinalJudgment(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const runtime = requireRuntime(state);
  if (!runtime.finalJudgmentWindowOpen
    || v070GrandInquisitorFinalJudgmentAvailable(state) !== playerId) {
    throw new V070GameActionError(
      'Final Judgment is not pending for that player.',
    );
  }

  runtime.finalJudgmentWindowOpen = false;
  appendV070Event(state, {
    type: 'inquisition_leader_window_declined',
    actor: playerId,
    visibility: 'public',
    payload: { ability: 'Final Judgment' },
  });
  finalizeCompletedAftermath(state);
}

function resolveFinalJudgmentPurgeHandChoice(
  state: V070GameState,
  playerId: PlayerId,
  targetInstanceId: string,
): void {
  const pending = state.pendingPurgeChoice;
  if (!pending || pending.source !== 'final_judgment') {
    throw new V070GameActionError(
      'No Final Judgment Purge choice is pending.',
    );
  }
  resolveV070PurgeHandChoice(state, playerId, targetInstanceId);
  completeAftermathInternal(state, null);
}

function useWitchHunterRelentlessPursuitAtEndOfAftermath(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const runtime = requireRuntime(state);
  if (!runtime.relentlessPursuitWindowOpen
    || v070WitchHunterRelentlessPursuitAvailable(state) !== playerId) {
    throw new V070GameActionError(
      'Relentless Pursuit is not pending for that player.',
    );
  }

  useV070WitchHunterRelentlessPursuit(state, playerId);
  runtime.relentlessPursuitWindowOpen = false;
  finalizeAftermathForRelentlessPursuit(state, playerId);
}

function passWitchHunterRelentlessPursuit(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const runtime = requireRuntime(state);
  if (!runtime.relentlessPursuitWindowOpen
    || v070WitchHunterRelentlessPursuitAvailable(state) !== playerId) {
    throw new V070GameActionError(
      'Relentless Pursuit is not pending for that player.',
    );
  }

  runtime.relentlessPursuitWindowOpen = false;
  appendV070Event(state, {
    type: 'inquisition_leader_window_declined',
    actor: playerId,
    visibility: 'public',
    payload: { ability: 'Relentless Pursuit' },
  });
  finalizeCompletedAftermath(state);
}

function finalizeAftermathForRelentlessPursuit(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const runtime = requireRuntime(state);

  appendV070Event(state, {
    type: 'battle_aftermath_complete',
    visibility: 'public',
    payload: {
      positions: {
        A: state.players.A.position,
        B: state.players.B.position,
      },
    },
  });
  resolveV070MateriaPrimaAfterAftermath(state);

  state.battle = null;
  state.battleRuntime = null;
  delete state.v073GiveChaseBattleRestriction;

  let turnState = state.turnState;
  if (!turnState) {
    throw new Error(
      'Relentless Pursuit requires the defeated attacker to have an active turn.',
    );
  }
  while (turnState.phase !== 'cleanup') {
    turnState = advanceV070TurnPhase(turnState);
  }
  state.turnState = turnState;

  appendV070Event(state, {
    type: 'turn_ended_by_relentless_pursuit',
    actor: playerId,
    visibility: 'public',
    payload: {
      defeatedAttackerId:
        state.pendingRelentlessPursuit?.defeatedAttackerId,
      nextPhase: 'cleanup',
    },
  });
}

function useGeneralRoutAtEndOfAftermath(
  state: V070GameState,
  playerId: PlayerId,
): void {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  useV070GeneralRout(state, playerId);
  runtime.routWindowOpen = false;

  appendV070Event(state, {
    type: 'battle_aftermath_complete',
    visibility: 'public',
    payload: {
      positions: {
        A: state.players.A.position,
        B: state.players.B.position,
      },
    },
  });
  resolveV070MateriaPrimaAfterAftermath(state);

  state.battle = null;
  state.battleRuntime = null;
  delete state.v073GiveChaseBattleRestriction;

  appendV070Event(state, {
    type: 'military_rout_movement_started',
    actor: playerId,
    visibility: 'public',
    payload: {
      from: state.players[playerId].position,
      contestedPosition: battle.contestedPosition,
    },
  });
}

function finalizeCompletedAftermath(state: V070GameState): void {
  const runtime = requireRuntime(state);
  const pendingGameVictory = runtime.pendingGameVictory;

  appendV070Event(state, {
    type: 'battle_aftermath_complete',
    visibility: 'public',
    payload: {
      positions: {
        A: state.players.A.position,
        B: state.players.B.position,
      },
    },
  });
  resolveV070MateriaPrimaAfterAftermath(state);

  state.battle = null;
  state.battleRuntime = null;
  delete state.v073GiveChaseBattleRestriction;

  if (pendingGameVictory) {
    state.stage = 'ended';
    state.winner = pendingGameVictory.winner;
    state.turnState = null;
    appendV070Event(state, {
      type: 'game_won',
      actor: pendingGameVictory.winner,
      visibility: 'public',
      payload: { route: pendingGameVictory.route },
    });
    return;
  }

  if (!state.turnState) {
    throw new Error(
      'A completed battle requires an active turn boundary.',
    );
  }
  if (state.pendingSanctionChoices.length > 0) return;

  if (state.pendingRelentlessPursuit
    && state.activePlayer === state.pendingRelentlessPursuit.playerId
    && state.turnState.phase === 'capture'
    && !state.turnState.movementSequenceOpen) {
    completeV070RelentlessPursuitTransition(
      state,
      state.pendingRelentlessPursuit.playerId,
    );
    return;
  }

  if (state.turnState.phase === 'movement') {
    state.turnState = advanceV070TurnPhase(state.turnState);
    appendV070Event(state, {
      type: 'turn_phase',
      actor: state.activePlayer ?? undefined,
      visibility: 'public',
      payload: {
        turnNumber: state.turnNumber,
        phase: state.turnState.phase,
      },
    });
  }
}

function normalNextGambitPlayer(
  state: V070GameState,
): PlayerId | null {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  if (runtime.participants[battle.attacker].gambit === undefined) {
    return battle.attacker;
  }
  if (runtime.participants[battle.defender].gambit === undefined) {
    return battle.defender;
  }
  return null;
}

function tacticChoicesComplete(
  runtime: V070BattleRuntime,
  playerId: PlayerId,
): boolean {
  const participant = runtime.participants[playerId];
  return participant.tacticChoicesMade >= participant.tacticLimit;
}

function nextTacticChoicePlayer(
  state: V070GameState,
): PlayerId | null {
  const battle = requireBattle(state);
  const runtime = requireRuntime(state);
  const order = runtime.tacticOrderOverride;

  if (order) {
    if (order.nextPlayer === order.firstPlayer
      && tacticChoicesComplete(runtime, order.firstPlayer)) {
      order.nextPlayer = order.secondPlayer;
    }
    if (order.nextPlayer === order.secondPlayer
      && tacticChoicesComplete(runtime, order.secondPlayer)) {
      order.nextPlayer = null;
    }
    return order.nextPlayer;
  }

  if (!tacticChoicesComplete(runtime, battle.attacker)) {
    return battle.attacker;
  }
  if (!tacticChoicesComplete(runtime, battle.defender)) {
    return battle.defender;
  }
  return null;
}

function bothBattleChoicesMade(
  runtime: V070BattleRuntime,
  role: 'gambit' | 'tactic',
): boolean {
  if (role === 'tactic') {
    return (['A', 'B'] as const).every(playerId => {
      const participant = runtime.participants[playerId];
      return participant.tacticChoicesMade >= participant.tacticLimit;
    });
  }
  return runtime.participants.A.gambit !== undefined
    && runtime.participants.B.gambit !== undefined;
}

function bothBattleTotalsReady(runtime: V070BattleRuntime): boolean {
  return runtime.participants.A.battleTotal !== null
    && runtime.participants.B.battleTotal !== null;
}

function requireBattleTotal(runtime: V070BattleRuntime, playerId: PlayerId): number {
  const value = runtime.participants[playerId].battleTotal;
  if (value === null) throw new V070GameActionError(`${playerId} has no battle total yet.`);
  return value;
}

function commitment(
  instanceId: string,
  owner: PlayerId,
  role: 'gambit' | 'tactic',
  sourceZone: 'hand' | 'reserve',
): V070BattleCardCommitment {
  return {
    instanceId,
    owner,
    role,
    sourceZone,
    faceUp: false,
  };
}

function requireCardInstance(state: V070GameState, instanceId: string) {
  const instance = state.cardInstances[instanceId];
  if (!instance) throw new V070GameActionError(`Unknown card instance ${instanceId}.`);
  return instance;
}

function requireBattle(state: V070GameState) {
  if (!state.battle) throw new V070GameActionError('There is no active battle.');
  return state.battle;
}

function requireRuntime(state: V070GameState) {
  if (!state.battleRuntime) throw new V070GameActionError('There is no active battle runtime.');
  return state.battleRuntime;
}

function requireRuntimeStage(
  runtime: V070BattleRuntime,
  stage: V070BattleRuntime['stage'],
): void {
  if (runtime.stage === 'halted') {
    throw new V070GameActionError('Battle execution is halted on an unsupported current card effect.');
  }
  if (runtime.stage !== stage) {
    throw new V070GameActionError(`Expected battle stage ${stage}, received ${runtime.stage}.`);
  }
}

function syncBoardOccupants(state: V070GameState): void {
  for (const territory of state.board) territory.occupant = null;

  for (const playerId of ['A', 'B'] as const) {
    const position = state.players[playerId].position;
    if (position === null) continue;
    const territory = state.board.find(candidate => candidate.position === position);
    if (territory) territory.occupant = playerId;
  }
}

function otherPlayer(playerId: PlayerId): PlayerId {
  return playerId === 'A' ? 'B' : 'A';
}

function assertDie(value: number): void {
  if (!Number.isInteger(value) || value < 1 || value > 6) {
    throw new V070GameActionError('Battle dice must be unmodified d6 results before applicable battle modifiers.');
  }
}
