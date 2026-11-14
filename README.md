# Sangam Patil — portfolio

A single-page portfolio built with Vite, React, Tailwind CSS v4, Framer Motion and three.js.

## Run locally

```bash
npm install
npm run dev
```

Open the printed local URL (usually http://localhost:5173).

## Other commands

```bash
npm run build      # production build into dist/
npm run preview    # serve the production build
npm run typecheck  # TypeScript, no output
npm run lint       # ESLint + Prettier
```

## Where things live

| Path | What it is |
| --- | --- |
| `src/content/` | All the words and data: bio, roles, projects, papers, skills, links. Edit these to change the site's content. |
| `src/sections/` | One file per page section (Hero, About, Principles, Experience, Work, Research, Stack, Contact, Footer). |
| `src/components/` | Shared pieces: nav, preloader, buttons, the project-card figures, the skill map. |
| `src/gl/` | The 3D layer. `stage.ts` is the particle field behind the page, `formations.ts` holds the shapes it takes. |
| `src/styles.css` | Design tokens (colours, fonts) and the few hand-written CSS classes. |
| `public/` | Files served as they are: favicon, share-preview image (`og.png`), Netlify redirects. |

### The 3D field

Any element with a `data-scene="…"` attribute claims the particle field while it crosses the
middle of the viewport, and the points morph into that formation. To add a formation, write a
generator in `src/gl/formations.ts`, add its placement in `rawPlacement`, and put its name on a
section.

### Résumé button

Hidden by default. To turn it on, put a PDF in `public/` and set `resumeUrl` in
`src/content/site.ts` (for example `"/Sangam-Patil-Resume.pdf"`).

## Deploying

Netlify reads `netlify.toml`: it runs `npm run build` and publishes `dist/`. The contact form
sends through EmailJS straight from the browser (ids in `src/content/site.ts`).
