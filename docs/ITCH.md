# itch.io page

Everything that has to be typed into the project page of part 2. Nothing here is uploaded automatically.

## Checklist

1. `tools/pack.sh` builds `release/super-rage-of-the-snowman-2.zip` (type check, build, checks for size, paths, addresses).
2. itch.io → *Upload new project*
   - Title **Super Rage of the Snowman II Turbo**, kind of project **HTML**
   - Upload the ZIP, tick **This file will be played in the browser**
   - Embed options: **Click to launch in fullscreen** is the best choice for a fighting game (keys never scroll the page).
     If it should run inside the page: 1280 × 720, *Fullscreen button* on. *Mobile friendly* may now be on: the game has
     touch controls (orientation landscape).
   - *SharedArrayBuffer support* stays off, the game does not need it.
   - Pricing: free, donations as you like
   - Cover image 630 × 500 and five screenshots: `docs/page/` (take them again for part 2, see `docs/page/README.md`)
   - Genre **Fighting**, tags below
   - AI disclosure (asked on the form): **yes**, for graphics, sound, text and code. Text below.
   - Link part 1 in the description (already in `description.html`) and, if wanted, part 1's page to part 2.
3. Play the uploaded version once, in the window and in fullscreen, with keyboard, gamepad and on a phone, and one online
   duel with two browsers.
4. The songs: only those chosen by bwege2 go into the build (`public/audio/music/`, never into the repository).

## Short description (tagline)

> It is March. The snow is melting. The snowman is not taking it well.

Deutsch: *Es ist März. Der Schnee schmilzt. Der Schneemann nimmt es nicht gut auf.*

## Page text

`docs/page/description.html`: in the editor of itch.io press the HTML button (`<>`) and paste the whole file. The editor does
not understand Markdown.

## Tags

`fighting` `3d` `funny` `parody` `local-multiplayer` `multiplayer` `winter` `snow` `spring` `beat-em-up`

## AI disclosure

> Idea and direction come from a human. Part 1 was made for the WinterGenJam 2026 by Claude Opus 5.5 and Claude Fable 5.2:
> code, fighting system, jokes, fighters, stages, bosses, animations, effects and sounds. Everything new in part 2 (roster
> systems, the trip north, thaw, stages, control schemes, replays, the cold open) was made by Claude Opus 5.5. The music
> was generated with Suno (prompts by Claude, chosen by the human). Everything else was made as code: no image or sound
> generator was used and nothing was downloaded. (Details: `docs/ASSET_AUTHORS.md`)

## Facts to check before uploading

- The numbers in `docs/page/description.html` must match the game (`tools/pack.sh` does not check them):
  - 17 fighters on the select screen, seven of them with their own system
  - twelve stages, six of them new, plus the airfield of the bonus stage
  - eight travellers with their own endings
  - three control schemes
  - five kinds of snow
  - six ranks
- The license of the game and the license texts of all foreign parts lie in the ZIP (`tools/pack.sh` checks it).
- `release/` contains the ZIP, the cover and the screenshots.
- Credits screen: names bwege2 (`src/ui/screens/credits.ts`).
