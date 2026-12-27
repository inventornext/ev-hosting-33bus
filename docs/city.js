/* Sioux Falls road network, shortest route to a charger, and the voltage at each charger. Same maths as city.py. */
(function (g) {
  const F = typeof module !== "undefined" ? require("./feeder.js") : g.Feeder;
  // junction, junction, minutes, capacity (thousand vehicles)
  const ROADS = [[1,2,6,26],[1,3,4,23],[2,6,5,5],[3,4,4,17],[3,12,4,23],[4,5,2,18],[4,11,6,5],[5,6,4,5],[5,9,5,10],[6,8,2,5],[7,8,3,8],[7,18,2,23],[8,9,10,5],[8,16,5,5],[9,10,3,14],[10,11,5,10],[10,15,6,14],[10,16,4,5],[10,17,8,5],[11,12,6,5],[11,14,4,5],[12,13,3,26],[13,24,4,5],[14,15,5,5],[14,23,4,5],[15,19,3,15],[15,22,3,10],[16,17,2,5],[16,18,3,20],[17,19,2,5],[18,20,4,23],[19,20,4,5],[20,21,6,5],[20,22,5,5],[21,22,2,5],[21,24,3,5],[22,23,4,5],[23,24,2,5]];
  // trips per day starting at junctions 1 to 24, hundreds
  const TRIPS = [88,40,28,116,61,76,121,167,162,452,223,139,146,141,214,261,234,48,128,185,110,244,145,77];
  const STATIONS = [{ id: "A", node: 16, bus: 18 }, { id: "B", node: 24, bus: 25 }, { id: "C", node: 1, bus: 22 }];
  const PLUGS = 6, KW = 50, LIMIT = 0.90, CARS = 12;

  function routes(from) {
    const d = Array(25).fill(Infinity), back = Array(25).fill(0), done = Array(25).fill(false); d[from] = 0;
    for (;;) {
      let u = 0; for (let i = 1; i < 25; i++) if (!done[i] && d[i] < (u ? d[u] : Infinity)) u = i;
      if (!u) break; done[u] = true;
      for (const [a, b, m] of ROADS) { const w = a === u ? b : b === u ? a : 0; if (w && d[u] + m < d[w]) { d[w] = d[u] + m; back[w] = u; } }
    }
    return STATIONS.map(s => { const p = [s.node]; while (p[0] !== from) p.unshift(back[p[0]]); return { min: d[s.node], path: p }; });
  }
  function rng(a) { a >>>= 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function volts(charging) {
    const ev = new Float64Array(34); STATIONS.forEach((s, i) => ev[s.bus] = charging[i] * KW);
    const m = F.loadFlow(1, ev); return STATIONS.map(s => m[s.bus]);
  }
  function evening(seed) {
    const r = rng(seed), w = TRIPS.map((t, i) => STATIONS.some(s => s.node === i + 1) ? 0 : t), sum = w.reduce((a, b) => a + b);
    const on = [0, 0, 0], wait = [0, 0, 0], cars = [];
    for (let c = 0; c < CARS; c++) {
      let x = r() * sum, n = 0; while (x >= w[n]) x -= w[n++];
      const go = routes(n + 1); let k = 0; go.forEach((q, i) => { if (q.min < go[k].min) k = i; });
      const waits = on[k] >= PLUGS; if (waits) wait[k]++; else on[k]++;
      cars.push({ from: n + 1, routes: go, to: k, waits, on: on.slice(), wait: wait.slice(), v: volts(on) });
    }
    return cars;
  }
  const api = { ROADS, TRIPS, STATIONS, PLUGS, KW, LIMIT, CARS, routes, volts, evening };
  if (typeof module !== "undefined") module.exports = api; else g.City = api;
})(this);
