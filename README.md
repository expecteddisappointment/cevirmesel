# Çevirmesel — Yeminli / Onaylı Tercüme Otomasyon Sistemi

Türkçe ⇄ İngilizce onaylı tercüme işini **başvurudan teslime kadar** tek sistemden yöneten web sitesi + arka plan otomasyonu.

> **Altın kural:** AI taslak hazırlar, **tercüman onaylar**. Onaylanmamış hiçbir çeviri müşteriye gitmez.
> Tercümanın (Abla) işi: kontrol et → düzelt → onayla. Geri kalan her şey otomatik.

---

## 1. Uçtan uca iş akışı

```
 MÜŞTERİ                          SİSTEM (otomatik)                         TERCÜMAN (manuel)
 ───────                          ─────────────────                         ─────────────────
 1. Belge yükler  ───────────►  2. Belge türünü tanır (Claude)
    (+ dil, aciliyet,              Kelime/sayfa sayar, OCR
     teslim şekli)                 Fiyatı hesaplar
                                   │
                                   ├── Standart iş ──► 3. Teklif otomatik gider
                                   └── Belirsiz iş ──► Teklif onay kuyruğu ──► Fiyatı onaylar/düzeltir
 4. Teklifi kabul eder
    + Stripe ile öder  ─────────►  5. Ödeme alındı → Fatura PDF otomatik
                                   6. Claude çeviri taslağı + "şüpheli terim" işaretleri
                                   │
                                   └────────────────────────────────────►  7. Yan yana editörde kontrol
                                                                              (sol: orijinal, sağ: taslak)
                                                                              Düzeltir → "Onayla"
                                   8. Onay beyanı + imza + kaşe + QR kod eklenir
                                      Final PDF üretilir
 9. E-posta ile teslim  ◄────────  Müşteri paneline yüklenir
    + doğrulama linki              Islak imzalı/posta gerekiyorsa kargo görevi açılır
10. Memnuniyet / yorum isteği ◄── (3 gün sonra otomatik)
                                   Dosyalar X gün sonra otomatik silinir (GDPR)
```

Sipariş durumları (`src/lib/workflow.ts`):
`TASLAK → TEKLIF_BEKLIYOR → TEKLIF_GONDERILDI → ODEME_BEKLIYOR → ODENDI → AI_CEVIRIYOR → KONTROLDE → ONAYLANDI → TESLIM_EDILDI → KAPANDI`
(+ `REVIZYON`, `IPTAL`, `IADE`)

---

## 2. Modüller

| # | Modül | Ne yapar | Faz |
|---|-------|----------|-----|
| 1 | **Web sitesi** | Hizmetler, fiyat tablosu, SSS, güven unsurları (üyelikler, sigorta), TR/EN dil | MVP |
| 2 | **Anlık teklif formu** | Belge yükle → saniyeler içinde fiyat. Dönüşümü en çok artıran özellik | MVP |
| 3 | **Fiyat motoru** | Belge türü / kelime / sayfa / aciliyet / ek hizmetlere göre fiyat (`src/config/pricing.ts`) | MVP |
| 4 | **Ödeme** | Stripe Checkout (kart, Apple/Google Pay), GBP + EUR + TRY | MVP |
| 5 | **Fatura** | Ödeme sonrası otomatik fatura PDF (Stripe Invoicing veya Xero/QuickBooks) | MVP |
| 6 | **AI çeviri motoru** | Claude ile taslak, terimce uygulaması, belirsiz yerleri işaretleme | MVP |
| 7 | **Kontrol editörü** | Yan yana orijinal/taslak, işaretli terimler vurgulu, tek tıkla onay | MVP |
| 8 | **Sertifikalı çıktı** | Onay beyanı, imza, kaşe, tarih, referans no, QR doğrulama kodu | MVP |
| 9 | **Müşteri paneli** | Sipariş takibi, faturalar, indirme, revizyon talebi (şifresiz "magic link" giriş) | MVP |
| 10 | **Bildirimler** | Her durum değişikliğinde e-posta (Resend/Postmark), istenirse WhatsApp | MVP |
| 11 | **Yönetim paneli** | İş kuyruğu, teslim tarihleri (SLA), gelir, bekleyen ödemeler | Faz 2 |
| 12 | **Çeviri belleği (TM)** | Onaylanmış her çeviri hafızaya girer; benzer belgede tekrar kullanılır | Faz 2 |
| 13 | **Terimce (Glossary)** | Ablanın hukuk terimleri sözlüğü — Claude her çeviride buna uyar | Faz 2 |
| 14 | **Belge şablonları** | Nüfus kayıt örneği, diploma, transkript, sabıka kaydı, tapu, vekaletname, evlilik cüzdanı için hazır düzen | Faz 2 |
| 15 | **Doğrulama sayfası** | `cevirmesel.co.uk/verify/ABC123` → çevirinin gerçekliğini teyit (kurumlar bayılır) | Faz 2 |
| 16 | **Kurumsal hesaplar** | Hukuk büroları / göçmenlik danışmanları için toplu sipariş, aylık fatura, indirim | Faz 3 |
| 17 | **Noter / Apostil iş akışı** | Ek hizmet olarak noter onayı + apostil süreci takibi | Faz 3 |
| 18 | **Raporlama** | Aylık gelir, belge türü dağılımı, ortalama teslim süresi, AI düzeltme oranı | Faz 3 |

