# Kids Learn Fun

**Mango and the Sky Egg**: a 3D learning adventure for phones and tablets (demo).

Explore a big floating island with seven different games hidden behind portals:
three for math (pink), three for English (blue) and a toy builder (orange).
Coins and treasure chests pay for hats, fur colours and dragon colours. Three wins
hatch a baby dragon; all seven make it grow up.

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
| `src/logic.js` | Questions, word lists, toy shapes, shop prices. **Edit content here.** |
| `src/hub.js` | The island, portals, egg and hatching |
| `src/intro.js` | The opening story and the hands-on lesson after it |
| `src/run.js`, `src/bay.js`, `src/build.js` | The math, spelling and toy worlds |
| `src/minis.js` | Hungry Monster, Lily Hop, Letter Catch, Word Pairs |
| `src/path.js` | How Mango walks around things |
| `src/things.js` | The 3D pictures for words |
| `src/mango.js` | Mango, hats, the dragon |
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
