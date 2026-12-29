# Free roam: how the pieces fit together

Open-world mode of the game: walk or drive anywhere in Lucknow, metro included. Plain classic scripts, shared global
scope, three.js r160 as `THREE` / `T3`, no build step. Load order:
... mapdata.js, oldmap.js, ... city.js, landmarks.js, oldcity.js, husain.js, charbagh.js, chowk.js, ganj.js, game.js, passenger.js, **roam.js, vehicles.js, gps.js, jobs.js**, career.js

| File | Owner session | Holds |
|---|---|---|
| roam.js, passenger.js, game.js, index.html, stations.js, train.js, README.md | main | walking, camera, collisions, getting in and out, metro link, menu, HUD layout |
| jawa.js | graphics | the motorbike model: `JAWA.geo(level, part)`, parts body, fork, front, rear; load before vehicles.js |
| street.js | graphics | `isBike(kind)` (bike, street, scooter), `packed()` which unpacks a model, and `NAKED.geo`, the street bike; load after jawa.js, before vehicles.js |
| cruiser.js | graphics | `CRUISER.geo` (body, fork, mir, front, rear), the kind `cruiser`: a V-twin cruiser, 2.3 m long, flat colours, paint takes the vehicle colour; load after street.js. A new two-wheeler needs an entry in: `isBike` (street.js), `SPEC`, the sound and horn tables and `twoWheel` (vehicles.js), `KEYS`, `MAX` and `model` (fleet.js), `BAR` and `FIT` (ride.js), `KINDS`, `PARKR` and `bikeBy` (roam.js), the colours (city.js), suspension.js, `PIPE` and `SOOT` (particles.js), bikeview.js, `LOOK` (hud.js) |
| vespa.js, tuktuk.js | graphics | `VESPA.geo` (also a part `mir`, the mirrors) and `TUKTUK.geo` (body, fork, glass) with `TUKTUK.draw`, which puts its picture at 1024, 256 on the vehicle sheets; load after street.js |
| streetpics.js | graphics | `STPICS`: ten small JPEGs (512 px) made by a script from seven Poly Haven textures; must load before light.js. `roadC`, `brokC` and `wallC` hold detail to multiply in (grey .5 changes nothing; `wallC` red is plaster, green is old paint, blue is a shutter that is not used yet); `paveC` and `brickC` are plain colour; the `N` ones are bumps. `LIGHT.tex = 0` plus `needsUpdate` goes back to drawn surfaces |
| skies.js | graphics | `SKYPICS`: five sky photos as JPEG, upper half only; must load before light.js. `az` is where the sun is in the photo, `max` how bright full white is. light.js turns each photo to the game's sun. `LIGHT.pics = 0` goes back to the painted sky |
| light.js | graphics | sky clouds, daylight probe, corner shade, wall relief; load last; `LIGHT.ao = 0` turns the corner shade off |
| vehicles.js | vehicles | drivable vehicle models, handling, engine and horn sound |
| gps.js | gps | road graph, routes, street map and minimap in free roam |
| jobs.js | jobs | money, fares, deliveries, missions, saving |
| landmarks.js, oldcity.js, city.js | landmarks | landmarks and city |

Only edit your own file. If you need a change elsewhere, put the exact lines in your final report.

## Units and axes
Metres and seconds. Ground is y = 0; roads .16, footpaths .34. `yaw` in radians, heading = (cos yaw, sin yaw) in (x, z).
A positive yaw change turns right on screen. three.js rotation for a model that faces +x is `rotation.y = -yaw`.
India drives on the left. Roads: `D.roads` = [width, kind, [x,z,x,z,...], real name or missing], kind 0 two-way, 1 one-way in point order, 2 drain, 3 river
(only 0 and 1 can be driven). Stations: `ST[i]` {s, en, hi, ug}; position on the map `at(ST[i].s)` -> {x, z, tx, tz}.
Useful helpers: `onRoad(x,z,pad)`, `lineD(x,z)` distance to the metro line, `blocked(x,y,z)`, `B` mesh builder, `canvas()`, `col()`,
`clamp`, `lerp`, `store.get/set(key)` (localStorage, prefixed), `toast(text)`, `S.note(freq, at, dur, gain, type)`, `S.c` / `S.m`
(AudioContext and master gain, exist only after `S.init()`), `coarse` (touch device), `fit(canvas)` -> [ctx, w, h], `FONT`, `scene`.

## State: `RM` (roam.js)
`on` free roam is running · `x, y, z` player's feet, or the vehicle's position · `yaw, pitch` view · `veh` vehicle being driven or null
· `cars` every free roam vehicle · `money` rupees · `t` seconds played · `metro` true while the player is inside a station or train.

## Events: `ROAM.on(name, fn)`
- `start()` free roam begins, `stop()` it ends (hide and dispose what you added to the scene)
- `tick(dt)` every frame while running, not while paused
- `hud(dt)` every frame after tick
- `enter(veh)`, `leave(veh)` player got in / out of a vehicle
- `crash(veh, speed)` vehicle hit something, speed in m/s
- `act()` return `{ t: 'Label', f() {} }` to offer an action on the E key at this spot, or nothing. First answer wins.
- `key(k)` return true if you used the key (lower case). Taken by the core: w a s d, arrows, shift, space, e, f, c, h, m, p, escape, r (roam.js); t, n, g, b (fx.js); j (jobs.js); x (crash.js)

## What each file provides
vehicles.js
- `VEHICLES = { hatch, car, auto, bike, erick, bus }`, each `{ name, hi, len, wid, h, top, seat: [x, y, z], cam: [distance, height], build(colour) -> THREE.Group }`.
  Group faces +x, stands on y = 0, casts shadows, has no driver until `setDriver(veh, true)`.
- veh object, made by the core: `{ kind, x, y, z, yaw, v (m/s along heading, negative is reverse), steer, g (the Group), hp }`. Extra fields are yours.
- `driveVehicle(veh, { gas: -1..1, steer: -1..1, hand: bool }, dt, surface)` changes v, steer, yaw, x, z; surface is 'road' or 'dirt'. No collisions: the core does those afterwards.
- `poseVehicle(veh, dt)` puts the Group in place and moves wheels, steering, body lean and lights. `setDriver(veh, bool)`.
- `vehicleSound(veh or null, input, dt)` engine sound; `vehicleHorn(veh)`.

