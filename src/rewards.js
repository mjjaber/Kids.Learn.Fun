// Everything a player collects: medals, treasure, pets and their powers, daily missions and stickers. No graphics, so it can be tested.
import { shuffle } from './logic.js';
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, a) => a[Math.floor(r() * a.length)];

/* ---------- medals: three per game ---------- */
export const MEDALS = [{ name: 'Bronze', color: '#d98a4a', coins: 100, goal: 'Win the game' }, { name: 'Silver', color: '#b9c8e6', coins: 250, goal: 'Win with 3 stars' }, { name: 'Gold', color: '#ffc21f', coins: 600, goal: '' }];
export const RUSH = ['snow', 'meteor', 'truth', 'stomp', 'build'];
export const goldGoal = k => RUSH.includes(k) ? '3 stars, 2 mistakes at most' : '3 stars and no mistakes';
export const medalGoal = (k, t) => t === 2 ? goldGoal(k) : MEDALS[t]?.goal ?? '';
/** One medal for each win at most. Returns the new medal (0..2), or -1. */
export function medal(save, k, stars, mistakes) { const t = save.medals[k] ?? 0, ok = [true, stars === 3, stars === 3 && mistakes <= (RUSH.includes(k) ? 2 : 0)][t]; if (!ok) return -1; save.medals[k] = t + 1; save.coins += MEDALS[t].coins; return t; }

/* ---------- treasure ---------- */
export const GOLDEN = .12;
export const chestCoins = (golden, r = Math.random) => golden ? int(r, 10, 20) * 50 : int(r, 10, 30) * 5;

/* ---------- pets: each has one power that grows with the pet ---------- */
export const POWERS = { chest: 'More coins in treasure', win: 'More coins for every win', box: 'Better surprise boxes', ground: 'More coins on the ground', quest: 'Bigger prizes from friends' };
export const PET_POWER = { teal: 'chest', ruby: 'win', violet: 'box', golden: 'ground', star: 'quest', mint: 'chest', ice: 'box', lava: 'win', shadow: 'ground', candy: 'quest', rainbow: 'win' };
export const EGG_PETS = ['mint', 'ice', 'candy', 'lava', 'shadow', 'rainbow'], EGG_WINS = 3, EGG_PRICE = 3000;
export const GROW = [0, 12, 45], SIZES = [.85, 1.15, 1.5], STAGES = ['Baby', 'Kid', 'Big'];
export const FOOD = [{ id: 'berry', name: 'Berry', price: 30, xp: 1 }, { id: 'cake', name: 'Cake', price: 130, xp: 5 }, { id: 'feast', name: 'Feast', price: 450, xp: 20 }];
export const stage = xp => xp >= GROW[2] ? 2 : xp >= GROW[1] ? 1 : 0;
export const boost = (save, power) => PET_POWER[save.pet] === power ? 1.25 + .25 * stage(save.fed[save.pet] ?? 0) : 1;
export function feed(save, food) { const f = FOOD.find(x => x.id === food), p = save.pet, was = save.fed[p] ?? 0; if (!PET_POWER[p]) return 'nopet'; if (was >= GROW[2]) return 'full'; if (save.coins < f.price) return 'poor'; save.coins -= f.price; save.fed[p] = was + f.xp; return stage(was) < stage(was + f.xp) ? 'grew' : 'fed'; }
export const eggsLeft = save => EGG_PETS.filter(p => !save.owned.includes(p));
export function layEgg(save) { if (save.egg !== null || !eggsLeft(save).length) return false; save.egg = 0; return true; }
/** Rarer pets come out less often. */
export function hatch(save, r = Math.random) { const w = { mint: 5, ice: 5, candy: 4, lava: 3, shadow: 2, rainbow: 1 }, l = eggsLeft(save).flatMap(p => Array(w[p]).fill(p)); save.egg = null; if (!l.length) return null; const p = pick(r, l); save.owned.push(p); return p; }

