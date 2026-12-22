# CROWD AI — Toshkent

**TRIPLE CCC** | Jamoat xavfsizligi – 2026

CROWD AI gavjum jamoat joylaridagi odamlar soni va zichligini anonim hisoblash, operator monitoringi va tahliliy hisobotlar uchun yaratilgan veb-platforma.

- [Ochiq MVP / Live demo](https://crowd-ai-toshkent.tilli-resfir-5384.chatgpt.site/)
- [Rasm va video tahlili](https://crowd-ai-toshkent.tilli-resfir-5384.chatgpt.site/#vision)
- Jamoa: Shamsiyev Shaxzod, Abtixonov Umarxon.

## MVP v17

- YOLOX-s tana detektori va YuNet yuz detektorini birlashtiruvchi odam sanash (brauzerda, ONNX Runtime Web).
- Rasm, video, ruxsat berilgan kamera manbasi; video kadrlari bo‘yicha son va vaqt qatori, CSV va JSON.
- Operator paneli, tashkilot kabinetlari, a'zolik rollari, tarif va obuna arizalari, SQL hisobotlar.
- TypeScript API, Cloudflare Workers va D1 SQL migratsiyasi.
- Tasvirlar lokal tahlil qilinadi, yuzni identifikatsiya qilish ishlatilmaydi.

Demo statistika va trendlar xavfsizlik bo‘yicha tasdiqlangan me'yor emas. Jonli davlat CCTV integratsiyasi va OpenAI API faoliyati alohida konfiguratsiya hamda sinov talab qiladi. Video natijasi noyob tashrifchilar soni emas.

## Manba kodini ishga tushirish

Node.js 22.13+ va npm talab qilinadi.

```bash
npm ci
npm run dev
npm run build
```

Vercel Preview Next.js’ni Node.js muhitida ishga tushiradi. Supabase’dagi yangi PostgreSQL bazasiga [migratsiyani](supabase/migrations/20261222000000_crowd.sql) qo‘llang. U ilova jadvallarini `crowd` sxemasida yaratadi. Vercel Preview muhitida yoki lokal `.env.local` faylida quyidagi qiymatlar ishlatiladi.

| O‘zgaruvchi | Vazifasi |
|---|---|
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Supabase Auth loyihasi va publishable kalit. |
| `POSTGRES_URL` yoki `DATABASE_URL` | PostgreSQL ulanish manzili. Vercel uchun Supabase transaction pooler manzilidan foydalaning. |
| `ADMIN_EMAIL` | Preview admini sifatida kiradigan tasdiqlangan email. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Server yordamchisi uchun ixtiyoriy kalit va model. |

Supabase Auth’da **Confirm sign up** va **Magic link / OTP** email shablonlariga `{{ .Token }}` qo‘ying. Kabinet email orqali yuborilgan kodni qabul qiladi. Preview uchun admin va operator akkauntlaridan foydalaning. `npm test` test ma’lumotlari bilan PostgreSQL API shartnomalarini tekshiradi. Mavjud D1 yozuvlarini import qilish va eski foydalanuvchi identifikatorlarini Supabase akkauntlariga bog‘lash alohida migratsiya talab qiladi.

## Tuzilishi

- `app/`: interfeys va API
- `public/`: JS, CSS, AI hisoblash va sintetik demo media
- `drizzle/`: SQL sxemasi
- `worker/`: server kirish nuqtasi
- `tests/`: backend sinovlari

## Texnik tarix va manbalar

Quyida avvalgi versiyalar va model manbalari saqlangan (v17 yuqoridagi tavsifga mos).

# CROWD AI — Chilonzor pilot MVP

Static browser application with separate labelled crowd scenario, three fictional zones, an illustrative 10-second linear trend, operator alerts and CSV export; a real computer vision module for image/video/webcam in the browser. A synthetic AI-generated station image is bundled as a sample. No claims are made about any real Chilonzor station floor plan, CCTV stream, or observed local crowd density.

Image vision defaults to Megvii YOLOX-s (Apache-2.0) via ONNX Runtime Web (MIT) from publicly hosted pretrained weights, with 640px letterboxing, suppression of duplicate boxes, and four overlapping small-object crops. Video and a fallback mode use the TensorFlow.js COCO-SSD lite_mobilenet_v2 pre-trained model from a pinned CDN, with full-frame detection plus overlapping tiled image inference and overlap suppression. User-provided media is analyzed in local browser memory, not uploaded. It counts visible detected people, not distinct individuals. Camera use requires operator permission and HTTPS. Camera/video frames are not persisted. Estimated density uses a manually supplied measured area; configurable thresholds are illustrative, not safety norms. Video trend is an unvalidated linear extrapolation of recent visible counts. CDN connectivity and device performance are required.

## Sources 
- National Statistics Committee, October 27, 2026: https://stat.uz/en/press-center/news-of-committee/70742-9-ojda-metropolitenda-225-7-mln-nafar-j-lovchi-tashildi-4
- SIAT metro ridership: https://siat.stat.uz/data/3276/?lang=uz
- Kun.uz September 22, 2026: https://kun.uz/news/2026/09/22/toshkent-metrosi-bir-haftada-ikkinchi-bor-rekord-yangiladi
- COCO-SSD: https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd

## Run
Serve dist/ on a HTTPS static host, or run a local server for image analysis. 

- YOLOX-s: https://github.com/Megvii-BaseDetection/YOLOX (Apache-2.0); browser-ready model weights https://huggingface.co/skillsafe-ai/yolox-s.
- ONNX Runtime Web: https://onnxruntime.ai/docs/tutorials/web/ (MIT).

## v15 — visible-face counting
Default local detector: YuNet 2023mar, OpenCV Zoo, MIT model weight mirror pinned to commit cae5105442f526e640c80d47b86e1e492e9dd08a; ONNX Runtime Web 1.20.1 WASM. https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet and https://huggingface.co/pollen-robotics/face_detection_yunet_2023mar. Model license does not by itself establish all training-data rights; verify rights before commercial rollout. Full frame and overlapping crops for still images; one full frame for live video. No face identities, embeddings, recognition, or biometric database; partially hidden or turned faces may be missed. YOLOX-s / COCO-SSD remain optional body-only modes.

Ultralytics (https://github.com/ultralytics/ultralytics) is useful for future custom face/head detection training and ONNX export, not a drop-in face-counting replacement for default COCO person weights. AGPL-3.0 or Enterprise license: https://www.ultralytics.com/enterprise. Evaluate training data rights separately.

Monitoring can use the browser webcam or a user-authorized HTTPS video/HLS source with CORS. No server-side RTSP, credentials or automatic access to third-party CCTV. Camera stream is never persisted; only user-confirmed aggregate reports are written.

OpenAI server API remains behind registered admin/approved subscription permissions and daily quota; set OPENAI_API_KEY as a hosted secret, not in code. Conversation uses only bounded recent turns and authorized aggregate SQL; source count and remaining quota displayed.
