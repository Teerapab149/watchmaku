# System Analysis & Design Specification (SDD)
## โปรเจกต์: Smart Movie & Anime Randomizer + Personalized Discovery Platform

| รายละเอียดเอกสาร | ข้อมูล |
| :--- | :--- |
| **Document Version** | `v1.0 (Draft for Stakeholder Review)` |
| **Prepared By** | Senior Systems Analyst (SA) |
| **Prepared For** | Project Owner / Stakeholder |
| **Date** | 2026-12-27 |
| **Status** | รอ Stakeholder รีวิวและตัดสินใจในหัวข้อ Open Decisions |

---

## 1. Executive Summary & Project Vision

### 1.1 ปัญหาที่ต้องการแก้ (Problem Statement)
ผู้ชมหนัง ซีรีส์ และอนิเมะในปัจจุบันเผชิญกับ **Decision Fatigue** — ใช้เวลาเลื่อนหาเรื่องดูนานกว่าเวลาดูจริง เพราะ:
1. คอนเทนต์กระจายอยู่หลายแพลตฟอร์ม (Netflix, Disney+, Prime, Max, Crunchyroll, Bilibili, iQIYI, YouTube)
2. เว็บสุ่มหนังที่มีอยู่ในตลาดมัก "สุ่มมั่ว" ไม่รู้จักรสนิยมของผู้ใช้ และไม่รู้ว่าเรื่องที่สุ่มได้มีให้ดูในแอปที่ผู้ใช้สมัครไว้หรือไม่
3. เว็บข้อมูลฝั่งตะวันตก (เช่น JustWatch/TMDB) แยกโลกหนังออกจากโลกอนิเมะ และข้อมูลสตรีมมิ่งอนิเมะในไทยยังไม่ครบถ้วน

### 1.2 เป้าหมายของระบบ (Product Vision)
สร้างเว็บแอปพลิเคชันศูนย์กลางที่รวม **คลังหนัง ซีรีส์ และอนิเมะทั้งโลก พร้อมแหล่งรับชมที่อัปเดตสม่ำเสมอ** โดยมีหัวใจคือ **ระบบสุ่มอัจฉริยะ (Smart Randomizer)** ที่เรียนรู้รสนิยมผู้ใช้ตั้งแต่ Onboarding และจากพฤติกรรมการใช้งานจริงแบบ YouTube พร้อมดู Trailer ในเว็บได้ทันที

### 1.3 ขอบเขตงาน (Scope)
- **In-Scope:**
  - คลังข้อมูลหนัง ซีรีส์ และอนิเมะ (Metadata, โปสเตอร์, เรื่องย่อ, คะแนน, Trailer, แหล่งรับชมแยกตามประเทศ)
  - ระบบบัญชีผู้ใช้ (Auth + Guest Mode ก่อนสมัคร) และ Onboarding 30 วินาที
  - ระบบสุ่ม 2 รูปแบบหลัก: **For You Spin (สุ่มตรงใจ)** และ **Filtered Spin (สุ่มจำกัดเงื่อนไข)**
  - ระบบ Interactive Feedback แบบ YouTube (Favorite, Like, Watchlist, Watched, Not Interested, Trailer Engagement)
  - ระบบ Recommendation หน้าแรกแบบ Netflix (Personalized Rows)
  - ระบบอัปเดตข้อมูลสตรีมมิ่งอัตโนมัติ (Daily Sync) + ระบบแจ้งแหล่งดูโดยชุมชนสำหรับตลาดไทย
- **Out-of-Scope:**
  - ไม่โฮสต์หรือสตรีมไฟล์หนัง/อนิเมะเอง (ลิงก์ออกไปยังแพลตฟอร์มถูกลิขสิทธิ์เท่านั้น)
  - ไม่ทำระบบซื้อ-ขายตั๋วหนังหรือจัดการบิล Subscription แทนแพลตฟอร์มอื่น

---

## 2. Requirements Matrix (FR & NFR)

### 2.1 Functional Requirements (ความต้องการเชิงฟังก์ชัน)

