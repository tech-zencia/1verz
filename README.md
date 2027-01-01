# 1verz

**Lucknow, India, as a 3D browser game.** Drive the metro across the city, or step out and explore the streets on foot, by bike, car, auto-rickshaw or bus, alone or with friends.

It is written in plain JavaScript with [three.js](https://threejs.org/). There are no packages to install and no build step. The metro line, main streets and landmarks are laid out from OpenStreetMap data; ordinary shops, and their names, are made up.

| | |
|---|---|
| ![A horse-drawn tonga trotting past old shopfronts near the Husainabad Clock Tower](pictures/animals-tonga-trotting.jpg) | ![A police car with its lights on chasing a white hatchback through Hazratganj at night](pictures/police-night-chase.jpg) |
| *A tonga near the Husainabad Clock Tower* | *A police chase in Hazratganj at night* |
| ![A wide road running beneath the metro viaduct, with a painted pillar on the divider](pictures/pillars-transport-nagar-divider.jpg) | ![Another player, with their name above them, riding a motorbike in front of Rumi Gate](pictures/multiplayer-friend-on-bike.jpg) |
| *Under the metro line at Transport Nagar* | *Riding with a friend at Rumi Gate* |

[Features](#features) · [Quick start](#quick-start) · [Controls](#controls) · [Multiplayer](#multiplayer) · [Project structure](#project-structure) · [Tests](#tests) · [Contributing](#contributing) · [Credits](#credits) · [License](#license)

## Features

**Metro**

- 21 stations over about 23 km, from CCS Airport to Munshipulia, four of them underground
- Drive the train yourself with power, brakes, doors, speed limits, a timetable and a score, or watch the autopilot
- Travel as a passenger: buy a ticket, go through the gates, board and ride
- A driver career of twelve duties with stuck doors, red signals, track work, wet rails and fog

**Open city**

- More than 50 starting places, including Rumi Gate, Bara Imambara, Hazratganj, Charbagh, the Gomti riverfront and Lucknow Zoo
- Thirteen vehicles to drive: hatchback, saloon, vintage car, sports coupé, four two-wheelers, auto-rickshaw, e-rickshaw and three buses
- Rickshaw rides, food deliveries and eight story missions that earn money, saved in your browser
- A street map with routes and turn-by-turn directions
- Traffic, pedestrians, collisions and vehicle damage, and a police wanted level of one to five stars
- Times of day from morning to night, winter fog, rain and wet roads
- Hindi street voices, and seven characters to play as

**Multiplayer**

- Private rooms for up to eight players, joined by link or five-letter code

## Quick start

You need a recent desktop version of Chrome, Edge or Firefox with 3D graphics (WebGL). Loading can take up to half a minute while the city is built.

```sh
git clone https://github.com/tech-zencia/1verz.git
cd 1verz
```

Then pick one way to run it:

| Way | Needs | Command | Open | Multiplayer |
|---|---|---|---|---|
| Game server | [Node.js](https://nodejs.org/) (22 is used in the Dockerfile) | `node server.js` | http://localhost:8140 | Yes |
| Simple file server | Python 3 | `python tools/serve.py` | http://localhost:8137 | No |
| No server | Nothing | Open `index.html` in the browser | | No |

On Windows, double-clicking `Play Lucknow.bat` starts the Python server and opens the game.

To use another port, add it to the command, for example `node server.js 3000`. `server.js` also reads the `PORT` environment variable.

### Docker and Cloud Run

```sh
docker build -t lko-game .
docker run --rm -p 8080:8080 lko-game
```

Then open http://localhost:8080. The [Dockerfile](Dockerfile) also has the command for Google Cloud Run. Run a single instance only, because rooms are kept in the server's memory.

## Controls

The pause card (**P**) lists the main keys while you play. On touch screens, a walking stick and action button appear.

### On foot and in vehicles

| Key | Action |
|---|---|
| W A S D | Walk or drive |
| Mouse | Look around: drag, or click to capture the mouse |
| Wheel | Camera distance |
| Shift | Run |
| Space | Jump, or handbrake in a vehicle |
| E | Get in or out, talk, use things |
| C | First person, or the rider's view on a two-wheeler |
| H | Horn |
| R | Put the vehicle back on the road |
| X | Call the mechanic while in a vehicle |
| J | Jobs |
| M | City map; click it to set a target |
| 1, 2 | Punch, kick |
| Q | Block (hold) |
| 3, 4, 5 | Sit or stand, wave, hands up |
| Z | Wheel of moves (hold) |
| P | Pause |

### Driving the metro

| Key | Action |
|---|---|
| W / ↑, S / ↓ | More power, more brake |
| X | Coast |
| Space | Emergency brake |
| D | Doors |
| H | Horn |
| C | Change camera |
| A | Autopilot |
| F | Fast forward, on autopilot |
| M | Big map |
| P | Pause |

As a passenger, walk with W A S D, use things with **E**, and press **F** to fast forward while waiting or riding.

### Graphics and weather

In the open city: **G** changes graphics, **N** weather (clear, after rain, rain), **T** slow motion and **B** motion blur. The same settings are on the pause card, and graphics and weather are also on the start screen.

- **Low:** the plain picture, no shadows, no effects. For slow computers
- **Medium:** everything on, in lighter form. Motion blur turns itself on only while the game runs fast enough
- **High:** sharper reflections and mirrors, more rain and spray, motion blur always on

## Multiplayer

1. Start the game with `node server.js` and open it in the browser.
2. Under **Play with friends**, type your name and press **Create a room**.
3. Press **Copy invite link** and send it, or share the five-letter code.
4. Everyone presses **Explore the city** to meet in the street.

Your friends must be able to reach your server. A `localhost` link works only on your own computer: on a home network, open the game at your computer's network address, such as `http://192.168.1.20:8140`, before copying the link.

Players see each other walk, ride, drive, fight and use moves. Traffic, pedestrians, trains, police, jobs and money are separate for each player. Rooms hold eight players and live in memory, so a restart empties them. Players who stand still for five minutes leave the room until they move again.

## Project structure

| Path | What |
|---|---|
| [index.html](index.html) | The page: start screen, HUD and styles |
| [js/](js/) | All game scripts, map data and packed models |
| [server.js](server.js) | File server and multiplayer rooms, with no dependencies |
| [voice/](voice/) | Recorded voice clips |
| [tools/](tools/) | Map, vehicle and character converters, and the tests |
| [pictures/](pictures/) | Screenshots from building and testing |

[docs/FILES.md](docs/FILES.md) describes every game script. [tools/ROAM.md](tools/ROAM.md) explains how the open city scripts work together.

With `node server.js`, the browser console shows one 404 for `js/me.js`. This is expected: it is an optional personal avatar that the server does not hand out, and the game runs normally without it.

## Tests

The route finder test runs in Node:

```sh
node tools/gpstest.js
```

The others run inside the game. Start the server with the `tools/` folder switched on:

```sh
DEV=1 node server.js                  # macOS, Linux, Git Bash
$env:DEV=1; node server.js            # Windows PowerShell
```

Open http://localhost:8140, wait for the city to finish loading, then load a test in the browser console and call it:

```js
const load = f => new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src: '/tools/' + f, onload: ok, onerror: no })));
await load('selftest.js');
selftest(9, 12);   // drive the metro from Charbagh to Hazratganj
```

| File | Call | Checks |
|---|---|---|
| `selftest.js` | `selftest(from, to)` | A whole metro trip, station numbers 0 to 20 |
| `paxtest.js` | `paxtest(from, to)` | A whole passenger trip |
| `roamtest.js` | `roamtest()` | Station entrances, solid walls and a metro trip. Load `paxtest.js` first |
| `pillartest.js` | `pillartest()` | Where every metro pillar stands |
| `vehtest.js` | `vehTest()` | How the vehicles handle |
| `jobstest.js` | `await jobstest()` | Rides, deliveries and missions. Known issue: it currently stops with an error partway through the missions |
| `copstest.js` | `await copsBoot(); copsBust()` | The police. Open the game with `?cops` at the end of the address |

Reload the page between tests.

## Contributing

Bug reports, corrections to places and pull requests are welcome.

- Open an issue before a large change, so the approach can be agreed first.
- Game scripts are plain browser scripts that share one global scope, so load order in `index.html` matters. Read [tools/ROAM.md](tools/ROAM.md) before changing the open city.
- Do not edit generated files such as `js/mapdata.js` and `js/oldmap.js` by hand. Change the script in `tools/` and run it again.
- Run the tests that cover your change, and say in the pull request which ones you ran.
- For any new model, picture or sound, give its source, author and license, and add it to the credits below and on the start screen.

## Credits

Fan-made, not affiliated with UPMRC.

**Map data** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).

The models below are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), except the coach. Their authors must stay credited wherever the game is shown; the start screen does this.

### Vehicles

| In the game | Model | Author | Changed |
|---|---|---|---|
| Jawa motorbike | [Motorcycle - Custom Bike "JAWA" (LOW-POLY)](https://sketchfab.com/3d-models/motorcycle-custom-bike-jawa-low-poly-13771fe558604aedae09b5157029e790) | kreems | Changed: split into parts, slimmed, lamps, plates, mirrors and dial added |
| Street bike | [Three Cylinder Naked Street Bike](https://sketchfab.com/3d-models/three-cylinder-naked-street-bike-0897a975845647919728095d117a6255) | Jamie Hamel-Smith | Changed: split into parts, slimmed, plates, mirrors and dial added |
| Vespa scooter | [Retro Vespa Scooter](https://sketchfab.com/3d-models/retro-vespa-scooter-d2841db11a87440b990a595c3a3f46d1) | annaandrei | Changed: split into parts, slimmed, plain colours in place of its pictures, plates and dial added |
| Cruiser | [Low Poly Racing Bike](https://sketchfab.com/3d-models/low-poly-racing-bike-24461a66b1b34000ab8cf56f4be8b426) | rautkrutant055 | Changed: split into parts, turned round, resized, slimmed, flat colours in place of its pictures |
| Auto-rickshaw | [Autorikshaw - Indian Tuk Tuk](https://sketchfab.com/3d-models/autorikshaw-indian-tuk-tuk-5775d012693741008acff9dad410e92d) | bhagathartworks | Changed: wheels replaced, glass and mudguard cut free, slimmed, lamps, plates and handlebar added |
| Vintage car | [Car Scene](https://sketchfab.com/3d-models/car-scene-b7b32eaca80d460c9338197e2c9d1408) | toivo | Changed: only the car kept, mirrored to right-hand drive, door and wheel cut free, paint made neutral, slimmed, pictures shrunk |
| Sports coupé | [car for games unity](https://sketchfab.com/3d-models/car-for-games-unity-4d9bbde680fe41349d7ad2b4672a720b) | Unity (shehab house) | Changed: turned round, wheel cut free, number plate and lamp covers removed, slimmed, pictures shrunk |
| City bus | [Generic Town Bus](https://sketchfab.com/3d-models/generic-town-bus-14fe03d792914d51b6c6250b393c44fd) | own.guest | Changed: resized, mirrored, inside and lettering removed, windows darkened, wheel cut free, roof made colourable, slimmed |
| Low-floor bus | [Isuzu Erga Mio bus](https://sketchfab.com/3d-models/isuzu-erga-mio-bus-050e8acd0bbc4da0902a8a874ef10fca) | own.guest | Changed: resized, wheel cut free, slimmed for far away |

The **coach** is [Scania Touring (2026)](https://sketchfab.com/3d-models/scania-touring-2026-24153002d63147b08241d5fa0812478d) by geyges, under the **Sketchfab Standard license**, not CC BY. Changed: mirrored, inside removed, windows darkened, wheel cut free, slimmed, pictures dropped except the wheels.

### Characters

| In the game | Model | Author | Changed |
|---|---|---|---|
| Sanjay, Arjun and Kabir | [indian character Named Sanjay T Pose with Rigged](https://sketchfab.com/3d-models/indian-character-named-sanjay-t-pose-with-rigged-f7d4c862e6ab4627bf20f50f151114b7) | Mrxxx | Changed: skeleton fitted to the movement data, hands relaxed, textures made smaller; recoloured for Arjun and Kabir |
| Claudia | [Claudia Rigged 002](https://sketchfab.com/3d-models/claudia-rigged-002-3d-rigged-business-women-c659bd0accab47c6bbe390cf822a2b92) | Renderpeople | Changed: given a skeleton and fitted to the game's movement data |
| Rehan | [Indian-man-with-blue-clothes](https://sketchfab.com/3d-models/indian-man-with-blue-clothes-7cdbd4f668524e42982acb09cba57152) | Himanshuvaid | Changed: given a skeleton and fitted to the game's movement data |
| Faraz | [Pakistani salwar kameez man 1](https://sketchfab.com/3d-models/pakistani-salwar-kameez-man-1-b093d6b3e9b044c28017e08ae6c1c4a1) | Chenzoss | Changed: slimmed, given a skeleton and fitted to the game's movement data |
| Sheru Bhai | [Sheru Bhai](https://sketchfab.com/3d-models/sheru-bhai-746db666aca24f1fa6ce6d4c2a1150ee) | game_developer_ | Changed: slimmed, given a skeleton and fitted to the game's movement data |
| Police | [Indian Police Man](https://sketchfab.com/3d-models/indian-police-man-43814ac9155b4cb08e1fecdebc7511ae) | ayushcodemate | Changed: slimmed, small pictures, name patch and hidden parts removed, shoes made black, given a skeleton and fitted to the game's movement data |
| Crowd | [Indian Male Character](https://sketchfab.com/3d-models/indian-male-character-a311adcb82a3457db16a548a8d261114) | Kalakar | Changed: cut from 78,000 to about 3,200 triangles, new skeleton, colours varied |
| Crowd | [Modern Indian Woman](https://sketchfab.com/3d-models/modern-indian-woman-830d8ed3236a4221862290b81807f408) | Nodeaxis Interactive | Changed: far fewer triangles, new skeleton, clothes coloured per person; kurti, dupatta and tied hair made for this game |
| Crowd | [Indian Teenager](https://sketchfab.com/3d-models/indian-teenager-b2804b40f671431ca7b5cc53b239175e) | Nodeaxis Interactive | Changed: far fewer triangles, new skeleton, clothes coloured per person |
| Crowd | [Indian Overweight Man Striped Shirt](https://sketchfab.com/3d-models/indian-overweight-man-striped-shirt-0a6adb6858464e3eb4ffcd2a99d7ba91) | Nodeaxis Interactive | Changed: far fewer triangles, new skeleton, clothes coloured per person |
| Crowd | [Indian male metaverse avatar in formal Dress](https://sketchfab.com/3d-models/indian-male-metaverse-avatar-in-formal-dress-6601baa7ba42442799df5b848400ec69) | Aashutosh Dabhade | Changed: far fewer triangles, new skeleton, clothes coloured per person |
| Crowd | [Woman](https://sketchfab.com/3d-models/woman-5ac7e1f0153646539e49c2cb49e08fa1) | dk8026854 | Changed: only the saree and body are used, with the head and arms of "Modern Indian Woman", because the scan looks like a real person; far fewer triangles, new skeleton, clothes coloured per person |

### Other assets

- [three.js](https://threejs.org/) r160, MIT license
- Character movements sampled from [Mixamo](https://www.mixamo.com/)
- Skies and surface textures from [Poly Haven](https://polyhaven.com/), CC0
- Street and mission voices made with Microsoft Edge's online neural voices
- Mukta and Yatra One fonts, loaded from [Google Fonts](https://fonts.google.com/)

## License

No license has been chosen for this project's own code yet. Map data, models and other third-party assets keep the licenses listed under [Credits](#credits).
