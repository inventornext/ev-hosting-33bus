/* Draws the road map, moves one car at a time and turns the needles. */
(function () {
  const C = City, $ = id => document.getElementById(id), NS = "http://www.w3.org/2000/svg";
  const RAW = [[50,510],[320,510],[50,440],[130,440],[220,440],[320,440],[420,380],[320,380],[220,380],[220,320],[130,320],[50,320],[50,50],[130,190],[220,190],[320,320],[320,260],[420,320],[320,190],[320,50],[220,50],[220,130],[130,130],[130,50]];
  const XY = [null, ...RAW.map(([x, y]) => [x - 50 + 3, (510 - y) * .9])];
  const PARK = [[284, 183], [97, 383], [18, 15]];            // top left corner of each car park
  // middle of the houses that belong to each junction (stations have none)
  const HOME = { 2: [238, 29], 3: [43, 90], 4: [128, 89], 5: [146, 29], 6: [228, 86], 7: [335, 84], 8: [318, 138], 9: [226, 138], 10: [142, 198], 11: [128, 137], 12: [43, 138], 13: [40, 380], 14: [48, 262], 15: [142, 252], 17: [240, 251], 18: [377, 240], 19: [245, 314], 20: [330, 398], 21: [198, 392], 22: [198, 314], 23: [48, 328] };
  const ROOF = [["#c4452f", "#7a4a2c"], ["#3f6f9c", "#7a4a2c"], ["#a5562f", "#2f5d46"]], WALL = ["#fff3d6", "#ffffff", "#f3e3c3"];
  const PAINT = ["#c8372d", "#2a6fb0", "#e0a11b", "#3d8a4e", "#7b4a9e", "#d9692a", "#17848c", "#8a5a3c", "#b83a78", "#5c6670", "#6f8f1f", "#33418f"];
  const el = (n, a, p, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; if (p) p.appendChild(e); return e; };
  const map = $("map"), line = (a, b, s, p) => el("line", { x1: XY[a][0], y1: XY[a][1], x2: XY[b][0], y2: XY[b][1], "stroke-linecap": "round", ...s }, p);

  // land and roads
  el("rect", { x: -24, y: -22, width: 424, height: 464, fill: "#dce8cf" }, map);
  const big = r => r[3] >= 14;
  C.ROADS.forEach(r => line(r[0], r[1], { stroke: "#7f8678", "stroke-width": big(r) ? 13 : 10 }, map));
  C.ROADS.forEach(r => line(r[0], r[1], { stroke: big(r) ? "#f7d154" : "#fff", "stroke-width": big(r) ? 10.5 : 7.5 }, map));
  const over = el("g", {}, map);                              // routes being compared
  C.ROADS.forEach(([a, b, m]) => {
    const [x1, y1] = XY[a], [x2, y2] = XY[b], x = (x1 + x2) / 2, y = (y1 + y2) / 2, flat = Math.abs(y1 - y2) < 1, up = Math.abs(x1 - x2) < 1;
    el("text", { x: x + (flat ? 0 : up ? (a === 15 ? -11 : 11) : a === 18 ? 16 : 10), y: y + (flat ? -8 : up ? (a === 21 ? -15 : 3) : -6), "font-size": 9, fill: "#4c5547", "text-anchor": "middle" }, map, m);
  });
  for (let i = 1; i < 25; i++) {
    el("circle", { cx: XY[i][0], cy: XY[i][1], r: 7.5, fill: "#fff", stroke: "#4c5547", "stroke-width": 1 }, map);
    el("text", { x: XY[i][0], y: XY[i][1] + 3.2, "font-size": 9, "text-anchor": "middle", fill: "#22262b" }, map, i);
  }
  // small houses, three at each junction
  Object.entries(HOME).forEach(([n, [x, y]]) => {
    const g = el("g", {}); map.insertBefore(g, over);
    el("line", { x1: XY[n][0], y1: XY[n][1], x2: x, y2: y + 9, stroke: "#7f8678", "stroke-width": 5 }, g);
    el("line", { x1: XY[n][0], y1: XY[n][1], x2: x, y2: y + 9, stroke: "#f4f4ef", "stroke-width": 3.4 }, g);
    el("rect", { x: x - 22, y: y - 1, width: 44, height: 18, rx: 1.5, fill: "#d3d5d0" }, g);
    for (let k = 0; k < 3; k++) {
      const [a, b] = ROOF[(k + +n) % 3], hx = x - 21.5 + 14.7 * k;
      const c = hx + 6.8, B = y - .5, e = { stroke: "#3b2f28", "stroke-width": .55, "stroke-linejoin": "round" };   // seen from the front
      el("rect", { x: c + 2.6, y: B - 14.6, width: 2.2, height: 5, fill: "#8a5a44", ...e }, g);                      // chimney
      el("rect", { x: c - 5, y: B - 8.4, width: 10, height: 8.4, fill: WALL[(k + +n) % 3], ...e }, g);
      el("polygon", { points: `${c - 6.8},${B - 7.8} ${c},${B - 15} ${c + 6.8},${B - 7.8}`, fill: a, ...e }, g);     // roof
      el("rect", { x: c - 3.8, y: B - 5.4, width: 3, height: 5.4, fill: b, ...e }, g);                              // door
      el("rect", { x: c + .7, y: B - 6, width: 3.1, height: 3.1, fill: "#9fd0ea", ...e }, g);                      // window
    }
  });
  // car parks: six plugs each, waiting cars line up below
  const BW = 11.2, BH = 24;
  C.STATIONS.forEach((s, i) => {
    const [px, py] = PARK[i], [nx, ny] = XY[s.node], g = el("g", {}, map);
    el("line", { x1: nx, y1: ny, x2: px + 4, y2: py + BH / 2, stroke: "#7f8678", "stroke-width": 7 }, g);
    el("line", { x1: nx, y1: ny, x2: px + 4, y2: py + BH / 2, stroke: "#b9bec2", "stroke-width": 5 }, g);
    el("rect", { x: px - 2, y: py - 3, width: BW * C.PLUGS + 4, height: BH + 6, fill: "#8d949a" }, g);
    for (let k = 0; k <= C.PLUGS; k++) el("line", { x1: px + k * BW, y1: py, x2: px + k * BW, y2: py + BH, stroke: "#fff", "stroke-width": 1 }, g);
    for (let k = 0; k < C.PLUGS; k++) el("rect", { x: px + k * BW + 3.6, y: py - 5.5, width: 4, height: 5, fill: "#22262b" }, g);
    el("rect", { x: nx - 10, y: ny - 10, width: 20, height: 20, rx: 2, fill: "#0b4ea2", stroke: "#fff", "stroke-width": 1.5 }, g);
    el("text", { x: nx, y: ny + 5.2, "font-size": 15, "font-weight": 700, "text-anchor": "middle", fill: "#fff" }, g, s.id);
  });
  const ring = el("circle", { r: 13, fill: "none", stroke: "#0b4ea2", "stroke-width": 2.4, visibility: "hidden" }, map), cars = el("g", {}, map);

  function makeCar(i) {                                       // seen from above, nose to the right
    const g = el("g", {}, cars), b = el("g", {}, g);
    el("rect", { x: -9.5, y: -5, width: 19, height: 10, rx: 3, fill: PAINT[i], stroke: "#22262b", "stroke-width": .8 }, b);
    el("rect", { x: 2.6, y: -3.8, width: 3, height: 7.6, rx: 1, fill: "#23313d" }, b);
    el("rect", { x: -7.8, y: -3.6, width: 2, height: 7.2, rx: .8, fill: "#23313d" }, b);
    return { g, b, set(x, y, deg) { g.setAttribute("transform", `translate(${x} ${y})`); b.setAttribute("transform", `rotate(${deg}) scale(.8)`); } };
  }

  // voltmeters
  const LO = .86, HI = 1, ang = v => Math.PI * (1 - (Math.min(Math.max(v, LO), HI) - LO) / (HI - LO));
  const at = (v, r) => [50 + r * Math.cos(ang(v)), 50 - r * Math.sin(ang(v))];
  const arc = (a, b, r) => `M${at(a, r)}A${r} ${r} 0 0 1 ${at(b, r)}`;
  const meters = C.STATIONS.map((s, i) => {
    const d = document.createElement("div"); d.className = "m";
    d.innerHTML = `<strong>Station ${s.id}</strong>`;
    const g = el("svg", { viewBox: "0 -1 100 58", "aria-hidden": "true" }, d);
    el("path", { d: arc(LO, HI, 37) + "L87 55L13 55Z", fill: "#fff", stroke: "#22262b", "stroke-width": 1.2, "stroke-linejoin": "round" }, g);
    el("path", { d: arc(LO, C.LIMIT, 32), fill: "none", stroke: "#c4161c", "stroke-width": 5 }, g);
    for (let v = 86; v <= 100; v++) { const q = v / 100, big = v % 5 === 0; el("line", { x1: at(q, 34.5)[0], y1: at(q, 34.5)[1], x2: at(q, big ? 28 : 31)[0], y2: at(q, big ? 28 : 31)[1], stroke: "#22262b", "stroke-width": big ? 1.2 : .6 }, g); }
    [[.9, "0.90"], [.95, "0.95"]].forEach(([v, t]) => el("text", { x: at(v, 44)[0], y: at(v, 44)[1] + 2.5, "font-size": 7, "text-anchor": "middle", fill: "#22262b" }, g, t));
    const nd = el("line", { x1: 50, y1: 50, x2: 50, y2: 16, stroke: "#22262b", "stroke-width": 1.6 }, g); el("circle", { cx: 50, cy: 50, r: 3.2, fill: "#22262b" }, g);
    const n = document.createElement("span"); n.className = "n"; d.appendChild(n);
    const t = document.createElement("span"); d.appendChild(t); $("meters").appendChild(d);
    return { v: 0, to: 0, d, n, t, draw() { const [x, y] = at(this.v, 31); nd.setAttribute("x2", x); nd.setAttribute("y2", y); n.textContent = this.v.toFixed(3) + " pu"; d.classList.toggle("low", this.v < C.LIMIT); } };
  });
  const base = C.volts([0, 0, 0]);
  const count = (on, w) => meters.forEach((m, i) => m.t.innerHTML = `${on[i]} of ${C.PLUGS} plugs<br>` + (w[i] ? `${w[i]} waiting` : "in use"));

  // points along a route, kept to the right side of the road
  function track(path) {
    const seg = []; let L = 0;
    for (let i = 1; i < path.length; i++) {
      const [x1, y1] = XY[path[i - 1]], [x2, y2] = XY[path[i]], len = Math.hypot(x2 - x1, y2 - y1), r = C.ROADS.find(r => (r[0] === path[i - 1] && r[1] === path[i]) || (r[1] === path[i - 1] && r[0] === path[i]));
      seg.push({ x1, y1, dx: x2 - x1, dy: y2 - y1, len, m: r[2], from: L }); L += r[2];
    }
    return m => { const s = seg.find(s => m <= s.from + s.m) || seg[seg.length - 1], f = Math.min(1, (m - s.from) / s.m), deg = Math.atan2(s.dy, s.dx) * 180 / Math.PI; return [s.x1 + s.dx * f - 2.2 * s.dy / s.len, s.y1 + s.dy * f + 2.2 * s.dx / s.len, deg]; };
  }
  function showRoutes(car) {
    over.replaceChildren();
    car.routes.map((r, i) => [r, i]).sort((a, b) => (a[1] === car.to) - (b[1] === car.to)).forEach(([r, i]) => {
      const win = i === car.to;
      el("polyline", { points: r.path.map(n => XY[n].join()).join(" "), fill: "none", stroke: win ? "#0b4ea2" : "#5d646b", "stroke-width": win ? 5 : 2.5, "stroke-dasharray": win ? "none" : "3 5", "stroke-linejoin": "round", "stroke-linecap": "round" }, over);
    });
  }
  const slot = (k, i, waits) => waits ? [PARK[k][0] + 9 + 22 * (i % 3), PARK[k][1] + BH + 11 + 13 * Math.floor(i / 3), 180] : [PARK[k][0] + BW * i + BW / 2, PARK[k][1] + BH / 2 + .5, -90];

  let seed = 18, fleet, plan, i, phase, t, now, car, pos, playing = false, speed = 1, last = 0;
  const say = h => { $("say").innerHTML = h; };
  const s = n => C.STATIONS[n].id;
  function reset() {
    plan = C.evening(seed); i = -1; phase = "next"; t = 0; cars.replaceChildren(); over.replaceChildren();
    meters.forEach((m, k) => { m.v = m.to = base[k]; m.draw(); }); count([0, 0, 0], [0, 0, 0]);
    // every car waits outside its house; a fourth car from the same junction shows up once the first has left
    const seen = {}; ring.setAttribute("visibility", "hidden");
    fleet = plan.map((c, n) => { const k = seen[c.from] = (seen[c.from] ?? -1) + 1, [x, y] = HOME[c.from], v = makeCar(n); v.home = [x + 14.7 * (k % 3 - 1), y + 8.5, 90]; v.set(...v.home); v.late = k >= 3; if (v.late) v.g.setAttribute("visibility", "hidden"); return v; });
  }
  const TIME = { start: 1.8, look: 3.2, out: 1.3, park: .9, read: 2.6 };
  function enter(p) {
    phase = p; t = 0; const c = plan[i];
    if (p === "start") { car = fleet[i]; car.g.setAttribute("visibility", "visible"); pos = track(c.routes[c.to].path); ring.setAttribute("cx", car.home[0]); ring.setAttribute("cy", car.home[1]); ring.setAttribute("visibility", "visible"); say(`<b>Car ${i + 1}</b> needs charging. It is parked at home near junction ${c.from}.`); }
    if (p === "look") { showRoutes(c); say(`<b>Car ${i + 1}</b>: ` + c.routes.map((r, k) => `${s(k)} is ${r.min} min`).join(", ") + `. It picks <b>${s(c.to)}</b>, the nearest.`); }
    if (p === "out") ring.setAttribute("visibility", "hidden");
    if (p === "park") { over.replaceChildren(); car.a = pos(1e9); car.z = slot(c.to, (c.waits ? c.wait : c.on)[c.to] - 1, c.waits); }
    if (p === "read") {
      count(c.on, c.wait); meters.forEach((m, k) => m.to = c.v[k]); const v = c.v[c.to], was = i ? plan[i - 1].v[c.to] : base[c.to];
      say(c.waits ? `All 6 plugs at ${s(c.to)} are taken. <b>Car ${i + 1} has to wait.</b>` : `<b>Car ${i + 1}</b> plugs in at ${s(c.to)}. Voltage there: ${v.toFixed(3)}. ` + (v < C.LIMIT ? `<b class="bad">${was >= C.LIMIT ? "That is too low." : "Still falling."}</b>` : ""));
    }
  }
  function finish() {
    playing = false; phase = "end"; const e = plan[plan.length - 1], n = k => e.on[k] + e.wait[k], lo = [0, 1, 2].filter(k => e.v[k] < C.LIMIT), idle = [0, 1, 2].reduce((a, k) => n(k) < n(a) ? k : a, 0), cars = x => x === 1 ? "1 car" : x + " cars";
    say(`${s(0)} got ${cars(n(0))}` + (e.wait[0] ? `, ${e.wait[0]} still waiting` : "") + (lo.length ? `, and its <b class="bad">voltage is too low (${e.v[0].toFixed(3)})</b>. ` : `. `) + (n(idle) ? `${s(idle)} got ${n(idle) < 3 ? "only " : ""}${cars(n(idle))}. ` : `${s(idle)} is empty. `) + `Every driver took the quickest road.`);
    $("go").textContent = "Another evening";
  }
  function step(dt) {
    meters.forEach(m => { if (Math.abs(m.to - m.v) > 1e-5) { m.v += (m.to - m.v) * Math.min(1, dt * 2.6); m.draw(); } else if (m.v !== m.to) { m.v = m.to; m.draw(); } });
    t += dt; const c = plan[i];
    if (phase === "next") { if (++i >= plan.length) return finish(); return enter("start"); }
    if (phase === "out") {                                    // from the house, down the lane, onto the road
      const f = Math.min(1, t / TIME.out), e = f * f * (3 - 2 * f), a = car.home, z = pos(0), m = [HOME[c.from][0], HOME[c.from][1] + 11], u = 1 - e;
      const x = u * u * a[0] + 2 * u * e * m[0] + e * e * z[0], y = u * u * a[1] + 2 * u * e * m[1] + e * e * z[1];
      const want = Math.atan2(z[1] - m[1], z[0] - m[0]) * 180 / Math.PI, near = (q, d, w) => q + ((((d - q + 540) % 360) + 360) % 360 - 180) * w;
      car.set(x, y, f < .6 ? near(a[2], want, f / .6) : near(want, z[2], (f - .6) / .4));
    }
    if (phase === "drive") { const m = t / .5; car.set(...pos(m)); if (m >= c.routes[c.to].min) enter("park"); return; }
    if (phase === "park") { const f = Math.min(1, t / TIME.park), e = f * f * (3 - 2 * f), a = car.a, z = car.z, turn = ((z[2] - a[2] + 540) % 360) - 180; car.set(a[0] + (z[0] - a[0]) * e, a[1] + (z[1] - a[1]) * e, a[2] + turn * e); }
    if (t >= TIME[phase]) { if (phase === "start") enter("look"); else if (phase === "look") enter("out"); else if (phase === "out") enter("drive"); else if (phase === "park") enter("read"); else phase = "next"; }
  }
  function frame(ms) { if (!playing) return; const dt = Math.min(.05, (ms - last) / 1000) * speed; last = ms; step(dt); if (playing) requestAnimationFrame(frame); }
  $("go").onclick = () => {
    if (phase === "end") { seed = 1 + Math.floor(Math.random() * 1e6); reset(); }
    playing = !playing; $("go").textContent = playing ? "Pause" : "Continue";
    if (playing) { last = performance.now(); requestAnimationFrame(frame); }
  };
  $("fast").onclick = e => { speed = speed === 1 ? 4 : 1; e.target.textContent = speed === 1 ? "Faster" : "Slower"; e.target.setAttribute("aria-pressed", speed > 1); };
  reset();
})();