| ID | หมวดหมู่ | รายละเอียดความต้องการ | Priority | Phase |
| :--- | :--- | :--- | :---: | :---: |
| **FR-01** | Catalog | ค้นหาและเรียกดูหนัง ซีรีส์ และอนิเมะ พร้อมข้อมูลปีที่ฉาย ความยาว แนว คะแนน และแหล่งดู | Must | Phase 1 |
| **FR-02** | Onboarding | ผู้ใช้ใหม่เลือกประเภท (หนัง/ซีรีส์/อนิเมะ), แอปที่มี, แนวที่ชอบ, และเรื่องที่ชอบ 3–5 เรื่องได้ใน 30 วิ (มีปุ่ม Skip และเล่นแบบ Guest ได้ก่อน) | Must | Phase 1 |
| **FR-03** | Randomizer | สุ่มแบบ **Instant (For You)** และแบบ **Filtered** (ประเภท, แนว, ปี, ความยาว/จำนวนตอน, คะแนนขั้นต่ำ, แอปที่มี) | Must | Phase 1 |
| **FR-04** | In-App Trailer | เล่น Trailer จาก YouTube ภายในหน้าสุ่มและหน้ารายละเอียดได้ทันที (Auto-play muted พร้อมปุ่มเปิดเสียง) | Must | Phase 1 |
| **FR-05** | User Actions | จัดการสถานะเรื่อง: `Favorite`, `Like`, `Watchlist`, `Watched`, `Not Interested` และสุ่มเฉพาะจาก Watchlist ได้ | Must | Phase 1 |
| **FR-06** | Auth & Sync | Login ด้วย Google / Email และย้ายข้อมูลจาก Guest Mode เข้าบัญชีอัตโนมัติเมื่อสมัคร | Must | Phase 1 |
| **FR-07** | Recommendation | แสดงแถวแนะนำหน้าแรกแบบ Netflix จาก Taste Vector พร้อมเหตุผล ("เพราะคุณชอบ...") | Should | Phase 2 |
| **FR-08** | Behavioral Loop | เก็บ Implicit Signals (ดู Trailer นาน, กดข้ามเร็ว, กดไปดูที่แอป) และถาม Feedback วันถัดไปหลังผู้ใช้กดไปดู | Should | Phase 2 |
| **FR-09** | TH Streaming | รองรับแหล่งดูอนิเมะในไทย (Bilibili, iQIYI, Muse TH, Ani-One) ผ่าน Fallback Link + Community Report | Should | Phase 2 |
| **FR-10** | Social & Mood | โหมดเลือกตามอารมณ์ (Mood) และห้องสุ่มกับเพื่อน/แฟนแบบ Swipe Match | Could | Phase 3 |

### 2.2 Non-Functional Requirements (ความต้องการเชิงคุณภาพ)

| ด้าน | เป้าหมาย (Target SLA) | แนวทางออกแบบรองรับ |
| :--- | :--- | :--- |
| **Randomizer Latency** | กดสุ่มแล้วได้ผลลัพธ์ภายใน `< 300ms` | Query จาก Database ของเราเอง (ไม่ยิง External API สดตอนสุ่ม) + Index ครบ |
| **Data Freshness** | แหล่งดูและหนังใหม่อัปเดตภายใน `24 ชั่วโมง` | Background Cron Job ซิงก์ Delta จาก TMDB / AniList ทุกคืน |
| **Video Performance** | หน้าแรกโหลดเร็ว (`LCP < 2.5s`) ไม่หน่วงเพราะ iframe | ใช้ YouTube Facade / Lazy-load โหลด iframe เฉพาะการ์ดที่กำลังแสดง |
| **API Cost Control** | คุมต้นทุนเริ่มต้น `$0 - $25/เดือน` | Cache ข้อมูลใน DB กลาง (PostgreSQL) แทนการยิง API ต่อผู้ใช้ 1 คน |
| **Security & Privacy** | รองรับ PDPA, รหัสผ่านปลอดภัย, Rate Limit | ใช้ Managed Auth (Supabase Auth), Row Level Security (RLS), ไม่เก็บข้อมูลอ่อนไหว |

