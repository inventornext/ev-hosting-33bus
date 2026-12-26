/* The town map. All numbers come from feeder.js; this file only draws them. */
const $ = id => document.getElementById(id), F = Feeder;
const POS = [null,[2,0],[3,0],[3,1],[2,1],[2,2],[2,3],[1,3],[1,2],[1,1],[1,0],[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[4,0],[4,1],[4,2],[4,3],[3,2],[3,3],[3,4],[2,4],[1,4],[1,5],[2,5],[3,5],[4,5],[4,6],[4,7]];
const CW = 78, CH = 74, RD = 20, COLS = 5, ROWS = 8, W = COLS * CW + RD, H = ROWS * CH + RD, LIMIT = 0.90, FIRST = 48, LAST = 204, STEP_MS = 260;
const cv = $("town"), cx = cv.getContext("2d"), base = document.createElement("canvas"), bx = base.getContext("2d");
const S = { st: [18, 25, 33], t: FIRST, play: false, acc: 0, ended: false, touched: false };
let A, C, scale = 1;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const cur = () => $("smart").checked ? C : A;
const plot = k => ({ x: RD + POS[k][0] * CW, y: RD + POS[k][1] * CH, w: CW - RD, h: CH - RD });
const hhmm = t => { const m = 720 + t * 5, h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ":" + String(m % 60).padStart(2, "0") + (h < 12 ? " am" : " pm"); };

/* ---------- numbers ---------- */
function labels() { $("ocars").textContent = $("cars").value; $("opoints").textContent = $("points").value; $("okw").textContent = (+$("kw").value).toFixed(1) + " kW"; }
function calc() {
  labels();
  const o = { stations: S.st, cars: +$("cars").value, points: +$("points").value, kw: +$("kw").value, limit: LIMIT, load: 1, seed: 7 };
  A = F.run({ ...o, rule: false }); C = F.run({ ...o, rule: true });
  const n = o.cars * S.st.length, far = [...S.st].sort((a, b) => (C.stationHours[b] - A.stationHours[b]) - (C.stationHours[a] - A.stationHours[a]))[0];
  const row = (a, f, bad) => `<tr><td>${a}</td>` + [A, C].map(r => `<td class="${bad ? (bad(r) ? "b" : "g") : ""}">${f(r)}</td>`).join("") + "</tr>";
  $("res").innerHTML = row("Voltage too low for", r => r.below + " min", r => r.below > 0) + row("Lowest voltage", r => (Math.min(...r.vmin) * 100).toFixed(1) + "%", r => r.below > 0) +
    row("Cars charged by noon", r => r.done + " of " + n) + row("Average time at a station", r => (n ? r.hours.toFixed(1) : "0") + " h");
  $("say").textContent = !n ? "There is no station yet. Tap a house on the map to build one." :
    !A.below ? "The line handles this evening. Add more cars, or build a station far from the substation." :
    C.below ? "Even half power is not enough here. Remove a station or reduce the cars." :
    "Half power saves the voltage, but cars at station " + far + " stay " + (C.stationHours[far] - A.stationHours[far]).toFixed(1) + " h longer.";
  paint(); status();
}
let due = 0; const later = () => { labels(); clearTimeout(due); due = setTimeout(calc, 60); };
function status() {
  const r = cur(), m = r.v[S.t], low = []; for (let k = 2; k <= 33; k++) if (m[k] < LIMIT) low.push(k);
  $("clock").textContent = hhmm(S.t);
  const e = $("msg"); e.className = low.length ? "bad" : "";
  let on = 0; for (const k in r.st[S.t]) on += r.st[S.t][k][0];
  if (!S.play && !S.touched && !S.ended) e.textContent = "Press Start to begin the evening. Tap a house to build a charging station there.";
  else if (S.ended) e.textContent = r.below ? "The evening is over. The voltage was too low for " + r.below + " minutes. Try half-power charging." : "The evening is over. The voltage stayed high enough everywhere.";
  else if (low.length) e.textContent = "Voltage too low at " + low.length + (low.length > 1 ? " places" : " place") + ". Lights are dim near number " + r.bus[S.t] + ". " + on + " cars are charging.";
  else e.textContent = on ? on + " cars are charging. Lowest voltage " + (r.vmin[S.t] * 100).toFixed(1) + "% at number " + r.bus[S.t] + "." : S.play ? "Cars will arrive soon." : "Tap a house to build a station. Tap a station to remove it.";
}

/* ---------- picture that changes once per step ---------- */
const mix = (a, b, t) => "rgb(" + a.map((u, i) => Math.round(u + (b[i] - u) * t)).join() + ")";
const dark = t => { const h = 12 + t / 12; return h < 17 ? 0 : h < 19.5 ? (h - 17) / 2.5 : h < 29 ? 1 : Math.max(0, 1 - (h - 29) / 1.5); };
function vcol(v) { if (v < LIMIT) return "#e02338"; const t = Math.min(1, (v - LIMIT) / .1); return t < .35 ? mix([245, 130, 10], [214, 180, 20], t / .35) : mix([214, 180, 20], [40, 170, 85], Math.min(1, (t - .35) / .3)); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const ROOF = ["#b5523b", "#8a5a44", "#46698c", "#a8743a", "#6b5b95", "#4f7f6a"];
function tree(c, x, y, s) { c.fillStyle = "#6d4c33"; c.fillRect(x - 1, y - 2, 2, 5); c.fillStyle = "#3f8f4a"; c.beginPath(); c.arc(x, y - 5 * s, 5 * s, 0, 7); c.fill(); c.fillStyle = "#57a85f"; c.beginPath(); c.arc(x - 1.4 * s, y - 6.4 * s, 2.6 * s, 0, 7); c.fill(); }
function house(c, p, k, v, d) {
  const x = p.x + 8, y = p.y + 13, w = 27, h = 19, lit = v >= LIMIT ? Math.max(.75, Math.min(1, (v - .86) / .1)) : .16;
  c.fillStyle = "#f3ead9"; c.fillRect(x, y + 8, w, h);
  c.fillStyle = ROOF[k % 6]; c.beginPath(); c.moveTo(x - 4, y + 9); c.lineTo(x + w / 2, y - 5); c.lineTo(x + w + 4, y + 9); c.closePath(); c.fill();
  c.fillStyle = "#6b4a36"; c.fillRect(x + 11, y + 17, 6, 10);
  const win = d > .2 ? mix([70, 62, 60], [255, 214, 92], lit) : "#9cc3dd";
  c.fillStyle = win; c.fillRect(x + 3, y + 12, 6, 6); c.fillRect(x + 19, y + 12, 6, 6);
  tree(c, p.x + p.w - 10, p.y + 34, k % 3 ? 1 : 1.25);
}
function carTop(c, col, w = 13, h = 7) { c.fillStyle = col; rr(c, -w / 2, -h / 2, w, h, 2.2); c.fill(); c.fillStyle = "rgba(20,30,45,.75)"; c.fillRect(w * .08, -h / 2 + 1.2, w * .18, h - 2.4); c.fillRect(-w * .36, -h / 2 + 1.2, w * .14, h - 2.4); }
const PAINT = ["#e0323f", "#1f74d1", "#f39a12", "#ffffff", "#7b3fb5", "#12a08a", "#f2d024", "#38424e"];
function station(c, p, k, s, pts) {
  c.fillStyle = "#59636e"; rr(c, p.x, p.y, p.w, p.h, 4); c.fill();
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1;
  const full = Math.min(8, Math.ceil(s[0] / pts * 8 - 1e-9));
  for (let i = 0; i < 8; i++) {
    const X = p.x + 3 + (i % 4) * 13.2, Y = p.y + 20 + Math.floor(i / 4) * 12.5;
    c.strokeRect(X, Y, 12, 10.5);
    if (i < full) { c.save(); c.translate(X + 6, Y + 5.2); c.scale(.78, .92); carTop(c, PAINT[(i * 3 + k) % 8]); c.restore(); }
  }
  c.fillStyle = s[2] ? "#e07b00" : "#14843f"; rr(c, p.x - 1, p.y - 3, p.w + 2, 19, 4); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); const a = p.x + 9, b = p.y + 6.5; c.moveTo(a + 2, b - 7); c.lineTo(a - 4, b + 1.4); c.lineTo(a, b + 1.4); c.lineTo(a - 2, b + 7.4); c.lineTo(a + 4.4, b - 1.4); c.lineTo(a + .4, b - 1.4); c.closePath(); c.fill();
  c.font = "bold 11px Arial"; c.textAlign = "left"; c.fillText(s[0] + "/" + pts, p.x + 18, p.y + 10.5);
}
function substation(c, p) {
  c.fillStyle = "#c9ced3"; rr(c, p.x, p.y, p.w, p.h, 4); c.fill(); c.strokeStyle = "#7d8791"; c.lineWidth = 1; c.strokeRect(p.x + 3, p.y + 3, p.w - 6, p.h - 20);
  for (const u of [12, 34]) { c.fillStyle = "#54616e"; c.fillRect(p.x + u, p.y + 16, 14, 14); c.fillStyle = "#8d99a5"; for (const q of [2, 6, 10]) c.fillRect(p.x + u + q, p.y + 9, 2, 7); }
  c.fillStyle = "#1b2430"; c.font = "bold 9.5px Arial"; c.textAlign = "center"; c.fillText("Substation", p.x + p.w / 2, p.y + p.h - 6);
}
function paint() {
  const c = bx, r = cur(), m = r.v[S.t], d = dark(S.t), pts = +$("points").value, kw = +$("kw").value;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.fillStyle = "#4b535c"; c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1.1; c.setLineDash([6, 7]);
  for (let i = 0; i <= COLS; i++) { c.beginPath(); c.moveTo(i * CW + RD / 2, 0); c.lineTo(i * CW + RD / 2, H); c.stroke(); }
  for (let j = 0; j <= ROWS; j++) { c.beginPath(); c.moveTo(0, j * CH + RD / 2); c.lineTo(W, j * CH + RD / 2); c.stroke(); }
  c.setLineDash([]); c.fillStyle = "#4b535c"; for (let i = 0; i <= COLS; i++) for (let j = 0; j <= ROWS; j++) c.fillRect(i * CW, j * CH, RD, RD);
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { c.fillStyle = "#a9d08e"; rr(c, RD + i * CW, RD + j * CH, CW - RD, CH - RD, 4); c.fill(); }
  // park and pond on the plots without a bus
  c.fillStyle = "#93c47a"; rr(c, RD + CW, RD + 6 * CH, 3 * CW - RD, 2 * CH - RD, 6); c.fill();
  c.fillStyle = "#6fb7dd"; c.beginPath(); c.ellipse(RD + 2.35 * CW, RD + 6.95 * CH, 48, 25, -.12, 0, 7); c.fill();
  for (const [a, b] of [[1.2, 6.35], [1.5, 6.25], [1.3, 7.4], [3.2, 6.4], [3.45, 6.8], [3.3, 7.45], [2, 7.55], [2.6, 6.3], [1.15, 6.9]]) tree(c, RD + a * CW, RD + b * CH, 1.35);
  for (const [a, b] of [[4.15, 4.4], [4.5, 4.3], [4.35, 4.65]]) tree(c, RD + a * CW, RD + b * CH, 1.35);
  for (let k = 1; k <= 33; k++) {
    const p = plot(k), s = r.st[S.t][k];
    if (k === 1) { substation(c, p); continue; }
    if (m[k] < LIMIT && !s) { c.fillStyle = "#f3a9a5"; rr(c, p.x, p.y, p.w, p.h, 4); c.fill(); }
    if (s) station(c, p, k, s, pts); else house(c, p, k, m[k], d);
  }
  if (d > 0) { c.fillStyle = `rgba(14,24,58,${.42 * d})`; c.fillRect(0, 0, W, H); }
  // things that must stay readable at night: lit windows, stations, the line and the numbers
  for (let k = 2; k <= 33; k++) { const p = plot(k), s = r.st[S.t][k]; if (s) station(c, p, k, s, pts); else if (d > .2 && m[k] >= LIMIT) { c.fillStyle = mix([190, 150, 80], [255, 218, 100], Math.min(1, (m[k] - .9) / .06)); c.fillRect(p.x + 11, p.y + 25, 6, 6); c.fillRect(p.x + 27, p.y + 25, 6, 6); } }
  const ev = {}; for (const k in r.st[S.t]) ev[k] = r.st[S.t][k][0] * kw * (r.st[S.t][k][2] ? .5 : 1);
  const fl = F.flows(F.household(S.t), ev), node = k => { const p = plot(k); return [p.x + p.w - 5, p.y + 4]; };
  c.lineCap = "round"; c.lineJoin = "round";
  for (const pass of [0, 1]) for (const [f, t] of F.LINES) { const a = node(f), b = node(t), w = 1.6 + 4.6 * Math.sqrt(fl[t] / 4500); c.strokeStyle = pass ? vcol(m[t]) : "rgba(20,26,34,.75)"; c.lineWidth = pass ? w : w + 2; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  for (let k = 1; k <= 33; k++) { const [x, y] = node(k); c.fillStyle = "#1b2430"; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 1.5, 0, 7); c.fill(); }
  for (let k = 2; k <= 33; k++) {
    const p = plot(k), bad = m[k] < LIMIT; c.fillStyle = bad ? "#c8202f" : "rgba(255,255,255,.93)"; rr(c, p.x + 1, p.y + p.h - 11, p.w - 2, 12, 3); c.fill();
    c.font = "bold 10px Arial"; c.textAlign = "left"; c.fillStyle = bad ? "#fff" : "#6a747f"; c.fillText(k, p.x + 5, p.y + p.h - 1.6);
    c.textAlign = "right"; c.fillStyle = bad ? "#fff" : "#1b2430"; c.fillText((m[k] * 100).toFixed(1) + "%", p.x + p.w - 4, p.y + p.h - 1.6);
    const q = r.st[S.t][k] ? r.st[S.t][k][1] : 0;
    for (let i = 0; i < Math.min(q, 4); i++) { c.save(); c.translate(p.x + 8 + i * 14, p.y + p.h + 6); c.scale(.85, .85); carTop(c, PAINT[(i + 1) % 8]); c.restore(); }
    if (q > 4) { c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText("+" + (q - 4), p.x + 57, p.y + p.h + 9.5); }
  }
}

/* ---------- cars that move all the time ---------- */
const X = i => i * CW + RD / 2, Y = j => j * CH + RD / 2, LANE = 4.4, rand = a => a[Math.random() * a.length | 0];
function lane(pts) { // shift to the left side of the street, as in India
  const d = []; for (let i = 1; i < pts.length; i++) { const a = pts[i][0] - pts[i - 1][0], b = pts[i][1] - pts[i - 1][1], l = Math.hypot(a, b) || 1; d.push([b / l * LANE, -a / l * LANE]); }
  return pts.map((p, i) => { const a = d[i - 1], b = d[i]; if (!a) return [p[0] + b[0], p[1] + b[1]]; if (!b) return [p[0] + a[0], p[1] + a[1]]; const same = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < .1; return same ? [p[0] + a[0], p[1] + a[1]] : [p[0] + a[0] + b[0], p[1] + a[1] + b[1]]; });
}
function length(p) { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
// Streets do not cross the park (columns 2 to 4, last two rows).
const closed = (a, b) => { const j = (a[1] + b[1]) / 2, i = (a[0] + b[0]) / 2; return i > 1 && i < 4 && j > 6 && j < 8; };
function drive(from, to) { // shortest way, with a random choice between equal ones
  const key = n => n[0] + n[1] * 9, D = { [key(to)]: 0 }, q = [to], near = n => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [n[0] + d[0], n[1] + d[1]]).filter(m => m[0] >= 0 && m[0] <= COLS && m[1] >= 0 && m[1] <= ROWS && !closed(n, m));
  while (q.length) { const n = q.shift(); for (const m of near(n)) if (D[key(m)] === undefined) { D[key(m)] = D[key(n)] + 1; q.push(m); } }
  let n = from; const p = [[X(n[0]), Y(n[1])]]; while (D[key(n)]) { n = rand(near(n).filter(m => D[key(m)] === D[key(n)] - 1)); p.push([X(n[0]), Y(n[1])]); } return p;
}
const corner = () => { let n; do n = [Math.random() * (COLS + 1) | 0, Math.random() * (ROWS + 1) | 0]; while (n[1] === 7 && (n[0] === 2 || n[0] === 3)); return n; };
const cars = [];
function toStation(k, secs, away) {
  const [c, r] = POS[k], j = r + 1, side = Math.random() < .5 ? 0 : 1, gate = [X(c) + CW / 2, Y(j)], near = [c + side, j];
  let far; do far = corner(); while (Math.abs(far[0] - near[0]) + Math.abs(far[1] - near[1]) < 2 || Math.abs(far[0] - near[0]) + Math.abs(far[1] - near[1]) > 5);
  let p = lane([...drive(far, near), gate]); p.push([gate[0], gate[1] - 22]); if (away) { p = lane([gate, ...drive(near, far)]); p.unshift([gate[0], gate[1] - 22]); }
  cars.push({ p, v: length(p) / secs, s: 0, col: rand(PAINT), ev: true });
}
function wander() { const a = corner(); const c = { v: 34 + Math.random() * 30, s: 0, col: rand(PAINT), at: a }; next(c); return c; }
function next(c) { let b; do b = corner(); while (b[0] === c.at[0] && b[1] === c.at[1]); c.p = lane(drive(c.at, b)); c.at = b; c.s = 0; }
if (!calm) for (let i = 0; i < 22; i++) cars.push(wander());
function moveCars(dt) {
  for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; c.s += c.v * dt; if (c.s >= length(c.p)) { if (c.ev) cars.splice(i, 1); else next(c); } }
}
function drawCars() {
  const night = dark(S.t) > .3;
  for (const c of cars) {
    let s = c.s, i = 1, l = 0; for (; i < c.p.length; i++) { l = Math.hypot(c.p[i][0] - c.p[i - 1][0], c.p[i][1] - c.p[i - 1][1]); if (s <= l) break; s -= l; } if (i >= c.p.length) continue;
    const a = c.p[i - 1], b = c.p[i], u = l ? s / l : 0; cx.save(); cx.translate(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); cx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
    if (night) { cx.fillStyle = "rgba(255,240,170,.35)"; cx.beginPath(); cx.moveTo(6, -2); cx.lineTo(21, -6); cx.lineTo(21, 6); cx.lineTo(6, 2); cx.fill(); }
    carTop(cx, c.col); if (c.ev) { cx.fillStyle = "#19c25a"; cx.fillRect(-2.4, -1.7, 3.2, 3.4); } cx.restore();
  }
}

