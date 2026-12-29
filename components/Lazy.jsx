"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const loaders = {
  pool: dynamic(() => import("./Pool"), { ssr: false }),
  penalties: dynamic(() => import("./Penalties"), { ssr: false }),
};

// Loads a game's code only when its card is about to scroll into view.
export default function Lazy({ game, height }) {
  const box = useRef(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const Game = loaders[game];
  return (
    <div ref={box} style={{ minHeight: on ? undefined : height }}>
      {on ? <Game /> : <p className="how">Loading the game…</p>}
    </div>
  );
}
