<div align="center">

# KALASAMANVAYA (ಕಲಾ ಸಮನ್ವಯ)
### Digital Market Access & Multi-Artisan Fulfilment Platform

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Database](https://img.shields.io/badge/Database-MongoDB%20%7C%20Memory%20Fallback-green?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Tests-Vitest%20%2B%20E2E-6E9F18?style=for-the-badge&logo=vitest)](vitest.config.ts)
[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?style=for-the-badge&logo=github-actions)](.github/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

**A vernacular-first commerce and supply-chain coordination platform enabling rural artisan clusters to showcase, price, and fulfil both retail and bulk enterprise orders.**

```text
End-to-End Platform Workflow:
[1. Voice/Camera Listing] ──▶ [2. Curated Storefront] ──▶ [3. "Why This Price?"] ──▶ [4. Checkout] ──▶ [5. Artisan Audio Inbox]
                                                                                           │
                                                             ┌─────────────────────────────┴────────────────────────────┐
                                                             ▼                                                          ▼
                                                [ Retail 1-to-1 Payout ]                 [ 200+ Unit Bulk Allocation Engine (MSI) ]
```

[Live Demo](https://kala-samanvaya.vercel.app) • [Capabilities](#core-platform-capabilities) • [Architecture](#system-architecture) • [Allocation Engine](#deterministic-allocation-engine) • [Benchmark Scenario](#benchmark-recovery-scenario) • [Feature Matrix](#system-feature-matrix) • [API Specification](#api-specification) • [Testing & CI](#testing--ci) • [Setup](#local-development-setup) • [Contributors](#contributors) • [License](#license)

---

</div>

> **Simulation & Benchmark Notice:** Capacity figures, match scores, prices, and recovery outcomes in the benchmark scenario are seeded evaluation data demonstrating the allocation engine and fair-trade model rather than production pilot metrics.

## Overview

Individual rural artisans operate with constrained monthly production capacity, while **institutional and corporate buyers often require bulk volumes of 200–500+ units within fixed deadlines.**

> **Core Insight:**  
> *"Small artisans have small capacities. Larger buyers have bulk requirements. We coordinate the gap."*

> **Design Principle:**  
> *"Speech recognition simplifies artisan onboarding; transparent craft provenance justifies fair pricing; deterministic algorithms coordinate bulk fulfilment."*

Traditional e-commerce storefronts solve 1-to-1 retail discovery. **KalaSamanvaya (ಕಲಾ ಸಮನ್ವಯ)** adds a **coordinated N-to-1 fulfilment layer**. Instead of treating every maker as an isolated seller, a deterministic allocation engine aggregates compatible cluster capacity into a single B2B delivery plan—backed by **capacity-drop rebalancing**, **MongoDB persistence with idempotent migrations and in-memory fallback**, and Kannada voice-assisted onboarding.

---

## Core Platform Capabilities

| Module | Implementation | Status |
| :--- | :--- | :---: |
| **Curated Storefront (`/marketplace`)** | Filterable catalogue covering Kasuti embroidery, Beedu basketry, Udupi handloom, Bidriware, Channapatna toys, Yakshagana regalia, and Khanapur terracotta with bilingual search. | `Working MVP` |
| **Multimodal Artisan Onboarding (`/artisan/onboard`)** | Kannada (`kn-IN`) Web Speech API voice onboarding with keyword extraction fallback, multimodal craft photo analysis (`POST /api/craft-vision`), and canvas luminance calibration for low-light photography. | `Working MVP` |
| **Listing, Checkout & Artisan Inbox (`/artisan/inbox`)** | 1-tap product publishing persisted to MongoDB (with in-memory fallback), simulated UPI/DBT checkout modal, and Kannada audio-enabled order inbox for cluster makers. | `Working MVP` |
| **Pricing & Provenance Transparency** | **"Why This Price?" Modal** detailing labor hours, 75% direct artisan wage, raw materials, logistics, and platform fee alongside a Craft Passport provenance card. | `Working MVP` |
| **Multi-Artisan Fulfilment Console (`/b2b`)** | Deterministic Match Scoring Index (`MSI`) allocation engine that partitions bulk orders across clusters and rebalances capacity shocks via standby reserves. | `Working MVP` |
| **Fair-Trade Impact Simulator (`/impact`)** | Interactive unit-economics simulator illustrating the 75/12/5/8 allocation split (92% community retention model) against traditional intermediary markups. | `Simulated Model` |

---

## System Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│    ONE PLATFORM. TWO USER JOURNEYS. ONE FULFILMENT ENGINE.  │
└─────────────────────────────────────────────────────────────┘
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
   [ B2B Institutional ]                 [ B2C Retail Discovery ]
   • Bulk orders (200–500 units)         • Individual craft items
   • Multi-artisan aggregation           • Direct maker attribution
   • Deterministic allocation and        • Labor & wage breakdown
     capacity-shock recovery             • Provenance passport cards
            │                                     │
            └──────────────────┬──────────────────┘
                               ▼
        ┌─────────────────────────────────────────────┐
        │  CAPACITY-AWARE MULTI-ARTISAN ALLOCATOR     │
        │  • Hard Craft Compatibility Filtering       │
        │  • Deterministic Scoring: Sᵢ = f(A, T, L)   │
        │  • Sequential Greedy Order Partitioning     │
        │  • Standby Rebalancing & Shortfall Alerts   │
        └─────────────────────────────────────────────┘
                               ▲
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
    [ Regional Clusters ]                [ Speech & AI Layer ]
    • Dharwad Kasuti Cluster             • Kannada (kn-IN) & Tulu (tcy)
    • Udupi Beedu & Handloom             • Versioned AI prompts & schema
    • Belagavi Pottery & Bidar             validation with safe fallbacks
    • Channapatna & Coastal Folk Arts    • Multi-provider TTS + LRU cache
```

---

## Deterministic Allocation Engine

Bulk enterprise orders are coordinated through a 5-stage deterministic pipeline:

```text
[ 1. Hard Filter ] ──▶ [ 2. Match Rank ] ──▶ [ 3. Sequential Allocation ] ──▶ [ 4. Rebalance ] ──▶ [ 5. Shortfall Alert ]
```

### 1. Hard Craft Filtering

Artisans must strictly match the required craft category and hold positive uncommitted capacity:

```math
\text{Eligible}(i) = \begin{cases} 1 & \text{if } \text{Craft}_i = \text{Craft}_{\text{Order}} \land c_i > 0 \\ 0 & \text{otherwise} \end{cases}
```

### 2. Multi-Criteria Match Scoring

For each eligible artisan $i$, a composite match score $S_i \in [0, 1]$ is computed:

```math
S_i = 0.45 \cdot (\text{Availability}) + 0.35 \cdot (\text{Turnaround}) + 0.20 \cdot (\text{Logistics})
```

* **Availability Score ($A_i$):** Ratio of uncommitted capacity $c_i$ to monthly capacity $C_{\max, i}$:
```math
A_i = \frac{c_i}{C_{\max, i}}
```
* **Turnaround Fit ($T_i$):** Margin between maker lead time and buyer deadline:
```math
T_i = \begin{cases} 0.60 + 0.40 \left(1 - \frac{\text{LeadTime}_i}{\text{Deadline} + 1}\right) & \text{if } \text{LeadTime}_i \le \text{Deadline} \\ \max\left(0.10, 0.50 - 0.10(\text{LeadTime}_i - \text{Deadline})\right) & \text{if } \text{LeadTime}_i > \text{Deadline} \end{cases}
```
* **Logistics Fit ($L_i$):** Proximity to the regional consolidation hub:
```math
L_i = \max\left(0.20, 1 - \frac{\text{Distance}_i}{250\text{ km}}\right)
```

### 3. Sequential Greedy Allocation

Eligible artisans are ranked descending by $S_i$ (ties broken by higher available capacity). For an order demand $D$:

```math
a_i = \min(c_i, \text{Remaining Demand})
```

### 4. Capacity-Update Rebalancing & Standby Buffers

Unallocated capacity from partially utilized or standby artisans is retained as cluster reserve. When an active artisan reports a capacity reduction, `recalculateAllocation` shifts the deficit across available standby reserves.

### 5. Shortfall Detection Alert

If total cluster capacity is below order demand, the engine raises an explicit shortfall:

```math
\text{Shortfall} = \max\left(0, D - \sum_{i=1}^{n} a_i\right)
```

* **Shortfall Edge-Case Scenario (Total Cluster Capacity = 160):**
  * **Result:** `160 / 200 Allocated; 40-Unit Shortfall Detected`
  * **Action:** Surfaces explicit partial-fulfilment or deadline-extension options with zero silent defaults.

---

## Benchmark Recovery Scenario

*(Reference scenario: 200 Handcrafted Kasuti Shawls | Deadline: 20–30 Days)*

| Artisan | Location Cluster | Match Score | Registered Capacity | Initial Allocation | Standby Buffer | Recovery Allocation (A drops 80 → 40) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Artisan A (Savita N.)** | Dharwad Central | **0.87** | 80 | **80 units** | 0 | **40 units** *(Capacity drop)* |
| **Artisan B (Manjula P.)** | Kalghatgi Sangha | **0.85** | 70 | **70 units** | 0 | **70 units** *(Unchanged)* |
| **Artisan C (Girija K.)** | Udupi Cluster | **0.82** | 60 | **50 units** | 10 units | **60 units** *(Absorbs +10 buffer)* |
| **Artisan D (Renuka B.)** | Navalgund Group | **0.69** | 40 | **0 units** | 40 units | **30 units** *(Activated from standby)* |
| **Total** | — | — | **250** | **200 / 200 Allocated** | **50 units** | **200 / 200 Reallocated** |

```text
Initial Execution:   80 + 70 + 50            = 200 / 200 Allocated (100% Fulfilled)
Capacity Disruption: Artisan A capacity drops from 80 to 40 (-40 deficit)
Capacity Recovery:   A(40) + B(70) + C(60) + D(30) = 200 / 200 Reallocated (Deficit fully recovered)
```

---

## Multimodal Artisan Onboarding (Voice + Photo)

Artisans can list products on `/artisan/onboard` using spoken Kannada/Tulu or a craft photograph:

```text
┌─────────────────────────────────┐       ┌─────────────────────────────────┐
│     SPOKEN KANNADA VOICE        │       │       PHOTO SCANNER FLOW        │
│ "ನನ್ನ ಬಳಿ 50 ಕಸೂತಿ ಸೀರೆಗಳಿವೆ..." │       │   Mobile camera / image upload  │
│  "50 Kasuti sarees available.." │       │   Gemini Vision + schema check  │
└────────────────┬────────────────┘       └────────────────┬────────────────┘
                 │ Web Speech API (kn-IN)                  │ Calibrated catalog fallback
                 ▼                                         ▼ + luminance calibration
┌───────────────────────────────────────────────────────────────────────────┐
│                      AUTOMATED STRUCTURED EXTRACTION                      │
│      • Craft Type (Kasuti, Beedu, Pottery)   • Available Batch Units      │
│      • Suggested Artisan Price (INR)         • Production Lead Days       │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                     VERNACULAR HIGH-CONTRAST REVIEW                       │
│    Artisan inspects and confirms pre-filled numeric values in one tap.    │
│    Bilingual Number Display: "80 (ಎಂಬತ್ತು)" & "₹48,000 (ನಲವತ್ತೆಂಟು ಸಾವಿರ)"  │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      ▼
                      [ Cluster Inventory Registry ]
```

* **Vernacular Voice Parsing:** Uses browser Web Speech API (`kn-IN`) with optional Gemini multimodal transcription and deterministic Kannada/Tulu/Kanglish keyword extraction (`kannadaKeywords.ts`).
* **Bilingual Number Literacy (`kannadaNumbers.ts`):** Renders batch quantities, prices, and payout totals in both digits and Kannada words (e.g., `80 (ಎಂಬತ್ತು)`).
* **Luminance Calibration:** Computes canvas pixel brightness ($avg < 112$) and offers 1-click exposure enhancement for dimly lit craft photos, alongside `/download-test-image.html` for testing.

---

## System Feature Matrix

| Feature | Status | Notes |
| :--- | :---: | :--- |
| **Marketplace storefront** | `Working MVP` | Responsive product catalogue with craft filters, search, and maker attribution. |
| **Simulated checkout** | `Working MVP` | UPI/Card/COD checkout modal creating tracked orders and deducting stock. |
| **Artisan inbox** | `Working MVP` | Kannada interface for rural makers to review incoming orders with audio playback. |
| **Kannada & Tulu voice parsing** | `Working MVP` | Web Speech API + Gemini transcription + deterministic rule-based fallback parser. |
| **Allocation & rebalancing engine** | `Working MVP` | Pure TypeScript MSI scoring, greedy allocation, shock recovery, and shortfall alerts. |
| **Photo craft scanner** | `Working MVP (with fallback)` | Multimodal Gemini vision with strict output normalization and calibrated catalog fallback. |
| **Multi-provider TTS** | `Working MVP` | Supports Google Cloud TTS, custom TTS endpoints, LRU caching, and browser `speechSynthesis` fallback. |
| **MongoDB persistence & migrations** | `Working MVP` | Idempotent index/seed migrations (`schema_migrations`), read caching, and automatic in-memory fallback. |
| **Official GI registry & ONDC/DBT escrow** | `Roadmap` | Live GI government API verification, ONDC Beckn integration, and production payment escrow. |

---

## Repository Structure

```text
KalaSamanvaya/
├── .github/workflows/ci.yml       # GitHub Actions CI (lint, typecheck, unit tests, build, E2E)
├── Dockerfile                     # Multi-stage production container build with /api/health check
├── .env.example                   # Environment configuration template
├── vitest.config.ts               # Vitest configuration with @/* path resolution
├── package.json                   # Scripts: dev, build, lint, typecheck, test, test:e2e, db:migrate
├── scripts/
│   ├── db-migrate.mjs             # CLI MongoDB index & schema_migrations v1 runner
│   ├── run-tests.mjs              # Cross-platform E2E test harness
│   └── e2e-test-suite.mjs         # End-to-end HTTP page and API verification suite
└── src/
    ├── __tests__/                 # Automated Vitest unit & API integration tests
    ├── app/
    │   ├── page.tsx               # Landing page & 4-into-1 cluster showcase
    │   ├── marketplace/page.tsx   # Retail storefront & Craft Passport modals
    │   ├── b2b/page.tsx           # B2B bulk allocation & capacity recovery console
    │   ├── impact/page.tsx        # Fair-trade 75/12/5/8 unit economics simulator
    │   ├── help/page.tsx          # Shipping, returns, privacy, and support policies
    │   ├── login/page.tsx         # Role switcher (Artisan, Buyer, Admin)
    │   ├── artisan/
    │   │   ├── onboard/page.tsx   # Voice onboarding & photo craft scanner
    │   │   └── inbox/page.tsx     # Artisan work order inbox
    │   └── api/
    │       ├── health/route.ts    # Readiness & integration health endpoint
    │       ├── allocate/route.ts  # Bulk order allocation endpoint
    │       ├── reallocate/route.ts# Capacity-shock rebalancing endpoint
    │       ├── orders/route.ts    # Customer order placement & inbox feed
    │       ├── products/route.ts  # Craft catalogue CRUD endpoint
    │       ├── voice-parse/route.ts # Multilingual voice/transcript extraction
    │       ├── craft-vision/route.ts# Multimodal craft image appraisal
    │       ├── chat/route.ts      # Craft Concierge conversational assistant
    │       └── tts/route.ts       # Multi-provider Kannada/English audio synthesis
    ├── components/                # UI components (b2b, home, impact, layout, marketplace, shared, voice)
    └── lib/
        ├── ai/                    # Versioned prompts, chat fallbacks, and vision catalog validation
        ├── db/                    # MongoDB connection, migrations, cached store, and seed catalog
        ├── engine/                # Pure TypeScript MSI scoring, allocator, and recalculator
        └── voice/                 # Kannada number/keyword utilities, TTS provider, and audio player
```

---

## API Specification

### 1. Execute Allocation — `POST /api/allocate`

```json
// Request Body
{
  "orderId": "ORD-2026-KASUTI",
  "craft": "Kasuti",
  "requiredQuantity": 200,
  "deliveryDeadlineDays": 20,
  "destinationDistrict": "Bengaluru",
  "budgetPerUnitINR": 600
}

// Response (200 OK)
{
  "orderId": "ORD-2026-KASUTI",
  "craftRequested": "Kasuti",
  "targetQuantity": 200,
  "totalAllocated": 200,
  "shortfall": 0,
  "isFullyFulfilled": true,
  "allocations": [
    { "artisanId": "art-kasuti-01", "artisanName": "Savita Naik", "allocatedUnits": 80 },
    { "artisanId": "art-kasuti-02", "artisanName": "Manjula Patil", "allocatedUnits": 70 },
    { "artisanId": "art-kasuti-03", "artisanName": "Girija Kulkarni", "allocatedUnits": 50 }
  ],
  "standbyArtisans": [
    { "artisanId": "art-kasuti-03", "unallocatedCapacity": 10 },
    { "artisanId": "art-kasuti-04", "unallocatedCapacity": 40 }
  ]
}
```

### 2. Recalculate on Capacity Drop — `POST /api/reallocate`

```json
// Request Body
{
  "orderId": "ORD-2026-KASUTI",
  "adjustments": [
    { "artisanId": "art-kasuti-01", "newCapacity": 40, "reason": "Illness / capacity reduction" }
  ]
}

// Response (200 OK)
{
  "recoverySummary": {
    "deficitCaused": 40,
    "deficitRecovered": 40,
    "isCompletelyRecovered": true,
    "transferredToArtisans": [
      { "artisanId": "art-kasuti-03", "addedUnits": 10 },
      { "artisanId": "art-kasuti-04", "addedUnits": 30 }
    ]
  }
}
```

### 3. Illustrative Unit Economics (75/12/5/8 Model)

* **200-Unit Kasuti Benchmark × ₹600 Unit Value** = ₹1,20,000 GMV
* **75% Direct Artisan Wage:** ₹90,000 (₹450/unit allocated directly to makers)
* **12% Upfront Raw Material Advance:** ₹14,400 (₹72/unit)
* **5% SHG Cluster Coordination:** ₹6,000 (₹30/unit for quality checks and packaging)
* **8% Platform Coordination Fee:** ₹9,600 (₹48/unit for software and cloud operations)
* **Total Community Retention:** **92% (₹1,10,400)**

---

## Testing & CI

```bash
npm run lint        # ESLint checks (next/core-web-vitals)
npm run typecheck   # Strict TypeScript verification (tsc --noEmit)
npm test            # Vitest unit & API integration tests (27 tests)
npm run build       # Production Next.js build
npm run test:e2e    # Full-stack E2E suite against live Next.js server (22 checks)
npm run db:migrate  # Idempotent MongoDB index & schema_migrations setup
```

Continuous integration runs automatically on pushes and pull requests via [.github/workflows/ci.yml](.github/workflows/ci.yml).

---

## Local Development Setup

### Prerequisites
* **Node.js:** v20.0.0 or higher (v18+ supported)
* **Package Manager:** npm
* **Supported Browser:** Google Chrome or Microsoft Edge (for Web Speech `kn-IN` support)

### Installation

```bash
git clone https://github.com/anoopcodehack/KalaSamanvaya.git
cd KalaSamanvaya
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Contributors

* **Anoop A**
* **Muhammad Ashath**
* **Prajna K V**
* **Pratheeksha K**

---

## License

This project is open-source and licensed under the [MIT License](LICENSE).

---

<div align="center">
  <sub>"We are not replacing the artisan. We are making fragmented artisan capacity enterprise-ready."</sub><br>
  <sub>KalaSamanvaya • Coordinated Supply Chain Infrastructure for Artisans</sub>
</div>
