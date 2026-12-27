const $ = (selector) => document.querySelector(selector);
const scene = $(".scene");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Lanterns: click one and it floats up and away ----------
let released = 0;
function release(lantern) {
  if (lantern.dataset.gone) return;
  lantern.dataset.gone = "yes";
  lantern.style.pointerEvents = "none";
  const rise = lantern.firstElementChild;
  const side = Math.random() < 0.5 ? -1 : 1;
  const top = lantern.getBoundingClientRect().bottom + scrollY + 60;
  const scale = lantern.getScreenCTM().a;
  const up = -top / scale;
  $("#count").textContent = ++released === 1 ? "There it goes. You've let 1 lantern go." : `You've let ${released} lanterns go.`;
  const flight = calm
    ? rise.animate({ opacity: [1, 0] }, { duration: 600, fill: "forwards" })
    : rise.animate([
        { transform: "translate(0, 0)", easing: "ease-in" },
        { transform: `translate(${side * 36}px, ${up * 0.3}px) rotate(${side * 5}deg)`, offset: 0.42, easing: "linear" },
        { transform: `translate(${side * -22}px, ${up * 0.65}px) rotate(${side * -4}deg)`, offset: 0.72, easing: "linear" },
        { transform: `translate(${side * 14}px, ${up}px)` },
      ], { duration: 5200, fill: "forwards" });
  // A new lantern drifts up into the empty spot a little later
  flight.finished.then(() => setTimeout(() => {
    flight.cancel();
    if (!calm) rise.animate([{ transform: "translate(0, 150px) scale(.5)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 2600, easing: "ease-out" });
    lantern.style.pointerEvents = "";
    delete lantern.dataset.gone;
  }, 5000));
}
document.querySelectorAll("[data-lantern]").forEach((lantern) => {
  lantern.addEventListener("click", () => release(lantern));
  lantern.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); release(lantern); } });
});

// ---------- Mini Wendy says hi, then makes a random face ----------
const hey = $(".hey"), said = $(".hey span"), mini = $(".mini");
const FACES = [">-<", "^-^", ">w<", "^o^", "^_^", ":3", ":D", ";)", "<3", "\\(^o^)/", "o(^-^)o", "UwU", "=^.^="];
let deck = [], turn = 0, talkTimer;

function nextFace() {
  if (!deck.length) deck = FACES.filter((f) => f !== said.textContent).sort(() => Math.random() - 0.5);
  return deck.pop();
}
function talk() {
  turn = (turn + 1) % 3;                       // hi, face, face, hi, face, face...
  const face = turn > 0;
  said.textContent = face ? nextFace() : "Hi, welcome!";
  said.className = face ? "face" : "";
  said.style.rotate = face ? `${Math.round(5 + Math.random() * 11) * (Math.random() < 0.5 ? -1 : 1)}deg` : "";
  if (!calm) hey.animate({ scale: [0.7, 1.08, 1] }, { duration: 260, easing: "ease-out" });
}
function keepTalking() { clearInterval(talkTimer); if (!calm) talkTimer = setInterval(() => { if (!hey.matches(":hover, :focus-visible")) talk(); }, 3500); }
function poke() {
  talk(); keepTalking();
  if (!calm) mini.animate({ translate: ["0 0", "0 -16px", "0 0", "0 -6px", "0 0"] }, { duration: 480, easing: "ease-out" });
}
hey.addEventListener("click", poke);
mini.addEventListener("click", poke);
keepTalking();

// ---------- Koi: they wander, and dart off when you touch the water near them ----------
const fish = [...document.querySelectorAll(".koi")].map((el) => ({
  el, tail: el.querySelector(".tail"),
  x: +el.dataset.x, y: +el.dataset.y, size: +el.dataset.s, angle: +el.dataset.a,
  turn: 0, speed: 0.5, beat: Math.random() * 6, scared: 0, goal: +el.dataset.x,
}));
const REACH = 95;
const POND = { left: 90, right: 1510, top: 700, bottom: 830 };