---

## 3. High-Level System Architecture

```mermaid
flowchart TD
    subgraph ClientLayer["Client Layer (Web & Mobile Responsive)"]
        UI["Next.js App Router UI"]
        Player["YouTube Facade Trailer Player"]
        GuestStore["LocalStorage Guest Profile"]
    end

    subgraph AppLayer["Application & API Layer (Next.js Server)"]
        API["REST / Server Actions API"]
        RandEngine["Smart Randomizer Engine"]
        RecEngine["Hybrid Recommendation Engine"]
        SignalProc["Behavioral Signal Processor"]
    end

    subgraph DataLayer["Data & Auth Layer (Supabase)"]
        Auth["Supabase Auth (Google / Email)"]
        PG[("PostgreSQL Primary DB")]
        Vec[("pgvector Taste & Media Embeddings")]
        Cache[("Redis / In-Memory Cache")]
    end

    subgraph SyncLayer["Background Data Sync Workers (Cron)"]
        TMDBWorker["TMDB + Watch Providers Worker"]
        AniWorker["AniList GraphQL Worker"]
        MapWorker["Cross-ID Mapper (TMDB to AniList)"]
        EmbedWorker["Embedding Generator Worker"]
    end

    subgraph External["External Services"]
        TMDB["TMDB API + JustWatch Data"]
        AniList["AniList GraphQL API"]
        Fribb["Fribb Anime-Lists Mapping"]
        YT["YouTube Embed Service"]
    end

    UI --> API
    UI --> Player
    Player --> YT
    GuestStore --> UI

    API --> Auth
    API --> RandEngine
    API --> RecEngine
    API --> SignalProc

    RandEngine --> PG
    RandEngine --> Vec
    RandEngine --> Cache
    RecEngine --> Vec
    RecEngine --> PG
    SignalProc --> PG
    SignalProc --> Vec

    TMDBWorker --> TMDB
    AniWorker --> AniList
    MapWorker --> Fribb
    TMDBWorker --> PG
    AniWorker --> PG
    MapWorker --> PG
    EmbedWorker --> PG
    EmbedWorker --> Vec
```

---

## 4. End-to-End User Journey & Onboarding Flow

```mermaid
flowchart TD
    Start["ผู้ใช้เข้าเว็บครั้งแรก"] --> CheckAuth{"มีบัญชี / Session หรือไม่?"}

    CheckAuth -- "มีแล้ว" --> Home["หน้าหลัก (For You Feed + ปุ่มสุ่มด่วน)"]
    CheckAuth -- "ยังไม่มี (Guest)" --> Onboard1["Onboarding ขั้น 1: เลือกประเภท หนัง/ซีรีส์/อนิเมะ + แอปที่มี"]

    Onboard1 --> OnboardSkip{"ผู้ใช้กด Skip?"}
    OnboardSkip -- "กด Skip" --> HomePopular["หน้าสุ่มเริ่มต้น (อิงเรื่องยอดนิยมในไทย)"]
    OnboardSkip -- "ทำต่อ" --> Onboard2["Onboarding ขั้น 2: เลือกแนวที่ชอบ 3 แนว"]

    Onboard2 --> Onboard3["Onboarding ขั้น 3: จิ้มเรื่องที่เคยดูแล้วชอบ 3-5 เรื่อง"]
    Onboard3 --> BuildProfile["สร้าง Initial Taste Vector"]
    BuildProfile --> SpinPage["เข้าสู่หน้าสุ่มทันที (พร้อมผลลัพธ์แรก)"]

    Home --> SpinPage
    HomePopular --> SpinPage

    SpinPage --> ShowCard["แสดง 1 เรื่องเต็มตา + Auto-play Trailer (Muted)"]
    ShowCard --> Action{"ผู้ใช้เลือกทำอะไร?"}

    Action -- "กดสุ่มใหม่ / ข้ามเร็ว" --> LogSkip["บันทึก Signal: Skip (-0.5)"]
    LogSkip --> SpinPage

    Action -- "กดไม่สนใจ" --> LogDislike["บันทึก Signal: Not Interested (-5)"]
    LogDislike --> SpinPage

    Action -- "กดเก็บ Watchlist" --> LogWatchlist["บันทึก Signal: Watchlist (+2)"]
    LogWatchlist --> PromptLogin{"เป็น Guest และกดครบ 3 ครั้ง?"}

    Action -- "กดไปดูที่แอปสตรีมมิ่ง" --> LogClick["บันทึก Signal: Outbound Click (+2.5)"]
    LogClick --> OpenApp["เปิดลิงก์แอปสตรีมมิ่งในแท็บใหม่"]
    OpenApp --> NextDay["วันถัดมา: ถามว่าเรื่องที่ดูเมื่อวานสนุกไหม?"]
    NextDay --> RateFeedback["ผู้ใช้กด Favorite (+5) / Like (+3) / Dislike (-5)"]
    RateFeedback --> UpdateVec["อัปเดต User Taste Vector"]

    PromptLogin -- "ใช่" --> LoginModal["ชวน Login เพื่อเซฟ Taste Profile ถาวร"]
    PromptLogin -- "ไม่ใช่" --> SpinPage
    LoginModal --> MergeData["โอนข้อมูล Guest เข้าบัญชีผู้ใช้"]
```

