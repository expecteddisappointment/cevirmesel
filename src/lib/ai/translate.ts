/**
 * Claude çeviri modülü.
 * - PDF/görseli doğrudan Claude'a verir (taranmış belgeler dahil, ayrı OCR gerekmez)
 * - Terimceyi uygular
 * - Emin olmadığı terimleri "flaggedTerms" olarak döndürür → tercüman önce bunlara bakar
 *
 * ÇIKTI TASLAKTIR. Tercüman onayı olmadan asla müşteriye gönderilmez.
 */
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic(); // ANTHROPIC_API_KEY ortam değişkeninden okunur

export interface GlossaryEntry { source: string; target: string; note?: string }

export interface TranslationDraft {
  docType: string;
  docTypeConfidence: number;
  pageCount: number;
  wordCount: number;
  translation: string; // Markdown — tablolar korunur
  flaggedTerms: { term: string; suggestion: string; reason: string }[];
}

const SYSTEM_PROMPT = `You are drafting a certified legal translation between Turkish and English for a UK-based solicitor and certified translator, who will review and approve every draft before it reaches a client. Your draft is a starting point for that review.

Translation standard:
- Translate completely and faithfully. Do not summarise, omit, or "improve" the source. Reproduce every stamp, seal, signature line, handwritten note and marginal annotation as a bracketed description, e.g. [Stamp: Republic of Turkey, Ministry of Interior], [Signature], [Illegible].
- Keep the source layout: tables stay tables, numbered fields stay numbered.
- Names of people and places are transliterated exactly as written in the source (keep Turkish characters: Ş, Ğ, İ, Ç, Ö, Ü). Dates use DD/MM/YYYY as in the source. ID numbers are copied digit for digit.
- Use British English legal terminology. Where a Turkish legal concept has no direct UK equivalent, give the closest functional equivalent and keep the Turkish term in brackets the first time, e.g. "Civil Registry Record (Nüfus Kayıt Örneği)".
- Apply the glossary exactly when a glossary term appears.

Flag for the reviewer every place where you were not certain: ambiguous legal terms, illegible text, abbreviations you had to interpret, and terms where more than one rendering is defensible. The reviewer reads the flags first, so a missed flag costs more than an extra one.`;

const OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["docType", "docTypeConfidence", "pageCount", "wordCount", "translation", "flaggedTerms"],
  properties: {
    docType: {
      type: "string",
      enum: [
        "NUFUS_KAYIT_ORNEGI", "DOGUM_BELGESI", "EVLILIK_CUZDANI", "BOSANMA_KARARI",
        "DIPLOMA", "TRANSKRIPT", "SABIKA_KAYDI", "EHLIYET", "TAPU", "VEKALETNAME",
        "MAHKEME_KARARI", "SOZLESME", "BANKA_DOKUMU", "SAGLIK_RAPORU", "DIGER",
      ],
    },
    docTypeConfidence: { type: "number", description: "0 to 1" },
    pageCount: { type: "integer" },
    wordCount: { type: "integer", description: "Word count of the SOURCE document" },
    translation: { type: "string", description: "Full translation in Markdown" },
    flaggedTerms: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["term", "suggestion", "reason"],
        properties: {
          term: { type: "string" },
          suggestion: { type: "string" },
          reason: { type: "string" },
        },
      },
    },
  },
} as const;

export async function draftTranslation(params: {
  fileBase64: string;
  mimeType: "application/pdf" | "image/jpeg" | "image/png";
  sourceLang: "tr" | "en";
  targetLang: "tr" | "en";
  purpose?: string; // "UK Home Office visa application" vb.
  glossary?: GlossaryEntry[];
}): Promise<TranslationDraft> {
  const fileBlock =
    params.mimeType === "application/pdf"
      ? { type: "document" as const, source: { type: "base64" as const, media_type: params.mimeType, data: params.fileBase64 } }
      : { type: "image" as const, source: { type: "base64" as const, media_type: params.mimeType, data: params.fileBase64 } };

  const glossaryText = params.glossary?.length
    ? params.glossary.map((g) => `- ${g.source} → ${g.target}${g.note ? ` (${g.note})` : ""}`).join("\n")
    : "(none)";

  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // Nadir bir güvenlik reddinde istek otomatik yedek modelde tekrar çalışır
    output_config: {
      effort: "high",
      format: { type: "json_schema", schema: OUTPUT_SCHEMA },
    },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          fileBlock,
          {
            type: "text",
            text: `Translate this document from ${params.sourceLang.toUpperCase()} to ${params.targetLang.toUpperCase()}.
Purpose of the translation: ${params.purpose ?? "not specified"}

Glossary:
${glossaryText}`,
          },
        ],
      },
    ],
  });

  const message = await stream.finalMessage();

  if (message.stop_reason === "refusal") {
    throw new Error("Claude bu belgeyi çevirmedi — sipariş manuel çeviriye aktarılmalı.");
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("Çıktı sınırına ulaşıldı — belge sayfa sayfa bölünerek tekrar denenmeli.");
  }

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new Error("Claude yanıtında metin yok.");
  return JSON.parse(textBlock.text) as TranslationDraft;
}
