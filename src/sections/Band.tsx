import { marquee } from "@/content/stack";

/** A slow band of what the work is about, between Work and Research. */
export function Band() {
  return (
    <div
      aria-hidden
      data-scene="floor"
      className="relative overflow-hidden border-y border-line py-7 md:py-10"
    >
      <div className="flex w-max animate-marquee">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center">
            {marquee.map((w, i) => (
              <span key={w} className="flex items-center">
                <span
                  className={`px-6 text-[clamp(2.6rem,7.5vw,6.5rem)] leading-none tracking-[-0.045em] md:px-10 ${
                    i % 2
                      ? "accent pb-[0.12em] text-[clamp(3rem,8.4vw,7.3rem)]"
                      : "outline-type font-medium"
                  }`}
                >
                  {w}
                </span>
                <span className="size-2.5 rotate-45 bg-blue/80 md:size-3.5" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
