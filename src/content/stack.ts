/**
 * Toolchain, grouped the way the work is. One entry per skill: nothing is
 * listed twice, here or across groups.
 */
export const stackGroups = [
  {
    label: "languages",
    items: ["Python", "SQL", "JavaScript", "TypeScript", "R", "C", "C++"],
  },
  {
    label: "ai engineering",
    items: [
      "Generative AI",
      "LLMs",
      "OpenAI API",
      "Prompt Engineering",
      "PEFT / QLoRA",
      "RLHF",
      "PyTorch",
      "HuggingFace",
      "scikit-learn",
      "spaCy",
      "OpenCV",
    ],
  },
  {
    label: "agents & orchestration",
    items: [
      "LangChain",
      "LangGraph",
      "Model Context Protocol (MCP)",
      "Multi-Agent Orchestration",
      "Tool Calling",
      "n8n",
    ],
  },
  {
    label: "rag & retrieval",
    items: [
      "RAG Pipelines",
      "Hybrid Search",
      "Semantic Search",
      "Keyword Search",
      "Embeddings",
      "Hybrid Chunking",
      "Retrieval Guardrails",
    ],
  },
  {
    label: "evaluation & optimization",
    items: [
      "Held-Out Test Sets",
      "Retrieval Accuracy",
      "LLM-as-a-Judge",
      "Model Validation",
      "Latency Optimization",
      "Cost Optimization",
      "Failure Analysis",
    ],
  },
  {
    label: "vector databases",
    items: [
      "Qdrant",
      "pgvector",
      "ChromaDB",
      "Vector Databases",
      "PostgreSQL",
      "Supabase",
      "Redis",
      "DuckDB",
    ],
  },
  {
    label: "data processing",
    items: [
      "Pandas",
      "NumPy",
      "Tidyverse",
      "Apache Spark",
      "DBT",
      "Data Transformation",
      "Data Integration",
      "Data Validation",
    ],
  },
  {
    label: "backend & apis",
    items: [
      "FastAPI",
      "Flask",
      "REST / GraphQL",
      "API Integration",
      "Backend Services",
      "Modular Architecture",
      "Configuration Management",
    ],
  },
  {
    label: "web",
    items: ["React", "Next.js", "TanStack", "Tailwind CSS", "D3.js"],
  },
  {
    label: "cloud & deployment",
    items: [
      "AWS (S3, EC2)",
      "GCP",
      "Docker",
      "Kubernetes",
      "Apache Airflow",
      "GitHub Actions",
      "Vercel",
      "Linux",
      "Application Deployment",
      "Scalable AI Services",
    ],
  },
  {
    label: "software engineering",
    items: [
      "Client Discovery",
      "Requirements Gathering",
      "Technical Scoping",
      "PoC Development",
      "Solution Design",
      "Stakeholder Communication",
    ],
  },
  {
    label: "security & delivery",
    items: [
      "Data Access Controls",
      "Sensitive Data Handling",
      "Responsible AI",
      "Technical Documentation",
      "Cross-Functional Collaboration",
      "Acceptance Criteria",
      "Agile Project Delivery",
    ],
  },
];

/** The scrolling band between Work and Research. */
export const marquee = [
  "RAG systems",
  "LLM evaluation",
  "Agents",
  "MCP tooling",
  "Vector search",
  "FastAPI",
  "Model routing",
];

/** Colours (r,g,b) for the skill groups, shared by the figure and the cards. They repeat after six. */
const palette = [
  "86,198,247",
  "255,206,110",
  "255,118,92",
  "205,214,236",
  "122,216,232",
  "255,178,150",
];
export const groupColor = (group: number) => palette[group % palette.length];