---

## 3. Fark yaratacak profesyonel özellikler (fikirler)

- **Avukat olmanın avantajı:** Çeviriler "Solicitor tarafından onaylı" olarak pazarlanabilir — rakiplerin çoğunda yok. Web sitesinde öne çıkarılmalı.
- **QR doğrulama kodu:** Her onaylı çevirinin altında QR → doğrulama sayfası. Home Office, üniversiteler, bankalar için güven sinyali.
- **"Şüpheli terim" işaretleme:** Claude emin olmadığı terimleri (ör. "muris", "intikal", "şerh") ayrı listeler → Abla tüm metni değil önce bunları kontrol eder. Kontrol süresini ciddi kısaltır.
- **Hazır belge şablonları:** Nüfus kayıt örneği gibi tekrarlayan belgelerde aynı tablo düzeni → tutarlı, hızlı, kurumsal görünüm.
- **Aciliyet seçenekleri:** Standart (3 iş günü) / Hızlı (24 saat, +%50) / Aynı gün (+%100). Ekstra gelir kalemi.
- **Teslim formatları:** PDF (dijital imzalı), basılı + ıslak imza (Royal Mail Special Delivery), noter onaylı, apostilli.
- **Otomatik hatırlatmalar:** Teklif kabul edilmedi (24 saat), ödeme yapılmadı, teslim tarihi yaklaşıyor (Ablaya).
- **Google yorum talebi:** Teslimden 3 gün sonra otomatik. Yeni bir işletme için en değerli pazarlama.
- **Kurumsal referans programı:** Göçmenlik avukatları ve danışmanlarına yönlendirme komisyonu / indirim kodu.

---

## 4. Hukuki ve uyum kontrol listesi (İngiltere)

> İngiltere'de Türkiye'deki gibi "yeminli tercüman" statüsü yok; karşılığı **certified translation** (tercüman beyanı + imza + tarih + iletişim). Türkiye'de kullanılacak belgeler için noter/apostil gerekebilir.

- [ ] **ICO kaydı** (veri koruma ücreti, yıllık ~£40–60) — kişisel veri işleyen her işletme için zorunlu
- [ ] **UK GDPR:** Gizlilik politikası, veri saklama süresi (ör. teslimden 90 gün sonra otomatik silme), veri işleme sözleşmeleri
- [ ] **AI kullanımı şeffaflığı:** Hizmet şartlarında "taslak AI destekli, nihai çeviri tercüman tarafından kontrol ve onaylanır" ifadesi
- [ ] **Anthropic API:** Ticari API verisi model eğitiminde kullanılmaz; ek gizlilik için Zero Data Retention talep edilebilir
- [ ] **Mesleki sorumluluk sigortası** (Professional Indemnity) — çeviri işi için ayrıca kontrol edilmeli
- [ ] **CIOL veya ITI üyeliği** — "certified translator" güvenilirliği için önerilir
- [ ] Şirket kuruluşu (Ltd) + iş bankası hesabı + KDV eşiği takibi (£90k)
- [ ] Hizmet şartları: iade politikası, revizyon hakkı, sorumluluk sınırı

