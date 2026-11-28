/**
 * Fiyat motoru — tüm fiyatlar penny (GBP × 100) cinsinden.
 * RAKAMLAR ÖRNEKTİR: Abla piyasa araştırmasından sonra güncelleyecek.
 */

export type Urgency = "STANDART" | "HIZLI" | "AYNI_GUN";
export type Delivery = "DIJITAL" | "POSTA" | "NOTER" | "APOSTIL";

/** Standart belgeler: sayfa başı sabit fiyat (en yaygın model) */
export const FIXED_PRICE_PER_PAGE: Record<string, number> = {
  NUFUS_KAYIT_ORNEGI: 3500,
  DOGUM_BELGESI: 3500,
  EVLILIK_CUZDANI: 3500,
  SABIKA_KAYDI: 3500,
  EHLIYET: 3000,
  DIPLOMA: 3500,
  TRANSKRIPT: 4000,
  BANKA_DOKUMU: 4000,
};

/** Serbest metinli belgeler (sözleşme, mahkeme kararı...): kelime başı */
export const PER_WORD = 12; // £0.12 / kelime
export const MINIMUM_ORDER = 3000; // £30 minimum

export const URGENCY_MULTIPLIER: Record<Urgency, number> = {
  STANDART: 1,
  HIZLI: 1.5,
  AYNI_GUN: 2,
};

export const DELIVERY_FEE: Record<Delivery, number> = {
  DIJITAL: 0,
  POSTA: 800, // Royal Mail Special Delivery
  NOTER: 7500, // Noter ücreti + işlem
  APOSTIL: 12000, // FCDO apostil + işlem
};

/** Bu belge türleri veya düşük AI güveni → teklif tercüman onayına düşer */
export const MANUAL_REVIEW_TYPES = ["MAHKEME_KARARI", "SOZLESME", "DIGER"];
export const MIN_AUTO_CONFIDENCE = 0.85;

export interface QuoteInput {
  documents: {
    docType: string;
    pageCount: number;
    wordCount: number;
    docTypeConfidence: number;
  }[];
  urgency: Urgency;
  delivery: Delivery;
  corporateDiscountPct?: number;
}

export interface QuoteResult {
  lineItems: { label: string; amount: number }[];
  total: number;
  needsManualReview: boolean;
}

export function calculateQuote(input: QuoteInput): QuoteResult {
  const lineItems: { label: string; amount: number }[] = [];
  let needsManualReview = false;

  for (const doc of input.documents) {
    const perPage = FIXED_PRICE_PER_PAGE[doc.docType];
    const amount = perPage
      ? perPage * Math.max(1, doc.pageCount)
      : doc.wordCount * PER_WORD;
    lineItems.push({ label: `${doc.docType} (${perPage ? `${doc.pageCount} sayfa` : `${doc.wordCount} kelime`})`, amount });

    if (MANUAL_REVIEW_TYPES.includes(doc.docType) || doc.docTypeConfidence < MIN_AUTO_CONFIDENCE) {
      needsManualReview = true;
    }
  }

  let subtotal = lineItems.reduce((s, l) => s + l.amount, 0);
  subtotal = Math.max(subtotal, MINIMUM_ORDER);

  const multiplier = URGENCY_MULTIPLIER[input.urgency];
  if (multiplier > 1) {
    const extra = Math.round(subtotal * (multiplier - 1));
    lineItems.push({ label: `Aciliyet (${input.urgency})`, amount: extra });
    subtotal += extra;
  }

  const deliveryFee = DELIVERY_FEE[input.delivery];
  if (deliveryFee) {
    lineItems.push({ label: `Teslim: ${input.delivery}`, amount: deliveryFee });
    subtotal += deliveryFee;
  }

  if (input.corporateDiscountPct) {
    const discount = -Math.round(subtotal * (input.corporateDiscountPct / 100));
    lineItems.push({ label: `Kurumsal indirim (%${input.corporateDiscountPct})`, amount: discount });
    subtotal += discount;
  }

  return { lineItems, total: subtotal, needsManualReview };
}
