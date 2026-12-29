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
const HEAD = { x: 210, y: H / 2 };
const FOOT = { x: 540, y: H / 2 };
const COLORS = ["", "#d9a521", "#2f5fa8", "#c4452f", "#6b3fa0", "#d9742b", "#d9609a", "#8a2d45", "#14181d"];
const colorOf = (n) => COLORS[n > 8 ? n - 8 : n];
const rnd = Math.random;

const MODES = {
  clear: { label: "Clear the table", total: 6 },
  eight: { label: "8 ball", total: 15 },
  nine: { label: "9 ball", total: 9 },
};

const HOW = {
  clear: "Pocket all six balls. Solo: fewest shots wins, a scratch costs two. Against the bot: you each keep shooting while you pocket, most balls wins.",
  eight: "Pocket your group (solids 1 to 7 or stripes 9 to 15), then the 8. Hit your own group first. A foul gives the other player the white ball anywhere. Pocketing the 8 early loses.",
  nine: "Always hit the lowest ball first. Pocket the 9 on a clean shot to win, even off a combination. A foul gives the other player the white ball anywhere.",
};

// ---------- racks ----------
function triangle(rows) {
  const dx = R * 2 * 0.87 + 0.4;
  const out = [];
  for (let col = 0; col < rows; col++) {
    for (let row = 0; row <= col; row++) {
      out.push({ x: FOOT.x + col * dx, y: H / 2 + (row - col / 2) * (R * 2 + 0.6) });
    }
  }
  return out;
}

function diamond() {
  const dx = R * 2 * 0.87 + 0.4;
  const counts = [1, 2, 3, 2, 1];
  const out = [];
  counts.forEach((c, col) => {
    for (let row = 0; row < c; row++) out.push({ x: FOOT.x + col * dx, y: H / 2 + (row - (c - 1) / 2) * (R * 2 + 0.6) });
  });
  return out;
}

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function makeBalls(mode) {
  const balls = [{ x: HEAD.x, y: HEAD.y, vx: 0, vy: 0, cue: true, in: false }];
  let nums;
  let pos;
  if (mode === "clear") {
    pos = triangle(3);
    nums = [1, 2, 3, 4, 5, 6];
  } else if (mode === "eight") {
    pos = triangle(5);
    const solids = shuffle([1, 2, 3, 4, 5, 6, 7]);
    const stripes = shuffle([9, 10, 11, 12, 13, 14, 15]);
    const cornerA = solids.pop();
    const cornerB = stripes.pop();
    const rest = shuffle([...solids, ...stripes]);
    nums = new Array(15);
    nums[10] = rnd() < 0.5 ? cornerA : cornerB;
    nums[14] = nums[10] === cornerA ? cornerB : cornerA;
    nums[4] = 8;
    for (let i = 0; i < 15; i++) if (nums[i] === undefined) nums[i] = rest.pop();
  } else {
    pos = diamond();
    const mid = shuffle([2, 3, 4, 5, 6, 7, 8]);
    nums = [1, mid[0], mid[1], mid[2], 9, mid[3], mid[4], mid[5], mid[6]];
  }
  pos.forEach((p, i) => balls.push({ x: p.x, y: p.y, vx: 0, vy: 0, n: nums[i], in: false }));
  return balls;
}

function freeSpot(balls, x, y) {
  return balls.every((b) => b.cue || b.in || Math.hypot(b.x - x, b.y - y) >= R * 2 + 1);
}

function headSpot(balls) {
  for (let dx = 0; dx < 200; dx += 12) {
    for (const dy of [0, 20, -20, 40, -40]) {
      if (freeSpot(balls, HEAD.x - dx, HEAD.y + dy)) return { x: HEAD.x - dx, y: HEAD.y + dy };
    }
  }
  return HEAD;
}

function newState(mode, bot) {
  return {
    mode,
    bot,
    balls: makeBalls(mode),
    aim: { a: 0, p: 0.5 },
    drag: null,
    moving: false,
    turn: 0,
    shots: 0,
    score: [0, 0],
    groups: [null, null], // 0 solids, 1 stripes
    inHand: false,
    done: false,
    winner: null,
    firstHit: null,
    potted: [],
    scratch: false,
    order: [],
  };
}

