/**
 * Optional Gemini AI translation fallback using the Gemini Interactions REST API
 * (model: gemini-helium, store: false, structured JSON response_format).
 */

const INTERACTIONS_ENDPOINT = "https://generativelanguage.googleapis.com/v1/interactions";
const MODEL = "gemini-helium";

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    latin: { type: "string", description: "Best Classical Latin translation with macrons on long vowels." },
    citation: { type: "string", description: "Standard dictionary citation (e.g., 'rosa, rosae, f.' or 'amō, amāre, amāvī')." },
    pos: { type: "string", description: "Part of speech." },
    meanings: {
      type: "array",
      items: { type: "string" },
      description: "Concise English meanings.",
    },
    derivatives: {
      type: "array",
      items: { type: "string" },
      description: "Related English derivatives.",
    },
    example: { type: "string", description: "Short Classical Latin example sentence with macrons." },
    exampleEnglish: { type: "string", description: "Natural English translation of the example sentence." },
    usageNote: { type: "string", description: "Brief grammar or cultural note for a beginner." },
  },
  required: ["latin", "citation", "pos", "meanings"],
};

function extractTextFromInteraction(payload) {
  const steps = Array.isArray(payload?.steps) ? payload.steps : [];
  const chunks = [];
  for (const step of steps) {
    if (step?.type !== "model_output") continue;
    for (const item of step.content ?? []) {
      if (item?.type === "text" && typeof item.text === "string") {
        chunks.push(item.text);
      }
    }
  }
  return chunks.join("").trim();
}

export async function translateWithGemini(query, apiKey) {
  const cleanKey = String(apiKey ?? "").trim();
  if (!cleanKey) {
    throw new Error("Add a Gemini API key in Settings to use AI translation.");
  }

  const prompt = `Translate "${query}" into Classical Latin (with accurate macrons on long vowels). If the input is already Latin, analyze it and provide its English meanings. Keep explanations concise for a beginner.`;

  const res = await fetch(INTERACTIONS_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": cleanKey,
    },
    body: JSON.stringify({
      model: MODEL,
      store: false,
      input: prompt,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: RESPONSE_SCHEMA,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Gemini API request failed (HTTP ${res.status})${body ? `: ${body.slice(0, 140)}` : ""}`);
  }

  const payload = await res.json();
  const rawText = extractTextFromInteraction(payload);
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(rawText);
  return {
    id: `ai-${parsed.latin.toLowerCase().replace(/[^a-z]/g, "")}`,
    latin: parsed.latin,
    citation: parsed.citation || parsed.latin,
    pos: parsed.pos || "expression",
    meanings: Array.isArray(parsed.meanings) ? parsed.meanings : [String(parsed.meanings ?? "")],
    derivatives: Array.isArray(parsed.derivatives) ? parsed.derivatives : [],
    example: parsed.example || "",
    exampleEnglish: parsed.exampleEnglish || "",
    usageNote: parsed.usageNote || "",
    source: "gemini-helium",
  };
}
