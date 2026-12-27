// Learning logic of Coral Deep and Dino Jungle, and of the puzzles that friends on the islands bring. No graphics, so it can be tested.
// Like the other islands: only the player's age changes how hard it is.
import { shuffle, YOUNG, CLUES } from './logic.js';
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, a) => a[Math.floor(r() * a.length)];
const M = '\u2212', T = '\u00d7', neg = n => n < 0 ? M + -n : String(n);

/* ---------- Pearl Market: pay the exact amount. Everything is counted in cents ---------- */
export const money = c => `$${c % 100 ? (c / 100).toFixed(2) : c / 100}`;
export const GOODS = ['shell', 'starfish', 'pearl', 'crown', 'kite', 'hat'];
export function makeMarket(age, r = Math.random) {
  const [a, b] = shuffle(GOODS, r), k = r();
  if (age === YOUNG) { const x = int(r, 3, 12) * 100, y = int(r, 2, 9) * 100, two = k < .6; return { items: two ? [[a, x], [b, y]] : [[a, x + y]], text: two ? `${money(x)} + ${money(y)}` : money(x + y), label: two ? 'Buy both' : 'Pay', need: x + y, coins: [100, 200, 500, 1000] }; }
  if (age === 0) { const x = int(r, 5, 34) * 25, y = int(r, 5, 34) * 25; return { items: [[a, x], [b, y]], text: `${money(x)} + ${money(y)}`, label: 'Buy both', need: x + y, coins: [25, 50, 100, 500] }; }
  if (age === 1) { const n = pick(r, [1000, 2000, 5000]), x = int(r, 9, n / 25 - 6) * 25; return { items: [[a, x]], text: `${money(n)} ${M} ${money(x)}`, label: 'Give the change', need: n - x, coins: [25, 100, 500, 1000] }; }
  const p = pick(r, [10, 20, 25, 50]), x = int(r, 3, 14) * (p === 25 ? 200 : p === 50 ? 150 : 500); return { items: [[a, x]], text: `${money(x)}, ${p}% off`, label: 'Pay the sale price', need: x * (100 - p) / 100, coins: [25, 50, 100, 500, 1000] };
}

/* ---------- Deep Dive: steer to the right depth. The gauge only shows some of the numbers ---------- */
export function makeDive(age, round, r = Math.random) {
  for (;;) {
    let max = 100, a, text; const k = r();
    if (age === YOUNG) { a = int(r, 1, 19) * 5; text = k < .5 ? `${a}` : k < .75 && a % 10 === 0 && a > 20 ? `${a - 10} + 10` : `${a}`; }
    else if (age === 0) { const lo = int(r, 0, 6) * 10, hi = lo + int(r, 1, 3) * 10; if (k < .4) { a = (lo + hi) / 2; text = `Halfway from ${lo} to ${hi}`; } else if (k < .7) { const b = int(r, 2, 8) * 5; a = int(r, 2, 18) * 5; text = `${a + b} ${M} ${b}`; } else { const b = int(r, 2, 9), c = pick(r, [5, 10]); a = b * c; text = `${b} ${T} ${c}`; } }
    else if (age === 1) { if (k < .35) { const n = pick(r, [40, 60, 80, 100]), q = int(r, 1, 3); a = n * q / 4; text = `${q}/4 of ${n}`; } else if (k < .7) { const p = pick(r, [10, 20, 25, 50, 75]), n = pick(r, [40, 60, 80, 100]); a = p * n / 100; text = `${p}% of ${n}`; } else { const b = int(r, 5, 9); a = b * 10 - 5; text = `${b}\u00b2 ${b * b > a ? M : '+'} ${Math.abs(b * b - a)}`; } }
    else { if (k < .4) { const b = int(r, 2, 9), c = int(r, 1, 6) * 5; a = b * 5 + c; text = `5(${b} + ${c / 5})`; } else if (k < .7) { const n = pick(r, [40, 60, 80, 120]), p = pick(r, [15, 35, 45, 75]); a = n * p / 100; text = `${p}% of ${n}`; } else { a = int(r, 2, 18) * 5; const x = int(r, 2, 5); text = `${x}x = ${a * x}, x = ?`; } }
    if (a % 5 === 0 && a > 0 && a < max) return { a, text, max, marks: round % 2 ? [0, 50, 100] : [0, 20, 40, 60, 80, 100] };
  }
}

