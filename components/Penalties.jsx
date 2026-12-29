"use client";

import { useEffect, useState } from "react";
import elo from "@/lib/elo.json";

const names = Object.keys(elo.teams);
const kit = (n) => `var(--t-${n.toLowerCase()})`;
const rating = (n) => elo.teams[n][elo.teams[n].length - 1].r;

const COLX = [107, 240, 373];
const ROWY = [82, 176];
const zx = (z) => COLX[z % 3];
const zy = (z) => ROWY[Math.floor(z / 3)];
const rnd = Math.random;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const missWord = (z) => (z < 3 ? (z % 3 === 1 ? "Over the bar." : "Off the post.") : "Wide.");
const ZONE_NAME = ["top left", "top middle", "top right", "bottom left", "bottom middle", "bottom right"];

// Who is ahead after the kicks so far, and can the other side still catch up.
function decided(a, b, ka, kb) {
  const remA = Math.max(0, 5 - ka);
  const remB = Math.max(0, 5 - kb);
  if (ka <= 5 && kb <= 5) {
    if (a > b + remB) return "you";
    if (b > a + remA) return "them";
    return null;
  }
  // sudden death: judged after both took the same number of kicks
  if (ka === kb && a !== b) return a > b ? "you" : "them";
  return null;
}

export default function Penalties() {
  const [me, setMe] = useState("Brazil");
  const [opp, setOpp] = useState("Germany");
  const [phase, setPhase] = useState("shoot"); // shoot, save, wait, over
  const [score, setScore] = useState({ a: 0, b: 0, ka: 0, kb: 0, log: [] });
  const [shot, setShot] = useState(null); // {ball:[x,y], keeper:z, out:string, side:'you'|'them'}
  const [msg, setMsg] = useState("You take the first kick. Pick a corner of the goal.");
  const [timers] = useState(() => new Set());

  useEffect(() => () => timers.forEach(clearTimeout), [timers]);
  const later = (fn, ms) => {
    timers.add(setTimeout(fn, calm() ? Math.min(ms, 250) : ms));
  };

  const gap = rating(opp) - rating(me); // positive: opponent rated higher
  // keeper reads the kick a bit more often if they are rated higher, a bit less if lower
  const readP = clamp(0.28 + gap / 1200, 0.15, 0.42);
  const missP = (z) => (z < 3 ? 0.1 : 0.03) + clamp(gap / 4000, -0.02, 0.03);

  const restart = () => {
    timers.forEach(clearTimeout);
    timers.clear();
    setPhase("shoot");
    setScore({ a: 0, b: 0, ka: 0, kb: 0, log: [] });
    setShot(null);
    setMsg("You take the first kick. Pick a corner of the goal.");
  };

  const finish = (s, text) => {
    const w = decided(s.a, s.b, s.ka, s.kb);
    if (w) {
      setPhase("over");
      setMsg(`${text} ${w === "you" ? `${me} win the shootout ${s.a} to ${s.b}.` : `${opp} win the shootout ${s.b} to ${s.a}.`}`);
      return true;
    }
    return false;
  };

  const kick = (z) => {
    if (phase !== "shoot") return;
    setPhase("wait");
    let keeper;
    if (rnd() < readP) keeper = z;
    else {
      const others = [0, 1, 2, 3, 4, 5].filter((i) => i !== z);
      keeper = others[Math.floor(rnd() * others.length)];
    }
    let out = "goal";
    let ball = [zx(z), zy(z)];
    if (rnd() < missP(z)) {
      out = "miss";
      ball = [zx(z) + (z % 3 === 1 ? 0 : z % 3 === 0 ? -70 : 70), z < 3 ? 6 : zy(z)];
    } else if (keeper === z) out = "save";
    setShot({ ball, keeper, out, side: "you" });
    later(() => {
      const scored = out === "goal";
      const s = { ...score, a: score.a + (scored ? 1 : 0), ka: score.ka + 1, log: [...score.log, { side: "a", ok: scored }] };
      setScore(s);
      const text = scored ? "Goal." : out === "save" ? "Saved." : missWord(z);
      if (finish(s, text)) return;
      setMsg(`${text} Now ${opp} shoot. Pick where you dive.`);
      later(() => {
        setShot(null);
        setPhase("save");
      }, 700);
    }, 900);
  };

  const dive = (z) => {
    if (phase !== "save") return;
    setPhase("wait");
    // they favour corners
    const weights = [3, 1, 3, 3, 1, 3];
    let t = rnd() * weights.reduce((a, b) => a + b, 0);
    let target = 0;
    for (let i = 0; i < 6; i++) {
      t -= weights[i];
      if (t <= 0) { target = i; break; }
    }
    let out = "goal";
    let ball = [zx(target), zy(target)];
    if (rnd() < missP(target) + 0.02) {
      out = "miss";
      ball = [zx(target) + (target % 3 === 1 ? 0 : target % 3 === 0 ? -70 : 70), target < 3 ? 6 : zy(target)];
    } else if (z === target) out = "save";
    else if (z % 3 === target % 3 && rnd() < 0.4) out = "save";
    setShot({ ball, keeper: z, out, side: "them" });
    later(() => {
      const scored = out === "goal";
      const s = { ...score, b: score.b + (scored ? 1 : 0), kb: score.kb + 1, log: [...score.log, { side: "b", ok: scored }] };
      setScore(s);
      const text = scored ? `${opp} score.` : out === "save" ? "You saved it." : `${missWord(target)} They missed.`;
      if (finish(s, text)) return;
      setMsg(`${text} Your kick.`);
      later(() => {
        setShot(null);
        setPhase("shoot");
      }, 700);
    }, 900);
  };

  const active = phase === "shoot" || phase === "save";
  const round = phase === "save" ? score.kb + 1 : score.ka + 1;
  const roundLabel = phase === "over" ? "Full time" : round > 5 ? "Sudden death" : `Round ${round} of 5`;
  const dots = (side) =>
    score.log
      .filter((l) => l.side === side)
      .map((l, i) => <i key={i} className={l.ok ? "pen-dot on" : "pen-dot"} aria-hidden="true" />);

  // keeper position
  const keeperKit = kit(phase === "save" || (shot && shot.side === "them") ? me : opp);
  const kickerKit = kit(shot ? (shot.side === "you" ? me : opp) : phase === "save" ? opp : me);
  const kz = shot ? shot.keeper : null;
  const kx = kz === null ? 240 : zx(kz);
  const ky = kz === null ? 150 : zy(kz) + 20;
  const kr = kz === null ? 0 : kz % 3 === 0 ? -55 : kz % 3 === 2 ? 55 : 0;
  const bx = shot ? shot.ball[0] : 240;
  const by = shot ? shot.ball[1] : 246;

  return (
    <div className="pen">
      <div className="pen-teams" style={{ "--me": kit(me), "--op": kit(opp) }}>
        <label>
          <span>You are</span>
          <select value={me} onChange={(e) => { setMe(e.target.value); restart(); }}>
            {names.filter((n) => n !== opp).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Against</span>
          <select value={opp} onChange={(e) => { setOpp(e.target.value); restart(); }}>
            {names.filter((n) => n !== me).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="pen-rate">
        Going into the last World Cup each played in my data, my model rated {me} {Math.round(rating(me))} and {opp} {Math.round(rating(opp))}.
        {" "}
        {gap > 0
          ? `Their keeper reads you a little more often (${Math.round(readP * 100)}% of kicks).`
          : gap < 0
            ? `Their keeper reads you a little less often (${Math.round(readP * 100)}% of kicks).`
            : `Their keeper reads ${Math.round(readP * 100)}% of kicks.`}
      </p>

      <svg className="goal" viewBox="0 0 480 270" role="group" aria-label="Goal with six target zones">
        <g fill="currentColor" opacity="0.14" aria-hidden="true">
          {[0, 1].flatMap((r) =>
            Array.from({ length: 38 }, (_, i) => (
              <circle key={`${r}-${i}`} cx={10 + i * 12.5 + (r ? 6 : 0)} cy={8 + r * 9} r="3.2" />
            )),
          )}
        </g>
        <g aria-hidden="true">
          <rect className="grass alt" x="0" y="232" width="480" height="38" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} className="grass" x={i * 96} y="232" width="48" height="38" />
          ))}
        </g>
        <g fill="none" stroke="currentColor">
          <path d="M40 232 V30 H440 V232" strokeWidth="5" strokeLinejoin="round" />
          <g strokeWidth="1" opacity="0.22">
            {Array.from({ length: 11 }, (_, i) => (
              <line key={`v${i}`} x1={40 + i * 40} y1="30" x2={40 + i * 40} y2="232" />
            ))}
            {Array.from({ length: 6 }, (_, i) => (
              <line key={`h${i}`} x1="40" y1={30 + i * 40} x2="440" y2={30 + i * 40} />
            ))}
          </g>
          <line x1="0" y1="232" x2="480" y2="232" strokeWidth="2" opacity="0.5" />
          <circle cx="240" cy="252" r="2.5" fill="currentColor" stroke="none" opacity="0.5" />
        </g>

        {active &&
          [0, 1, 2, 3, 4, 5].map((z) => (
            <g
              key={z}
              className="zone"
              role="button"
              tabIndex={0}
              aria-label={`${phase === "shoot" ? "Shoot" : "Dive"} ${ZONE_NAME[z]}`}
              onClick={() => (phase === "shoot" ? kick(z) : dive(z))}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  (phase === "shoot" ? kick(z) : dive(z));
                }
              }}
            >
              <rect x={zx(z) - 66} y={zy(z) - 46} width="132" height="92" rx="6" />
              <circle cx={zx(z)} cy={zy(z)} r="5" />
            </g>
          ))}

        {/* keeper */}
        <g className="keeper" style={{ transform: `translate(${kx}px, ${ky}px) rotate(${kr}deg)` }}>
          <rect x="-13" y="-34" width="26" height="62" rx="12" fill={keeperKit} stroke="var(--ink)" strokeWidth="2.5" />
          <circle cy="-46" r="11" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3" />
          <path d="M-13 -22 L-34 -40 M13 -22 L34 -40" stroke={keeperKit} strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* net ripple where a goal or a save lands */}
        {shot && shot.out !== "miss" && (
          <circle key={`${shot.side}-${score.ka}-${score.kb}`} className="ripple" cx={bx} cy={by} r="14" />
        )}

        {/* kicker, runs up when the ball is hit (your kicks only; theirs run in from the right) */}
        <g
          className="kicker"
          style={{ transform: `translate(${shot ? (shot.side === "you" ? 214 : 266) : shot === null && phase === "save" ? 292 : 188}px, 244px)` }}
          aria-hidden="true"
        >
          <circle cy="-30" r="7" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.5" />
          <path d="M0 -22 V-2 M0 -2 L-8 14 M0 -2 L8 12 M0 -17 L-9 -6 M0 -17 L9 -8" stroke={kickerKit} strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>

        {/* ball */}
        <g className="ball" style={{ transform: `translate(${bx}px, ${by}px)` }}>
          <circle r="9" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.5" />
          <path d="M0 -4 L4 -1 L2.5 4 H-2.5 L-4 -1 Z" fill="var(--ink)" />
        </g>
      </svg>

      <div className="pen-bar">
        <div className="pen-score">
          <p className="pen-round">{roundLabel}</p>
          <div style={{ "--dot": kit(me) }}>
            <span>{me}</span>
            <b>{score.a}</b>
            <span className="pen-dots">{dots("a")}</span>
          </div>
          <div style={{ "--dot": kit(opp) }}>
            <span>{opp}</span>
            <b>{score.b}</b>
            <span className="pen-dots">{dots("b")}</span>
          </div>
        </div>
        <p className="pen-msg" aria-live="polite">
          {msg}
        </p>
        <button type="button" className="play-btn" onClick={restart}>
          {phase === "over" ? "Play again" : "Restart"}
        </button>
      </div>
    </div>
  );
}
