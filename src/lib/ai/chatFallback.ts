/**
 * Structured intent-based fallback responses and action link resolver
 * for the KalaSamanvaya Craft Concierge when Gemini is unavailable or rate-limited.
 */

export interface ChatActionLink {
  label: string;
  href: string;
  icon: string;
}

interface ChatIntentRule {
  id: string;
  keywords: string[];
  kn: string;
  en: string;
}

const CHAT_INTENT_RULES: ChatIntentRule[] = [
  {
    id: "team",
    keywords: [
      "ತಂಡ", "ಯಾರು ಮಾಡಿದ್ದು", "ಯಾರು ನಿರ್ಮಿಸಿದ್ದು", "ಮಿಡಲ್‌ವೇರ್", "ಸಹ್ಯಾದ್ರಿ",
      "team", "who built", "who created", "middleware mafia", "sahyadri", "middleware",
    ],
    kn: "ಕಲಾ ಸಮನ್ವಯ ವೇದಿಕೆಯನ್ನು ಮಂಗಳೂರಿನ ಸಹ್ಯಾದ್ರಿ ಕಾಲೇಜ್ ಆಫ್ ಇಂಜಿನಿಯರಿಂಗ್ & ಮ್ಯಾನೇಜ್‌ಮೆಂಟ್‌ನ **ಮಿಡಲ್‌ವೇರ್ ಮಾಫಿಯಾ (MIDDLEWARE MAFIA)** ತಂಡವು DevHack / SYNERGIA 2026 ಗಾಗಿ ನಿರ್ಮಿಸಿದೆ. ತಂಡದ ಸದಸ್ಯರು: ಅನೂಪ್ ಎ. (ತಂಡದ ನಾಯಕ), ಮುಹಮ್ಮದ್ ಆಶಿತ್, ಪ್ರಾಜ್ಞಾ ಕೆ. ವಿ., ಮತ್ತು ಪ್ರತೀಕ್ಷಾ ಕೆ.",
    en: "KalaSamanvaya is built by team **MIDDLEWARE MAFIA** from Sahyadri College of Engineering & Management, Mangaluru for DevHack / SYNERGIA 2026 (Problem Statement 4.2). The team members are Anoop A. (Team Leader), Muhammad Ashath, Prajna K V, and Pratheeksha K.",
  },
  {
    id: "mission",
    keywords: ["what is kalasamanvaya", "about kalasamanvaya"],
    kn: "ಕಲಾ ಸಮನ್ವಯವು ಕರ್ನಾಟಕದ ಗ್ರಾಮೀಣ ಕರಕುಶಲ ಕ್ಲಸ್ಟರ್‌ಗಳನ್ನು ಬೃಹತ್ B2B ಮತ್ತು B2C ಬೇಡಿಕೆಯೊಂದಿಗೆ ಸಮನ್ವಯಗೊಳಿಸುವ ವೇದಿಕೆಯಾಗಿದೆ.",
    en: "KalaSamanvaya (ಕಲಾ ಸಮನ್ವಯ) is a capacity-aware, vernacular B2B & B2C coordination platform connecting Karnataka’s rural craft clusters with enterprise demand. Our core insight is: *\"Small artisans have small capacities. Larger buyers have larger requirements. We coordinate the gap.\"*",
  },
  {
    id: "dharwad",
    keywords: ["ಧಾರವಾಡ", "ಸಮಸ್ಯೆ", "ಘಟನೆ", "ಹಿನ್ನೆಲೆ", "dharwad", "problem", "incident"],
    kn: "ಧಾರವಾಡದಲ್ಲಿ ಕಾರ್ಪೊರೇಟ್ ಸಂಸ್ಥೆಯೊಂದು 20 ದಿನಗಳಲ್ಲಿ 200 ಕೈಹೆಣಿಗೆಯ ಕಸೂತಿ ಶಾಲುಗಳನ್ನು ಕೇಳಿತ್ತು. ಒಬ್ಬ ಮಾಸ್ಟರ್ ಕುಶಲಕರ್ಮಿ ತಿಂಗಳಿಗೆ ಕೇವಲ 30–50 ಶಾಲುಗಳನ್ನು ಮಾತ್ರ ತಯಾರಿಸಲು ಸಾಧ್ಯವಿದ್ದು, ಸಮನ್ವಯದ ಕೊರತೆಯಿಂದ ಈ ಬೃಹತ್ ಆರ್ಡರ್ ಕೈತಪ್ಪಿ ಸೂರತ್ ಪವರ್‌ಲೂಮ್ ಮಿಲ್ಲುಗಳ ಪಾಲಾಯಿತು. ಇದರಿಂದ ಸ್ಥಳೀಯ ಕಸೂತಿ ಕ್ಲಸ್ಟರ್‌ಗೆ ₹1,20,000 ನೇರ ಆದಾಯ ನಷ್ಟವಾಯಿತು.",
    en: "In Dharwad, a corporate gifting agency needed 200 hand-embroidered Kasuti shawls in 20 days. A single master artisan only makes 30–50/month and couldn't coordinate alone, so the order went to a Surat powerloom mill for polyester replicas, costing the cluster ₹1,20,000 in direct income. KalaSamanvaya algorithmically aggregates cluster capacity so bulk orders stay with artisans.",
  },
  {
    id: "msi",
    keywords: ["msi", "ಸೂತ್ರ", "ಫಾರ್ಮುಲಾ", "ಅಲ್ಗಾರಿದಮ್", "ಲೆಕ್ಕಾಚಾರ", "ಸ್ಕೋರಿಂಗ್", "formula", "scoring", "algorithm"],
    kn: "ನಮ್ಮ ಮ್ಯಾಚ್ ಸ್ಕೋರಿಂಗ್ ಇಂಡೆಕ್ಸ್ (MSI) ಸೂತ್ರ: **MSI_i = 0.45·A_i + 0.35·T_i + 0.20·L_i** (ತೂಕಗಳ ಒಟ್ಟು ಮೊತ್ತ 1.00). ಇಲ್ಲಿ **A_i** ಲಭ್ಯವಿರುವ ಮುಕ್ತ ಸಾಮರ್ಥ್ಯದ ಅನುಪಾತ, **T_i** ವಿತರಣಾ ಸಮಯದ ಹೊಂದಾಣಿಕೆ, ಮತ್ತು **L_i** ಸ್ಥಳೀಯ ಲಾಜಿಸ್ಟಿಕ್ಸ್ ಹಬ್‌ಗೆ ಇರುವ ಸಾಮೀಪ್ಯ.",
    en: "Our Match Scoring Index formula is: **MSI_i = 0.45·A_i + 0.35·T_i + 0.20·L_i** (weights sum to 1.00). Here, **A_i** is uncommitted capacity availability (c_i / C_max), **T_i** is turnaround deadline fit, and **L_i** is geographic proximity to regional logistics hubs.",
  },
  {
    id: "shock",
    keywords: ["ಅಡಚಣೆ", "ಮರುಹಂಚಿಕೆ", "ಸ್ಟ್ಯಾಂಡ್‌ಬೈ", "ಕುಸಿತ", "shock", "rebalance", "dropout", "standby"],
    kn: "ಯಾವುದಾದರೂ ಕುಶಲಕರ್ಮಿಯ ಸಾಮರ್ಥ್ಯ ದಿಢೀರ್ ಕುಸಿದಾಗ (ಉದಾ: ಕುಶಲಕರ್ಮಿ A 80 ರಿಂದ 40 ಕ್ಕೆ ಇಳಿದಾಗ), ನಮ್ಮ ಡೈನಾಮಿಕ್ ಸ್ಟ್ಯಾಂಡ್‌ಬೈ ಎಂಜಿನ್ 40 ಯುನಿಟ್‌ಗಳ ಕೊರತೆಯನ್ನು ತಕ್ಷಣ ಸರಿದೂಗಿಸುತ್ತದೆ: ಕುಶಲಕರ್ಮಿ C +10 ತೆಗೆದುಕೊಳ್ಳುತ್ತಾರೆ (ಗರಿಷ್ಠ 60), ಮತ್ತು ಸ್ಟ್ಯಾಂಡ್‌ಬೈ ಕುಶಲಕರ್ಮಿ D +30 ಯುನಿಟ್‌ಗಳನ್ನು ಭರ್ತಿ ಮಾಡುತ್ತಾರೆ.",
    en: "When an artisan suffers a capacity drop (e.g. Artisan A drops from 80 to 40 due to illness), our Dynamic Standby Engine instantly rebalances the -40 deficit: Artisan C absorbs +10 (hitting 60 max cap), and Standby Artisan D absorbs +30 so the 200-unit order remains 100% fulfilled.",
  },
  {
    id: "shortfall",
    keywords: ["ಕೊರತೆ", "ಎಡ್ಜ್ ಕೇಸ್", "160", "shortfall", "edge case"],
    kn: "ಒಟ್ಟು ಕ್ಲಸ್ಟರ್ ಸಾಮರ್ಥ್ಯವು ಬೇಡಿಕೆಗಿಂತ ಕಡಿಮೆಯಾದರೆ (ಉದಾ: ಕೇವಲ 160 ಲಭ್ಯವಿದ್ದಾಗ), ಎಂಜಿನ್ ತಕ್ಷಣ **40-ಯುನಿಟ್ ಕೊರತೆ ಎಚ್ಚರಿಕೆ (Shortfall Alert)** ನೀಡುತ್ತದೆ (`Shortfall = max(0, D - Σa_i)`). ಖರೀದಿದಾರರಿಗೆ ಭಾಗಶಃ ಆರ್ಡರ್ ಸ್ವೀಕರಿಸುವ ಅಥವಾ 6 ದಿನಗಳ ಹೆಚ್ಚುವರಿ ಕಾಲಾವಕಾಶ ನೀಡುವ ಆಯ್ಕೆಗಳು ಲಭ್ಯವಾಗುತ್ತವೆ.",
    en: "If total cluster capacity drops below demand (e.g., 160 units available), our engine flags an immediate **40-unit Shortfall Alert** (`Shortfall = max(0, D - Σa_i)`), offering buyers two clear options: accept a 160-unit partial batch or extend delivery by 6 days to route an adjacent cluster.",
  },
  {
    id: "bulk",
    keywords: ["200", "ಬೃಹತ್", "ಕಾರ್ಪೊರೇಟ್", "ಹಂಚಿಕೆ", "ಆರ್ಡರ್", "bulk", "corporate", "allocation", "b2b"],
    kn: "ನಮ್ಮ 200 ಕಸೂತಿ ಶಾಲುಗಳ ಬೆಂಚ್‌ಮಾರ್ಕ್‌ನಲ್ಲಿ (20 ದಿನಗಳ ಗಡುವು), ಸೀಕ್ವೆನ್ಷಿಯಲ್ ಗ್ರೀಡಿ ಅಲ್ಗಾರಿದಮ್ ಹೀಗೆ ಹಂಚುತ್ತದೆ: **ಕುಶಲಕರ್ಮಿ A (80) + ಕುಶಲಕರ್ಮಿ B (70) + ಕುಶಲಕರ್ಮಿ C (50) = 200 / 200 ಯುನಿಟ್‌ಗಳು (100% ಪೂರ್ಣ)**. ಲೈವ್ ಪರೀಕ್ಷೆಗಾಗಿ /b2b ಕನ್ಸೋಲ್ ನೋಡಿ!",
    en: "In our 200-unit Kasuti benchmark (20-day deadline), our sequential greedy engine allocates: **Artisan A (80) + Artisan B (70) + Artisan C (50) = 200 / 200 units (100% fulfilled)**, reserving 50 units in standby buffers (10 in C, 40 in D). Test it live at /b2b!",
  },
  {
    id: "economics",
    keywords: ["75%", "ಕೂಲಿ", "ಡಿಬಿಟಿ", "dbt", "ಬ್ಯಾಂಕ್", "ಖಾತೆಗೆ", "ಬೆಲೆ", "ಹಣ", "ಶೇಕಡಾ", "ಲಾಭ", "8%", "wage", "price", "fee", "percentage", "payout"],
    kn: "ಕಲಾ ಸಮನ್ವಯದಲ್ಲಿ **75% ರಷ್ಟು ಹಣ ನೇರವಾಗಿ ಕುಶಲಕರ್ಮಿಗಳ ಆಧಾರ್ ಲಿಂಕ್ಡ್ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ (DBT / UPI)** ತಲುಪುತ್ತದೆ. 12% ಕಚ್ಚಾ ಸಾಮಗ್ರಿ ಮುಂಗಡ, 5% ಸ್ಥಳೀಯ SHG ಸಂಯೋಜನೆ, ಮತ್ತು ಕೇವಲ 8% ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಶುಲ್ಕ. ಒಟ್ಟಾರೆ **92% ಹಣ ಗ್ರಾಮೀಣ ಕ್ಲಸ್ಟರ್‌ನಲ್ಲೇ ಉಳಿಯುತ್ತದೆ**! /impact ಪುಟವನ್ನು ನೋಡಿ.",
    en: "On KalaSamanvaya, **75% of every rupee goes directly to the artisan's bank account** (e.g., ₹90,000 on a ₹1,20,000 B2B order, or ₹1,380 on a ₹1,850 Kasuti shawl). 12% is disbursed upfront for raw materials, 5% supports the SHG cluster lead, and 8% is the lean platform fee—keeping **92% inside the rural cluster** (/impact).",
  },
  {
    id: "voice",
    keywords: ["ಧ್ವನಿ", "ಮಾತನಾಡಿ", "ಕನ್ನಡ", "ತುಳು", "voice", "speech", "kn-in"],
    kn: "ಗ್ರಾಮೀಣ ಕುಶಲಕರ್ಮಿಗಳು /artisan/onboard ನಲ್ಲಿ ಕನ್ನಡ (`kn-IN`) ಅಥವಾ ತುಳು (`tcy`) ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ ಕಲಾಕೃತಿಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಬಹುದು. ಎಐ ತಂತ್ರಜ್ಞಾನವು ಕರಕುಶಲ ಪ್ರಕಾರ, ಸಂಖ್ಯೆ ಮತ್ತು ಬೆಲೆಯನ್ನು ತಾನಾಗಿಯೇ ಗುರುತಿಸುತ್ತದೆ.",
    en: "Rural crafters onboard at /artisan/onboard using spoken Kannada (`kn-IN`) or Coastal Tulu (`tcy`). They speak naturally (e.g., *\"ನನ್ನ ಬಳಿ 80 ಕಸೂತಿ ಶಾಲುಗಳಿವೆ, ಬೆಲೆ 600 ರೂಪಾಯಿ\"*) and our AI extracts craft type, units, and price with bilingual number displays like *'80 (ಎಂಬತ್ತು)'*.",
  },
  {
    id: "vision",
    keywords: ["ಫೋಟೋ", "ಕ್ಯಾಮರಾ", "ಸ್ಕ್ಯಾನ್", "ಚಿತ್ರ", "photo", "camera", "scan", "image"],
    kn: "/artisan/onboard ನಲ್ಲಿರುವ ಮಲ್ಟಿಮೋಡಲ್ ಎಐ ಸ್ಕ್ಯಾನರ್ ಮೂಲಕ ಕುಶಲಕರ್ಮಿಗಳು ಕಲಾಕೃತಿಯ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಬಹುದು. ವಿಷನ್ ಮಾಡೆಲ್ ಕಲಾ ಪ್ರಕಾರ, ವಸ್ತುಗಳು, ತಂತ್ರ ಮತ್ತು ನ್ಯಾಯಯುತ ಬೆಲೆಯನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಅಂದಾಜಿಸುತ್ತದೆ.",
    en: "Our Multimodal AI Craft Scanner at /artisan/onboard lets artisans upload or capture a craft photo. The vision pipeline identifies the craft category, raw materials, technique, and fair recommended pricing.",
  },
  {
    id: "gi",
    keywords: ["ಜಿಐ", "ಪಾಸ್‌ಪೋರ್ಟ್", "ಕ್ಯೂಆರ್", "ಹ್ಯಾಂಗ್‌ಟ್ಯಾಗ್", "gi", "passport", "qr", "hangtag"],
    kn: "ಪ್ರತಿಯೊಂದು ಅಧಿಕೃತ ಉತ್ಪನ್ನವು ಸ್ಕ್ಯಾನ್ ಮಾಡಬಹುದಾದ **GI ಕ್ರಾಫ್ಟ್ ಪಾಸ್‌ಪೋರ್ಟ್** ಮತ್ತು QR ಹ್ಯಾಂಗ್‌ಟ್ಯಾಗ್‌ನೊಂದಿಗೆ ಬರುತ್ತದೆ. ಇದರಲ್ಲಿ ಕಲೆಗಾರರ ಹೆಸರು, ಶ್ರಮದ ಗಂಟೆಗಳು, ನೈಜ ಕೂಲಿ ವಿವರ ಮತ್ತು ಕನ್ನಡ ಧ್ವನಿ ವಿವರಣೆ ಇರುತ್ತದೆ.",
    en: "Every authentic item includes a verifiable **GI Craft Passport** with a scannable QR hangtag and spoken Kannada provenance narration, showing maker details, labor hours, and wage transparency.",
  },
  {
    id: "crafts",
    keywords: ["ಕಲಾಕೃತಿ", "ವಸ್ತುಗಳು", "ಉತ್ಪನ್ನ", "ಕಸೂತಿ", "ಬೀಡು", "ಪಾಟರಿ", "ಬಿದರಿ", "ಯಕ್ಷಗಾನ", "craft", "product", "kasuti", "beedu", "pottery", "bidri", "yakshagana"],
    kn: "ಕಲಾ ಸಮನ್ವಯದಲ್ಲಿ ಕರ್ನಾಟಕದ 7 ಸಾಂಪ್ರದಾಯಿಕ ಕಲೆಗಳಿವೆ: (1) ಧಾರವಾಡ ಕಸೂತಿ ರೇಷ್ಮೆ ಶಾಲು, (2) ಉಡುಪಿ ಬೀಡು ಹುಲ್ಲಿನ ಬುಟ್ಟಿ, (3) ಖಾನಾಪುರ ಟೆರಾಕೋಟ ಮಡಿಕೆ, (4) ನವಲಗುಂದ ನವಿಲು ಶಾಲು, (5) ಬೀದರ್ ಬೆಳ್ಳಿ ಬಿದರಿ ಕಲೆ, (6) ಉಡುಪಿ ಜಿಐ ಕೈಮಗ್ಗ ಸೀರೆ, ಮತ್ತು (7) ಕರಾವಳಿ ಯಕ್ಷಗಾನ ಕಿರೀಟ. /marketplace ನಲ್ಲಿ ವೀಕ್ಷಿಸಿ!",
    en: "KalaSamanvaya features 7 authentic Karnataka craft traditions: (1) Dharwad Kasuti Silk Shawls, (2) Udupi Beedu Wildgrass Baskets, (3) Khanapur Terracotta Pottery, (4) Navalgund Peacock Stoles, (5) Bidar Silver Inlay Bidriware, (6) Udupi GI Handloom Cotton Sarees, and (7) Coastal Yakshagana Regalia & Kireeta. Browse them at /marketplace!",
  },
  {
    id: "shipping",
    keywords: ["ವಿತರಣೆ", "ವಾಪಸಾತಿ", "ರವಾನೆ", "ಶಿಪ್ಪಿಂಗ್", "shipping", "delivery", "return", "india post", "dnk"],
    kn: "ಆರ್ಡರ್‌ಗಳನ್ನು ಇಂಡಿಯಾ ಪೋಸ್ಟ್ ಸ್ಪೀಡ್ ಪೋಸ್ಟ್ ಮತ್ತು ಡಾಕ್ ಘರ್ ನಿರ್ಯಾತ್ ಕೇಂದ್ರ (DNK) ಮೂಲಕ ರವಾನಿಸಲಾಗುತ್ತದೆ (ಕರ್ನಾಟಕ: 2–4 ದಿನ, ಮೆಟ್ರೋ: 3–5 ದಿನ). ಸಾಗಾಣಿಕೆ ಹಾನಿಗೆ **7 ದಿನಗಳ ಕರಕುಶಲ ಗ್ಯಾರಂಟಿ** ಲಭ್ಯವಿದೆ. ವಿವರಗಳಿಗೆ /help?tab=shipping ನೋಡಿ.",
    en: "Orders are dispatched via India Post Speed Post and Dak Ghar Niryat Kendra (DNK) in 2–4 days (Karnataka) or 3–5 days (across India), backed by our **7-Day Handcrafted Transit Safe Guarantee** (/help?tab=shipping).",
  },
  {
    id: "privacy",
    keywords: ["ಗೌಪ್ಯತೆ", "ಭದ್ರತೆ", "privacy", "data", "security"],
    kn: "ಕಲಾ ಸಮನ್ವಯವು 100% ಜಾಹೀರಾತು ರಹಿತವಾಗಿದೆ. ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್‌ಗಳನ್ನು ಕೇವಲ ಕರಕುಶಲ ಪಟ್ಟಿ ರಚನೆಗೆ ತಾತ್ಕಾಲಿಕವಾಗಿ ಬಳಸಲಾಗುತ್ತದೆ. ವಿವರಗಳಿಗೆ /help?tab=privacy ನೋಡಿ.",
    en: "KalaSamanvaya is 100% ad-free with zero third-party ad tracking. Spoken voice audio is processed transiently for catalog extraction and never sold (/help?tab=privacy).",
  },
  {
    id: "contact",
    keywords: ["ಸಂಪರ್ಕ", "ಫೋನ್", "ಇಮೇಲ್", "ವಿಳಾಸ", "contact", "phone", "email", "address"],
    kn: "ಕಲಾ ಸಮನ್ವಯ ಕ್ಲಸ್ಟರ್ ಸಮನ್ವಯ ಡೆಸ್ಕ್: ದೂರವಾಣಿ: **+91 91138 09951**, ಇಮೇಲ್: **info@kalasamanvaya.in**, ವಿಳಾಸ: ಹೆರಿಟೇಜ್ ಕ್ರಾಫ್ಟ್ಸ್ ಸೆಂಟರ್, ಧಾರವಾಡ ಮತ್ತು ಉಡುಪಿ ಕ್ಲಸ್ಟರ್‌ಗಳು, ಕರ್ನಾಟಕ - 580001.",
    en: "Reach the KalaSamanvaya Cluster Coordination Desk at **+91 91138 09951** or **info@kalasamanvaya.in** (Heritage Crafts Center, Dharwad & Udupi Clusters, Karnataka - 580001, Mon–Sat 10:00 AM–7:30 PM).",
  },
];