/* ---------- Robo Sub: write a little program. 0 forward, 1 turn left, 2 turn right. Facing: 0 up, 1 right, 2 down, 3 left ---------- */
export const SUB = 5, WAY = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const subStep = ([at, f], c, rocks) => { if (c === 1) return [at, (f + 3) % 4]; if (c === 2) return [at, (f + 1) % 4]; const x = at % SUB + WAY[f][0], y = (at / SUB | 0) + WAY[f][1], i = y * SUB + x; return x < 0 || y < 0 || x >= SUB || y >= SUB || rocks.includes(i) ? null : [i, f]; };
/** The shortest program from here to the pearl, or null. */
export function solveSub(at, face, goal, rocks) { const seen = new Set([at * 4 + face]), q = [[at, face, []]]; for (const [p, f, l] of q) { if (p === goal) return l; for (const c of [0, 1, 2]) { const n = subStep([p, f], c, rocks); if (!n || seen.has(n[0] * 4 + n[1])) continue; seen.add(n[0] * 4 + n[1]); q.push([...n, [...l, c]]); } } return null; }
export function makeSub(age, round, r = Math.random) {
  const [lo, hi] = [[3, 4], [4, 6], [6, 7], [7, 9]][Math.max(0, round - (age === YOUNG ? 1 : 0))] ?? [6, 8];
  for (;;) { const c = shuffle(Array.from({ length: SUB * SUB }, (_, i) => i), r), rocks = c.slice(0, 6), at = c[6], goal = c[7], face = int(r, 0, 3), s = solveSub(at, face, goal, rocks); if (s && s.length >= lo && s.length <= hi && s.some(x => x)) return { at, goal, face, rocks, best: s.length, max: Math.min(10, s.length + 3) }; }
}

/* ---------- Fossil Dig: every hole tells how many steps it is to the nearest bone ---------- */
export const digSize = age => age === YOUNG ? 4 : 5;
export const steps = (a, b, n) => Math.abs(a % n - b % n) + Math.abs((a / n | 0) - (b / n | 0));
export function makeDig(age, r = Math.random) { const n = digSize(age), c = shuffle(Array.from({ length: n * n }, (_, i) => i), r), bones = []; for (const i of c) if (bones.length < 3 && bones.every(b => steps(b, i, n) > 1)) bones.push(i); return { n, bones, digs: age === YOUNG ? 10 : 12 }; }
export const nearest = (i, bones, n) => Math.min(...bones.map(b => steps(i, b, n)));

/* ---------- Dino Stomp: from small to big ---------- */
export function makeStomp(age, r = Math.random, n = 5) {
  const F = [[1, 2], [1, 3], [1, 4], [3, 4], [2, 3], [1, 5], [3, 5], [2, 5], [4, 5], [1, 8], [3, 8], [5, 8], [7, 8], [1, 10], [3, 10], [9, 10]], out = new Map(), base = int(r, 1, 8), k = r();
  while (out.size < n) {
    let v, s;
    if (age === YOUNG) { v = k < .5 ? int(r, 5, 99) : int(r, 100, 999); s = String(v); }
    else if (age === 0) { if (k < .5) { v = base + int(r, 1, 199) / 100; s = String(v); } else { v = int(r, -9, 12); s = neg(v); } }
    else if (age === 1) { if (k < .5) { const [a, b] = pick(r, F); v = a / b; s = `${a}/${b}`; } else { v = int(r, 1, 99) / (r() < .5 ? 10 : 100); s = String(v); } }
    else { const q = r(), [a, b] = pick(r, F); if (q < .4) { v = a / b; s = `${a}/${b}`; } else if (q < .7) { v = int(r, 5, 95) / 100; s = String(v); } else { v = int(r, 1, 19) / 20; s = `${Math.round(v * 100)}%`; } }
    if (s.length < 6 && ![...out.keys()].some(o => Math.abs(o - v) < (age % 3 ? .04 : 1e-6))) out.set(v, s);
  }
  const right = [...out].sort((a, b) => a[0] - b[0]).map(e => e[1]); return { right, tiles: shuffle(right, r) };
}

