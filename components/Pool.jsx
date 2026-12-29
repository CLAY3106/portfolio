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
const BALL = ["", "#d9a521", "#2f5fa8", "#c4452f", "#6b3fa0", "#d9742b", "#8a2d45"];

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
  const [ui, setUi] = useState({ shots: 0, left: 6, note: "Drag back from the white ball, then let go.", done: false, tray: [], best: null });
  const raf = useRef(0);

  const sync = (note) => {
    const s = st.current;
    const left = s.balls.filter((b) => !b.cue && !b.in).length;
    const tray = s.balls.filter((b) => !b.cue && b.in).map((b) => b.n);
    setUi((u) => ({ ...u, shots: s.shots, left, note, done: s.done, tray }));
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
    const t0 = setTimeout(() => {
      try {
        const v = Number(localStorage.getItem("pool-best"));
        if (v) setUi((u) => ({ ...u, best: v }));
      } catch {}
    }, 0);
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
            b.t = 0;
            b.px = px;
            b.py = py;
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
        let best = s.shots;
        try {
          const prev = Number(localStorage.getItem("pool-best"));
          if (prev && prev <= s.shots) best = prev;
          else localStorage.setItem("pool-best", String(s.shots));
        } catch {}
        setUi((u) => ({ ...u, best }));
        sync(best === s.shots ? `Table cleared in ${s.shots} shots. New best.` : `Table cleared in ${s.shots} shots. Your best is ${best}.`);
      } else sync(left === 1 ? "One ball left." : "Your shot.");
    };

    const draw = () => {
      const css = getComputedStyle(el);
      const ink = css.getPropertyValue("--ink").trim() || "#12161c";
      const paper = css.getPropertyValue("--paper").trim() || "#fff";
      const felt = css.getPropertyValue("--felt").trim() || "#3d7a5c";
      const rail = css.getPropertyValue("--rail").trim() || "#4a3426";
      const k = el.width / (W + 80);
      ctx.setTransform(k, 0, 0, k, 40 * k, 40 * k);
      ctx.clearRect(-40, -40, W + 80, H + 80);

      // rail and felt
      ctx.lineWidth = 3;
      ctx.strokeStyle = ink;
      ctx.fillStyle = rail;
      ctx.beginPath();
      ctx.roundRect(-28, -28, W + 56, H + 56, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = felt;
      ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.strokeRect(0, 0, W, H);

      // sights
      ctx.fillStyle = "#e8d9b8";
      ctx.globalAlpha = 0.85;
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
      ctx.fillStyle = "#0b0e12";
      for (const [px, py] of POCKETS) {
        ctx.beginPath();
        ctx.arc(px, py, POCKET_R - 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // spots on the felt
      ctx.fillStyle = "#fff";
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(210, H / 2, 2.5, 0, Math.PI * 2);
      ctx.arc(540, H / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(210, 12);
      ctx.lineTo(210, H - 12);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      ctx.globalAlpha = 1;

      const cue = s.balls[0];
      const aiming = !s.moving && !s.done && !cue.in;
      let hit = null;
      if (aiming) {
        const { a, p } = s.aim;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        // first thing the white ball touches: a ball (distance 2R) or a cushion
        let tMax = 1e9;
        if (dx > 0) tMax = Math.min(tMax, (W - R - cue.x) / dx);
        if (dx < 0) tMax = Math.min(tMax, (R - cue.x) / dx);
        if (dy > 0) tMax = Math.min(tMax, (H - R - cue.y) / dy);
        if (dy < 0) tMax = Math.min(tMax, (R - cue.y) / dy);
        for (const b of s.balls) {
          if (b.cue || b.in) continue;
          const fx = cue.x - b.x;
          const fy = cue.y - b.y;
          const bq = fx * dx + fy * dy;
          const cq = fx * fx + fy * fy - 4 * R * R;
          const disc = bq * bq - cq;
          if (disc >= 0) {
            const t = -bq - Math.sqrt(disc);
            if (t > 0 && t < tMax) {
              tMax = t;
              hit = b;
            }
          }
        }
        ctx.save();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.globalAlpha = s.drag ? 0.9 : 0.45;
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(cue.x + dx * tMax, cue.y + dy * tMax);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(cue.x + dx * tMax, cue.y + dy * tMax, R, 0, Math.PI * 2);
        ctx.stroke();
        if (hit) {
          // where the struck ball will head
          const gx = cue.x + dx * tMax;
          const gy = cue.y + dy * tMax;
          const ox = hit.x - gx;
          const oy = hit.y - gy;
          const ol = Math.hypot(ox, oy) || 1;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(hit.x, hit.y);
          ctx.lineTo(hit.x + (ox / ol) * 70, hit.y + (oy / ol) * 70);
          ctx.stroke();
        }
        ctx.restore();

        // cue stick, pulled back as power rises
        const back = R + 8 + p * 80;
        ctx.save();
        ctx.lineCap = "round";
        ctx.globalAlpha = s.drag ? 1 : 0.6;
        const sx = cue.x - dx * back;
        const sy = cue.y - dy * back;
        const ex = sx - dx * 170;
        const ey = sy - dy * 170;
        ctx.strokeStyle = "#e3c89a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx - dx * 12, sy - dy * 12);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.lineWidth = 7;
        ctx.globalAlpha *= 0.7;
        ctx.strokeStyle = "#5a3d28";
        ctx.beginPath();
        ctx.moveTo(sx - dx * 90, sy - dy * 90);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.globalAlpha = s.drag ? 1 : 0.6;
        ctx.strokeStyle = "#8fb5d8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - dx * 11, sy - dy * 11);
        ctx.stroke();
        ctx.restore();
      }

      // shadows
      ctx.fillStyle = "#000";
      for (const b of s.balls) {
        if (b.in) continue;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.ellipse(b.x + 2.5, b.y + 4, R, R * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // balls, including ones that are still dropping into a pocket
      for (const b of s.balls) {
        let x = b.x;
        let y = b.y;
        let r = R;
        if (b.in) {
          if (b.t >= 1) continue;
          const e = b.t * b.t;
          x = b.x + (b.px - b.x) * e;
          y = b.y + (b.py - b.y) * e;
          r = R * (1 - e);
        }
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = b.cue ? "#fbfbf6" : BALL[b.n];
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(0,0,0,0.55)";
        ctx.stroke();
        if (!b.cue && r > 6) {
          ctx.fillStyle = "#fbfbf6";
          ctx.beginPath();
          ctx.arc(x, y, r * 0.46, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#12161c";
          ctx.font = `700 ${Math.round(r * 0.62)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(b.n), x, y + 0.5);
        }
        if (r > 6) {
          // soft highlight
          ctx.globalAlpha = b.cue ? 0.0 : 0.22;
          ctx.fillStyle = paper;
          ctx.beginPath();
          ctx.arc(x - r * 0.4, y - r * 0.42, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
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
        for (const b of s.balls) if (b.in && b.t < 1) b.t += 1 / 26;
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
      clearTimeout(t0);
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
          {ui.best ? <span>, best {ui.best}</span> : null}
        </p>
        <div className="pool-tray" aria-label={`Pocketed: ${ui.tray.length ? ui.tray.join(", ") : "none"}`}>
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} className={ui.tray[i] ? "on" : ""} style={ui.tray[i] ? { background: BALL[ui.tray[i]], borderColor: BALL[ui.tray[i]] } : undefined} aria-hidden="true">
              {ui.tray[i] || ""}
            </i>
          ))}
        </div>
        <button type="button" className="play-btn" onClick={reset}>
          New rack
        </button>
      </div>
    </div>
  );
}
