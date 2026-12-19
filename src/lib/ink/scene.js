import {
  sheet,
  swim,
  plant,
  glow,
  dot,
  random,
  tau,
  PI,
  sin,
  cos,
  sqrt,
  min,
  max,
  hypot,
  abs,
  atan2,
  clamp,
  ease,
  mix,
} from './art.js';
import { pondPainting } from './pond.js';

function moonDisk() {
  const g = sheet(276, 276),
    r = random(1527);
  g.save();
  g.arc(138, 138, 130, 0, tau);
  g.clip();
  const grd = g.createLinearGradient(50, 0, 232, 262);
  grd.addColorStop(0, '#fffce5');
  grd.addColorStop(0.68, '#f3e8c9');
  grd.addColorStop(1, '#a9c5bb');
  g.fillStyle = grd;
  g.fillRect(0, 0, 276, 276);
  for (let i = 0; i < 122; i++) glow(g, r() * 276, r() * 276, r() * 40, 25 * r(), '#587574', 0.09 * r());
  for (let i = 0; i < 4800; i++) {
    g.globalAlpha = r() * 0.18;
    dot(g, r() * 276, r() * 276, r() * 1.4, '#b2a474');
  }
  g.restore();
  return g.canvas;
}
function lunarPool(g, px, py, r, t, disturb) {
  const moon = (lunarPool.disk ??= moonDisk());
  g.save();
  g.translate(px, py);
  glow(g, 0, 0, r * 4, r * 3.8, '#c2ebdb', 0.13);
  glow(g, 0, 0, r * 1.9, r * 1.86, '#fff3cf', 0.21);
  const rand = random(773),
    alpha = g.globalAlpha;
  const scale = g.getTransform().d;
  const count = Math.max(20, Math.round(2 * r * scale)),
    top = Math.round((py - r) * scale) / scale - py;
  for (let j = 0; j < count; j++) {
    const k = j / count,
      flutter = 0.18 + 3.3 * k ** 5 + disturb * 5;
    const dx = flutter * (0.54 * sin(60 * k + t) + 0.57 * sin(102 * k - t) + 0.26 * cos(310 * k + 2 * t));
    g.globalAlpha = alpha * (0.91 - 0.18 * k - 0.095 * rand() ** 6);
    g.drawImage(moon, 0, 276 * k, 276, 276 / count, -r + dx, top + j / scale, 2 * r, 1 / scale);
  }
  for (let i = 0; i < 95; i++) {
    const k = rand(),
      x = (rand() - 0.5) * r * (2.4 - k) + sin(t * 1.2 + i) * 2;
    g.globalAlpha = alpha * (1 - k) * (0.15 + 0.105 * sin(i + 1.25 * t)) * (1 - disturb * 0.65);
    g.fillStyle = '#f7edca';
    g.fillRect(x, r * (0.68 + k * 1.98), 3 + rand() * r * 0.63, rand() * 1.1 + 0.3);
  }
  g.restore();
}
function makeLettering(w, h, night, d) {
  const small = w / h < 1.04;
  const fs = small ? min(w * 0.166, h * 0.117) : min(w * 0.094, h * 0.156, 166);
  const g = sheet(w, fs * 2.1, d);
  let x = w / 2,
    y = 1.06 * fs;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = night ? '#f1ebd9' : '#202d28';
  g.letterSpacing = -fs * 0.046 + 'px';
  g.font = 'italic 350 ' + fs + 'px "Newsreader Variable", Georgia, serif';
  g.fillText('junnhwan', x - 2, y);
  const size = clamp(fs * 0.128, 10.5, 16);
  g.letterSpacing = size * 0.36 + 'px';
  g.font = '450 ' + size + 'px "Newsreader Variable", Georgia, serif';
  g.fillText('BE HERE NOW', x + size * 0.2, y + max(35, fs * 0.54));
  return { img: g.canvas, fs };
}

