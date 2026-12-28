"use client";

import { useEffect, useRef } from "react";

/* Decorative layer: a pool table drawn like a technical diagram, a faint pitch,
   and a rail on the page edge that tracks scroll. All of it is aria-hidden. */

// ---------- pool table: one bank shot, looping ----------
const R = 13;
const CUE0 = { x: 150, y: 300 };
const OBJ0 = { x: 520, y: 250 };
const POCKET = { x: 752, y: 372 };
const TOP = 36 + R;

const len = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const clamp = (v) => Math.min(1, Math.max(0, v));
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
const easeOut2 = (t) => 1 - (1 - t) * (1 - t);

// Ghost ball: where the cue ball must be to send the 8 into the pocket.
const dl = len(OBJ0, POCKET);
const ux = (POCKET.x - OBJ0.x) / dl;
const uy = (POCKET.y - OBJ0.y) / dl;
const GHOST = { x: OBJ0.x - 2 * R * ux, y: OBJ0.y - 2 * R * uy };
// Mirror the ghost ball across the top cushion to find the bank point.
const mirror = { x: GHOST.x, y: 2 * TOP - GHOST.y };
const BANK = { x: CUE0.x + ((mirror.x - CUE0.x) * (CUE0.y - TOP)) / (CUE0.y - mirror.y), y: TOP };
const L1 = len(CUE0, BANK);
const L2 = len(BANK, GHOST);

const cuePoint = (s) => {
  const d = s * (L1 + L2);
  return d <= L1 ? lerp(CUE0, BANK, d / L1) : lerp(BANK, GHOST, (d - L1) / L2);
};

const CYCLE = 9;

export function TableArt() {
  const host = useRef(null);
  const cue = useRef(null);
  const obj = useRef(null);
  const ring = useRef(null);

  useEffect(() => {
    const el = host.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let visible = true;
    let t0 = performance.now();

    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const t = ((now - t0) / 1000) % CYCLE;
      const fade = t < 0.6 ? t / 0.6 : t > 7.9 ? clamp(1 - (t - 7.9) / 0.8) : 1;

      const c = cuePoint(easeOut3(clamp((t - 0.8) / 1.8)));
      const o = lerp(OBJ0, POCKET, easeOut2(clamp((t - 2.6) / 1.4)));
      const sink = 1 - clamp((t - 4.0) / 0.25);

      cue.current?.setAttribute("transform", `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`);
      cue.current?.setAttribute("opacity", fade.toFixed(2));
      obj.current?.setAttribute("transform", `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) scale(${sink.toFixed(2)})`);
      obj.current?.setAttribute("opacity", fade.toFixed(2));
      const pulse = t > 4.0 && t < 4.8 ? 1 - (t - 4.0) / 0.8 : 0;
      ring.current?.setAttribute("stroke-opacity", (0.45 + 0.5 * pulse).toFixed(2));
      ring.current?.setAttribute("r", (17 + 6 * pulse).toFixed(1));
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(el);
    const onVis = () => !document.hidden && start();
    document.addEventListener("visibilitychange", onVis);
    start();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const diamonds = [];
  for (let i = 1; i < 8; i++) {
    const x = 36 + (i * 728) / 8;
    diamonds.push([x, 18], [x, 402]);
  }
  for (let j = 1; j < 4; j++) {
    const y = 36 + (j * 348) / 4;
    diamonds.push([18, y], [782, y]);
  }
  const pockets = [
    [36, 36],
    [764, 36],
    [36, 384],
    [764, 384],
    [400, 30],
    [400, 390],
  ];

  return (
    <svg ref={host} className="table-art" viewBox="0 0 800 420" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor">
        <rect x="1" y="1" width="798" height="418" rx="26" strokeWidth="2" opacity="0.5" />
        <rect x="36" y="36" width="728" height="348" rx="4" strokeWidth="1.2" opacity="0.35" />
        {diamonds.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x - 4} y={y - 4} width="8" height="8" transform={`rotate(45 ${x} ${y})`} strokeWidth="1.2" opacity="0.5" />
        ))}
        {pockets.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="15" fill="var(--bg)" strokeWidth="1.5" opacity="0.7" />
        ))}
        <g className="plan" strokeDasharray="5 8" strokeWidth="1.4">
          <path d={`M${CUE0.x} ${CUE0.y} L${BANK.x.toFixed(1)} ${BANK.y} L${GHOST.x.toFixed(1)} ${GHOST.y.toFixed(1)}`} />
          <path d={`M${OBJ0.x} ${OBJ0.y} L${POCKET.x} ${POCKET.y}`} />
          <circle cx={GHOST.x} cy={GHOST.y} r={R} />
          <path d={`M${BANK.x - 7} ${BANK.y} h14 M${BANK.x} ${BANK.y - 7} v14`} strokeDasharray="0" />
        </g>
        <circle ref={ring} cx={POCKET.x + 12} cy={POCKET.y + 12} r="17" strokeWidth="2" strokeOpacity="0.45" />
      </g>
      <g ref={obj} transform={`translate(${OBJ0.x} ${OBJ0.y})`}>
        <circle r={R} fill="var(--ink)" />
        <circle r="5" fill="var(--paper)" />
      </g>
      <g ref={cue} transform={`translate(${CUE0.x} ${CUE0.y})`}>
        <circle r={R} fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
        <path d="M-7 -4 a8 8 0 0 1 8 -5" fill="none" stroke="var(--ink)" strokeWidth="1.4" strokeLinecap="round" opacity="0.4" />
      </g>
    </svg>
  );
}

// ---------- faint pitch markings ----------
export function PitchArt() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.drawn = "true";
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.drawn = "true";
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <svg ref={ref} className="pitch-art" viewBox="0 0 600 380" aria-hidden="true" focusable="false" data-drawn="false">
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <rect pathLength="1" x="4" y="4" width="592" height="372" rx="4" />
        <line pathLength="1" x1="300" y1="4" x2="300" y2="376" />
        <circle pathLength="1" cx="300" cy="190" r="62" />
        <circle cx="300" cy="190" r="3.5" fill="currentColor" />
        <rect pathLength="1" x="4" y="100" width="92" height="180" />
        <rect pathLength="1" x="504" y="100" width="92" height="180" />
        <path pathLength="1" d="M96 150 a52 52 0 0 1 0 80" />
        <path pathLength="1" d="M504 150 a52 52 0 0 0 0 80" />
      </g>
    </svg>
  );
}

// ---------- rail on the page edge: scroll progress, like a table rail ----------
export function Rail() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = root.scrollHeight - window.innerHeight;
      root.style.setProperty("--p", max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)).toFixed(4) : "0");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="rail" aria-hidden="true">
      <span className="rail-line" />
      {Array.from({ length: 9 }, (_, i) => (
        <b key={i} className="rail-diamond" />
      ))}
      <i className="rail-ball" />
    </div>
  );
}
