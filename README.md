# Kids Learn Fun

**Mango and the Magic Door**: a 3D learning adventure for phones and tablets (demo).

**Sky Island** has seven games: three for math (pink), three for English (blue) and a toy
builder (orange). The first win in each game gives a key. Any five keys open the magic door.

Behind it is **Glow Land**, a glowing night world with five harder games: telling time,
pizza fractions, building sentences, opposites and repeating a melody. Its five keys open
a giant treasure with 500 coins and a glowing fur colour that is not for sale.

Coins and treasure chests pay for hats, fur colours and pet dragons.
Grown-ups can open Glow Land straight away from the settings button.

## Run it
There is no build step. Serve the folder and open it:

    npm start        # http://localhost:8080
    npm test         # checks the questions, toys, path-finding and shop rules

It also works on any static host, such as GitHub Pages.

## Controls
Touch the ground to run there. Everything else is a tap. Arrow keys work on a computer.

## Where things are
| File | What it holds |
|---|---|
| `src/logic.js` | Questions, word lists, sentences, toy shapes, shop prices. **Edit content here.** |
| `src/hub.js` | Both worlds: places, land, sky, walking, keys (`WORLDS` and `AIR` hold what differs) |
| `src/door.js` | The magic door, the giant treasure and the keys |
| `src/glowland.js` | Mushrooms and crystals of Glow Land |
| `src/intro.js` | The opening story, the hands-on lesson, and the arrival in Glow Land |
| `src/run.js`, `src/bay.js`, `src/build.js` | The math, spelling and toy worlds |
| `src/minis.js` | Hungry Monster, Lily Hop, Letter Catch, Word Pairs |
| `src/glowgames.js` | Clock Tower, Pizza Party, Word Train, Opposites, Singing Mushrooms |
| `src/path.js` | How Mango walks around things |
| `src/things.js` | The 3D pictures for words |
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
