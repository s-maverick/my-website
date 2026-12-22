import { useEffect, useRef } from "react";
import { bus } from "@/gl/bus";
import type { Stage } from "@/gl/stage";
import { quality, useQuality } from "@/lib/quality";

/** The live field. three.js is its own chunk, fetched only when this is on the page. */
function Live({ onReady }: { onReady: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let dead = false;
    let stage: Stage | null = null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    quality
      .probe()
      .then((q) => {
        if (dead || q === "still") return;
        return import("@/gl/stage");
      })
      .then((mod) => {
        if (!mod) return;
        const { Stage } = mod;
        if (dead || !ref.current) return;
        stage = new Stage(ref.current, {
          reduced,
          lite: quality.get() === "lite",
          onGiveUp: () => quality.giveUp(),
        });
        bus.attach(stage);
        return stage.ready;
      })
      .catch((err) => {
        console.warn("3D layer unavailable:", err);
        if (!dead) quality.giveUp();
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
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 h-lvh w-full animate-[fade-in_1.2s_ease-out]"
    />
  );
}

/** The same hero as a picture, for devices that shouldn't be asked to draw it. */
function Still({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return (
    <picture aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-svh">
      <source media="(max-width: 1023px)" srcSet="/field-phone.webp" />
      <img
        src="/field.webp"
        alt=""
        className="size-full object-cover object-right-top [mask-image:linear-gradient(#000_75%,transparent)]"
      />
    </picture>
  );
}

/** Everything behind the page. `onReady` fires once there is something to look at. */
export function StageCanvas({ onReady }: { onReady: () => void }) {
  const still = useQuality() === "still";
  return (
    <>
      {still ? <Still onReady={onReady} /> : <Live onReady={onReady} />}
      {/* soft colour wash + vignette over the field, under the content */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(62rem 40rem at 88% -8%, oklch(0.8 0.15 220 / 0.09), transparent 62%), radial-gradient(52rem 38rem at -8% 108%, oklch(0.72 0.21 28 / 0.05), transparent 62%), radial-gradient(120% 90% at 50% 50%, transparent 55%, oklch(0.1 0.01 255 / 0.55) 100%)",
        }}
      />
    </>
  );
}
