import { MongoClient } from "mongodb"

let client
let db

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI)
}

export function getMongoUri() {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error("MONGODB_URI is not configured")
  }

  return uri
}

export function getMongoDbName() {
  return process.env.MONGODB_DB || "fasco"
}

export async function getDb() {
  if (!isMongoConfigured()) {
    throw new Error("MONGODB_URI is not configured")
  }

  if (!client) {
    client = new MongoClient(getMongoUri())
    await client.connect()
  }

  if (!db) {
    db = client.db(getMongoDbName())
  }

  return db
}

export async function getProductsCollection() {
  const database = await getDb()
  return database.collection("products")
}

export async function getTryOnsCollection() {
  const database = await getDb()
  return database.collection("tryOns")
}

export async function getOrdersCollection() {
  const database = await getDb()
  return database.collection("orders")
}

export async function closeDb() {
  if (client) {
    await client.close()
    client = undefined
    db = undefined
  }
}