const DEFAULT_FALLBACK = {
  kn: "ಕಲಾ ಸಮನ್ವಯವು (KalaSamanvaya) ಕರ್ನಾಟಕದ ಗ್ರಾಮೀಣ ಕುಶಲಕರ್ಮಿಗಳನ್ನು ಮತ್ತು ಬೃಹತ್ ಬೇಡಿಕೆಯನ್ನು (B2B & B2C) ಸಮನ್ವಯಗೊಳಿಸುವ ವೇದಿಕೆಯಾಗಿದೆ. 75% ನೇರ ಕೂಲಿ ಹಣ (DBT), ಧಾರವಾಡ ಕಸೂತಿ ಶಾಲುಗಳು, 200 ಯುನಿಟ್ ಅಲ್ಗಾರಿದಮ್ ಅಥವಾ ಧ್ವನಿ ನೊಂದಣಿಯ ಬಗ್ಗೆ ಯಾವುದೇ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ!",
  en: "Welcome to KalaSamanvaya (ಕಲಾ ಸಮನ್ವಯ)! We connect Karnataka's master craft clusters to corporate buyers and retail patrons with guaranteed multi-artisan fulfillment, native voice onboarding (kn-IN & tcy), and 75% direct maker wages. Ask about our allocation algorithm, 200-unit stress test, payouts, or crafts!",
};