function scare(e) {
  const spot = new DOMPoint(e.clientX, e.clientY).matrixTransform(scene.getScreenCTM().inverse());
  for (const f of fish) {
    const dx = f.x - spot.x, dy = (f.y - spot.y) / 0.62;
    if (f.scared > 0.6 || Math.hypot(dx, dy) > REACH) continue;
    f.angle = Math.atan2(dy, dx) * 0.55 + (dx < 0 ? Math.sign(dy || 1) * Math.PI * 0.45 : 0) + (Math.random() - 0.5) * 0.4;
    f.scared = 1;
    if (calm) f.el.animate({ opacity: [1, 0, 0, 1] }, 4000);
  }
}
$(".pond").addEventListener("pointermove", scare);
$(".pond").addEventListener("pointerdown", scare);

function swim(now) {
  const step = Math.min((now - (swim.last ?? now)) / 16.7, 3);
  swim.last = now;
  if (scene.getBoundingClientRect().bottom > 0) {
    for (const f of fish) {
      f.scared = Math.max(0, f.scared - 0.011 * step);
      f.speed += ((0.55 + f.scared ** 1.5 * 8.5) - f.speed) * 0.16 * step;
      f.turn += ((Math.random() - 0.5) * 0.0022 - f.turn * 0.02) * step;
      // Each fish heads for its own spot, picks a new one when it arrives, and turns back at the edges
      const out = f.x < POND.left || f.x > POND.right || f.y < POND.top || f.y > POND.bottom;
      if (out) {
        const home = Math.atan2(765 - f.y, f.goal - f.x);
        const off = Math.atan2(Math.sin(home - f.angle), Math.cos(home - f.angle));
        f.angle += off * (0.018 + f.scared * 0.05) * step;
      }
      if (Math.abs(f.goal - f.x) < 60) f.goal = 150 + Math.random() * 1300;
      if (!out && !f.scared && Math.cos(f.angle) * (f.goal - f.x) < 0) f.angle += 0.004 * step * (Math.sin(f.angle) < 0 ? -1 : 1);
      f.angle += f.turn * step;
      f.x += Math.cos(f.angle) * f.speed * step;
      f.y = Math.min(848, Math.max(668, f.y + Math.sin(f.angle) * f.speed * 0.62 * step));
      f.beat += (0.07 + f.speed * 0.055) * step;
      const size = f.size * (0.72 + (f.y - 668) / 520);
      f.el.setAttribute("transform", `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${size.toFixed(3)} ${(size * 0.62).toFixed(3)}) rotate(${(f.angle * 57.3 + Math.sin(f.beat) * 3).toFixed(1)})`);
      f.tail.setAttribute("transform", `rotate(${(Math.sin(f.beat - 0.9) * (12 + f.scared * 14)).toFixed(1)} -14 0)`);
    }
  }
  requestAnimationFrame(swim);
}
if (!calm) requestAnimationFrame(swim);

// ---------- Pinned tabs ----------
const bar = $("#bar"), tabs = [...document.querySelectorAll(".top nav a")];
function follow() {
  bar.classList.toggle("solid", scrollY > 40);
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const here = atEnd ? tabs.at(-1) : tabs.findLast((tab) => $(tab.hash).getBoundingClientRect().top < innerHeight * 0.4) ?? tabs[0];
  tabs.forEach((tab) => tab === here ? tab.setAttribute("aria-current", "true") : tab.removeAttribute("aria-current"));
}
addEventListener("scroll", follow, { passive: true });
follow();

// ---------- Typed intro ----------
const typed = $("#typed");
if (typed && !calm) {
  const text = typed.textContent;
  let i = 0;
  typed.setAttribute("aria-label", text);
  typed.textContent = "";
  const timer = setInterval(() => { typed.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(timer); }, 38);
}