/* ---------- every day: a gift and three missions. Missing a day costs nothing ---------- */
export const MATH = ['math', 'feed', 'pads', 'clock', 'pizza', 'board', 'cannon', 'meteor', 'graph', 'scale', 'build', 'market', 'dive', 'stomp'], ENGLISH = ['words', 'catch', 'pairs', 'train', 'flip', 'snow', 'forge', 'truth', 'who'], PUZZLE = ['tune', 'slide', 'code', 'pipes', 'sub', 'dig'];
export const MISSIONS = [
  { id: 'math', text: 'Win 2 math games', n: 2, on: (e, d) => e === 'win' && MATH.includes(d.k) }, { id: 'english', text: 'Win 2 word games', n: 2, on: (e, d) => e === 'win' && ENGLISH.includes(d.k) }, { id: 'puzzle', text: 'Win a puzzle game', n: 1, on: (e, d) => e === 'win' && PUZZLE.includes(d.k) },
  { id: 'stars', text: 'Get 3 stars in 2 games', n: 2, on: (e, d) => e === 'win' && d.stars === 3 }, { id: 'medal', text: 'Win a new medal', n: 1, on: e => e === 'medal' }, { id: 'chest', text: 'Open 3 treasure chests', n: 3, on: e => e === 'chest' },
  { id: 'quest', text: 'Help a friend', n: 1, on: e => e === 'quest' }, { id: 'coins', text: 'Pick up 10 coins', n: 10, on: e => e === 'coin' }, { id: 'combo', text: 'Make a x3 combo', n: 1, on: (e, d) => e === 'combo' && d.mult >= 3 },
];
export const MISSION_COINS = 200, ALL_COINS = 500;
export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
/** Starts a new day when the date has changed. */
export function newDay(save, day = today(), r = Math.random) { if (save.daily?.day === day) return false; save.days++; save.daily = { day, gift: false, all: false, list: shuffle(MISSIONS, r).slice(0, 3).map(m => ({ id: m.id, n: 0, paid: false })) }; return true; }
export const giftCoins = save => 200 + 50 * Math.min(10, save.days - 1);
/** Something happened. Returns the texts of missions that are now finished; their coins are paid at once. */
export function note(save, event, data = {}) {
  const out = []; if (!save.daily) return out; for (const m of save.daily.list) { const q = MISSIONS.find(x => x.id === m.id); if (!q || m.paid || !q.on(event, data)) continue; m.n++; if (m.n >= q.n) { m.paid = true; save.coins += MISSION_COINS; out.push(q.text); } }
  if (out.length && !save.daily.all && save.daily.list.every(m => m.paid)) { save.daily.all = true; save.coins += ALL_COINS; } return out;
}

/* ---------- stickers ---------- */
const st = (id, name) => ({ id, name });
export const PAGES = [
  { id: 'friends', name: 'Friends', how: 'Help friends on the islands', list: [st('pip', 'Pip'), st('jack', 'Captain Jack'), st('bolt', 'Bolt'), st('luna', 'Luna'), st('rexy', 'Rexy'), st('nova', 'Nova')] },
  { id: 'sea', name: 'Sea animals', how: 'Play Deep Dive', list: [st('fish', 'Clownfish'), st('crab', 'Crab'), st('jelly', 'Jellyfish'), st('turtle', 'Turtle'), st('octo', 'Octopus'), st('whale', 'Whale')] },
  { id: 'fossils', name: 'Fossils', how: 'Play Fossil Dig', list: [st('shell', 'Ammonite'), st('bone', 'Dino bone'), st('foot', 'Footprint'), st('egg', 'Dino egg'), st('amber', 'Amber'), st('skull', 'T. rex skull')] },
  { id: 'secrets', name: 'Secrets', how: 'One is hidden on every island', list: [st('s-hub', 'Sky feather'), st('s-glow', 'Glow orb'), st('s-frost', 'Snow globe'), st('s-lava', 'Fire stone'), st('s-coral', 'Black pearl'), st('s-dino', 'Raptor claw'), st('s-star', 'Fallen star')] },
];
export const PAGE_COINS = 1500;
/** Adds a sticker. Returns null when it was there already, else the page and whether that page is now full. */
export function addSticker(save, id) { if (save.stickers.includes(id)) return null; const page = PAGES.find(p => p.list.some(s => s.id === id)); save.stickers.push(id); const full = page.list.every(s => save.stickers.includes(s.id)); if (full) save.coins += PAGE_COINS; return { page, full, name: page.list.find(s => s.id === id).name }; }
export const nextSticker = (save, page) => PAGES.find(p => p.id === page).list.find(s => !save.stickers.includes(s.id))?.id ?? null;

