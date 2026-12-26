/* The road picture. All numbers come from feeder.js; this file only draws them.
   The load flow has all 33 buses. The picture shows five of them, along the main line. */
const $ = id => document.getElementById(id), F = Feeder;
const BUS = [3, 6, 10, 14, 18];
const W = 380, TOP = 62, RH = 98, H = TOP + 5 * RH + 6, LINE = 128, ROAD = 168, HALF = 22, SX = 204, SW = 170, LIMIT = 0.90, FIRST = 48, LAST = 204, STEP_MS = 260, SPEED = 210, GAP = 30;
const cv = $("town"), cx = cv.getContext("2d"), base = document.createElement("canvas"), bx = base.getContext("2d");
const S = { st: [6, 18], t: FIRST, play: false, acc: 0, ended: false };
let A, C, scale = 1;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const cur = () => $("smart").checked ? C : A, rowY = i => TOP + i * RH;
const hhmm = t => { const m = 720 + t * 5, h = Math.floor(m / 60) % 24; return (h % 12 || 12) + ":" + String(m % 60).padStart(2, "0") + (h < 12 ? " am" : " pm"); };

/* ---------- numbers ---------- */
function labels() { $("ocars").textContent = $("cars").value; $("opoints").textContent = $("points").value; $("okw").textContent = (+$("kw").value).toFixed(1) + " kW"; }
function calc() {
  labels();
  const o = { stations: S.st, cars: +$("cars").value, points: +$("points").value, kw: +$("kw").value, limit: LIMIT, load: 1, seed: 7 };
  A = F.run({ ...o, rule: false }); C = F.run({ ...o, rule: true });
  const n = o.cars * S.st.length, far = [...S.st].sort((a, b) => (C.stationHours[b] - A.stationHours[b]) - (C.stationHours[a] - A.stationHours[a]))[0];
  const row = (a, f, bad) => `<tr><td>${a}</td>` + [A, C].map(r => `<td class="${bad ? (bad(r) ? "b" : "g") : ""}">${f(r)}</td>`).join("") + "</tr>";
  $("res").innerHTML = row("Voltage too low for", r => r.below + " min", r => r.below > 0) +
    row("Average time at a station", r => (n ? r.hours.toFixed(1) : "0") + " h");
  $("say").textContent = !n ? "There is no station yet. Tap a dashed box to build one." :
    !A.below ? "The line handles this evening. Add more cars, or build a station at the end of the line." :
    C.below ? "Even half power is not enough here. Remove a station or reduce the cars." :
    "Half power saves the voltage, but cars at station " + (BUS.indexOf(far) + 1) + " stay " + (C.stationHours[far] - A.stationHours[far]).toFixed(1) + " h longer.";
  paint(); status();
}
let due = 0; const later = () => { labels(); clearTimeout(due); due = setTimeout(calc, 60); };
function status() {
  const r = cur(), m = r.v[S.t], low = BUS.map((b, i) => m[b] < LIMIT ? i + 1 : 0).filter(Boolean);
  $("clock").textContent = hhmm(S.t);
  const e = $("msg"); e.className = low.length ? "bad" : "";
  let on = 0; for (const k in r.st[S.t]) on += r.st[S.t][k][0];
  if (S.ended) e.textContent = r.below ? "Evening over. Voltage was too low for " + r.below + " minutes. " + (!$("smart").checked && !C.below ? "Now switch on half-power charging and start again." : "Try fewer cars or fewer stations.") : "Evening over. The voltage stayed fine.";
  else if (!S.play && S.t === FIRST) e.textContent = S.st.length ? "Press Start. Cars will come to charge." : "Tap a dashed box to build a charging station.";
  else if (low.length) e.textContent = "Too many cars charging! Voltage is too low at house " + low.join(" and ") + ".";
  else e.textContent = on + " cars are charging. Every house has enough voltage.";
}

