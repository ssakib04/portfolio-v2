import {
  checkOutput,
  MAX_ANSWER,
  REFUSAL,
  screenQuestion,
  signAnswer,
  TAG_OK,
  verifyAnswer,
  wrapVisitor,
} from "@/lib/ask-guard";
import { instructions, pickSources, type Source } from "@/lib/portfolio-context";

/**
 * POST /api/ask — answers a visitor's question about Kaji with SubQ Savant
 * (its OpenAI-compatible Chat Completions endpoint), streamed back as NDJSON events:
 *   {"type":"delta","text":"…"}…  then
 *   {"type":"done","sig":"…","sources":[…]}   — a finished answer, signed so it
 *                                              can come back as history
 *   {"type":"retract","text":"…"}             — withdraw what was sent; show this
 *   {"type":"error","message":"…"}
 *
 * Guardrails live in src/lib/ask-guard.ts. Env: SUBQ_API_KEY (required),
 * SUBQ_BASE_URL, SUBQ_MODEL (optional).
 */

export const maxDuration = 60;

const MAX_QUESTION = 500;
const MAX_TURNS = 6;
/** Reasoning plus answer. Answers are capped at ~1,200 characters by the guard anyway. */
const MAX_OUTPUT_TOKENS = 1200;
const UPSTREAM_TIMEOUT = 30_000;

/* ── Rate limit ─────────────────────────────────────────────────────────────
 * In memory, per IP: best effort on serverless (each instance keeps its own
 * count), which is enough to blunt casual abuse of a portfolio chat. */
const PER_MINUTE = 8;
const PER_DAY = 40;
const hits = new Map<string, number[]>();

function limited(ip: string, now: number) {
  const day = now - 86_400_000;
  const recent = (hits.get(ip) ?? []).filter((t) => t > day);
  const lastMinute = recent.filter((t) => t > now - 60_000).length;
  if (lastMinute >= PER_MINUTE || recent.length >= PER_DAY) {
    hits.set(ip, recent);
    return lastMinute >= PER_MINUTE ? "minute" : "day";
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    // Drop the stalest entries so the map cannot grow without bound.
    [...hits.keys()].slice(0, 1000).forEach((key) => hits.delete(key));
  }
  return null;
}

/* ── Input ──────────────────────────────────────────────────────────────── */

type Turn = { role: "user" | "assistant"; content: string };

function parseBody(body: unknown): { question: string; history: Turn[] } | null {
  if (!body || typeof body !== "object") return null;
  const { question, history } = body as { question?: unknown; history?: unknown };
  if (typeof question !== "string") return null;
  const q = question.trim();
  if (!q || q.length > MAX_QUESTION) return null;
  const turns: Turn[] = [];
  if (Array.isArray(history)) {
    for (const raw of history.slice(-MAX_TURNS)) {
      if (!raw || typeof raw !== "object") continue;
      const { role, content, sig } = raw as { role?: unknown; content?: unknown; sig?: unknown };
      if (typeof content !== "string" || !content.trim()) continue;
      // Earlier questions are screened again; earlier answers count only if this server signed them.
      if (role === "user" && content.length <= MAX_QUESTION && !screenQuestion(content)) turns.push({ role, content });
      if (role === "assistant" && content !== REFUSAL && verifyAnswer(content, sig)) turns.push({ role, content });
    }
  }
  return { question: q, history: turns };
}

const json = (status: number, message: string, headers?: HeadersInit) =>
  Response.json({ error: message }, { status, headers });

/* ── Upstream response parsing (OpenAI-compatible Chat Completions) ───── */

type Choice = { delta?: { content?: unknown }; message?: { content?: unknown } };

/** Answer text from a non-streamed completion. Reasoning (`message.reasoning`) is never shown. */
function textOf(payload: unknown): string {
  const content = (payload as { choices?: Choice[] })?.choices?.[0]?.message?.content;
  return typeof content === "string" ? content : "";
}

/**
 * Yields answer deltas from a streamed completion. Savant streams its
 * reasoning first in `delta.reasoning`; only `delta.content` is the answer.
 * A stream that ends without `data: [DONE]` failed part-way (SubQ closes the
 * connection without an error event), so it throws.
 */
async function* sseDeltas(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let end: number;
      while ((end = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end).replace(/^\r?\n\r?\n/, "");
        const data = block
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");
        if (!data) continue;
        if (data === "[DONE]") {
          finished = true;
          return;
        }
        let chunk: { choices?: Choice[]; error?: { message?: string } };
        try {
          chunk = JSON.parse(data);
        } catch {
          continue;
        }
        if (chunk.error) throw new Error(chunk.error.message ?? "Upstream error");
        const content = chunk.choices?.[0]?.delta?.content;
        if (typeof content === "string" && content) yield content;
      }
    }
    if (!finished) throw new Error("stream ended before [DONE]");
  } finally {
    reader.cancel().catch(() => {});
  }
}

async function* jsonDeltas(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const text = textOf(JSON.parse(await new Response(body).text()));
  if (text) yield text;
}

/* ── The guarded answer ─────────────────────────────────────────────────── */

type Event =
  | { type: "delta"; text: string }
  | { type: "done"; sig: string; sources: Source[] }
  | { type: "retract"; text: string }
  | { type: "error"; message: string };

/** The fixed refusal, as a complete answer. */
function* refusal(): Generator<Event> {
  yield { type: "delta", text: REFUSAL };
  yield { type: "done", sig: signAnswer(REFUSAL), sources: [] };
}

