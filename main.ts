// Undervisited Radar: rank the Roblox games under 25k visits most likely to
// pass 100k visits within 30 days. Offline, deterministic, Node stdlib only.
// Method (fitted on the 12 public practice snapshots): for each eligible game
// estimate the 30-day visit multiplier M = gain / (30 * L) with a ridge fit
// log M ~ winsorized log-slope + half-median growth + favorites share +
// session length + log days + platform drift + log level - spike penalty;
// score z = mu - 0.7 * log(needM), needM = (100000 - visits) / (30 * L).
// Pick count adapts to the week type from the platform drift.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

function med(a: number[]): number {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
}

const inp = readdirSync("/input").find((f) => f.endsWith(".in"))!;
const id = inp.slice(0, -3);
const raw = readFileSync("/input/" + inp, "utf8").replace(/^\uFEFF/, "");
const snap = JSON.parse(raw);
const games = snap.games as any[];

let f3 = 0, l3 = 0;
for (const g of games) {
  const d = g.daily_visits as number[], n = d.length;
  for (let i = 0; i < 3; i++) f3 += d[i];
  for (let i = n - 3; i < n; i++) l3 += d[i];
}
const drift = l3 / Math.max(f3, 1);

const B = [0.244, 3.179, 1.252, 0.239, 0.012, -0.042, 0.537, -0.149, -0.144];
const scored: { id: string; z: number }[] = [];
for (const g of games) {
  if (g.visits >= 25000) continue;
  const d = g.daily_visits as number[], n = d.length;
  const nz = d.filter((x) => x > 0);
  const L = med(nz.slice(-5).length ? nz.slice(-5) : [0]);
  const h = Math.ceil(nz.length / 2);
  const fh = nz.slice(0, h), sh = nz.slice(h);
  const gmed = fh.length && sh.length && med(fh) > 0 && med(sh) > 0
    ? Math.log(med(sh) / med(fh)) / Math.max(1, (nz.length - 1) / 2) : 0;
  const m = nz.length ? med(nz) : 0;
  const dw = d.map((x) => Math.min(x, 3 * Math.max(m, 1)));
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < n; i++) if (dw[i] > 0) { xs.push(i); ys.push(Math.log(dw[i])); }
  let rw = 0;
  if (xs.length >= 2) {
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const my = ys.reduce((a, b) => a + b, 0) / ys.length;
    let sxx = 0, sxy = 0;
    for (let i = 0; i < xs.length; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
    rw = sxx > 0 ? sxy / sxx : 0;
  }
  const spike = m > 0 ? Math.max(...d) / m : 0;
  const fav = g.visits ? g.favorites / g.visits : 0;
  const mu = B[0] + B[1] * rw + B[2] * gmed + B[3] * fav + B[4] * g.avg_session_min
    + B[5] * Math.log(g.days_since_release) + B[6] * drift + B[7] * Math.log(Math.max(L, 1))
    + B[8] * Math.min(spike, 8);
  const needM = (100000 - g.visits) / (30 * Math.max(L, 1));
  scored.push({ id: g.id, z: mu - 0.7 * Math.log(Math.max(needM, 0.01)) });
}
scored.sort((a, b) => b.z - a.z || (a.id < b.id ? -1 : 1));
// Week type from platform drift: nothing weeks (<1.10) get an empty list;
// quiet weeks pick 2, normal 5, viral 10. Extra picks past the breakout
// count only dilute the score, so keep the list short in slow weeks.
const k = drift < 1.10 ? 0 : drift < 1.30 ? 2 : drift < 1.46 ? 5 : 10;
const ranked = scored.slice(0, k).map((s) => s.id);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/" + id + ".out", JSON.stringify({ ranked }) + "\n");