const lifetime = 2.48;
function waveRadius(f, reach) {
  return 4 + (reach - 4) * f * (1.36 - 0.36 * f);
}

// A feathered lens samples the painted pond once. Align both copies to the same
// device pixels so the text and scales stay still as the sampling window grows.
function bendWater(g, pond, patch, x, y, r, gain, d) {
  if (r < 4 || gain < 0.035) return;
  const width = min(12, r * 0.74),
    outer = (r + width) * d;
  const left = Math.floor(x * d - outer),
    top = Math.floor(y * d - outer),
    n = Math.ceil(outer * 2) + 2;
  const cx = x * d - left,
    cy = y * d - top;
  const mask = patch.createRadialGradient(cx, cy, (r - width) * d, cx, cy, outer);
  mask.addColorStop(0, 'transparent');
  mask.addColorStop(0.5, '#000');
  mask.addColorStop(1, 'transparent');
  const zoom = 1 + (2.65 * gain * ease(4, 26, r)) / r;
  patch.save();
  patch.beginPath();
  patch.rect(0, 0, n, n);
  patch.clip();
  patch.clearRect(0, 0, n, n);
  patch.fillStyle = mask;
  patch.fillRect(0, 0, n, n);
  patch.globalCompositeOperation = 'source-in';
  patch.drawImage(pond, x * d - cx / zoom, y * d - cy / zoom, n / zoom, n / zoom, 0, 0, n, n);
  patch.restore();
  g.globalAlpha = 0.88 * ease(0.035, 0.25, gain);
  g.drawImage(patch.canvas, 0, 0, n, n, left / d, top / d, n / d, n / d);
}

function drawRipple(g, pond, patch, wave, reach, fade, d, night) {
  const { x, y, phase } = wave;
  const gain = fade * (1 - phase) ** 1.56;
  bendWater(g, pond, patch, x, y, waveRadius(phase, reach), gain * wave.refraction, d);
  for (let j = 0; j < 3; j++) {
    const age = phase * lifetime - j * 0.165;
    if (age < 0) break;
    const r = waveRadius(age / lifetime, reach);
    const alpha = gain * (j === 0 ? 0.22 + 0.78 * ease(0, 0.085, age) : ease(0, 0.14, age)) * (1 - j * 0.3);
    const shade = night ? '#cce3d8' : '#38665c';
    const grad = g.createLinearGradient(x - r, y - r, x + r, y + r);
    grad.addColorStop(0, shade);
    grad.addColorStop(0.48, 'transparent');
    grad.addColorStop(1, shade);
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.strokeStyle = grad;
    g.globalAlpha = alpha * 0.115;
    g.lineWidth = 3.5;
    g.stroke();
    g.globalAlpha = alpha * (night ? 0.64 : 0.7);
    g.lineWidth = j ? 0.93 : 1.18;
    g.stroke();
    g.beginPath();
    g.arc(x, y, r - 1.6, 0, tau);
    g.strokeStyle = night ? '#e4ebd8' : '#fffef7';
    g.lineWidth = 1.12;
    g.globalAlpha = alpha * (night ? 0.1 : 0.29);
    g.stroke();
  }
}

