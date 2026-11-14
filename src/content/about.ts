import { site } from "./site";

export const bio = {
  lead: "I'm an Applied AI Engineer at CSAA, a AAA insurer, where I build retrieval-augmented systems that answer from approved documents, and the evaluation workflows that decide whether a change is good enough to ship.",
  rest: [
    "Before that I was a Forward Deployed Engineer at Phoenix Tech Hub: working with client stakeholders to pin down what they actually needed, then turning it into FastAPI services and LLM proofs of concept. I like that seam between the model and the person using it. It's where most AI projects either work or quietly don't.",
    "I hold an M.S. in Data Science and Analytics from UMass Amherst and have published applied ML research with IEEE and Springer.",
  ],
};

export const facts = [
  { k: "Now", v: "Applied AI Engineer, CSAA" },
  { k: "Previously", v: "Forward Deployed Engineer, Phoenix Tech Hub" },
  { k: "Focus", v: "RAG, LLM evaluation, agents and MCP" },
  { k: "Education", v: "M.S. Data Science and Analytics, UMass Amherst" },
  { k: "Research", v: "6 peer-reviewed papers (IEEE, Springer, CRC Press)" },
  { k: "Based in", v: `${site.location} (ET)` },
];

/** `scene` names the 3D formation the particle field takes while the rule is on screen. */
export const principles = [
  {
    n: "01",
    title: "Models don't matter. Decisions do.",
    body: "The moment a stakeholder changes their mind because of something I built, the work is real. Before that, it's a notebook.",
    proof:
      "CSAA · request-based model selection cut response time 40% and API cost 45% with no measurable quality loss",
    scene: "boundary",
    figure: "decision boundary",
  },
  {
    n: "02",
    title: "Ship ugly, iterate loud.",
    body: "v0 by Friday beats v1 by quarter-end. Every client PoC at Phoenix Tech Hub was built this way. So was the rest.",
    proof:
      "Phoenix Tech Hub · LLM proofs-of-concept turned into FastAPI services with phased delivery plans",
    scene: "contours",
    figure: "gradient descent",
  },
  {
    n: "03",
    title: "The dataset is the moat.",
    body: "Anyone can prompt an LLM. Fewer people can clean, label, and structure the thing it learns from. That's the lane.",
    proof:
      "CSAA · a held-out eval set drove +25% retrieval accuracy · UMass Amherst · research with LLMs",
    scene: "lattice",
    figure: "structured data",
  },
] as const;
