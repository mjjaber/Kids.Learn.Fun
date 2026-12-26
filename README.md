# Kids Learn Fun

**Mango and the Sky Egg**: a 3D learning adventure for phones and tablets (demo).

Run around a floating island, then play three worlds: a math space race, a
spelling game with letter bubbles, and a light-bending puzzle. Coins buy hats
and fur colours. Three wins hatch a baby dragon.

## Run it
There is no build step. Serve the folder and open it:

    npm start        # http://localhost:8080
    npm test         # checks the questions, puzzles and shop rules

It also works on any static host, such as GitHub Pages.

## Controls
Touch the ground to run there. Everything else is a tap. Arrow keys work on a computer.

## Where things are
| File | What it holds |
|---|---|
| `src/logic.js` | Questions, word lists, puzzle generator, shop prices. **Edit content here.** |
| `src/hub.js` | The island, portals, egg and hatching |
| `src/run.js`, `src/bay.js`, `src/cave.js` | The math, spelling and puzzle worlds |
| `src/things.js` | The 3D pictures for spelling words |
| `src/mango.js` | Mango, hats, the dragon |
| `src/engine.js`, `src/kit.js` | Renderer, effects and building blocks |
| `src/audio.js`, `src/save.js`, `src/ui.js` | Sound and voice, saved progress, buttons |

Add `?q=low` or `?q=high` to the address to force a graphics level.
See `PLAN.md` for the design and next steps. Progress is saved only on the device; nothing is sent anywhere.

Uses [three.js](https://threejs.org) (MIT) and the Lilita One font (OFL), both in `vendor/`.
