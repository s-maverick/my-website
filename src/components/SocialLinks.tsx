import { site } from "@/content/site";
import { Calendar, GitHub, LinkedIn, Mail, Scholar } from "./icons";

const links = [
  { label: "GitHub", href: site.links.github, Icon: GitHub },
  { label: "LinkedIn", href: site.links.linkedin, Icon: LinkedIn },
  { label: "Google Scholar", href: site.links.scholar, Icon: Scholar },
  { label: "Book a call", href: site.links.calendly, Icon: Calendar },
  { label: "Email", href: `mailto:${site.email}`, Icon: Mail },
];

export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <ul className={`flex items-center gap-1 ${className}`}>
      {links.map(({ label, href, Icon }) => (
        <li key={label}>
          <a
            href={href}
            aria-label={label}
            title={label}
            {...(href.startsWith("mailto:")
              ? {}
              : { target: "_blank", rel: "noopener noreferrer" })}
            className="glow-hover grid size-10 place-items-center rounded-full border border-transparent text-dim"
          >
            <Icon />
          </a>
        </li>
      ))}
    </ul>
  );
}