---

## 5. Smart Randomizer & Recommendation Engine Design

### 5.1 Sequence Diagram: การทำงานเมื่อผู้ใช้กด "สุ่มเลย (For You Spin)"

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Web Client
    participant API as Randomizer API
    participant DB as PostgreSQL + pgvector
    participant YT as YouTube Embed

    U->>FE: กดปุ่ม "สุ่มเลย" (พร้อม Filter ถ้ามี)
    FE->>API: POST /api/randomize (userId, filters, excludeIds)
    API->>DB: ดึง User Taste Vector + My Streaming Apps + Watched/Disliked IDs
    DB-->>API: User Context & Taste Vector
    API->>DB: Vector Search + SQL Filter (Top 100 Candidate Pool)
    DB-->>API: Candidate List (100 เรื่องพร้อม Similarity Score)
    API->>API: คำนวณ Final Weight (Similarity + Quality + Diversity - Recent Penalty)
    API->>API: สุ่มแบบ Weighted Random เลือกมา 1 เรื่อง (+ Pre-fetch สำรอง 2 เรื่อง)
    API->>DB: บันทึก Spin History
    API-->>FE: ส่งข้อมูลเรื่องที่สุ่มได้ + เหตุผลประกอบ + YouTube Trailer ID + Streaming Links
    FE->>YT: Lazy-load Trailer (Auto-play Muted)
    YT-->>FE: แสดงวิดีโอตัวอย่าง
    FE-->>U: แสดงผลลัพธ์พร้อมปุ่ม Action

    Note over U,FE: ระหว่างดูการ์ด ระบบจับเวลาดู Trailer และปุ่มที่กด
    U->>FE: ดู Trailer เกิน 50% แล้วกด "ไปดูบน Netflix"
    FE->>API: POST /api/signals (WATCH_TRAILER_50, OUTBOUND_CLICK)
    API->>DB: บันทึก Event + อัปเดต User Taste Vector แบบ Async
