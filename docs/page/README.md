# Pictures for the itch.io page of part 2

| File | What it shows |
|---|---|
| `description.html` | the text of the page, to paste into the HTML view of the editor |
| `cover.png` | 630 x 500, posed scene: `/dev/poster.html?pose=cover2` at 1260 x 1000, then halved. The snowman against the chocolate Easter Bunny in Suburbia in March |
| `screenshot-1.jpg` | Easter bonfire: Harald has just stolen the snowman's nose ("GOT YOUR NOSE!", season 3) |
| `screenshot-2.jpg` | the trip north: map, calendar, CO₂ meter and the choice between plane, train and on foot |
| `screenshot-3.jpg` | indoor ski hall in the desert: Salty Steve against Bernd ("QWERTZ!") |
| `screenshot-4.jpg` | the last glacier with Föhn: frostine_official steals snow from Gluey Klaus and gains followers |
| `screenshot-5.jpg` | the select screen |
| `screenshot-6.jpg` | the bonus stage at the airfield: Harald smashes the windows of a "carbon neutral" private jet |

Everything is the running game, nothing is painted over. Take them again with the dev server on port 5299. Two computer
players fight, and the fight is frozen at exact ticks, so the speed of the computer does not matter:

    node tools/shot.mjs --url '/?go=menu' --steps tools/pagepics2.mjs --size 1920x1080 --out .work/x.png --timeout 900000
    node tools/shot.mjs --url '/?go=trip&view=choose&who=karen&legs=train,plane&co2=1.4&seed=3&lang=en' --out .work/p2_map.png --at 5000 --size 1920x1080
    node tools/shot.mjs --url '/?go=cpu&lang=en' --out .work/p2_sel.png --at 5000 --size 1920x1080

The first command writes four candidates per fight, `.work/p2_*.png`. With `--arg 2` it plays only the third fight of its
list. Pick the best ones by hand. The pictures of part 1 and their tool `tools/pagepics.mjs` belong to its own page.
