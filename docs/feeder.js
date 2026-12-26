/* IEEE 33-bus feeder, load flow and evening simulation. Same maths as feeder.py and evening.py. */
(function (g) {
  const LINES = [[1,2,.0922,.0470,100,60],[2,3,.4930,.2511,90,40],[3,4,.3660,.1864,120,80],[4,5,.3811,.1941,60,30],[5,6,.8190,.7070,60,20],[6,7,.1872,.6188,200,100],[7,8,.7114,.2351,200,100],[8,9,1.0300,.7400,60,20],[9,10,1.0440,.7400,60,20],[10,11,.1966,.0650,45,30],[11,12,.3744,.1238,60,35],[12,13,1.4680,1.1550,60,35],[13,14,.5416,.7129,120,80],[14,15,.5910,.5260,60,10],[15,16,.7463,.5450,60,20],[16,17,1.2890,1.7210,60,20],[17,18,.7320,.5740,90,40],[2,19,.1640,.1565,90,40],[19,20,1.5042,1.3554,90,40],[20,21,.4095,.4784,90,40],[21,22,.7089,.9373,90,40],[3,23,.4512,.3083,90,50],[23,24,.8980,.7091,420,200],[24,25,.8960,.7011,420,200],[6,26,.2030,.1034,60,25],[26,27,.2842,.1447,60,25],[27,28,1.0590,.9337,60,20],[28,29,.8042,.7006,120,70],[29,30,.5075,.2585,200,600],[30,31,.9744,.9630,150,70],[31,32,.3105,.3619,210,100],[32,33,.3410,.5302,60,40]];
  const N = 33, ZB = 12.66 * 12.66 / 10, SB = 10000;
  const par = [], R = [], X = [], P = new Float64Array(34), Q = new Float64Array(34), ORDER = [];
  for (const [f, t, r, x, p, q] of LINES) { par[t] = f; R[t] = r / ZB; X[t] = x / ZB; P[t] = p; Q[t] = q; ORDER.push(t); }

  // Returns voltage magnitudes (index = bus), or null when the feeder collapses.
  function loadFlow(scale, ev) {
    const vr = new Float64Array(34).fill(1), vi = new Float64Array(34), ir = new Float64Array(34), ii = new Float64Array(34);
    for (let it = 0; it < 200; it++) {
      for (let k = 1; k <= N; k++) {
        const p = (P[k] * scale + (ev ? ev[k] : 0)) / SB, q = Q[k] * scale / SB, d = vr[k] * vr[k] + vi[k] * vi[k];
        ir[k] = (p * vr[k] + q * vi[k]) / d; ii[k] = (p * vi[k] - q * vr[k]) / d;
      }
      for (let n = ORDER.length - 1; n >= 0; n--) { const k = ORDER[n]; ir[par[k]] += ir[k]; ii[par[k]] += ii[k]; }
      let err = 0, low = 9;
      for (const k of ORDER) {
        const a = vr[par[k]] - (R[k] * ir[k] - X[k] * ii[k]), b = vi[par[k]] - (R[k] * ii[k] + X[k] * ir[k]);
        err = Math.max(err, Math.hypot(a - vr[k], b - vi[k])); vr[k] = a; vi[k] = b; low = Math.min(low, Math.hypot(a, b));
      }
      if (!isFinite(err) || low < 0.3) return null;
      if (err < 1e-9) { const m = new Float64Array(34); for (let k = 1; k <= N; k++) m[k] = Math.hypot(vr[k], vi[k]); return m; }
    }
    return null;
  }
  const low = m => { let v = 9, b = 0; for (let k = 1; k <= N; k++) if (m[k] < v) { v = m[k]; b = k; } return [v, b]; };

  function maxEvs(bus, limit, scale, kw) {
    const ev = new Float64Array(34);
    const ok = n => { ev[bus] = n * kw; const m = loadFlow(scale, ev); return !!m && low(m)[0] >= limit; };
    if (!ok(0)) return 0;
    let a = 0, b = 1; while (ok(b) && b < 1e5) { a = b; b *= 2; }
    while (b - a > 1) { const c = (a + b) >> 1; if (ok(c)) a = c; else b = c; }
    return a;
  }

  const STEPS = 288, H = 5 / 60;
  const SHAPE = [.52,.47,.44,.43,.45,.52,.62,.70,.68,.64,.62,.62,.63,.62,.61,.63,.70,.84,.96,1,.98,.90,.76,.62];
  const household = t => { const h = (12 + t * H) % 24, a = Math.floor(h); return SHAPE[a] + (SHAPE[(a + 1) % 24] - SHAPE[a]) * (h - a); };
  function rng(a) { a >>>= 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function makeCars(n, seed) {
    const r = rng(seed), c = [];
    for (let i = 0; i < n; i++) { const g = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); c.push([Math.min(Math.max(18.5 + 1.5 * g, 12.1), 35), 6 + 14 * r()]); }
    return c.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  function run(o) {
    const st = o.stations.map(b => ({ bus: b, todo: makeCars(o.cars, o.seed * 1000 + b), on: [], half: false, n: 0, h: 0 }));
    const out = { v: [], vmin: [], bus: [], power: [], st: [], done: 0, hours: 0, below: 0 };
    let wait = 0;
    for (let t = 0; t < STEPS; t++) {
      const now = 12 + t * H, ev = new Float64Array(34); let tot = 0; const snap = {};
      for (const s of st) {
        let came = 0;
        while (s.todo.length && s.todo[0][0] <= now && s.on.length < o.points) { s.on.push(s.todo.shift()); came++; }
        const p = o.kw * (s.half ? .5 : 1), queue = s.todo.filter(c => c[0] <= now).length;
        ev[s.bus] += p * s.on.length; tot += p * s.on.length; snap[s.bus] = [s.on.length, queue, s.half, came, 0];
        for (const c of s.on) { c[1] -= p * H; if (c[1] <= 1e-9) { out.done++; wait += now + H - c[0]; s.n++; s.h += now + H - c[0]; } }
        const before = s.on.length; s.on = s.on.filter(c => c[1] > 1e-9); snap[s.bus][4] = before - s.on.length;
      }
      const m = loadFlow(o.load * household(t), ev) || new Float64Array(34);
      if (o.rule) for (const s of st) s.half = m[s.bus] < o.limit + (s.half ? .02 : .01);
      const [v, b] = low(m);
      out.v.push(m); out.vmin.push(v); out.bus.push(b); out.power.push(tot); out.st.push(snap); if (v < o.limit) out.below += 5;
    }
    out.hours = wait / Math.max(out.done, 1);
    out.stationHours = Object.fromEntries(st.map(s => [s.bus, s.h / Math.max(s.n, 1)]));
    return out;
  }
  // Power through each line in kW (losses left out), used only for line thickness.
  function flows(scale, ev) { const f = new Float64Array(34); for (let k = 1; k <= N; k++) f[k] = P[k] * scale + (ev[k] || 0); for (let n = ORDER.length - 1; n >= 0; n--) f[par[ORDER[n]]] += f[ORDER[n]]; return f; }
  const api = { LINES, par, loadFlow, low, maxEvs, run, flows, household, STEPS, P };
  if (typeof module !== "undefined") module.exports = api; else g.Feeder = api;
})(this);