```

### 5.2 สูตรคำนวณคะแนนสำหรับการสุ่มแบบถ่วงน้ำหนัก (Weighted Random Scoring)

$$Score(i) = 0.45 \cdot Sim(u, i) + 0.25 \cdot Quality(i) + 0.15 \cdot Freshness(i) + 0.15 \cdot Exploration(i) - RepeatPenalty(i)$$

- **$Sim(u, i)$**: ค่า Cosine Similarity ระหว่าง `User Taste Vector` กับ `Media Embedding`
- **$Quality(i)$**: คะแนนรีวิวแบบถ่วงจำนวนโหวต (Bayesian Average จาก TMDB/AniList)
- **$Freshness(i)$**: คะแนนเสริมเล็กน้อยสำหรับเรื่องที่เพิ่งเข้าสตรีมมิ่งหรือกำลังนิยม
- **$Exploration(i)$**: ค่าสุ่มเปิดโลก 15% เพื่อป้องกัน Echo Chamber
- **$RepeatPenalty(i)$**: ลดคะแนนถ้าเรื่องนั้นเพิ่งถูกสุ่มโผล่ไปใน 7 วันที่ผ่านมา หรือเป็นแนวเดียวกับเรื่องที่เพิ่งกดข้ามติดกัน 3 ครั้ง

### 5.3 ตารางน้ำหนักพฤติกรรมแบบ YouTube (Signal Weights)

| Event Type | น้ำหนัก | ผลต่อระบบสุ่มและ Recommend |
| :--- | :---: | :--- |
| `FAVORITE` | `+5.0` | ดึง Taste Vector เข้าหาเรื่องนี้แรงที่สุด + ใช้สร้างแถว "เพราะคุณชอบ..." |
| `LIKE` | `+3.0` | ดึง Taste Vector เข้าหาเรื่องนี้ในระดับดี |
| `OUTBOUND_CLICK` | `+2.5` | บันทึกว่าผู้ใช้สนใจจริง + ตั้งคิวถาม Feedback ในวันถัดไป |
| `ADD_WATCHLIST` | `+2.0` | บันทึกเข้าลิสต์ + เพิ่มน้ำหนักแนวนี้ |
| `TRAILER_WATCH_50` | `+1.5` | สัญญาณแฝงว่าน่าสนใจ แม้ยังไม่ได้กดปุ่มอะไร |
| `QUICK_SKIP` | `-0.5` | ลดโอกาสออกซ้ำในช่วง Session นี้ (ไม่ตัดแนวนี้ถาวร) |
| `NOT_INTERESTED` | `-5.0` | ตัดเรื่องนี้ออกถาวร + ผลัก Taste Vector ออกจากแนว/แท็กชุดนี้ |

---

## 6. Data Synchronization & Streaming Availability Pipeline

```mermaid
flowchart LR
    subgraph Sources["External Data Sources"]
        S1["TMDB Daily Exports & Delta API"]
        S2["TMDB Watch Providers (TH & Global)"]
        S3["AniList GraphQL (Airing & Seasonal)"]
        S4["Fribb Mapping JSON (GitHub)"]
        S5["User Community Reports (TH Apps)"]
    end

    subgraph Pipeline["ETL & Normalization Pipeline"]
        Ingest["1. Scheduled Fetcher (Daily 03:00 ICT)"]
        Dedupe["2. Entity Resolution & Cross-ID Merge"]
        Normalize["3. Normalize Genres, Tags, Runtime, Trailers"]
        Embed["4. Generate Vector Embeddings (New/Updated Only)"]
    end

    subgraph Storage["Unified Catalog DB"]
        DB[("media_items + media_streaming_providers")]
        VecDB[("pgvector Index")]
    end

    S1 --> Ingest
    S2 --> Ingest
    S3 --> Ingest
    S4 --> Dedupe

    Ingest --> Dedupe
    Dedupe --> Normalize
    Normalize --> DB
    Normalize --> Embed
    Embed --> VecDB
    S5 --> DB
