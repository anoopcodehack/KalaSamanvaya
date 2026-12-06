import { describe, it, expect } from "vitest";
import { toKannadaDigits, numberToKannadaWords } from "@/lib/voice/kannadaNumbers";
import { parseKannadaTranscript } from "@/lib/voice/kannadaKeywords";

describe("Kannada Number Utilities", () => {
  it("transliterates ASCII digits to Kannada numerals", () => {
    expect(toKannadaDigits(2026)).toBe("೨೦೨೬");
    expect(toKannadaDigits("80")).toBe("೮೦");
  });

  it("converts integers to Kannada number words", () => {
    expect(numberToKannadaWords(0)).toBe("ಸೊನ್ನೆ");
    expect(numberToKannadaWords(80)).toBe("ಎಂಬತ್ತು");
    expect(numberToKannadaWords(1850)).toContain("ಸಾವಿರ");
  });
});

describe("Multilingual Voice Transcript Parser", () => {
  it("extracts craft, quantity, price, and lead time from pure Kannada", () => {
    const res = parseKannadaTranscript(
      "ನಮ್ಮಲ್ಲಿ 50 ಬೀಡು ಬುಟ್ಟಿಗಳಿವೆ ಬೆಲೆ 450 ರೂಪಾಯಿ 10 ದಿನಗಳಲ್ಲಿ ನೀಡುತ್ತೇವೆ",
      "kn"
    );
    expect(res.craft).toBe("Beedu");
    expect(res.quantity).toBe(50);
    expect(res.pricePerUnitINR).toBe(450);
    expect(res.leadTimeDays).toBe(10);
    expect(res.totalValueINR).toBe(22500);
  });

  it("parses Coastal Tulu transcripts accurately", () => {
    const res = parseKannadaTranscript(
      "ಬೀಡುದ ಬುಟ್ಟಿ 40 ಉಂಡು ಒಂಜೆಕ್ ಬೆಲೆ 450 ರುಪಾಯಿ 7 ದಿನೊಟು ಕೊರ್ಪ",
      "tcy"
    );
    expect(res.craft).toBe("Beedu");
    expect(res.quantity).toBe(40);
    expect(res.pricePerUnitINR).toBe(450);
    expect(res.leadTimeDays).toBe(7);
  });

  it("parses Kanglish transliteration transcripts accurately", () => {
    const res = parseKannadaTranscript(
      "nammalli 80 kasuti shalugalive 600 rupayi 15 days",
      "kn"
    );
    expect(res.craft).toBe("Kasuti");
    expect(res.quantity).toBe(80);
    expect(res.pricePerUnitINR).toBe(600);
    expect(res.leadTimeDays).toBe(15);
  });
});
