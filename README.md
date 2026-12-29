# Kids Learn Fun

**Mango and the Magic Door**: a 3D learning adventure for phones and tablets (demo).

Seven islands, 29 games and a finale. It is made for ages 8 and up. The first win in each game
gives a key, and the keys of an island open the door to the next one. The islands differ in
look and in the kind of games, not in difficulty: that depends only on the age group.

| Island | Games | Keys |
|---|---|---|
| **Sky Island** | Comet Run, Bubble Bay, Gem Blast, Hungry Monster, Lily Hop, Word Catch, Match Up | 5 |
| **Glow Land** | Clock Tower, Pizza Party, Word Train, Opposites, Singing Mushrooms | 5 |
| **Frost Peaks** | Snow Slalom, Snowball Fight, Ice Slide, Code Breaker | 4 |
| **Dragon Volcano** | Meteor Storm, Word Forge, Angle Cannon, Lava Pipes | 4 |
| **Coral Deep** | Pearl Market, Deep Dive, Robo Sub | 3 |
| **Dino Jungle** | Fossil Dig, Dino Stomp, Who Am I? | 3 |
| **Star Kingdom** | Constellations, True or False, Planet Math | 3 |

The last door leads to the battle with the Shadow King, and winning it starts a huge party
that stays on the island for good.

Besides the games:
- **Friends in need.** Six characters turn up on the islands. Find what they lost, solve two puzzles, get a rare prize.
- **Medals.** Every game has bronze, silver and gold.
- **Shop.** Hats, fur, wings, trails, rides and pets, up to a 50000-coin dragon to ride. Some can only be won.
- **Mango's house** to decorate, and pets that grow when fed and help you. Eggs hatch after three wins.
- **Today**: a gift and three small missions each day. **Sticker book**: friends, sea animals, fossils, secrets.
- **For grown-ups** (settings button): age group, progress per skill, and a way to open any island straight away.

## Run it
There is no build step. Serve the folder and open it:

    npm start        # http://localhost:8080
    npm test         # checks the questions, puzzles, path-finding and shop rules

It also works on any static host, such as GitHub Pages.

## Controls
Touch the ground to run there. Everything else is a tap. Arrow keys work on a computer.

Every game opens with a short how-to-play card the first time; the ? button brings it back (`src/howto.js`).

Up to eight players share a device. Each has a name, a face and a save of their own (`src/save.js`, `src/players.js`); the first player keeps the save from before there were players. Saves stay in the browser.

## Where things are
| File | What it holds |
|---|---|
| `src/logic.js` | Questions, word lists, clues, sentences, shop prices. **Edit content here.** |
| `src/logic2.js`, `src/words.js` | The same for Frost Peaks, Dragon Volcano and Star Kingdom |
| `src/logic3.js` | The same for Coral Deep, Dino Jungle and the friends' puzzles |
| `src/rewards.js` | Medals, chests, pet powers, missions, stickers, furniture, skills. **Edit prices here.** |
| `src/hub.js` | All islands: places, land, sky, walking, keys (`WORLDS` and `AIR` hold what differs) |
| `src/lands.js` | The five newer islands: colours, plants, landmarks, characters |
| `src/door.js` | The doors, the giant treasure and the keys |
| `src/glowland.js` | Mushrooms and crystals of Glow Land |
| `src/intro.js` | The opening story, the hands-on lesson, and the arrival on each island |
| `src/run.js`, `src/bay.js`, `src/blast.js` | The math race, spelling and Gem Blast |
| `src/minis.js` | Hungry Monster, Lily Hop, Word Catch, Match Up |
| `src/glowgames.js` | Clock Tower, Pizza Party, Word Train, Opposites, Singing Mushrooms |
| `src/frost.js`, `src/lava.js`, `src/star.js` | The eleven games of those three islands |
| `src/coral.js`, `src/dino.js` | The six games of Coral Deep and Dino Jungle |
| `src/quests.js`, `src/house.js` | Friends who need help, and Mango's house |
| `src/things.js` | Models of animals, fossils, friends, food |
| `src/boss.js`, `src/party.js` | The battle with the Shadow King, and the party |
| `src/path.js` | How Mango walks around things |
| `src/mango.js` | Mango, hats, the pet dragon |
| `src/engine.js`, `src/kit.js` | Renderer, effects and building blocks |
| `src/audio.js`, `src/save.js`, `src/ui.js`, `src/extras.js` | Sound and voice, saved progress, buttons and screens |

## The voice
Every spoken line is a recording in `voice/`, made ahead of time with
[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), an open voice model.
Nothing is sent anywhere while playing. After changing any spoken text, record the new
lines with the two commands at the top of `tools/make-voice.py` (`tools/voice-takes.json` lists the short words that need a special take). A line without a
recording is read by the device's own voice instead; `npm test` lists any that are missing.

Add `?q=low` or `?q=high` to the address to force a graphics level.
See `PLAN.md` for the design and next steps. Progress is saved only on the device; nothing is sent anywhere.

Uses [three.js](https://threejs.org) (MIT) and the Lilita One font (OFL), both in `vendor/`.