// ---------- Stars ----------
const canvas = $("#stars");
function drawStars() {
  const ratio = Math.min(devicePixelRatio, 2), w = canvas.clientWidth, h = canvas.clientHeight, ctx = canvas.getContext("2d");
  canvas.width = w * ratio; canvas.height = h * ratio;
  ctx.scale(ratio, ratio);
  ctx.fillStyle = "#ffe9b8";
  for (let i = 0; i < w / 18; i++) { ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, Math.random() + 0.5, 0, 6.3); ctx.fill(); }
}
addEventListener("resize", drawStars);
drawStars();

// ---------- The paper crane: flutters down from the moon, sits with mini Wendy for a while, then flies home ----------
{
  const NS = "http://www.w3.org/2000/svg", root = $(".crane"), part = (c) => root.querySelector(`.crane-${c}`);
  const make = (tag, attrs, to) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); to?.append(e); return e; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), n1 = (v) => v.toFixed(1), smooth = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * clamp(t)))})`;
  const LIGHT = [255, 250, 228], WARM = [255, 214, 138], DEEP = [240, 170, 84], SEAT = [366, 701];

  const IN = [[1190, 262], [1080, 330], [960, 440], [820, 450], [690, 400], [570, 430], [480, 540], [420, 640], SEAT];
  const OUT = [SEAT, [390, 640], [470, 560], [600, 480], [740, 430], [880, 450], [1010, 420], [1110, 330], [1190, 262]];
  function along(k, p) {
    const s = clamp(p) * (k.length - 1), i = Math.min(k.length - 2, Math.floor(s)), t = s - i, [a, b, c, d] = [k[Math.max(0, i - 1)], k[i], k[i + 1], k[Math.min(k.length - 1, i + 2)]];
    return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3));
  }

  // Every fold is one flat piece of paper. The crane is drawn facing right.
  const paper = part("paper"), F = {};
  for (const n of ["farBack", "farFront", "tailB", "tailA", "neckB", "neckA", "head", "crown", "bodyB", "bodyA"]) F[n] = make("polygon", {}, paper);
  make("circle", { cx: 0, cy: 3, r: 21, fill: "url(#ci)", stroke: "none" }, paper);
  for (const n of ["wingBack", "wingFront"]) F[n] = make("polygon", {}, paper);
  const set = (n, pts, fill) => { F[n].setAttribute("points", pts.map((p) => p.map(n1).join()).join(" ")); F[n].setAttribute("fill", fill); };
  function wing(back, front, f, dx, lean, dim) {   // f: 1 is straight up, 0 is flat out, below 0 is a downstroke
    const flat = 1 - Math.abs(f), A = [15 + dx, -3], B = [-19 + dx, -2], C = [-2 + dx, -7], T = [dx + lean * (0.55 + flat * 0.6), -4 - 72 * f + 10 * flat];
    const at = (p, t, x) => [p[0] + (T[0] - p[0]) * t + x, p[1] + (T[1] - p[1]) * t - 5 * flat];
    set(back, [C, B, at(B, 0.45, -8), T], mix(WARM, DEEP, dim + flat * 0.35)); set(front, [A, at(A, 0.45, 8), T, C], mix(LIGHT, WARM, dim + flat * 0.4));
  }
  function fold(f, nod) {
    wing("farBack", "farFront", f * 0.93, 6, 30, 0.6);
    set("tailB", [[-15, -4], [-60, -40], [-6, 12]], mix(LIGHT, WARM, 0.75)); set("tailA", [[-60, -40], [-9, 8], [0, 19]], mix(WARM, DEEP, 0.7));
    const h = [45 + nod * 7, -46 + nod * 9];
    set("neckB", [[10, -5], [h[0] - 5, h[1] + 3], h, [4, 12]], mix(LIGHT, WARM, 0.15)); set("neckA", [h, [h[0] + 4, h[1] + 8], [0, 19], [6, 8]], mix(WARM, DEEP, 0.4));
    set("head", [[h[0] - 5, h[1] + 3], [h[0] + 3, h[1] - 4], [h[0] + 27, h[1] + 13 + nod * 4], [h[0] + 4, h[1] + 9]], mix(LIGHT, WARM, 0.1)); set("crown", [[h[0] - 5, h[1] + 3], [h[0] + 3, h[1] - 4], [h[0] + 12, h[1] + 2.4], [h[0] + 3, h[1] + 4]], "#e8503c");
    set("bodyB", [[-20, -2], [-2, -10], [0, 20]], mix(WARM, DEEP, 0.3)); set("bodyA", [[-2, -10], [18, -4], [0, 20]], mix(LIGHT, WARM, 0.55));
    wing("wingBack", "wingFront", f, 0, -30, 0);
  }

  const dust = Array.from({ length: 34 }, () => ({ el: make("path", { d: "M0 -5Q.7 -.7 5 0Q.7 .7 0 5Q-.7 .7 -5 0Q-.7 -.7 0 -5z", opacity: 0 }, part("dust")), life: 0 }));
  let turn = 0, owed = 0, hopAt = -9e9;
  function sprinkle(x, y, s) { Object.assign(dust[turn++ % dust.length], { x: x + (Math.random() - 0.5) * 34 * s, y: y + (Math.random() - 0.5) * 24 * s, vx: (Math.random() - 0.5) * 16, vy: 8 + Math.random() * 14, life: 1, size: (0.4 + Math.random() * 0.7) * (0.5 + s / 2), rate: 0.5 + Math.random() * 0.4 }); }

  // face: -1 looks left, 1 looks right. lift: how high off the grass.
  function place(x, y, size, tilt, face, f, nod, now, ground) {
    fold(f, nod);
    const thin = Math.abs(face) < 0.12 ? 0.12 * (face < 0 ? -1 : 1) : face;
    part("bird").setAttribute("transform", `translate(${n1(x)} ${n1(y - 20 * size)}) scale(${size.toFixed(3)})`); paper.setAttribute("transform", `scale(${thin.toFixed(2)} 1) rotate(${n1(tilt)} 0 4)`);
    part("halo").setAttribute("opacity", (0.86 + 0.14 * Math.sin(now / 620)).toFixed(2));
    const pool = part("pool"), shade = part("shade"), near = clamp(1 - (SEAT[1] - y) / 170) * clamp(1 - Math.abs(x - SEAT[0]) / 170);
    if (ground || near > 0) { pool.setAttribute("cx", n1(x)); pool.setAttribute("cy", 704); pool.setAttribute("opacity", near.toFixed(2)); }
    else { pool.setAttribute("cx", n1(x)); pool.setAttribute("cy", n1(705 + clamp((x - 500) / 400) * 30)); pool.setAttribute("opacity", (0.5 * clamp((x - 470) / 80) * size).toFixed(2)); }
    shade.setAttribute("cx", n1(x)); shade.setAttribute("cy", 702); shade.setAttribute("opacity", (near ** 3 * 0.4).toFixed(2));
  }

  const FLY = 7000, STAY = 11000, LEAVE = 6200, HIDE = 2600;
  let from, before;
  function loop(now) {
    from ??= now + 1200; const dt = Math.min(0.05, (now - (before ?? now)) / 1000); before = now;
    const t = now < from ? -1 : (now - from) % (FLY + STAY + LEAVE + HIDE), S = t - FLY, Q = S - STAY;
    const here = t >= 0 && Q < LEAVE; root.style.visibility = here || dust.some((d) => d.life > 0) ? "visible" : "hidden"; part("bird").style.display = here ? "" : "none"; if (!here) { part("pool").setAttribute("opacity", 0); part("shade").setAttribute("opacity", 0); }
    if (here) {
      if (S < 0 || Q >= 0) {
        const leaving = Q >= 0, p = leaving ? (Q / LEAVE) ** 1.25 : 1 - (1 - t / FLY) ** 1.3, k = leaving ? OUT : IN, [x, y] = along(k, p), [x2, y2] = along(k, p + 0.012), [x1, y1] = along(k, p - 0.012);
        const far = leaving ? 1 - p : p, size = 0.46 + 0.7 * smooth(clamp(far * 1.35)), dir = leaving ? 1 : -1;
        const slope = Math.atan2(y2 - y1, Math.abs(x2 - x1) + 0.01) * 57.3, settle = leaving ? 0 : smooth(clamp((p - 0.86) / 0.14));
        const busy = clamp(0.35 - slope / 60 + settle + (leaving ? 1 - p * 2 : 0)), beat = Math.sin(now / (settle > 0.2 ? 95 : 135));     // flaps hard going up and landing, glides going down
        const f = 0.5 + beat * (0.2 + 0.4 * busy);
        const face = leaving ? -1 + 2 * smooth(clamp(Q / 520)) : -1;
        const end = settle > 0.75 ? (settle - 0.75) * 4 : 0;
        part("bird").setAttribute("opacity", clamp(far * 14).toFixed(2));
        place(x, y - beat * 5 * busy * size * (1 - end), size, clamp(slope * 0.55, -26, 20) * (1 - settle) - 20 * settle * (1 - end), face, f * (1 - end) + 0.86 * end, 0.1 * Math.sin(now / 300) * (1 - end), now);
        owed += dt * 17; while (owed > 1) { owed--; sprinkle(x + 24 * -dir * size, y - 20 * size, size); }
      } else {
        // Sitting: a slow breath, a curious look at mini Wendy, a little ruffle, and one small hop closer
        const ruffle = [1900, 6300].reduce((a, r) => a + (S > r && S < r + 750 ? Math.sin((S - r) / 750 * Math.PI) : 0), 0), look = smooth(clamp((S - 3000) / 500)) - smooth(clamp((S - 5600) / 500)), crouch = smooth(clamp((S - STAY + 700) / 600));
        const jump = clamp((now - hopAt) / 900), hop = jump < 1 ? Math.sin(jump * Math.PI) : 0, step = clamp((S - 8000) / 520), skip = Math.sin(step * Math.PI);
        const x = SEAT[0] - 12 * smooth(step) + 12 * smooth(clamp((S - STAY + 1200) / 500));
        const f = 0.86 + Math.sin(now / 900) * 0.04 - (ruffle * 0.3 + hop * 0.45 + skip * 0.3) * (0.5 + 0.5 * Math.sin(now / 55)) - crouch * 0.35;
        part("bird").setAttribute("opacity", 1);
        place(x, SEAT[1] - hop * 46 - skip * 12, 1.16, Math.sin(now / 1100) * 1.6 + look * 9 - hop * 10, jump < 1 && now - hopAt < 900 ? -Math.cos(jump * Math.PI * 2) : -1, f, look * 0.75 + Math.sin(now / 800) * 0.08 + crouch * 0.4, now, true);
        owed += dt * (hop ? 34 : 3); while (owed > 1) { owed--; sprinkle(x, SEAT[1] - 34 - hop * 46, 1.3); }
      }
    }
    for (const d of dust) {
      if (d.life <= 0) continue; d.life -= dt * d.rate; d.x += (d.vx + Math.sin(now / 300 + d.size * 40) * 9) * dt; d.y += d.vy * dt;
      d.el.setAttribute("opacity", clamp(d.life * 2).toFixed(2)); d.el.setAttribute("transform", `translate(${n1(d.x)} ${n1(d.y)}) rotate(${n1(d.life * 160)}) scale(${(d.size * Math.sin(clamp(d.life) * 3.1)).toFixed(2)})`);
    }
    requestAnimationFrame(loop);
  }
  paper.addEventListener("click", () => { if (performance.now() - hopAt > 900) hopAt = performance.now(); });   // tap it for a happy twirl
  if (calm) { root.style.visibility = "visible"; place(...SEAT, 1.16, 0, -1, 0.86, 0.1, 0, true); } else requestAnimationFrame(loop);
}
