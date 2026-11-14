/** Which generative figure a card draws (see src/components/Figure.tsx). */
export type FigureKind =
  | "retrieval"
  | "curves"
  | "pipeline"
  | "matrix"
  | "turns"
  | "tokens"
  | "scatter"
  | "distributions"
  | "streams"
  | "map"
  | "chain";

export type Project = {
  slug: string;
  title: string;
  tag: string;
  blurb: string;
  stack: string[];
  link?: string;
  linkLabel?: string;
  metrics: { k: string; v: string }[];
  figure: FigureKind;
  /** short caption under the figure */
  caption: string;
};

export const projects: Project[] = [
  // ── LLM / AI ──────────────────────────────────────────────────
  {
    slug: "resume-rag",
    title: "Resume RAG",
    tag: "llm · rag · agents",
    blurb:
      "Evidence-grounded job-matching agent: it only claims a skill when it can cite proof from the resume. Resumes are embedded with Gemini and indexed in Supabase pgvector (HNSW cosine search) behind a FastAPI service.",
    stack: ["FastAPI", "Supabase", "pgvector (HNSW)", "Gemini embeddings", "Python"],
    link: "https://github.com/s-maverick/resume-rag",
    linkLabel: "GitHub",
    metrics: [
      { k: "fewer false positives", v: "up to 85%" },
      { k: "vector search", v: "HNSW cosine" },
      { k: "every skill claim", v: "cited" },
    ],
    figure: "retrieval",
    caption: "nearest-neighbour search",
  },
  {
    slug: "domain-alpaca",
    title: "Domain-Alpaca",
    tag: "llm · fine-tuning",
    blurb:
      "PEFT (LoRA/QLoRA) pipelines that adapt large language models from general word understanding to narrow scientific domains. Ships domain-tuned adapters that swap at runtime with minimal memory overhead.",
    stack: ["PyTorch", "HuggingFace", "LoRA / QLoRA", "PEFT", "W&B"],
    link: "https://github.com/s-maverick/domain-alpaca-main",
    linkLabel: "GitHub",
    metrics: [
      { k: "BLEU", v: "24.38" },
      { k: "BERTScore F1", v: "0.887" },
      { k: "ROUGE-L", v: "0.334" },
    ],
    figure: "curves",
    caption: "train / eval loss",
  },
  {
    slug: "ai-onboarding",
    title: "AI-Powered Candidate Onboarding",
    tag: "ai workflows · full-stack",
    blurb:
      "6-phase AI hiring pipeline — career portal to Slack welcome — built on Next.js, FastAPI, Supabase, and Google Gemini Pro. Handles calendar booking with transactional locks to prevent double-booking across concurrent candidates.",
    stack: ["Next.js", "FastAPI", "Supabase", "Gemini Pro", "Google Calendar API"],
    link: "https://github.com/s-maverick/e2e-ai-onboarding",
    linkLabel: "GitHub",
    metrics: [
      { k: "pipeline phases", v: "6" },
      { k: "booking conflicts", v: "0" },
      { k: "LLM variance handled", v: "regex + isinstance" },
    ],
    figure: "pipeline",
    caption: "six-phase pipeline",
  },
  {
    slug: "rag-document-intelligence",
    title: "RAG-Powered Document Intelligence",
    tag: "nlp · retrieval",
    blurb:
      "Modular RAG pipeline for technical document Q&A using SentenceTransformers, ChromaDB, LangChain, and GPT-4. Supports hybrid retrieval, metadata filtering, and conversational memory across sessions.",
    stack: ["LangChain", "ChromaDB", "SentenceTransformers", "GPT-4", "Flask", "Streamlit"],
    metrics: [
      { k: "accuracy", v: "84%" },
      { k: "avg latency", v: "2s" },
      { k: "hallucinations", v: "↓ significantly" },
    ],
    figure: "matrix",
    caption: "query × chunk relevance",
  },
  {
    slug: "multi-turn-agent",
    title: "Multi-Turn Conversational Agent",
    tag: "nlp · agents",
    blurb:
      "LangChain memory + GPT-3.5 agent maintaining context across 15+ turn conversations. Validated across a simulated 500-conversation evaluation pipeline.",
    stack: ["LangChain", "GPT-3.5", "Python"],
    metrics: [
      { k: "re-clarification rate", v: "−28%" },
      { k: "context retention", v: "91%" },
      { k: "eval conversations", v: "500" },
    ],
    figure: "turns",
    caption: "context across turns",
  },
  {
    slug: "promptos",
    title: "PromptOS",
    tag: "prompt engineering · n8n",
    blurb:
      "Production-grade prompt orchestration platform in n8n. Automates prompt classification, optimization, and structured assembly for enterprise LLM workflows across fintech and SaaS use cases.",
    stack: ["n8n", "OpenAI API", "Python", "JSON/XML templating", "vector retrieval"],
    metrics: [
      { k: "token consumption", v: "−24–35%" },
      { k: "output format", v: "deterministic" },
      { k: "use cases", v: "fintech · SaaS" },
    ],
    figure: "tokens",
    caption: "prompt tokens, before → after",
  },

  // ── ML / DATA SCIENCE ─────────────────────────────────────────
  {
    slug: "superpredict",
    title: "SuperPredict",
    tag: "forecasting · ml",
    blurb:
      "Machine learning pipeline predicting superconducting critical temperatures across 21k+ materials. PCA reduces 81 physicochemical features while preserving 95% of variance. ExtraTrees ensemble wins.",
    stack: ["Python", "NumPy", "Pandas", "scikit-learn", "PCA", "ExtraTrees"],
    link: "https://github.com/s-maverick/superconduct-temperature",
    linkLabel: "GitHub",
    metrics: [
      { k: "R²", v: "0.929" },
      { k: "test RMSE", v: "9.03 K" },
      { k: "materials", v: "21k+" },
    ],
    figure: "scatter",
    caption: "predicted vs. actual",
  },
  {
    slug: "tip-off",
    title: "The Tip-Off",
    tag: "statistics · behavioral",
    blurb:
      "2×2 factorial survey experiment (N=220) examining how gender influences tipping behavior in restaurants. Two-sample t-tests + ggplot2 visualizations reveal statistically significant differences.",
    stack: ["R", "ggplot2", "statistical modeling", "data preprocessing"],
    link: "https://github.com/s-maverick/the-tip-off",
    linkLabel: "GitHub",
    metrics: [
      { k: "participants", v: "220" },
      { k: "design", v: "2×2 factorial" },
      { k: "significance", v: "p < 0.05" },
    ],
    figure: "distributions",
    caption: "two-sample comparison",
  },
  {
    slug: "digital-detox",
    title: "Digital Detoxification & Well-Being",
    tag: "statistics · health",
    blurb:
      "Investigated the causal impact of digital detoxification on mental and physical well-being using statistical modeling and data preprocessing pipelines in R.",
    stack: ["R", "statistical modeling", "data preprocessing", "visualizations"],
    metrics: [
      { k: "methodology", v: "observational" },
      { k: "outcome vars", v: "mental + physical" },
      { k: "viz tool", v: "ggplot2" },
    ],
    figure: "distributions",
    caption: "outcome distributions",
  },
  {
    slug: "fin-news-etl",
    title: "Real-Time Financial News Analytics Pipeline",
    tag: "etl · data engineering",
    blurb:
      "Automated ETL pipeline in Python, SQL, and Airflow extracting, cleaning, and transforming unstructured financial news data into structured sentiment features correlated with real-time stock price movements.",
    stack: ["Python", "SQL", "Airflow", "NLP / sentiment", "financial data"],
    link: "https://github.com/s-maverick/fin-news-etl",
    linkLabel: "GitHub",
    metrics: [
      { k: "data type", v: "unstructured news" },
      { k: "output", v: "sentiment features" },
      { k: "correlation target", v: "stock price" },
    ],
    figure: "streams",
    caption: "extract → transform → load",
  },

  // ── GEOSPATIAL / DATA ENGINEERING ────────────────────────────
  {
    slug: "bufferzone-gis",
    title: "BufferZone: Gas Station Relocation Analysis",
    tag: "geospatial · sql",
    blurb:
      "Geospatial data pipeline with optimized SQL queries to extract, clean, and preprocess complex vector data for urban zoning compliance. Interactive Power BI dashboard for stakeholder reporting.",
    stack: ["SQL", "Python", "Power BI", "ETL pipeline", "vector data", "Tableau"],
    link: "https://github.com/Spatial-Data-Analytics-DACSS-690D/Gas-Station-Relocation-Analysis",
    linkLabel: "GitHub",
    metrics: [
      { k: "data type", v: "geospatial vector" },
      { k: "output", v: "Power BI dashboard" },
      { k: "use case", v: "zoning compliance" },
    ],
    figure: "map",
    caption: "buffer zones",
  },
  {
    slug: "hotel-mgmt-deccan",
    title: "E2E Hotel Management System · Deccan Pavilion",
    tag: "backend · data engineering",
    blurb:
      "Full-stack backend management system for a multi-location restaurant chain — zero to production. RESTful APIs for real-time inventory syncing, automated billing, and reservation routing.",
    stack: ["Python", "Flask", "REST APIs", "Databricks", "Spark SQL", "Delta Lake"],
    metrics: [
      { k: "locations", v: "multi-site" },
      { k: "features", v: "inventory · billing · reservations" },
      { k: "scale", v: "cross-location analytics" },
    ],
    figure: "pipeline",
    caption: "service routing",
  },

  // ── BLOCKCHAIN / WEB3 ─────────────────────────────────────────
  {
    slug: "bappa-nft",
    title: "BappaNFT – NFT Marketplace",
    tag: "web3 · full-stack",
    blurb:
      "Full-cycle NFT marketplace with MetaMask wallet integration and IPFS decentralized storage for managing high-volume digital asset metadata. Real-time blockchain state updates via blockchain hooks.",
    stack: ["React.js", "Web3", "MetaMask", "IPFS", "blockchain hooks"],
    metrics: [
      { k: "storage", v: "IPFS decentralized" },
      { k: "wallet", v: "MetaMask" },
      { k: "frontend", v: "async React" },
    ],
    figure: "chain",
    caption: "linked blocks",
  },
];

export const projectFilters: { label: string; match: (p: Project) => boolean }[] = [
  { label: "all", match: () => true },
  { label: "llm / ai", match: (p) => /\b(llm|ai|nlp|prompt)\b/.test(p.tag) },
  { label: "ml / stats", match: (p) => /\b(ml|statistics|forecasting)\b/.test(p.tag) },
  { label: "data eng", match: (p) => /etl|data engineering|sql|geospatial|backend/.test(p.tag) },
  { label: "full-stack", match: (p) => /full-stack|backend/.test(p.tag) },
];