/* ---------- picture that changes once per step ---------- */
const mix = (a, b, t) => "rgb(" + a.map((u, i) => Math.round(u + (b[i] - u) * t)).join() + ")";
const dark = t => { const h = 12 + t / 12; return h < 17 ? 0 : h < 19.5 ? (h - 17) / 2.5 : h < 29 ? 1 : 0; };
const vcol = v => v < LIMIT ? "#d81f33" : v < .92 ? "#ee7d00" : "#1f9d55";
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const ROOF = ["#b5523b", "#46698c", "#a8743a", "#4f7f6a", "#6b5b95"], PAINT = ["#e0323f", "#1f74d1", "#f39a12", "#ffffff", "#7b3fb5", "#12a08a", "#f2d024", "#5b6875"];
function text(c, s, x, y, size, col, align = "left", bold = true) { c.font = (bold ? "bold " : "") + size + "px Arial"; c.textAlign = align; c.fillStyle = col; c.fillText(s, x, y); }
function carTop(c, col) { // seen from above, 22 by 12, facing right
  c.fillStyle = "rgba(0,0,0,.25)"; rr(c, -11, -5, 22, 12, 4); c.fill(); c.fillStyle = col; rr(c, -11, -6, 22, 12, 4); c.fill();
  c.fillStyle = "rgba(20,30,45,.78)"; rr(c, 1.5, -4.2, 4, 8.4, 1.4); c.fill(); rr(c, -8, -4, 3, 8, 1.2); c.fill();
}
function house(c, i, v, d) {
  const x = 26, y = rowY(i) + 14, w = 62, h = 34, bad = v < LIMIT;
  c.fillStyle = d > .4 ? "#cfc6b8" : "#f3ead9"; c.fillRect(x, y + 14, w, h);
  c.fillStyle = ROOF[i]; c.beginPath(); c.moveTo(x - 8, y + 16); c.lineTo(x + w / 2, y - 8); c.lineTo(x + w + 8, y + 16); c.closePath(); c.fill();
  c.fillStyle = "#6b4a36"; c.fillRect(x + 25, y + 29, 12, 19);
  const lit = bad ? 0 : Math.min(1, (v - .88) / .06), win = d < .2 ? "#9cc3dd" : bad ? "#3c3a40" : mix([176, 132, 62], [255, 219, 96], lit);
  for (const u of [7, 43]) { if (d > .2 && !bad) { c.fillStyle = `rgba(255,214,90,${.28 * lit})`; c.beginPath(); c.arc(x + u + 6, y + 28, 15, 0, 7); c.fill(); } c.fillStyle = win; c.fillRect(x + u, y + 22, 12, 12); }
  text(c, i + 1, x + w / 2, y + 12, 13, "#fff", "center");
  c.fillStyle = vcol(v); rr(c, x - 12, y + 52, w + 24, 20, 5); c.fill();
  text(c, (v * 100).toFixed(1) + "%" + (bad ? " low" : ""), x + w / 2, y + 66.5, 14, "#fff", "center");
}
function station(c, i, s, pts) {
  const y = rowY(i) + 8, h = 78;
  if (!s) { c.fillStyle = "rgba(255,255,255,.55)"; rr(c, SX, y, SW, h, 8); c.fill(); c.setLineDash([7, 6]); c.lineWidth = 2; c.strokeStyle = "#5b6875"; c.stroke(); c.setLineDash([]); text(c, "+", SX + SW / 2, y + 36, 30, "#2b3440", "center"); text(c, "Build a station", SX + SW / 2, y + 58, 14, "#2b3440", "center"); return; }
  c.fillStyle = "#5a646f"; rr(c, SX, y, SW, h, 8); c.fill();
  const full = Math.min(10, Math.ceil(s[0] / pts * 10 - 1e-9));
  for (let k = 0; k < 10; k++) { const X = SX + 6 + (k % 5) * 32, Y = y + 28 + (k / 5 | 0) * 24; c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 1.2; c.strokeRect(X, Y, 30, 20); if (k < full) { c.save(); c.translate(X + 15, Y + 10); carTop(c, PAINT[(k * 3 + i) % 8]); c.restore(); } }
  c.fillStyle = s[2] ? "#d97700" : "#14843f"; rr(c, SX - 3, y - 4, SW + 6, 27, 6); c.fill();
  const a = SX + 13, b = y + 9.5; c.fillStyle = "#ffe14a"; c.beginPath(); c.moveTo(a + 3, b - 10); c.lineTo(a - 6, b + 2); c.lineTo(a, b + 2); c.lineTo(a - 3, b + 10); c.lineTo(a + 6, b - 2); c.lineTo(a + .5, b - 2); c.closePath(); c.fill();
  text(c, s[0] + " charging" + (s[1] ? ", " + s[1] + " waiting" : ""), SX + 26, y + 14.5, s[1] > 9 ? 12 : 13.5, "#fff");
}
function paint() {
  const c = bx, r = cur(), m = r.v[S.t], d = dark(S.t), pts = +$("points").value;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.fillStyle = mix([176, 214, 150], [66, 92, 88], d); c.fillRect(0, 0, W, H);
  c.fillStyle = "#4b535c"; c.fillRect(ROAD - HALF, 0, 2 * HALF, H);
  c.strokeStyle = "#fff"; c.lineWidth = 1.6; c.setLineDash([12, 12]); c.beginPath(); c.moveTo(ROAD, 0); c.lineTo(ROAD, H); c.stroke(); c.setLineDash([]);
  BUS.forEach((b, i) => { if (r.st[S.t][b]) { c.fillStyle = "#4b535c"; c.fillRect(ROAD + HALF - 1, rowY(i) + 38, SX - ROAD - HALF + 3, 26); } });
  // substation
  c.fillStyle = "#c9ced3"; rr(c, 14, 8, 122, 42, 6); c.fill(); text(c, "Substation", 24, 26, 14, "#1b2430"); text(c, "power starts here", 24, 41, 11.5, "#3a4550", "left", false);
  // the power line, coloured by voltage
  c.lineCap = "round"; let y0 = 50, last = 1;
  const seg = (x1, y1, x2, y2, w, col) => { for (const q of [["rgba(20,26,34,.8)", w + 3], [col, w]]) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); } };
  BUS.forEach((b, i) => { const y = rowY(i) + 14; seg(LINE, y0, LINE, y, 6.5 - i * .8, vcol(m[b])); y0 = y; });
  BUS.forEach((b, i) => { const y = rowY(i) + 14; seg(LINE, y, 88, y + 6, 2, vcol(m[b])); if (r.st[S.t][b]) seg(LINE, y, SX + 4, y, 2.4, vcol(m[b])); c.fillStyle = "#1b2430"; c.beginPath(); c.arc(LINE, y, 6, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(LINE, y, 2.4, 0, 7); c.fill(); });
  BUS.forEach((b, i) => { house(c, i, m[b], d); station(c, i, r.st[S.t][b], pts); });
}

