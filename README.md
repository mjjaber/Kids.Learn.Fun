# Kids Learn Fun

**Mango and the Magic Door**: a 3D learning adventure for phones and tablets (demo).

Five islands, 23 games and a finale. It is made for ages 10 and up. The first win in each game
gives a key, and the keys of an island open the door to the next one. The islands differ in
look and in the kind of games, not in difficulty: that depends only on the age group.

| Island | Games | Keys |
|---|---|---|
| **Sky Island** | Comet Run, Bubble Bay, Gem Blast, Hungry Monster, Lily Hop, Word Catch, Match Up | 5 |
| **Glow Land** | Clock Tower, Pizza Party, Word Train, Opposites, Singing Mushrooms | 5 |
| **Frost Peaks** | Snow Slalom, Snowball Fight, Ice Slide, Code Breaker | 4 |
| **Dragon Volcano** | Meteor Storm, Word Forge, Angle Cannon, Lava Pipes | 4 |
| **Star Kingdom** | Constellations, True or False, Planet Math | 3 |

The last door leads to the battle with the Shadow King, and winning it starts a huge party
that stays on the island for good.

Coins and treasure chests pay for hats, fur colours and pet dragons.
Grown-ups can open any island straight away from the settings button.

## Also here: Rest in Fruit
`jungle/` is a separate 2D platform game (demo) with **cartoon gore, for teens and adults**. The
learning game does not link to it. Open `http://localhost:8080/jungle/`. The title and pause screens
can switch the blood to stuffing. Four worlds
with a boss each, six animals with their own ability, and 26 ways to die. It is also served from
Pocket Arcade (`mjjaber.github.io/rest-in-fruit/`); copy the files there after a change, with the font
path set to `lilita.woff2`.

| File | What it holds |
|---|---|
| `jungle/levels.js` | The four levels. **Edit levels here.** |
| `jungle/sim.js`, `jungle/boss.js` | Physics, monsters, traps, abilities; the bosses |
| `jungle/art.js`, `jungle/themes.js` | Animals, monsters and bosses; the look of each world |
| `jungle/deaths.js` | The death scenes |
| `jungle/main.js`, `jungle/sound.js` | The loop and menus; the sound |

A bot (`tests/jungle-bot.js`) plays every level to the end without any animal's ability.

## Run it
There is no build step. Serve the folder and open it:

    npm start        # http://localhost:8080
    npm test         # checks the questions, puzzles, path-finding and shop rules

It also works on any static host, such as GitHub Pages.

## Controls
Touch the ground to run there. Everything else is a tap. Arrow keys work on a computer.

## Where things are
| File | What it holds |
|---|---|
| `src/logic.js` | Questions, word lists, clues, sentences, shop prices. **Edit content here.** |
| `src/logic2.js`, `src/words.js` | The same for the three newer islands |
| `src/hub.js` | All islands: places, land, sky, walking, keys (`WORLDS` and `AIR` hold what differs) |
| `src/lands.js` | The three newer islands: colours, plants, landmarks, characters |
| `src/door.js` | The doors, the giant treasure and the keys |
| `src/glowland.js` | Mushrooms and crystals of Glow Land |
| `src/intro.js` | The opening story, the hands-on lesson, and the arrival on each island |
| `src/run.js`, `src/bay.js`, `src/blast.js` | The math race, spelling and Gem Blast |
| `src/minis.js` | Hungry Monster, Lily Hop, Word Catch, Match Up |
| `src/glowgames.js` | Clock Tower, Pizza Party, Word Train, Opposites, Singing Mushrooms |
| `src/frost.js`, `src/lava.js`, `src/star.js` | The eleven games of the newer islands |
| `src/boss.js`, `src/party.js` | The battle with the Shadow King, and the party |
| `src/path.js` | How Mango walks around things |
| `src/mango.js` | Mango, hats, the pet dragon |
| `src/engine.js`, `src/kit.js` | Renderer, effects and building blocks |
| `src/audio.js`, `src/save.js`, `src/ui.js` | Sound and voice, saved progress, buttons |

## The voice
Every spoken line is a recording in `voice/`, made ahead of time with
[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), an open voice model.
Nothing is sent anywhere while playing. After changing any spoken text, record the new
lines with the two commands at the top of `tools/make-voice.py` (`tools/voice-takes.json` lists the short words that need a special take). A line without a
recording is read by the device's own voice instead; `npm test` lists any that are missing.

Add `?q=low` or `?q=high` to the address to force a graphics level.
See `PLAN.md` for the design and next steps. Progress is saved only on the device; nothing is sent anywhere.

Uses [three.js](https://threejs.org) (MIT) and the Lilita One font (OFL), both in `vendor/`.