export function inkScene(scene, signal, motion) {
  const root = document.documentElement;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '两尾锦鲤游过荷叶，轻点水面泛起涟漪');
  const g = canvas.getContext('2d', { alpha: false });
  if (!g) return;
  const surface = sheet(1, 1),
    patch = sheet(1, 1);
  surface.canvas.setAttribute('aria-hidden', 'true');
  const a = pondPainting();
  scene.prepend(canvas, surface.canvas);
  const header = root.querySelector('#masthead'),
    brand = header.querySelector('.brand'),
    cue = scene.querySelector('.descend');
  const logo = brand.querySelector('svg').cloneNode(true);
  logo.classList.add('returning');
  logo.querySelector('.snout').remove();
  scene.append(logo);
  const rand = random(7324),
    dust = Array.from({ length: 202 }, () => [rand(), rand(), rand(), rand()]);
  const waves = [],
    tracks = [{}, {}];
  let w = 0,
    h = 0,
    d = 1,
    t = 0,
    frame = 0,
    prev = 0,
    visible = true,
    move = 0,
    p = 0,
    bar,
    travel,
    small,
    night,
    still,
    back,
    type,
    brandX,
    brandY;
  let nextDrop = 6.2,
    beatStart = -1,
    drop = null,
    reach = 0,
    wet = false;
  const scroll = () => {
    if (window.scrollY >= travel && header.classList.contains('stuck') && !still) return;
    if (window.scrollY < h) visible = true;
    if (still) header.classList.toggle('stuck', window.scrollY > bar);
    move = 1;
    start();
  };
  function addWave(x, y, power = 1, touch = false, age = 0) {
    const born = touch ? performance.now() : t - age;
    // When taps overlap, let the older lenses settle instead of cutting them off.
    if (touch) {
      let count = 0;
      for (let i = waves.length - 1; i >= 0; i--) {
        if (waves[i].touch && ++count >= 2) waves[i].settleAt ??= born;
      }
    }
    waves.push({ x, y, power, touch, phase: 0, born, refraction: 1 });
    if (waves.length > 5) {
      const ambient = waves.findIndex((wave) => !wave.touch);
      waves.splice(max(0, ambient), 1);
    }
  }
  function refresh() {
    if (!w) return;
    night = root.classList.contains('dark');
    still = motion.matches;
    const s = sheet(w, h, d);
    s.fillStyle = night ? '#0d2225' : '#f9f7f0';
    s.fillRect(0, 0, w, h);
    s.globalAlpha = night ? 0.32 : 0.6;
    s.drawImage(a.base, -w * 0.03, -h * 0.05, w * 1.06, h * 1.11);
    s.globalAlpha = 1;
    glow(s, 0.018 * w, 0.24 * h, 0.42 * w, 0.6 * h, night ? '#478281' : '#90aea3', night ? 0.25 : 0.35);
    glow(s, 0.98 * w, 0.88 * h, 0.44 * w, 0.62 * h, night ? '#408d88' : '#749c92', 0.3);
    glow(s, 0.55 * w, 0.45 * h, 0.44 * w, 0.44 * h, night ? '#081419' : '#fffef9', 0.4);
    const rand = random(732);
    for (let i = 0; i < 33000; i++) {
      s.globalAlpha = rand() * 0.052;
      s.fillStyle = night ? '#cee0cd' : '#667a63';
      s.fillRect(rand() * w, rand() * h, rand() + 0.6, 0.65);
    }
    back = s.canvas;
    type = makeLettering(w, h, night, d);
    move = 1;
    paint(0);
    scene.classList.add('painted');
    start();
  }
  function resize() {
    w = scene.clientWidth;
    h = scene.clientHeight;
    if (!w || !h) return;
    d = min(2, devicePixelRatio || 1, sqrt(3400000 / (w * h)));
    canvas.width = Math.ceil(w * d);
    canvas.height = Math.ceil(h * d);
    g.setTransform(d, 0, 0, d, 0, 0);
    surface.canvas.width = canvas.width;
    surface.canvas.height = canvas.height;
    surface.setTransform(d, 0, 0, d, 0, 0);
    wet = false;
    reach = min(w * 0.29, h * 0.39, 330);
    patch.canvas.width = patch.canvas.height = Math.ceil(2 * (reach + 12) * d) + 2;
    bar = header.offsetHeight;
    const rest = bar + 28;
    travel = max(1, h - rest);
    small = w / h < 1.04;
    const rr = brand.getBoundingClientRect();
    brandX = rr.left + rr.width / 2;
    brandY = bar * 0.5;
    scene.parentElement.style.setProperty('--rest', rest + 'px');
    waves.length = 0;
    drop = null;
    if (t < 0.5) {
      addWave(w * (small ? 0.682 : 0.81), h * (small ? 0.27 : 0.48), 0.7, false, 0.86);
      addWave(w * (small ? 0.32 : 0.19), h * (small ? 0.73 : 0.52), 0.6, false, 1.38);
    }
    refresh();
  }
  // A shared slow orbit with a small, bounded timing offset for each fish.
  // Water input affects the surface only, never the position or posture of a fish.
  function orbitAngle() {
    return (small ? -1.04 : 0) - 0.04 + (small ? 0.109 : 0.076) * t;
  }
  function moveFish(kind, dt, coil, cx, cy, R, hush) {
    const tr = tracks[kind],
      calm = 1 - ease(0, 0.51, p);
    const scale = small ? min(w * 0.54, h * 0.305) : min(w * 0.27, h * 0.426, 514);
    const unit = mix(scale * (kind ? 0.83 : 1), R * 1.46, coil);
    const drift = 0.064 * sin(t * 0.178 + kind * PI) + 0.014 * sin(t * 0.47 + kind * 2.7);
    const angle = orbitAngle() + kind * PI + drift * (1 - coil) + coil * 3.05;
    const rx = mix(w * (small ? 0.419 : 0.32), R * 0.68, coil);
    const ry = mix(h * (small ? 0.268 : 0.274), R * 0.68, coil);
    const x = cx + rx * cos(angle),
      y = cy + ry * sin(angle);
    const beat = 2 + kind * 2.23 + t * (kind ? 1.51 : 1.67) + 0.23 * sin(0.62 * t + kind * 1.6);
    const depth = kind ? calm * 0.46 * (0.5 + 0.5 * sin(t * 0.23 - 1.37)) ** 2 : 0;
    let tail = angle;
    for (let i = 0; i < 25; i++) tail -= unit / 25 / max(1, hypot(rx * sin(tail), ry * cos(tail)));
    const vx = rx * (cos(angle) - cos(tail)),
      vy = ry * (sin(angle) - sin(tail));
    const chord = hypot(vx, vy);
    const arc = clamp(0.33 * sqrt(max(0, 1 - chord / unit)), 0.02, 0.23);
    const facing = atan2(vy, vx);
    const length = mix(chord, unit, 0.32);
    swim(g, kind, kind, x, y, length, facing, arc, beat + coil * 4, 0, 1 - hush, night, depth);
    if (
      !still &&
      p < 0.08 &&
      dt &&
      Math.floor((t + kind * 3.95) / 8.7) !== Math.floor((t - dt + kind * 3.95) / 8.7)
    )
      addWave(x, y, 0.47);
    tr.x = x;
    tr.y = y;
  }
  function paint(dt) {
    if (!back || !w) return;
    p = still ? 0 : clamp(window.scrollY / travel);
    const coil = ease(0.04, 0.635, p),
      hush = ease(0.63, 0.806, p),
      dock = ease(0.773, 1, p);
    const cx = w * 0.5,
      cy = mix(h * 0.506, (h - window.scrollY + bar) * 0.5, ease(0, 0.48, p));
    const R = mix(
      min(w * 0.205, h * 0.151, 133),
      min(66, (h - window.scrollY - bar) * 0.379),
      ease(0.44, 0.8, p),
    );
    const baseFade = ease(0.015, 0.645, p),
      fade = 1 - ease(0.04, 0.5, p);
    const earth = night ? '#101c1d' : '#f9f7f0';
    g.globalAlpha = 1;
    g.fillStyle = earth;
    g.fillRect(0, 0, w, h);
    if (p < 0.66) {
      g.globalAlpha = 1 - baseFade;
      g.drawImage(back, 0, 0, w, h);
      g.globalAlpha = 1;
      if (night) {
        const mx = w * (small ? 0.735 : 0.688),
          my = h * (small ? 0.205 : 0.215);
        let delta = 0;
        for (const tr of tracks) if (tr.x != null) delta += 1 - ease(0, 0.147 * w, hypot(mx - tr.x, my - tr.y));
        g.save();
        g.globalAlpha = fade;
        lunarPool(g, mx, my, min(w * 0.068, h * 0.074), t, delta);
        g.restore();
      }
      for (const [u, v, s, q] of dust) {
        if (v * h < bar || (abs(u - 0.5) < 0.22 && abs(v - 0.5) < 0.22)) continue;
        let x = u * w + 9 * sin(t * 0.15 + 7 * q),
          y = v * h + 8 * cos(t * 0.18 + 23 * u) - h * p * 0.36;
        const lit = 0.5 + 0.5 * cos(q * 75 + t * 0.81);
        g.globalAlpha = fade * (0.1 + lit * 0.36);
        dot(
          g,
          x,
          y,
          (0.37 + 1.6 * s ** 5) * (night ? 0.91 : 1),
          q < 0.3 ? '#bc8c46' : night ? '#a1c8bd' : '#42695c',
        );
      }
      g.globalAlpha = 1;
    }
    if (p > 0.15 && p < 0.89) {
      const ring = ease(0.15, 0.595, p) * (1 - ease(0.746, 0.89, p));
      g.save();
      g.translate(cx, cy);
      g.scale(mix(w * 0.32, R, coil) / 250, mix(h * 0.26, R, coil) / 250);
      g.rotate(orbitAngle() + coil * 3.05 + 0.37);
      g.globalAlpha = ring * 0.81;
      for (let k = 0; k < 2; k++) {
        if (night) g.filter = k ? 'invert(1) sepia(.42)' : 'brightness(1.6)';
        g.drawImage(a.ring[k], -300, -300, 600, 600);
        g.rotate(PI);
      }
      g.restore();
    }
    if (hush < 1) {
      moveFish(0, dt, coil, cx, cy, R, hush);
      moveFish(1, dt, coil, cx, cy, R, hush);
    }
    if (fade > 0.001) {
      const scale = small ? min(w * 0.18, h * 0.13) : min(w * 0.094, h * 0.15);
      const onPad = (i, x, y, s, rot, alpha) => {
        let tx = x * w + 2.1 * sin(t * 0.26 + y),
          ty =
            (y < 0.5 ? max(bar + scale * s * 0.76, y * h) : y * h) +
            2.2 * cos(t * 0.28 + x) -
            p * h * (y < 0.5 ? 0.14 : 0.54);
        let tilt = 0;
        for (const wave of waves) {
          const age = wave.touch ? wave.phase : (t - wave.born) / lifetime;
          const radius = wave.touch ? waveRadius(age, reach) : (1 - (1 - age) ** 2) * min(w * 0.29, h * 0.39);
          const delta = (hypot(wave.x - tx, wave.y - ty) - radius) / scale;
          const strength = wave.touch ? ease(0, 0.052, age) : 1;
          if (abs(delta) < 1.3 && age < 1)
            tilt += sin(delta * 3.1) * strength * wave.power * (1 - age) * ease(1.3, 0, abs(delta));
        }
        plant(
          g,
          i,
          tx,
          ty + tilt * 6,
          scale * s,
          rot + 0.035 * sin(t * 0.16 + 5 * x) + tilt * 0.042,
          fade * alpha * (night ? 0.77 : 1),
          night,
        );
      };
      onPad(1, small ? 0.036 : 0.087, small ? 0.115 : 0.166, 0.52, 2.1, 0.5);
      onPad(0, small ? -0.039 : -0.002, small ? 0.176 : 0.231, 0.94, 0.75, 0.9);
      onPad(2, small ? 1.08 : 1.01, small ? 0.84 : 0.79, 1.22, -2.44, 0.84);
      onPad(1, 0.919, 0.947, 0.86, -0.72, 0.69);
      onPad(0, 1.042, 0.99, 0.67, 1.53, 0.91);
      onPad(3, small ? 0.889 : 0.909, small ? 0.873 : 0.835, 0.53, 0.49, 0.99);
      if (night)
        for (let i = 0; i < 11; i++) {
          const x = w * (0.86 + 0.12 * sin(i * 61 + t * 0.19)),
            y = h * (0.78 + 0.143 * cos(i * 23 + t * 0.18));
          const z = fade * (0.5 + 0.5 * cos(t * 1.36 + 11 * i)) ** 2;
          glow(g, x, y, 13, 13, '#f3c567', z * 0.48);
          g.globalAlpha = z;
          dot(g, x, y, 1.54, '#fff1ab');
          g.globalAlpha = 1;
        }
      const showName = 1 - ease(0.012, 0.385, p);
      g.save();
      g.globalAlpha = showName;
      g.drawImage(type.img, 0, h * 0.514 - type.fs * 0.95 - p * travel * 0.5, w, type.fs * 2.1);
      g.restore();
      if (!still && p < 0.075 && t > nextDrop) {
        drop = { x: w * (0.245 + 0.51 * rand()), y: h * (rand() > 0.5 ? 0.757 : 0.234), at: t };
        nextDrop = t + 10 + rand() * 8;
      }
      if (drop) {
        let f = (t - drop.at) / 0.395;
        if (f < 1) {
          g.globalAlpha = sin(PI * f) * fade * 0.59;
          dot(g, drop.x, drop.y - 23 * (1 - f * f), 2.1, night ? '#eddfb5' : '#718984');
          g.globalAlpha = 1;
        } else {
          addWave(drop.x, drop.y, 0.68, false);
          drop = null;
        }
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        const wave = waves[i];
        if (wave.touch) continue;
        const age = t - wave.born,
          span = 3.47;
        if (age >= span) {
          waves.splice(i, 1);
          continue;
        }
        const amp = fade * wave.power * (1 - age / span) ** 1.48;
        const radius = min(w * 0.29, h * 0.39) * 0.47;
        for (let j = 0; j < 4; j++) {
          const f = (age - j * 0.173) / span;
          if (f <= 0) continue;
          const r = (1 - (1 - f) ** 2) * radius;
          const grad = g.createLinearGradient(wave.x - r, wave.y - r, wave.x + r, wave.y + r);
          const shade = night ? '#d4e8cf' : '#3a655e';
          grad.addColorStop(0, shade);
          grad.addColorStop(0.48, 'transparent');
          grad.addColorStop(1, shade);
          g.globalAlpha = clamp(amp * (0.91 - 0.12 * j));
          g.strokeStyle = grad;
          g.lineWidth = j ? 0.8 : 1.18;
          g.beginPath();
          g.arc(wave.x, wave.y, r, 0, tau);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
    const inPlace = ease(0.97, 1, p);
    brand.style.opacity = String(max(1 - ease(0.045, 0.36, p), inPlace));
    brand.style.pointerEvents = Number(brand.style.opacity) < 0.2 ? 'none' : '';
    logo.style.opacity = String(ease(0.654, 0.764, p) * (1 - inPlace));
    const radius = mix(min(119, w * 0.24), brand.offsetWidth, dock);
    const startY = max(bar + 40, cy);
    const mx = mix(cx, brandX, dock),
      my = mix(startY, brandY, dock) + sin(dock * PI) * 12;
    logo.style.transform =
      'translate3d(' +
      (mx - radius * 0.5) +
      'px,' +
      (my - radius * 0.5) +
      'px,0) scale(' +
      radius / 64 +
      ') rotate(' +
      (1 - hush) * -30 +
      'deg)';
    cue.style.opacity = String(1 - ease(0, 0.118, p));
    cue.style.visibility = p > 0.123 ? 'hidden' : 'visible';
    header.classList.toggle('stuck', still ? window.scrollY > bar : p >= 1);
  }
  function run(now) {
    frame = 0;
    if (signal.aborted || !visible || document.hidden) return;
    for (let i = waves.length - 1; i >= 0; i--) {
      const wave = waves[i];
      if (!wave.touch) continue;
      wave.phase = clamp((now - wave.born) / (1000 * lifetime));
      if (wave.settleAt != null) wave.refraction = 1 - ease(0, 155, now - wave.settleAt);
      if (wave.phase >= 1) waves.splice(i, 1);
    }
    const elapsed = now - prev;
    if (move || !prev || elapsed >= 32) {
      const dt = still || !prev ? 0 : min(0.078, elapsed / 1000);
      prev = now;
      t += dt;
      paint(dt);
      move = 0;
    }
    // Only the small moving crests need to follow every display refresh.
    if (wet) {
      surface.clearRect(0, 0, w + 1, h + 1);
      wet = false;
    }
    if (!still && p < 0.5) {
      for (const wave of waves) {
        if (!wave.touch) continue;
        drawRipple(surface, canvas, patch, wave, reach, 1 - ease(0.04, 0.5, p), d, night);
        wet = true;
      }
    }
    if (!still && window.scrollY < travel) start();
  }
  function start() {
    if (!signal.aborted && visible && !document.hidden && !frame) frame = requestAnimationFrame(run);
  }
  function rippleAt(e) {
    if (still || p > 0.3 || e.target.closest('a,button')) return;
    const rect = scene.getBoundingClientRect(),
      x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    addWave(x, y, 1.25, true);
    start();
  }
  function jump(e) {
    e.preventDefault();
    if (still) {
      window.scrollTo(0, h - bar);
      return;
    }
    let first,
      from = window.scrollY;
    if (beatStart !== -1) cancelAnimationFrame(beatStart);
    const tick = (now) => {
      if (signal.aborted) return;
      first ??= now;
      const s = clamp((now - first) / 1320);
      window.scrollTo(0, mix(from, travel + 1, 0.5 - 0.5 * cos(PI * s)));
      if (s < 1) beatStart = requestAnimationFrame(tick);
      else beatStart = -1;
    };
    beatStart = requestAnimationFrame(tick);
  }
  const cancel = () => {
    if (beatStart !== -1) {
      cancelAnimationFrame(beatStart);
      beatStart = -1;
    }
  };
  window.addEventListener('wheel', cancel, { passive: true, signal });
  window.addEventListener('touchstart', cancel, { passive: true, signal });
  window.addEventListener('scroll', scroll, { passive: true, signal });
  scene.addEventListener('click', rippleAt, { signal });
  cue.addEventListener('click', jump, { signal });
  document.addEventListener('visibilitychange', scroll, { signal });
  window.addEventListener('themechange', refresh, { signal });
  motion.addEventListener('change', resize, { signal });
  const size = new ResizeObserver(() => {
    if (w !== scene.clientWidth || h !== scene.clientHeight || bar !== header.offsetHeight) resize();
  });
  const view = new IntersectionObserver((changes) => {
    visible = changes[changes.length - 1].isIntersecting;
    if (visible) scroll();
  });
  size.observe(scene);
  size.observe(header);
  view.observe(scene);
  signal.addEventListener('abort', () => {
    size.disconnect();
    view.disconnect();
    cancel();
    cancelAnimationFrame(frame);
    brand.style.opacity = '';
    brand.style.pointerEvents = '';
    canvas.remove();
    surface.canvas.remove();
    logo.remove();
    scene.classList.remove('painted');
  });
  resize();
  Promise.allSettled([
    document.fonts.load('italic 350 96px "Newsreader Variable"', 'junnhwan'),
    document.fonts.load('450 13px "Newsreader Variable"', 'BE HERE NOW'),
  ]).then(() => {
    if (!signal.aborted && w) {
      type = makeLettering(w, h, night, d);
      move = 1;
      start();
    }
  });
}