/* ---------- moving cars ---------- */
const cars = [], rand = a => a[Math.random() * a.length | 0], DN = ROAD + 11, UP = ROAD - 11;
const length = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
let tail = 0; // where the last car behind the top edge is, so that cars never enter on top of each other
const way = i => [[DN, -20], [DN, rowY(i) + 51], [SX + 12, rowY(i) + 51]], lead = i => Math.round(length(way(i)) / SPEED * 1000 / STEP_MS);
function visit(i, away) {
  const y = rowY(i) + 51, p = away ? [[SX + 12, y], [DN, y], [DN, H + 20]] : way(i);
  if (away) { if (cars.some(c => !c.up && c.y > y - 60 && c.y < y + 26)) return; } // wait for a gap in the traffic
  else { if (tail > GAP * 3) return; tail = Math.max(0, tail) + GAP; }
  cars.push({ p, L: length(p), s: away ? 0 : GAP - tail, v: SPEED, col: rand(PAINT), once: true, y: away ? y : -20 });
}
function pass(up, s) { const p = up ? [[UP, H + 20], [UP, -20]] : [[DN, -20], [DN, H + 20]]; return { p, L: H + 40, s, v: 55 + Math.random() * 30, col: rand(PAINT), up }; }
if (!calm) { for (let i = 0; i < 4; i++) cars.push(pass(true, i * 150)); }
function moveCars(dt) { tail = Math.max(0, tail - SPEED * dt); for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; c.s += c.v * dt; if (c.s >= c.L) { if (c.once) cars.splice(i, 1); else cars[i] = pass(c.up, -Math.random() * 120); } } }
function drawCars() {
  const night = dark(S.t) > .3;
  for (const c of cars) {
    if (c.s < 0) continue; let s = c.s, i = 1, l = 0; for (; i < c.p.length; i++) { l = Math.hypot(c.p[i][0] - c.p[i - 1][0], c.p[i][1] - c.p[i - 1][1]); if (s <= l) break; s -= l; } if (i >= c.p.length) continue;
    const a = c.p[i - 1], b = c.p[i], u = s / l; c.y = a[1] + (b[1] - a[1]) * u; cx.save(); cx.translate(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); cx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
    if (night) { cx.fillStyle = "rgba(255,240,170,.35)"; cx.beginPath(); cx.moveTo(10, -3); cx.lineTo(25, -7); cx.lineTo(25, 7); cx.lineTo(10, 3); cx.fill(); }
    carTop(cx, c.col); cx.restore();
  }
}

