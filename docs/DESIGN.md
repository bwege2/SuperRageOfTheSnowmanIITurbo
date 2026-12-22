# Rage of the Snowman – game design

Winter GenJam 2026, theme **snowball**. Browser game, Three.js + TypeScript, no external requests at runtime.
Player-facing text: English by default, German as second language.

## 1. Pitch

You are an angry snowman. Your body is three snowballs, and that snow is your life. Everything else is bolted on:
chainsaw, icicle sword, frozen trout, laser eyes, an office chair for legs. Punch your way up the arena, melt, take
your coal (= money) to **Knecht Ruprecht's Tools for Destruction**, buy something worse, go again.

It is a **2.5D fighting game**: 3D characters and cinematic camera, fighting on one plane, 60 ticks per second, real
frame data. Reference for feel and pace: Street Fighter 6. Reference for tone: a drunk office Christmas party.

Pillars, in this order:

1. **Feel.** Every hit has anticipation, impact (hit-stop), follow-through. Controls never drop an input.
2. **Snow is life.** Damage visibly knocks snow off; it lies on the floor and both fighters can grab it.
3. **Stupid loadouts, serious balance.** Every part changes how you play. Nothing is a trap option.
4. **Laugh at least once per minute.** Names, item texts, intros, animations, hit sounds.
5. **One more run.** A run takes 3 to 15 minutes, every run buys something.

## 2. Humour rules (so it stays publishable on itch.io)

Politically incorrect is wanted. Targets: corporations, bosses, bureaucracy, politics in general, climate summits,
influencers, crypto, tech bros, AI slop, gamers, activists, customers, Christmas itself, ourselves. Crude is fine
(yellow snow, burps, violence against snowmen). Not used: real persons, existing brands or characters, slurs, jokes
about ethnicity, religion as such, disability, gender or sexuality, sexual content, realistic gore (snow, coal and
carrots fly, never blood).

## 3. Characters

### Body
Three snowballs: base, mid, head. Coal eyes, coal buttons, twig brows, carrot nose, twig arms. About 1.75 m tall.
Mass 100 % is a proud round snowman; at 10 % he is a small dirty rest with huge angry eyes. Hits carve dents.
Below 25 % mass: **RAGE** – eyes glow, cracks glow red-orange, steam.

### Slots and parts
Arms can take any weapon on either side: the **left arm** does the quick attacks, the **right arm** the heavy ones.

| Slot | id | Name | Idea |
|---|---|---|---|
| Arm | `twig` | Twig Arm | default, locally grown, organic, useless |
| Arm | `bat` | Home Run Stick | baseball bat, bats projectiles back, wall bounce |
| Arm | `chainsaw` | Firewood Permit | chainsaw, multi-hit, chips through guard |
| Arm | `sword` | Excalibrrr | long icicle katana, range and precision |
| Arm | `pan` | Non-Stick Argument | cast-iron frying pan, BONK, counter stance |
| Arm | `fish` | Frozen Trout | fast slaps, humiliating |
| Arm | `cane` | Candy Cane of Pain | giant hooked candy cane, pulls the enemy in |
| Arm | `tree` | O Tannenbaum | an entire decorated Christmas tree as a club, slow, huge, armoured |
| Arm | `glove` | Spring Break | boxing glove on an extending spring |
| Arm | `chicken` | Rubber Chicken | no damage, maximum disrespect, builds Rage |
| Head | `carrot` | Carrot | default, headbutt with a point |
| Head | `laser` | Laser Eyes | "LASIK, but the other way round" |
| Head | `chili` | Chili Nose | chili instead of carrot: breathes fire, melts himself a little |
| Head | `pot` | Cooking Pot | iron pot as helmet, armoured headbutt |
| Head | `gatling` | Five a Day | nose is a gatling gun that shoots baby carrots |
| Base | `ball` | Snowball | default, rolls |
| Base | `wheels` | Monster Wheels | two fat tyres, fastest dash |
| Base | `tracks` | Snow Chains | little tank tracks with snow chains, heavy, armour on dash |
| Base | `spring` | Bedspring | giant coil spring, high and double jump |
| Base | `chair` | Office Chair | ergonomic swivel chair, spin attacks |
| Base | `robovac` | Robo-Vac | stands on a robot vacuum that collects snow by itself |
| Back | `scarf` | Scarf-Copter | default, the scarf spins like a rotor: rising anti-air |
| Back | `rocket` | Rocket Pack | red toy-like rocket backpack, flying headbutt |
| Back | `tesla` | Fairy-Light Tesla | tesla coil wrapped in fairy lights, electric aura |
| Back | `fireworks` | New Year Leftovers | battery of illegal fireworks, mortar |
| Back | `sack` | Mystery Gift Sack | throws a random present |
| Back | `elf` | Elf Cannon | fires an underpaid elf who runs at the enemy |

