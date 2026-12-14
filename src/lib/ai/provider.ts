import { SYSTEM_PROMPT } from "./prompt";
import { RECIPE_JSON_SCHEMA } from "./schema";
import type { GenerateInput, RecipeAI } from "./types";

type ProviderResult = { raw: string; model: string; tokensIn?: number; tokensOut?: number };

function timeoutMs(deadline?: number): number {
  const value = Number(process.env.AI_TIMEOUT_MS ?? 20000);
  const configured = Number.isFinite(value) && value > 0 ? value : 20000;
  if (!deadline) return configured;
  const remaining = deadline - Date.now();
  if (remaining <= 0) throw new Error("Anggaran waktu generate habis.");
  return Math.min(configured, remaining);
}

function mockRecipe(input: GenerateInput): RecipeAI {
  const nonStaple = input.ingredients.filter((item) => !item.isStaple).map((item) => item.name);
  const selectedStaples = input.ingredients.filter((item) => item.isStaple).map((item) => item.name);
  const staples = input.includeStaples ? [...selectedStaples, "garam", "minyak goreng"] : [];
  const names = Array.from(new Set([...nonStaple, ...staples]));
  if (input.includeStaples && names.length < 3) names.push("air");

  return {
    title: `Tumis ${nonStaple.slice(0, 2).join(" ") || "Bahan Pilihan"}`.slice(0, 80),
    summary: "Resep cepat dari bahan yang kamu pilih, cocok untuk masakan rumahan sehari-hari.",
    cook_time_minutes: input.preferences.max_minutes ?? 15,
    servings: 2,
    category: "Lauk Pendamping",
    difficulty: "Mudah",
    ingredients: names.slice(0, 10).map((name, index) => ({
      name,
      amount: index < nonStaple.length ? "secukupnya" : "1 sdt",
      is_staple: index >= nonStaple.length,
    })),
    steps: [
      { step: 1, instruction: `Siapkan dan potong semua bahan: ${names.slice(0, 4).join(", ")}.` },
      { step: 2, instruction: "Panaskan minyak, lalu tumis bumbu hingga harum." },
      { step: 3, instruction: "Masukkan bahan utama, aduk rata, bumbui, dan masak hingga matang." },
    ],
    cooking_tip: "Gunakan api sedang dan koreksi rasa sebelum diangkat.",
  };
}

async function callGroq(prompt: string, deadline?: number): Promise<ProviderResult> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY belum diatur");
  const model = process.env.AI_MODEL ?? "openai/gpt-oss-20b";

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "recipe", strict: true, schema: RECIPE_JSON_SCHEMA },
      },
      temperature: 0.5,
      max_tokens: Number(process.env.AI_MAX_OUTPUT_TOKENS ?? 4096),
    }),
    signal: AbortSignal.timeout(timeoutMs(deadline)),
  });

  if (!response.ok) {
    throw new Error(`Groq ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
  const json = (await response.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const raw = json.choices?.[0]?.message?.content;
  if (!raw) throw new Error("Groq tidak mengembalikan konten.");
  return {
    raw,
    model: json.model ?? model,
    tokensIn: json.usage?.prompt_tokens,
    tokensOut: json.usage?.completion_tokens,
  };
}

async function callGemini(prompt: string, deadline?: number): Promise<ProviderResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY belum diatur");
  const model = process.env.AI_FALLBACK_MODEL ?? "gemini-flash-lite-latest";

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: RECIPE_JSON_SCHEMA,
          maxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS ?? 4096),
          temperature: 0.5,
        },
      }),
      signal: AbortSignal.timeout(timeoutMs(deadline)),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
  const json = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("Gemini tidak mengembalikan konten.");
  return {
    raw,
    model,
    tokensIn: json.usageMetadata?.promptTokenCount,
    tokensOut: json.usageMetadata?.candidatesTokenCount,
  };
}

/**
 * Urutan: mock (hanya jika diminta atau tidak ada key) -> Groq -> Gemini.
 * Groq dipakai sebagai primary karena latency-nya paling cocok untuk demo.
 * Jika provider yang dikonfigurasi gagal, error diteruskan ke route agar
 * client menerima 502 AI_FAILED — bukan resep mock yang menyesatkan.
 */
export async function generateRecipeJSON(prompt: string, input: GenerateInput, deadline?: number): Promise<ProviderResult> {
  const provider = (process.env.AI_PROVIDER ?? "").toLowerCase();
  const hasGroq = Boolean(process.env.GROQ_API_KEY);
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);

  if (provider === "mock") {
    return { raw: JSON.stringify(mockRecipe(input)), model: "mock" };
  }
  if (!hasGroq && !hasGemini) {
    // Di produksi, key yang hilang harus gagal terang-terangan — bukan
    // menyajikan resep mock sambil tetap memotong kuota user.
    if (process.env.NODE_ENV === "production") {
      throw new Error("Provider AI belum dikonfigurasi (GROQ_API_KEY/GEMINI_API_KEY kosong).");
    }
    return { raw: JSON.stringify(mockRecipe(input)), model: "mock" };
  }

  if (provider === "gemini") {
    if (!hasGemini) throw new Error("GEMINI_API_KEY belum diatur");
    return await callGemini(prompt, deadline);
  }

  if (hasGroq) {
    try {
      return await callGroq(prompt, deadline);
    } catch (groqError) {
      console.error("[ai/provider] Groq gagal:", groqError);
      if (hasGemini) {
        try {
          return await callGemini(prompt, deadline);
        } catch (geminiError) {
          console.error("[ai/provider] Groq & Gemini keduanya gagal:", geminiError);
          throw new Error("Groq & Gemini gagal", { cause: geminiError });
        }
      }
      throw groqError;
    }
  }

  if (hasGemini) {
    return await callGemini(prompt, deadline);
  }

  throw new Error("Tidak ada provider AI yang dikonfigurasi.");
}