/**
 * Turns raw model text into what the visitor sees. The reply must open with
 * the [[ok]] scope tag; anything else (a decline, or a model steered off its
 * format) becomes the server's own refusal. What follows is checked as it
 * grows and withdrawn if it leaks the prompt or carries a phone number.
 */
async function* guard(chunks: AsyncGenerator<string>, sources: Source[]): AsyncGenerator<Event> {
  let head = "";
  let answer = "";
  let open = false;
  for await (const chunk of chunks) {
    let text = chunk;
    if (!open) {
      head += chunk;
      const start = head.trimStart();
      // Wait until the opening tag is complete (or clearly absent).
      if (start.length < TAG_OK.length && TAG_OK.startsWith(start.toLowerCase())) continue;
      if (!start.toLowerCase().startsWith(TAG_OK)) {
        yield* refusal();
        return;
      }
      open = true;
      text = start.slice(TAG_OK.length).replace(/^\s+/, "");
      if (!text) continue;
    }
    const next = answer + text;
    const problem = checkOutput(next);
    if (problem === "leak" || problem === "phone") {
      console.warn(`[ask] answer withdrawn: ${problem}`);
      yield { type: "retract", text: REFUSAL };
      return;
    }
    if (problem === "length") {
      const cut = next.slice(0, MAX_ANSWER).replace(/\s+\S*$/, "") + "…";
      yield { type: "delta", text: cut.slice(answer.length) };
      answer = cut;
      break;
    }
    answer = next;
    yield { type: "delta", text };
  }
  if (!open) {
    // The stream ended before any tag: treat as a decline.
    yield* refusal();
    return;
  }
  if (!answer.trim()) {
    yield { type: "error", message: "No answer came back. Try rephrasing." };
    return;
  }
  yield { type: "done", sig: signAnswer(answer), sources };
}

function ndjson(events: AsyncIterable<Event> | Iterable<Event>, onCancel?: () => void) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of events) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      } catch (error) {
        console.error("[ask] stream failed:", error instanceof Error ? error.message : error);
        controller.enqueue(encoder.encode(`${JSON.stringify({ type: "error", message: "The answer was cut short." })}\n`));
      } finally {
        controller.close();
      }
    },
    cancel: onCancel,
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}

/* ── Handler ────────────────────────────────────────────────────────────── */

export async function POST(request: Request) {
  const key = process.env.SUBQ_API_KEY;
  if (!key) return json(503, "offline");

  const ip = (request.headers.get("x-forwarded-for")?.split(",")[0] ?? request.headers.get("x-real-ip") ?? "local").trim();
  const limit = limited(ip, Date.now());
  if (limit) {
    return json(429, limit === "minute" ? "Too many questions — try again in a minute." : "That's today's limit — email Kaji instead.", {
      "Retry-After": limit === "minute" ? "60" : "3600",
    });
  }

  let parsed: ReturnType<typeof parseBody>;
  try {
    parsed = parseBody(await request.json());
  } catch {
    parsed = null;
  }
  if (!parsed) return json(400, `Ask a question of up to ${MAX_QUESTION} characters.`);
  const { question, history } = parsed;

  // Known steering attempts never reach the model.
  if (screenQuestion(question)) return ndjson(refusal());

  const base = (process.env.SUBQ_BASE_URL ?? "https://api.subq.ai/v1").replace(/\/$/, "");
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(UPSTREAM_TIMEOUT)]);
  const messages = [
    { role: "system", content: instructions },
    // Past answers go back with the scope tag they were given, so every assistant turn reads alike.
    ...history.map((t) => (t.role === "user" ? { role: "user", content: wrapVisitor(t.content) } : { role: "assistant", content: `${TAG_OK} ${t.content}` })),
    { role: "user", content: wrapVisitor(question) },
  ];

  let upstream: Response;
  try {
    // Chat Completions, not Responses: it keeps nothing server-side between requests
    // (deleted within 60 days), where Responses stores every turn until deleted.
    upstream = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({
        model: process.env.SUBQ_MODEL ?? "subq-savant-1.4",
        messages,
        // Reasoning tokens count toward max_tokens; keep it light so the answer always fits.
        reasoning_effort: "low",
        max_tokens: MAX_OUTPUT_TOKENS,
        stream: true,
      }),
      signal,
    });
  } catch (error) {
    console.error("[ask] upstream unreachable:", error instanceof Error ? error.message : error);
    return json(502, "The model is unreachable right now.");
  }
  if (!upstream.ok || !upstream.body) {
    // Log status and a short excerpt only: never the request, which carries the key.
    const detail = await upstream.text().catch(() => "");
    console.error(`[ask] upstream ${upstream.status}:`, detail.slice(0, 300));
    // A bad key, spent credit (402) or a withdrawn model: the chat is simply offline.
    if ([401, 402, 403].includes(upstream.status)) return json(503, "offline");
    return json(502, "The model couldn't answer right now.");
  }

  const body = upstream.body;
  const chunks = upstream.headers.get("content-type")?.includes("text/event-stream") ? sseDeltas(body) : jsonDeltas(body);
  // A follow-up such as "which of those…?" names nothing itself: link what the previous question was about.
  const previous = history.findLast((t) => t.role === "user")?.content;
  const sources = pickSources(question).length ? pickSources(question) : previous ? pickSources(previous) : [];
  return ndjson(guard(chunks, sources), () => void body.cancel().catch(() => {}));
}