/* ---------- running the evening ---------- */
function advance() {
  S.t++; if (S.t >= LAST) { S.t = LAST; S.play = false; S.ended = true; $("go").textContent = "Start again"; }
  if (!calm && S.play) { const r = cur(), n = r.st[S.t]; BUS.forEach((b, i) => { if (!n[b]) return; if (r.st[Math.min(LAST, S.t + lead(i))][b][3]) visit(i, false); if (n[b][4]) visit(i, true); }); }
  paint(); status();
}
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (S.play) { S.acc += dt * 1000; while (S.acc >= STEP_MS && S.play) { S.acc -= STEP_MS; advance(); } }
  moveCars(dt); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(base, 0, 0); cx.setTransform(scale, 0, 0, scale, 0, 0); drawCars(); requestAnimationFrame(frame);
}
function size() { const w = cv.clientWidth || 360, r = Math.min(2.5, devicePixelRatio || 1); scale = w / W * r; cv.width = base.width = Math.round(W * scale); cv.height = base.height = Math.round(H * scale); if (A) paint(); }
function rewind() { S.t = FIRST; S.ended = false; for (let i = cars.length - 1; i >= 0; i--) if (cars[i].once) cars.splice(i, 1); }
$("go").onclick = () => { if (S.play) { S.play = false; $("go").textContent = "Continue"; } else { if (S.ended) rewind(); S.play = true; S.acc = 0; $("go").textContent = "Pause"; paint(); } status(); };
$("smart").onchange = () => { paint(); status(); };
cv.onclick = e => { const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, i = Math.floor((y - TOP) / RH); if (x < SX - 8 || i < 0 || i > 4) return; const k = BUS[i], q = S.st.indexOf(k); if (q < 0) S.st.push(k); else S.st.splice(q, 1); S.st.sort((u, v) => u - v); if (S.ended) { rewind(); $("go").textContent = "Start"; } calc(); };
for (const i of ["cars", "points", "kw"]) $(i).oninput = later;
document.querySelectorAll(".st button").forEach(b => b.onclick = () => { const e = $(b.dataset.s); b.dataset.d > 0 ? e.stepUp() : e.stepDown(); later(); });
addEventListener("resize", size); size(); calc(); requestAnimationFrame(frame);
