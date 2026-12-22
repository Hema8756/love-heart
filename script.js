/* ============================================================
   Love Heart 💗
   Hundreds of glowing "I love you" phrases in 70+ languages
   gather into a rotating 3D heart on a black, starry stage.
   Drag to spin it, tap it and it pulses with little hearts.
   ============================================================ */

"use strict";

/* ---------- "I love you" in many languages ---------- */
const PHRASES = [
  "I love you", "أحبك", "Te amo", "Je t'aime", "Ich liebe dich",
  "Ti amo", "Eu te amo", "Я тебя люблю", "사랑해요", "我爱你",
  "愛してる", "Seni seviyorum", "Kocham cię", "Σ' αγαπώ", "Ik hou van je",
  "Jag älskar dig", "Jeg elsker dig", "Jeg elsker deg", "Rakastan sinua",
  "Miluji tě", "Szeretlek", "Te iubesc", "Обичам те", "Volim te",
  "Ljubim te", "Milujem ťa", "Aš tave myliu", "Es tevi mīlu", "Ma armastan sind",
  "T'estimo", "Maite zaitut", "Táim i ngrá leat", "Dw i'n dy garu di",
  "Tha gaol agam ort", "Mi amas vin", "Ego te amo", "Main tumse pyaar karta hoon",
  "Ami tomake bhalobashi", "Naan unnai kadhalikkiren", "Nenu ninnu premistunnanu",
  "Njan ninne snehikkunnu", "Mīlestība", "Mahal kita", "Aku cinta kamu",
  "Saya sayang awak", "Anh yêu em", "Phom rak khun", "Kuv hlub koj",
  "Nakupenda", "Ngiyakuthanda", "Ke a go rata", "Mo nifẹ rẹ", "A hụrụ m gị n'anya",
  "Ina son ka", "አወድሻለሁ", "دوستت دارم", "میں تم سے پیار کرتا ہوں",
  "তোমাকে ভালোবাসি", "ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ", "હું તને પ્રેમ કરું છું",
  "मी तुझ्यावर प्रेम करतो", "ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ", "ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു",
  "මම ඔයාට ආදරෙයි", "म तिमीलाई माया गर्छु", "Eu amo você", "Qaamuu",
  "Uhibbuka", "Szeretlek téged", "Ik houd van jou", "Të dua", "Սիրում եմ քեզ",
  "მიყვარხარ", "Seni süyemin", "Men seni süyöm", "Bi chamd hairtai",
  "Rwy'n dy garu di", "Aloha wau iā ʻoe", "Ua here vau ia oe", "Oute alofa ia te oe"
];

/* Pink shades for the words, from soft blush to deep rose */
const COLORS = ["#ffd6e8", "#ffb6d5", "#ff8fc0", "#ff6fae", "#ff4f9a", "#e83e8c"];

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

let W = 0, H = 0, DPR = 1;
let heartScale = 1;          // size of the heart in pixels
let particles = [];          // the word particles
let sparkles = [];           // twinkling background stars
let bursts = [];             // little hearts released on tap

let rotation = 0;            // current Y rotation of the heart
let spinVelocity = 0.0035;   // idle auto-rotation speed
let dragging = false;
let lastPointerX = 0;
let movedWhileDown = 0;
let pulse = 0;               // 0..1, decays after a tap
let startTime = performance.now();

/* ---------- Canvas sizing ---------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, W < 640 ? 1.25 : 1.75);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  heartScale = Math.min(W, H) * (W < 640 ? 0.030 : 0.021);
  buildSparkles();
}

/* ---------- Heart shape ----------
   Classic parametric heart curve. A point on the outline is
   pulled toward the centre by a random factor to fill the
   heart, and given a depth (z) so it reads as a 3D volume. */
function heartPoint() {
  const t = Math.random() * Math.PI * 2;
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  const fill = Math.sqrt(Math.random());        // denser near the outline
  const depth = (Math.random() * 2 - 1) * 5.5 * (1 - fill * 0.55);
  return { x: x * fill, y: -y * fill, z: depth };
}

function buildParticles() {
  const count = W < 640 ? 170 : 380;
  particles = [];
  for (let i = 0; i < count; i++) {
    const target = heartPoint();
    particles.push({
      text: PHRASES[i % PHRASES.length],
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      target,
      // Start scattered far away, then fly in during the intro
      x: (Math.random() * 2 - 1) * 60,
      y: (Math.random() * 2 - 1) * 60,
      z: (Math.random() * 2 - 1) * 40,
      delay: Math.random() * 900,
      wobble: Math.random() * Math.PI * 2
    });
  }
}

function buildSparkles() {
  const count = Math.floor((W * H) / 9000);
  sparkles = [];
  for (let i = 0; i < count; i++) {
    sparkles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      size: 0.6 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.6
    });
  }
}

/* Soft four-point star */
function drawSparkle(x, y, size, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(255,200,225,0.9)";
  ctx.shadowBlur = W < 640 ? 0 : 6;
  ctx.beginPath();
  ctx.moveTo(x, y - size * 3);
  ctx.quadraticCurveTo(x, y, x + size * 3, y);
  ctx.quadraticCurveTo(x, y, x, y + size * 3);
  ctx.quadraticCurveTo(x, y, x - size * 3, y);
  ctx.quadraticCurveTo(x, y, x, y - size * 3);
  ctx.fill();
  ctx.restore();
}

