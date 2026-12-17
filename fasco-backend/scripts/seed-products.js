import "dotenv/config"
import { baseProducts } from "../src/data/catalog.js"
import { closeDb, getDb, getMongoDbName, isMongoConfigured } from "../src/db.js"
import { buildSeedDocument, ensureProductIndexes } from "../src/models/product.js"

if (!isMongoConfigured()) {
  console.error("MONGODB_URI is required. Add it to fasco-backend/.env first.")
  process.exit(1)
}

const now = new Date()

try {
  const db = await getDb()
  const products = db.collection("products")

  await ensureProductIndexes(products)

  const operations = baseProducts.map((product) => ({
    updateOne: {
      filter: { id: product.id },
      update: { $setOnInsert: buildSeedDocument(product, now) },
      upsert: true,
    },
  }))

  const result = await products.bulkWrite(operations, { ordered: false })

  console.log(`Seed finished for database "${getMongoDbName()}".`)
  console.log(`  Inserted: ${result.upsertedCount}`)
  console.log(`  Already present (left untouched): ${result.matchedCount}`)
  console.log("Existing admin edits, archived products, and deleted products were not changed.")
} catch (error) {
  console.error(`Seed failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await closeDb()
}
