# Watch → Try → Play: first encounter

**Status: internal, version-locked visual animatic.** This is a production-development
surface, not a new public game mode, rules authority, tutorial release, or
replacement for the existing Start Playing page. The video is a silent draft with
caption cues and a proposed voice-over script. It depicts selected, ordinary
v0.7.2 procedures, not all the rules of the game.

## Objective

Show rather than explain. A viewer should understand why advancing, committing a
Gambit, drawing a Reserve, choosing a Tactic, winning a battle, and holding
ground are interesting before being asked to read more rules. The same encounter
should later become the Try tutorial, in which the player makes the choices.

This belongs to the choice-first self-serve workflow tracked in
[#358](https://github.com/tymonius/Gauntlet/issues/358). A Military mirror encounter
is an instructional example, not an assigned first-game faction. The initial
encounter does not override the newcomer's chosen faction or Leader.

## Storyboard

The exact cue durations, text and proposed narration live in `scenario.json`.
At approximately two minutes, this is the **first-battle gameplay walkthrough**,
not the final complete how-to-play video. A shorter excitement-first trailer
and faction-specific chapters can reuse its assets and visual language later.

| Time | Visual and learning purpose |
|---|---|
| 0:00–0:08 | Lead with Gauntlet's existing art and the promise of a tactical duel. |
| 0:08–0:17 | Show two Leaders, six actual Territories, and the shared victory objective. |
| 0:17–0:34 | Cut to a later turn; draw Supplies and bank it as an Action. |
| 0:34–0:42 | Advance into the opponent; both tokens occupy the contested position. |
| 0:42–0:53 | Commit a Gambit from Hand, attacker first, then defender. |
| 0:53–1:04 | Keep Hands separate; draw private Reserves, then reveal Gambits. |
| 1:04–1:16 | Choose a Tactic from Reserve, attacker first, then defender; reveal. |
| 1:16–1:28 | Roll and apply both card modifiers; show the exact battle totals. |
| 1:28–1:39 | Resolve retreat, Command gain, occupation and normal card destinations. |
| 1:39–1:51 | Opponent could counterattack, but Holds; next Capture advances the General's Front Line. |
| 1:51–1:58 | Move toward Try. The public CTA remains a concept until the tutorial is released. |

The camera is an instructional schematic: horizontal battlefield, upright
external Territory labels, color-coded control and Leader portraits as tokens.
Both sides are Military; different player colors are presentation only. Card
close-ups use real repository artwork and selected instruction excerpts, not
official printable face layouts. The production refinement should use official
rendered faces with close-up callouts (or a clearly identified detail view) and
universal backs. Do not claim the preview exports production card faces.

## Scenario contract

- Authority: `packages/game-data/current-game.json`, currently v0.7.2. The visual
  script does not add or change a rule.
- General / Forward Doctrine versus Commandant / Holdfast; both use the actual
  30-card, 60-value starter packages and all three of their own Territories.
- The first scene shows legal starting positions; the main encounter jumps to a
  later-turn situation (General at index 2; Commandant at index 3, 0-based).
  No exhaustive prior-action replay is claimed. Both start the encounter with
  zero Command. The scenario stacks the depicted draws and fixes the example's
  die outcomes. That is a teaching demonstration, not the normal shuffle or roll
  procedure. Training Grounds is on the defender's side; it permits the defender
  to replace the Reserve, and the defender declines, rather than disabling
  the printed Territory effect.
- Draw Supplies, bank it; Advance to Training Grounds. No Terms or other Onset
  effects change this encounter. General sets Rallying Cry, then Commandant sets
  Rallying Cry. Each draws three Reserve cards, then both Gambits are revealed.
  General chooses Forced March, Commandant chooses Fealty; both are revealed.
  No Advantage or Disadvantage applies here and no Orders are used.
- Dice are 4 and 3; both sides have two +1 modifiers. The General wins 6–5.
  Commandant retreats to High Ground. The General stays at Training Grounds in
  Occupation; the default Military Command gain applies. Each Gambit is cleared
  to its owner's Graveyard, each Tactic and remaining Reserve to its owner's
  Discard Pile. His banked Supplies remains in play. Neither player exceeds the
  Hand limit in this illustrated turn; no unused Action carries forward.
- Commandant takes an ordinary intervening turn (Draw, no Action, Hold, Cleanup);
  that turn is visually abbreviated. The General is on the next opposing
  Territory during his next Capture step; the Front Line advances by one.

The validator asserts the specific scenario facts, card identities and starter
copy counts, relevant authority rules, Territory effects, modifiers, results,
and asset paths. It does not execute or certify a full game using the digital
reducer. Any version change requires explicit re-review.

## Run and render

From a checked-out repository:

```sh
node tools/onboarding-video/validate.mjs
# Preview the canvas in a local browser:
python3 -m http.server 8000 --bind 127.0.0.1
# Open http://127.0.0.1:8000/tools/onboarding-video/

# Render frames or MP4 (existing repo Playwright dependency, installed browser
# and FFmpeg required):
node tools/onboarding-video/render.mjs --stills
node tools/onboarding-video/render.mjs --fps=24
```

`CHROMIUM_PATH` and `FFMPEG_PATH` may point to local binaries. The optional
native renderer provides a second offline route using `@napi-rs/canvas` if
installed locally; it is not added to repository dependencies:

```sh
node tools/onboarding-video/render-native.mjs --stills
node tools/onboarding-video/render-native.mjs --fps=24
```

Both consume the same deterministic `renderer-core.mjs` (time → frame), scene
data and original images. The default output goes under the already-ignored
`media/generated/onboarding-video/`. Use `--out=/path/to/preview.mp4` to choose
another local destination. Never commit the rendered video or duplicate source
art; later publication should be a deliberate release action.

## Opus / Claude Code refinement brief

Checkout this branch and first read this document, the scenario, the canonical
gameplay source and the Player's Guide. Review the draft from a newcomer's point
of view. Then refine the animation into a polished tabletop gameplay video.

- Keep the current scenario mechanics, data source and instructional order; flag
  any supposed rules conflict for human review. Do not improvise missing game
  mechanics or modify canonical gameplay.
- Preserve the actual Gauntlet identity and original art. Integrate the existing
  production card-face renderer or its generated current v0.7.2 outputs rather
  than redesigning the cards; use clearly legible close-ups for the active
  effect only. Keep the art/deck/territory identities exact.
- Focus camera movement and visual staging on the current choice. Reduce
  persistent labels and text, use animated transitions between the battlefield
  and the battle tableau, animate the actual card reveals and destinations,
  and make the token retreat followed by Territory rotation an unmistakable
  visual distinction. Prefer physical-card materiality and a restrained,
  cinematic treatment to a succession of explanatory slides.
- Prepare clean voice-over and separate sound/music stems only after storyboard
  review. Do not use paid APIs without Tymon's approval. Design the video to
  remain understandable without audio via optional captions.
- Reuse a deterministic, seekable composition for the future Try interaction;
  data and presentation must remain independent of the transport and of an
  unfinished general game engine. Do not publish a public route or CTA early.
- Render the revised result, inspect all scene boundaries and the entire
  timeline, and run the scenario validator and repository checks before
  proposing publication. Keep changes on a reviewable branch; no automatic
  merge or release.

## Before public use

1. Review the learning experience with people who have never played Gauntlet.
2. Refine the voiceover, capture the full-resolution rendered faces and improve
   scene flow. Record exact timestamps and deliver a caption file.
3. Create the interactive Try version with actual learner choices and faithful
   branches (including losing, passing or choosing a different Tactic).
4. Check the public Start Playing flow, fix the older game-night intro's stale
   opening/capture/victory instructions, and share validated instructional
   content between the routes. Keep the full rulebooks as reference rather than
   a precondition for playing.
5. Enable the CTA and publish the video together with the Try path, never before.