export function getFallbackChatResponse(query: string, isKannada: boolean): string {
  const lower = query.toLowerCase();
  for (const rule of CHAT_INTENT_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return isKannada ? rule.kn : rule.en;
    }
  }
  return isKannada ? DEFAULT_FALLBACK.kn : DEFAULT_FALLBACK.en;
}

const ACTION_LINK_RULES: Array<{
  keywords: string[];
  href: string;
  icon: string;
  knLabel: string;
  enLabel: string;
}> = [
  {
    keywords: ["b2b", "corporate", "bulk", "200", "msi", "allocation", "rebalance", "ಬೃಹತ್", "ಹಂಚಿಕೆ"],
    href: "/b2b",
    icon: "b2b",
    knLabel: "B2B ಬೃಹತ್ ಕನ್ಸೋಲ್ ತೆರೆಯಿರಿ",
    enLabel: "Open B2B Bulk Console",
  },
  {
    keywords: ["voice", "onboard", "photo", "scanner", "camera", "ಧ್ವನಿ", "ನೊಂದಣಿ", "ಕ್ಯಾಮರಾ"],
    href: "/artisan/onboard",
    icon: "voice",
    knLabel: "ಕುಶಲಕರ್ಮಿಗಳ ಧ್ವನಿ ನೊಂದಣಿ",
    enLabel: "Open Artisan Voice Portal",
  },
  {
    keywords: ["impact", "wage", "fee", "8%", "75%", "economic", "ಕೂಲಿ", "ಲಾಭ"],
    href: "/impact",
    icon: "info",
    knLabel: "75% ನೇರ ಕೂಲಿ ಮಾದರಿ ವೀಕ್ಷಿಸಿ",
    enLabel: "View Fair-Wage Model",
  },
  {
    keywords: ["shipping", "return", "privacy", "terms", "policy", "help", "ವಿತರಣೆ", "ಗೌಪ್ಯತೆ"],
    href: "/help",
    icon: "info",
    knLabel: "ಸಹಾಯ & ನೀತಿಗಳನ್ನು ವೀಕ್ಷಿಸಿ",
    enLabel: "View Customer Care & Policies",
  },
  {
    keywords: ["inbox", "order accept", "work order", "ಇನ್‌ಬಾಕ್ಸ್"],
    href: "/artisan/inbox",
    icon: "shop",
    knLabel: "ಕುಶಲಕರ್ಮಿ ಇನ್‌ಬಾಕ್ಸ್ ತೆರೆಯಿರಿ",
    enLabel: "Open Artisan Inbox",
  },
];

function matchActionRule(text: string) {
  const lower = text.toLowerCase();
  return ACTION_LINK_RULES.find((rule) => rule.keywords.some((kw) => lower.includes(kw)));
}

export function resolveChatActionLink(
  query: string,
  response: string,
  isKannada: boolean
): ChatActionLink {
  const matched = matchActionRule(query) ?? matchActionRule(response);
  if (matched) {
    return {
      label: isKannada ? matched.knLabel : matched.enLabel,
      href: matched.href,
      icon: matched.icon,
    };
  }

  return {
    label: isKannada ? "ಕರಕುಶಲ ಮಳಿಗೆ ವೀಕ್ಷಿಸಿ" : "Explore Handcrafted Store",
    href: "/marketplace",
    icon: "shop",
  };
}
