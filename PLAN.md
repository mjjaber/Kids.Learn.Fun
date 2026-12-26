# Mango & the Sky Egg: demo plan

A learning adventure in the spirit of JumpStart, rebuilt for phones and tablets.

## The idea in one breath
Mango, a fuzzy little creature, lives on a floating island with a sleeping egg.
The egg needs three lights to wake up. Each light is won in a different game,
and each game teaches one thing. Wake the egg and a baby dragon hatches and
follows you around. Win all seven lights and it grows up.

## What is in the demo
| Place | Teaches | How it plays |
|---|---|---|
| Sky Island (hub) | - | Touch the ground and Mango runs there; seven portals and seven treasure chests to find |
| Comet Run | Math | Chase a star down three roads, one skill each; steer through the right answer |
| Bubble Bay | English | Spell what you see by popping letter bubbles in order |
| Hungry Monster | Adding up | Feed it food that adds up to exactly its number |
| Lily Hop | Counting in steps | Hop across the pond on the next number |
| Letter Catch | First and last letters | Catch falling things that start (or end) with the letter |
| Word Pairs | Reading | Flip cards to match a picture with its word |
| Toy Builder | Shapes / space | Drag shapes into an outline; the finished toy comes alive |
| Hat Shop | Saving and spending | Coins buy hats, fur and dragon colours, from 150 to 5000 coins |

## How it starts
A half-minute story, told by Mango: the island, the egg with a dragon dreaming inside, the
magic doors, and a light flying home after a win. Then a pointing hand teaches two things by
doing them: tap the ground to walk, tap a door to play. It can be skipped, and watched again
from the settings.

## Rules the design follows
1. **One finger.** Every world works with tap or drag. No virtual joystick.
2. **One job on screen.** Never more than one question and one big button.
3. **No reading needed.** Prompts are spoken aloud as well as shown.
4. **Colour means subject.** Pink is math, blue is English, orange is building. Scenery stays quiet; an arrow shows the next place to go.
5. **No game over.** A wrong answer costs nothing; the same question returns, with a hint.
6. **It adapts.** Pick an age (4-5, 6-7, 8+), then it gets harder or easier as you play.
7. **Learning is the mechanic.** The answer steers the board or builds the toy; it is not a quiz popup.

## Graphics
Three.js / WebGL2, everything modelled in code (no downloads, loads fast):
shell-rendered fur, wind-blown grass that parts around Mango, HDR bloom,
miniature-style depth blur, real-time shadows, shader skies, water and portals.
Resolution lowers itself automatically on slower devices.

## Build steps
1. Engine: renderer, post effects, input, sound, saving
2. Mango, the hub island and the egg
3. The seven learning games
4. Coins, shop, hatching
5. Automated tests of the learning logic, and a played-through check on phone and tablet sizes

## If we continue
- More worlds (telling time, money, phonics, geography, science) and story chapters
- Pets that grow, a house to decorate, daily surprises
- A voice actor for Mango, and composed music
- Parent area with progress per skill, and several child profiles
- Accounts and cloud saves (needs children's-privacy review: COPPA / GDPR-K)
