import { motion, type Variants } from "framer-motion";

export const EASE = [0.16, 1, 0.3, 1] as const;

const group: Variants = {
  hidden: {},
  show: (delay: number) => ({ transition: { staggerChildren: 0.055, delayChildren: delay } }),
};
const word: Variants = {
  hidden: { y: "115%" },
  show: { y: 0, transition: { duration: 0.9, ease: EASE } },
};

/** "Where I've *shipped*." → words, with the starred run set in the italic serif accent. */
function parse(text: string) {
  let em = false;
  return text.split(" ").map((raw) => {
    let w = raw;
    const opens = w.startsWith("*");
    if (opens) w = w.slice(1);
    const here = em || opens;
    // closing star, optionally followed by punctuation that stays upright
    const close = /^(.*?)\*([.,?!:;]*)$/.exec(w);
    if (close) {
      em = false;
      return { text: close[1], tail: close[2], em: true };
    }
    em = here;
    return { text: w, tail: "", em: here };
  });
}

/**
 * A line of text whose words rise out of a mask one after another.
 * `show` drives it by hand (hero); otherwise it plays once when scrolled into view.
 */
export function Words({
  text,
  show,
  delay = 0,
  className,
}: {
  text: string;
  show?: boolean;
  delay?: number;
  className?: string;
}) {
  const controlled = show !== undefined;
  return (
    <motion.span
      className={className}
      variants={group}
      custom={delay}
      initial="hidden"
      {...(controlled
        ? { animate: show ? "show" : "hidden" }
        : { whileInView: "show", viewport: { once: true, margin: "-12% 0px" } })}
    >
      {parse(text).map((w, i) => (
        <span key={i}>
          {/* the padding keeps descenders and the italic overhang inside the mask */}
          <span className="-mb-[0.14em] inline-block overflow-hidden pb-[0.14em] align-bottom">
            <motion.span variants={word} className="inline-block">
              <span className={w.em ? "accent" : undefined}>{w.text}</span>
              {w.tail}
            </motion.span>
          </span>{" "}
        </span>
      ))}
    </motion.span>
  );
}

/** Fades and lifts a block into place the first time it is scrolled into view. */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
