# Mango & the Magic Door: demo plan

A learning adventure in the spirit of JumpStart, rebuilt for phones and tablets.

## The idea in one breath
Mango, a fuzzy little creature, lives on a floating island with a big locked door.
There is a whole new world behind it, and another behind that: five islands in all. Every game
you win gives a key, and the keys open the next door. Each island looks completely different and
has a different kind of game, but none is harder than another. At the end waits the Shadow King, then a huge party.

## What is in the demo
| Place | Teaches | How it plays |
|---|---|---|
| **Sky Island** (world 1) | - | Touch the ground and Mango runs there; seven games and seven treasure chests to find |
| Comet Run | Math | Boss chase down three roads, one skill each: ten quick questions, every right answer blasts the rock monster that took the star |
| Bubble Bay | Spelling, vocabulary | Solve a clue, then pop the bubbles for the missing letters |
| Hungry Monster | Mental adding | Feed it numbers that add up to exactly its target |
| Lily Hop | Number patterns | Multiples, squares, primes, counting back below zero, with a crocodile behind you |
| Word Catch | Grammar, synonyms, spelling | Catch only the words that fit the rule |
| Match Up | General knowledge | Match capitals, fractions and percents, chemistry symbols, synonyms |
| Gem Blast | Mental math, planning | Swipe a chain of gems that adds up to the target before the clock runs out; long chains blow up rows |
| **Glow Land** (world 2) | - | Night, giant glowing mushrooms, crystals, aurora; five games, five keys |
| Clock Tower | Time sums | Turn the hands to "9:55 + 1 h 20 min" |
| Pizza Party | Fractions, percents | Give a penguin 3/8 + 1/4 of the pizza, or 40% |
| Word Train | Sentences | Put the words in order; two do not belong (its / it’s) |
| Opposites | Vocabulary | Mango acts out a word (scorching, ascend); pick the opposite out of four |
| Singing Mushrooms | Memory, music | Repeat a melody that grows |
| **Frost Peaks** (world 3) | - | Snow, pines, mountains, a penguin |
| Snow Slalom | Number sense | Snowboard downhill and steer through the gate that fits the rule |
| Snowball Fight | Grammar, spelling | Throw snowballs at the right words before they duck |
| Ice Slide | Logic | Slide until something stops you; reach the gem in as few slides as possible |
| Code Breaker | Logic | Find the secret order of the gems from gold and white pegs |
| **Dragon Volcano** (world 4) | - | An erupting volcano, lava, embers |
| Meteor Storm | Mental math | Blast the falling sums that equal the target |
| Word Forge | Vocabulary, spelling | Swipe a wheel of letters to make words |
| Angle Cannon | Angles | Aim the cannon at the asked angle |
| Lava Pipes | Planning | Turn the pipes until lava reaches every tile |
| **Star Kingdom** (world 5) | - | A castle in space, with the Shadow King behind it |
| Constellations | Coordinates | Tap the points and a picture appears |
| True or False | Mixed facts | Swipe the cards against the clock |
| Planet Math | Algebra | Work out the number each planet stands for |
| The Shadow King | Mixed | Math storm, find the king, word shield, and a beam fight with all the friends. Mango cannot lose |
| Hat Shop | Saving and spending | Coins buy hats, fur and pet dragons, from 300 to 10000 coins |

## How it starts
A half-minute story, told by Mango: the island, the locked door that opens a crack to show
the world behind it, the five locks, the games, and a key flying home after a win. Then a
pointing hand teaches two things by doing them: tap the ground to walk, tap a game to play.
It can be skipped, and watched again from the settings.

## Keys
- One key for the first win in each game. Any five of the seven open the door, so nobody gets stuck on one game.
- The keys show on the door itself and as five small keys at the top of the screen.
- The other islands work the same way, with five, four, four and three keys. Opening a door gives a prize (500 coins and a glowing fur in Glow Land, then 600 and 800 coins).
- The party gives 2500 coins, a champion crown and a star dragon, none of them for sale. The island keeps dancing afterwards.
- All islands stay open; doors lead back and forth.

## Rules the design follows
1. **One finger.** Every world works with tap or drag. No virtual joystick.
2. **One job on screen.** Never more than one question and one big button.
3. **Made for ages 10 and up.** Short prompts on screen; the voice cheers and never gives an answer away.
4. **Colour means subject.** Pink is math, blue is English, orange is puzzles, purple is music. Scenery stays quiet; an arrow shows the next place to go.
5. **No game over.** A wrong answer costs nothing; the same question returns, with a hint.
6. **It adapts.** Pick an age (10-11, 12-13, 14+), then it gets harder or easier as you play.
7. **Learning is the mechanic.** The answer steers the board or sets off the blast; it is not a quiz popup.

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
5. Glow Land and its five games
6. Frost Peaks, Dragon Volcano, Star Kingdom, the battle and the party
7. Automated tests of the learning logic, and a played-through check on phone and tablet sizes

## If we continue
- More subjects (money, geography, science) and story chapters
- Pets that grow, a house to decorate, daily surprises
- A voice actor for Mango, and composed music
- Parent area with progress per skill, and several child profiles
- Accounts and cloud saves (needs children's-privacy review: COPPA / GDPR-K)

## Pace and excitement

- **No waiting.** Tap a gate and Mango rockets there. Without a tap he slows a little for thinking time, but never stops, and goes through the lane he is in.
- **Combos.** 3, 5 and 8 right in a row give x2, x3 and x4 coins, flames and faster music. A mistake only ends the combo; nothing is taken away.
- **Fast!** Quick right answers earn 2 extra coins. Only Gem Blast has a clock, and every game ends in a win.
- **Surprise box** after every win: usually coins, sometimes 100, now and then something to wear. Never anything to do with real money.
- **Harder sooner.** Questions start one level up and rise faster; three-number sums and two-step questions at the top levels.
- No flashing screens, so it stays safe for children sensitive to light.
