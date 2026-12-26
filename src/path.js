// Path-finding on the island: solids are circles, `inside(x,z)` says where the ground is.
const STEP = .6;
// small binary heap, lowest f first
function push(a, n) { let i = a.push(n) - 1; while (i) { const p = i - 1 >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
function pop(a) { const top = a[0], n = a.pop(); if (a.length) { a[0] = n; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= a.length) break; if (k + 1 < a.length && a[k + 1].f < a[k].f) k++; if (a[i].f <= a[k].f) break; [a[k], a[i]] = [a[i], a[k]]; i = k; } } return top; }
export const isFree = (x, z, solids, inside, pad = .55) => inside(x, z) && solids.every(s => Math.hypot(x - s.x, z - s.z) > s.r + pad);
export function clearLine(a, b, solids, inside, pad = .55) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .25);
  for (let i = 1; i <= n; i++) if (!isFree(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, solids, inside, pad)) return false;
  return true;
}
function nearestFree(p, solids, inside) {
  if (isFree(p.x, p.z, solids, inside, .62)) return { x: p.x, z: p.z };
  for (let r = .3; r < 90; r += .3) { let best = null; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (isFree(x, z, solids, inside, .62)) { const d = Math.hypot(x, z); if (!best || d < best.d) best = { x, z, d }; } } if (best) return { x: best.x, z: best.z }; }
  return null;
}
/** Corner points to walk through, ending at (or as near as possible to) `to`. */
export function findPath(from, to, solids, inside) {
  const goal = nearestFree(to, solids, inside), start = nearestFree(from, solids, inside); if (!goal || !start) return [];
  if (clearLine(from, goal, solids, inside)) return [goal];
  const key = (i, j) => i + ',' + j, gi = Math.round(goal.x / STEP), gj = Math.round(goal.z / STEP), si = Math.round(start.x / STEP), sj = Math.round(start.z / STEP);
  const h = (i, j) => Math.hypot(i - gi, j - gj), open = [{ i: si, j: sj, g: 0, f: h(si, sj), prev: null }], best = new Map([[key(si, sj), 0]]); let end = null, near = open[0];
  for (let n = 0; open.length && n < 20000; n++) {
    const c = pop(open);
    if (h(c.i, c.j) < h(near.i, near.j)) near = c; if (Math.abs(c.i - gi) <= 1 && Math.abs(c.j - gj) <= 1) { end = c; break; }
    for (let di = -1; di < 2; di++) for (let dj = -1; dj < 2; dj++) { if (!di && !dj) continue; const i = c.i + di, j = c.j + dj, g = c.g + Math.hypot(di, dj), id = key(i, j); if (g >= (best.get(id) ?? 1e9) || !isFree(i * STEP, j * STEP, solids, inside)) continue; best.set(id, g); push(open, { i, j, g, f: g + h(i, j), prev: c }); }
  }
  const pts = []; for (let c = end ?? near; c; c = c.prev) pts.unshift({ x: c.i * STEP, z: c.j * STEP }); if (end) pts.push(goal);
  // pull the string tight: skip every corner that is not needed
  const out = []; let at = from; for (let i = 0; i < pts.length;) { let j = pts.length - 1; while (j > i && !clearLine(at, pts[j], solids, inside)) j--; out.push(pts[j]); at = pts[j]; i = j + 1; }
  return out;
}
