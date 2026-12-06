import { describe, it, expect } from "vitest";
import { calculateMatchScore } from "@/lib/engine/scoring";
import { allocateBulkOrder } from "@/lib/engine/allocator";
import { recalculateAllocation } from "@/lib/engine/recalculator";
import { MOCK_ARTISANS } from "@/lib/db/mockData";
import { BulkOrderRequirement } from "@/lib/engine/types";

const KASUTI_200_ORDER: BulkOrderRequirement = {
  orderId: "ORD-200-KASUTI",
  craft: "Kasuti",
  requiredQuantity: 200,
  deliveryDeadlineDays: 30,
  destinationDistrict: "Bengaluru",
  budgetPerUnitINR: 1600,
};

describe("Match Scoring Index (MSI)", () => {
  it("computes bounded weighted scores using 0.45*A + 0.35*T + 0.20*L", () => {
    const artisan = MOCK_ARTISANS[0];
    const score = calculateMatchScore(artisan, KASUTI_200_ORDER);

    expect(score.availabilityScore).toBeGreaterThanOrEqual(0);
    expect(score.availabilityScore).toBeLessThanOrEqual(1);
    expect(score.turnaroundScore).toBeGreaterThan(0.6);
    expect(score.locationScore).toBeGreaterThanOrEqual(0.2);

    const recomputed = Number(
      (
        0.45 * score.availabilityScore +
        0.35 * score.turnaroundScore +
        0.2 * score.locationScore
      ).toFixed(4)
    );
    expect(score.compositeScore).toBeCloseTo(recomputed, 3);
  });

  it("penalizes turnaround when artisan lead time exceeds deadline", () => {
    const slowArtisan = { ...MOCK_ARTISANS[0], leadTimeDays: 45 };
    const fastArtisan = { ...MOCK_ARTISANS[0], leadTimeDays: 10 };

    const slowScore = calculateMatchScore(slowArtisan, KASUTI_200_ORDER);
    const fastScore = calculateMatchScore(fastArtisan, KASUTI_200_ORDER);

    expect(slowScore.turnaroundScore).toBeLessThan(0.5);
    expect(fastScore.turnaroundScore).toBeGreaterThan(slowScore.turnaroundScore);
  });

  it("handles zero total monthly capacity safely without NaN", () => {
    const zeroCapArtisan = {
      ...MOCK_ARTISANS[0],
      totalMonthlyCapacity: 0,
      availableCapacity: 0,
    };
    const score = calculateMatchScore(zeroCapArtisan, KASUTI_200_ORDER);
    expect(score.availabilityScore).toBe(0);
    expect(Number.isNaN(score.compositeScore)).toBe(false);
  });
});

describe("Sequential Greedy Bulk Allocator", () => {
  it("fulfills 200-unit Kasuti benchmark across top artisans and tracks standby buffer", () => {
    const result = allocateBulkOrder(MOCK_ARTISANS, KASUTI_200_ORDER);

    expect(result.craftRequested).toBe("Kasuti");
    expect(result.targetQuantity).toBe(200);
    expect(result.totalAllocated).toBe(200);
    expect(result.shortfall).toBe(0);
    expect(result.isFullyFulfilled).toBe(true);

    // Hard craft filter: only Kasuti artisans allocated
    const allocatedIds = result.allocations.map((a) => a.artisanId);
    expect(allocatedIds.every((id) => id.startsWith("art-kasuti-"))).toBe(true);
    expect(result.allocations[0].artisanId).toBe("art-kasuti-01");
    expect(result.allocations[0].allocatedUnits).toBe(80);
    expect(result.standbyArtisans.length).toBeGreaterThanOrEqual(2);
  });

  it("detects exact shortfall when cluster capacity is capped at 160 units", () => {
    const cappedArtisans = MOCK_ARTISANS.map((a) => {
      if (a.id === "art-kasuti-01") return { ...a, availableCapacity: 60 };
      if (a.id === "art-kasuti-02") return { ...a, availableCapacity: 50 };
      if (a.id === "art-kasuti-03") return { ...a, availableCapacity: 50 };
      if (a.id === "art-kasuti-04") return { ...a, availableCapacity: 0 };
      return a;
    });

    const result = allocateBulkOrder(cappedArtisans, KASUTI_200_ORDER);
    expect(result.totalAllocated).toBe(160);
    expect(result.shortfall).toBe(40);
    expect(result.isFullyFulfilled).toBe(false);
  });
});

describe("Dynamic Standby Recalculation Engine", () => {
  it("recovers 40-unit Artisan A capacity shock using buffer + standby artisan", () => {
    const recovery = recalculateAllocation(MOCK_ARTISANS, KASUTI_200_ORDER, [
      { artisanId: "art-kasuti-01", newCapacity: 40, reason: "Illness" },
    ]);

    expect(recovery.recoverySummary.deficitCaused).toBe(40);
    expect(recovery.recoverySummary.deficitRecovered).toBe(40);
    expect(recovery.recoverySummary.isCompletelyRecovered).toBe(true);
    expect(recovery.updatedResult.totalAllocated).toBe(200);
    expect(recovery.updatedResult.shortfall).toBe(0);

    const artisanA = recovery.updatedResult.allocations.find((a) => a.artisanId === "art-kasuti-01");
    const artisanD = recovery.updatedResult.allocations.find((a) => a.artisanId === "art-kasuti-04");
    expect(artisanA?.allocatedUnits).toBe(40);
    expect(artisanD?.allocatedUnits).toBe(30);
  });

  it("reports partial recovery when combined capacity cannot absorb the shock", () => {
    const recovery = recalculateAllocation(MOCK_ARTISANS, KASUTI_200_ORDER, [
      { artisanId: "art-kasuti-01", newCapacity: 0 },
      { artisanId: "art-kasuti-04", newCapacity: 0 },
    ]);

    expect(recovery.recoverySummary.isCompletelyRecovered).toBe(false);
    expect(recovery.updatedResult.shortfall).toBeGreaterThan(0);
  });
});