/* ---------- Who Am I: clues from hard to easy ---------- */
const who = (name, clues, others) => ({ name, clues, others });
export const WHO = [
  [who('Owl', ['I am awake at night.', 'I can turn my head almost all the way around.', 'I fly without a sound.', 'I say hoot!'], ['Bat', 'Parrot', 'Wolf']), who('Octopus', ['I have three hearts.', 'I can change my color.', 'I live in the sea.', 'I have eight arms.'], ['Squid', 'Crab', 'Chameleon']), who('Camel', ['I can live a long time without water.', 'I walk on sand.', 'People ride on me.', 'I have a hump.'], ['Horse', 'Lizard', 'Elephant']), who('Triceratops', ['I lived long ago.', 'I only ate plants.', 'I had a huge head.', 'I had three horns.'], ['T. rex', 'Stegosaurus', 'Rhino']), who('Dolphin', ['I am very smart.', 'I breathe air.', 'I live in the sea.', 'I jump and click.'], ['Shark', 'Seal', 'Tuna']), who('Bat', ['I sleep in the daytime.', 'I find my way with sound.', 'I sleep upside down.', 'I am the only mammal that can really fly.'], ['Owl', 'Moth', 'Mouse']), who('Penguin', ['I am a bird.', 'I am a great swimmer.', 'I live where it is cold.', 'I walk with a funny waddle.'], ['Seal', 'Ostrich', 'Swan'])],
  [who('Volcano', ['I can sleep for hundreds of years.', 'I can make new islands.', 'I am a kind of mountain.', 'I shoot out lava.'], ['Glacier', 'Earthquake', 'Canyon']), who('Moon', ['I have no air.', 'I pull on the oceans.', 'I do not make my own light.', 'I travel around the Earth.'], ['Sun', 'Mars', 'Comet']), who('Egypt', ['A very long river runs through me.', 'Most of my land is desert.', 'My old kings were called pharaohs.', 'I have the great pyramids.'], ['Greece', 'Mexico', 'India']), who('Compass', ['Sailors needed me.', 'I have a needle.', 'I use a magnet.', 'I always point north.'], ['Clock', 'Map', 'Telescope']), who('Pterosaur', ['I was not a dinosaur.', 'I lived in their time.', 'I was a reptile.', 'I could fly.'], ['Raptor', 'Eagle', 'Mammoth']), who('Coral reef', ['I look like rock.', 'I am built by tiny animals.', 'Many fish live in me.', 'I am found in warm, clear seas.'], ['Kelp forest', 'Iceberg', 'Beach']), who('Mammoth', ['I lived in the Ice Age.', 'I had long tusks.', 'I had thick fur.', 'I looked like an elephant.'], ['Rhino', 'T. rex', 'Bear'])],
  [who('Gravity', ['Nobody can see me.', 'I hold planets on their path.', 'Newton wrote about me.', 'I pull an apple to the ground.'], ['Magnetism', 'Friction', 'Light']), who('Photosynthesis', ['I happen in something green.', 'I need water and light.', 'I use up carbon dioxide.', 'I make sugar and oxygen.'], ['Digestion', 'Evaporation', 'Breathing']), who('Ancient Rome', ['My roads are still used today.', 'I had an emperor.', 'My people spoke Latin.', 'I built the Colosseum.'], ['Ancient Greece', 'Ancient Egypt', 'Persia']), who('Carbon', ['I am in every living thing.', 'I have the number six.', 'I am in coal and in pencils.', 'Diamonds are made of me.'], ['Oxygen', 'Iron', 'Helium']), who('Fossil', ['I can be millions of years old.', 'I am found in rock.', 'I tell scientists about the past.', 'I may be an old bone or a footprint.'], ['Crystal', 'Meteorite', 'Amber']), who('Leonardo da Vinci', ['I wrote my notes backward.', 'I drew flying machines.', 'I lived in Italy.', 'I painted the Mona Lisa.'], ['Galileo', 'Mozart', 'Picasso']), who('Amazon', ['I begin in the mountains of Peru.', 'I flow into the Atlantic.', 'I carry more water than any other river.', 'A giant rainforest is around me.'], ['Nile', 'Danube', 'Mississippi'])],
  [who('Elephant', ['I never eat meat.', 'I am very heavy.', 'I have big ears.', 'I have a long trunk.'], ['Hippo', 'Horse', 'Bear']), who('Spider', ['I am not an insect.', 'I am small.', 'I have eight legs.', 'I make a web.'], ['Ant', 'Bee', 'Crab']), who('Frog', ['I was once a tadpole.', 'I like ponds.', 'I am a good jumper.', 'I say ribbit!'], ['Fish', 'Duck', 'Snake']), who('Giraffe', ['I live in Africa.', 'I eat leaves from trees.', 'I have brown spots.', 'I have a very long neck.'], ['Zebra', 'Lion', 'Camel']), who('Bee', ['I can fly.', 'I love flowers.', 'I am yellow and black.', 'I make honey.'], ['Butterfly', 'Tiger', 'Fly']), who('T. rex', ['I lived long ago.', 'I had very small arms.', 'I ate meat.', 'I was the king of the dinosaurs.'], ['Triceratops', 'Crocodile', 'Lion']), who('Turtle', ['I can live for a very long time.', 'I am slow on land.', 'I lay eggs on the beach.', 'I carry my home on my back.'], ['Crab', 'Frog', 'Seal'])],
];
export const makeWho = (age, r = Math.random) => shuffle(WHO[age], r).slice(0, 5).map(q => ({ ...q, options: shuffle([q.name, ...q.others], r) }));

