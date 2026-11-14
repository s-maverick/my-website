import { useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { bus } from "@/gl/bus";
import { emailjsConfig, site } from "@/content/site";
import { ArrowUpRight } from "@/components/icons";
import { Magnetic } from "@/components/Magnetic";
import { EASE, Reveal, Words } from "@/components/Words";

const links = [
  { k: "email", v: site.email, href: `mailto:${site.email}` },
  { k: "github", v: "s-maverick", href: site.links.github },
  { k: "linkedin", v: "in/asangampatil", href: site.links.linkedin },
  { k: "calendly", v: "asangampatil/30min", href: site.links.calendly },
  { k: "scholar", v: "sangampatil", href: site.links.scholar },
  ...(site.resumeUrl ? [{ k: "résumé", v: "pdf", href: site.resumeUrl }] : []),
];

const field =
  "w-full bg-transparent text-[0.95rem] text-ink placeholder:text-faint/80 focus:outline-none";

export function Contact() {
  const form = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!msg.trim() || !email.trim() || status === "sending") return;
    setStatus("sending");
    try {
      // the mail client is only fetched when someone actually sends
      const { default: emailjs } = await import("@emailjs/browser");
      await emailjs.send(
        emailjsConfig.serviceId,
        emailjsConfig.templateId,
        {
          from_name: name || "Anonymous",
          name: name || "Anonymous",
          email,
          message: msg,
          time: new Date().toLocaleString(),
        },
        emailjsConfig.publicKey,
      );
      setStatus("sent");
      bus.pulse();
    } catch (err) {
      console.error("EmailJS error:", err);
      setStatus("error");
    }
  };

  return (
    <section id="contact" data-scene="tunnel" className="wrap py-20 md:py-40">
      <div className="mx-auto max-w-4xl text-center">
        <Reveal y={10}>
          <p className="eyebrow flex items-center justify-center gap-3 text-faint">
            <span className="text-blue">06</span>
            <span aria-hidden className="h-px w-8 bg-line" />
            Contact
          </p>
        </Reveal>
        <h2 className="mt-6 text-[clamp(2.7rem,7.6vw,6rem)] font-medium leading-[0.98] tracking-[-0.045em]">
          <Words text="Got a hard problem? *Send it.*" />
        </h2>
        <Reveal delay={0.15}>
          <p className="mx-auto mt-6 max-w-xl leading-relaxed text-dim">
            Best for: ML/AI contract work, founding and early engineering roles, research collabs,
            or just a good conversation about data.
          </p>
        </Reveal>
      </div>

      <Reveal delay={0.1} className="mx-auto mt-12 max-w-2xl">
        <AnimatePresence mode="wait" initial={false}>
          {status === "sent" ? (
            <motion.div
              key="sent"
              role="status"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="glass rounded-3xl px-8 py-14 text-center"
            >
              <p className="eyebrow text-green">delivered</p>
              <p className="mt-4 text-3xl font-medium tracking-[-0.03em]">Message queued.</p>
              <p className="mt-2 text-dim">Reply ETA: under 24 hours.</p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              ref={form}
              onSubmit={submit}
              autoComplete="off"
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.3 }}
              className="glass rounded-3xl p-2 shadow-[0_30px_120px_-40px_oklch(0.8_0.15_220/0.45)] transition-colors focus-within:border-white/25"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) form.current?.requestSubmit();
              }}
            >
              <div className="grid sm:grid-cols-2">
                <label className="block border-b border-line px-5 py-4 sm:border-r">
                  <span className="eyebrow text-faint">name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    autoComplete="off"
                    data-1p-ignore
                    data-lpignore="true"
                    className={`${field} mt-1.5`}
                  />
                </label>
                <label className="block border-b border-line px-5 py-4">
                  <span className="eyebrow text-faint">
                    email <span className="text-blue">*</span>
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    autoComplete="off"
                    data-1p-ignore
                    data-lpignore="true"
                    className={`${field} mt-1.5`}
                  />
                </label>
              </div>
              <label className="block px-5 pt-4">
                <span className="eyebrow text-faint">
                  message <span className="text-blue">*</span>
                </span>
                <textarea
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  placeholder="Hey Sangam, I want to…"
                  rows={5}
                  required
                  data-gramm="false"
                  className={`${field} mt-1.5 resize-none leading-relaxed`}
                />
              </label>
              <div className="flex items-center justify-between gap-4 px-3 pb-1.5 pt-2">
                <p className="pl-2 font-mono text-[11px] text-faint" aria-live="polite">
                  {status === "error" ? (
                    <span className="text-coral">
                      Something went wrong. Try{" "}
                      <a className="underline" href={`mailto:${site.email}`}>
                        emailing directly
                      </a>
                      .
                    </span>
                  ) : (
                    <span className="hidden sm:inline">⌘ ↵ to send</span>
                  )}
                </p>
                <Magnetic>
                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="group/btn relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-full bg-ink px-5 text-sm font-medium text-bg transition-shadow hover:shadow-[0_0_44px_-8px_var(--color-blue)] disabled:opacity-60"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-0 translate-y-full rounded-full bg-blue transition-transform duration-500 ease-expo group-hover/btn:translate-y-0"
                    />
                    <span className="relative">
                      {status === "sending" ? "Sending…" : "Send message"}
                    </span>
                    <ArrowUpRight className="relative" />
                  </button>
                </Magnetic>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </Reveal>

      <ul className="mx-auto mt-8 grid max-w-2xl gap-2.5 sm:grid-cols-2">
        {links.map((l, i) => (
          <li key={l.k}>
            <Reveal delay={0.04 * i} y={12}>
              <a
                href={l.href}
                // everything except the mailto opens in a new tab
                {...(l.href.startsWith("mailto:")
                  ? {}
                  : { target: "_blank", rel: "noopener noreferrer" })}
                className="panel glow-hover group flex items-center justify-between gap-3 rounded-full px-5 py-3 text-sm"
              >
                <span className="eyebrow text-faint">{l.k}</span>
                <span className="flex min-w-0 items-center gap-1.5 text-ink transition-colors group-hover:text-blue">
                  <span className="truncate">{l.v}</span>
                  <ArrowUpRight
                    width={14}
                    height={14}
                    className="shrink-0 transition-transform duration-300 ease-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </span>
              </a>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