/* ---------- Mango's house. One of each; where: floor, wall or rug ---------- */
const h = (id, name, price, where = 'floor') => ({ id: 'h-' + id, name, price, where });
export const FURNITURE = [h('plant', 'Plant', 200), h('picture', 'Picture', 250, 'wall'), h('rug', 'Rug', 300, 'rug'), h('lamp', 'Star lamp', 400), h('table', 'Table', 500), h('window', 'Window', 700, 'wall'), h('shelf', 'Book shelf', 900), h('sofa', 'Sofa', 1200), h('bed', 'Cloud bed', 1600), h('clock', 'Owl clock', 1800, 'wall'), h('rainbow', 'Rainbow rug', 2200, 'rug'), h('neon', 'Neon star', 2800, 'wall'), h('tv', 'Big TV', 3500), h('scope', 'Telescope', 4000), h('tank', 'Fish tank', 5000), h('jump', 'Trampoline', 6000), h('piano', 'Piano', 7500), h('arcade', 'Game machine', 10000), h('slide', 'Slide', 12000), h('choc', 'Chocolate fountain', 15000), h('rocket', 'Rocket', 20000), h('dino', 'Baby dino', 25000), h('throne', 'Golden throne', 40000)];
export const WALLS = [['sky', 'Sky', 0, 0x8fd0ff, 0xd8f2ff], ['mint', 'Mint', 600, 0x7fe0b8, 0xd8fff0], ['pink', 'Pink', 600, 0xff9ac8, 0xffe0f0], ['sunset', 'Sunset', 1500, 0xff8a5a, 0xffd88a], ['jungle', 'Jungle', 3000, 0x2f9a4f, 0xb8e87a], ['space', 'Space', 6000, 0x1a1450, 0x6a3fd0]].map(([id, name, price, a, b]) => ({ id: 'w-' + id, name, price, a, b, where: 'paint' }));
export const FLOORS = [['wood', 'Wood', 0, 0xd8965a, 0xc07f48], ['grass', 'Grass', 600, 0x6fc84a, 0x57b03c], ['check', 'Checkers', 1200, 0xffffff, 0x3a4a8a], ['ice', 'Ice', 3000, 0xcff0ff, 0x9fd8ff], ['lava', 'Lava', 6000, 0xff6a1a, 0x5a1a24]].map(([id, name, price, a, b]) => ({ id: 'f-' + id, name, price, a, b, where: 'ground' }));
export const rare = p => p >= 15000 ? 3 : p >= 5000 ? 2 : p >= 2000 ? 1 : 0;
export function buyHome(save, i) { if (i.price && !save.owned.includes(i.id)) { if (save.coins < i.price) return 'poor'; save.coins -= i.price; save.owned.push(i.id); return 'bought'; } return 'own'; }

/* ---------- questions that were hard come back later ---------- */
export function remember(save, road, age, q) { const key = q.text + (q.label ?? ''); if (save.review.some(x => x.key === key)) return; save.review.push({ key, road, age, q, after: 3 }); if (save.review.length > 12) save.review.shift(); }
/** The next question to try again, a few questions after the mistake, or null. */
export function recall(save, road, age) { const l = save.review.filter(x => x.road === road && x.age === age); for (const x of l) x.after--; const x = l.find(o => o.after <= 0); if (x) save.review.splice(save.review.indexOf(x), 1); return x ? x.q : null; }
export const SKILLS = [['Times tables and sums', ['math', 'meteor', 'pads', 'feed', 'build']], ['Fractions and percents', ['pizza', 'cannon']], ['Time and money', ['clock', 'market']], ['Numbers and graphs', ['board', 'graph', 'dive', 'stomp', 'scale']], ['Spelling and words', ['words', 'catch', 'pairs', 'flip', 'forge', 'snow']], ['Sentences and facts', ['train', 'truth', 'who']], ['Logic and planning', ['tune', 'slide', 'code', 'pipes', 'sub', 'dig']]];
