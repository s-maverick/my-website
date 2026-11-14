/** "I build ___ that actually ship." */
export const builds = ["RAG systems", "LLM agents", "evaluation pipelines", "AI products"];

export const heroIntro = {
  // rendered as: {before}<strong>{org}</strong>{after}
  before: "Applied AI engineer at ",
  org: "CSAA",
  after:
    ", building retrieval systems that answer from the right documents, and the evaluation workflows that prove it. Previously a forward deployed engineer, turning client problems into shipped Python services.",
};

export const metrics = [
  { value: "+25%", label: "retrieval accuracy", note: "on a held-out eval set" },
  { value: "55%", label: "faster retrieval", note: "Qdrant migration + chunking" },
  { value: "45%", label: "lower LLM cost", note: "request-based model routing" },
  { value: "3+", label: "years shipping AI", note: "insurance, finance, client work" },
];
