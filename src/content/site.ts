/** Facts that appear in more than one place. Change them here, not in the components. */
export const site = {
  name: "Sangam Patil",
  title: "Sangam Patil · Applied AI Engineer",
  description:
    "Sangam Patil is an Applied AI Engineer and Forward Deployed Engineer building RAG systems, LLM evaluation workflows and MCP tooling. M.S. Data Science, UMass Amherst.",
  roles: ["Applied AI Engineer", "Forward Deployed Engineer"],
  location: "Amherst, MA",
  timezone: "America/New_York",
  email: "hello@sangampatil.com",
  motto: "Work hard. Dream big.",
  /**
   * Public résumé PDF. Empty hides every "Résumé" button on the site.
   * To turn it on: put the file in /public (for example public/Sangam-Patil-Resume.pdf)
   * and set this to "/Sangam-Patil-Resume.pdf".
   */
  resumeUrl: "",
  links: {
    github: "https://github.com/s-maverick",
    linkedin: "https://www.linkedin.com/in/asangampatil/",
    scholar: "https://scholar.google.com/citations?user=-2fwlMQAAAAJ&hl=en",
    calendly: "https://calendly.com/asangampatil/30min/",
  },
} as const;

/** In-page navigation, in page order. */
export const nav = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "work", label: "Work" },
  { id: "research", label: "Research" },
  { id: "stack", label: "Stack" },
  { id: "contact", label: "Contact" },
] as const;

/** EmailJS — the contact form posts straight from the browser. */
export const emailjsConfig = {
  serviceId: "portfolio-service",
  templateId: "template_vt7y66t",
  publicKey: "1C5IvYu2-L-SlAnKS",
} as const;
