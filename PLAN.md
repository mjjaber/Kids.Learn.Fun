# Mango & the Sky Egg: demo plan

A learning adventure in the spirit of JumpStart, rebuilt for phones and tablets.

## The idea in one breath
Mango, a fuzzy little creature, lives on a floating island with a sleeping egg.
The egg needs three lights to wake up. Each light is won in a different world,
and each world teaches one thing. Wake the egg and a baby dragon hatches and
follows you around.

## What is in the demo
| Place | Teaches | How it plays |
|---|---|---|
| Sky Island (hub) | - | Touch the ground and Mango runs there |
| Comet Run | Math | Surf a track in space, steer through the gate with the right answer |
| Bubble Bay | English | Spell what you see by popping letter bubbles in order |
| Crystal Cave | Puzzles / logic | Turn mirrors to bend a light beam into the crystals |
| Hat Shop | Saving and spending | Coins buy hats and fur colours |

## Rules the design follows
1. **One finger.** Every world works with tap or drag. No virtual joystick.
2. **One job on screen.** Never more than one question and one big button.
3. **No reading needed.** Prompts are spoken aloud as well as shown.
4. **No game over.** A wrong answer costs nothing; the same question returns, with a hint.
5. **It adapts.** Pick an age (4-5, 6-7, 8+), then it gets harder or easier as you play.
6. **Learning is the mechanic.** The answer steers the board or bends the beam; it is not a quiz popup.

## Graphics
Three.js / WebGL2, everything modelled in code (no downloads, loads fast):
shell-rendered fur, wind-blown grass that parts around Mango, HDR bloom,
miniature-style depth blur, real-time shadows, shader skies, water and portals.
Resolution lowers itself automatically on slower devices.

## Build steps
1. Engine: renderer, post effects, input, sound, saving
2. Mango, the hub island and the egg
3. The three learning worlds
4. Coins, shop, hatching
5. Automated tests of the learning logic, and a played-through check on phone and tablet sizes

## If we continue
- More worlds (telling time, money, phonics, geography, science) and story chapters
- Pets that grow, a house to decorate, daily surprises
- Recorded voice acting and composed music in place of synthesised ones
- Parent area with progress per skill, and several child profiles
- Accounts and cloud saves (needs children's-privacy review: COPPA / GDPR-K)