gps.js
- `gpsRoute(ax, az, bx, bz)` -> `{ pts: [[x, z]...], len }` or null, along drivable roads, obeying one-way streets
- `gpsNearest(x, z)` -> `{ x, z, tx, tz, w, d, one }` nearest point on a drivable road (tx,tz = legal direction on one-way roads)
- `gpsSet(x, z, label)`, `gpsClear()`, `gpsTarget` (`{x, z, label}` or null), `gpsLeft()` metres to go
- `gpsMini()` draws the canvas `#mini` in free roam (the core calls it), `gpsBig(open)` shows or hides a full street map where a click sets the target
- `gpsMark(id, x, z, kind, label)` / `gpsMark(id, null)` icons on the map, kinds: metro, car, job, drop, home

jobs.js
- Only uses the API above. Money goes through `RM.money`; shows its own small panels; saves with `store`.

## Getting in and out (ride.js)
- `takeVehicle` sets `RM.veh` at once and fires `enter`; the player then walks to the door and climbs in. While `RIDE.busy()` the vehicle does not answer the controls.
- `leaveVehicle` clears `RM.veh` at once and fires `leave`; `RIDE.out` is set until the player stands beside the vehicle, and walking is locked until then. `leaveVehicle(true)` skips the movement.
- `veh.g.userData.parts.want` is how far the driver's door should be open, in radians (cars and bus).

## Traffic (fleet.js, Traffic in city.js)
- Every frame: `FLEET.begin()`, `FLEET.add(kind, x, y, z, yaw, colour, { roll, brake, on, seed })`, `FLEET.end()`. `on` = someone is driving; `seed` fixes plate, clothes and passengers.
- `FLEET.near` and `FLEET.mid` are the distances (m) where the models get simpler.
- Moving vehicles keep `len`, `wid`, `yaw`, `col`; a taken vehicle keeps its colour. Parked ones are `traffic.stand`.

## Flyovers (flyover.js)
- `FO.list` lifts roads the map already has: road numbers for each carriageway, top height, where the ramps start and end. Lines are from OpenStreetMap; heights, ramps, piers and parapets are estimates.
- Height matters in: `groundY(x, z, y)` (pass the current y, or you get the street below), `pushOut(x, z, r, foot(x, z, y))`, `addVehicle(..., y)`, `others()` (only things within 2.5 m in height), traffic `c.y` / `c.pitch`, `HOLD` y, lamps `l[5]`.
- Solids with `lo` count only between `lo` and `h`; someone on a deck ignores solids without `lo`.
- Jobs never stop on or under a flyover. One metro pillar (s 21756) stands 10 m away from its place, clear of the Polytechnic deck.

## The real streets (roads.js, road1.js to road4.js)
- `roads.js` says how a stretch plugs in (`ROADSIDE`). road1: airport to Krishna Nagar, road2: to Mawaiya, road3: to Hazratganj, road4: Parivartan Chowk to Munshipulia.
- Outlines come from OpenStreetMap or satellite pictures; shop names, floor counts and most colours are guesses.
- `laneSide` in `city.js` keeps traffic on one-way roads clear of the metro pillars and of the planted strip that road2 puts between the carriageways.
- `onRoad()` does not know the city's streets while the road files load; read `D.roads` there instead.
- Tests: `bash tools/check/g.sh N oc.mjs|ev.mjs|geo.mjs`. `tools/check/empty/` holds empty road files.

## Kaiserbagh and Chattar Manzil (kaiser.js)

- Loaded after `road4.js`. It plugs in through `ROADSIDE` and uses its own random numbers (`kbr`), so the rest of the city stays the same.
- `KB` holds the data: lanes, drives, parks, building outlines and the four `zone` shapes inside which the made-up city is cleared.
- Lanes and drives are added to `D.roads` (map and route finder) but not to `ROADS`, so no traffic uses them.
- Raised terraces are in `KB.pl`; `KB.y` gives the floor height there and on the tank bridge.
- From the real map: streets, parks, the Baradari, Saadat Ali Khan's tomb, the college and the east gate.
- Placed by judgement: the west gate (by symmetry), Chattar Manzil's exact outline (from map markers and its drive), Gulistan-e-Iram (nearest mapped building). Shops and houses are made up in the local style.

## Vidhan Sabha and the GPO (vidhan.js)

- Loaded after `kaiser.js`. It plugs in through `ROADSIDE` and uses its own random numbers (`vbr`), so the rest of the city stays the same.
- `VB` holds the data: where each building stands and faces, the drives, the park's footpaths and the terrace.
- The crescent lawns, railing, gate and Lok Bhawan are still in `road3.js`. `buildLandmarks()` keeps the old models' random draws as one short loop: do not remove it, or later buildings change.
- `VB.pl` is the terrace of Gandhi's arch; `VB.y` gives its floor and step heights.
- The drives are added to `D.roads` (map and route finder) but not to `ROADS`, so no traffic uses them.
- From the real map: both outlines, the two statues and the service lanes. From the satellite view: the dome's place, the fountain, the red court, the curved wall and the red-roofed shed.
- Placed by judgement: heights, the exact line of the footpaths, benches, single trees, parked vehicles, the sides and backs of the buildings.

## Lucknow University (univ.js)

- Loaded after `vidhan.js`. It plugs in through `ROADSIDE` and uses its own random numbers (`uvr`), so the rest of the city stays the same.
- `UV` holds the data: where each building stands and faces, `UV.lanes`, `UV.paths`, the grounds and the canal. `UV.list()` is the list of plain blocks: outline, height, look, the point the porch faces, sign, number of domes.
- The street wall, lawn and most trees are still in `road4.js`. It leaves out its own campus buildings and gates, but keeps their random draws: do not remove those. Gaps in the wall come from `UV.gaps`.
- `buildLandmarks()` keeps the old college's draws as a loop of 396: do not remove it, or later buildings change.
- `UV.pl` lists the terraces, `UV.bridge` the canal bridge; `UV.y` gives the floor height on them.
- The lanes are added to `D.roads` (map and route finder) but not to `ROADS`, so no traffic uses them.
- From the real map: Canning College, the science blocks, the Baradari's plot, both libraries, Commerce, ONGC, the canal, both sports grounds, roads and footpaths.
- From the satellite view, shapes roughly right: hostels, the blocks north of the science area, the block by the cricket ground.
- Placed by judgement: all heights, porches and their sides, the houses north of Gokaran Nath Road, single trees, benches, parked vehicles, the look of the canal bridge, the two plain side gates.

