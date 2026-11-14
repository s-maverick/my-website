import { useEffect, useRef, useState } from "react";
import { bus } from "@/gl/bus";
import type { Stage } from "@/gl/stage";

/**
 * The fixed 3D layer. three.js is fetched as its own chunk so the page shell
 * (and the preloader) can paint first; `onReady` fires once the first frame is drawn.
 */
export function StageCanvas({ onReady }: { onReady: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let dead = false;
    let stage: Stage | null = null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("@/gl/stage")
      .then(({ Stage }) => {
        if (dead || !ref.current) return;
        stage = new Stage(ref.current, { reduced });
        bus.attach(stage);
        return stage.ready;
      })
      .catch((err) => {
        // no WebGL: the page still works, just without the particle field
        console.warn("3D layer unavailable:", err);
        if (!dead) setFailed(true);
      })
      .finally(() => {
        if (!dead) onReady();
      });
    return () => {
      dead = true;
      bus.attach(null);
      stage?.dispose();
    };
  }, [onReady]);

  return (
    <>
      <canvas
        ref={ref}
        aria-hidden
        className={`pointer-events-none fixed left-0 top-0 h-lvh w-full ${failed ? "hidden" : ""}`}
      />
      {/* soft colour wash + vignette over the field, under the content */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(62rem 40rem at 88% -8%, oklch(0.8 0.15 220 / 0.09), transparent 62%), radial-gradient(52rem 38rem at -8% 108%, oklch(0.78 0.19 145 / 0.06), transparent 62%), radial-gradient(120% 90% at 50% 50%, transparent 55%, oklch(0.1 0.01 255 / 0.55) 100%)",
        }}
      />
    </>
  );
}
