let cache;
export function fishArt() {
  if (cache) return cache;
  const { PI, cos, sin, pow, abs, min, max } = Math,
    tau = 2 * PI;
  let seed = 27641;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const mix = (a, b, t) => a + (b - a) * t;
  const noise = new Float32Array(65536).map(rnd);
  function wash(x, y) {
    let a = x | 0,
      b = y | 0,
      u = x - a,
      v = y - b;
    const p = (i, j) => noise[(i & 255) + (j & 255) * 256];
    return mix(mix(p(a, b), p(a + 1, b), u), mix(p(a, b + 1), p(a + 1, b + 1), u), v);
  }
  // The pigments pool at the edges of the markings. Keep their grain attached to each scale.
  function paint(black) {
    const sheet = document.createElement('canvas');
    sheet.width = 900;
    sheet.height = 400;
    const g = sheet.getContext('2d', { willReadFrequently: true });
    g.scale(2, 2);
    g.translate(24, 100);
    g.lineCap = 'round';
    function line(color, width, x, y, ...points) {
      g.beginPath();
      g.moveTo(x, y);
      if (points.length === 6) g.bezierCurveTo(...points);
      else g.quadraticCurveTo(...points);
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    }
    function dot(color, x, y, rx, ry = rx, rotation = 0) {
      g.beginPath();
      g.ellipse(x, y, rx, ry, rotation, 0, tau);
      g.fillStyle = color;
      g.fill();
    }
    const ink = black ? '#202e30' : '#986447';
    const gold = '#e3ad52',
      white = '#fffbed',
      dark = '#111a1b';
    // Draw paired webs ray by ray, including split distal filaments.
    for (const side of [-1, 1]) {
      g.save();
      g.scale(1, side);
      for (const [x, y, reach, lift] of [
        [59, 24, 94, 44],
        [161, 18, 62, 27],
      ]) {
        for (let i = 0; i < 118; i++) {
          const s = i / 117;
          const ex = x + reach * (0.38 + 0.62 * s + 0.06 * cos(s * 7)) + rnd() * 4;
          const ey = y + lift * (0.93 - 0.82 * pow(s, 2) + 0.12 * sin(PI * s)) + rnd() * 2;
          const op = (i % 7 === 0 ? 0.48 : 0.075) + rnd() * 0.086;
          g.globalAlpha = op;
          line(
            i % 5 === 1 ? white : i < 17 ? ink : '#617472',
            rnd() * 1.2 + 0.43,
            x + 14 * s,
            y - 4,
            x - 3 + 17 * s,
            y + lift * (0.68 - 0.62 * s),
            ex - 25,
            ey + 15 * (1 - s),
            ex,
            ey,
          );
        }
        g.globalAlpha = 1;
      }
      for (let i = 0; i < 149; i++) {
        const s = i / 148;
        const ex = 312 + 92 * pow(s, 0.89) + 6 * sin(s * 10) + rnd() * 6;
        const ey = 2 + 45 * sin(s * 2.45) + 5 * sin(7 * s) + side * 5 * s + rnd() * 4;
        g.globalAlpha = (i % 8 === 0 ? 0.42 : 0.068) + rnd() * 0.085;
        line(
          i % 4 === 2 ? white : i > 123 || i < 14 ? ink : '#728480',
          rnd() * 1.4 + 0.32,
          246,
          1 + 9 * s,
          302,
          1 + 16 * s,
          ex - 45,
          ey + 18 * s,
          ex,
          ey,
        );
      }
      g.globalAlpha = 1;
      g.restore();
    }
    const body = new Path2D(
      'M0 0 C-1 -16 28 -28 51 -32 C109 -47 158 -30 208 -19 Q246 -8 270 -11 Q286 -2 270 11 Q246 8 208 19 C158 30 109 47 51 32 C28 28 -1 16 0 0Z',
    );
    const base = g.createLinearGradient(0, -38, 0, 38);
    ['#7d8880', '#ddd9c6', '#fffae9', '#f0e7ce', '#acac92'].forEach((v, i) => base.addColorStop(i / 4, v));
    g.fillStyle = base;
    g.fill(body);
    g.save();
    g.clip(body);
    const pigment = g.getImageData(44, 119, 552, 162);
    const { data } = pigment;
    for (let j = 0; j < 162; j++) {
      for (let i = 0; i < 552; i++) {
        const k = (j * 552 + i) * 4;
        if (!data[k + 3]) continue;
        const x = i * 0.5 - 2,
          y = j * 0.5 - 40.5;
        const q = wash(i * 0.017 + 13, j * 0.017);
        const a = wash(i * 0.063, j * 0.063),
          b = wash(i * 0.22, j * 0.22);
        const n = (q - 0.5) * 1.15 + (a - 0.5) * 0.5 + (b - 0.5) * 0.23 + (rnd() - 0.5) * 0.1;
        const blob = (cx, cy, rx, ry) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
        const r = black
          ? max(blob(37, -5, 16, 16), blob(175, -9, 18, 19))
          : max(
              blob(34, 0, 26, 23),
              blob(76, -19, 24, 26),
              blob(102, 10, 29, 24),
              blob(140, -22, 19, 21),
              blob(176, -3, 25, 28),
              blob(230, 6, 22, 15),
            );
        const m = black
          ? max(
              blob(20, 18, 28, 19),
              blob(71, 0, 38, 48),
              blob(107, -8, 40, 27),
              blob(158, 16, 32, 33),
              blob(190, -14, 36, 24),
              blob(243, 0, 39, 18),
            )
          : max(
              blob(65, 23, 9, 7),
              blob(134, 13, 12, 16),
              blob(159, -10, 10, 8),
              blob(204, -8, 8, 9),
              blob(252, 4, 5, 4),
            );
        const isRed = r + n > 0 && (!black || x < 54 || m + n < -0.12);
        const density = isRed ? r + n : m + n;
        const pool = 1 - min(1, abs(density) * 5);
        const light = 28 * n + 9 * (a - 0.5) + 12 * (b - 0.5) + 11 * (rnd() - 0.5) - 34 * pool;
        const color = isRed ? [224, 68, 30] : [34, 47, 48];
        const strength = max(0, min(1, 1 + density * 4));
        for (let z = 0; z < 3; z++) data[k + z] = mix(data[k + z], color[z], strength) + light;
      }
    }
    g.putImageData(pigment, 44, 119);
    for (let col = 0; col < 26; col++) {
      for (let row = -6; row <= 6; row++) {
        const x = 62 + col * 7.7 + (col % 2) * 0.3 + abs(row) * 1.7,
          y = (row + (col % 2) * 0.5) * (8.4 - col * 0.16);
        g.globalAlpha = rnd() * 0.24;
        line(rnd() > 0.26 ? white : dark, rnd() * 0.8 + 0.32, x, y - 4, x + 9.5, y, x, y + 4);
      }
    }
    for (let i = 0; i < 920; i++) {
      g.globalAlpha = 0.1 + rnd() * 0.54;
      dot(
        i % 9 === 0 ? gold : i % 3 ? white : ink,
        10 + rnd() * 275,
        rnd() * 72 - 36,
        0.16 + rnd() ** 4 * 1.28,
      );
    }
    for (let i = 0; i < 48; i++) {
      const y = (rnd() - 0.5) * 8;
      g.globalAlpha = 0.1 + rnd() * 0.24;
      line(
        i % 3 ? white : ink,
        rnd() * 0.86,
        78 + rnd() * 32,
        y,
        118,
        y - 3,
        142,
        y + 2,
        150 + rnd() * 75,
        y * 0.32,
      );
    }
    g.globalAlpha = 1;
    g.restore();
    for (const side of [-1, 1]) {
      g.save();
      g.scale(1, side);
      line('#1c2e2c66', 0.95, 43, 8, 64, 22, 53, 31);
      line('#fffae9a0', 1, 45, 10, 66, 21, 55, 31);
      line('#30302e99', 0.74, 6, 12, 1, 19, 7, 32, 21, 39);
      line('#4047469f', 0.55, 3, 9, -6, 21, -3, 29);
      dot('#33291b', 24, 23, 4.9, 3.6, 0.32);
      dot(gold, 23.7, 23, 4, 2.6, 0.32);
      dot(dark, 23, 23, 3, 2.3, 0.32);
      dot(white, 22, 22, 0.95);
      dot('#352d2d88', 11, 8, 1.4, 0.72, -0.6);
      line('#653b2c99', 0.8, 1, 0, 1, 7, 7, 11);
      g.restore();
    }
    // Lightly fray the outer edge of each brush stroke.
    const field = g.getImageData(0, 0, 900, 400),
      src = field.data.slice();
    for (let j = 3; j < 397; j++)
      for (let i = 3; i < 897; i++) {
        const k = (j * 900 + i) * 4;
        const offset = Math.round((rnd() - 0.5) * 2.2) + Math.round((rnd() - 0.5) * 2) * 900;
        if (!src[k + 3] && !src[k + 3 + 4 * offset]) continue;
        for (let l = 0; l < 4; l++) field.data[k + l] = mix(src[k + l], src[k + 4 * offset + l], 0.46);
      }
    g.putImageData(field, 0, 0);
    return sheet;
  }
  return (cache = [paint(false), paint(true)]);
}
