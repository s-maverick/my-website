import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { nav, site } from "@/content/site";
import { useActiveSection, useClock } from "@/lib/hooks";
import { Mark } from "./icons";
import { SocialLinks } from "./SocialLinks";
import { EASE } from "./Words";

const ids = nav.map((n) => n.id);

export function Nav({ show }: { show: boolean }) {
  const active = useActiveSection(ids);
  const clock = useClock(site.timezone);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  // tuck away while reading down, come back on the way up
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    if (y > 500 && y > prev + 4) setHidden(true);
    else if (y < prev - 4 || y < 500) setHidden(false);
  });

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        initial={{ y: -90 }}
        animate={{ y: show && !(hidden && !open) ? 0 : -90 }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <div className="wrap flex h-[4.5rem] items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-[1.05rem] font-medium tracking-tight"
            onClick={() => setOpen(false)}
          >
            <Mark />
            {site.name}
          </a>

          <nav
            aria-label="Sections"
            className={`hidden items-center rounded-full p-1 text-sm transition-[background-color,border-color,backdrop-filter] duration-500 lg:flex ${
              scrolled ? "glass" : "border border-transparent"
            }`}
          >
            {nav.map((n) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                aria-current={active === n.id ? "true" : undefined}
                className={`relative rounded-full px-3.5 py-1.5 transition-colors lg:px-4 ${
                  active === n.id ? "text-ink" : "text-dim hover:text-ink"
                }`}
              >
                {active === n.id && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-white/10 shadow-[0_0_18px_-6px_var(--color-blue)]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">{n.label}</span>
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <span className="eyebrow hidden text-faint xl:block">
              {site.location} · {clock}
            </span>
            <a
              href="#contact"
              className="hidden h-9 items-center rounded-full border border-line bg-white/[0.04] px-4 text-sm font-medium backdrop-blur-md glow-hover lg:inline-flex"
            >
              Let&apos;s talk
            </a>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="menu"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
              className="glass relative grid size-11 place-items-center rounded-full lg:hidden"
            >
              <span
                className={`absolute h-px w-4 bg-ink transition-transform duration-300 ${open ? "rotate-45" : "-translate-y-[3px]"}`}
              />
              <span
                className={`absolute h-px w-4 bg-ink transition-transform duration-300 ${open ? "-rotate-45" : "translate-y-[3px]"}`}
              />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu"
            className="fixed inset-0 z-40 flex flex-col bg-bg/95 backdrop-blur-xl lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <nav aria-label="Sections" className="wrap flex flex-1 flex-col justify-center gap-1">
              {nav.map((n, i) => (
                <motion.a
                  key={n.id}
                  href={`#${n.id}`}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.05 + i * 0.045, ease: EASE }}
                  className="flex items-baseline gap-4 border-b border-line py-3.5 text-[2rem] font-medium tracking-[-0.03em]"
                >
                  <span className="eyebrow w-6 text-blue">0{i + 1}</span>
                  {n.label}
                </motion.a>
              ))}
            </nav>
            <div className="wrap flex flex-col gap-3 pb-8">
              <SocialLinks className="-ml-2.5" />
              <span className="eyebrow text-faint">
                {site.location} · {clock}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
