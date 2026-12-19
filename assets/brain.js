// An orthographic point renderer. The packed vertices include a baked light level
// so the brain needs no WebGL context, external libraries, or animation loop.
(() => {
  const canvas = document.querySelector('#brain');
  if (!canvas || !window.corticalSurface) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bytes = atob(window.corticalSurface);
  delete window.corticalSurface;
  const count = bytes.length / 4;
  const x = new Float32Array(count), y = x.slice(), z = x.slice(), light = x.slice();
  for (let i = 0, j = 0; i < count; i++, j += 4) {
    const v = bytes.charCodeAt(j) | (bytes.charCodeAt(j + 1) << 8)
      | (bytes.charCodeAt(j + 2) << 16) | (bytes.charCodeAt(j + 3) << 24);
    x[i] = ((v & 511) - 256) * .375;
    y[i] = (((v >>> 9) & 511) - 256) * .375;
    z[i] = (((v >>> 18) & 511) - 256) * .375;
    light[i] = (v >>> 27) / 19;
  }

  const width = canvas.width, height = canvas.height;
  const u = x.slice(), v = x.slice(), depth = x.slice();
  const zBuffer = new Float32Array(256 * 256);
  const ink = new Float32Array(width * height);
  const frame = ctx.createImageData(width, height);
  const home = [-.29, .19];
  let [yaw, tilt] = home;
  let pending = false;

  function draw() {
    pending = false;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const up = Math.sin(tilt), front = Math.cos(tilt);
    let extent = 0;
    zBuffer.fill(-200);
    ink.fill(0);
    for (let i = 0; i < count; i++) {
      const across = cos * x[i] + sin * y[i];
      u[i] = sin * x[i] - cos * y[i];
      v[i] = up * across - front * z[i];
      extent = Math.max(extent, Math.abs(v[i] + 4));
      depth[i] = front * across + up * z[i];
      const k = ((v[i] + 128) | 0) * 256 + ((u[i] + 128) | 0);
      if (zBuffer[k] < depth[i]) zBuffer[k] = depth[i];
    }
    // Leave room for the longer front-to-back axis in top and bottom views.
    const scale = Math.min(width / 187, (height / 2 - 12) / extent);
    for (let i = 0; i < count; i++) {
      const k = ((v[i] + 128) | 0) * 256 + ((u[i] + 128) | 0);
      const diff = zBuffer[k] - depth[i];
      if (diff > 6) continue;
      const px = Math.round(u[i] * scale + width / 2);
      const py = Math.round((v[i] + 4) * scale + height / 2);
      if (py < 3 || py >= height - 3 || px < 3 || px >= width - 3) continue;
      // Large, dense dots in deep folds, fine points on the ridges.
      const tone = Math.max(.03, 1 - light[i] + v[i] * .0025 + u[i] * .0014);
      const radius = .62 + 1.54 * tone + (i % 19) * .038;
      const intensity = Math.min(1, (1.12 - diff * .15) * (.6 + tone));
      const p = py * width + px;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const coverage = radius * radius - dx * dx - dy * dy;
          if (coverage > 0) ink[p + dy * width + dx] += intensity * Math.min(1, coverage * .65);
        }
      }
    }
    const dark = document.documentElement.dataset.theme === 'dark';
    const [r, g, b] = dark ? [148, 182, 255] : [28, 66, 186];
    for (let i = 0, p = 0; i < ink.length; i++, p += 4) {
      frame.data[p] = r;
      frame.data[p + 1] = g;
      frame.data[p + 2] = b;
      frame.data[p + 3] = ink[i] * 255;
    }
    ctx.putImageData(frame, 0, 0);
  }

  function rotate(h, t) {
    yaw = h;
    tilt = Math.min(1.36, Math.max(-1.36, t));
    if (!pending) requestAnimationFrame(draw);
    pending = true;
  }

  let drag;
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {x: e.clientX, y: e.clientY, yaw, tilt};
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    const amount = 4 / canvas.clientWidth;
    rotate(drag.yaw + (e.clientX - drag.x) * amount, drag.tilt + (e.clientY - drag.y) * amount);
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', e => {
    const keys = {
      ArrowLeft: [yaw - .18, tilt], ArrowRight: [yaw + .18, tilt],
      ArrowUp: [yaw, tilt - .18], ArrowDown: [yaw, tilt + .18], Home: home
    };
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    rotate(...keys[e.key]);
  });
  canvas.addEventListener('pointerup', e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) {
      rotate(drag.yaw + (e.offsetX < canvas.clientWidth / 2 ? -.35 : .35), drag.tilt);
    }
  });
  document.querySelector('#recenter')?.addEventListener('click', () => rotate(...home));
  document.addEventListener('themechange', draw);
  draw();
  canvas.closest('figure')?.classList.add('interactive');
})();
