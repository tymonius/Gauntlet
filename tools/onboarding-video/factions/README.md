# The Six Factions (onboarding film 2)

A 2:26 film introducing the six factions, each with its two Leaders, the thing it does that no other faction does, and how it wins. It uses the introduction's tabletop, renderer and orchestra (`../intro/src`), and adds the factions' released components.

**Status: final cut, not published.** Script and draft 1 are approved by Tymon. Narration: ElevenLabs voice "Reis" (`ch9yoH0NqbT5hzyzYO1f`), model `eleven_v4`, opening tag `[measured, serious]`, recorded 2027-01-02 on a paid Starter plan (about 2,490 credits). One take, with the Financiers paragraph and the lines `int4` and `mys3` recorded again, because the take had short bursts of a buzzing tone. `cut_read.py` now stops on that fault (`src/check_buzz.py`). The picture is timed from the first take of `int4` and `mys3`, so `script.json` keeps their original lengths; the new reads are 4.31 and 3.80 s. To change only the sound, run `score.py` and then `../intro/resound.sh WORK factions`. Recordings are kept out of the repository.

## Build

`WORK` is a directory outside the repository, prepared as for the introduction (`../intro/setup.sh`).

```bash
python3 ../intro/src/fetch_release.py WORK/cache all            # every faction component, SHA-256 checked
python3 ../intro/src/prepare_textures.py REPO WORK/cache WORK/tex
python3 src/prepare_textures.py REPO WORK/cache WORK/tex        # also accepts cards | terr | comp | prop, to run in parallel
python3 src/symbols.py REPO WORK/tex                            # faction symbols as masks
python3 src/cut_read.py TAKE.wav WORK/tts WORK/vo               # cuts one take into lines, checks every word, times the film
node validate.mjs --mod=WORK/cache/Mod.json
./render-all.sh WORK                                            # SIZE=960 SAMPLES=4 NAME=draft for a quick draft
python3 src/score.py VSCO WORK/vo WORK/audio WORK/cuts.txt
python3 ../intro/src/captions.py captions .
./assemble.sh WORK full
```

`script.json` is the master timeline. Cuts, movements, music and effects are all placed from the narration lines, so a new recording re-times the whole film without editing any shot.

## Choices worth knowing

- Cards, trackers, Deeds, Rites, Proposals and token colours are the official v0.7.2 release assets, at the released table's positions. Nothing is redrawn.
- The five factions with a second way to win lift into the light in the opening; the Military does not, because it has none.
- Six of the nine Proposals and three of the six Rites are shown, as the rules require.
- The Capital Ledger is shown unwritten, as released. The Treasury shot raises the Capital *Limit*, which is what Treasury cards do.
- A Special Operation and the Ritual are shown succeeding. The steps between (satisfying a Mission, paying a Rite's cost) are left to the rules.
