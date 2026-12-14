/* Interactive 3D chip/SIMD/weights hero for the About page showcase card.
 * Adapted from source/about/From-Bits-to-Silicon-3D.html with dark-mode
 * support and deep-linking into the standalone interactive labs.
 */
(() => {
  'use strict';

  const root = document.querySelector('.bts-showcase');
  const canvas = document.getElementById('bts-model');
  if (!root || !canvas) return;
  const g = canvas.getContext('2d');
  if (!g) return;

  const el = id => document.getElementById(id);
  const showcaseUrl = canvas.dataset.showcaseUrl || '/about/From-Bits-to-Silicon-3D.html';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isDark = () => document.body.classList.contains('darkmode');
  const tau = 2 * Math.PI;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const each = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };

  const links = ['micopro', 'bnrv', 'precision'];
  const names = ['RISC-V', 'SIMD', 'Weights'];
  const subs = ['Processor', 'Datapath', 'Model'];
  const defYaw = 0.72;
  const defTilt = 0.49;

  let yaw = defYaw, tilt = defTilt, gap = 1, target = 1, clock = 0;
  let visible = false, paused = reduce.matches, spin = false, drag = null;
  let over = -1, frame = 0, last = 0, entered = paused ? 1 : 0, resetting = false, ratio = 1;
  let co, si, cs, sn, scale, base, footprints = [], hits = [];

  function project(x, y, z) {
    return [303 + scale * (x * co - y * si), base + scale * ((x * si + y * co) * sn - z * cs)];
  }
  function path(pts, closed = false) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (closed) g.closePath();
  }
  function line(pts, c, w = 1) {
    path(pts);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
  function poly(pts, c, border, weight = 0.7) {
    path(pts, true);
    g.fillStyle = c;
    g.fill();
    if (border) {
      g.strokeStyle = border;
      g.lineWidth = weight;
      g.stroke();
    }
  }
  function dot(p, r, c) {
    g.beginPath();
    g.arc(p[0], p[1], r, 0, tau);
    g.fillStyle = c;
    g.fill();
  }
  function glow(p, r, c) {
    const grad = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    grad.addColorStop(0, c);
    grad.addColorStop(1, '#5edfff00');
    dot(p, r, grad);
  }
  function gradient(a, b, c, d) {
    const grad = g.createLinearGradient(a[0], a[1], b[0], b[1]);
    grad.addColorStop(0, c);
    grad.addColorStop(1, d);
    return grad;
  }
  function rim(x, y, z, w, h, cut) {
    const l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2;
    return cut
      ? [[l + cut, t], [r - cut, t], [r, t + cut], [r, b - cut], [r - cut, b], [l + cut, b], [l, b - cut], [l, t + cut]]
      : [[l, t], [r, t], [r, b], [l, b]];
  }
  function solid(x, y, z, w, h, d, top, dark, light, edge, cut = 0) {
    const corners = rim(x, y, z, w, h, cut);
    const high = corners.map(p => project(p[0], p[1], z + d));
    const low = corners.map(p => project(p[0], p[1], z));
    each(corners.length, i => {
      const j = (i + 1) % corners.length;
      const dx = high[j][0] - high[i][0], dy = high[j][1] - high[i][1];
      if (dx >= 0) return;
      const shade = dy > 0 ? dark : light;
      poly([high[i], high[j], low[j], low[i]], shade, edge, 0.55);
      if (d > 5) line([high[i], high[j]], '#ffffff85', 0.85);
    });
    poly(high, Array.isArray(top) ? gradient(high[0], high[cut ? 4 : 2], top[0], top[1]) : top, edge, 0.65);
    return high;
  }

  const metal = ['#fffdf0', '#e2b064', '#ffcf72', '#ad671d', '#d49730', '#fff7d5'];
  function gold(x, y, z, w, h) {
    solid(x, y, z, w, h, 2, metal.slice(0, 2), '#8e551a', '#c58236', '#e0ae5c', 0.7);
  }
  function rot(x, y, i) {
    return [[x, y], [-y, x], [-x, -y], [y, -x]][i];
  }
  function packet(a, b, t) {
    const p = a.map((v, i) => v + (b[i] - v) * t);
    glow(p, 9, '#5edfffcc');
    dot(p, 2.25, '#ffffff');
    dot(p, 1.3, '#07c3ef');
  }
  function ground(darkMode) {
    each(4, l => each(13, i => {
      const x = (i - 6) * 17;
      const y = 174 + (i % 3) * 7;
      const shift = (i - 6) * 8;
      const pts = [[x, 125], [x, y], [x + shift, y + Math.abs(shift)], [x + shift, y + Math.abs(shift) + 39 + (i * 17 % 43)]]
        .map(p => project(...rot(p[0], p[1], l), -7));
      const opacity = g.createLinearGradient(pts[0][0], pts[0][1], pts[3][0], pts[3][1]);
      opacity.addColorStop(0, darkMode ? '#6ba3ff90' : '#659af8a8');
      opacity.addColorStop(1, darkMode ? '#6ba3ff18' : '#8ab4f537');
      line(pts, opacity, 1);
      dot(pts[3], 2.2, darkMode ? '#7eaef870' : '#a8c6f590');
      if (i % 4 === 1) {
        const t = ((clock * 0.00022 + i * 0.173 + l * 0.397) % 1) * 3;
        const j = Math.floor(t);
        const p = pts[j].map((v, k) => v + (pts[j + 1][k] - v) * (t - j));
        dot(p, 2, '#548bf0');
      }
    }));
    g.save();
    g.translate(303, base + 9);
    g.scale(1, sn);
    const sh = g.createRadialGradient(0, 0, 55 * scale, 0, 0, 219 * scale);
    sh.addColorStop(0, darkMode ? '#020816c0' : '#0b275891');
    sh.addColorStop(0.62, darkMode ? '#040e2455' : '#244c9438');
    sh.addColorStop(1, '#24549b00');
    dot([0, 0], 220 * scale, sh);
    g.restore();
  }
  function sorted(items) {
    return items.sort((a, b) => (a[0] - b[0]) * si + (a[1] - b[1]) * co);
  }
  function chip(z) {
    const pins = [];
    each(4, l => each(24, i => pins.push([...rot(-126 + i * 11, 148, l), l])));
    for (const [x, y, l] of sorted(pins)) {
      const [dx, dy] = rot(0, 1, l);
      line([project(x - dx * 12, y - dy * 12, z + 10), project(x, y, z + 10), project(x + dx * 6, y + dy * 6, z + 1), project(x + dx * 15, y + dy * 15, z + 1)], '#36528b', 5 * scale);
      line([project(x - dx * 12, y - dy * 12, z + 12), project(x, y, z + 12), project(x + dx * 6, y + dy * 6, z + 3), project(x + dx * 15, y + dy * 15, z + 3)], '#a8c9fe', 3.6 * scale);
      gold(x + dx * 13, y + dy * 13, z, l % 2 ? 9 : 5, l % 2 ? 5 : 9);
    }
    solid(0, 0, z + 4, 288, 288, 18, ['#122c72', '#0a1e52'], '#061742', '#12367d', '#0c235b', 10);
    solid(0, 0, z + 22, 283, 283, 5, ['#2359c6', '#0b2059'], '#133a8a', '#255acb', '#527bca', 9);
    each(4, l => each(21, i => {
      const a = -118 + i * 11.8;
      line([project(...rot(a, 133, l), z + 27.3), project(...rot(a, 113, l), z + 27.3), project(...rot(a * 0.82, 99, l), z + 27.3)], '#609aff', 1.2);
      gold(...rot(a, 126, l), z + 27, l % 2 ? 12 : 5, l % 2 ? 5 : 12);
    }));
    solid(0, 0, z + 27, 212, 212, 6, '#b5cfff', '#132f8b', '#396fd8', '#7cb0ff', 6);
    solid(0, 0, z + 33, 201, 201, 4, ['#143184', '#061747'], '#16316a', '#305fbe', '#538aef', 4);
    each(6, i => each(6, j => {
      const x = (i - 2.5) * 32, y = (j - 2.5) * 32;
      solid(x, y, z + 37, 29, 29, 1, i % 3 === 1 ? '#1b479f' : '#13327e', '#152c64', '#234081', '#568af2', 1);
      each(7, k => line([project(x - 12 + k * 4, y - 12, z + 38), project(x - 12 + k * 4, y + 12, z + 38)], k % 2 ? '#487bdb' : '#315cbc', 0.85));
    }));
    each(4, l => {
      const t = (clock * 0.00042 + l / 4) % 1;
      packet(project(...rot(-80, 0, l), z + 39), project(...rot(80, 0, l), z + 39), t);
    });
  }
  function simd(z) {
    solid(0, 0, z, 249, 249, 8, ['#ddf2ff', '#87b8fe'], '#2863cd', '#699efa', '#427ce8', 8);
    solid(0, 0, z + 8, 241, 241, 3, ['#ffffff', '#c6ddff'], '#7cafff', '#cee7ff', '#6398ec', 6);
    each(4, i => {
      const y = (i - 1.5) * 55;
      solid(0, y, z + 11, 219, 46, 2, '#bfd7fb', '#7ba7ee', '#92bbf5', '#76a4ed', 5);
      each(3, k => line([project(-96, y + (k - 1) * 9, z + 14), project(101, y + (k - 1) * 9, z + 14)], '#2a71da', 1.45));
    });
    const units = [];
    each(4, i => {
      const y = (i - 1.5) * 55;
      each(6, k => units.push([-91 + k * 17, y, 0]));
      units.push([34, y, 1], [86, y, 2]);
    });
    for (const [x, y, type] of sorted(units)) {
      if (type === 0) solid(x, y, z + 13, 12, 29, 6, ['#ffffff', '#ecf6ff'], '#6796de', '#88b6ff', '#83a9ed', 1.8);
      if (type === 1) {
        solid(x, y, z + 13, 34, 33, 11, ['#276bf4', '#0940c6'], '#122c8a', '#2052b6', '#649cff', 4);
        line([project(x - 9, y, z + 24), project(x + 9, y, z + 24)], 'white', 2.8);
        line([project(x, y - 9, z + 24), project(x, y + 9, z + 24)], 'white', 2.8);
      }
      if (type === 2) solid(x, y, z + 13, 25, 29, 8, ['#9cf5ff', '#2895ed'], '#1563ca', '#4182dc', '#1679cc', 3);
    }
    each(4, i => {
      const y = (i - 1.5) * 55;
      const t = (clock * 0.00048 + i * 0.16) % 1;
      packet(project(-103, y, z + 25), project(96, y, z + 25), t);
    });
  }

  const tones = ['#eef7ff', '#c5e0ff', '#93bbff', '#679aff', '#3776ff', '#1651ed', '#0735c7', '#00218f'];
  function weights(z) {
    solid(0, 0, z, 236, 236, 5, ['#e1f3ff', '#99baff'], '#2b5bc5', '#568dee', '#4483e4', 6);
    const tiles = [];
    each(8, i => each(8, j => {
      const k = Math.floor(4 + 2.1 * Math.sin(i * 1.76 + j * 0.97) + 1.69 * Math.cos(i - j * 2.45));
      tiles.push([(i - 3.5) * 28.5, (j - 3.5) * 28.5, k, i, j]);
    }));
    for (const [x, y, k, i, j] of sorted(tiles)) {
      const h = 7 + k * 1.38 + Math.max(0, Math.cos(clock * 0.0022 - (i + j) * 0.55)) ** 10 * 4;
      const color = tones[k];
      const roof = solid(x, y, z + 5, 26.5, 26.5, h, [k ? tones[k - 1] : '#fff', color], tones[Math.min(7, k + 3)], tones[Math.min(7, k + 2)], '#5d92ed', 1.6);
      line([roof[6], roof[7], roof[0], roof[1]], '#ffffffb5', 1);
    }
  }
  function guides(z, end, size) {
    each(4, i => {
      const xy = rot(size, size, i);
      const a = project(xy[0], xy[1], z);
      const b = project(xy[0], xy[1], end);
      g.setLineDash([3, 5]);
      line([a, b], '#679aea96', 1.1);
      g.setLineDash([]);
      packet(b, a, (clock * 0.00046 + i * 0.29) % 1);
    });
  }

  function draw() {
    const darkMode = isDark();
    const anim = 1 - (1 - entered) ** 3;
    const angle = yaw - 0.62 * (1 - anim);
    const elev = tilt + 0.14 * (1 - anim);
    co = Math.cos(angle);
    si = Math.sin(angle);
    sn = Math.sin(elev);
    cs = Math.cos(elev);
    const spread = gap * anim;
    const heights = [0, 42 + 96 * spread, 72 + 192 * spread];
    scale = Math.min(1.12, 452 / (391 * sn + (heights[2] + 16) * cs));
    base = 254 + scale * ((heights[2] + 18) * cs - 46 * sn) / 2;

    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, 680, 510);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    ground(darkMode);
    footprints = [];
    hits = [];

    [chip, simd, weights].forEach((drawLayer, i) => {
      const z = heights[i], size = [288, 249, 236][i], d = [31, 14, 20][i];
      if (i && spread > 0.06) guides(heights[i - 1] + (i === 1 ? 33 : 16), z, 106);
      drawLayer(z);
      const zone = rim(0, 0, z, size, size, 6).map(p => project(p[0], p[1], z + d));
      footprints.push(zone);
      if (over === i) {
        g.save();
        g.shadowColor = '#00bffc';
        g.shadowBlur = 9;
        path(zone, true);
        g.strokeStyle = '#31cbff';
        g.lineWidth = 2.3;
        g.stroke();
        g.restore();
      }
    });

    const small = canvas.clientWidth < 490;
    footprints.forEach((zone, i) => {
      const edge = Math.max(...zone.map(p => p[0]));
      const wts = zone.map(p => Math.exp((p[0] - edge) / 8));
      const wsum = wts.reduce((a, b) => a + b);
      let p = [0, 1].map(j => zone.reduce((a, v, k) => a + v[j] * wts[k], 0) / wsum);
      let y = 254 + (1 - i) * (small ? 108 : 112);
      const x = small ? 527 : 538;
      if (spread > 0.65) y = y * 0.55 + 0.45 * project(0, 0, heights[i] + 20)[1];
      p = [p[0] - 9, p[1] + 1];

      const labelColor = over === i
        ? (darkMode ? '#7db7ff' : '#164fe2')
        : (darkMode ? '#e6eefb' : '#1a3458');
      const lineColor = over === i
        ? (darkMode ? '#7db7ff' : '#164fe2')
        : (darkMode ? '#5f82b8' : '#7393c9');
      const subColor = darkMode ? '#9eb2cf' : '#526989';

      line([p, [x - 30, y], [x - 9, y]], lineColor, 1.15);
      dot(p, 5, darkMode ? '#14223a' : 'white');
      dot(p, 3.5, darkMode ? '#599eff' : '#1557e7');
      g.fillStyle = labelColor;
      g.font = '600 ' + (small ? 24 : 18) + 'px Consolas,monospace';
      g.fillText(names[i], x, y + 5);
      g.font = (small ? 21 : 15) + 'px Segoe UI,Arial,sans-serif';
      g.fillStyle = subColor;
      g.fillText(subs[i], x, y + (small ? 31 : 26));
      hits.push([x - 8, y - 20, x + 140, y + 39]);
    });
  }

  function animate(now) {
    frame = 0;
    if (!paused && visible && !spin && !drag && !resetting && entered === 1 && gap === target && now - last < 31) {
      request();
      return;
    }
    const dt = last ? Math.min(48, now - last) : 16;
    last = now;
    if (!paused) {
      clock += dt;
      entered = Math.min(1, entered + dt / 1150);
      if (spin && !drag) yaw += dt * 0.00054;
    }
    const mix = paused ? 1 : 1 - Math.exp(-dt / 117);
    if (resetting) {
      yaw += (defYaw - yaw) * mix;
      tilt += (defTilt - tilt) * mix;
      if (Math.abs(yaw - defYaw) + Math.abs(tilt - defTilt) < 0.001) resetting = false;
    }
    gap += (target - gap) * mix;
    if (Math.abs(target - gap) < 0.001) gap = target;
    draw();
    if (!paused && visible && !document.hidden) request();
  }

  function request() {
    if (!frame) frame = requestAnimationFrame(animate);
  }

  const spinBtn = el('bts-spin');
  const assembleBtn = el('bts-assemble');
  const homeBtn = el('bts-home');
  const motionBtn = el('bts-motion');

  function controls() {
    if (spinBtn) {
      spinBtn.setAttribute('aria-pressed', String(spin));
      spinBtn.textContent = spin ? 'Stop' : 'Spin';
    }
    if (assembleBtn) {
      assembleBtn.textContent = target ? 'Assemble' : 'Explode';
    }
    if (motionBtn) {
      motionBtn.title = paused ? 'Play motion' : 'Pause motion';
      motionBtn.setAttribute('aria-label', motionBtn.title);
      motionBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (paused ? 'M7 4l12 8-12 8z' : 'M8 5v14M16 5v14') + '"/></svg>';
    }
    root.classList.toggle('bts-still', paused);
    request();
  }

  function stop() {
    spin = false;
    entered = 1;
    resetting = false;
  }

  if (motionBtn) motionBtn.onclick = () => { paused = !paused; if (paused) stop(); controls(); };
  if (spinBtn) spinBtn.onclick = () => { spin = !spin; resetting = false; paused = false; controls(); };
  if (homeBtn) homeBtn.onclick = () => {
    stop();
    yaw = defYaw + Math.atan2(Math.sin(yaw - defYaw), Math.cos(yaw - defYaw));
    resetting = true;
    target = 1;
    controls();
  };
  if (assembleBtn) assembleBtn.onclick = () => { entered = 1; target = 1 - target; controls(); };

  function point(e) {
    const b = canvas.getBoundingClientRect();
    return [(e.clientX - b.left) * 680 / b.width, (e.clientY - b.top) * 510 / b.height];
  }
  function hit(e) {
    const [x, y] = point(e);
    for (let i = 2; i >= 0; i--) {
      const [u, v, r, b] = hits[i] || [];
      if (x >= u && x <= r && y >= v && y <= b) return i;
      const pts = footprints[i];
      if (!pts) continue;
      let inside = false;
      pts.forEach(([a, c], j) => {
        const [p, q] = pts[(j + 1) % pts.length];
        if ((c > y) !== (q > y) && x < (p - a) * (y - c) / (q - c) + a) inside = !inside;
      });
      if (inside) return i;
    }
    return -1;
  }

  canvas.onpointerdown = e => {
    if (e.button !== 0 || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { at: point(e), yaw, tilt, id: e.pointerId, moved: false };
    canvas.classList.add('grabbing');
  };
  canvas.onpointermove = e => {
    if (!drag) {
      over = hit(e);
      canvas.style.cursor = over < 0 ? 'grab' : 'pointer';
      request();
      return;
    }
    if (e.pointerId !== drag.id) return;
    const [x, y] = point(e);
    const dx = x - drag.at[0], dy = y - drag.at[1];
    if (Math.abs(dx) + Math.abs(dy) > 4) {
      if (!drag.moved) { stop(); controls(); }
      drag.moved = true;
      over = -1;
      yaw = drag.yaw + dx * 0.009;
      tilt = clamp(drag.tilt - dy * 0.004, 0.18, 0.94);
      request();
    }
  };
  function up(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const i = hit(e);
    if (!drag.moved && e.type === 'pointerup' && i >= 0) {
      window.location.href = showcaseUrl + '#' + links[i];
    }
    drag = null;
    canvas.classList.remove('grabbing');
    over = -1;
    request();
  }
  canvas.onpointercancel = canvas.onpointerup = canvas.onlostpointercapture = up;
  canvas.onpointerleave = () => { over = -1; request(); };
  canvas.onkeydown = e => {
    if (e.key === 'Enter' && assembleBtn) { assembleBtn.click(); return; }
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    stop();
    yaw += e.key === 'ArrowLeft' ? -0.2 : e.key === 'ArrowRight' ? 0.2 : 0;
    tilt = clamp(tilt + (e.key === 'ArrowUp' ? 0.08 : e.key === 'ArrowDown' ? -0.08 : 0), 0.18, 0.94);
    controls();
  };

  new ResizeObserver(() => {
    if (!canvas.clientWidth) return;
    ratio = Math.min(2.75, Math.max(1, canvas.clientWidth * (window.devicePixelRatio || 1) / 680 * 1.3));
    canvas.width = Math.round(680 * ratio);
    canvas.height = Math.round(510 * ratio);
    request();
  }).observe(canvas);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
  }).observe(canvas);

  new MutationObserver(() => request()).observe(document.body, {
    attributes: true,
    attributeFilter: ['class']
  });

  document.addEventListener('visibilitychange', () => { if (!document.hidden) request(); });
  reduce.addEventListener('change', () => { paused = reduce.matches; stop(); controls(); });
  controls();
})();
