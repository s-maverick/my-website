import { site } from "@/content/site";
import { ArrowDown } from "@/components/icons";
import { SocialLinks } from "@/components/SocialLinks";

export function Footer() {
  return (
    <footer data-scene="tunnel" className="relative z-10 overflow-hidden border-t border-line">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8 text-sm text-dim">
        <p>
          © {new Date().getFullYear()} {site.name} · {site.motto} · Built with{" "}
          <span className="text-coral">♥</span>
        </p>
        <div className="flex items-center gap-5">
          <SocialLinks />
          <a
            href="#top"
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors hover:text-blue"
          >
            Top <ArrowDown className="rotate-180" width={13} height={13} />
          </a>
        </div>
      </div>
      {/* the name, oversized and cropped by the bottom of the page */}
      <p
        aria-hidden
        className="outline-type pointer-events-none -mb-[0.04em] select-none whitespace-nowrap text-center text-[16vw] font-medium leading-[0.86] tracking-[-0.035em]"
      >
        {site.name}
      </p>
      <p className="wrap absolute inset-x-0 bottom-3 flex justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
        <span>build {__BUILD_SHA__}</span>
        <span>{site.location}</span>
      </p>
    </footer>
  );
}
