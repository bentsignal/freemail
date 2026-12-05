export const AI_DAILY_LIMIT_USD = 1;

interface TokenUsage {
  inputTokens: number;
  cachedInputTokens?: number;
  outputTokens?: number;
}

export function calculateModelCostUsd(model: string, usage: TokenUsage) {
  const pricing = pricingForModel(model);
  const inputTokens = nonnegativeInteger(usage.inputTokens);
  const cachedInputTokens = Math.min(
    inputTokens,
    nonnegativeInteger(usage.cachedInputTokens ?? 0),
  );
  const uncachedInputTokens = inputTokens - cachedInputTokens;
  const outputTokens = nonnegativeInteger(usage.outputTokens ?? 0);
  return (
    (uncachedInputTokens * pricing.inputPerMillion +
      cachedInputTokens * pricing.cachedInputPerMillion +
      outputTokens * pricing.outputPerMillion) /
    1_000_000
  );
}

export function reserveResponseCostUsd(args: {
  model: string;
  inputCharacters: number;
  maxOutputTokens: number;
}) {
  return calculateModelCostUsd(args.model, {
    inputTokens: Math.max(1, Math.ceil(args.inputCharacters)),
    outputTokens: args.maxOutputTokens,
  });
}

export function reserveEmbeddingCostUsd(
  model: string,
  inputCharacters: number,
) {
  return calculateModelCostUsd(model, {
    inputTokens: Math.max(1, Math.ceil(inputCharacters)),
  });
}

export function utcDayBounds(now: number) {
  const date = new Date(now);
  const start = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return { start, end: start + 24 * 60 * 60 * 1_000 };
}

export function canReserveDailyUsage(
  spentUsd: number,
  reservedCostUsd: number,
  limitUsd = AI_DAILY_LIMIT_USD,
) {
  return (
    Number.isFinite(spentUsd) &&
    Number.isFinite(reservedCostUsd) &&
    spentUsd >= 0 &&
    reservedCostUsd > 0 &&
    reservedCostUsd <= limitUsd &&
    spentUsd + reservedCostUsd <= limitUsd
  );
}

/** Per-million-token prices; a family also covers its dated snapshots. */
const MODEL_PRICING = [
  { family: "typesafe/jev-", input: 0.042, cachedInput: 0.042, output: 0 },
  { family: "gpt-6-luna", input: 0.1, cachedInput: 0.01, output: 0.5 },
  { family: "gpt-5.6-luna", input: 1, cachedInput: 0.1, output: 6 },
  { family: "gpt-5.4-mini", input: 0.75, cachedInput: 0.075, output: 4.5 },
  { family: "gpt-5-mini", input: 0.25, cachedInput: 0.025, output: 2 },
  { family: "gpt-5-nano", input: 0.05, cachedInput: 0.005, output: 0.4 },
  {
    family: "text-embedding-3-small",
    input: 0.02,
    cachedInput: 0.02,
    output: 0,
  },
];

function pricingForModel(gatewayOrOpenAiModel: string) {
  const model = gatewayOrOpenAiModel.replace(/^openai\//u, "");
  const pricing = MODEL_PRICING.find(
    ({ family }) =>
      model === family ||
      model.startsWith(family.endsWith("-") ? family : `${family}-`),
  );
  if (!pricing) {
    throw new Error(`AI usage pricing is not configured for model ${model}`);
  }
  return {
    inputPerMillion: pricing.input,
    cachedInputPerMillion: pricing.cachedInput,
    outputPerMillion: pricing.output,
  };
}

function nonnegativeInteger(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
}
