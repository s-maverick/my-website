export type Role = {
  title: string;
  org: string;
  where: string;
  date: string;
  current?: boolean;
  points: string[];
};

export const work: Role[] = [
  {
    title: "Applied AI Engineer",
    org: "CSAA",
    where: "CSAA – AAA Insurer Company, Boston, MA",
    date: "May 2025 — Present",
    current: true,
    points: [
      "built a RAG chatbot (Python, LangChain, LLM APIs) answering from approved docs + internal knowledge",
      "hybrid-search retrieval pipeline → +25% retrieval accuracy on a held-out eval set",
      "migrated retrieval to Qdrant + refined chunking → 55% faster retrieval",
      "request-based model selection → 40% faster responses, 45% lower API cost, no measurable quality loss",
      "evaluation workflows: test sets, retrieval metrics & answer-quality checks to gate every release",
      "integrated Model Context Protocol (MCP) tools for retrieval + external tool use",
      "retrieval checks and API access controls to curb unsupported answers & protect sensitive data",
    ],
  },
  {
    title: "Graduate Research & Teaching Assistant",
    org: "UMass Amherst",
    where: "University of Massachusetts, Amherst, MA",
    date: "Feb. 2025 — May 2026",
    points: [
      "led teaching sessions on LLMs, stats & research design for 200+ students",
      "technical support in ML pipelines, quant methods, data science ethics",
      "regression & hypothesis testing on social media / political engagement data",
      "designed + analyzed survey experiments (N=500+) for causal inference",
      "EDA, preprocessing, and stakeholder visualizations across multiple datasets",
    ],
  },
  {
    title: "Forward Deployed Engineer",
    org: "Phoenix Tech Hub",
    where: "Phoenix Tech Hub, Pune, MH",
    date: "Jan. 2023 — Aug. 2024",
    points: [
      "turned client requirements into Python services + FastAPI REST endpoints, automating manual workflows",
      "Python/SQL data-processing workflows consolidating multiple sources (target: 30% faster data prep)",
      "LLM proof-of-concepts for enterprise document analysis + question answering",
      "retrieval-based QA prototypes with embeddings, vector search & document context",
      "reusable utility + config modules shared across 5+ service components",
      "presented solution designs & trade-offs; scoped acceptance criteria and phased delivery plans",
    ],
  },
  {
    title: "Machine Learning Engineer",
    org: "RacksonsIT",
    where: "RacksonsIT Developers Pvt. Ltd., Pune, MH",
    date: "Oct. 2022 — March 2023",
    points: [
      "operationalized Modern Portfolio Theory for automated, risk-optimized asset recommendations",
      "built real-time investment recommendation system in Node.js + AWS",
      "processed 250M+ financial records with NumPy/Pandas; built stakeholder visualizations",
    ],
  },
  {
    title: "Data Scientist",
    org: "RacksonsIT",
    where: "RacksonsIT Developers Pvt. Ltd., Pune, MH",
    date: "June 2020 — Aug. 2020",
    points: [
      "end-to-end NLP sentiment analysis: TF-IDF, word embeddings, classification models",
      "built interactive Tableau dashboards for external stakeholders",
      "fraud detection with logistic regression + ensemble methods on imbalanced datasets",
    ],
  },
];

export type Degree = {
  title: string;
  short: string;
  where: string;
  date: string;
  gpa: string;
  gpaOutOf: string;
  coursework: string[];
  focus: string;
};

export const education: Degree[] = [
  {
    title: "Master of Science in Data Science and Analytics",
    short: "UMass · Grad",
    where: "University of Massachusetts Amherst, MA",
    date: "Sep. 2024 — May 2026",
    gpa: "3.9",
    gpaOutOf: "4.0",
    coursework: [
      "Advanced DL",
      "Advanced NLP",
      "Advanced ML",
      "Systems for DS",
      "Data Engineering",
      "Data Science",
      "Spatial Data Analysis",
      "Quantitative Analysis",
    ],
    focus: "Agentic Workflows, LLM Reasoning + RAG, NLP Applications, Analytical Pipelines",
  },
  {
    title: "Bachelor of Science in Artificial Intelligence & Data Science",
    short: "VIT · UG",
    where: "Vishwakarma Institute of Technology, Pune, MH",
    date: "Sep. 2020 — May 2024",
    gpa: "9.2",
    gpaOutOf: "10.0",
    coursework: [
      "DL",
      "NLP",
      "ML",
      "AI",
      "Statistical Inference",
      "Algorithm Complexity",
      "Business Analytics",
      "Operating Systems",
      "Database Management",
      "Computer Networks",
    ],
    focus: "ML Applications, ML Pipeline Development, Deep Learning Applications",
  },
  {
    title: "Diploma in Computer Science and Engineering",
    short: "SIT · Diploma",
    where: "Sharad Institute of Technology, Ichalkaranji, MH",
    date: "Sep. 2018 — May 2020",
    gpa: "95.77",
    gpaOutOf: "100.0",
    coursework: [
      "Programming in C",
      "Data Structures",
      "Object oriented Programming",
      "DBMS",
      "Java Programming",
      "Software Engineering",
      "Software Testing",
      "Operating Systems",
    ],
    focus: "Programming Basics, Development Frameworks, Software Engineering, Software Testing",
  },
];
