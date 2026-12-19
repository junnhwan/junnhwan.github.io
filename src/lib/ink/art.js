import { fishArt } from './fish.js';
import { pondPainting } from './pond.js';

export const { PI, sin, cos, sqrt, min, max, hypot, abs, atan2 } = Math;
export const tau = PI * 2,
  mix = (a, b, p) => a + (b - a) * p,
  clamp = (x, a = 0, b = 1) => max(a, min(x, b));
export const ease = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function sheet(w, h, d = 1) {
  const el = document.createElement('canvas');
  el.width = Math.ceil(w * d);
  el.height = Math.ceil(h * d);
  const g = el.getContext('2d');
  g.scale(d, d);
  return g;
}
export function glow(g, x, y, w, h, tint, opacity = 1) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  let grad = g.createRadialGradient(0, 0, 0.03, 0, 0, 1);
  grad.addColorStop(0, tint);
  grad.addColorStop(1, 'transparent');
  g.globalAlpha *= opacity;
  g.fillStyle = grad;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
export function dot(g, x, y, r, tint) {
  g.fillStyle = tint;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}
export function pool(g, x, y, R, light = false, amt = 0.55) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.12);
  for (let k = 0; k < 5; k++) {
    const r = R * (0.31 + 0.145 * k);
    g.beginPath();
    g.ellipse(0, 0, r, r * 0.79, 0, k * 1.6, 4.87 + k * 1.6);
    g.strokeStyle = light ? '#d4eada' : '#426a62';
    g.lineWidth = k === 1 ? 1.3 : 0.8;
    g.globalAlpha = (0.7 - k * 0.1) * amt;
    g.stroke();
  }
  g.restore();
}

