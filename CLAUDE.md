# CLAUDE.md — Çevirmesel projesi

Bu dosya yeni bir Claude oturumunun projeyi hemen anlaması için yazıldı. Önce bunu oku.

## Proje ne?

Kullanıcının ablası İngiltere'de yaşayan bir **avukat (solicitor)** ve Türkçe ⇄ İngilizce **onaylı tercüme (certified translation)** işi kuruyor. Bu proje o iş için bir web sitesi + arka plan otomasyon sistemi:

müşteri belge yükler → otomatik fiyat teklifi → online ödeme → otomatik fatura → **Claude tercüme taslağı hazırlar** → abla kontrol edip onaylar → sertifikalı PDF müşteriye otomatik teslim edilir.

**Temel kural:** AI yalnızca taslak hazırlar. Tercümanın onaylamadığı hiçbir tercüme müşteriye gitmez. Ablanın işi kontrol, düzeltme ve onay. Geri kalan her şey otomatik.

Ablanın asıl istekleri: süreçlerin mümkün olduğunca otomatik olması, manuel iş yükünün en aza inmesi, mobil uygulama değil web sitesi + arka plan otomasyonu.

## Kullanıcıyla çalışma şekli

- **Türkçe** konuş. Kullanıcı teknik değil, sade anlat; teknik terimleri açıkla.
- Kullanıcı görsel ve kullanıcı dostu sunumu seviyor. Plan/özet gibi şeyleri düz metin yerine okunaklı, görsel sayfa olarak göstermek iyi karşılandı.
- Siteyi ablası da görecek; ablaya gidecek içerik profesyonel olmalı.
- "Yeminli tercüman" İngiltere'de yok; karşılığı **certified translation**. Sitede ve belgelerde bu ayrım doğru yapılmalı.

## Şu anki durum (2026-11-28)

- **Aşama:** Planlama + tıklanabilir prototip. Gerçek backend henüz yok, paketler kurulmadı.
- **Canlı site (prototip):** https://expecteddisappointment.github.io/cevirmesel/
- **Depo:** https://github.com/expecteddisappointment/cevirmesel (public, GitHub hesabı: `expecteddisappointment`)
- **Pages ayarı:** `main` dalı, `/docs` klasöründen yayınlanıyor.
- Ablaya sorulacak sorular henüz cevaplanmadı (aşağıda).

## Dosya yapısı

| Yol | Ne |
|-----|----|
| `README.md` | Ana plan: iş akışı, 18 modül, fikirler, UK yasal kontrol listesi, mimari, maliyet, yol haritası, açık sorular |
| `prototip/index.html` | Tıklanabilir prototipin **kaynağı** (Claude Artifact formatı: `<html>/<head>/<body>` yok) |
| `docs/index.html` | GitHub Pages'te yayınlanan sayfa. **Elle düzenleme**, betikle üretiliyor |
| `scripts/build-pages.sh` | `prototip/index.html` → `docs/index.html` üretir |
| `prisma/schema.prisma` | Veri modeli taslağı (müşteri, sipariş, belge, teklif, ödeme, fatura, terim sözlüğü, çeviri belleği) |
| `src/config/pricing.ts` | Fiyat motoru (rakamlar örnek). Prototipteki teklif ekranı aynı kuralları kullanıyor |
| `src/lib/workflow.ts` | Sipariş durum makinesi + her durumda tetiklenen otomatik işler |
| `src/lib/ai/translate.ts` | Claude çeviri modülü (PDF/görsel okuma, yapılandırılmış çıktı, işaretli terimler) |
| `templates/certification-statement.md` | Tercümanın İngilizce onay beyanı şablonu |
| `.env.example` | Gerekli API anahtarlarının listesi. Gerçek `.env` asla commit edilmez |

## Prototipi / siteyi güncelleme

1. `prototip/index.html` dosyasını düzenle.
2. `bash scripts/build-pages.sh` çalıştır (docs/index.html yeniden üretilir).
3. Commit + push. Pages 1–2 dakikada yenilenir.

Fiyat kuralları değişirse hem `src/config/pricing.ts` hem `prototip/index.html` içindeki `PER_PAGE / PER_WORD / URG / DEL` sabitleri birlikte güncellenmeli.

Prototip beş sekmeden oluşuyor (hash ile yönlendirme): `#site` web sitesi, `#teklif` çalışan fiyat hesaplayıcı, `#hesabim` müşteri paneli, `#yonetim` tercüman kontrol ekranı, `#plan` README'nin görsel hali. Tüm veriler örnektir; marka adı "Çevirmesel" yer tutucudur.

## Planlanan teknik yapı

Next.js (TypeScript) · Supabase (Postgres + dosya + giriş, Londra bölgesi) · Prisma · Inngest (arka plan işleri) · Claude API (`claude-opus-5-5`) · Stripe (ödeme + fatura) · Resend (e-posta) · Vercel (barındırma). Tahmini sabit gider ~£50–70/ay.

## Yol haritası

1. **İlk sürüm (4–6 hafta):** site, yükleme + anlık teklif, Stripe ödeme + fatura, Claude taslağı, kontrol editörü, sertifikalı PDF, e-posta teslim
2. **Faz 2:** yönetim paneli, terim sözlüğü, çeviri belleği, belge şablonları, QR doğrulama sayfası, hatırlatmalar
3. **Faz 3:** kurumsal hesaplar, noter/apostil süreci, raporlama, WhatsApp, çoklu tercüman

## Ablaya sorulacak açık sorular

1. Fiyatlandırma: sayfa başı mı, kelime başı mı, belge türüne göre sabit mi?
2. En sık gelecek belge türleri (şablon önceliği)
3. Islak imzalı / posta ile teslim olacak mı?
4. Noter + apostil hizmeti verilecek mi?
5. Para birimleri (GBP, EUR, TRY)
6. Muhasebe programı (Xero vb.)
7. Marka adı, logo, alan adı, imza ve kaşe görseli
8. Standart teslim süresi ve aciliyet ücretleri

Cevaplar gelince bu bölümü ve README'yi güncelle.

## Kurallar

- Depo **public**: gizli anahtar, gerçek müşteri verisi veya ablanın kişisel bilgileri (gerçek imza, adres, telefon) commit edilmez.
- Git commit'leri bu depoda GitHub noreply adresiyle atılıyor (yerel `git config`); kişisel e-posta kullanma.
- Prototipteki örnek kişi ve siparişler kurgusal olmalı ve "örnek" diye işaretli kalmalı.
