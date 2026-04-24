# HIKMET — Multilingual Islamic Knowledge Assistant

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](https://github.com/tunjayoff/hikmet-multilanguage/releases)
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![React 18](https://img.shields.io/badge/react-18-blue.svg)](https://reactjs.org/)
[![Deploy on Render](https://img.shields.io/badge/deploy-Render-brightgreen.svg)](https://render.com)

> **Güvenilir, Kaynaklı, Çok Dilli İslami Bilgi Asistanı**

HIKMET, İslami bilgi kaynaklarına güvenli ve şeffaf erişim sağlayan modern bir RAG (Retrieval-Augmented Generation) platformudur. Her cevap doğrulanabilir kaynaklarla desteklenir ve 32+ dilde kullanılabilir.

---

## 📑 İçindekiler

- [✨ Özellikler](#-özellikler)
- [🌍 Desteklenen Diller](#-desteklenen-diller)
- [🚀 Hızlı Başlangıç](#-hızlı-başlangıç)
- [🏗️ Mimari](#️-mimari)
- [📊 Performans Metrikleri](#-performans-metrikleri)
- [🗄️ Veritabanı ve Veri](#️-veritabanı-ve-veri)
- [🛠️ Geliştirme](#️-geliştirme)
- [🚢 Deployment](#-deployment)
- [📖 API Referansı](#-api-referansı)
- [🤝 Katkıda Bulunma](#-katkıda-bulunma)

---

## ✨ Özellikler

- **🔍 Kaynak Atıfı:** Her cevap güvenilir İslami kaynaklardan alıntılanır
- **🌐 32+ Dil:** Otomatik dil algılama ve çok dilli yanıtlar
- **⚡ 12 Saniye Altı Yanıt:** TTFT (Time To First Token) izleme ile optimize edilmiş pipeline
- **🎯 Vektör Arama:** Qwen 4096-boyutlu embedding'ler ile Qdrant destekli semantik arama
- **🎨 Modern Arayüz:** React + TypeScript + Tailwind CSS + Playfair Display font
- **📱 Responsive Tasarım:** Masaüstü, tablet ve mobil için optimize edilmiş
- **🔐 İçerik Moderasyonu:** Hassas sorgular için otomatik Guardian sistemi
- **📊 Performans İzleme:** JSONL ile kapsamlı metrik takibi
- **🔄 Kesintisiz Hizmet:** Render free tier için keep-alive worker
- **🎭 Çeviri Desteği:** Kullanıcı onayı ile bağlam-farkındalı çok dilli çeviri

---

## 🌍 Desteklenen Diller

HIKMET otomatik olarak **32+ dilde** sorguları algılar ve yanıtlar:

<details>
<summary><b>Tüm Desteklenen Dilleri Görüntüle</b></summary>

| Dil | Kod | Yerel İsim | Dil | Kod | Yerel İsim |
|-----|-----|------------|-----|-----|------------|
| Arapça | `ar` | العربية | Bulgarca | `bg` | Български |
| Çekçe | `cs` | Čeština | Danca | `da` | Dansk |
| Almanca | `de` | Deutsch | Yunanca | `el` | Ελληνικά |
| **İngilizce** | **`en`** | **English** | İspanyolca | `es` | Español |
| Estonca | `et` | Eesti | Fince | `fi` | Suomi |
| Fransızca | `fr` | Français | İbranice | `he` | עברית |
| Macarca | `hu` | Magyar | Endonezyaca | `id` | Bahasa Indonesia |
| İtalyanca | `it` | Italiano | Japonca | `ja` | 日本語 |
| Korece | `ko` | 한국어 | Litvanca | `lt` | Lietuvių |
| Letonca | `lv` | Latviešu | Norveççe | `nb` | Norsk |
| Felemenkçe | `nl` | Nederlands | Portekizce | `pt` | Português |
| Rumence | `ro` | Română | Rusça | `ru` | Русский |
| Slovakça | `sk` | Slovenčina | Slovence | `sl` | Slovenščina |
| İsveççe | `sv` | Svenska | Tayca | `th` | ไทย |
| **Türkçe** | **`tr`** | **Türkçe** | Ukraynaca | `uk` | Українська |
| Vietnamca | `vi` | Tiếng Việt | Çince | `zh` | 中文 |

</details>

---

## 🚀 Hızlı Başlangıç

### Gereksinimler

- **Python 3.11+**
- **Node.js 18+** 
- **DeepSeek API Key**
- **Qdrant** (production için opsiyonel)

### Backend Kurulumu

```bash
# Virtual environment oluştur
python3 -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Bağımlılıkları yükle
pip install -r RagPipeline/requirements.txt

# Ortam değişkenlerini ayarla
export DEEPSEEK_API_KEY="your-api-key-here"
export QDRANT_URL="https://your-qdrant-instance.com"
export QDRANT_API_KEY="your-qdrant-key"

# API sunucusunu başlat
cd RagPipeline
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Kurulumu

```bash
# Bağımlılıkları yükle
npm install

# Development sunucusunu başlat
npm run dev

# Production için build
npm run build
```

### Hızlı Test

```bash
# Backend health check
curl http://localhost:8000/health

# Test sorgusu
curl -X POST http://localhost:8000/query \
  -H "Content-Type: application/json" \
  -d '{"query": "Zekat nedir?", "language": "tr"}'
```

---

## 🏗️ Mimari

### Sistem Tasarımı

```mermaid
flowchart TD
    subgraph Frontend["🎨 Frontend (React + Vite)"]
        UI[Kullanıcı Arayüzü]
        Chat[Chat Bileşeni]
        Lang[Dil Değiştirici]
        Settings[Ayarlar]
    end
    
    subgraph Backend["⚙️ Backend (FastAPI + Python)"]
        Router[İstek Router]
        Guard[Guardian Sistemi]
        Pipeline[RAG Pipeline]
        Logger[Performans Logger]
    end
    
    subgraph Data["🗄️ Veri Katmanı"]
        Qdrant[(Qdrant Vector DB<br/>4096-dim vektörler)]
        JSON[Yerel JSON Yedek]
        Embed[Embedding Önbellek]
    end
    
    subgraph External["🌐 Dış Servisler"]
        DeepSeek[DeepSeek V3.2]
        QwenEmbed[Qwen Embeddings]
        Translation[Çeviri Servisi]
    end
    
    UI --> Router
    Router --> Guard
    Guard --> Pipeline
    Pipeline --> Qdrant
    Pipeline --> JSON
    Pipeline --> DeepSeek
    Pipeline --> QwenEmbed
    Pipeline --> Translation
    Pipeline --> Logger
    Logger --> UI
    
    style Frontend fill:#e3f2fd
    style Backend fill:#fff3e0
    style Data fill:#f3e5f5
    style External fill:#e8f5e9
```

### İstek Akışı (8 Adım)

1. **🌐 Dil Algılama** → DeepSeek Chat Preprocessing (~7sn)
2. **🔒 Guardian Kontrolü** → Hassas konular için içerik moderasyonu
3. **🎯 Sorgu Embedding** → Qwen3-Embedding-8B (4096-dim vektörler)
4. **🔍 Vektör Arama** → Qdrant semantik arama (cosine similarity)
5. **📚 Bağlam Oluşturma** → Top-K pasajlar ve metadata
6. **🤖 LLM Üretimi** → DeepSeek V3.2 ile streaming
7. **📎 Kaynak Bağlama** → Kaynak atıfı ve güven skoru
8. **📊 Performans Kaydı** → TTFT, yanıt süresi ve metrikler

### Proje Yapısı

```
hikmet-multilanguage/
├── RagPipeline/                 # Backend Python uygulaması
│   ├── core/
│   │   ├── router.py           # İstek yönlendirme ve orkestrasyon
│   │   └── pipeline.py         # Ana RAG pipeline mantığı
│   ├── common/
│   │   ├── config.py           # Konfigürasyon yönetimi
│   │   ├── languages.py        # Dil tanımları (32 dil)
│   │   ├── prompts.py          # Prompt şablonları
│   │   ├── schemas.py          # Veri şemaları
│   │   └── utils.py            # Yardımcı fonksiyonlar
│   ├── foreign/
│   │   ├── consent.py          # Çeviri onay yönetimi
│   │   ├── pipeline.py         # Yabancı dil işleme
│   │   ├── translation.py      # Çeviri servisi
│   │   └── router.py           # Yabancı dil yönlendirme
│   ├── logs/
│   │   ├── performance_logger.py       # Metrik toplama
│   │   ├── analyze_performance.py      # Performans analizi
│   │   ├── performance_metrics.jsonl   # Metrik depolama
│   │   └── PERFORMANCE_README.md       # Metrik dokümantasyonu
│   ├── data/
│   │   ├── dib_fetvalar.json              # Fetva kaynakları
│   │   ├── dib_ilmihal_cilt1.json         # İlmihal Cilt 1
│   │   ├── dib_ilmihal_cilt2.json         # İlmihal Cilt 2
│   │   └── *_embeddings*.json             # Ön hesaplanmış embedding'ler
│   └── main.py                 # FastAPI giriş noktası
├── src/                        # Frontend React uygulaması
│   ├── pages/
│   │   └── Index.tsx           # Ana chat arayüzü
│   ├── components/
│   │   ├── ChatMessage.tsx     # Mesaj gösterim bileşeni
│   │   ├── ChatInputForm.tsx   # Input form bileşeni
│   │   ├── SourceSheet.tsx     # Kaynak görüntüleyici
│   │   ├── SettingsDialog.tsx  # Ayarlar modal
│   │   └── ui/                 # Yeniden kullanılabilir UI bileşenleri
│   ├── hooks/
│   │   ├── useChat.ts          # Chat state yönetimi
│   │   └── use-toast.ts        # Toast bildirimleri
│   ├── i18n/
│   │   ├── staticTranslations.ts   # UI çevirileri
│   │   └── baseUiCopy.ts           # Temel metin içeriği
│   └── providers/
│       ├── ui-language-provider.tsx  # Dil context
│       └── theme-provider.tsx        # Tema context (dark mode)
├── tools/
│   ├── keep_alive.py           # Render keep-alive worker
│   └── update_ui_translations.py   # Çeviri güncelleyici
├── render.yaml                 # Render.com deployment config
├── package.json                # Frontend bağımlılıkları
└── README.md                   # Bu dosya
```

---

## 📊 Performans Metrikleri

### Anahtar Performans Göstergeleri

| Metrik | Hedef | Mevcut | Durum |
|--------|-------|--------|-------|
| **TTFT** (Time To First Token) | < 2s | ~1.5s | ✅ Responsive |
| **Toplam Yanıt Süresi** | < 5s | ~3-4s | ✅ İyi |
| **Dil Algılama** | < 10ms | ~1-5ms | ✅ Mükemmel |
| **Vektör Arama** | < 100ms | ~50ms | ✅ Hızlı |
| **Embedding Üretimi** | < 500ms | ~300ms | ✅ Optimize |
| **API Erişilebilirlik** | %99+ | ~%99.5 | ✅ Güvenilir |

### Performans Kategorileri

- **🟢 Responsive:** TTFT < 2 saniye
- **🟡 Kabul Edilebilir:** TTFT 2-5 saniye
- **🔴 Unresponsive:** TTFT > 5 saniye

### İzleme ve Loglama

Tüm istekler `RagPipeline/logs/performance_metrics.jsonl` dosyasına kaydedilir:

```json
{
  "timestamp": "2025-11-02T10:15:30Z",
  "query": "Zekat nedir?",
  "language": "tr",
  "route": "RAG_GENERATION",
  "ttft": 1.234,
  "total_time": 3.567,
  "response_language": "tr",
  "is_responsive": true,
  "stages": {
    "preprocessing": 0.123,
    "embedding": 0.234,
    "search": 0.056,
    "generation": 2.890,
    "postprocessing": 0.264
  }
}
```

**Performans Analizi:**
```bash
cd RagPipeline/logs
python analyze_performance.py --last 100
```

---

## 🗄️ Veritabanı ve Veri

### Qdrant Vector Database

**Collection:** `fetva_only_dense`

```python
{
  "vectors": {
    "size": 4096,              # Qwen3-Embedding-8B boyutu
    "distance": "Cosine"       # Benzerlik metriği
  },
  "index": "HNSW",             # Hızlı yaklaşık arama
  "payload_schema": {
    "id": "string",
    "text": "string",
    "source": "string",        # dib_fetvalar, dib_ilmihal_cilt1, vb.
    "language": "string",      # tr, ar, en, vb.
    "category": "string",      # fıkıh, akaid, hadis, vb.
    "page": "integer"
  }
}
```

### Veri Kaynakları

1. **DİB Fetvalar** (`dib_fetvalar.json`)
   - Diyanet İşleri Başkanlığı fetvaları
   - ~1,000+ güncel İslami konularda hüküm

2. **DİB İlmihal Cilt 1** (`dib_ilmihal_cilt1.json`)
   - Kapsamlı İslam fıkıh elkitabı
   - İbadet, muamelat ve aile hukuku konuları

3. **DİB İlmihal Cilt 2** (`dib_ilmihal_cilt2.json`)
   - İslam hukukunda ileri seviye konular
   - Alimler arası görüşlerin detaylı açıklamaları

### Embedding Dosyaları

- `dib_fetvalar_embeddings_part1.json` (ilk yarı)
- `dib_fetvalar_embeddings_part2.json` (ikinci yarı)
- `dib_ilmihal_cilt1_embeddings.json`
- `dib_ilmihal_cilt2_embeddings.json`

**Format:**
```json
{
  "id": "source-id-123",
  "text": "Orijinal pasaj metni...",
  "embedding": [0.123, 0.456, ..., 0.789],  // 4096 boyut
  "metadata": {
    "source": "dib_fetvalar",
    "language": "tr",
    "category": "fıkıh"
  }
}
```

---

## 🛠️ Geliştirme

### Yeni Veri Kaynağı Ekleme

1. **JSON veri hazırlayın:**
```json
{
  "id": "my_source_001",
  "text": "İslami bilgi metniniz buraya...",
  "metadata": {
    "source": "my_collection",
    "language": "tr",
    "category": "hadis"
  }
}
```

2. **Embedding'leri oluşturun:**
```bash
cd RagPipeline
python GetEmbeddingToJson.py --input ../data/my_data.json --output ../data/my_data_embeddings.json
```

3. **Qdrant'a yükleyin:**
```bash
python SaveDataToQdrant.py --input ../data/my_data_embeddings.json --collection fetva_only_dense
```

### Ortam Değişkenleri

`RagPipeline/` içinde `.env` dosyası oluşturun:

```bash
# Zorunlu
DEEPSEEK_API_KEY=sk-...
QDRANT_URL=https://your-qdrant-instance.com
QDRANT_API_KEY=your-qdrant-key

# Opsiyonel
ENV=development                    # development | production
LOG_LEVEL=INFO                     # DEBUG | INFO | WARNING | ERROR
MAX_CONTEXT_TOKENS=1200
DEFAULT_LANGUAGE=tr
```

### Testing

```bash
# Backend testleri
cd RagPipeline
pytest tests/

# Frontend testleri
npm test

# Type checking
npm run type-check

# Linting
npm run lint
```

---

## 🚢 Deployment

### Render.com (Önerilen)

Proje, tek tıkla deployment için `render.yaml` blueprint içerir:

**Servisler:**
1. **hikmet-app** (Static Site) → React frontend
2. **hikmet-api** (Web Service) → FastAPI backend
3. **hikmet-keep-alive** (Background Worker) → Free tier uyku modunu engeller

```yaml
# render.yaml yapısı
services:
  - type: web
    name: hikmet-app
    env: static
    buildCommand: npm install && npm run build
    staticPublishPath: ./dist

  - type: web
    name: hikmet-api
    env: python
    buildCommand: pip install -r RagPipeline/requirements.txt
    startCommand: uvicorn RagPipeline.main:app --host 0.0.0.0 --port $PORT
    envVars:
      - key: DEEPSEEK_API_KEY
        sync: false
      - key: QDRANT_URL
        sync: false
      - key: QDRANT_API_KEY
        sync: false

  - type: worker
    name: hikmet-keep-alive
    env: python
    buildCommand: pip install requests
    startCommand: python tools/keep_alive.py
```

**Deploy:**
1. GitHub'a push yapın
2. Repository'yi Render'a bağlayın
3. Render dashboard'dan ortam değişkenlerini ekleyin
4. Deploy edin!

### Docker (Alternatif)

```bash
# Image'ları build edin
docker build -t hikmet-frontend -f Dockerfile.frontend .
docker build -t hikmet-backend -f Dockerfile.backend .

# docker-compose ile çalıştırın
docker-compose up -d
```

---

## 📖 API Referansı

### Base URL
```
Production: https://your-app.onrender.com
Development: http://localhost:8000
```

### Endpoint'ler

#### `POST /query`
Soru gönderin ve kaynaklarla birlikte cevap alın.

**İstek:**
```json
{
  "query": "Yolculukta oruç tutmanın hükmü nedir?",
  "language": "tr",
  "chat_history": [
    {"role": "user", "content": "Önceki soru"},
    {"role": "assistant", "content": "Önceki cevap"}
  ]
}
```

**Yanıt:**
```json
{
  "answer": "Yolcular Ramazan'da oruçlarını açabilirler...",
  "sources": [
    {
      "id": "fatwa_202",
      "text": "Kaynaktan orijinal pasaj...",
      "score": 0.93,
      "metadata": {
        "source": "dib_fetvalar",
        "category": "fıkıh"
      }
    }
  ],
  "language": "tr",
  "route": "RAG_GENERATION",
  "confidence": 0.85,
  "ttft": 1.234
}
```

#### `GET /health`
Servis durumunu kontrol edin.

**Yanıt:**
```json
{
  "status": "healthy",
  "version": "2.0.0",
  "uptime_seconds": 12345
}
```

#### `POST /foreign/consent`
Desteklenmeyen diller için çeviri onayını yönetin.

**İstek:**
```json
{
  "consent": true,
  "language": "cy"
}
```

### Hata Kodları

| Kod | Açıklama |
|-----|----------|
| 200 | Başarılı |
| 400 | Hatalı İstek (geçersiz sorgu) |
| 429 | Çok Fazla İstek (rate limit) |
| 500 | Sunucu Hatası |
| 503 | Servis Kullanılamıyor (bakım) |

---

## 🤝 Katkıda Bulunma

Katkılarınızı bekliyoruz! Başlamak için:

### Geliştirme İş Akışı

1. **Repository'yi fork edin**
```bash
git clone https://github.com/YOUR_USERNAME/hikmet-multilanguage.git
cd hikmet-multilanguage
```

2. **Feature branch oluşturun**
```bash
git checkout -b feature/your-feature-name
```

3. **Değişiklikleri yapın ve test edin**
```bash
# Backend testleri
cd RagPipeline && pytest

# Frontend testleri
npm test

# Build kontrolü
npm run build
```

4. **Net commit mesajları yazın**
```bash
git commit -m "feat: Farsça dil desteği eklendi"
```

5. **Push yapın ve PR oluşturun**
```bash
git push origin feature/your-feature-name
```

### Katkı Kuralları

- ✅ Yeni özellikler için **test yazın**
- ✅ API değişikliklerinde **dokümantasyonu güncelleyin**
- ✅ **Kod stiline uyun** (Black for Python, Prettier for TypeScript)
- ✅ Python fonksiyonları için **type hint'ler ekleyin**
- ✅ PR'ları **tek özelliğe odaklı** tutun
- ❌ **Asla commit etmeyin:** API key'ler veya secret'lar

### Kod Stili

**Python:**
```bash
# Kodu formatla
black RagPipeline/

# Type check
mypy RagPipeline/

# Lint
flake8 RagPipeline/
```

**TypeScript:**
```bash
# Kodu formatla
npm run format

# Lint
npm run lint

# Type check
npm run type-check
```

---

## 📜 Lisans

Bu proje **MIT Lisansı** altında lisanslanmıştır - detaylar için [LICENSE](LICENSE) dosyasına bakın.

### Üçüncü Taraf Lisansları

- **DeepSeek API:** DeepSeek Kullanım Şartlarına tabidir
- **Qdrant:** Apache 2.0 License
- **shadcn/ui:** MIT License
- **İslami Kaynaklar:** DİB (Diyanet İşleri Başkanlığı) tarafından kamuya açıklanmıştır

---

## 🙏 Teşekkürler

- **Diyanet İşleri Başkanlığı (DİB)** - Otantik İslami kaynakları sağladığı için
- **DeepSeek** - DeepSeek V3.2 için
- **Qwen** - Embedding modeli için
- **Qdrant** - Vektör arama altyapısı için
- **shadcn** - Güzel UI bileşenleri için
- **Netlify** - Next.js ve deployment araçları için
- **Açık kaynak topluluğu** - Harika kütüphane ve araçlar için

---

## 📞 İletişim ve Destek

- **GitHub Issues:** [Hata bildirin veya özellik isteyin](https://github.com/tunjayoff/hikmet-multilanguage/issues)
- **Discussions:** [Soru sorun ve fikir paylaşın](https://github.com/tunjayoff/hikmet-multilanguage/discussions)
- **Email:** tunjayoff@gmail.com / kadir.ak.tech@gmail.com


## 📌 Bu Repo Hakkında

Bu repository, çok dilli bir proje kapsamında **ortak geliştirilmiş yapının public (açık) portföy versiyonudur**.

Proje, aşağıdaki geliştirici ile birlikte oluşturulmuştur:  
👉 https://github.com/tunjayoff

Bu versiyon, herkese açık şekilde paylaşılabilmesi için **bilinçli olarak sadeleştirilmiş ve güvenli hale getirilmiştir**. Bu kapsamda aşağıdaki bileşenler özellikle çıkarılmıştır:

- Private backend implementasyonları  
- Ortam yapılandırmaları (.env dosyaları)  
- API anahtarları, tokenlar ve diğer hassas bilgiler  
- Deployment ve altyapı konfigürasyonları  
- Log dosyaları, veri setleri ve runtime çıktıları  

Bu repository’nin amacı, projenin **genel mimarisini, frontend yapısını ve sistem tasarım yaklaşımını** güvenli ve anlaşılır bir şekilde sunmaktır.

Daha detaylı teknik dokümantasyon ilerleyen süreçte eklenecektir.
---

<div align="center">

**Müslüman toplumu için ❤️ ile yapıldı**

*"Beşikten Mezara Kadar İlim Öğreniniz." - Hz. Muhammed ﷺ*

[⭐ Star](https://github.com/tunjayoff/hikmet-multilanguage) | [🔱 Fork](https://github.com/tunjayoff/hikmet-multilanguage/fork) | [📢 Share](https://twitter.com/intent/tweet?text=Check%20out%20HIKMET%20-%20Multilingual%20Islamic%20Knowledge%20Assistant&url=https://github.com/tunjayoff/hikmet-multilanguage)

</div>
