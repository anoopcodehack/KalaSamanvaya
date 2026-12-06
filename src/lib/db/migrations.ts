import { Db } from "mongodb";
import { ARTISAN_PRODUCTS, ArtisanProduct } from "./products";

export const CURRENT_SCHEMA_VERSION = 1;

interface MigrationRecord {
  version: number;
  name: string;
  appliedAt: string;
}

let inFlightMigration: Promise<void> | null = null;
let migrationDoneInProcess = false;

/**
 * Idempotent database schema/index migration and seed runner.
 * Executes at most once per server process (and records version in `schema_migrations`),
 * eliminating per-request upsert/delete overhead on read endpoints.
 */
export async function ensureDatabaseMigrated(mongo: Db): Promise<void> {
  if (migrationDoneInProcess) return;
  if (inFlightMigration) return inFlightMigration;

  inFlightMigration = (async () => {
    try {
      const migrationsCol = mongo.collection<MigrationRecord>("schema_migrations");
      const productsCol = mongo.collection<ArtisanProduct>("products");
      const ordersCol = mongo.collection("orders");

      // Ensure indexes idempotently
      await Promise.all([
        migrationsCol.createIndex({ version: 1 }, { unique: true }),
        productsCol.createIndex({ id: 1 }, { unique: true }),
        productsCol.createIndex({ craftType: 1 }),
        ordersCol.createIndex({ orderId: 1 }, { unique: true }),
        ordersCol.createIndex({ createdAt: -1 }),
      ]);

      const existing = await migrationsCol.findOne({ version: CURRENT_SCHEMA_VERSION });
      if (!existing) {
        // Sync curated artisan catalog
        for (const p of ARTISAN_PRODUCTS) {
          await productsCol.updateOne({ id: p.id }, { $set: p }, { upsert: true });
        }

        // Purge legacy stale fixture records if present
        const validIds = ARTISAN_PRODUCTS.map((p) => p.id);
        await productsCol.deleteMany({
          $or: [
            { imageUrl: { $regex: "images.unsplash.com" } },
            { title: { $regex: "Test|Mohammad Abdul Rauf|Container|Basavaraj Kumbhar", $options: "i" } },
            { id: { $regex: "^prod-test", $options: "i" } },
            { id: { $nin: validIds }, priceINR: { $in: [3400, 1200] } },
          ],
        });

        await migrationsCol.updateOne(
          { version: CURRENT_SCHEMA_VERSION },
          {
            $set: {
              version: CURRENT_SCHEMA_VERSION,
              name: "initial_indexes_and_curated_catalog",
              appliedAt: new Date().toISOString(),
            },
          },
          { upsert: true }
        );
      }

      migrationDoneInProcess = true;
    } finally {
      inFlightMigration = null;
    }
  })();

  return inFlightMigration;
}

export function resetMigrationStateForTesting(): void {
  migrationDoneInProcess = false;
  inFlightMigration = null;
}
