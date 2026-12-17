import assert from "node:assert/strict"
import { after, before, beforeEach, test } from "node:test"
import express from "express"
import createProductRouter from "../src/routes/products.js"

let server
let baseUrl
const products = []

const validProduct = {
  brand: "Fasco",
  name: "Test Jacket",
  price: 80,
  image: "https://example.com/jacket.jpg",
  category: "women",
  collection: "new_arrivals",
  tag: "Jacket",
}

function matches(document, filter) {
  return Object.entries(filter || {}).every(([key, value]) => {
    if (value && typeof value === "object" && "$ne" in value) {
      return document[key] !== value.$ne
    }
    return document[key] === value
  })
}

const fakeCollection = {
  async createIndex() {},
  find(filter = {}) {
    let documents = products.filter((document) => matches(document, filter))

    const cursor = {
      sort(spec = {}) {
        documents = [...documents].sort((left, right) => {
          if (spec.isArchived === 1) {
            return (
              Number(left.isArchived) - Number(right.isArchived) ||
              left.id - right.id
            )
          }
          return (left.id - right.id) * (spec.id || 1)
        })
        return this
      },
      limit(count) {
        documents = documents.slice(0, count)
        return this
      },
      async toArray() {
        return documents
      },
      async next() {
        return documents[0] || null
      },
    }

    return cursor
  },
  async insertOne(document) {
    products.push(document)
    return { insertedId: document._id }
  },
  async findOne(filter) {
    return products.find((document) => matches(document, filter)) || null
  },
  async updateOne(filter, update) {
    const document = products.find((entry) => matches(entry, filter))

    if (!document) return { matchedCount: 0 }

    Object.assign(document, update.$set || {})
    return { matchedCount: 1 }
  },
  async findOneAndUpdate(filter, update) {
    const document = products.find((entry) => matches(entry, filter))

    if (!document) return { value: null }

    Object.assign(document, update.$set || {})
    return { value: document }
  },
}

before(async () => {
  const app = express()
  app.use(express.json())
  app.use(
    "/api/products",
    createProductRouter({
      getCollection: async () => fakeCollection,
    }),
  )
  app.use((error, req, res, next) => {
    res.status(500).json({ error: "Internal server error" })
  })

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`
      resolve()
    })
  })
})

beforeEach(() => {
  products.length = 0
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
})

async function request(path, { method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => null)

  return { status: response.status, body: data }
}

test("anyone can list the admin product feed", async () => {
  const { status, body } = await request("/api/products/admin/all")

  assert.equal(status, 200)
  assert.deepEqual(body.products, [])
})

test("anyone can create, update, and delete products", async () => {
  const created = await request("/api/products", {
    method: "POST",
    body: validProduct,
  })
  assert.equal(created.status, 201)
  assert.equal(created.body.product.id, 1)
  assert.equal(created.body.product.name, "Test Jacket")

  const updated = await request("/api/products/1", {
    method: "PUT",
    body: { name: "Updated Jacket" },
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.body.product.name, "Updated Jacket")

  const removed = await request("/api/products/1", { method: "DELETE" })
  assert.equal(removed.status, 200)
  assert.equal(removed.body.archived, true)

  const feed = await request("/api/products/admin/all")
  assert.equal(feed.status, 200)
  assert.equal(feed.body.products.length, 1)
  assert.equal(feed.body.products[0].isArchived, true)
})

test("invalid products still return field errors", async () => {
  const { status, body } = await request("/api/products", {
    method: "POST",
    body: {},
  })

  assert.equal(status, 400)
  assert.equal(body.error, "Validation failed")
  assert.ok(body.fields.brand)
  assert.ok(body.fields.name)
})
