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
