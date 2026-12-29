"use client";

import { useEffect, useRef, useState } from "react";

// Table in logical units. Ball radius R, playing surface W x H.
const W = 800;
const H = 400;
const R = 11;
const POCKET_R = 21;
const POCKETS = [
  [0, 0],
  [W / 2, -4],
  [W, 0],
  [0, H],
  [W / 2, H + 4],
  [W, H],
];
const FRICTION = 0.981; // per 1/120 s step
const STOP = 0.06;
const MAX_POWER = 26;

function rack() {
  const balls = [{ x: 210, y: H / 2, vx: 0, vy: 0, cue: true, in: false }];
  const x0 = 540;
  const dx = R * 2 * 0.87 + 0.4;
  let n = 0;
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row <= col; row++) {
      n++;
      balls.push({
        x: x0 + col * dx,
        y: H / 2 + (row - col / 2) * (R * 2 + 0.6),
        vx: 0,
        vy: 0,
        n,
        in: false,
      });
    }
  }
  return balls;
}

export default function Pool() {
  const cv = useRef(null);
  const st = useRef({
    balls: rack(),
    aim: { a: 0, p: 0.5 },
    drag: null,
    moving: false,
    shots: 0,
    scratch: false,
    done: false,
  });
  const [ui, setUi] = useState({ shots: 0, left: 6, note: "Drag back from the white ball, then let go.", done: false });
  const raf = useRef(0);

  const sync = (note) => {
    const s = st.current;
    const left = s.balls.filter((b) => !b.cue && !b.in).length;
    setUi({ shots: s.shots, left, note, done: s.done });
  };

  const reset = () => {
    const s = st.current;
    s.balls = rack();
    s.moving = false;
    s.shots = 0;
    s.scratch = false;
    s.done = false;
    s.drag = null;
    sync("Fresh rack. Drag back from the white ball, then let go.");
  };

  useEffect(() => {
    const el = cv.current;
    const ctx = el.getContext("2d");
    const s = st.current;
    const shoot = (angle, power) => {
      const s = st.current;
      const cue = s.balls[0];
      if (s.moving || s.done || cue.in) return;
      const v = 3 + power * MAX_POWER;
      cue.vx = Math.cos(angle) * v;
      cue.vy = Math.sin(angle) * v;
      s.moving = true;
      s.shots += 1;
      sync("Rolling…");
    };
    let last = performance.now();
    let acc = 0;
    let visible = true;

    const pos = (e) => {
      const r = el.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * (W + 80) - 40, y: ((e.clientY - r.top) / r.height) * (H + 80) - 40 };
    };

    const down = (e) => {
      if (s.moving || s.done) return;
      const p = pos(e);
      const c = s.balls[0];
      // generous grab radius so it works with a thumb
      if (Math.hypot(p.x - c.x, p.y - c.y) < 70) {
        s.drag = { p };
        el.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    };
    const move = (e) => {
      if (!s.drag) return;
      const p = pos(e);
      const c = s.balls[0];
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      const d = Math.hypot(dx, dy);
      s.aim = { a: Math.atan2(dy, dx), p: Math.min(1, d / 160) };
    };
    const up = () => {
      if (!s.drag) return;
      s.drag = null;
      if (s.aim.p > 0.06) shoot(s.aim.a, s.aim.p);
    };
    const key = (e) => {
      if (s.moving || s.done) return;
      const k = e.key;
      if (k === "ArrowLeft") s.aim.a -= 0.04;
      else if (k === "ArrowRight") s.aim.a += 0.04;
      else if (k === "ArrowUp") s.aim.p = Math.min(1, s.aim.p + 0.05);
      else if (k === "ArrowDown") s.aim.p = Math.max(0.05, s.aim.p - 0.05);
      else if (k === "Enter" || k === " ") shoot(s.aim.a, s.aim.p);
      else return;
      e.preventDefault();
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("keydown", key);

    const step = () => {
      const balls = s.balls;
      let any = false;
      for (const b of balls) {
        if (b.in) continue;
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= FRICTION;
        b.vy *= FRICTION;
        if (Math.hypot(b.vx, b.vy) < STOP) {
          b.vx = 0;
          b.vy = 0;
        } else any = true;
        // cushions
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.92; }
        if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * 0.92; }
        if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * 0.92; }
        if (b.y > H - R) { b.y = H - R; b.vy = -Math.abs(b.vy) * 0.92; }
        // pockets
        for (const [px, py] of POCKETS) {
          if (Math.hypot(b.x - px, b.y - py) < POCKET_R) {
            b.in = true;
            b.vx = b.vy = 0;
            if (b.cue) s.scratch = true;
          }
        }
      }
      // ball to ball, equal mass
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b = balls[j];
          if (a.in || b.in) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 0 && d < R * 2) {
            const nx = dx / d;
            const ny = dy / d;
            const o = (R * 2 - d) / 2;
            a.x -= nx * o; a.y -= ny * o;
            b.x += nx * o; b.y += ny * o;
            const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (rv > 0) {
              a.vx -= rv * nx; a.vy -= rv * ny;
              b.vx += rv * nx; b.vy += rv * ny;
            }
          }
        }
      }
      return any;
    };

    const settle = () => {
      s.moving = false;
      const cue = s.balls[0];
      if (cue.in) {
        cue.in = false;
        cue.x = 210;
        cue.y = H / 2;
        cue.vx = cue.vy = 0;
        s.shots += 2; // scratch costs two shots
        s.scratch = false;
        sync("Scratch. The white ball comes back and that costs two shots.");
        return;
      }
      const left = s.balls.filter((b) => !b.cue && !b.in).length;
      if (left === 0) {
        s.done = true;
        sync(`Table cleared in ${s.shots} shots.`);
      } else sync(left === 1 ? "One ball left." : "Your shot.");
    };

    const draw = () => {
      const css = getComputedStyle(el);
      const ink = css.getPropertyValue("--ink").trim() || "#12161c";
      const paper = css.getPropertyValue("--paper").trim() || "#fff";
      const bg = css.getPropertyValue("--bg").trim() || "#eef1f4";
      const k = el.width / (W + 80);
      ctx.setTransform(k, 0, 0, k, 40 * k, 40 * k);
      ctx.clearRect(-40, -40, W + 80, H + 80);

      // rail and felt
      ctx.lineWidth = 3;
      ctx.strokeStyle = ink;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(-28, -28, W + 56, H + 56, 22);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.5;
      ctx.strokeRect(0, 0, W, H);
      ctx.globalAlpha = 1;

      // sights
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.5;
      for (let i = 1; i < 8; i++) {
        for (const y of [-16, H + 16]) {
          ctx.save();
          ctx.translate((i * W) / 8, y);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-3, -3, 6, 6);
          ctx.restore();
        }
      }
      for (let j = 1; j < 4; j++) {
        for (const x of [-16, W + 16]) {
          ctx.save();
          ctx.translate(x, (j * H) / 4);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-3, -3, 6, 6);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;

      // pockets
      ctx.fillStyle = ink;
      for (const [px, py] of POCKETS) {
        ctx.beginPath();
        ctx.arc(px, py, POCKET_R - 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // aim line
      const cue = s.balls[0];
      if (!s.moving && !s.done && !cue.in) {
        const { a, p } = s.aim;
        const len = 40 + p * 260;
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.setLineDash([6, 8]);
        ctx.lineWidth = 2;
        ctx.globalAlpha = s.drag ? 0.9 : 0.35;
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(cue.x + Math.cos(a) * len, cue.y + Math.sin(a) * len);
        ctx.stroke();
        ctx.setLineDash([]);
        // power bar behind the ball, opposite to the shot
        ctx.globalAlpha = s.drag ? 1 : 0.5;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cue.x - Math.cos(a) * (R + 6), cue.y - Math.sin(a) * (R + 6));
        ctx.lineTo(cue.x - Math.cos(a) * (R + 6 + p * 70), cue.y - Math.sin(a) * (R + 6 + p * 70));
        ctx.stroke();
        ctx.restore();
      }

      // balls
      for (const b of s.balls) {
        if (b.in) continue;
        ctx.beginPath();
        ctx.arc(b.x, b.y, R, 0, Math.PI * 2);
        ctx.fillStyle = b.cue ? paper : ink;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = ink;
        ctx.stroke();
        if (!b.cue) {
          ctx.fillStyle = paper;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const loop = (now) => {
      raf.current = 0;
      if (!visible || document.hidden) return;
      acc += Math.min(64, now - last);
      last = now;
      while (acc >= 1000 / 120) {
        acc -= 1000 / 120;
        if (s.moving && !step()) settle();
      }
      draw();
      raf.current = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf.current) {
        last = performance.now();
        raf.current = requestAnimationFrame(loop);
      }
    };

    const fit = () => {
      const w = el.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(w * dpr);
      el.height = Math.round(((w * (H + 80)) / (W + 80)) * dpr);
    };
    fit();
    const ro = new ResizeObserver(() => {
      fit();
      draw();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(el);
    const vis = () => !document.hidden && kick();
    document.addEventListener("visibilitychange", vis);
    kick();

    return () => {
      cancelAnimationFrame(raf.current);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <div className="pool">
      <canvas
        ref={cv}
        className="pool-cv"
        tabIndex={0}
        role="application"
        aria-label="Pool table. Drag back from the white ball and release to shoot, or use the arrow keys to aim and set power, and Enter to shoot."
      />
      <div className="pool-bar">
        <p className="pool-note" aria-live="polite">
          {ui.note}
        </p>
        <p className="pool-score">
          <b>{ui.shots}</b> {ui.shots === 1 ? "shot" : "shots"}, <b>{ui.left}</b> left
        </p>
        <button type="button" className="play-btn" onClick={reset}>
          New rack
        </button>
      </div>
    </div>
  );
}
