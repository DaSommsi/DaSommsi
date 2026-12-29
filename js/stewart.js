/**
 * Interactive 6DoF Stewart platform: a small inverse-kinematics simulation
 * drawn on a 2D canvas with its own perspective projection.
 * Leg length = |T + R·p[i] − b[i]|. Units are millimetres of a model rig.
 */

const canvas = document.querySelector("[data-stewart]");

if (canvas) init(canvas);

function init(canvas) {
  const ctx = canvas.getContext("2d");
  const root = canvas.closest("[data-stewart-root]");
  const legOut = [...root.querySelectorAll("[data-leg]")];
  const poseOut = [...root.querySelectorAll("[data-pose]")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const HOME_Z = 250;
  const rad = (d) => (d * Math.PI) / 180;

  // Joint positions: three pairs, platform rotated by 60° against the base.
  const ring = (radius, angles) =>
    angles.map((a) => [radius * Math.cos(rad(a)), radius * Math.sin(rad(a)), 0]);
  const base = ring(190, [-14, 14, 106, 134, 226, 254]);
  const plate = ring(125, [-46, 46, 74, 166, 194, 286]);

  const pose = { x: 0, y: 0, z: 0, roll: 0, pitch: 0, yaw: 0 };
  const target = { ...pose };
  let pointerAt = -1e9;
  let width = 0;
  let height = 0;
  let visible = true;
  let frame = 0;

  function rotate([x, y, z], roll, pitch, yaw) {
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return [
      cy * cp * x + (cy * sp * sr - sy * cr) * y + (cy * sp * cr + sy * sr) * z,
      sy * cp * x + (sy * sp * sr + cy * cr) * y + (sy * sp * cr - cy * sr) * z,
      -sp * x + cp * sr * y + cp * cr * z,
    ];
  }

  function platformPoint(p) {
    const r = rotate(p, rad(pose.roll), rad(pose.pitch), rad(pose.yaw));
    return [r[0] + pose.x, r[1] + pose.y, r[2] + HOME_Z + pose.z];
  }

  // Camera: slow orbit, fixed elevation.
  let orbit = rad(-24);
  function project([x, y, z]) {
    const c = Math.cos(orbit), s = Math.sin(orbit);
    const xr = x * c - y * s;
    const yr = x * s + y * c;
    const tilt = rad(22);
    const zc = z - 120;
    const depth = yr * Math.cos(tilt) - zc * Math.sin(tilt);
    const up = yr * Math.sin(tilt) + zc * Math.cos(tilt);
    const f = 900 / (900 + depth);
    const k = Math.min(width / 500, height / 480);
    return [width / 2 + xr * f * k, height * 0.5 - up * f * k];
  }

  function line(a, b, color, w = 1, dash = []) {
    const [ax, ay] = project(a);
    const [bx, by] = project(b);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  function loop3d(points, color, w, fill) {
    ctx.setLineDash([]);
    ctx.beginPath();
    points.forEach((p, i) => {
      const [x, y] = project(p);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke();
  }

  function dot(p, r, color) {
    const [x, y] = project(p);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function circle(radius, z) {
    return Array.from({ length: 64 }, (_, i) => {
      const a = (i / 64) * Math.PI * 2;
      return [radius * Math.cos(a), radius * Math.sin(a), z];
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (let g = -300; g <= 300; g += 75) {
      line([g, -300, -2], [g, 300, -2], "rgba(236,234,227,0.07)");
      line([-300, g, -2], [300, g, -2], "rgba(236,234,227,0.07)");
    }
    loop3d(circle(215, 0), "rgba(236,234,227,0.22)", 1);
    loop3d(base, "#ECEAE3", 1.5, "rgba(236,234,227,0.04)");

    const top = plate.map(platformPoint);
    const lengths = [];
    base.forEach((b, i) => {
      const p = top[i];
      const len = Math.hypot(p[0] - b[0], p[1] - b[1], p[2] - b[2]);
      lengths.push(len);
      // Actuator: thick cylinder for the lower part, thin rod to the joint.
      const mid = b.map((v, k) => v + (p[k] - v) * (170 / len));
      line(b, mid, "#7D8589", 7);
      line(mid, p, "#FF4F0F", 3);
      dot(b, 4.5, "#ECEAE3");
    });

    loop3d(top, "#FF4F0F", 2, "rgba(255,79,15,0.12)");
    top.forEach((p) => dot(p, 4, "#FF4F0F"));

    // Body axes of the platform.
    const origin = platformPoint([0, 0, 0]);
    line(origin, platformPoint([80, 0, 0]), "#FF4F0F", 1.5);
    line(origin, platformPoint([0, 80, 0]), "#B8F23A", 1.5);
    line(origin, platformPoint([0, 0, 80]), "#ECEAE3", 1.5);
    line([0, 0, 0], origin, "rgba(236,234,227,0.35)", 1, [3, 5]);

    return lengths;
  }

  function readout(lengths) {
    lengths.forEach((len, i) => {
      if (legOut[i]) {
        legOut[i].textContent = len.toFixed(1);
        legOut[i].parentElement.style.setProperty("--fill", ((len - 210) / 150).toFixed(3));
      }
    });
    poseOut.forEach((el) => {
      const key = el.dataset.pose;
      const v = pose[key];
      el.textContent = (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1);
    });
  }

  function tick(now) {
    frame = 0;
    const t = now / 1000;
    if (now - pointerAt > 2500) {
      // Demo motion while nobody is steering.
      target.roll = 9 * Math.sin(t * 0.9);
      target.pitch = 8 * Math.sin(t * 0.63 + 1);
      target.yaw = 12 * Math.sin(t * 0.37);
      target.x = 22 * Math.sin(t * 0.5);
      target.y = 18 * Math.cos(t * 0.71);
      target.z = 16 * Math.sin(t * 1.1);
    }
    for (const k in pose) pose[k] += (target[k] - pose[k]) * 0.08;
    orbit = rad(-24) + Math.sin(t * 0.12) * rad(14);
    readout(draw());
    schedule();
  }

  function schedule() {
    if (!frame && visible && !document.hidden && !reduced) {
      frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    readout(draw());
  }

  function steer(nx, ny) {
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    nx = clamp(nx);
    ny = clamp(ny);
    Object.assign(target, {
      roll: nx * 14,
      pitch: ny * 13,
      yaw: nx * 10,
      x: nx * 30,
      y: -ny * 24,
      z: -ny * 12,
    });
    pointerAt = performance.now();
    if (reduced) {
      Object.assign(pose, target);
      readout(draw());
    }
  }

  addEventListener("pointermove", (e) => {
    if (!visible || e.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    steer(
      (e.clientX - (box.left + box.width / 2)) / (innerWidth / 2.4),
      (e.clientY - (box.top + box.height / 2)) / (innerHeight / 2),
    );
  }, { passive: true });

  canvas.addEventListener("pointerdown", (e) => {
    const box = canvas.getBoundingClientRect();
    steer(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
  });

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  schedule();
}
