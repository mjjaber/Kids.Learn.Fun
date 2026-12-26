# Mango & the Magic Door: demo plan

A learning adventure in the spirit of JumpStart, rebuilt for phones and tablets.

## The idea in one breath
Mango, a fuzzy little creature, lives on a floating island with a big locked door.
There is a whole new world behind it. Every game you win gives a key, and five keys
open the door. The new world looks completely different and its games are harder.

## What is in the demo
| Place | Teaches | How it plays |
|---|---|---|
| **Sky Island** (world 1) | - | Touch the ground and Mango runs there; seven games and seven treasure chests to find |
| Comet Run | Math | Boss chase down three roads, one skill each: ten quick questions, every right answer blasts the rock monster that took the star |
| Bubble Bay | English | Spell what you see by popping letter bubbles in order |
| Hungry Monster | Adding up | Feed it food that adds up to exactly its number |
| Lily Hop | Counting in steps | Hop across the pond on the next number |
| Letter Catch | First and last letters | Catch falling things that start (or end) with the letter |
| Word Pairs | Reading | Flip cards to match a picture with its word |
| Toy Builder | Shapes / space | Drag shapes into an outline; the finished toy comes alive |
| **Glow Land** (world 2) | - | Night, giant glowing mushrooms, crystals, aurora; five games guard a giant treasure |
| Clock Tower | Telling time | Turn the hands: whole hours, then half and quarter, then every five minutes |
| Pizza Party | Fractions | Give a penguin 3/4 of the pizza; the youngest count slices and find half |
| Word Train | Sentences | Put word blocks on the carriages in order; older players get one word too many |
| Opposites | Vocabulary | Mango acts out a word (big, loud, freezing); pick the opposite and Mango changes |
| Singing Mushrooms | Memory, music | Repeat a melody that grows |
| Hat Shop | Saving and spending | Coins buy hats, fur and pet dragons, from 300 to 10000 coins |

## How it starts
A half-minute story, told by Mango: the island, the locked door that opens a crack to show
the world behind it, the five locks, the games, and a key flying home after a win. Then a
pointing hand teaches two things by doing them: tap the ground to walk, tap a game to play.
It can be skipped, and watched again from the settings.

## Keys
- One key for the first win in each game. Any five of the seven open the door, so nobody gets stuck on one game.
- The keys show on the door itself and as five small keys at the top of the screen.
- Glow Land works the same way: five keys open the giant treasure (500 coins and a glowing fur).
- Both worlds stay open; doors lead back and forth.

## Rules the design follows
1. **One finger.** Every world works with tap or drag. No virtual joystick.
2. **One job on screen.** Never more than one question and one big button.
3. **No reading needed.** Prompts are spoken aloud as well as shown.
4. **Colour means subject.** Pink is math, blue is English, orange is building, purple is music. Scenery stays quiet; an arrow shows the next place to go.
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
2. Mango, Sky Island and the magic door
3. The seven first games
4. Coins, shop, pets
5. Glow Land and its five harder games
6. Automated tests of the learning logic, and a played-through check on phone and tablet sizes

## If we continue
- A third world (money, phonics, geography, science) and story chapters
- Pets that grow, a house to decorate, daily surprises
- A voice actor for Mango, and composed music
- Parent area with progress per skill, and several child profiles
- Accounts and cloud saves (needs children's-privacy review: COPPA / GDPR-K)

## Pace and excitement

- **No waiting.** Tap a gate and Mango rockets there. Without a tap he slows a little for thinking time, but never stops, and goes through the lane he is in.
- **Combos.** 3, 5 and 8 right in a row give x2, x3 and x4 coins, flames and faster music. A mistake only ends the combo; nothing is taken away.
- **Fast!** Quick right answers earn 2 extra coins. There is no countdown clock.
- **Surprise box** after every win: usually coins, sometimes 100, now and then something to wear. Never anything to do with real money.
- **Harder sooner.** Questions start one level up and rise faster; three-number sums and two-step questions at the top levels.
- No flashing screens, so it stays safe for children sensitive to light.
