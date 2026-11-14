import { motion, useScroll, useSpring } from "framer-motion";

/** A glowing hairline across the top of the window that fills as the page is read. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[55] h-0.5 origin-left bg-gradient-to-r from-blue to-green shadow-[0_0_12px_0_var(--color-blue)]"
    />
  );
}
