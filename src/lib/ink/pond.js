// Watercolour study. Only dry pigment is cached. Wind, reflections and scroll are composited live.
let atlas;
export function pondPainting() {
  if (atlas) return atlas;
  const { sin, cos, PI, sqrt, atan2, abs, min, max } = Math,
    TAU = PI * 2;
  let seed = 1705;
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const field = Float32Array.from({ length: 65536 }, rnd);
  const lerp = (a, b, v) => a + (b - a) * v;
  const fade = (a, b, v) => {
    const x = min(1, max(0, (v - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const at = (x, y) => field[((y & 255) << 8) + (x & 255)];
  function grain(x, y) {
    let a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b;
    return lerp(lerp(at(a, b), at(a + 1, b), u), lerp(at(a, b + 1), at(a + 1, b + 1), u), v);
  }
  function fbm(x, y) {
    return (
      grain(x, y) * 0.5 + grain(x * 3, y * 3) * 0.28 + grain(x * 8, y * 8) * 0.14 + grain(x * 22, y * 22) * 0.08
    );
  }
  function sheet(w, h = w) {
    let e = document.createElement('canvas');
    e.width = w;
    e.height = h;
    return e.getContext('2d');
  }
  function dot(g, x, y, r, color) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fillStyle = color;
    g.fill();
  }
  function damp(g, x, y, rx, ry, col) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const grad = g.createRadialGradient(0, 0, 0.03, 0, 0, 1);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'transparent');
    g.fillStyle = grad;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function leaf(k) {
    const g = sheet(480);
    const pic = g.createImageData(480, 480);
    const o = pic.data;
    const number = 22 + k * 2;
    function edge(a) {
      return (
        201 +
        6 * sin(a * 3 + k) +
        8 * sin(5 * a + 4 * k) +
        4 * sin(a * 11 + 2) +
        4 * cos(a * number) +
        1.4 * sin(a * 48 + k)
      );
    }
    const hues = [
      [61, 101, 88],
      [113, 132, 96],
      [58, 99, 97],
    ][k];
    for (let y = 0; y < 480; y++)
      for (let x = 0; x < 480; x++) {
        const dx = x - 240,
          dy = y - 240;
        const r = sqrt(dx * dx + dy * dy);
        if (r > 232) continue;
        const a = atan2(dy, dx),
          f = r / 208;
        const s = fbm(x * 0.019 + k * 7, y * 0.019);
        const d = edge(a) - r + 17 * (s - 0.5) + 2 * rnd();
        const slit = (abs(a + 0.12 * sin(r * 0.015)) - (k === 0 ? 0.105 : 0.177)) * r + 5 * (s - 0.5);
        if (d < 0 || slit < 0) continue;
        const q = fbm(x * 0.006 + 56, y * 0.006 + k * 8);
        const shade =
          72 * (q - 0.51) +
          36 * (s - 0.5) +
          rnd() * 14 -
          8 +
          10 * sin(a * number + 0.2 * f) +
          29 * (1 - f) +
          45 * max(0, 1 - f * 6);
        const rim = min(1, d * 0.23, slit * 0.29);
        const tone = shade - 64 * (1 - rim);
        const i = (y * 480 + x) * 4;
        o[i] = hues[0] + tone + 23 * (q - 0.5);
        o[i + 1] = hues[1] + tone;
        o[i + 2] = hues[2] + tone + 23 * (s - 0.5);
        o[i + 3] = 186 + 70 * (q - 0.5) + 46 * (s - 0.5) + 29 * (1 - rim) + rnd() * 10;
      }
    g.putImageData(pic, 0, 0);
    g.translate(240, 240);
    // Main veins fork on both sides, losing moisture near the edge.
    g.globalCompositeOperation = 'source-atop';
    for (let j = 1; j < number; j++) {
      const a = (j * TAU) / number + (rnd() - 0.5) * 0.13,
        extent = edge(a);
      const curve = (rnd() - 0.5) * 38;
      g.save();
      g.rotate(a);
      g.strokeStyle = '#edebbef0';
      g.globalAlpha = 0.41;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(extent * 0.65, curve, extent, 0);
      g.lineWidth = 1.45;
      g.stroke();
      for (let v = 0; v < 22; v++) {
        const s = (v + rnd()) / 24,
          t = s * (1 - s) * curve * 2;
        g.globalAlpha = 0.09 + rnd() * 0.18;
        g.strokeStyle = v % 3 ? '#eae8c9' : '#183c39';
        g.lineWidth = 0.4 + rnd() * 0.63;
        g.beginPath();
        g.moveTo(extent * s, t);
        g.quadraticCurveTo(extent * s + 19, t + 2, extent * s + 20 + rnd() * 22, t + s * 32 * (v % 2 ? 1 : -1));
        g.stroke();
      }
      g.restore();
    }
    for (let i = 0; i < 5800; i++)
      dot(g, 430 * rnd() - 215, 430 * rnd() - 215, rnd() ** 5 * 2 + 0.36, i % 3 ? '#f3e6b440' : '#182a3266');
    g.globalCompositeOperation = 'source-over';
    dot(g, 0, 0, 8, '#d1be898c');
    for (let i = 0; i < 46; i++) {
      const a = rnd() * TAU,
        r = rnd() * 17;
      dot(g, cos(a) * r, sin(a) * r, rnd() + 0.65, '#edf2c08a');
    }
    for (const [x, y, r] of [
      [-94, -60, 10],
      [-85, -74, 3.7],
      [36, 97, 6],
      [-118, -58, 3],
      [28, 86, 2],
    ]) {
      damp(g, x + 3, y + 3, r * 1.43, r * 1.57, '#193837cf');
      let wet = g.createLinearGradient(x, y - r, x, y + r);
      wet.addColorStop(0, '#193839a2');
      wet.addColorStop(0.5, '#86a5a5a4');
      wet.addColorStop(1, '#ffffeced');
      dot(g, x, y, r, wet);
      dot(g, x - r * 0.3, y - r * 0.42, r * 0.29, '#fffff9dc');
    }
    return g.canvas;
  }
  function blossom() {
    const g = sheet(400);
    g.translate(200, 200);
    for (let level = 0; level < 4; level++) {
      const n = 10 - level;
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate(TAU * (i / n + 0.047 * level) + 0.13 * rnd());
        const len = 180 - 30 * level - 23 * rnd(),
          bend = (rnd() - 0.5) * 75,
          w = len * (0.36 + rnd() * 0.14);
        g.beginPath();
        g.moveTo(0, 11);
        g.bezierCurveTo(-w, -len * 0.17, -w * 0.5 + bend * 0.5, -len * 0.75, bend, -len);
        g.bezierCurveTo(w * 0.64 + bend * 0.6, -len * 0.69, w, -len * 0.29, 0, 11);
        const grad = g.createLinearGradient(0, 0, bend, -len);
        grad.addColorStop(0, '#d59162');
        grad.addColorStop(0.32, '#fff1df');
        grad.addColorStop(0.72, level % 2 ? '#fff6ee' : '#f7dcd1');
        grad.addColorStop(1, '#cb736a');
        g.fillStyle = grad;
        g.strokeStyle = '#a1595150';
        g.lineWidth = 1.4;
        g.fill();
        g.stroke();
        g.clip();
        for (let j = 0; j < 90; j++) {
          const t = rnd() - 0.5;
          g.strokeStyle = j % 3 ? '#fffcf44b' : '#a358541f';
          g.lineWidth = rnd() + 0.3;
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(
            t * w * 1.6,
            -len * 0.42,
            bend * 0.64 + w * t,
            -len * 0.66,
            bend + (rnd() - 0.5) * 12,
            -len,
          );
          g.stroke();
        }
        g.restore();
      }
    }
    for (let i = 0; i < 275; i++) {
      const a = rnd() * TAU,
        r = 15 + rnd() * 30;
      dot(g, cos(a) * r, sin(a) * r, 1 + rnd() * 3, i % 3 ? '#dda14e' : '#925f3b');
    }
    dot(g, 0, 0, 20, '#ebce73');
    for (let i = 0; i < 17; i++) dot(g, cos(i * 2) * sqrt(i) * 4, sin(i * 2) * sqrt(i) * 4, 1.7, '#976738');
    return g.canvas;
  }
  // Each brush travels with a fish and tapers into scattered bristles.
  function brush(red) {
    const g = sheet(600);
    g.translate(300, 300);
    for (let i = 0; i < 164; i++) {
      const start = 0.29 + rnd() * 0.21,
        stop = PI * (0.49 + rnd() * 0.41),
        v = rnd() - 0.5;
      const ink = red ? '#b34023' : '#223d3c';
      g.globalAlpha = 0.07 + rnd() * 0.2;
      g.strokeStyle = i % 7 ? ink : '#99815a';
      g.lineWidth = 0.27 + rnd() * 1.9;
      g.beginPath();
      for (let n = 0; n < 140; n++) {
        const f = n / 139,
          a = -(start + f * stop);
        const rad = 248 + v * (57 - 48 * f) + 6 * f + 3 * sin(a * 5) + 5 * sin(a * 3) + rnd() * 1.5;
        if (f > 0.52 && rnd() < 0.02) g.moveTo(rad * cos(a), rad * sin(a));
        else g.lineTo(rad * cos(a), rad * sin(a));
      }
      g.stroke();
    }
    for (let i = 0; i < 116; i++) {
      const a = -(0.32 + rnd() * 2.74),
        r = 253 + (rnd() - 0.5) * 77;
      dot(
        g,
        r * cos(a),
        r * sin(a),
        rnd() ** 5 * 4.4 + 0.66,
        i % 3 ? (red ? '#b34023' : '#223d3c') : '#a37036',
      );
    }
    return g.canvas;
  }
  function ground() {
    const g = sheet(770, 530);
    const pic = g.createImageData(770, 530),
      o = pic.data;
    for (let y = 0; y < 530; y++)
      for (let x = 0; x < 770; x++) {
        const a = x / 770 - 0.5,
          b = y / 530 - 0.5;
        const q = fbm(x * 0.008, y * 0.007),
          s = fbm(0.024 * x, 0.031 * y);
        const dist = a * a + b * b + a * b * 0.85;
        const n = 120 * (dist * 0.63 + 0.78 * (q - 0.47) + 0.46 * (s - 0.5));
        const i = (y * 770 + x) * 4;
        o[i] = 79 + 109 * q;
        o[i + 1] = 128 + 72 * q;
        o[i + 2] = 118 + 68 * q;
        o[i + 3] = max(0, n) * fade(0.042, 0.27, dist);
      }
    g.putImageData(pic, 0, 0);
    return g.canvas;
  }
  return (atlas = {
    base: ground(),
    pad: [leaf(0), leaf(1), leaf(2)],
    flower: blossom(),
    ring: [brush(true), brush(false)],
  });
}