// The pigment is mapped along a bent spine, with a nearly rigid skull and a flexible tail.
const buffs = new Map();
export function swim(
  g,
  key,
  kind,
  x,
  y,
  length,
  heading,
  bend,
  beat,
  kick,
  opacity = 1,
  night = false,
  deep = 0,
) {
  if (!buffs.has(key)) buffs.set(key, sheet(900, 740));
  const pen = buffs.get(key),
    sprite = fishArt()[kind];
  pen.clearRect(0, 0, 900, 740);
  let from = 0,
    last = 0;
  const amp = 0.072 + kick * 0.052;
  for (let i = 0; i <= 900; i++) {
    const u = (i - 48) / 816;
    const taper = max(0, u);
    const arc = sin(PI * u) * bend;
    const wave = sin(beat - 5.15 * u) * taper ** 1.62 * amp + 0.012 * sin(beat - 1.63 * u);
    const off = Math.round(170 + 816 * (arc + wave));
    if (off !== last || i === 900) {
      if (i > from) pen.drawImage(sprite, from, 0, i - from, 400, from, last, i - from, 400);
      last = off;
      from = i;
    }
  }
  g.save();
  g.translate(x, y);
  g.rotate(heading + PI);
  g.scale(length / 408, length / 408);
  g.globalAlpha *= opacity;
  glow(g, 135, 14, 180, 77, night ? '#92cfbf' : '#193a36', night ? 0.23 : 0.13);
  if (deep > 0.02) g.globalAlpha *= 1 - 0.39 * deep;
  g.drawImage(pen.canvas, -24, -185, 450, 370);
  if (night && kind === 1) {
    g.globalCompositeOperation = 'screen';
    g.globalAlpha *= 0.23;
    g.drawImage(pen.canvas, -24, -186, 450, 370);
  }
  g.restore();
}
export function plant(g, i, x, y, r, rot, op, night = false) {
  const a = pondPainting(),
    img = i === 3 ? a.flower : a.pad[i];
  g.save();
  g.globalAlpha *= op;
  g.translate(x, y);
  g.rotate(rot);
  g.scale(r, r * 0.91);
  glow(g, 0.05, 0.12, 1.2, 1.2, night ? '#000a12' : '#264a38', night ? 0.84 : 0.35);
  g.drawImage(img, -1.16, -1.16, 2.32, 2.32);
  g.restore();
}
const slopeNoise = Array.from({ length: 3000 }, random(899));
function cloud(v) {
  const a = Math.floor(v),
    f = v - a;
  return mix(slopeNoise[a % 3000], slopeNoise[(a + 1) % 3000], f * f * (3 - 2 * f));
}
function mountains(g, night) {
  const rand = random(631);
  const color = night ? '152,194,187' : '41,83,79';
  glow(g, 204, 116, 163, 86, night ? '#60989c' : '#75978c', 0.17);
  dot(g, 238, 72, 23, night ? '#e9dcb3' : '#c45b40');
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 1050; i++) {
      let x = i * 0.35;
      const m =
        cloud(x * 0.015 + j * 100) * 44 + cloud(x * 0.053 + j * 50) * 13 + cloud(x * 0.2 + 54) * 6 + rand() * 2;
      const y = 126 - (j % 2 ? 1 - x / 370 : x / 370) * 36 + j * 22 - m;
      const a = g.createLinearGradient(0, y, 0, 194);
      a.addColorStop(0, 'rgba(' + color + ',' + (0.075 + 0.034 * j + 0.04 * rand()) + ')');
      a.addColorStop(0.57, 'rgba(' + color + ',.04)');
      a.addColorStop(1, 'rgba(' + color + ',0)');
      g.fillStyle = a;
      g.fillRect(x, y, 0.88, 200 - y);
      if (j === 2 && rand() < 0.1) {
        g.fillStyle = 'rgba(' + color + ',.48)';
        for (let k = 0; k < 12; k++) g.fillRect(x + rand() * 2 - 1, y - 6 * rand(), rand() * 1.3, 1);
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = 100 + k * 17 + rand() * 9,
      y = 58 + rand() * 22;
    g.lineWidth = 1.2;
    g.strokeStyle = night ? '#d0dbd7' : '#2e4842';
    g.beginPath();
    g.moveTo(x - 5, y);
    g.quadraticCurveTo(x - 2, y, x, y + 3);
    g.quadraticCurveTo(x + 1, y, x + 7, y - 3);
    g.stroke();
  }
}
function reeds(g, night) {
  const rand = random(754);
  for (let j = 0; j < 14; j++) {
    const x = 298 + rand() * 24,
      reach = 28 + rand() * 123;
    g.beginPath();
    g.moveTo(x, 183);
    g.quadraticCurveTo(x - reach * 0.24, 92, x - reach, 30 + rand() * 122);
    g.quadraticCurveTo(x - reach * 0.31, 85, x - 2, 183);
    g.fillStyle = night ? '#97bbb9' : '#2f6660';
    g.globalAlpha = 0.22 + rand() * 0.49;
    g.fill();
  }
  g.globalAlpha = 1;
}
export function vignette(canvas, kind, night) {
  const d = 2;
  canvas.width = 360 * d;
  canvas.height = 220 * d;
  const g = canvas.getContext('2d');
  g.scale(d, d);
  const rand = random(4563);
  const muted = night ? '#80ada6' : '#67958c';
  if (kind === 'peaks') {
    mountains(g, night);
  } else {
    glow(g, 199, 117, 155, 86, muted, 0.165);
    g.globalAlpha = 0.18;
    g.drawImage(pondPainting().base, 10, 12, 325, 190);
    g.globalAlpha = 1;
    if (kind === 'lotus') {
      pool(g, 154, 133, 74, night, 0.38);
      plant(g, 1, 238, 69, 51, 0.6, 0.51, night);
      plant(g, 0, 273, 114, 66, -1.5, 0.8, night);
      plant(g, 2, 184, 128, 49, -2, 0.73, night);
      plant(g, 3, 218, 105, 40, 0.25, 0.98, night);
      swim(g, 'mini', 0, 95, 113, 84, -0.27, 0.146, 2, 0, 0.94, night);
    } else if (kind === 'reeds') {
      pool(g, 148, 118, 76, night, 0.44);
      reeds(g, night);
      swim(g, 'mini', 1, 180, 93, 147, 0.56, 0.164, 1, 0, 0.94, night);
      dot(g, 237, 61, 12, night ? '#eedcb5' : '#b35840');
    } else {
      plant(g, 1, 246, 55, 30, 0.28, 0.48, night);
      plant(g, 0, 283, 76, 52, -2.15, 0.65, night);
      plant(g, 3, 252, 91, 22, 0.23, 0.88, night);
      pool(g, 172, 118, 77, night, 0.49);
      swim(g, 'mini', 0, 177, 111, 135, 0.86, 0.157, 1.1, 0.2, 0.95, night);
      swim(g, 'mini', 1, 219, 138, 96, 3.87, 0.16, 1.67, 0.3, 0.8, night);
    }
  }
  for (let j = 0; j < 295; j++) {
    const x = 45 + rand() * 287,
      y = 23 + rand() * 171;
    g.globalAlpha = rand() ** 2 * 0.41;
    dot(g, x, y, 0.22 + rand() ** 7 * 1.75, j % 4 ? muted : '#bb8b42');
  }
  g.globalCompositeOperation = 'destination-in';
  g.globalAlpha = 1;
  const grad = g.createRadialGradient(190, 113, 68, 190, 113, 178);
  grad.addColorStop(0, '#000');
  grad.addColorStop(0.66, '#000b');
  grad.addColorStop(1, '#0000');
  g.fillStyle = grad;
  g.fillRect(0, 0, 360, 220);
  const feather = g.createLinearGradient(0, 0, 0, 220);
  for (const [a, c] of [
    [0, '#0000'],
    [0.21, '#000'],
    [0.74, '#000'],
    [1, '#0000'],
  ])
    feather.addColorStop(a, c);
  g.fillStyle = feather;
  g.fillRect(0, 0, 360, 220);
}
export function finial(el, night) {
  el.width = 212;
  el.height = 164;
  const g = el.getContext('2d');
  g.scale(2, 2);
  const rings = pondPainting().ring;
  g.save();
  g.translate(53, 41);
  g.globalAlpha = 0.45;
  for (let k = 0; k < 2; k++) {
    g.rotate(PI);
    if (night && k) g.filter = 'invert(1)';
    g.drawImage(rings[k], -40, -40, 80, 80);
  }
  g.restore();
  swim(g, 'tail', 0, 32, 40, 39, -1.12, 0.17, 2, 0, 1, night);
  swim(g, 'tail', 1, 74, 42, 39, 2.02, 0.17, 2, 0, 1, night);
}