```

---

## 7. Database Design (Entity-Relationship Diagram)

```mermaid
erDiagram
    users ||--|| user_preferences : has
    users ||--o{ user_media_interactions : performs
    users ||--o{ user_signal_events : generates
    users ||--o{ random_spin_history : records
    users ||--o{ provider_community_reports : submits

    media_items ||--o{ media_streaming_providers : available_on
    media_items ||--o{ user_media_interactions : receives
    media_items ||--o{ user_signal_events : targeted_by
    media_items ||--o{ random_spin_history : selected_in
    media_items ||--o{ provider_community_reports : reported_for

    users {
        uuid id PK
        string email
        string display_name
        string avatar_url
        string country_code
        boolean onboarding_completed
        timestamp created_at
    }

    user_preferences {
        uuid user_id PK
        jsonb preferred_media_types
        jsonb preferred_genres
        jsonb subscribed_provider_ids
        vector taste_embedding
        timestamp taste_updated_at
    }

    media_items {
        uuid id PK
        string media_type
        int tmdb_id
        int anilist_id
        int mal_id
        string title_en
        string title_th
        string title_original
        text synopsis
        int release_year
        int runtime_minutes
        int episode_count
        float rating_score
        int rating_votes
        jsonb genres
        jsonb tags
        string poster_url
        string youtube_trailer_id
        vector content_embedding
        timestamp synced_at
    }

    media_streaming_providers {
        uuid id PK
        uuid media_id FK
        string country_code
        int provider_id
        string provider_name
        string monetization_type
        string watch_url
        string source_type
        timestamp verified_at
    }

    user_media_interactions {
        uuid id PK
        uuid user_id FK
        uuid media_id FK
        string status
        boolean is_favorite
        int user_rating
        boolean feedback_prompted
        timestamp updated_at
    }

    user_signal_events {
        uuid id PK
        uuid user_id FK
        uuid media_id FK
        string event_type
        float weight
        int trailer_watch_seconds
        timestamp created_at
    }

    random_spin_history {
        uuid id PK
        uuid user_id FK
        uuid media_id FK
        jsonb applied_filters
        string outcome_action
        timestamp spun_at
    }

    provider_community_reports {
        uuid id PK
        uuid user_id FK
        uuid media_id FK
        string provider_name
        string reported_url
        int upvotes
        string review_status
        timestamp created_at
    }
```

---

## 8. User Media Interaction State Machine

```mermaid
stateDiagram-v2
    [*] --> Unseen : อยู่ในคลังข้อมูล
    Unseen --> Skipped : กดสุ่มข้าม (ลดน้ำหนักชั่วคราว)
    Skipped --> Unseen : ผ่านไป 7 วัน (กลับมาสุ่มได้)

    Unseen --> NotInterested : กดไม่สนใจ (ซ่อนถาวร)
    Skipped --> NotInterested : กดไม่สนใจ

    Unseen --> Watchlist : กดเก็บไว้ดู
    Skipped --> Watchlist : กดเก็บไว้ดู

    Unseen --> OutboundClicked : กดไปดูที่แอปสตรีมมิ่ง
    Watchlist --> OutboundClicked : กดไปดูที่แอปสตรีมมิ่ง

    OutboundClicked --> Watched : ยืนยันว่าดูแล้ว / ให้คะแนนวันถัดไป
    Unseen --> Watched : กด "เคยดูแล้ว"
    Watchlist --> Watched : กด "ดูจบแล้ว"

    Watched --> Favorited : กด Favorite (+5)
    Watched --> Disliked : กดไม่ชอบ (-5)
    Favorited --> Watched : ยกเลิก Favorite
```

---

## 9. Risk Assessment, Trade-offs & Cost Estimation

| ความเสี่ยง | ระดับ | ผลกระทบ | แผนรับมือ (Mitigation) |
| :--- | :---: | :--- | :--- |
| **TMDB Commercial License** | สูง (ถ้าทำเชิงพาณิชย์) | TMDB ฟรีเฉพาะ Non-commercial | ช่วง MVP/Beta ใช้ TMDB Non-commercial ก่อน หากสร้างรายได้ค่อยขอ License หรือเปลี่ยนชั้น Watch Providers |
| **TMDB vs AniList ID ไม่ตรงกัน** | กลาง | อนิเมะซ้ำกัน 2 การ์ด หรือซีซัน 2 ไม่เชื่อมกัน | ใช้ `Fribb/anime-lists` เป็น Primary Map + Fallback Matching `(Title + Release Year)` |
| **Echo Chamber (สุ่มเจอแต่แนวเดิม)** | กลาง | ผู้ใช้เบื่อเพราะเจอแต่แนวเดิม | ใส่ค่า `Exploration 15%` และปุ่มโหมด "สุ่มเปิดโลก" |
| **ข้อมูลแอปไทยไม่ครบ (Bilibili/iQIYI)** | กลาง | ผู้ใช้อนิเมะในไทยหาลิงก์ไม่เจอ | แสดงปุ่มค้นหาตรงไป Bilibili/YouTube + ระบบ Community Report |

### ประมาณการต้นทุนโครงสร้างพื้นฐาน

| ระยะการใช้งาน | ผู้ใช้ (MAU) | Tech Setup | ต้นทุนโดยประมาณ / เดือน |
| :--- | :---: | :--- | :---: |
| **Phase 1: MVP / ทดสอบ** | 0 – 1,000 | Vercel Free + Supabase Free + TMDB/AniList Free | **$0 / เดือน** |
| **Phase 2: เปิดสาธารณะ** | 1,000 – 10,000 | Vercel Pro + Supabase Pro + Embedding API (batch) | **$45 – $65 / เดือน** |
| **Phase 3: สเกลเชิงพาณิชย์** | 10,000 – 100,000 | Streaming Availability API + Redis Cache + DB Scaling | **$150 – $400 / เดือน** |

---

## 10. Delivery Roadmap

```mermaid
flowchart LR
    P1["Phase 1: Core MVP (สัปดาห์ที่ 1-3)"] --> P2["Phase 2: Smart AI & TH Polish (สัปดาห์ที่ 4-6)"]
    P2 --> P3["Phase 3: Social & Growth (สัปดาห์ที่ 7-9)"]
```

| Phase | เป้าหมายหลัก | Deliverables ที่ Stakeholder จะได้ตรวจรับ |
| :--- | :--- | :--- |
| **Phase 1: Core MVP** | ใช้สุ่มได้จริง มี Trailer มีแหล่งดู มี Login | Database + Daily Sync, Guest Mode + Onboarding 30 วิ, หน้าสุ่ม + YouTube Trailer, Auth + Favorite/Watchlist/Watched |
| **Phase 2: Smart Discovery** | ยิ่งใช้ยิ่งตรงใจเหมือน Netflix/YouTube | `pgvector` Embedding + Hybrid Recommendation, หน้าแรกแบบ Netflix พร้อมเหตุผล, Implicit Signals + Next-day Feedback, แหล่งดูอนิเมะไทย |
| **Phase 3: Social & Viral** | เพิ่มการบอกต่อและ Engagement | โหมดสุ่มตามอารมณ์ (Mood), โหมดปัดดู Trailer แบบ Shorts, ห้องสุ่มกับเพื่อน/แฟน (Match Room), Import MAL/AniList |

---

## 11. Stakeholder Review & Open Decisions

| ข้อ | หัวข้อที่ต้องตัดสินใจ | ตัวเลือกแนะนำจาก SA | ตัวเลือกอื่น |
| :---: | :--- | :--- | :--- |
| **D-01** | **กลุ่มเป้าหมายและภาษา UI** | เริ่มที่ **ไทย + อังกฤษ (Bilingual)** โดยตั้งค่า Default ประเทศเป็น **TH** | เฉพาะภาษาไทย หรือเฉพาะภาษาอังกฤษ (Global) |
| **D-02** | **รูปแบบหน้าสุ่มหลัก** | **Card Mode** (โชว์ 1 เรื่องใหญ่เต็มตา + Trailer + ปุ่มกด) | **Shorts/Swipe Mode** (ปัดขึ้นลงแบบ TikTok/Reels) หรือทำทั้งคู่สลับโหมดได้ |
| **D-03** | **แผนธุรกิจระยะยาว** | เริ่มเป็น **Non-commercial / Portfolio / Community** ก่อน (ต้นทุน `$0`) | วางแผนติดโฆษณา / Subscription ตั้งแต่ Day 1 |
| **D-04** | **ชื่อโปรเจกต์ / Branding** | ยังไม่กำหนด — เสนอตั้งชื่อชั่วคราวก่อนขึ้น Repo | Stakeholder มีชื่อในใจแล้ว |