/* ---------- puzzles from the friends you meet ---------- */
const rd = (text, right, ...wrong) => ({ text, right, wrong });
export const RIDDLES = [
  [rd('The more you take, the more you leave behind. What are they?', 'Footsteps', 'Coins', 'Cookies'), rd('What has hands but cannot clap?', 'A clock', 'A monkey', 'A glove'), rd('What gets wetter the more it dries?', 'A towel', 'The sun', 'A fish'), rd('What has keys but opens no door?', 'A piano', 'A castle', 'A car'), rd('What can you catch but not throw?', 'A cold', 'A ball', 'A fish'), rd('What goes up but never comes down?', 'Your age', 'A kite', 'The rain')],
  [rd('What has cities, but no houses, and rivers, but no water?', 'A map', 'A desert', 'A dream'), rd('What can fill a room but takes up no space?', 'Light', 'Water', 'Furniture'), rd('If you share me, you no longer have me. What am I?', 'A secret', 'A pizza', 'A song'), rd('What breaks when you say its name?', 'Silence', 'Glass', 'A promise'), rd('I follow you all day, but not at night. What am I?', 'Your shadow', 'The moon', 'A cat'), rd('What has one eye but cannot see?', 'A needle', 'A pirate', 'A potato')],
  [rd('I speak without a mouth and hear without ears. What am I?', 'An echo', 'A phone', 'A ghost'), rd('The more there is, the less you see. What is it?', 'Darkness', 'Water', 'Money'), rd('What can travel around the world and stay in a corner?', 'A stamp', 'A ship', 'A spider'), rd('Forward I am heavy. Backward I am not. What am I?', 'A ton', 'A stone', 'An anchor'), rd('What five-letter word gets shorter when you add two letters?', 'Short', 'Small', 'Quick'), rd('What belongs to you but others use it more?', 'Your name', 'Your phone', 'Your shoes')],
  [rd('What has four legs but cannot walk?', 'A table', 'A dog', 'A horse'), rd('What has teeth but cannot bite?', 'A comb', 'A shark', 'A lion'), rd('What is full of holes but holds water?', 'A sponge', 'A cup', 'A net'), rd('What has a neck but no head?', 'A bottle', 'A giraffe', 'A hat'), rd('What is yours, but your friends use it more?', 'Your name', 'Your nose', 'Your bed'), rd('What do you break before you eat it?', 'An egg', 'An apple', 'Some soup')],
];
export const makeRiddle = (age, r = Math.random) => { const q = pick(r, RIDDLES[age]); return { kind: 'riddle', ...q, options: shuffle([q.right, ...q.wrong], r) }; };
/** A row of gems with a rule: which one comes next? Every gem is a colour 0..4. */
export function makeRow(age, r = Math.random) {
  const [a, b, c] = shuffle([0, 1, 2, 3, 4], r), rules = [[a, b, b, a, b, b, a, b, b], [a, a, b, a, a, b, a, a, b], [a, b, c, a, b, c, a, b, c], [a, b, a, c, a, b, a, c, a]], hard = [[a, b, a, b, b, a, b, b, b, a], [a, b, c, c, b, a, a, b, c, c], [a, a, b, b, c, c, a, a, b, b], [a, b, a, a, b, b, a, a, a, b]], l = pick(r, age === YOUNG ? rules : hard);
  const n = age === YOUNG ? 7 + int(r, 0, 1) : 9; return { kind: 'row', row: l.slice(0, n), right: l[n], options: shuffle([a, b, c], r) };
}
export function makeSpell(age, r = Math.random) { const l = CLUES[age].filter(c => c[0].length < 10), [word, clue] = pick(r, l); let mix; do mix = shuffle([...word], r); while (mix.join('') === word); return { kind: 'spell', word, clue, mix }; }
/** Nine lamps: a tap switches a lamp and the ones beside it. Always solvable, because it was mixed up by tapping. */
export const flipLamp = (on, i) => on.map((v, j) => steps(i, j, 3) < 2 ? !v : v);
export function makeLamps(age, r = Math.random) { const taps = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], r).slice(0, age === YOUNG ? 2 : 3); return { kind: 'lamps', on: taps.reduce(flipLamp, Array(9).fill(true)), taps }; }
export const makeQuestPuzzles = (age, r = Math.random) => shuffle([makeRiddle, makeRow, makeSpell, makeLamps], r).slice(0, 2).map(f => f(age, r));
/** The friends: what they say and the special gift they give the first time. */
export const FRIENDS = {
  pip: { name: 'Pip', gift: 'snowt', help: 'Help! The wind took my three chicks! Can you find them?', find: 'Find three penguin chicks!', thanks: 'My chicks are safe! Now help me open my magic door!' },
  jack: { name: 'Captain Jack', gift: 'pirate', help: 'Ahoy! I lost my treasure map! Can you find the three parts?', find: 'Find three parts of the map!', thanks: 'My map is whole again! Now help me open the treasure!' },
  bolt: { name: 'Bolt', gift: 'board', help: 'Beep! Three gears fell out of me! Can you find them?', find: 'Find three gears!', thanks: 'Beep! I feel great! Now help me start my engine!' },
  luna: { name: 'Luna', gift: 'magic', help: 'Oh no! I lost my three magic potions! Can you find them?', find: 'Find three magic potions!', thanks: 'You found my potions! Now help me with my magic spell!' },
  rexy: { name: 'Rexy', gift: 'dino', help: 'Roar! I lost my three eggs! Can you find them?', find: 'Find three dinosaur eggs!', thanks: 'My eggs are safe! Now help me open my secret cave!' },
  nova: { name: 'Nova', gift: 'stars', help: 'Hello! My three stars fell down here! Can you find them?', find: 'Find three stars!', thanks: 'My stars shine again! Now help me fix my space ship!' },
};
