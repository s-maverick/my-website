import { papers } from "@/content/publications";
import { label } from "@/lib/label";
import { ArrowUpRight } from "@/components/icons";
import { SectionHeader } from "@/components/SectionHeader";
import { Reveal } from "@/components/Words";

export function Research() {
  return (
    <section id="research" data-scene="floor" className="wrap py-14 md:py-28">
      <SectionHeader index="04" label="Publications" title="Research, *peer reviewed*.">
        Six papers across computer vision, NLP and applied machine learning.
      </SectionHeader>

      {/* hovering one row lets the others fall back */}
      <ol className="group/list mt-12 border-t border-line md:mt-16">
        {papers.map((p, i) => (
          <li key={p.href} className="glow-line border-b border-line">
            <Reveal y={16} delay={i * 0.04}>
              <a
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group grid gap-x-8 gap-y-3 py-6 transition-opacity duration-300 hover:!opacity-100 group-hover/list:opacity-70 md:grid-cols-[4.5rem_minmax(0,1fr)_auto] md:items-start md:py-8"
              >
                <span className="flex items-center justify-between md:contents">
                  <span className="font-semibold tabular-nums text-blue md:order-1 md:pt-1.5">
                    {p.year}
                  </span>
                  <span className="flex items-center gap-3 md:order-3">
                    <span className="eyebrow text-dim">{p.publisher}</span>
                    <span className="grid size-10 place-items-center rounded-full border border-line text-ink transition-all duration-300 ease-expo group-hover:border-blue group-hover:bg-blue group-hover:text-bg">
                      <ArrowUpRight className="transition-transform duration-300 ease-expo group-hover:rotate-45" />
                    </span>
                  </span>
                </span>
                <span className="transition-transform duration-500 ease-expo md:order-2 md:group-hover:translate-x-2">
                  <span className="block text-balance text-[clamp(1.2rem,2.1vw,1.6rem)] font-medium leading-snug tracking-[-0.022em]">
                    {p.title}
                  </span>
                  <span className="mt-2 hidden max-w-2xl text-[1.03rem] leading-relaxed text-dim sm:block">
                    {p.note}
                  </span>
                  <span className="eyebrow mt-3 block text-faint">
                    {p.venue} <span className="text-blue/70">/</span> {label(p.topic)}
                  </span>
                </span>
              </a>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