## The Residency (residency.js)
- `RS` holds the mapped outlines, the two streets (`RS.road`, added to `ROADS`, `D.roads` and the road index while building) and the paths. Heights are estimates from photos.
- `rsWall(b, from, to, { h, t, jag, op })` makes a thick wall with real openings and its solids; `rsRuin` makes a whole building from an outline. Openings that start at the ground and are over 95 cm wide can be walked through.
- Made-up houses on this ground are still counted, but drawn and solid nowhere (`rsHide`, `RS.take`). `RS.y` gives the ground height. Own random numbers (`rsr`).

## Charbagh (charbagh.js)
- Station frame `CB`: `CB.P(u, v)` / `CB.L(x, z)`, u west, v out of the front. Own random numbers (`cbr`) and own pictures.
- Made-up houses in the court are still counted while the city is built, but drawn and solid nowhere (`cbHide`, `CB.gone`).
- `CB.lane` holds the two one-way drives; they are added to `ROADS`, `D.roads` and the road index in `cbLife`. `CB.y` gives the ground height.
- Lucknow Junction is modelled from the satellite outline only; the footbridges are scenery.

## Clock tower side (husain.js)
- Laid out in the tank's own frame: `HB.P(u, v)` gives map metres, `HB.L(x, z)` goes back; u runs towards the tower, v towards the road.
- `HB.edge` holds the corners at the water and at the rim; `HB.ring` the steps between. The rim replaces `LKO0.tank`, so the hole in the ground follows it.
- `groundY` (roam.js) asks `HB.y` first: that is what lets the player walk down the steps. Solid tops are measured from the street (y 0), also down in the tank.
- `hbOwn(f, n)` builds with separate random numbers and then uses up `n` of the city's, as the old tower did, so nothing else moves.

## Hazratganj market (ganj.js)
- `lkFront` hands fronts for which `gjOn(o)` is true to `gjFront`; it first runs the old front unseen (`dry`), so later random numbers stay the same. `gjFront` uses `gr()`, never `lr()` or `rnd()`.
- `buildGanj` (called in `buildLandmarks`) fills gaps between mapped buildings with terraces (`GJ.box`; no trees there), then paves, and sets railings, benches and planters. Their solids go in `OCS`.
- `district()` remembers its first answer per cell: a new early caller must clear what it added to `lkCell`, as `gjSides` does.

## Chowk bazaar (chowk.js)
- `LKO0.bazaar` holds the lanes; `LKO0.baz(x, z)` is true on them (ground y .19, no kerbs, footpaths or poles). `LKO0.zone` is the ground round the southern half, where the plain far houses are left out.
- Its houses are the end of `D.gen`, from `LKO0.gen1`. `buildCity` puts them up last with their own random numbers; keep it so, or houses all over the city change.
- `buildChowk` takes the lanes out of `ROADS`, so traffic does not drive there by itself, and adds them to `PATHS` with `baz: 1` for walkers. The player can drive through; GPS still knows the lanes.

## Old city (oldmap.js, oldcity.js)
- `oldmap.js` adds lanes, houses and trees to the main map before anything is built. Rebuild it with `cd tools && python oldcity.py`.
- `LKO0.d(x, z)` is the distance to the old city's main streets, which get full street detail. `LKO0.her(x, z)` is the distance to the paved heritage street.
- Old-city things draw from their own random numbers (`flip()` in city.js), so changing them does not move anything along the metro line.
- `ocOpen(x, z)` keeps trees away from the monuments. `oldSolids()` gives roam.js the walls you cannot walk through.

## Starting places
- `WOOD`, `PLAZA`, `CLEAR` in tools/oldcity.py are outlines read off satellite pictures: tree cover, open cobbled ground, and views of the monuments to keep free of trees.
- `LKO0.open(x, z)` is true on the open cobbled ground (y .17): no kerbs, bollards or footpaths there. `ocEdges` in oldcity.js draws its rim, lamps, poster wall and parked bikes; `ocTonga` draws the horse carts.
- `START` in game.js: `[id, name, x, z, look x, look z]`, shown in the start screen's "Start at" list. The first five are the old city.
- `startRoam(id)` takes one of those ids or a station number; without one it uses the list. `placeAt()` puts the player there and `bikeBy(kind, colour)` leaves a two-wheeler beside them; all three are left at every start. Traffic keeps asking for `bike`: `FLEET.model()` turns three in ten into the street bike and two in ten into the scooter, by seed.

## Chhota Imambara (chhota.js)
One frame `CI`: `v` runs from the hall down the tank to the main gate (v about 136), `u` towards the mosque's side; `CI.P(u, v)` gives map x, z and `CI.L(x, z)` the way back. `CI.pl` holds the walkable terraces with their steps, `CI.bridge` the humped bridge, `CI.y` the heights. `CI.hide` clears the made-up houses that stood in the way; the old mapped block of the mosque is swapped out in `build`. The hall, mosque, walls and road follow OpenStreetMap, the tank, tombs and lawns the satellite view; heights and patterns are judged by eye from photos. The houses along the outside of the walls are made up. The old builder's 586 random draws are kept in oldcity.js so the rest of the city does not move.

## Bara Imambara (bara.js)

Frame `BI`: v from the hall's front to the road, u towards the mosque. The inner court is `BI.H2` above the street, the terrace `BI.HT`; `BI.y` gives the walking height, also below ground in the stepwell.
The stepwell needs a hole in the ground: `GROUNDCUT` (city.js) holds shader lines that skip ground pixels there; push to it before the first frame.
`oldcity.js` keeps only the Naubat Khana over the road, and still makes the old buildings' random draws so the rest of the city does not move.

## The line as it looks today (line1.js)

`LN1.lot` names the plots of `road1.js` (strip start : first metre) that get a real front from `LNLOOK`; `road1.js` hands each one over through `LN1.take()` and skips its own drawing.
In the picture sheet (`LNC`) the bottom left cell must stay white: painted shapes without a picture use it.
`lnPillars` paints every pillar of the line; the pillars themselves are made in `world.js`. `lkPiers()` only keeps the random numbers in step.
Terminal 2 and three plain mapped blocks near Transport Nagar are swapped for a speck in `D.blds`. Next stretches: line2.js and so on, the same way.

## The line as it looks today, part 2 (line2.js)

2700 m to 5450 m, both sides of Kanpur Road, from street pictures of 2025 and 2026 (2020 to 2022 where nothing newer exists).
`LN2.lot` gives a plot of road1.js its look ("strip:first metre", with R added when both sides share a number); `LN2.run` does the same for road2.js (side, from, to);
`LN2.free` are shops on ground road1.js left empty; `l2Road` holds walls, gates, bridge lattice, booth and barrows; `l2Rail` the kerb railing (open at zebras, stations and parked things).
road1.js and road2.js still draw their own front first, so that their random numbers stay in step; `LN2.hold()` cuts it out again.
Guessed: heights, small shop names, the police booth's place (really under the tracks), plots with no picture (right side near 3370 and 3730).
## The line as it looks today, part 3 (line3.js)

