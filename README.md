# Super Rage of the Snowman II Turbo

> Same game, new hats. (Not really.)

The sequel to [Rage of the Snowman](https://github.com/bwege2/RageOfTheSnowman), a comic 3D fighting game with roguelite
elements made for the [WinterGenJam 2026](https://itch.io/jam/wintergenjam2026). It is March now, the snow is melting,
and everybody the snowman beat up in part 1 wants to be playable. The plan, in German: [KONZEPT.md](KONZEPT.md).

Your body is three snowballs, and that snow is your life: every hit knocks some of it off, it lies on the floor, and
whoever dashes through it first gets it. Now the floor melts too.

## What is new in part 2

- **A real select screen.** Eighteen places, with portraits taken from the real models. The first visit has a joke about
  sequels.
- **Seven playable characters, each with a system of their own:**
  - **Bernd:** his lunch break stops the clock.
  - **Karen Coldfront:** has a manager who stands in the way.
  - **HODL Harry:** his damage follows a price chart.
  - **frostine_official:** lives on followers.
  - **Gluey Klaus:** glues himself to the floor.
  - **Salty Steve:** has tilt, a lag switch and "Report!".
  - **Harald the Easter Bunny:** steals your nose.
- **The trip north.** Thirty days until spring and a map to cross. Travel by plane, train or on foot; the CO₂ meter makes
  later fights warmer. On the way there are events (indulgence trade, ice-cream parlour, heat wave, rail replacement bus,
  and a bonus stage: a private jet to smash in 30 seconds, which lowers the CO₂ meter),
  rivals with a dialogue of their own for every traveller, and win quotes. Every traveller gets an ending, and "Here comes a
  new challenger" can interrupt at any time.
- **Thaw.**
  - The stage melts during the round, from snow to slush to grass.
  - There are five kinds of snow. Do not pick up the yellow one.
  - Critical Mass is a snowball that grows through the combo and ends as an avalanche.
  - Weather: Föhn, sleet, sun hole.
- **Six new stages:** Suburbia in March, the ski resort without snow, the indoor ski hall in the desert, the frozen-goods
  depot, the last glacier and the Easter bonfire.
- **Three control schemes:** Classic, Modern (auto combos) and Schneemann (one button). There are touch controls for
  phones and tablets.
- **Online:**
  - Replays that can be copied as text.
  - Ranks from Slush to Permafrost, and Permafrost thaws every month.
  - The lobby is an Easter market with a cabinet of part 1.
- **For new players:** one-time hint cards in the fight that show the real buttons, tips on the waiting screens and a
  Critical Mass lesson in the combo school. 18 new trophies.
- **What every sequel has:** a cold open "Previously, on Rage of the Snowman", an attract mode, and a weather report
  instead of a commentator. There are also patch notes, a season pass that contains spring, and a switch called
  Remastered that changes nothing.
- **A secret** (spoiler): a traveller who reaches the Easter bonfire without a single continue meets someone who has
  been standing by the roadside since February. Beat him and he joins the select screen.

**Film of part 1:** [docs/film/pylon.mp4](docs/film/pylon.mp4), 65 seconds about the game and about pylon, with sound.

Runs in the browser (WebGL 2) with keyboard, gamepad or touch screen. English and German.

## Start it

```sh
npm install
npm run dev      # http://127.0.0.1:5299
npm run check    # types
npm test         # rules of the fight, a few seconds, no browser needed
npm run build    # finished game in dist/
tools/pack.sh    # the same as a ZIP for itch.io in release/
```

While developing, addresses lead straight to a place in the game: `/?go=trip`, `/?go=previously`, `/?go=cpu`,
`/?go=duel&a=bernd&b=karen&stage=6&weather=sleet`, `/?go=bonus&who=karen`, `/?go=arena`, `/?go=shop`, `/?go=training`, with `&lang=de` and
`&diff=0..2`. `src/dev/jump.ts` lists all of them. `/dev/anim.html`, `/dev/bosses.html` and `/dev/vfx.html` show
animations, bosses and effects one by one.

## How it is built

| Folder | What lives there |
|---|---|
| `src/sim` | The fight itself: 60 steps per second, whole numbers for time, no drawing, no real randomness. The same input gives the same fight on every computer, so rollback, replays and balancing without a browser are possible |
| `src/sim/moves` | Every move with startup, active frames, recovery, hit boxes, cancels |
| `src/game` | Parts, presents, opponents, the computer player, the combo school, saving |
| `src/net` | Online duels: PeerJS introduces two browsers, then rollback over a direct connection |
| `src/render` | Camera, poses, light, the finishing films |
| `src/assets` | Models, animations, stages and effects, all of them written as code |
| `src/audio` | Music, voices and sounds |
| `src/ui` | Menus, shop, arena, training, tutorial |
| `tools` | Tests, balancing runs, screenshots, measuring, the generators of all sounds |

Good places to start reading: [docs/DESIGN.md](docs/DESIGN.md) (ideas and rules of the fight),
[docs/MOVES.md](docs/MOVES.md) (frame data, written by `tools/movelist.ts`) and
[docs/ASSETS.md](docs/ASSETS.md) (how things without a single downloaded file are made).

## Checked by machine

- `tools/test.ts` plays every opponent with random input, compares two runs of the same fight and loads saved states
- `tools/nettest.ts` plays through a bad connection and compares both sides
- `tools/online-mixed.mjs` lets Firefox and Chromium fight each other over the real connection
- `tools/runs.ts`, `tools/usage.ts` and `tools/duel.ts` let the computer play for the balance
- `tools/roster.ts` plays every roster character against every other one, and `tools/trips.ts` sends the computer on the trip
  north to measure how often a player of a certain level arrives before spring
- `tools/stutter.mjs` and `tools/filmperf.mjs` list every moment in which the picture stops

## Who made what

Idea, direction and test playing: [bwege2](https://github.com/bwege2), a human. Code, jokes and assets: Claude Opus 5.5 and Claude Fable 5.2 (part 1); everything new in part 2 by Claude Opus 5.5. Music: Suno. The
exact split is in [docs/ASSET_AUTHORS.md](docs/ASSET_AUTHORS.md). The conversations in which part 1 was made were
recorded with pylon (pictures, mail addresses and everything that the human's own browser showed taken out first,
`tools/clean_sessions.py`). Part 2 is not recorded.

## License

Code and assets of this project (models, animations, stages, effects, sounds, voices, texts and pictures) are under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md): use, change and share them for any noncommercial purpose, and keep the
license and its `Required Notice` with every copy.

**Not** covered by it:

- **The songs** made with Suno, lyrics included: all rights reserved. They may not be passed on outside of the game, and
  they are not in this repository as files. The only place with music is the film `docs/film/pylon.mp4`: its song "Look at
  My Pylon" has the same terms and may not be taken out of the film. Without the songs the game runs just as well, only without music.
- **Parts made by others** keep their own licenses: Three.js, PeerJS and the packages it needs, and the fonts Anton,
  Barlow Condensed and Sedgwick Ave Display (SIL Open Font License). Every finished build contains the full texts in
  `THIRD_PARTY_LICENSES.txt`.
