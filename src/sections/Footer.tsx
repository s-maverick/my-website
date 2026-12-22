import { site } from "@/content/site";
import { ArrowDown } from "@/components/icons";
import { GlowName } from "@/components/GlowName";
import { SocialLinks } from "@/components/SocialLinks";

export function Footer() {
  return (
    <footer
      data-scene="tunnel"
      className="relative z-10 border-t border-line bg-linear-to-b from-transparent to-bg to-[6rem]"
    >
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-8 text-sm text-dim">
        <p>
          © {new Date().getFullYear()} {site.name} · {site.motto} · Built with{" "}
          <span className="text-coral">♥</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <SocialLinks />
          <a
            href="#top"
            className="inline-flex items-center gap-2 text-sm font-medium transition-colors hover:text-blue"
          >
            Top <ArrowDown className="rotate-180" width={13} height={13} />
          </a>
        </div>
      </div>
      {/* the name, lit from inside */}
      <div className="wrap pt-2">
        <GlowName text={site.name} />
      </div>
      <p className="wrap flex justify-between pb-6 pt-8 text-xs text-faint">
        <span>Build {__BUILD_SHA__}</span>
        <span>{site.location}</span>
      </p>
    </footer>
  );
}
