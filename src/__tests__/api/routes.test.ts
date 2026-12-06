import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getAllocate, POST as postAllocate } from "@/app/api/allocate/route";
import { POST as postReallocate } from "@/app/api/reallocate/route";
import { GET as getChat, POST as postChat } from "@/app/api/chat/route";
import { POST as postVision } from "@/app/api/craft-vision/route";
import { GET as getTts } from "@/app/api/tts/route";
import { GET as getProducts, POST as postProducts, DELETE as deleteProducts } from "@/app/api/products/route";
import { GET as getOrders, POST as postOrders } from "@/app/api/orders/route";
import { clearTtsCache } from "@/lib/voice/ttsProvider";

describe("API Route Handlers Integration", () => {
  beforeEach(() => {
    clearTtsCache();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_CLOUD_TTS_API_KEY;
    delete process.env.ENABLE_LEGACY_TRANSLATE_TTS;
    vi.restoreAllMocks();
  });

  it("GET /api/health returns healthy operational status", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("healthy");
    expect(body.database.mode).toBe("in-memory-fallback");
  });

  it("GET & POST /api/allocate handle benchmark and shortfall scenarios", async () => {
    const res200 = await getAllocate(new Request("http://localhost/api/allocate"));
    expect(res200.status).toBe(200);
    const data200 = await res200.json();
    expect(data200.totalAllocated).toBe(200);
    expect(data200.shortfall).toBe(0);

    const res160 = await getAllocate(
      new Request("http://localhost/api/allocate?scenario=shortfall")
    );
    const data160 = await res160.json();
    expect(data160.totalAllocated).toBe(160);
    expect(data160.shortfall).toBe(40);
    expect(data160.shortfallDetected).toBe(true);

    const postRes = await postAllocate(
      new Request("http://localhost/api/allocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ craft: "Kasuti", requiredQuantity: 100 }),
      })
    );
    const postData = await postRes.json();
    expect(postData.totalAllocated).toBe(100);
  });

  it("POST /api/reallocate recovers artisan dropout shock", async () => {
    const res = await postReallocate(
      new Request("http://localhost/api/reallocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: "ORD-200-KASUTI",
          adjustments: [{ artisanId: "art-kasuti-01", newCapacity: 40 }],
        }),
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.recoverySummary.deficitRecovered).toBe(40);
    expect(data.recoverySummary.isCompletelyRecovered).toBe(true);
  });

  it("GET & POST /api/chat return prompt version and fallback answer", async () => {
    const statusRes = await getChat();
    const statusData = await statusRes.json();
    expect(statusData.status).toBe("online");
    expect(statusData.promptVersion).toBeTruthy();

    const emptyRes = await postChat(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "   " }),
      })
    );
    expect(emptyRes.status).toBe(400);

    const chatRes = await postChat(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "How does 75% artisan wage work?", language: "en" }),
      })
    );
    expect(chatRes.status).toBe(200);
    const chatData = await chatRes.json();
    expect(chatData.success).toBe(true);
    expect(chatData.response).toContain("75%");
    expect(chatData.actionLink.href).toBe("/impact");
  });

  it("POST /api/craft-vision validates input and marks fallback metadata", async () => {
    const badRes = await postVision(
      new Request("http://localhost/api/craft-vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(badRes.status).toBe(400);

    const okRes = await postVision(
      new Request("http://localhost/api/craft-vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: "data:image/jpeg;base64,AAAA", filename: "kasuti.jpg" }),
      })
    );
    expect(okRes.status).toBe(200);
    const okData = await okRes.json();
    expect(okData.isFallback).toBe(true);
    expect(okData.craftData.craft).toBe("Kasuti");
  });

  it("GET /api/tts returns 400 on missing text and 503 when providers are unavailable", async () => {
    const badRes = await getTts(new Request("http://localhost/api/tts"));
    expect(badRes.status).toBe(400);

    process.env.ENABLE_LEGACY_TRANSLATE_TTS = "false";
    const unavailableRes = await getTts(new Request("http://localhost/api/tts?lang=en&text=Hello"));
    expect(unavailableRes.status).toBe(503);
    const body = await unavailableRes.json();
    expect(body.fallbackMode).toBe("browser-speech-synthesis");
  });

  it("CRUD flow works across /api/products and /api/orders in memory fallback", async () => {
    const createProd = await postProducts(
      new Request("http://localhost/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Artisan Verification Kasuti Piece",
          craftType: "Kasuti",
          priceINR: 1000,
          quantity: 5,
        }),
      })
    );
    expect(createProd.status).toBe(200);
    const prodData = await createProd.json();
    const createdId = prodData.product.id;

    const listProds = await getProducts(new Request("http://localhost/api/products"));
    const listData = await listProds.json();
    expect(listData.products.some((p: { id: string }) => p.id === createdId)).toBe(true);

    const createOrderRes = await postOrders(
      new Request("http://localhost/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: createdId, quantity: 2 }),
      })
    );
    expect(createOrderRes.status).toBe(200);
    const orderData = await createOrderRes.json();
    expect(orderData.order.totalAmountINR).toBe(2000);

    const ordersListRes = await getOrders();
    const ordersListData = await ordersListRes.json();
    expect(ordersListData.orders.length).toBeGreaterThan(0);

    const delProd = await deleteProducts(
      new Request(`http://localhost/api/products?id=${encodeURIComponent(createdId)}`, {
        method: "DELETE",
      })
    );
    expect(delProd.status).toBe(200);
  });
});