Metro distance s 5450 to 7440, both sides, from street photos (most October 2025, some 2021 and 2022). `LN3.run` is one row per frontage: `[side, from, to, looks]`, with the same looks as part 2 plus `none`, `thin`, `back`, `pump` and an extra `x` from `L3X`. Named signs are in `L3SIGN`; they have their own sign sheet. `l3Road` puts out the mall front, buses, terminal gate and hoardings. Use `R2.loc(x, z)` for distance and offset here: `R1.sn` does not follow the bend after 6350. Last step clears anything parked inside a new wall and any barrow on the road.

Judged by eye: heights, plain shop names, a few plots hidden behind trees. Not built: the Javed Marg gate and the tent roofs of the real stations.

## The line as it looks today, part 4 (line4.js)

Metro distance s 7440 to 10190, both sides, from street photos (most October 2025, some 2021 and 2022). `LN4.run` is one row per frontage as in part 3; the fourth value can be `{ n }`, metres from the line, where the road runs west of it. Walls, banks, sheds and the terminal are in `l4Road`. Word boards are in `L4SIGN`, wall paintings in `L4PIC` (`b.pic(name, u0, u1, y0, y1, v)`). `b.up` lifts a house onto a bank. `l4K(side, s, o)` is a point o metres behind the kerb, `l4Loc(x, z)` gives distance and offset back for this whole stretch.

road2.js and road3.js still draw their old walls and houses here, then `LN2.hold` takes them back, so that random numbers after them do not move. `LN4.shut(x, z, r)` keeps road2.js trees out of new walls, `LN4.bed(x, z)` keeps walkers out of the hedge (city.js). Shrubs are the game's own leaf clump, listed in `LN4.bush`.

Judged by eye: heights, plain shop names, plots behind trees. Politicians' and doctors' wall names are replaced by general words.

## The line as it looks today, part 5 (line5.js)

Metro distance s 10190 to 11622, both sides, from street photos (left side mostly October 2025, right side mostly 2020 to 2022). `LN5.run` is one row per frontage: side, from, to, metres behind the kerb, depth, look. `big` is a plain large house from one wall picture per floor (`l5Big`), named keys such as `ias`, `hotel`, `vikas`, `gt` are in `l5Own`, walls, stalls, gates and the middle railing in `l5Road`. Boards are in `L5SIGN`, wall pictures in `L5PIC`; the two lists must not share a name. `R3.KP(side, s, o)` is a point o metres behind the kerb.

road3.js still draws its old fronts here, then `LN2.hold` takes them back. `LN5.hide` clears plain city houses under the large buildings. The road does not run at a fixed offset from the line here, so look for the lane before driving a test along it.

Judged by eye: heights, plain shop names, plots behind trees. The blue photocopy house stands a few metres from its true place because the memorial park fills it. Not built: the police cabin beside the park.

## The line as it looks today, part 6 (line6.js)

Metro distance s 11640 to the edge of Hazratganj, both sides, from street photos (most October 2025 or later). `LN6.run` is one row per frontage: side, from, to, metres behind the kerb, depth, look. The first value can also be `'d'` (distances along the road itself, used on the left past s 12940 where the road leaves the line, see `l6D`) or `'xy'` (two corner points). Special looks (`pump`, `mosq`, `mgate`, `flats`, `sahk` ...) are in `l6Own`; walls, gates, stalls, gantries, the hoop railing in the middle and parked motorbikes are in `l6Road`. Boards are in `L6SIGN`, wall pictures in `L6PIC`. `LN6.log` lists what was left out: trees that would touch something (`off`) and plots that would touch the road (`bad`, should be empty).

vidhan.js and ganj.js are kept. road3.js still draws its old fronts here so that random numbers do not move: houses are taken back with `LN2.hold`, and old walls go through `veil6`, which hides them but keeps them solid until road3's trees are placed. `LN6.blocks` are mapped buildings that ganj.js would dress as arcades but which are not there in the photos. Keep s 12203 to 12216 on the right open: the Sachivalaya entrance looks for a free place there by itself (roam.js).

Judged by eye: heights, depths, small shop names, wall adverts, building backs, positions to about 2 m. Not built: the curved canopy at the Bapu Bhawan corner; Jai Narain Road and the lane beside the station are not in the map, so they are openings only.

## The line as it looks today, part 7 (line7.js)

Metro distance s 13740 to 14430 on both sides, then both sides of University Road (way `u`, distances from Parivartan Chowk) as far as the temple crossing after the bridge, from street photos (most October 2025, a few about 2021). The file has two halves: a kit for every part north of Hazratganj, and part 7 itself.

The kit: `LN7.sign({key: [Hindi, English, back, ink]})` and `LN7.pic(name, back, draw)` add boards and wall pictures to one common sheet (a name must be new to all sheets). `LN7.path(name, points, ...)` names a street that is not the metro line; its sides are `'u-'` and `'u+'`, the line's are `-1` and `1`. `LN7.part({...})` is one stretch: `run` is one row per frontage (side, from, to, metres behind the kerb, depth, look), `road(h)` holds walls, gates, trees and ground, `plots`, `zone`, `open`, `own`, `clear` and `gan` say which made-up things go. `LN7.log[key]` lists trees left out (`off`) and plots that would touch the road (`bad`, should be empty).

road4.js and ganj.js still build their made-up fronts here so that random numbers do not move; `LN7.take` and `LN7.gan` then fold them away (a small guarded line in each file, harmless without line7.js). `h.tar` lays the road surface that the city leaves out beside the open metro ramp at s 13788 to 13994.

Judged by eye: heights, depths, small shop names, building backs, positions to about 2 m. The entrance house of KD Singh Babu Stadium station stands in the southbound road at s 14243 to 14262 (older, from the station code); about 5 m of road stays free beside it.

## The line as it looks today, part 8 (line8.js)

Metro distance s 15080 to 15890, right side, and the left side north of the university (s 15746 to 15900), from street photos (most October 2025). One `LN7.part` with the kit of line7.js; the university side is univ.js and is not touched. Murals are wall pictures in turn along one wall (`M` and `Q` in `road`).

Judged by eye: heights, depths, order of the murals, what stands behind the walls, positions to about 3 m. The stair hall and cafe on the right of Vishwavidyalaya station are only houses to look at; the way in is the older one on the left.

