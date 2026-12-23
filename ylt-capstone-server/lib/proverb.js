// Proverb generation with Gemini: tries several models, validates the output,
// and falls back to a canned proverb so the client always gets a message.

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

// Tried in order. If all fail, we ask the API which models exist and try those.
const PREFERRED_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
  "gemini-flash-latest",
];

export const MAX_INPUT_CHARS = 500;
const MAX_DISCOVERED_ATTEMPTS = 3;
const REQUEST_TIMEOUT_MS = 8000;
// Stop trying new models after this, so we answer before the client's 30s timeout.
const TOTAL_BUDGET_MS = 22000;

const FALLBACK_PROVERBS = [
  "A wandering mind finds unseen paths; the journey within reveals the way forward.",
  "Even the quietest thought leaves footprints; follow them and see where they lead.",
  "The river does not hurry, yet it reaches the sea; let your curiosity flow the same way.",
  "What seems unrelated today may be the bridge you cross tomorrow; keep gathering stones.",
];

const buildPrompt = (insight) =>
  `You are a wise wizard, capable of distilling any input, no matter how nonsensical, into a two-sentence proverb. The first sentence should directly address the provided insight, and the second should offer a related, yet distinct, consideration for the inquirer. Your output must *exclusively* be a proverb, and nothing else. Respond to the following input with a proverb: ${insight}`;

export const randomFallback = () =>
  FALLBACK_PROVERBS[Math.floor(Math.random() * FALLBACK_PROVERBS.length)];

const fetchWithTimeout = (url, init) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

// Returns cleaned proverb text, or null if the model gave nothing usable.
function extractProverb(data) {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;
  const text = parts
    .filter((p) => typeof p.text === "string" && !p.thought)
    .map((p) => p.text)
    .join("")
    .trim()
    .replace(/^["“']+|["”']+$/g, "")
    .trim();
  if (!text || text.length < 10 || text.length > 600) return null;
  return text;
}

async function tryModel(model, prompt, apiKey) {
  try {
    const res = await fetchWithTimeout(
      `${GEMINI_BASE}/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.9, maxOutputTokens: 1024 },
        }),
      }
    );
    if (!res.ok) {
      console.warn(`[${model}] HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      return null;
    }
    const proverb = extractProverb(await res.json());
    if (!proverb) console.warn(`[${model}] returned no usable text`);
    return proverb;
  } catch (err) {
    console.warn(`[${model}] request failed: ${err.message}`);
    return null;
  }
}

// Ask the API which text-generation models this key can use right now.
async function discoverModels(apiKey, exclude) {
  try {
    const res = await fetchWithTimeout(`${GEMINI_BASE}/models?pageSize=200`, {
      headers: { "x-goog-api-key": apiKey },
    });
    if (!res.ok) return [];
    const { models = [] } = await res.json();
    return models
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""))
      .filter((name) => name.includes("gemini") && name.includes("flash"))
      .filter((name) => !/(tts|image|audio|live|embedding|vision)/.test(name))
      .filter((name) => !exclude.includes(name))
      // Stable models before previews/experimental ones.
      .sort((a, b) => /preview|exp/.test(a) - /preview|exp/.test(b));
  } catch {
    return [];
  }
}

// Resolves to { proverb, model } or null if every model failed.
export async function generateProverb(insight, apiKey) {
  const prompt = buildPrompt(insight);
  const deadline = Date.now() + TOTAL_BUDGET_MS;

  for (const model of PREFERRED_MODELS) {
    if (Date.now() > deadline) return null;
    const proverb = await tryModel(model, prompt, apiKey);
    if (proverb) return { proverb, model };
  }

  const discovered = await discoverModels(apiKey, PREFERRED_MODELS);
  for (const model of discovered.slice(0, MAX_DISCOVERED_ATTEMPTS)) {
    if (Date.now() > deadline) return null;
    const proverb = await tryModel(model, prompt, apiKey);
    if (proverb) return { proverb, model };
  }

  return null;
}