/* ---------- running the evening ---------- */
function advance() {
  S.t++; if (S.t >= LAST) { S.t = LAST; S.play = false; S.ended = true; $("go").textContent = "Start again"; }
  const r = cur(), L = 6; if (!calm && S.play) { const f = r.st[Math.min(LAST, S.t + L)], n = r.st[S.t]; for (const k in f) for (let i = 0; i < f[k][3]; i++) toStation(+k, L * STEP_MS / 1000); for (const k in n) for (let i = 0; i < n[k][4]; i++) toStation(+k, 1.9, true); }
  paint(); status();
}
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (S.play) { S.acc += dt * 1000; while (S.acc >= STEP_MS && S.play) { S.acc -= STEP_MS; advance(); } }
  moveCars(dt); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(base, 0, 0); cx.setTransform(scale, 0, 0, scale, 0, 0); drawCars();
  if (!S.touched && !S.play && !S.ended) { const p = plot(28), g = calm ? 0 : (Math.sin(now / 260) + 1) * 1.6; cx.lineWidth = 3; cx.strokeStyle = "#ffd400"; rr(cx, p.x - 2 - g, p.y - 2 - g, p.w + 4 + 2 * g, p.h + 4 + 2 * g, 6); cx.stroke(); cx.fillStyle = "#1b2430"; rr(cx, p.x - 9, p.y - 21, 76, 17, 4); cx.fill(); cx.fillStyle = "#ffd400"; cx.font = "bold 11px Arial"; cx.textAlign = "center"; cx.fillText("Tap to build", p.x + 29, p.y - 9); }
  requestAnimationFrame(frame);
}
function size() { const w = cv.clientWidth || 360, r = Math.min(2.5, devicePixelRatio || 1); scale = w / W * r; cv.width = base.width = Math.round(W * scale); cv.height = base.height = Math.round(H * scale); if (A) paint(); }
$("go").onclick = () => { if (S.play) { S.play = false; $("go").textContent = "Continue"; } else { if (S.ended || S.t >= LAST) { S.t = FIRST; for (let i = cars.length - 1; i >= 0; i--) if (cars[i].ev) cars.splice(i, 1); } S.ended = false; S.play = true; S.acc = 0; $("go").textContent = "Pause"; paint(); } status(); };
$("smart").onchange = () => { paint(); status(); };
cv.onclick = e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H; for (let k = 2; k <= 33; k++) { const p = plot(k); if (x >= p.x - 8 && x <= p.x + p.w + 8 && y >= p.y - 8 && y <= p.y + p.h + 8) { const i = S.st.indexOf(k); if (i < 0) S.st.push(k); else S.st.splice(i, 1); S.st.sort((a, b) => a - b); S.touched = true; calc(); return; } } };
for (const i of ["cars", "points", "kw"]) $(i).oninput = later;
document.querySelectorAll(".st button").forEach(b => b.onclick = () => { const e = $(b.dataset.s); b.dataset.d > 0 ? e.stepUp() : e.stepDown(); later(); });
addEventListener("resize", size); size(); calc(); requestAnimationFrame(frame);
