import type { AnchorHTMLAttributes, ReactNode } from "react";

const base =
  "group/btn relative inline-flex h-12 items-center gap-2.5 overflow-hidden rounded-full px-6 text-sm font-medium tracking-[-0.005em] transition-colors duration-300";
const variants = {
  // the fill slides up from below on hover
  primary:
    "bg-ink text-bg shadow-[0_0_0_0_transparent] hover:shadow-[0_0_44px_-8px_var(--color-blue)] transition-shadow",
  ghost: "glow-hover border border-line bg-white/[0.03] text-ink backdrop-blur-md",
};

export function ButtonLink({
  variant = "primary",
  icon,
  children,
  className = "",
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: keyof typeof variants;
  icon?: ReactNode;
}) {
  return (
    <a className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {variant === "primary" && (
        <span
          aria-hidden
          className="absolute inset-0 translate-y-full rounded-full bg-blue transition-transform duration-500 ease-expo group-hover/btn:translate-y-0"
        />
      )}
      <span className="relative">{children}</span>
      {icon && (
        <span className="relative transition-transform duration-300 ease-expo group-hover/btn:translate-x-0.5">
          {icon}
        </span>
      )}
    </a>
  );
}
