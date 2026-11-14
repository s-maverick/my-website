import type { ReactNode } from "react";
import { Reveal, Words } from "./Words";

/** Numbered label, big headline (mark the accent word with *stars*), optional side note. */
export function SectionHeader({
  index,
  label,
  title,
  size = "lg",
  children,
  className = "",
}: {
  index?: string;
  label: string;
  title: string;
  size?: "lg" | "md";
  children?: ReactNode;
  className?: string;
}) {
  const Tag = size === "lg" ? "h2" : "h3";
  return (
    <header
      className={`grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] md:items-end md:gap-12 ${className}`}
    >
      <div>
        <Reveal y={10}>
          <p className="eyebrow flex items-center gap-3 text-faint">
            {index && <span className="text-blue">{index}</span>}
            <span aria-hidden className="h-px w-8 bg-line" />
            {label}
          </p>
        </Reveal>
        <Tag
          className={`mt-5 text-balance font-medium tracking-[-0.035em] ${
            size === "lg"
              ? "text-[clamp(2.1rem,5.4vw,4.25rem)] leading-[1.02]"
              : "text-[clamp(1.7rem,3.6vw,2.75rem)] leading-[1.06]"
          }`}
        >
          <Words text={title} />
        </Tag>
      </div>
      {children && (
        <Reveal delay={0.15}>
          <p className="max-w-md leading-relaxed text-dim md:pb-1.5">{children}</p>
        </Reveal>
      )}
    </header>
  );
}
