/**
 * Sipariş durum makinesi.
 * Her geçiş: (1) izinli mi kontrol edilir, (2) OrderEvent'e yazılır,
 * (3) ilgili otomatik iş tetiklenir (e-posta, AI çeviri, PDF...).
 */

export type OrderStatus =
  | "TASLAK" | "TEKLIF_BEKLIYOR" | "TEKLIF_GONDERILDI" | "ODEME_BEKLIYOR"
  | "ODENDI" | "AI_CEVIRIYOR" | "KONTROLDE" | "REVIZYON" | "ONAYLANDI"
  | "TESLIM_EDILDI" | "KAPANDI" | "IPTAL" | "IADE";

export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  TASLAK:            ["TEKLIF_BEKLIYOR", "TEKLIF_GONDERILDI", "IPTAL"],
  TEKLIF_BEKLIYOR:   ["TEKLIF_GONDERILDI", "IPTAL"],
  TEKLIF_GONDERILDI: ["ODEME_BEKLIYOR", "IPTAL"],
  ODEME_BEKLIYOR:    ["ODENDI", "IPTAL"],
  ODENDI:            ["AI_CEVIRIYOR", "IADE"],
  AI_CEVIRIYOR:      ["KONTROLDE"],
  KONTROLDE:         ["ONAYLANDI", "AI_CEVIRIYOR"], // yeniden taslak istenebilir
  REVIZYON:          ["KONTROLDE"],
  ONAYLANDI:         ["TESLIM_EDILDI"],
  TESLIM_EDILDI:     ["KAPANDI", "REVIZYON"],
  KAPANDI:           [],
  IPTAL:             [],
  IADE:              [],
};

/** Her duruma girildiğinde arka planda çalışacak otomatik işler */
export const ON_ENTER: Partial<Record<OrderStatus, string[]>> = {
  TEKLIF_BEKLIYOR:   ["notify.translator.quoteReview"],
  TEKLIF_GONDERILDI: ["email.customer.quote", "schedule.reminder.quote24h"],
  ODENDI:            ["invoice.generate", "email.customer.paymentReceived", "job.aiTranslate"],
  KONTROLDE:         ["notify.translator.reviewReady"],
  ONAYLANDI:         ["pdf.generateCertified", "job.deliver"],
  TESLIM_EDILDI:     ["email.customer.delivered", "schedule.reviewRequest3d", "schedule.purge90d"],
  IADE:              ["stripe.refund", "email.customer.refunded"],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Geçersiz durum geçişi: ${from} → ${to}`);
  }
}
