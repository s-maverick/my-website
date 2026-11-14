import { useEffect, useRef } from "react";
import { animate, useInView } from "framer-motion";

/**
 * Counts the first number in a value up from zero when it scrolls into view:
 * "+25%" → +0% … +25%. Values with no number ("cited") are shown as they are.
 */
export function CountUp({ value, play = true }: { value: string; play?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const m = /^(\D*?)(\d+(?:\.\d+)?)(.*)$/.exec(value);

  useEffect(() => {
    if (!m || !inView || !play || !ref.current) return;
    const el = ref.current;
    const [, pre, num, post] = m;
    const decimals = num.split(".")[1]?.length ?? 0;
    const controls = animate(0, parseFloat(num), {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = pre + v.toFixed(decimals) + post),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, play, value]);

  return <span ref={ref}>{value}</span>;
}