---

## 5. Teknik mimari (önerilen)

| Katman | Teknoloji | Neden |
|--------|-----------|-------|
| Web + panel | **Next.js** (TypeScript) | Site, müşteri paneli, yönetim paneli tek projede |
| Veritabanı + dosya + giriş | **Supabase** (Londra bölgesi) | Postgres + şifreli depolama + auth, UK'de veri |
| ORM | Prisma | Tip güvenli veri modeli (`prisma/schema.prisma`) |
| Arka plan işleri | **Inngest** veya Trigger.dev | AI çeviri, e-posta, hatırlatma, otomatik silme |
| AI | **Claude API** (`claude-opus-5-5`) | PDF/görsel okuma (OCR dahil), çeviri, belge türü tanıma |
| Ödeme + fatura | **Stripe** | Checkout, otomatik fatura, iade |
| E-posta | Resend / Postmark | İşlem e-postaları |
| PDF üretimi | React-PDF veya Puppeteer | Sertifikalı çıktı, fatura |
| Barındırma | Vercel | Kolay, ölçeklenir |

```
src/
├── app/
│   ├── (site)/            # Pazarlama sayfaları: ana sayfa, hizmetler, fiyatlar, SSS
│   ├── teklif/            # Belge yükleme + anlık teklif
│   ├── hesabim/           # Müşteri paneli
│   ├── yonetim/           # Tercüman paneli: kuyruk, editör, onay
│   ├── verify/[code]/     # Çeviri doğrulama sayfası
│   └── api/
│       ├── upload/        # Dosya yükleme
│       ├── quote/         # Fiyat hesaplama
│       └── webhooks/stripe/
├── config/
│   └── pricing.ts         # Fiyat kuralları  ✅ taslak hazır
├── lib/
│   ├── workflow.ts        # Sipariş durum makinesi  ✅ taslak hazır
│   ├── ai/translate.ts    # Claude çeviri modülü  ✅ taslak hazır
│   ├── pdf/               # Sertifikalı çıktı + fatura
│   └── email/             # E-posta şablonları
├── jobs/                  # Arka plan işleri (Inngest)
prisma/schema.prisma       # Veri modeli  ✅ taslak hazır
templates/                 # Onay beyanı ve belge şablonları  ✅ taslak hazır
```

---

## 6. Tahmini aylık işletme gideri (başlangıç)

| Kalem | Aylık |
|-------|-------|
| Vercel Pro | ~$20 |
| Supabase Pro | ~$25 |
| Inngest / Resend | $0 (ücretsiz katman yeterli başta) |
| Claude API | Kullanıma bağlı — standart 1–2 sayfalık belge başına birkaç pence ile ~£0.30 arası |
| Stripe | İşlem başına ~%1.5 + 20p (UK kartları) |
| Alan adı + Google Workspace e-posta | ~£7 |
| **Toplam sabit** | **~£50–70 / ay** + işlem başına küçük değişken maliyet |

---

## 7. Yol haritası

**Faz 1 — MVP (4–6 hafta):** Site, yükleme + anlık teklif, Stripe ödeme + fatura, Claude taslak, kontrol editörü, sertifikalı PDF, e-posta teslim.
**Faz 2 (+4 hafta):** Yönetim paneli, terimce, çeviri belleği, belge şablonları, QR doğrulama, hatırlatmalar.
**Faz 3:** Kurumsal hesaplar, noter/apostil, raporlama, WhatsApp, çoklu tercüman desteği.

---

## 8. Ablaya sorulacaklar (netleşmesi gerekenler)

1. Fiyatlandırma: sayfa başı mı, kelime başı mı, belge türüne göre sabit mi? (Taslakta üçü de destekleniyor)
2. Hangi belge türleri en sık gelecek? (Şablon önceliği)
3. Islak imzalı / posta ile teslim olacak mı?
4. Noter + apostil hizmeti verilecek mi, yoksa yalnızca certified translation mı?
5. Hangi para birimleri? (GBP, EUR, TRY)
6. Muhasebe programı kullanılacak mı? (Xero entegrasyonu)
7. Marka adı, logo, alan adı, imza ve kaşe görseli
8. Standart teslim süresi ve aciliyet ücretleri
