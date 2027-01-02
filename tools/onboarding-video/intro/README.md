# Gauntlet introduction

**Status: internal, for review. Not published, not approved for release.** Supersedes
`../overview.json` / `../render-overview.mjs`, which remain as the animatic it was developed from.
Length 1:41.5, 1920×1080, 24 fps. Written against rules version v0.7.2.

The film is a 3D tabletop scene rendered from the released v0.7.2 TTS layout and card faces. Each frame is a
pure function of time, so any moment can be re-rendered alone or reused for the Try lesson.

| File | Purpose |
|---|---|
| `script.json` | Narration text, start times and durations. **The master timeline.** |
| `src/shots.js` | Camera, lighting and choreography for each shot |
| `src/stage.js` | Posing, lighting, camera and dice helpers, shared with `../factions` |
| `src/world.js` | Table, cards, tokens, dice, title card |
| `src/engine.js` | Renderer: lens blur, soft shadows, motion blur, grade |
| `src/prepare_textures.py` | Released faces → render textures |
| `src/score.py`, `src/captions.py` | Music and effects as notes and cues; captions |
| `src/orchestra.py` | Instruments, effect sounds and final mix, shared with `../factions` |
| `src/narrate.py` | Offline stand-in voice, used only when `work/vo` has no recorded lines |
| `captions/` | SRT and WebVTT |
| `SCRIPT.md` | Readable script with picture notes |
| `validate.mjs` | Checks the script and every depicted component against `current-game.json` |

## Build

```sh
tools/onboarding-video/intro/setup.sh /path/to/work       # downloads assets, records, mixes, validates
tools/onboarding-video/intro/render-all.sh /path/to/work  # about 2 hours on 2 CPU cores with no GPU; resumable
```

No dependency is added to the game's `package.json`. The video and textures stay in the work directory and are not committed.

- **Change one shot:** edit `shots.js`, delete that shot's files from `work/scenes/` (named shot-frame), run `render-all.sh` again.
- **Change a line or the voice:** edit `script.json`, record the line (see *Another narrator*), then `score.py`,
  `captions.py`, `validate.mjs` and `render-all.sh`. The picture is reused, so this takes minutes.
  If the new line is longer or shorter, check it still fits the shot.
  A human recording can be dropped in as `work/vo/<line id>.wav`.
- **Stills:** `node render.mjs --work=DIR --stills=12,41,92`. **Fast draft:** `--w=640 --scale=1 --n=4 --fps=12 --from=0 --to=101.5 --out=draft.mp4`.
- **Different GPU/OS:** set `ANGLE=metal`, `d3d11` or `vulkan`, and `CHROME_PATH`. A real GPU is far faster.

- **New sound only:** after `score.py` and `captions.py`, run `resound.sh WORK_DIR`; the picture is not re-encoded.
- **Another narrator:** save each line as `work/vo/<line id>.wav`, put its length in `dur`, then `score.py`, `captions.py`, `resound.sh`.

## Production decisions

- **Script voice.** Plain, full sentences in the manner of the Player's Guide, using official faction names and rules terms
  ("opponent", "retreat", "capture"). `validate.mjs` fails if a faction is not called by its own name.
- **Released faces, restored detail.** Released faces are 400×560 px. Layout, text, frame and crop are untouched; inside the
  illustration window only, fine detail is added back from the original repository painting, aligned automatically
  (correlation 0.96–0.998). Nothing is redrawn.
- **Components.** Tokens are pawns in the released red and blue; the 3D Leader figures in `images/3d` are not a released
  component, so they are not used. Backs follow the release: universal on playable and Territory cards, faction on Leaders.
- **Layout.** Positions come from the released save. Digital zone outlines and labels are omitted as they are not physical.
- **Coloured edge light** on Territories is a teaching aid, not a component or a rule.
- **Scope.** Battle is shown as an impression: two Gambits, a roll, a retreat. Reserves, Tactics, Terms and card destinations
  are left for the battle lesson. The Last Stand and faction victories are not mentioned; the narration does not say that
  capture is the only way to win.
- **Delivery.** `render-all.sh` leaves a near-lossless `picture.mp4` master (about 530 MB) and encodes `Gauntlet_Introduction.mp4` from it.
- **On-screen text** is the wordmark only. Captions are a separate, switchable track.

## Depicted game

General / Forward Doctrine (South) against Ambassador / Open Channels (North), with their real starter cards and Territories.
South advances T1→T2→T3, North T6→T5→T4, one step per turn; South then enters T4. Rallying Cry +1 and a 5 beats
New Recruits +1 and a 3. North retreats to T5; South occupies T4 and captures it on a later turn. The final push abbreviates two
more won battles, each followed by the next turn's Capture, in order, one Territory per turn, ending in full control.

## Sources and licences

Art, faces, table and wordmark: this repository and its v0.7.2 release. Narration: synthetic, ElevenLabs voice "Reis" (`ch9yoH0NqbT5hzyzYO1f`), model `eleven_v4`, opening tag `[measured, serious]`. Recorded 2027-01-02 on Tymon's paid Starter plan, in one take, and cut into lines with `../factions/src/cut_read.py TAKE.wav WORK/tts WORK/vo .` (run here), which checks every word. Recordings are kept out of the repository.
Music: original, composed in `score.py` and played with VSCO 2 Community Edition samples (CC0). Effects: synthesised, plus the same CC0 percussion.
Renderer: three.js (MIT). Paid services: the ElevenLabs Starter plan, about 1,240 credits for this film.

## Open items before any release

1. Script, voice and pacing are approved by Tymon. Still to do: a test with people who have never played.
2. The film stands alone and does not refer to the lessons, so it can be released separately.
3. Re-run `validate.mjs` and re-review on any rules version change; it stops if the version differs.
4. `docs/ASSET_PROVENANCE.md` should record the narration and score if the film is published.
