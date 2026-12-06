import { ARTISAN_PRODUCTS, ArtisanProduct } from "./products";
import { getMongoDb } from "./mongodb";
import { ensureDatabaseMigrated } from "./migrations";

export interface OrderItem {
  productId: string;
  productTitle: string;
  craftType: string;
  quantity: number;
  unitPriceINR: number;
  totalPriceINR: number;
  artisanName: string;
  artisanPayoutINR: number;
}

export interface CustomerOrder {
  orderId: string;
  createdAt: string;
  buyerName: string;
  buyerPhone: string;
  deliveryDistrict: string;
  deliveryAddress: string;
  paymentMethod: "UPI" | "CARD" | "COD";
  status: "PLACED" | "CONFIRMED" | "DISPATCHED" | "DELIVERED";
  items: OrderItem[];
  totalAmountINR: number;
  totalArtisanPayoutINR: number;
}

const READ_CACHE_TTL_MS = 30_000;

interface GlobalDatabase {
  products: ArtisanProduct[];
  orders: CustomerOrder[];
  isMongoInitialized: boolean;
  productsCacheExpiresAt: number;
  ordersCacheExpiresAt: number;
}

const globalForDb = globalThis as unknown as {
  kalaSamanvayaDb?: GlobalDatabase;
};

if (!globalForDb.kalaSamanvayaDb) {
  globalForDb.kalaSamanvayaDb = {
    products: [...ARTISAN_PRODUCTS],
    orders: [
      {
        orderId: "KS-892104",
        createdAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
        buyerName: "Dr. Sandeep Hegde",
        buyerPhone: "+91 94481 23456",
        deliveryDistrict: "Bengaluru Urban",
        deliveryAddress: "12th Cross, Indiranagar, Bengaluru",
        paymentMethod: "UPI",
        status: "CONFIRMED",
        items: [
          {
            productId: "prod-kasuti-01",
            productTitle: "Dharwad Heritage Kasuti Silk Shawl",
            craftType: "Kasuti",
            quantity: 1,
            unitPriceINR: 1850,
            totalPriceINR: 1850,
            artisanName: "Savita Naik",
            artisanPayoutINR: 1380,
          },
        ],
        totalAmountINR: 1850,
        totalArtisanPayoutINR: 1380,
      },
      {
        orderId: "KS-741902",
        createdAt: new Date(Date.now() - 3600 * 1000 * 18).toISOString(),
        buyerName: "Meera Bhat",
        buyerPhone: "+91 98860 98765",
        deliveryDistrict: "Mysuru",
        deliveryAddress: "Gokulam 3rd Stage, Mysuru",
        paymentMethod: "CARD",
        status: "DISPATCHED",
        items: [
          {
            productId: "prod-beedu-01",
            productTitle: "Uttara Kannada Beedu Bamboo Storage Hamper",
            craftType: "Beedu",
            quantity: 2,
            unitPriceINR: 950,
            totalPriceINR: 1900,
            artisanName: "Malleshi Gowda",
            artisanPayoutINR: 1420,
          },
        ],
        totalAmountINR: 1900,
        totalArtisanPayoutINR: 1420,
      },
    ],
    isMongoInitialized: false,
    productsCacheExpiresAt: 0,
    ordersCacheExpiresAt: 0,
  };
}

export const db = globalForDb.kalaSamanvayaDb;

function sanitizeAndSortProducts(list: ArtisanProduct[]): ArtisanProduct[] {
  const seenTitles = new Set<string>();
  const deduped: ArtisanProduct[] = [];

  for (const p of list) {
    const normTitle = (p.title || "").trim().toLowerCase();
    if (!seenTitles.has(normTitle)) {
      seenTitles.add(normTitle);
      deduped.push(p);
    }
  }

  const officialMap = new Map(ARTISAN_PRODUCTS.map((p, idx) => [p.id, idx + 10]));
  deduped.sort((a, b) => {
    const rankA = officialMap.get(a.id) ?? 0;
    const rankB = officialMap.get(b.id) ?? 0;
    return rankA - rankB;
  });

  return deduped;
}