Hats (cosmetic): `none tophat santa cone chef ushanka party beer crown halo viking propeller headset bucket duck`.

### Regular opponents (snowmen with a costume)

| id | Name | Joke and gimmick |
|---|---|---|
| `paul` | Paul, Unpaid Intern | lanyard, paper coffee cup, bags under the eyes. Barely fights back. "I get paid in experience." |
| `sloppy` | SLOPPY, AI-generated | three eyes, third arm growing from the wrong place, face slightly off, seven twig fingers. Glitches. "You're absolutely right, I should have blocked that." |
| `klaus` | Gluey Klaus, activist | hi-vis vest, hand-written sign, base glued to the floor in a puddle of glue: cannot move, zones you |
| `karen` | Karen Coldfront, customer | blonde asymmetric bob, sunglasses on the hair, handbag, huge mouth. Screams. Wants the manager |
| `chad` | Chad Frostman, gym bro | tiny base, gigantic upper body and arms, headband, tank top, protein shaker |
| `harry` | HODL Harry, crypto investor | hoodie, gold chain, laser-pointer sunglasses, diamond hands. His health bar is volatile |
| `bernd` | Bernd, civil servant | side parting, glasses, tie, short-sleeved shirt, rubber stamp. Takes his lunch break mid-fight |
| `frostine` | frostine_official | ring light on the back, phone on a stick, pink beanie, lashes. Gets stronger with followers |
| `dennis` | Delivery Dennis | cap, shorts, parcels. "Sorry we missed you" when his attack whiffs |
| `nils` | Namaste Nils, wellness coach | prayer beads, man bun, yoga pants, levitates slightly. Passive-aggressive, parries |

### Bosses (own bodies, same rig)

| id | Name | Look | Fight |
|---|---|---|---|
| `steve` | Salty Steve | giant salt shaker (glass body full of salt, metal cap) with gamer headset, RGB gaming chair as base, energy drink | salt on the floor, lag switch teleport, rage-quits at low health |
| `guenther` | Mulled-Wine Günther | fat red-nosed snowman, wine barrel as base, huge ceramic mug, Christmas market apron, hat with fairy lights | drunken fist, staggering dodges, breathes fire, drinks to heal |
| `bunny` | Harald, the Easter Bunny | hollow chocolate bunny in gold foil with a red ribbon and bell, cigarette-tired eyes, foil torn, bite missing from one ear | unemployed 364 days a year, hates Christmas. Hops, throws eggs, steals your nose |
| `santa` | Santa, CEO | obese Santa in a red pinstripe suit with white fur trim, cigar-less, gold watch, headset, sack full of dismissal letters | "You're fired" (literally), sack swings, comes down the chimney. Phase 2: shirt off, tattoos, muscles |
| `sun` | Sunny, Global Warming | muscular sun with sunglasses, Hawaiian shirt, flame swirl instead of legs | three phases: +1.5°, +2.0°, +3.0°. Melts you over time, greenwashes himself |
| `ruprecht` | Knecht Ruprecht | tall gaunt man in a dark hooded coat, long grey beard, retail name tag, birch rod, belt full of tools | the shopkeeper. Secret last boss. Throws the whole catalogue. "No refunds." |

## 4. Stages

Fight plane is `z = 0`, floor `y = 0`, fighters move in `x ∈ [-7.5, 7.5]`. Camera looks towards `-z`.

| id | Name | Look |
|---|---|---|
| `yard` | Front Yard, Suburbia | night, identical houses in a light-decoration arms race, inflatable decorations, snow shovels, neighbours filming from windows |
| `market` | Christmas Market | wooden stalls with absurd signs, strings of warm lights, big tree, drunk crowd of elves and snowmen cheering, steam |
| `factory` | Santa's Workshop™ | dark industrial hall, conveyor belts with presents, robot arms, motivational posters, elves on strike with signs behind a fence |
| `summit` | Climate Summit | mountain peak with melting glacier, conference podiums, country-less flags, hundreds of private jets parked behind, oil rig in the sea, sun too close |
| `basement` | Ruprecht's Basement | storage cellar below the shop, shelves of tools, chains, one swinging bulb, furnace glow, "employees only" |
| `training` | The Freezer | you are inside a chest freezer: frost walls, giant frozen peas, fish fingers and pizza boxes, price stickers |
| `shop` | Tools for Destruction | shop interior for the menu: counter with Ruprecht, wall of weapons, turntable for your snowman, yellow discount signs |

Every stage reacts: crowds jump on heavy hits, gasp, celebrate the KO.

## 5. Art direction

Chunky toy-like shapes, physically based materials, night scenes with strong coloured light. Deep blue shadows, warm
practical lights, hard cyan/white rim light on the characters so that the silhouette always reads.

