"use client";

import { useRef, useState } from "react";

// Natural size of the cropped photo, and the two defects boxed by hand for this demo.
const W = 403;
const H = 526;
const TRUTH = [
  { x: 178, y: 50, w: 84, h: 70 },
  { x: 140, y: 298, w: 94, h: 90 },
];
const IOU_MIN = 0.4;

function iou(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.w * a.h + b.w * b.h - inter;
  return union ? inter / union : 0;
}

export default function Detector() {
  const frame = useRef(null);
  const start = useRef(null);
  const [box, setBox] = useState(null);
  const [found, setFound] = useState([]);
  const [verdict, setVerdict] = useState(null);
  const [showTruth, setShowTruth] = useState(false);

  const point = (e) => {
    const r = frame.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    return { x: Math.min(W, Math.max(0, x)), y: Math.min(H, Math.max(0, y)) };
  };

  const rectOf = (a, b) => ({
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  });

  const down = (e) => {
    frame.current.setPointerCapture(e.pointerId);
    start.current = point(e);
    setBox({ x: start.current.x, y: start.current.y, w: 0, h: 0 });
    setVerdict(null);
  };

  const move = (e) => {
    if (start.current) setBox(rectOf(start.current, point(e)));
  };

  const up = (e) => {
    if (!start.current) return;
    const r = rectOf(start.current, point(e));
    start.current = null;
    if (r.w < 14 || r.h < 14) {
      setBox(null);
      return;
    }
    setBox(r);
    const scores = TRUTH.map((t) => iou(r, t));
    const best = Math.max(...scores);
    const idx = scores.indexOf(best);
    if (best >= IOU_MIN) {
      const next = found.includes(idx) ? found : [...found, idx];
      setFound(next);
      setVerdict({
        hit: true,
        text:
          next.length === TRUTH.length
            ? `Defect found (IoU ${best.toFixed(2)}). That's both. Now picture 2,230 of these, with edited copies leaking across the train and test split.`
            : `Defect found. IoU ${best.toFixed(2)}, above the ${IOU_MIN.toFixed(2)} threshold. One more to go.`,
      });
    } else if (best > 0.05) {
      setVerdict({
        hit: false,
        text: `Close. You're on a defect, but IoU is only ${best.toFixed(2)}, below ${IOU_MIN.toFixed(2)}. Tighten the box.`,
      });
    } else {
      setVerdict({ hit: false, text: "Healthy. Nothing in that box. Look for the dark slits." });
    }
  };

  const reset = () => {
    setBox(null);
    setFound([]);
    setVerdict(null);
    setShowTruth(false);
  };

  const pct = (r) => ({
    left: `${(r.x / W) * 100}%`,
    top: `${(r.y / H) * 100}%`,
    width: `${(r.w / W) * 100}%`,
    height: `${(r.h / H) * 100}%`,
  });

  return (
    <div>
      <div
        className="detector"
        ref={frame}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          start.current = null;
          setBox(null);
        }}
        role="img"
        aria-label="Photo of a pipe with two holes. Drag a box over a defect."
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/pipe-defects.jpg" alt="" draggable="false" />
        {(showTruth ? TRUTH : TRUTH.filter((_, i) => found.includes(i))).map((t, i) => (
          <div key={i} className="truth" style={pct(t)} />
        ))}
        {box && <div className="box" data-hit={verdict ? String(verdict.hit) : undefined} style={pct(box)} />}
      </div>
      <p className="verdict" aria-live="polite">
        {verdict ? (
          <>
            <strong>{verdict.hit ? "Hit. " : "Miss. "}</strong>
            {verdict.text}
          </>
        ) : (
          <>Found {found.length} of {TRUTH.length}.</>
        )}
      </p>
      <div className="toy-actions">
        <button type="button" className="btn" onClick={() => setShowTruth((v) => !v)} aria-pressed={showTruth}>
          {showTruth ? "Hide answers" : "Show answers"}
        </button>
        <button type="button" className="btn" onClick={reset}>
          Start over
        </button>
      </div>
      <p className="note">
        Drawing a box needs a mouse or finger, so Show answers is there if you can&apos;t. Reference boxes were drawn by
        hand for this demo. Photo: from the pipe-defect dataset used in my research, an augmented copy, cropped.
      </p>
    </div>
  );
}
