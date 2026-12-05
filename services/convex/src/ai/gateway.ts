import { getServiceToken, getServiceUrl } from "convex/server";

import type { ActionCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import { calculateModelCostUsd } from "../aiUsage/pricing";

export type UsageKind = "classification" | "clean_view" | "embedding";

export class AiDailyLimitError extends Error {
  constructor(public readonly resetAt: number) {
    super(`Daily AI limit reached. Resets ${new Date(resetAt).toISOString()}`);
    this.name = "AiDailyLimitError";
  }
}

export async function postAiGateway(args: {
  ctx: ActionCtx;
  ownerId: string;
  path: "/v1/responses" | "/v1/embeddings" | "/alpha/decisions";
  body: Record<string, unknown>;
  requestKey: string;
  kind: UsageKind;
  model: string;
  reservedCostUsd: number;
}) {
  const reservation = await args.ctx.runMutation(
    internal.aiUsage.internal.reserve,
    {
      ownerId: args.ownerId,
      requestKey: args.requestKey,
      kind: args.kind,
      model: args.model,
      reservedCostUsd: args.reservedCostUsd,
    },
  );
  if (!reservation.allowed) {
    if (reservation.duplicate) {
      throw new Error("Duplicate AI request was blocked");
    }
    throw new AiDailyLimitError(reservation.resetAt);
  }

  let data: unknown;
  try {
    data = await fetchAiGateway(args);
  } catch (error) {
    if (error instanceof DefinitiveAiGatewayFailure) {
      await args.ctx.runMutation(internal.aiUsage.internal.release, {
        requestKey: args.requestKey,
      });
    }
    throw error;
  }
  await completeUsage(args, data);
  return data;
}

async function fetchAiGateway(args: Parameters<typeof postAiGateway>[0]) {
  const baseUrl = await beforeSending(() => getServiceUrl("ai-gateway"));
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const token = await beforeSending(() => getServiceToken("ai-gateway"));
    const response = await fetch(`${baseUrl}${args.path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Idempotency-Key": args.requestKey,
      },
      body: JSON.stringify(gatewayRequestBody(args.body)),
    });
    if (response.ok) return await readJson(response);
    const error = await response.text();
    if (!isRetryable(response.status) || attempt === 1) {
      throw new DefinitiveAiGatewayFailure(
        `AI Gateway request failed (${response.status}): ${error.slice(0, 500)}`,
      );
    }
    await wait(retryDelay(response, attempt));
  }
  throw new Error("AI Gateway request failed");
}

export function gatewayModelId(model: string) {
  return model.includes("/") ? model : `openai/${model}`;
}

export function gatewayRequestBody(body: Record<string, unknown>) {
  return { ...body, provider: { zdr: true } };
}

async function beforeSending<T>(step: () => Promise<T>) {
  try {
    return await step();
  } catch (error) {
    throw new DefinitiveAiGatewayFailure(
      `AI Gateway is unavailable: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

class DefinitiveAiGatewayFailure extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DefinitiveAiGatewayFailure";
  }
}

async function completeUsage(
  args: Parameters<typeof postAiGateway>[0],
  data: unknown,
) {
  const usage = extractUsage(data, args.kind);
  await args.ctx.runMutation(internal.aiUsage.internal.complete, {
    requestKey: args.requestKey,
    costUsd:
      reportedCostUsd(data) ??
      (usage ? calculateModelCostUsd(args.model, usage) : args.reservedCostUsd),
    inputTokens: usage?.inputTokens,
    cachedInputTokens: usage?.cachedInputTokens,
    outputTokens: usage?.outputTokens,
  });
}

export function reportedCostUsd(data: unknown) {
  if (!isRecord(data) || !isRecord(data.usage)) return undefined;
  const cost = data.usage.cost;
  return isFiniteNumber(cost) && cost >= 0 ? cost : undefined;
}

function extractUsage(data: unknown, kind: UsageKind) {
  if (!isRecord(data) || !isRecord(data.usage)) return null;
  if (kind === "embedding") {
    if (!isFiniteNumber(data.usage.prompt_tokens)) return null;
    return { inputTokens: data.usage.prompt_tokens };
  }
  if (
    !isFiniteNumber(data.usage.input_tokens) ||
    !isFiniteNumber(data.usage.output_tokens)
  ) {
    return null;
  }
  const details = isRecord(data.usage.input_tokens_details)
    ? data.usage.input_tokens_details
    : undefined;
  return {
    inputTokens: data.usage.input_tokens,
    cachedInputTokens: isFiniteNumber(details?.cached_tokens)
      ? details.cached_tokens
      : 0,
    outputTokens: data.usage.output_tokens,
  };
}

// Response.json is typed as `any` in lib.dom, so this boundary narrows it to unknown.
// eslint-disable-next-line no-restricted-syntax
async function readJson(response: Response): Promise<unknown> {
  return await response.json();
}

function isRetryable(status: number) {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

function retryDelay(response: Response, attempt: number) {
  const retryAfter = Number(response.headers.get("retry-after"));
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    return Math.min(30_000, retryAfter * 1_000);
  }
  return 1_000 * 2 ** attempt;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function wait(milliseconds: number) {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
}