/* Small filled heart used for the tap burst */
function drawMiniHeart(x, y, size, alpha, color) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.shadowColor = "rgba(255,80,150,0.8)";
  ctx.shadowBlur = W < 640 ? 0 : 8;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.9);
  ctx.bezierCurveTo(x - size * 1.4, y, x - size * 0.7, y - size * 1.1, x, y - size * 0.35);
  ctx.bezierCurveTo(x + size * 0.7, y - size * 1.1, x + size * 1.4, y, x, y + size * 0.9);
  ctx.fill();
  ctx.restore();
}

function easeOutCubic(v) {
  return 1 - Math.pow(1 - v, 3);
}

/* ---------- Main animation loop ---------- */
function frame(now) {
  const elapsed = now - startTime;
  ctx.clearRect(0, 0, W, H);

  // Twinkling sparkles behind everything
  for (const s of sparkles) {
    const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(s.phase + now * 0.001 * s.speed));
    drawSparkle(s.x, s.y, s.size, twinkle * 0.8);
  }

  // Rotation: idle spin, plus drag momentum easing back to idle
  if (!dragging) {
    rotation += spinVelocity;
    spinVelocity += (0.0035 - spinVelocity) * 0.02;
  }
  pulse *= 0.94;
  const beat = 1 + pulse * 0.12 + Math.sin(now * 0.0022) * 0.012; // gentle heartbeat

  const cosR = Math.cos(rotation);
  const sinR = Math.sin(rotation);
  const cx = W / 2;
  const cy = H / 2 - heartScale * 1.5;

  // Project every word, then paint back-to-front for real depth
  const projected = [];
  for (const p of particles) {
    const intro = easeOutCubic(Math.min(1, Math.max(0, (elapsed - p.delay) / 2200)));
    const wob = Math.sin(now * 0.0012 + p.wobble) * 0.18;
    const x = p.x + (p.target.x - p.x) * intro;
    const y = p.y + (p.target.y + wob - p.y) * intro;
    const z = p.z + (p.target.z - p.z) * intro;

    // Rotate around the vertical axis
    const rx = x * cosR + z * sinR;
    const rz = -x * sinR + z * cosR;

    // Simple perspective: nearer words are bigger and brighter
    const perspective = 42 / (42 + rz);
    projected.push({
      text: p.text,
      color: p.color,
      sx: cx + rx * heartScale * beat * perspective,
      sy: cy + y * heartScale * beat * perspective,
      size: Math.max(5, (W < 640 ? 8.5 : 12.5) * perspective * (heartScale / 9)),
      alpha: Math.min(1, intro * (0.35 + perspective * 0.75)),
      depth: rz
    });
  }
  projected.sort((a, b) => b.depth - a.depth);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const p of projected) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.font = `600 ${p.size}px "Segoe UI", Tahoma, Arial, sans-serif`;
    ctx.fillStyle = p.color;
    ctx.shadowColor = "rgba(255,70,140,0.85)";
    ctx.shadowBlur = W < 640 ? 0 : 9;
    ctx.fillText(p.text, p.sx, p.sy);
    ctx.restore();
  }

  // Little hearts floating up after a tap
  bursts = bursts.filter((b) => now - b.born < 1600);
  for (const b of bursts) {
    const age = (now - b.born) / 1600;
    const bx = b.x + b.vx * age * 90;
    const by = b.y - age * 170 + Math.sin(age * 9 + b.phase) * 8;
    drawMiniHeart(bx, by, b.size * (1 - age * 0.4), 1 - age, b.color);
  }

  requestAnimationFrame(frame);
}

/* ---------- Interaction: drag to spin, tap to pulse ---------- */
canvas.addEventListener("pointerdown", (e) => {
  dragging = true;
  movedWhileDown = 0;
  lastPointerX = e.clientX;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastPointerX;
  lastPointerX = e.clientX;
  movedWhileDown += Math.abs(dx);
  rotation += dx * 0.008;
  spinVelocity = dx * 0.00045;
});

canvas.addEventListener("pointerup", (e) => {
  dragging = false;
  if (movedWhileDown < 6) {
    // A tap: pulse the heart and release a burst of mini hearts
    pulse = 1;
    for (let i = 0; i < 14; i++) {
      bursts.push({
        x: e.clientX + (Math.random() * 2 - 1) * 30,
        y: e.clientY + (Math.random() * 2 - 1) * 20,
        vx: Math.random() * 2 - 1,
        size: 5 + Math.random() * 8,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        phase: Math.random() * Math.PI * 2,
        born: performance.now()
      });
    }
  }
});

canvas.addEventListener("pointercancel", () => { dragging = false; });

/* ---------- Boot ---------- */
window.addEventListener("resize", () => {
  const oldCount = particles.length;
  resize();
  if (Math.abs(oldCount - (W < 640 ? 210 : 380)) > 0) buildParticles();
});

resize();
buildParticles();
requestAnimationFrame(frame);