// ---------- bot ----------
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function legalTargets(s, who) {
  const objs = s.balls.filter((b) => !b.cue && !b.in);
  if (s.mode === "clear") return objs;
  if (s.mode === "nine") return [objs.reduce((m, b) => (b.n < m.n ? b : m), objs[0])];
  const g = s.groups[who];
  if (g === null) return objs.filter((b) => b.n !== 8);
  const own = objs.filter((b) => b.n !== 8 && (b.n < 8 ? 0 : 1) === g);
  return own.length ? own : objs.filter((b) => b.n === 8);
}

function plan(s, cx, cy, targets) {
  let best = null;
  const others = s.balls.filter((b) => !b.cue && !b.in);
  for (const t of targets) {
    for (const [px, py] of POCKETS) {
      const ax = px + (W / 2 - px) * 0.025;
      const ay = py + (py === -4 || py === H + 4 ? 0 : (H / 2 - py) * 0.04);
      const vx = ax - t.x;
      const vy = ay - t.y;
      const d2 = Math.hypot(vx, vy);
      const ux = vx / d2;
      const uy = vy / d2;
      const gx = t.x - ux * R * 2;
      const gy = t.y - uy * R * 2;
      if (gx < R || gx > W - R || gy < R || gy > H - R) continue;
      const c2g = Math.hypot(gx - cx, gy - cy);
      if (c2g < 2) continue;
      const dot = ((gx - cx) * ux + (gy - cy) * uy) / c2g;
      if (dot < 0.4) continue;
      let clear = true;
      for (const o of others) {
        if (o === t) continue;
        if (segDist(o.x, o.y, cx, cy, gx, gy) < R * 2 - 1 || segDist(o.x, o.y, t.x, t.y, ax, ay) < R * 2 - 1) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      const score = dot * 100 - (c2g + d2) * 0.05;
      if (!best || score > best.score) {
        const vb = 0.019 * d2 * 1.25 + 0.6;
        const vimp = vb / Math.max(0.45, dot);
        const v = vimp + 0.019 * c2g;
        best = { score, a: Math.atan2(gy - cy, gx - cx), p: Math.min(1, Math.max(0.08, (v - 3) / MAX_POWER)), t };
      }
    }
  }
  if (!best && targets.length) {
    // no clean pot: just make contact with the nearest legal ball
    const t = targets.reduce((m, b) => (Math.hypot(b.x - cx, b.y - cy) < Math.hypot(m.x - cx, m.y - cy) ? b : m), targets[0]);
    best = { score: -50, a: Math.atan2(t.y - cy, t.x - cx), p: 0.45, t };
  }
  return best;
}

// ---------- component ----------
export default function Pool() {
  const cv = useRef(null);
  const st = useRef(newState("clear", false));
  const api = useRef(null);
  const [cfg, setCfg] = useState({ mode: "clear", bot: false });
  const [ui, setUi] = useState({ note: "Drag back from the white ball, then let go.", meta: "", tray: [], best: null, done: false, state: "you" });

  useEffect(() => {
    const el = cv.current;
    const ctx = el.getContext("2d");
    const s = st.current;
    let raf = 0;
    let visible = true;
    let last = performance.now();
    let acc = 0;
    let botTimer = 0;

    const who = () => (s.turn === 0 ? "You" : "Bot");
    const left = () => s.balls.filter((b) => !b.cue && !b.in).length;
    const bestKey = () => (s.mode === "clear" ? "pool-best" : `pool-best-${s.mode}`);
    const readBest = () => {
      try {
        const v = Number(localStorage.getItem(bestKey()));
        return v || null;
      } catch {
        return null;
      }
    };

    const metaText = () => {
      const l = left();
      const grp = (g) => (g === null ? "open" : g === 0 ? "solids" : "stripes");
      const shots = `${s.shots} ${s.shots === 1 ? "shot" : "shots"}`;
      if (s.mode === "clear") return s.bot ? `You ${s.score[0]}, Bot ${s.score[1]}, ${l} left` : `${shots}, ${l} left`;
      if (s.mode === "eight") return s.bot ? `You: ${grp(s.groups[0])}, Bot: ${grp(s.groups[1])}` : `${shots}, you: ${grp(s.groups[0])}`;
      const low = s.balls.filter((b) => !b.cue && !b.in).reduce((m, b) => Math.min(m, b.n), 99);
      const nx = low === 99 ? "none" : low;
      return s.bot ? `Next ball: ${nx}` : `${shots}, next ball: ${nx}`;
    };

    const sync = (note) => {
      setUi((u) => ({ ...u, note, meta: metaText(), tray: s.order.slice(), done: s.done, state: s.done ? "over" : s.moving ? "moving" : !s.bot || s.turn === 0 ? "you" : "bot" }));
    };

    // ---------- shooting ----------
    const shoot = (angle, power) => {
      const cue = s.balls[0];
      if (s.moving || s.done || cue.in) return;
      const v = 3 + power * MAX_POWER;
      cue.vx = Math.cos(angle) * v;
      cue.vy = Math.sin(angle) * v;
      s.moving = true;
      s.shots += 1;
      s.firstHit = null;
      s.potted = [];
      s.scratch = false;
      s.inHand = false;
      sync(s.turn === 0 ? "Rolling…" : "Bot shoots…");
    };

    const botMove = () => {
      botTimer = 0;
      if (s.done || s.moving || !s.bot || s.turn !== 1) return;
      const cue = s.balls[0];
      const targets = legalTargets(s, 1);
      let spot = { x: cue.x, y: cue.y };
      let best = plan(s, spot.x, spot.y, targets);
      if (s.inHand) {
        for (let i = 0; i < 24; i++) {
          const x = R + rnd() * (W - 2 * R);
          const y = R + rnd() * (H - 2 * R);
          if (!freeSpot(s.balls, x, y)) continue;
          const c = plan(s, x, y, targets);
          if (c && (!best || c.score > best.score)) {
            best = c;
            spot = { x, y };
          }
        }
        cue.x = spot.x;
        cue.y = spot.y;
        s.inHand = false;
      }
      if (!best) return;
      const wobble = rnd() < 0.12 ? 0.07 : 0.016;
      const a = best.a + (rnd() - 0.5) * 2 * wobble;
      s.aim = { a, p: best.p };
      sync("Bot is lining up a shot…");
      botTimer = setTimeout(() => {
        botTimer = 0;
        shoot(a, Math.min(1, best.p * (0.95 + rnd() * 0.15)));
      }, 900);
    };

    const nextTurn = () => {
      if (s.done || !s.bot) return;
      if (s.turn === 1) botTimer = setTimeout(botMove, 800);
    };

    // ---------- rules ----------
    const finish = (winner, text) => {
      s.done = true;
      s.winner = winner;
      let note = text;
      if (!s.bot && winner === 0) {
        let best = s.shots;
        try {
          const prev = Number(localStorage.getItem(bestKey()));
          if (prev && prev <= s.shots) best = prev;
          else localStorage.setItem(bestKey(), String(s.shots));
        } catch {}
        setUi((u) => ({ ...u, best }));
        note += best === s.shots ? " New best." : ` Your best is ${best}.`;
      }
      sync(note);
    };

    const judge = () => {
      s.moving = false;
      const me = s.turn;
      const cue = s.balls[0];
      const potted = s.potted;
      const fh = s.firstHit;
      const before = [...s.balls.filter((b) => !b.cue && !b.in).map((b) => b.n), ...potted];
      const grp = (n) => (n < 8 ? 0 : 1);
      let foul = s.scratch ? "Scratch" : null;
      let cont = false;
      let outcome = null;

      if (s.mode === "clear") {
        s.score[me] += potted.length;
        cont = potted.length > 0 && !foul;
        if (!left()) {
          if (!s.bot) outcome = { winner: 0, text: `Table cleared in ${s.shots + (foul ? 2 : 0)} shots.` };
          else {
            const w = s.score[0] === s.score[1] ? null : s.score[0] > s.score[1] ? 0 : 1;
            outcome = { winner: w, text: w === null ? `Tied ${s.score[0]} to ${s.score[1]}.` : `${w === 0 ? "You win" : "Bot wins"} ${Math.max(...s.score)} to ${Math.min(...s.score)}.` };
          }
        }
        if (outcome && !s.bot) s.shots += foul ? 2 : 0;
      } else if (s.mode === "eight") {
        const g = s.groups[me];
        const ownBefore = g === null ? 99 : before.filter((n) => n !== 8 && grp(n) === g).length;
        if (!foul) {
          if (fh === null) foul = "No ball was hit";
          else if (g === null) {
            if (fh === 8) foul = "Hit the 8 first on an open table";
          } else if (ownBefore === 0) {
            if (fh !== 8) foul = "Had to hit the 8 first";
          } else if (fh === 8 || grp(fh) !== g) foul = "Hit the wrong group first";
        }
        if (potted.includes(8)) {
          if (!foul && g !== null && ownBefore === 0) outcome = { winner: me, text: me === 0 ? "You sink the 8 and win." : "Bot sinks the 8 and wins." };
          else outcome = { winner: s.bot ? 1 - me : null, text: `${who()} pocketed the 8 too early${foul ? ` (${foul.toLowerCase()})` : ""}.` };
        } else {
          if (g === null && !foul && potted.length) {
            s.groups[me] = grp(potted[0]);
            s.groups[1 - me] = 1 - grp(potted[0]);
          }
          const gg = s.groups[me];
          cont = !foul && potted.some((n) => gg === null || grp(n) === gg);
        }
      } else {
        const lowest = Math.min(...before);
        if (!foul) {
          if (fh === null) foul = "No ball was hit";
          else if (fh !== lowest) foul = `Had to hit the ${lowest} first`;
        }
        if (potted.includes(9)) {
          if (!foul) outcome = { winner: me, text: me === 0 ? "You pocket the 9 and win." : "Bot pockets the 9 and wins." };
          else {
            const nine = s.balls.find((b) => b.n === 9);
            const rest = s.balls.filter((b) => b !== nine);
            nine.in = false;
            nine.t = 1;
            nine.x = FOOT.x;
            nine.y = FOOT.y;
            while (!freeSpot(rest, nine.x, nine.y)) nine.x += R * 2.2;
            s.potted = potted.filter((n) => n !== 9);
            s.order = s.order.filter((n) => n !== 9);
          }
        }
        cont = !foul && !outcome && s.potted.length > 0;
      }

      if (cue.in) {
        cue.in = false;
        cue.vx = cue.vy = 0;
        const h = headSpot(s.balls);
        cue.x = h.x;
        cue.y = h.y;
      }

      if (outcome) {
        if (outcome.winner === null && !s.bot) {
          s.done = true;
          sync(`${outcome.text} Game over.`);
        } else finish(outcome.winner, outcome.text);
        return;
      }

      let note;
      if (foul) {
        if (s.bot) {
          s.turn = 1 - me;
          s.inHand = s.mode !== "clear";
          note = `${foul}. ${s.turn === 0 ? "You have" : "Bot has"} ${s.inHand ? "the white ball in hand." : "the next shot."}`;
        } else {
          s.shots += 2;
          s.inHand = s.mode !== "clear";
          note = `${foul}, two shots added.`;
        }
      } else if (!s.bot) {
        note = left() === 1 ? "One ball left." : "Your shot.";
      } else if (cont) {
        note = `${who()} ${me === 0 ? "keep the table" : "keeps the table"}.`;
      } else {
        s.turn = 1 - me;
        note = `${potted.length ? "" : "No pocket. "}${s.turn === 0 ? "Your shot." : "Bot to shoot."}`;
      }
      if (s.inHand && s.turn === 0) note += " Tap the table to place the white ball, then shoot.";
      sync(note);
      nextTurn();
    };

    // ---------- input ----------
    const pos = (e) => {
      const r = el.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * (W + 80) - 40, y: ((e.clientY - r.top) / r.height) * (H + 80) - 40 };
    };
    const human = () => !s.moving && !s.done && (!s.bot || s.turn === 0);

    const down = (e) => {
      if (!human()) return;
      const p = pos(e);
      const c = s.balls[0];
      if (Math.hypot(p.x - c.x, p.y - c.y) < 70) {
        s.drag = { p };
        el.setPointerCapture(e.pointerId);
        e.preventDefault();
      } else if (s.inHand && p.x > R && p.x < W - R && p.y > R && p.y < H - R && freeSpot(s.balls, p.x, p.y)) {
        c.x = p.x;
        c.y = p.y;
        e.preventDefault();
      }
    };
    const move = (e) => {
      if (!s.drag) return;
      const p = pos(e);
      const c = s.balls[0];
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      s.aim = { a: Math.atan2(dy, dx), p: Math.min(1, Math.hypot(dx, dy) / 160) };
    };
    const up = () => {
      if (!s.drag) return;
      s.drag = null;
      if (s.aim.p > 0.06 && human()) shoot(s.aim.a, s.aim.p);
    };
    const key = (e) => {
      if (!human()) return;
      const k = e.key;
      const c = s.balls[0];
      if (s.inHand && e.shiftKey && k.startsWith("Arrow")) {
        const nx = c.x + (k === "ArrowRight" ? 12 : k === "ArrowLeft" ? -12 : 0);
        const ny = c.y + (k === "ArrowDown" ? 12 : k === "ArrowUp" ? -12 : 0);
        if (nx > R && nx < W - R && ny > R && ny < H - R && freeSpot(s.balls, nx, ny)) {
          c.x = nx;
          c.y = ny;
        }
      } else if (k === "ArrowLeft") s.aim.a -= 0.04;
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

    // ---------- physics ----------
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
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.92; }
        if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * 0.92; }
        if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy) * 0.92; }
        if (b.y > H - R) { b.y = H - R; b.vy = -Math.abs(b.vy) * 0.92; }
        for (const [px, py] of POCKETS) {
          if (Math.hypot(b.x - px, b.y - py) < POCKET_R) {
            b.in = true;
            b.t = 0;
            b.px = px;
            b.py = py;
            b.vx = b.vy = 0;
            if (b.cue) s.scratch = true;
            else {
              s.potted.push(b.n);
              s.order.push(b.n);
            }
          }
        }
      }
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b = balls[j];
          if (a.in || b.in) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 0 && d < R * 2) {
            if (s.firstHit === null && (a.cue || b.cue)) s.firstHit = a.cue ? b.n : a.n;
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

    // ---------- drawing ----------
    const draw = () => {
      const css = getComputedStyle(el);
      const felt = css.getPropertyValue("--felt").trim() || "#3d7a5c";
      const rail = css.getPropertyValue("--rail").trim() || "#4a3426";
      const ink = css.getPropertyValue("--ink").trim() || "#12161c";
      const k = el.width / (W + 80);
      ctx.setTransform(k, 0, 0, k, 40 * k, 40 * k);
      ctx.clearRect(-40, -40, W + 80, H + 80);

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

      ctx.fillStyle = "#0b0e12";
      for (const [px, py] of POCKETS) {
        ctx.beginPath();
        ctx.arc(px, py, POCKET_R - 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#fff";
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(HEAD.x, HEAD.y, 2.5, 0, Math.PI * 2);
      ctx.arc(FOOT.x, FOOT.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(HEAD.x, 12);
      ctx.lineTo(HEAD.x, H - 12);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      ctx.globalAlpha = 1;

      const cue = s.balls[0];
      const aiming = !s.moving && !s.done && !cue.in;
      if (aiming) {
        const { a, p } = s.aim;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        let tMax = 1e9;
        if (dx > 0) tMax = Math.min(tMax, (W - R - cue.x) / dx);
        if (dx < 0) tMax = Math.min(tMax, (R - cue.x) / dx);
        if (dy > 0) tMax = Math.min(tMax, (H - R - cue.y) / dy);
        if (dy < 0) tMax = Math.min(tMax, (R - cue.y) / dy);
        let hit = null;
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
        const mine = !s.bot || s.turn === 0;
        ctx.save();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        ctx.globalAlpha = s.drag ? 0.9 : mine ? 0.45 : 0.6;
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(cue.x + dx * tMax, cue.y + dy * tMax);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(cue.x + dx * tMax, cue.y + dy * tMax, R, 0, Math.PI * 2);
        ctx.stroke();
        if (hit) {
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
        if (s.inHand && mine) {
          ctx.setLineDash([4, 5]);
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.arc(cue.x, cue.y, R + 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        const back = R + 8 + p * 80;
        ctx.save();
        ctx.lineCap = "round";
        ctx.globalAlpha = s.drag ? 1 : 0.65;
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
        ctx.globalAlpha = s.drag ? 1 : 0.65;
        ctx.strokeStyle = "#8fb5d8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - dx * 11, sy - dy * 11);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#000";
      for (const b of s.balls) {
        if (b.in) continue;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.ellipse(b.x + 2.5, b.y + 4, R, R * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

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
        const striped = !b.cue && b.n > 8;
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = b.cue || striped ? "#fbfbf6" : colorOf(b.n);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        if (striped) {
          ctx.fillStyle = colorOf(b.n);
          ctx.fillRect(x - r, y - r * 0.55, r * 2, r * 1.1);
        }
        ctx.restore();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(0,0,0,0.55)";
        ctx.stroke();
        if (!b.cue && r > 6) {
          ctx.fillStyle = "#fbfbf6";
          ctx.beginPath();
          ctx.arc(x, y, r * 0.46, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#12161c";
          ctx.font = `700 ${Math.round(r * 0.58)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(b.n), x, y + 0.5);
        }
        if (r > 6 && !b.cue) {
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(x - r * 0.4, y - r * 0.42, r * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    };

    const loop = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      acc += Math.min(64, now - last);
      last = now;
      while (acc >= 1000 / 120) {
        acc -= 1000 / 120;
        for (const b of s.balls) if (b.in && b.t < 1) b.t += 1 / 26;
        if (s.moving && !step()) judge();
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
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

    api.current = {
      reset(mode, bot) {
        clearTimeout(botTimer);
        botTimer = 0;
        Object.assign(s, newState(mode, bot));
        setUi({
          note: mode === "clear" ? "Drag back from the white ball, then let go." : "You break. Drag back from the white ball, then let go.",
          meta: metaText(),
          tray: [],
          best: bot ? null : readBest(),
          done: false,
          state: "you",
        });
      },
    };
    const t0 = setTimeout(() => api.current.reset("clear", false), 0);
    kick();

    return () => {
      clearTimeout(t0);
      clearTimeout(botTimer);
      cancelAnimationFrame(raf);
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

  const choose = (next) => {
    setCfg(next);
    api.current?.reset(next.mode, next.bot);
  };

  const slots = Math.max(MODES[cfg.mode].total, ui.tray.length);

  return (
    <div className="pool" data-state={ui.state}>
      <div className="pool-modes">
        <div className="seg" role="group" aria-label="Game">
          {Object.entries(MODES).map(([k, m]) => (
            <button key={k} type="button" aria-pressed={cfg.mode === k} onClick={() => choose({ ...cfg, mode: k })}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Players">
          <button type="button" aria-pressed={!cfg.bot} onClick={() => choose({ ...cfg, bot: false })}>
            Solo
          </button>
          <button type="button" aria-pressed={cfg.bot} onClick={() => choose({ ...cfg, bot: true })}>
            Play the bot
          </button>
        </div>
      </div>
      <p className="pool-how">{HOW[cfg.mode]}</p>
      <canvas
        ref={cv}
        className="pool-cv"
        tabIndex={0}
        role="application"
        aria-label={`Pool table, ${MODES[cfg.mode].label}. Drag back from the white ball and release to shoot, or use the arrow keys to aim and set power, and Enter to shoot. With the white ball in hand, tap the table to place it, or hold Shift and use the arrow keys.`}
      />
      <div className="pool-bar">
        <p className="pool-note" aria-live="polite">
          {ui.note}
        </p>
        <button type="button" className="play-btn" onClick={() => choose(cfg)}>
          {ui.done ? "Play again" : "New game"}
        </button>
      </div>
      <p className="pool-score">
        {ui.meta}
        {!cfg.bot && ui.best ? `, best ${ui.best}` : ""}
      </p>
      <div className="pool-tray" aria-label={`Pocketed: ${ui.tray.length ? ui.tray.join(", ") : "none"}`}>
        {Array.from({ length: slots }, (_, i) => {
          const n = ui.tray[i];
          return (
            <i key={i} className={n ? (n > 8 ? "on stripe" : "on") : ""} style={n ? { "--bc": colorOf(n) } : undefined} aria-hidden="true">
              {n || ""}
            </i>
          );
        })}
      </div>
    </div>
  );
}