export async function getAllProducts(): Promise<ArtisanProduct[]> {
  if (db.isMongoInitialized && Date.now() < db.productsCacheExpiresAt && db.products.length > 0) {
    return db.products;
  }

  try {
    const mongo = await getMongoDb();
    if (mongo) {
      await ensureDatabaseMigrated(mongo);
      const collection = mongo.collection<ArtisanProduct>("products");
      const mongoProducts = await collection.find({}).toArray();

      if (mongoProducts.length > 0) {
        const sorted = sanitizeAndSortProducts(mongoProducts);
        db.products = sorted;
        db.isMongoInitialized = true;
        db.productsCacheExpiresAt = Date.now() + READ_CACHE_TTL_MS;
        return sorted;
      }
    }
  } catch (err) {
    console.warn("MongoDB read failed, using memory fallback:", err);
  }

  return db.products.filter(
    (p) => !p.title.toLowerCase().includes("test") && !p.id.toLowerCase().startsWith("prod-test")
  );
}

export async function getProductById(id: string): Promise<ArtisanProduct | undefined> {
  const cached = db.products.find((p) => p.id === id);
  if (cached && Date.now() < db.productsCacheExpiresAt) {
    return cached;
  }

  try {
    const mongo = await getMongoDb();
    if (mongo) {
      const prod = await mongo.collection<ArtisanProduct>("products").findOne({ id });
      if (prod) return prod;
    }
  } catch {
    // Fallback to memory
  }
  return cached;
}

export async function addProduct(product: ArtisanProduct): Promise<ArtisanProduct> {
  db.products.unshift(product);
  db.productsCacheExpiresAt = 0;

  try {
    const mongo = await getMongoDb();
    if (mongo) {
      await ensureDatabaseMigrated(mongo);
      await mongo.collection("products").insertOne(product as never);
    }
  } catch (err) {
    console.warn("MongoDB write failed, preserved in memory:", err);
  }
  return product;
}

export async function deleteProduct(id: string): Promise<boolean> {
  db.products = db.products.filter((p) => p.id !== id);
  db.productsCacheExpiresAt = 0;

  try {
    const mongo = await getMongoDb();
    if (mongo) {
      await mongo.collection("products").deleteOne({ id });
      return true;
    }
  } catch (err) {
    console.warn("MongoDB delete failed:", err);
  }
  return true;
}

export async function getAllOrders(): Promise<CustomerOrder[]> {
  if (db.isMongoInitialized && Date.now() < db.ordersCacheExpiresAt && db.orders.length > 0) {
    return db.orders;
  }

  try {
    const mongo = await getMongoDb();
    if (mongo) {
      await ensureDatabaseMigrated(mongo);
      const collection = mongo.collection<CustomerOrder>("orders");
      const count = await collection.countDocuments();
      if (count === 0 && db.orders.length > 0) {
        await collection.insertMany(db.orders as never);
      }
      const mongoOrders = await collection.find({}).sort({ createdAt: -1, _id: -1 }).toArray();
      if (mongoOrders.length > 0) {
        db.orders = mongoOrders;
        db.isMongoInitialized = true;
        db.ordersCacheExpiresAt = Date.now() + READ_CACHE_TTL_MS;
        return mongoOrders;
      }
    }
  } catch (err) {
    console.warn("MongoDB orders read failed, using memory fallback:", err);
  }
  return db.orders;
}

export async function createOrder(order: CustomerOrder): Promise<CustomerOrder> {
  db.orders.unshift(order);
  db.ordersCacheExpiresAt = 0;
  db.productsCacheExpiresAt = 0;

  for (const item of order.items) {
    const prod = db.products.find((p) => p.id === item.productId);
    if (prod && prod.stockAvailable >= item.quantity) {
      prod.stockAvailable -= item.quantity;
    }
  }

  try {
    const mongo = await getMongoDb();
    if (mongo) {
      await ensureDatabaseMigrated(mongo);
      await mongo.collection("orders").insertOne(order as never);
      for (const item of order.items) {
        await mongo.collection("products").updateOne(
          { id: item.productId },
          { $inc: { stockAvailable: -item.quantity } }
        );
      }
    }
  } catch (err) {
    console.warn("MongoDB order save failed, preserved in memory:", err);
  }
  return order;
}
