import { MongoClient } from "mongodb";
import dns from "node:dns";

async function migrate() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.log("[db:migrate] MONGODB_URI is not set; skipping remote MongoDB migration (in-memory fallback active).");
    process.exit(0);
  }

  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch {
    // Ignore restricted DNS environments
  }

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });

  try {
    await client.connect();
    const db = client.db("kalasamanvaya");
    const migrationsCol = db.collection("schema_migrations");
    const productsCol = db.collection("products");
    const ordersCol = db.collection("orders");

    await Promise.all([
      migrationsCol.createIndex({ version: 1 }, { unique: true }),
      productsCol.createIndex({ id: 1 }, { unique: true }),
      productsCol.createIndex({ craftType: 1 }),
      ordersCol.createIndex({ orderId: 1 }, { unique: true }),
      ordersCol.createIndex({ createdAt: -1 }),
    ]);

    await migrationsCol.updateOne(
      { version: 1 },
      {
        $set: {
          version: 1,
          name: "initial_indexes_and_curated_catalog",
          appliedAt: new Date().toISOString(),
        },
      },
      { upsert: true }
    );

    console.log("[db:migrate] MongoDB indexes and schema_migrations v1 verified successfully.");
  } finally {
    await client.close();
  }
}

migrate().catch((err) => {
  console.error("[db:migrate] Migration failed:", err);
  process.exit(1);
});