## The line as it looks today, part 9 (line9.js)

Metro distance s 15880 to 17115, both sides, from street photos (most October 2025). At IT crossing (s 16250 to 16330) the line leaves the road, so nothing hangs on the line there except the cream wall on the right corner; test drives must start again after the crossing. IT College's own buildings and main gate are road4.js; the wall, side gates and stalls are here. `l7Med(h, from, to, {k})` in line7.js draws the railing and plants on the strip under the viaduct and finds that strip by itself.

Judged by eye: heights, depths, what stands behind walls, flats set nearer than they are, positions to about 3 m. Not built: the shops across the crossing on the road to Daliganj.

## The line as it looks today, part 10 (line10.js)

Metro distance s 17115 to 18760, both sides, from street photos (most October 2025). Between s 17140 and 17750 the left kerb is on the metro line itself, so walls there start 8.6 m from it, behind the pillars (the college 5.6 m, in line with road4.js's gate at 17700, which is kept). `l7BB(from, to)` gives a part's box; `l10Bal`, `l10Tent` and `l10Pipal` are balusters, sheet stalls and a walled banyan.

Judged by eye: heights, depths, what is behind walls, order of the small shops. From the flyover only roofs and upper floors were photographed (right side, s 17230 to 17660), so ground floors there are guessed. The malls stand nearer the road than their mapped outline.

## The line as it looks today, part 11 (line11.js)

Metro distance s 18695 to 19945, both sides, from street photos (most October 2025). At Kukrail the road swings up to 31 m to the right of the line, so look the kerb up at each step (`LN7.ways.m.k`); a test driver that only looks 16 m to the side leaves the road here. The road bridge and its low walls are road4.js. `l11F`, `l11Glass`, `l11Signs` and `l11Steps` make shop houses, glass fronts, boards on top and outside stairs.

Judged by eye: heights, depths, order of small shops, the market's rows (they are seen through trees). A few photo points here were indoor pictures or missing (right s 18910 to 18970, left s 19060 to 19090), so those fronts are guessed from their neighbours.

## The line as it looks today, part 12 (line12.js)

Metro distance s 19945 to 21665, both sides, from street photos (most October 2025). `l12Wall(h, from, to, o, pictures)` lays painted panels one after the other with barbed wire on top; `l12Plane` is the aeroplane on its pedestal, `l12Drum` a cable drum. The verge on the left is wide here, so shops stand 8 to 14 m behind the kerb.

Judged by eye: heights, depths, the order of small shops, how deep the wooded land behind the wall is. The market behind Bhootnath station is a plain long row; the real one is a maze of lanes.

## The line as it looks today, part 13 (line13.js)

Metro distance s 21665 to 23720 (the end of the line), from street photos (most October 2025). The map has only one road here from s 22130 to 23040, left of the line, so the right-hand road is drawn as tarmac beside the green strip (`h.tar`); traffic does not use it. On that side the kerb helper gives 0, so offsets are metres from the line. The bend at Polytechnic has a way of its own, `py`. `l13V(colour, options)` is a house in its plot with wall, gate, veranda and balcony; `l13Tarp`, `l13Beds` and `l13Kio` are the sellers' sheets, bed frames and tin kiosks.

Guessed: the outer side of the bend at Polytechnic (`py-`, no usable photo). Judged by eye: heights, depths, order of small shops. Hidden shrubs under a flyover are left where they are (line7.js), so tree sizes elsewhere do not change.

## The street screen (hud.js)

Everything is scoped to `body.street`, so the metro game, stations and menus are untouched. On a window wider than 800 px and taller than 480 px the small map moves to the bottom left, `#next` is hidden and `#jobCash` / `#jobBox` are pinned top right with `!important` (jobs.js still lays them out for phones). Below that size only the round map and the glass look apply.

- `hud.js` replaces the global `gpsMini` with its own dark round map; it reads `gpsShapes()`, `GPS.route`, `gpsPins()`, `gpsIcon`. The full map (M) is still gps.js.
- `HUD.LOOK[kind]` is the speedometer face for a kind of vehicle; a new kind without one gets the car's. The scale ends just above `V.spec(kind).top`. Gear is worked out from speed, it is not the sound engine's gear. The bar is `veh.hp`.
- `HUD.banner(big, small, seconds)` shows the large fading name at the bottom right; it is used for a new area and on getting into a vehicle.
- The E prompt shows `RM.act.t`; on touch screens the old `#act` button stays.

## Collisions and damage (crash.js)

- Loose things (`CRASH.KIND`: cone, drum, barrier, crate, chair, pot, carton, board) are placed by 48 m cell from a seeded random number, just inside the kerb of the nearest road, so they are the same on every visit. They are not solids: the player's vehicle, traffic and a running player knock them over. `CRASH.props` is the list near the player.
- People: `crash.js` wraps `CROWD.add` to lay a person down while `person.fall` is set, and moves people with their own `q` and `o`. Nothing in city.js changed.
- Damage: `veh.hp` drops as before (roam.js) plus a little for heavy things and for dragging along a wall. Under 60 steam, under 35 smoke and 72 % of top speed, under 15 flames and about half speed, 0 the engine is dead. `CRASH.dent(veh, speed, back, side)` pushes in the vertices of `parts.shell` (the geometry is cloned first); `CRASH.mend(veh)` undoes everything. X in a stopped vehicle pays the mechanic `CRASH.price(veh)`.
- Traffic the player's vehicle hits: `crash.js` wraps `TRAF.move` (holds a vehicle still while `c.stun` > 0) and `FLEET.add` (tips a two-wheeler over while `c.fall` is set). Bikes fall above 3.2 m/s of closing speed and get up after 4 to 6 s; the rest stop for 1 to 3 s and sound the horn.
- Events: `knock(kind, x, z, speed)`, `scare(person)`, `hit(person, speed)`, `spill(traffic bike, speed)`, `bump(traffic vehicle, speed)`, `wreck(veh)`, `fixed(veh)`. `CRASH.SND.play(name, level, distance)` plays crunch, thud, soft, plastic, wood, metal, pot, glass, tool.
- roam.js keeps its old two-note crash sound only when crash.js is not loaded.

## Graphics and driving feel (surface, fx, water, suspension, traffic, particles, bikeview)

- `FX.level` 0 low, 1 medium, 2 high. `FX.draw()` draws a frame, `FX.time(dt)` slows time. On level 0 every material keeps its old shader.
- `FX.skin(material, key, opts)` gives a flat road-like material detail and wetness; call it once, straight after making the material. `FX.puddle(x, z)` says how deep a puddle is, 0 to 1.
- Never call `ren.render(scene, cam)` for the main picture; `FX.H.pre.push(f)` runs before it. In the main target alpha means "how much of the tone curve this pixel needs": see-through things should leave it alone.
- `FX.poke(x, z, r, force)` pushes the water, `PART.puff({...})` adds a particle, `PART.sparks(...)` sparks, `FX.slowmo(seconds, factor)` slow motion, `FX.setWeather(0..2, now)`.
- `plants.js` swaps the shapes of the shared tree `kinds` in `city.js` (places and random numbers stay the same) and draws grass blades wherever `CM.grass`, or a copy that keeps its `onBeforeCompile`, is the top layer. New lawns get blades by themselves; a ground in another material does not.
- Lawn borders: a strip of earth and taller grass appears by itself wherever a lawn ends, within about 30 m of the player. Hedges and bushes: `plants.js` wraps `B.prototype.quad` and notes every face painted in a hedge colour (`#3b6a2b`, `#3f6a2b`, `#3a652a`, `#48702f`) or the flower colour `#c2344e`; those faces get leaf sprays while the player is within about 130 m (190 m on High). To make a new block leafy, paint it in one of these colours; to add a colour, add it to `HK` in plants.js. Low graphics show the plain blocks.
- Photos on streets (light.js): roads take `roadC` with `brokC` in patches, lanes take `brokC`, pavements take plaster grain (and the paver photo on the first row of `LKPAVE`). `MAT.facade` takes plaster, old paint and a few patches of bare brick; landmarks take plaster only; `MAT.shop` takes none. Laid by position in the world, so nothing depends on a mesh's own texture corners.
- Wear (light.js): `LIGHT.ground(material, key, { crack, patch, dust, stain, hole })` adds cracks, squares of newer tar, dust, stains and manhole covers to a ground material that already went through `FX.skin`; it is on `CM.road`, `CM.gali` and `MAT.pave`. `LIGHT.wall(m, key, glass, bump, dirt)` has a fifth value for rain streaks, damp patches and street dirt at the foot of walls (`MAT.facade` 1, `MAT.shop` .5, landmarks .4). `LIGHT.wear = 0` plus `needsUpdate` on those materials turns the road wear off. Fronts with their own pictures (line1 to line7, ganj) are not touched.
- After a change of graphics level light.js sets up every material with its own shader lines afresh (lawns used to turn white after Low and back).
- `SUSP.breaker(x, z)` is the height of a speed breaker there, `SUSP.ahead(...)` how far the next one is. They keep off junctions, flyovers and the old city, and use their own random numbers.
- `TRAF.P` holds acceleration, braking, time gap and turning speed for each kind. `city.js` still owns the list of vehicles and where they appear.
- Fleet life attribute: y is brake (1) plus left (2) or right (4) indicator. Vehicle lamp channel 5 is indicators.

## Voices (voice.js)

- Loaded after `hud.js` and `crash.js`, then `voice/pack.js`, the list of recorded clips. A line with a clip plays it; `VOICE.rec = false` goes back to the built-in voice everywhere.
- Clips: `python tools/voicegen.py` (needs `pip install edge-tts` and the internet) reads the street lines from voice.js, the story lines from jobs.js and the taxi lines from its own copy of the place names, fetches what is missing, removes what is no longer used and rewrites `voice/pack.js`. Run it after changing any spoken line. A clip is named by a hash of speaker and text (`clipKey` in voice.js, `key` in the script). Food orders have no clips: too many combinations.
- Without a clip it uses the browser's `speechSynthesis`: a Hindi voice reads `hi`, an Indian English voice reads `en`; with neither, street lines show as a small caption (`#vSay`) and mission lines stay as subtitles (any English voice reads those).
- `VOICE.lines` is the one table of street lines, by cause: `miss`, `horn`, `bump`, `see`, `hit`, `block`, `walk`, `road`. A line is `{ hi, en, g, file }`; `file` is a recorded clip (a path, or `{ m, f }`) that replaces the built-in voice. `VOICE.said[subtitle text] = path` does the same for a mission line, `VOICE.who[name]` sets a speaker's voice, pitch and speed.
- It listens to `crash`, `key` (h), `tick`, and to `scare`, `hit`, `knock` of crash.js. Mission lines are read from `#jobSay` whenever jobs.js changes it; nothing in jobs.js calls this file.
- Traffic you hit (crash.js): on `spill` the rider cries out .4 s after falling (`spill` lines) and, two times in three, says something milder on getting up (`up`); on `bump` the driver shouts .5 s later, after the horn: `bump` lines for a hard hit, `nudge` lines under 3.2 m/s (a third of nudges pass in silence). A hit cuts off a street line that is playing, never a mission line. A vehicle's voice is fixed by `c.seed`. The older `crash` listener stays quiet for 1.2 s after either event, so one hit gives one line.
- `VOICE.react(cause, who, metres, isCar, force)` makes a walker or traffic vehicle speak, `VOICE.say({...})` speaks directly, `VOICE.set(bool)` is the setting (saved as `voice`), `VOICE.log` the last 40 lines, `VOICE.kind` the voice found: hi, en-IN, en or none.
- One street line at a time, a pause of 2 to 4 s between lines, a wait per cause, and 20 s before the same person speaks again. A mission line cuts a street line off. A mission clip longer than its subtitle stays on screen is played up to 22% faster; jobs.js still moves on by its own clock. Silent beyond 24 m, and whenever sound is off. While `TESTING` is set, mission lines are not spoken.

## Metro stairs on the footpath (stations.js, passenger.js, roam.js)

The street stairs of an elevated station used to come down beside the station wall, which on most roads is the carriageway.
`stairOut(st, t)` in `stations.js` now gives how many metres further out the stairs on side `t` stand: the first place where the whole
flight and the ground in front of it are off every road and clear of houses. The stair centre line is at lateral
`st.edge + 7.6 + stairOut(st, t)`; the flight runs from `st.s - 17` (foot) to `st.s - 6`, and people walk in from `st.s - 27`.
A covered walkway (parapets, red posts, roof, a pier when it is long) bridges the road from the hall to the top of the stairs.

- A side that can only land on a road (a junction in front of it) loses its stairs when the other side has some: 30 entrances became 27.
- `hallOf(st).sh(t)` is the same number for passenger mode; rooms, crowd paths, the start place and the guide arrow all use `n0 + sh(t)`.
- `keepClear()` in `roam.js` keeps the 11 m in front of each staircase walkable: small solids other files put there are drawn but do not
  block, and `clearSpots()` removes parked vehicles there when the street opens. Big solids (houses, walls) are left alone.
- If you build beside an elevated station, leave lateral `st.edge + 7.6 + stairOut(st, t)` plus or minus 2.6 m free from `st.s - 28` to `st.s - 1`.
- `tools/roamtest.js` walks into every entrance and must say `entrances 27: all ok`.

## Free strip in front of the metro stairs (line7.js)

`LN7.strips()` reads `stairOut` when the first part is built and keeps a strip free at every raised station from KD Singh to Munshipulia: 2.6 m each side of the stairs' centre line, from `st.s - 28` to `st.s - 1`. Walls, single things, trees, bushes and parked vehicles are left out there; a run whose front reaches in steps back, its rear stays. `stairOut` gets a copy of the station, because the real one has no platform edge yet at that time. A run function that places things in front of its own front is not checked piece by piece.

## Parking off the driving lanes (parking.js)

`PARK.tidy()` runs once when the street opens (from `clearSpots()` in `roam.js`). Every entry in `SPOTS` that stands on a carriageway
is moved straight out, away from the road centre, to the first place past the kerb that is clear of walls, flyovers, metro stair
approaches and other parked things (reach 13 m). Two-wheelers turn nose to the wall, the rest stand along the road; cows stay put.
A thing with no free place is removed. `PARK.log` has the counts (about 6,500 on a lane, 6,100 moved, 350 removed, 0.3 s).
Moved entries carry `moved: 1`. Park where you like in your own file; anything left on a lane is moved for you.

## Where the metro pillars stand (median.js, tools/pillartest.js)

`median.js` loads right after `world.js`, before anything reads `D.roads`, and changes the road lines in place:
- Every carriageway running along the raised line is moved sideways, away from the line, until its edge is `MEDIAN.gap` (1.7 m)
  clear of the pillars, at most `MEDIAN.cap` (3 m). Points are added every 10 m on those roads; points shared by several roads move
  together. Widths stay. The gap that opens is what city.js, road2.js, line5.js, line6.js and `l7Med` already look for.
- `MEDIAN.force` holds stretches where a carriageway is on the wrong side of the line in the map (Mawaiya, checked on a satellite picture).
- `MEDIAN.piers` (read by `pierS()` in world.js): pillars slid along the line out of a crossing street, up to 19 m.
- `MEDIAN.build` (a ROADSIDE plug-in): a low kerbed island, a solid, under every pillar that still stands on tar. `MEDIAN.isles` lists them.
- `index.html?nomedian` loads the roads as mapped, for comparing. `MEDIAN.skip` takes road numbers to leave alone.
- Use `at(pierS(s))`, not `at(s)`, for anything drawn on a pillar.
- `pillartest()` (load `tools/pillartest.js` after the city is built) returns counts per stretch: divider, island, lane (must be 0),
  crossing (must be 0), roadside, offroad. Roadside and offroad are where the real line runs beside the road or away from it:
  the airport curve, the railway crossing at Mawaiya, the Gomti, University Road, IT crossing, beside the Nishatganj flyover,
  Kukrail, Polytechnic to Munshipulia.

## Traffic and metro pillars (city.js laneRoom, traffic.js pier)

- Wide one-way roads beside the viaduct: `laneRoom()` keeps traffic on one side of the pillars. Where the road centre runs almost
  under them (within 1.6 m) it keeps the side it was on before, and a change of sides is moved half way between two pillars.
- Other roads: `pier(r)` in `traffic.js` lists pillars standing in the road and `strip(c)` closes the lanes next to the ones ahead.
- Check with the traffic-flow test (`inside solid` must be 0 near the viaduct). Known leftovers that are not pillars: one spot near
  x -397, z -290 and one near x -1981, z 964.

## Janeshwar Mishra Park (jm.js)

One file, one object `JM`, one ROADSIDE plug-in and one FO.list entry (the New Gomti Bridge). Loads after gomtipark.js.
- Roads: `JM.ways` names 39 baked roads by first point and point count (ids are looked up, so a re-bake that keeps the points keeps
  working). `jmStreets()` draws those the city does not draw and pushes them on ROADS/PATHS; it runs from the plug-in's `lamps`
  step, before FO.lamps. `JM.link` adds two short links the bake lacks (the railway underpass north of the bridge, drawn level).
- The river below the riverfront weir is drawn here as a 150 m strip along the baked centre line (`JM.river`), with water solids.
- Inner layout: `JM.map`, the block between `/*MAP*/` and `/*END MAP*/` in jm.js, is written by `python -I tools/jmpark.py` from
  `tools/osm/jmpark.json` (an Overpass extract of the park, OpenStreetMap, ODbL). Do not edit the block by hand; run the script again.
  It holds footpaths (first number of each: 0 path, 1 footbridge, 2 the long straight walk, 3 a bridge on it), running tracks,
  buildings, car parks, piers, paid gates and the point features (flagpole, fighter jet, locomotive, temple, cycle hire).
- Park: outline `JM.out` (also pushed on D.green), lakes found in D.water. `JM.init()` makes gates, car parks, paths
  (`JM.paths`: kinds axis, walk, jog, cyc; only cyc is laid out by rule), footbridges `JM.br`, buildings `JM.bl` (one a path runs
  through becomes an open pavilion, a roof on posts), `JM.pd(x, z)` (distance to the nearest path edge), `JM.place(x, z, r)`
  (the nearest clear spot for a thing r metres across), `JM.free`, `JM.spot`. Nothing is placed without asking those, so paths stay clear.
- `JM.y` lifts walkers on the arched footbridges and the jetty; solids go through OCS; trees through hbPlant in 400 m cells.
- `JM.log` holds counts. Check after a change: every point of every `JM.paths` entry must be free of solids
  (`pushOut(x, z, .35).hit`), and a car must stop at the posts of a main gate while a two-wheeler passes.
- Boards carry gate numbers and facilities only; the park's name is a politician's, so it is on the map label, not on a board.
  The map also marks a statue of him; it is left out.

## Animals (animals.js)

Loaded right after landmarks.js, before oldcity.js. Draws and moves the two animals the game has: the tonga (horse, cart, driver) and the street cow.
- `ocTonga()` in oldcity.js calls `ANIMALS.tonga(x, z, yaw)` and returns: animals.js draws the whole standing tonga (horse, harness, cart,
  driver). The solid box is still added by oldcity.js / neebu.js. neebu.js gets its tonga the same way.
- Shapes: horse and cow are eight instanced parts each, the cart two (body with driver, wheel). About 3,700 triangles a horse, 4,500 a cart,
  2,500 a cow. Nothing is drawn when no animal is near. Made with `loft()` (skin over rings; `loop: 1` closes a ring such as a wheel rim).
- Moving tongas are a traffic kind, `'tonga'`, pushed into `traffic.kinds` only while a tonga stand is within 700 m (4 of them, 2 on a phone;
  `ANIMALS.MOVING`). city.js and traffic.js drive them like any slow vehicle. animals.js adds at first use: `VEHICLES.tonga` (sizes only, no
  `build`), `TRAF.P.tonga`, `PARKR.tonga`, `MASS.tonga`, and wraps `FLEET.add` / `FLEET.colour` / `SUSP.fleet` so the fleet does not draw them.
  A wrap round `TRAF.move` makes one pull up for 7 to 16 s when it comes within 18 m of a standing tonga. The cart follows the horse like a
  trailer (`rig()`); legs walk below 1.9 m/s and trot above. crash.js has `K2.k !== 'tonga'` so a struck tonga does not sound a car horn.
- **Cows are switched off** (`ANIMALS.cowsOn = 0`, the user asked on 29 Dec 2026 to remove them): none is drawn or walks, and animals.js
  deletes every `cow` entry from `SPOTS` so nothing unseen is left to hit. Set `cowsOn: 1` in animals.js to have them back; what follows
  describes them when on.
- Cows are still the `cow` entries of `SPOTS` (collisions, `PARKR`, `MASS` unchanged) and the old box cows are set to count 0. The nearest ten
  are alive: state in `spot.an` (`mode` stand / walk / sit / up, road `r`, distance `d`, side offset `o`). A cow walks along the road it was put
  beside, at its edge, sometimes crosses or stops in the road, never more than 45 m from where the map put it. Each step is tried first with
  `pushOut`, parked `SPOTS`, `RM.cars`, other cows and standing tongas (`solidAt`), and it waits for the player and traffic (`busyAt`).
  The spot's own `x, z, tx, tz` are updated, and a wrap round `others()` gives roam.js and crash.js the live place.
  A wrap round `TRAF.drive` shows the cows to drivers as slow vehicles (they brake) and sets `c.lt` to steer round one that stands in the lane.
  A cow that starts inside a parked vehicle steps along its road to the first free place (`ANIMALS.log.cowsMoved`).
- `ANIMALS.on = 0` before the city is built gives the old box tonga and cows back. If animals.js throws, it switches itself off.
- All made by hand, nothing downloaded.

## Police and wanted stars (cops.js)

- One file, `const COPS`, loaded after `light.js` and before `net.js`. Every number is in `COPS.RULE`. Nothing is sent over the network: each
  player has their own stars.
- **Stars** come from heat: `RULE.need = [0,10,25,45,70,100]`. Heat per act (`RULE.heat`): knocking a person down 10, knocking a rider off 8,
  hitting a vehicle hard (over 3.2 m/s) 4 and only when police are near or already after you, taking someone's moving vehicle 10, running an
  officer down 20, ramming a police vehicle 12, taking a parked police vehicle 20 (these three give two stars at least), breaking a barricade 3.
- **Losing them**: while no officer or police vehicle has a clear line to the player a clock runs; the top star goes after
  `RULE.fade = [0,9,12,15,18,21]` seconds (one star 9 s, two 21 s in all, five 75 s in all) and all heat goes with the last. The clock runs 1.5
  times as fast outside the search circle (`70 + 20 * stars` metres round the place last seen, dashed on the small map) and 2.5 times in the
  metro. Getting into another vehicle unseen takes 4 s off and halves how far they recognise you until one is within 18 m.
- **Chase**: one star, officers on foot run at the player (5 m/s, the player runs 5.6). Two stars and up, police vehicles: `RULE.cars =
  [0,0,2,3,4,5]`, at `RULE.pace` of their top speed, first the ones parked within 160 m. Three stars and up, roadblocks 130 to 210 m ahead of a
  moving player (one car, two on a road 9.5 m or wider, barricades at the kerbs, officers), a new one every `RULE.block = [.,.,.,16,12,9]` s.
- **Busted**: an officer within reach of a player who is on foot (0.8 s) or slow in a vehicle (1.5 s, 2.5 s for a police car alongside). Fine
  `100 + 150 * stars` rupees, never more than the money held, then the player stands at the nearest police post. No guns.
- **Posts**: `COPS.POST`, eight booths, each put at the nearest free roadside to its point, with two officers, a car and a motorbike, and a shield
  on the map when within 450 m or with the big map open. Six points are OpenStreetMap `amenity=police` places (Hazratganj, Chowk, Alambagh,
  Mahanagar, Gomti Nagar, Polytechnic); Charbagh and Kaiserbagh are guessed. Boards say only "पुलिस सहायता केन्द्र" and the area.
- **Officers** are `HERO.spawn` figures with the `POLICE` model (six at most), standing or walking a short beat at seeded places on roads 7 m
  and wider (180 m cells). **Vehicles** are the Saloon and the Jawa painted white with a light bar, band and siren; there is no jeep model.
  A patrol car drives past every 30 to 60 s when the player has no stars.
- Hooks used: `ROAM.on` start, stop, tick, hud, hit, spill, bump, enter, key. It fires `ROAM 'wanted'` (stars) and `ROAM 'busted'`.
  It wraps `others()` (police vehicles as `{own: v}`, barricades as kind `pbar`), `takeVehicle()`, `gpsIcon()` (kinds `police`, `cop`) and
  `gpsMini()`, and adds `PARKR.pbar` and `MASS.pbar`. Nothing else outside the file is changed.
- For other code: `COPS.stars`, `COPS.seen`, `COPS.crime(points, text, leastStars, key)`, `COPS.clear()`, `COPS.set(n)`, and `COPS.off = true`
  to stop all crimes counting (a test whose driver runs people over needs it: `tools/jobstest.js` is arrested mid-job otherwise).
- Keys `K` (one more star) and `L` (clear) work only with `?cops` in the address or `window.TESTING`.
- `tools/copstest.js`: `copsBoot()`, `copsBust(post)`, `copsChase(post, dx, dz, stars, kind, seconds, keep, top)`. Fines in a test are real
  money in the saved game: note `RM.money` first and put it back.
- All made by hand, nothing downloaded. Post points from OpenStreetMap (ODbL).