- Night blue `#0b1430`, shadow violet `#2a2158`, ice `#8fe3ff`, frost white `#eefaff`
- Rage orange `#ff5a1f`, rage red `#ff2a3d`, coal `#15161c`, carrot `#ff8a1e`
- Player 1 accent `#19c8ff`, player 2 accent `#ff3d6e`, coal-gold `#ffc93c`
- Discount flyer (shop UI): yellow `#ffe100`, red `#e3000f`, black, crooked stickers, too many percent signs

Effects look like thrown paint, not like realistic particles: thick graphic splats, hard-edged shards, two or three flat
colours with a white core, a lot of shape change in the first 4 frames, gone after 20. Cyan/white = frost,
orange/magenta = rage, yellow = electricity.

UI: bold condensed italics, slanted bars, sticker and screen-print texture. The shop is a trashy supermarket flyer.

## 6. Fighting system

Numbers are in `src/sim`. All timing in ticks (1/60 s), distance in metres, mass (health) in points (10000 = 100 %).

### Buttons
`LA` left arm (quick), `RA` right arm (heavy), `BA` base (lower body), `SP` special (+ direction), `TH` throw,
`IM` Snow Impact, `PA` parry (hold), `RG` Rage (super), dash. Crouch and jump versions of LA, RA, BA.

Specials: neutral `SP` = head part, forward = right weapon's signature move, down = back part, back = **snowball**.
Holding `PA` while pressing `SP` makes the special an **Overdrive** version.

### Snow is life
- Every lost point is snow. About 40 % of it lands as **snow piles** on the floor behind the one who was hit.
- **Dashing through a pile picks it up**: full value for the one who lost it, half for the thief, plus frost gauge.
- Ranged specials share one reload time (`RELOAD`, 110 frames after the move; the boxing glove counts as ranged). Overdrive ignores it.
  Before that, throwing for ever won 94 to 100 % of all fights; `tools/spam.ts` measures it.
- The computer learns: an attack that comes again and again gets blocked, parried and answered in its gaps.
- Piles melt after 12 s. Snowballs cost a little of your own mass, and that mass also ends up as a pile.
- Light fighters (low mass) walk faster; heavy ones hit harder and fly less far.

### Frost gauge (6 bars, refills by itself)
Parry (hold), Perfect Parry (time stops), Powder Rush (dash out of a parry or cancel a normal), Snow Impact (armoured
blow, wall splat), Melt Reversal (get out of blocking), Overdrive specials. Empty gauge = **MELTDOWN**: worse blocking,
chip damage, no gauge moves until it has refilled.

### Rage gauge (3 bars)
Level 1 **Snowball Effect**: turn into a giant rolling snowball. Level 2 **Critical Mass** (part 2, forward + Rage, everybody):
a bowled snowball rolls the opponent up, grows with every hit and ends as a small avalanche that buries him for a moment.
Level 3: cinematic finisher of the right weapon. Rage alone takes the biggest one the gauge pays for.

### Thaw, kinds of snow, weather (part 2, M3)
A versus round starts in winter and ends in March: the thaw goes from 0 to about 0.75 in 99 s, hits and fire speed it up.
Snow → powder → slush (everything slides further) → grass (patches where no pile can lie, deterministic from the seed).
Piles come in kinds, decided by stage, thaw and the hit: powder (walk through it to pick it up), packing snow (next
snowball or special +30 %), artificial snow (a lot, melts twice as fast), yellow snow (never pick it up). Each stage has
its forecast (Föhn: wind pushes fighters and projectiles; sleet: showers that hurt both a little; sun hole: one place
thaws much faster), the versus bar can change it, indoors nothing thaws. Thermometer in the HUD, all of it in the sim
state (`src/sim/thaw.ts`), so online and replays stay in step. Balance with thaw: `tools/roster.ts wx=forecast`.

### Combos
Lights chain into each other and into the right arm, normals cancel into specials, specials into Rage moves. Powder Rush
extends. Damage scaling, juggle limits and a tool that searches for infinites keep it sane.

## 7. The run

Four acts, each with two opponents and a boss: yard → market → factory → summit. Between fights: pick one of three
presents (perks for this run). Harald the Easter Bunny ambushes you at some point. Losing ends the run and pays coal for
progress and style. After the summit the loop starts again, one degree warmer. Ruprecht himself is the hidden last boss.

First visit to the shop: "The first one is always free."

## 8. Technical rules

- `src/sim` is pure and deterministic: no Three.js, no DOM, no `Math.random`, no trigonometry, state is plain data.
  Input in, state and events out. That gives rollback netcode, replays, and balancing by simulation.
- `src/render`, `src/assets`, `src/audio`, `src/ui` only read the state and events.
- Asset interfaces: `src/assets/contracts.ts`. Every asset is made in code or rendered offline by scripts in `tools/`.
- Target: 60 fps on an integrated GPU at 1080p, below 60 MB download.
