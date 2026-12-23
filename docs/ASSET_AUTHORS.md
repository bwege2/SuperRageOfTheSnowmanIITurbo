# Who made which asset

The plan was: Claude Fable 5.2 makes every asset, Claude Opus 5.5 does code, fighting system, balancing and texts.
On 20 December 2026 at 07:20 the Fable limit for the week was used up. Since then Opus 5.5 makes the missing assets.
This file lists **everything that does not come from Fable**, so that it can be redone later if wanted.

## Not from Fable (made by Opus 5.5)

| Asset | Files | State |
|---|---|---|
| Seven stages (yard, market, shop, training, factory, summit, basement) | `src/assets/stages/<id>.ts`, `src/assets/stages/kit.ts` (the toolbox `common-b.ts` is from Fable, with small additions) | done |
| Sounds: whooshes, snow, movement, system, parts, comedy, bosses, crowd, menu | `tools/audio/sfx/blocks/*.js` except `hits.js`, `tools/audio/sfx/lib/{kit2,voice,throat}.js`, `tools/audio/sfx/check.js`, `public/audio/sfx/` | done |
| Voices and announcer | `tools/audio/sfx/blocks/{voices,announcer}.js`, no files in the game | taken out on 20 Dec, they sounded bad |
| Music, 13 places: **generated with Suno**, prompts by Opus 5.5, chosen by the human | `docs/SUNO_PROMPTS.md`, `docs/SUNO_PROMPTS_2.md`, `tools/audio/music.mjs`, `public/audio/music/` (not in the repository) | all 13 there |
| Six boss models with their twelve weapons | `src/assets/bosses/` | done |
| Animation clips of the bosses (plain swings are borrowed from Fable's weapon clips) | `src/assets/anim/bosses.clips.ts` | done |
| Ten finishing films (Rage level 3) with their props | `src/render/cine/scripts/*.ts`, `src/render/cine/props.ts` | done |
| Cover picture and screenshots (posed or taken in the running game, nothing painted over) | `src/dev/poster.ts`, `tools/pagepics.mjs`, `docs/page/` | done |
| Win pose no. 5 (lounging, head on one hand) | `win.5` in `src/assets/anim/universal.clips.ts`, everything else in that file is from Fable | done |
| Splat against the wall (like a star, face to the camera) | `wallsplat` in `src/assets/anim/states.clips.ts`, everything else in that file is from Fable | done |
| Flames around an angry snowman, torn picture of the glitch jokes, direction of the muzzle flash | `rage_aura` and `ex_aura` in `src/assets/vfx/loops.ts`, `glitch` in `src/render/pipeline.ts`, `muzzle` and `rocket_boost` in `src/assets/vfx/recipes.ts` | done |
| Press photo of every knock-out, coloured difficulty with snowballs | `src/ui/screens/perk.ts`, `src/ui/fightMode.ts`, `src/ui/level.ts`, `src/ui/skin/skin.css` | done |
| Layout of all screens, combo school, loading snowball | `src/ui/base.css`, `index.html` | done |
| Small corrections in Fable's files | `src/ui/skin/skin.css` (shop tabs, arrow and row of the presents), `src/assets/snow/face.ts` (bushy eyebrows), `src/assets/costumes.ts` and `src/assets/snowman.ts` (opened up for the boss bodies), `src/assets/costumes.ts` and `src/assets/vfx/atlas.ts` (labels use the fonts of the game), `src/assets/vfx/index.ts` and `words.ts` (words can be cleared, are measured, use two lines if they are long and survive camera cuts), `tools/audio/sfx/blocks/hits.js` (perfect parry quieter) | done |

## Changed by Opus 5.5

- `src/assets/hats.ts`, traffic cone: the two white stripes were planned but invisible, the model had no corners there.
- `src/dev/promo*.ts`, `tools/promo.mjs`: the two promotional films (cut, staging, texts), made from the game itself. The one about
  pylon is in `docs/film/pylon.mp4` (smaller copy, song "Look at My Pylon" generated with Suno).

## From Fable 5.2

Snowman body, faces, scarf (`src/assets/snowman.ts`, `src/assets/snow/`), costumes of the ten opponents, hats, all weapons,
heads, lower bodies and backpacks (`src/assets/parts/`), projectiles, all animation clips of the normal fighters
(`src/assets/anim/`), visual effects and comic words (`src/assets/vfx/`), logo, icons and interface skin (`src/ui/skin/`),
the stage toolbox (`src/assets/stages/common-b.ts`), the sound toolbox (`tools/audio/sfx/lib/`, render, encode, analyse) and
the 25 impact sounds (`tools/audio/sfx/blocks/hits.js`).

## Part 2 (Super Rage of the Snowman II Turbo), made by Opus 5.5

| Asset | Files | State |
|---|---|---|
| Select screen with its joke (17 snowmen in other hats, the glass breaks), cards for every fighter | `src/ui/screens/select.ts`, `src/game/roster.ts`, end of `src/ui/skin/skin.css` | done |
| Portraits of all fighters, taken from the real models in front of a green wall | `src/dev/portraits.ts`, `tools/portraits.mjs`, `public/portraits/*.webp` | done |
| "Super", "II", "Turbo" stamped on the logo | `src/ui/screens/menu.ts`, end of `src/ui/skin/skin.css` | done |
| Thawing floors and snow on props (`setThaw`: slush, puddles, grass, mud), weather (sleet, drizzle, Föhn) | `src/assets/stages/thaw.ts` | done |
| Stage "Suburbia in March": the front yard three months later, grey snow, Christmas lights next to Easter eggs, a leaf blower, trees nobody collects | `src/assets/stages/suburb.ts` | done |
| Stage "Ski Resort, Snow Not Included": one white strip on a green mountain, snow cannons, an empty chairlift, cows, après-ski hut, the price board | `src/assets/stages/ski.ts` | done |
| Stage "The Last Glacier": the ice tongue with markers for 1990, 2010 and today, fleece blankets, seracs, selfie platform, melt water, a piece of the edge that breaks off on a knock-out | `src/assets/stages/glacier.ts` | done |
| Stage "Easter Bonfire": village square at night, a bonfire of old Christmas trees with flames and sparks, timber-framed houses, Easter fountain, bunny fan club, fire brigade, grill hut | `src/assets/stages/easter.ts` | done |
| Props of the playable roster: Form 27B paper plane (Bernd), one-star review, the manager (Karen), the rug (Harry), ring light, fan snowmen (frostine), protest banner, sit-in buddies (Klaus), report flag (Steve), hollow chocolate bomb (Harald) | `src/assets/rosterprops.ts` | done |
| System widgets of the roster in the fight HUD (lunch, manager, price chart, followers, glue, tilt, season; muted, no nose, stuck) and the system line of the move list | `src/ui/kitHud.ts`, `src/ui/screens/moves.ts`, end of `src/ui/skin/skin.css` | done |
| Roster systems in the fight scene: glue pool under glued fighters, gold foil around Harald, the stolen nose turning on the floor, the lag flicker of Steve, the rug that is pulled away | `src/render/fightScene.ts` (`kitPoses`, `hazards`), `src/assets/rosterprops.ts` | done |
| Buttons on the screen for phones and tablets (snowball stick with a face, comic WHACK, parry and Modern buttons, pause, back), the "turn me sideways" hint with the turning phone, the C/M/S tags of the control schemes | `src/ui/touch.ts`, `src/ui/schemeUi.ts`, end of `src/ui/skin/skin.css` | done |
| Projectiles of the trip north: the party hit as a glowing eighth note (après-ski entertainer), two scoops on a waffle cone with sprinkles (ice-cream man) | `src/assets/tripprops.ts` | done |
| Thermometer of the thaw in the fight HUD (bulb, tube with the marks of powder, slush and grass, level name, weather chip with the wind arrow) | `src/ui/thawHud.ts`, `src/ui/thaw.css` | done |
| The thaw of the simulation on the floor: grass patches as fresh lawn with crocuses and a muddy rim, the lane stays slush, the warm spot of the sun hole; Föhn gust lines and bigger flakes for weather in a fight | `src/assets/stages/thaw.ts` (`THAW_SIM`, `Weather`) | done |
| Kinds of snow on the floor (powder with glitter, packing snow as a heap of snowballs, glossy blue artificial snow, yellow snow), the sun shaft, the snow mound over a buried fighter, bursts and comic words of the thaw (YUCK, PACKED!, AVALANCHE!) | `src/render/climate.ts` | done |
| Critical Mass: the bowling animation (`u.rage2`) and the rolling, growing snowball | `src/assets/anim/universal.clips.ts`, `src/render/fightScene.ts` | done |
| Costumes of the trip north: caretaker Gerd (work coat, flat cap, leaking road-salt sack, key ring), Après Andi (neon ski suit, goggles, ski pass, throbbing speaker), ice-cream man Kalle (white jacket, striped apron, paper hat, cool box, spare cones), glacier tourist Gabi (red jacket, bucket hat, camera, bum bag, map), landlord Heinz (checked shirt, beer-garden apron, towel, patio heater with a flickering flame) | `src/assets/costumes2.ts` | done |
| The map of the trip north (thawing land, mountains, places with little drawings, routes as flight path, railway or footprints, plane, train and walking snowman, tear-off calendar, CO₂ thermometer, travel cards) and the screens around it (who travels, event cards with drawings, rival dialogue, win quote, continue, spring, ending) | `src/ui/screens/map.ts`, `src/ui/screens/tripScreens.ts`, `src/ui/trip.css` | done |
| Stage "Indoor Ski Hall, Desert Edition": artificial snow under a sloped ceiling with lamps, AC units that roar and puff on hits, fabric ducts that swell, a glass wall onto the desert (dunes, blazing sun, car park of very large cars with running engines, palms, nodding oil pumps, a diesel power station), the Waddle Academy ski school with plastic penguins on a moving magic carpet, LED boards for inside and outside temperature and the running electricity bill, a door that lets sand in | `src/assets/stages/skihall.ts` | done |
| Stage "Frozen Goods Distribution Centre": high racks of pallets of invented frozen brands (Peas of Mind, Fishy Fingers, Pizza Perhaps, Brrrgers, Cold Shoulder, Meltdown, Chill Pills, Nuggets of Wisdom, Spinach Surprise), a conveyor in two halves with shock-froster tunnels and scanner arches that beep on hits, a forklift going up and down the aisle, the loading dock door with a sliver of warm light, a blast freezer behind a strip curtain, the board of the days without an accident that falls back to 0 on a knock-out, when a pallet also tips over | `src/assets/stages/depot.ts` | done |
| Weather in a fight, second pass: sleet as fast diagonal streaks with a darker rim, ice pellets in the air and pellets that bounce twice on the floor; Föhn gust lines that sway and race across, dry grass at the back of the floor that bends with the wind | `src/assets/stages/thaw.ts` (`Weather`), `src/render/climate.ts` | done |
| Seracs of "The Last Glacier" as faceted ice: uneven prisms with slanted tops, deep blue faces with light edges, cracks with chipped highlights | `src/assets/stages/glacier.ts` | done |
| Replays on the screen: the blinking REPLAY tag with the VAR line and the playback buttons, the shelf of replays, the VAR verdict with its stamp | `src/ui/replay.ts`, `src/ui/m7.css` | done |
| Rank badges (six hexagons drawn in SVG: slush puddle, powder flake, fresh-snow flake, firn grains, glacier tongue, permafrost crystal with a crown), the rank card after a match, the PROMOTED / DEMOTED stamps | `src/ui/ranks.ts`, `src/ui/m7.css` | done |
| The online lobby as an Easter market (striped awning, bunting with eggs and flags, price board) and the arcade cabinet of part 1 "Rage of the Snowman, 1991" (marquee, CRT screen with scanlines, joystick, buttons, coin slot); its attract mode is drawn on a canvas in the look of the 1991 promo film: title with fire letters, a demo fight of two pixel snowmen, the high scores of the day, a credit screen | `src/ui/market.ts`, `src/ui/m7.css` | done |
| The cold open "Previously, on Rage of the Snowman": the VHS recap look (scan lines, tape noise, rolling band, REC dot and camcorder date), the tear-off calendar from 24 December to 1 March with flying pages, the RAGE rubber stamp; March props: a crocus that pushes through the snow and opens, a grey patch of old snow, a drop of melt water that runs down the face; the drooping carrot. The DEMO sticker and the blinking invitation of the attract mode | `src/ui/previously.ts`, `src/ui/previously.css`, `src/ui/attract.css` | done |
| Patch notes (2.0.0 SUPER, 2.0.1 II, 2.0.2 TURBO, known issues) and the season pass that contains spring (tiers 1 to 100, price in coal, the real calendar as progress), the "Remastered" sticker | `src/ui/screens/extras.ts`, `.xt-*` and `.seq-rm` in `src/ui/skin/skin.css` | done |
| The weather report instead of a commentator: the strip at the bottom of the fight with its forecast lines | `src/ui/weather.ts`, `.wx*` in `src/ui/skin/skin.css` | done |
| Pictures of the itch.io page of part 2: the posed cover in Suburbia in March, five screenshots of the running game | `src/dev/poster.ts` (`cover2`), `tools/pagepics2.mjs`, `docs/page/` | done |
| Drawn backdrops of the trip north. Six event places: a lay-by shop at dusk with coal sacks, a green offset sunburst with the one tree, an ice-cream parlour with "Snowman, from March", a heatwave with a bursting thermometer and a melted snowman, the road north with its signs, a lost-property office with a carrot in a jar. Eight ending scenes, one per traveller and colour: the burnt-out bonfire at 3 a.m., Bernd's office with the stamped plan and chest freezer, Karen's suburb with one star and the goodwill letter, Harry's coal chart and ticker, frostine's ring light and sold-out jars, Klaus's glue and banners at the cold bonfire, Steve's gaming chair and stream, Harald's bonfire and his out-of-office note | `src/ui/screens/tripArt.ts`, `.tev-bg`, `.tend-bg` and `.ta-*` in `src/ui/trip.css` | done |
| Trophies of part 2: 18 medals with two pages on the trophy wall (the trip north, the first winter), and six new stickers in the icon set (regional train, rail replacement bus, VHS tape, coin, crocus, leaf) | `src/game/achievements.ts`, `src/ui/medals.ts`, `src/ui/medals.css`, `src/ui/skin/icons.ts` | done |
| Sounds of part 2, synthesised like all others: three spring birds that are a little too happy (cold open), the whirr of a rewinding VHS tape and its clack, clunk and spin-up into PLAY, a coin of 1991 that rattles down the chute of the cabinet into the box | `tools/audio/sfx/blocks/sequel.js` → `public/audio/sfx/{bird,tape_rewind,tape_play,coin_drop}*.mp3` | done |
| Backdrop of the rival dialogue on the rail replacement bus: a yellow-and-white "SEV" stop on a pole in a concrete block, a timetable of "approx." times with "or so" in red, the yellow bus driving away down the road in drizzle; and the own snowman of the ending, photographed at the end of the trip with the parts he really wears | `src/ui/screens/tripArt.ts` (`STOP_ART`), `src/ui/ownPortrait.ts` | done |
| Trailer of part 2, a parody of sequel trailers (about 60 s and a 30 s cut): a VHS "Previously…" with the sun knocked out, title cards ("THIS MARCH", "ONE SNOWMAN", "THIRTY DAYS", "NO SNOW", "THE FLOOR IS MELTING"), a montage of the new content from the real game, quote cards with laurels for fictional characters of the game, the logo with its stickers and a RAGE stamp; every cut sits on a beat of one BPM constant, the song is not chosen yet and the film not rendered | `src/dev/promo-sequel.ts` | script done |
