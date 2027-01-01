# File guide

What each file does. Game scripts are plain browser scripts in [`js/`](../js/), loaded in order by [`index.html`](../index.html), with no build step. [`tools/ROAM.md`](../tools/ROAM.md) explains how the open city scripts talk to each other.

Unless a path is given, file names in the tables below are in `js/`.

- [Folders](#folders)
- [Metro and core](#metro-and-core)
- [Open city](#open-city)
- [Tools and tests](#tools-and-tests)

## Folders

| Where | What |
|---|---|
| `index.html` | The page that loads the game: start screen, HUD and styles |
| `server.js` | The game server: serves the files and runs the multiplayer rooms |
| `js/` | Every game script (city, vehicles, characters, police, fighting, multiplayer) |
| `voice/` | Recorded voice clips, and `pack.js`, the list of them |
| `pictures/` | Screenshots taken while building and testing; the game does not use them |
| `tools/` | Scripts that make the map, vehicle and character data, and the tests |
| `Dockerfile` | Builds the container that runs `server.js` on Cloud Run |
| `Play Lucknow.bat` | Windows shortcut: starts `tools/serve.py` (needs Python) and opens the game |

## Metro and core

| File | What it does |
|---|---|
| `game.js` | Driving physics, speed protection, timetable, scoring, cameras, sound |
| `world.js` | The line, track, viaduct, tunnels, sky and light |
| `city.js` | Ground, streets, buildings, trees, traffic and people |
| `train.js` | The train inside and out, the cab, passengers |
| `stations.js` | Elevated and underground stations, signs, entrances |
| `passenger.js` | Ticket halls, walking, tickets and gates, boarding |
| `mapdata.js` | Generated map data. Do not edit by hand |
| `three.min.js` | three.js r160 (MIT) |

## Open city

| File | What it does |
|---|---|
| `loading.js` | Loading screen |
| `landmarks.js` | Real landmarks such as the university, Lok Bhawan and the airport terminal |
| `oldmap.js` | Generated map data for the old city: lanes, houses, parks, trees. Do not edit by hand |
| `oldcity.js` | Rumi Gate, both Imambaras, Asfi Mosque, Teele Wali Masjid, the clock tower, the tank, the picture gallery, Satkhanda, and the paved heritage street |
| `husain.js` | Husainabad clock tower, the stepped tank with its pavilions, the red forecourt and the lawns round them |
| `charbagh.js` | Charbagh railway station, its forecourt, garden and drives, Lucknow Junction and the platforms |
| `residency.js` | The Residency: the ruins of 1857, Bailey Guard Gate, museum, graveyard, and the streets, bus depot, court and hospital beside it |
| `kaiser.js` | Kaiserbagh and Chattar Manzil: both gates, Safed Baradari, the two tombs, the college, the parks, the palace, Lal Baradari, Gulistan-e-Iram and the riverside walk |
| `vidhan.js` | Vidhan Sabha, the General Post Office and its park: Gandhi's arch, the fountain and Sardar Patel's canopy |
| `univ.js` | Lucknow University: Canning College and its quadrangle, the gates, Lal Baradari, the canal and bridge, Tagore Library, science blocks, hostels, sports grounds and campus roads |
| `chhota.js` | Chhota (Husainabad) Imambara: the hall, tank and iron bridge, the two tombs, Husainabad mosque, main gate and arcades, gardens, and the two Husainabad gates over the road |
| `bara.js` | Bara Imambara: the hall, raised garden court, Asfi mosque, royal stepwell (walk down to the water), both gates and the first court |
| `line1.js` | The metro line as it looks today, part 1: airport terminals, Amausi market, showrooms and towers up to Transport Nagar; painted pillars along the whole line |
| `line2.js` | The metro line as it looks today, part 2: Transport Nagar, Krishna Nagar and Singar Nagar shop by shop, walls, petrol pumps, rail bridge, kerb railings |
| `line3.js` | The metro line as it looks today, part 3: Singar Nagar to Alambagh and its bus station: shops both sides, vegetable and cloth markets, the mall front, bus terminal gate and parked buses |
| `line4.js` | The metro line as it looks today, part 4: Alambagh Bus Station through Mawaiya and Durgapuri to Charbagh: painted railway walls and sheds, the cutting, the band shops, V-Mart, water tower, bus terminal, hotels, and the hedge between green railings under the line |
| `line5.js` | The metro line as it looks today, part 5: Charbagh to Hussainganj: children's murals, the yellow building, IndianOil, arched hotel, Vikas Deep, IAS Tower, Shakuntala Residency, V-Mart, Golden Tulip, and the maroon railing in the middle |
| `line6.js` | The metro line as it looks today, part 6: Hussainganj crossing to the edge of Hazratganj: hotels and stalls, Burlington, Sachivalaya station forecourt, petrol pumps, the office walls, the white walls opposite Vidhan Sabha, the brick shops, the hoop railing and the crossing corner |
| `line7.js` | The metro line as it looks today, part 7: edge of Hazratganj to the Gomti bridge: the co-operative bank tower, the arch-panel wall, the BSNL clock building, GPO park, the stadium shops, Parivartan Chowk and both sides of University Road. Also holds the shared kit (`LN7`) that the parts further north use |
| `line8.js` | The metro line as it looks today, part 8: University Road past Vishwavidyalaya station: old brick wall and ATM, IndianOil pump, flats, the long painted clean-city wall, Colvin Taluqdars' College gate, the station side, castor-bush walls with hoardings, the white column gate and glass tower |
| `line9.js` | The metro line as it looks today, part 9: Babuganj, the police lines gate, IT crossing, Indraprastha Estate, the wall with village scenes, IT College's grey wall and stone gates, the police office, nursing home, used-car lot, IndianOil and the houses of Faizabad Road |
| `line10.js` | The metro line as it looks today, part 10: Nishatganj's houses, hotels, music and tailor shops beside the flyover, the girls' college with its painted wall and balusters, book and shoe shops, the two malls, medicine shops, clinics, Badshah Nagar railway station, IndianOil, the shady wall and the banyan shrine |
| `line11.js` | The metro line as it looks today, part 11: the city forest park gate and fence, the riverbank works at Kukrail, the red bazaar block, Honda, the curved mall, furniture, coaching and ply shops, raised shops with stairs, tree stalls, Lekhraj market's white blocks behind parked cars, the cloth houses |
| `line12.js` | The metro line as it looks today, part 12: Bhootnath market, the long factory wall with painted advertisements under trees, the police station, petrol pumps, the training institute with its fountain and aeroplane, Indira Nagar's car showrooms, iron and steel dealers |
| `line13.js` | The metro line as it looks today, part 13, the last: Polytechnic crossing with its low market and foot-bridge tower, the college and shops across the green strip, villas and cycle shops, Munshipulia's eating houses, red stone temple, weathered flats, fruit sellers, government quarters, bed frames for sale |
| `roads.js`, `road1.js` to `road4.js` | The real streets, stretch by stretch; `roads.js` says how a stretch plugs in |
| `flyover.js` | The raised roads: Nishatganj, Polytechnic and Munshipulia flyovers and the Gomti bridge |
| `gomti.js` | The Gomti riverfront from Hanuman Setu to the weir below the riverfront park: stone embankment, promenade and cycle track on both banks, ghats, lamps, benches and trees, the raised Nishatganj, Lohia Path and Ambedkar bridges, the barrage |
| `gomtimap.js`, `gomtipark.js` | Park outlines along the river (generated by `tools/gomti.py`, do not edit by hand) and what stands on them: Gomti Riverfront Park with gate, fountain and open-air theatre, the lawns and paths of the other riverside parks and Lohia Park, and Ambedkar Memorial Park with its domed monument, halls and avenue of 62 stone elephants |
| `jm.js` | Janeshwar Mishra Park in Gomti Nagar Extension and the way to it: Vikramaditya Marg over the New Gomti Bridge, G20 Road and Marine Drive opened to traffic; the park wall and paid gates, both lakes, every mapped footpath and footbridge, the long palm walk, round plaza with the flagpole, red running tracks, pier and boats, aircraft, locomotive, pavilions, play areas. Its inner layout (`JM.map`) is written by `tools/jmpark.py` from `tools/osm/jmpark.json`. Start place "Janeshwar Mishra Park" |
| `neebu.js` | Neebu (Nimbu) Park beside Rumi Gate and Bara Imambara: railed wall, three gates, ticket window, walks, lemon fountain, play corner, shelter, canteen, sellers' carts, e-rickshaw stand; and the Neebu Park to Haiderganj flyover, raised with its ramps and piers. Start place "Neebu Park" |
| `ganjnorth.js` | Famous places north of Hazratganj: Sikandar Bagh (old gateway, walled garden, two bastions), the botanical garden of NBRI (gate, drives, lily pond, glasshouse, about 1,300 trees), Shah Najaf Imambara (gateway, court, white domed hall), Sahara Ganj mall (glass front, forecourt, car park) and Shaheed Smarak on the Gomti bank (white tower, lawns, esplanade). Five start places |
| `chowk.js` | Chowk bazaar: the lane from Gol Darwaza to Akbari Gate, both gates, and what the shops put out in the lane |
| `ganj.js` | Hazratganj market street: ivory arcades, shop boards, clock tower, railings, lamps and benches |
| `game.js` (`START`) | The list of starting places on the start screen: name, where you stand, what you face |
| `roam.js` | Walking, camera, solid buildings, getting into vehicles, metro entrances |
| `anim.js`, `hero.js`, `sanjay.js` | Player movement sampled from Mixamo files, and the player's body |
| `crowd.js`, `kurta.js`, `people.js` | People on the footpaths: seven kinds of men and women, coloured one by one. The mix, sizes and colours are in the table at the top of `crowd.js` |
| `lucknow.js` | How each part of Lucknow looks: building fronts, shop boards, paving, kerbs, road wear, name and direction boards. Shop names are invented |
| `plants.js` | Trees with real branches and leaf sprays, wind, blades of grass near the player, earth borders round lawns, leaves on hedges and potted bushes |
| `jawa.js`, `street.js`, `vespa.js`, `cruiser.js` | The four two-wheelers to choose from: Jawa, street bike, Vespa scooter, cruiser, each in three levels of detail |
| `tuktuk.js` | The auto-rickshaw model and its picture |
| `skies.js` | Five photographed skies from Poly Haven (CC0, no credit needed): morning, afternoon, sunset, night, rain |
| `streetpics.js` | Photo textures of tar, broken road, pavers, plaster and brick from Poly Haven (CC0, no credit needed), made small |
| `light.js` | Clouds and stars, daylight taken from the sky, soft shade in corners, plaster and window glass on walls, rain streaks and dirt on walls, cracks and patches on roads |
| `vehicles.js` | The thirteen drivable vehicles: shapes, handling, engine and horn sounds |
| `fleet.js` | Traffic and parked vehicles: many copies of the detailed models, simplified with distance |
| `ride.js`, `anim-ride.js` | The player opening doors, getting in, sitting at the controls and getting out |
| `gps.js` | Street map, routes and turn directions |
| `jobs.js` | Rides, deliveries, missions, money and saving |
| `hud.js` | The screen while walking and driving in the city: round turning map, a speedometer face for each kind of vehicle, street and place names, the next turn, money and the E prompt. Menus, metro driving and stations keep their own screen |
| `crash.js` | Collisions and damage: loose things by the kerb that fly when hit, people who step aside or fall and get up, dents, steam and smoke, a worn engine, the mechanic on X, and all the crash sounds |
| `median.js` | Room for the metro pillars: moves the carriageways apart under the viaduct so the pillars stand on a divider, slides pillars out of crossings, and puts a kerbed island under any pillar still on tar. `tools/pillartest.js` counts where every pillar stands |
| `parking.js` | Moves every parked bike, car, auto and cart that stands on a driving lane out to the roadside when the street opens; removes the few with no free place. |
| `voice.js` | Voices: Hindi shouts from walkers and drivers (near miss, horn, bump, a rider you knocked over, blocking the road) and the mission lines spoken aloud, from 321 recorded clips in [`voice/`](../voice/) (6.7 MB, Microsoft Edge's online neural voices, made by `tools/voicegen.py`). Lines without a clip, such as food orders, use the browser's own speech. "Voices on/off" sits beside the sound button |
| `career.js` | Metro driver duties |
| `surface.js` | Fine detail on asphalt, footpaths, concrete and vehicle paint, and how they look when wet. Textures are made in code |
| `fx.js` | The picture itself: glow round lamps and signs, motion blur, weather, slow motion, graphics settings |
| `water.js` | Ripples in puddles from wheels, feet and rain, and the mirror picture on wet roads |
| `suspension.js` | Springs and dampers on every wheel, body roll and dip, road bumps, painted speed breakers |
| `traffic.js` | How other drivers behave: following distance, lane changes, overtaking, giving way, indicators |
| `particles.js` | Rain, spray, dust, exhaust smoke, tyre smoke and sparks |
| `bikeview.js` | The rider's own view on a motorbike: bars, hands, speedometer, live mirrors |
| `east.js` | Lucknow Zoo with the State Museum, La Martiniere College with the Lat in its lake, and Dilkusha Kothi with its garden. Its map block is written by `tools/east.py` from `tools/osm/east.json` |
| `west.js` | King George's Medical University (KGMU), Aminabad market and the Aishbagh Eidgah |
| `animals.js` | The tonga horse and the street cow, and the tongas that trot in traffic |
| `anim-more.js` | More movements sampled from Mixamo: fighting, sitting, waving and everyday moves. Made by `tools/characters/mk_more.py` |
| `chars.js`, `charpage.js` | The list of characters a player can pick, and the page on the start screen where you pick one |
| `claudia.js`, `kurtaman.js`, `salwar.js`, `sheru.js`, `police.js` | The bodies of Claudia, Rehan, Faraz, Sheru Bhai and the police inspector (the inspector is for the game's own police only) |
| `zaz.js`, `coupe.js` | The vintage car and the sports coupé. `zaz.js` also holds `carPack()`, which unpacks the downloaded cars and buses |
| `townbus.js`, `erga.js`, `coach.js` | The city bus, the low-floor bus and the coach |
| `cops.js` | Police officers, patrols and the wanted level: one to five stars, chases, roadblocks, fines |
| `fight.js` | Fighting on foot: punches, kicks, blocking, health, and people who hit back |
| `emote.js` | The wheel of moves on Z: waving, dancing, sitting and more |
| `net.js` | Multiplayer in the browser: sends your position, draws the other players, shows who is in the room |
| `friends.js` | The "Play with friends" part of the start screen: create or join a room, copy the invite link |
| `me.js` | An optional personal avatar. `server.js` hands it out only with `DEV=1`, so one 404 in the console is expected otherwise; the game runs normally without it |

## Tools and tests

| File | What it does |
|---|---|
| `tools/serve.py` | Small local server that always hands out the newest files. Single player only |
| `tools/bake.py` | Rebuilds `js/mapdata.js` from the OpenStreetMap extracts in `tools/osm/` |
| `tools/oldcity.py` | Rebuilds `js/oldmap.js` from `tools/osm/oldcity.json` |
| `tools/gomti.py`, `tools/jmpark.py`, `tools/east.py` | Write the map data of the riverside parks, Janeshwar Mishra Park, and the zoo, La Martiniere and Dilkusha |
| `tools/line.py`, `tools/track.py` | Used by `bake.py` to work out the metro line |
| `tools/voicegen.py` | Makes the voice clips in `voice/` |
| `tools/characters/` | The scripts that made `anim.js`, `anim-ride.js`, `sanjay.js`, `kurta.js` and `people.js` from the downloaded files (`p0.py` to `p3.py`, in that order; 0 and 2 run in Blender), and the later characters (`autorig.py`, `mk_static.py`) |
| `tools/vehicles/` | Blender and Python scripts that slim downloaded cars and buses for the game |
| `tools/check/` | Browser scripts used to check and photograph the streets |
| `tools/selftest.js` | Drives whole metro trips at high speed to check the game |
| `tools/paxtest.js` | Walks whole passenger trips |
| `tools/roamtest.js` | Checks station entrances, solid walls and a metro trip in the open city. Needs `paxtest.js` |
| `tools/pillartest.js` | Counts where every metro pillar stands |
| `tools/vehtest.js` | Measures how the vehicles handle |
| `tools/jobstest.js` | Checks rides, deliveries and missions |
| `tools/copstest.js` | Checks the police |
| `tools/gpstest.js` | Checks the route finder; runs in Node, without a browser |
| `tools/view.js` | Draws still frames for checking looks |

See [Tests](../README.md#tests) for how to run them.
