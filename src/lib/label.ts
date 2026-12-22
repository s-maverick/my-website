const ACRONYMS = /\b(llm|rag|nlp|ml|ai|etl|sql|mcp)\b/gi;

/** "llm · fine-tuning" → "LLM · Fine-tuning" */
export const label = (s: string) =>
  s
    .replace(/(^|[·,/] )(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(ACRONYMS, (m) => m.toUpperCase())
    .replace(/\bapis\b/i, "APIs");
