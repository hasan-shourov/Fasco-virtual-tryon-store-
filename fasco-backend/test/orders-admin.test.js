import assert from "node:assert/strict"
import { after, before, beforeEach, test } from "node:test"
import express from "express"
import { createAuthMiddleware } from "../src/middleware/auth.js"
import createOrdersRouter from "../src/routes/orders.js"

let server
let baseUrl
let state

function getPath(document, path) {
  return path.split(".").reduce((value, key) => value?.[key], document)
}

function matches(document, filter = {}) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === "$or") {
      return value.some((clause) => matches(document, clause))
    }

    const actual = getPath(document, key)

    if (value instanceof RegExp) {
      return value.test(String(actual ?? ""))
    }

    if (value && typeof value === "object" && !(value instanceof Date)) {
      if ("$ne" in value) return actual !== value.$ne
      if ("$in" in value) return value.$in.includes(actual)
      if ("$gte" in value) return new Date(actual) >= new Date(value.$gte)
      if ("$lte" in value) return new Date(actual) <= new Date(value.$lte)
    }

    return actual === value
  })
}

function comparable(value) {
  if (value instanceof Date) return value.getTime()
  if (typeof value === "number") return value
  return String(value ?? "")
}

function applyUpdate(document, update) {
  if (update.$set) Object.assign(document, update.$set)
  if (update.$push) {
    for (const [key, value] of Object.entries(update.$push)) {
      if (!Array.isArray(document[key])) document[key] = []
      document[key].push(value)
    }
  }
}

function createFakeCollection(initial = []) {
  const documents = initial.map((document) => ({ ...document }))

  return {
    documents,
    async createIndex() {},
    async countDocuments(filter = {}) {
      return documents.filter((document) => matches(document, filter)).length
    },
    async findOne(filter) {
      return documents.find((document) => matches(document, filter)) || null
    },
    find(filter = {}) {
      let found = documents.filter((document) => matches(document, filter))

      const cursor = {
        sort(spec = {}) {
          found = [...found].sort((left, right) => {
            for (const [key, direction] of Object.entries(spec)) {
              const a = comparable(getPath(left, key))
              const b = comparable(getPath(right, key))
              if (a < b) return -1 * direction
              if (a > b) return 1 * direction
            }
            return 0
          })
          return this
        },
        skip(count) {
          found = found.slice(count)
          return this
        },
        limit(count) {
          found = found.slice(0, count)
          return this
        },
        async toArray() {
          return found
        },
      }

      return cursor
    },
    async insertOne(document) {
      documents.push({ ...document })
      return { insertedId: document.paymentAttemptId }
    },
    async updateOne(filter, update) {
      const document = documents.find((entry) => matches(entry, filter))
      if (!document) return { matchedCount: 0 }
      applyUpdate(document, update)
      return { matchedCount: 1 }
    },
    async findOneAndUpdate(filter, update) {
      const document = documents.find((entry) => matches(entry, filter))
      if (!document) return { value: null }
      applyUpdate(document, update)
      return { value: document }
    },
  }
}

function makeOrder(overrides = {}) {
  const createdAt = new Date("2026-01-01T00:00:00.000Z")

  return {
    paymentAttemptId: "attempt-default-1",
    invoiceNumber: "FS-DEFAULT-1",
    ownerUid: "user-1",
    ownerEmail: "ayesha@example.com",
    status: "paid",
    fulfillmentStatus: "unfulfilled",
    currency: "BDT",
    items: [
      {
        productId: 1,
        name: "Test Jacket",
        image: "https://example.com/jacket.jpg",
        brand: "Fasco",
        size: "S",
        color: "#000000",
        quantity: 1,
        unitPriceUsd: 95.5,
        unitPriceBDT: 11460,
        lineTotalBDT: 11460,
      },
    ],
    pricing: {
      currency: "BDT",
      subtotalBDT: 11460,
      discountBDT: 0,
      giftWrapBDT: 0,
      shippingBDT: 4800,
      grandTotalBDT: 16260,
    },
    grandTotalBDT: 16260,
    giftWrap: false,
    discountCode: null,
    delivery: {
      firstName: "Ayesha",
      lastName: "Rahman",
      email: "ayesha@example.com",
      phone: "01700000000",
      address: "12 Gulshan Road",
      city: "Dhaka",
      postalCode: "1212",
      country: "Bangladesh",
    },
    gatewayStatus: "success",
    gatewayTrxId: "TX-1",
    paymentMethod: "bkash",
    paidAt: createdAt,
    lastCheckedAt: createdAt,
    adminNote: null,
    history: [{ status: "paid", source: "ipn", at: createdAt }],
    createdAt,
    updatedAt: createdAt,
    ...overrides,
  }
}

const adminOrder = makeOrder({
  paymentAttemptId: "attempt-admin-1",
  invoiceNumber: "FS-ADMIN-1",
  ownerEmail: "sadia@example.com",
  grandTotalBDT: 20000,
  status: "paid",
  createdAt: new Date("2026-01-03T00:00:00.000Z"),
  delivery: {
    firstName: "Sadia",
    lastName: "Islam",
    email: "sadia@example.com",
    phone: "01800000000",
    address: "45 Banani Road",
    city: "Dhaka",
    postalCode: "1213",
    country: "Bangladesh",
  },
})

const pendingOrder = makeOrder({
  paymentAttemptId: "attempt-pending-1",
  invoiceNumber: "FS-PENDING-1",
  ownerEmail: "rafi@example.com",
  grandTotalBDT: 5000,
  status: "pending",
  fulfillmentStatus: "unfulfilled",
  createdAt: new Date("2026-01-02T00:00:00.000Z"),
  gatewayTrxId: null,
  paymentMethod: null,
  paidAt: null,
  delivery: {
    firstName: "Rafi",
    lastName: "Ahmed",
    email: "rafi@example.com",
    phone: "01900000000",
    address: "7 Dhanmondi",
    city: "Dhaka",
    postalCode: "1205",
    country: "Bangladesh",
  },
})

const auth = createAuthMiddleware({
  verifyIdToken: async (token) => {
    if (token === "admin-token") {
      return {
        uid: "admin-1",
        email: "admin@example.com",
        email_verified: true,
        admin: true,
      }
    }

    if (token === "user-token") {
      return {
        uid: "user-1",
        email: "user@example.com",
        email_verified: true,
        admin: false,
      }
    }

    throw new Error("invalid token")
  },
})

before(async () => {
  const app = express()
  app.use(express.json())
  app.use(
    "/api/orders",
    createOrdersRouter({
      requireVerified: auth.requireVerified,
      requireAdmin: auth.requireAdmin,
      getOrders: async () => state.orders,
      paystation: {
        async getTransactionStatus() {
          return { status_code: "200", data: { trx_status: "processing" } }
        },
      },
      now: () => state.now,
      reconcileIntervalMs: 600000,
    }),
  )
  app.use((error, req, res, next) => {
    res.status(error.status || 500).json({
      error: error.expose ? error.message : "Internal server error",
    })
  })

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`
      resolve()
    })
  })
})

beforeEach(() => {
  state = {
    orders: createFakeCollection([adminOrder, pendingOrder]),
    now: new Date("2026-01-10T00:00:00.000Z"),
  }
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
})

async function request(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const text = await response.text()
  let parsed = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    parsed = text
  }

  return { status: response.status, body: parsed }
}

test("admin order listing returns 401 without authentication", async () => {
  const result = await request("/api/orders/admin/all")

  assert.equal(result.status, 401)
  assert.equal(result.body.error, "Authentication required")
})

test("admin order listing returns 403 for a non-admin user", async () => {
  const result = await request("/api/orders/admin/all", {
    token: "user-token",
  })

  assert.equal(result.status, 403)
  assert.equal(result.body.error, "Admin access required")
})

test("admin order listing returns all orders newest first with summary", async () => {
  const result = await request("/api/orders/admin/all", {
    token: "admin-token",
  })

  assert.equal(result.status, 200)
  assert.equal(result.body.orders.length, 2)
  assert.equal(
    result.body.orders[0].paymentAttemptId,
    adminOrder.paymentAttemptId,
  )
  assert.equal(
    result.body.orders[1].paymentAttemptId,
    pendingOrder.paymentAttemptId,
  )
  assert.equal(result.body.summary.totalOrders, 2)
  assert.equal(result.body.summary.paidOrders, 1)
  assert.equal(result.body.summary.totalPaidRevenueBDT, 20000)
  assert.equal(result.body.summary.statusBreakdown.paid, 1)
  assert.equal(result.body.summary.statusBreakdown.pending, 1)
  assert.equal(result.body.summary.statusBreakdown.cancelled, 0)
  assert.equal(result.body.summary.fulfillmentBreakdown.unfulfilled, 2)
  assert.equal(result.body.summary.fulfillmentBreakdown.delivered, 0)
  assert.equal(result.body.total, 2)
})

test("admin order listing filters by search across customer fields", async () => {
  const byName = await request("/api/orders/admin/all?search=rafi", {
    token: "admin-token",
  })
  assert.equal(byName.status, 200)
  assert.equal(byName.body.orders.length, 1)
  assert.equal(byName.body.orders[0].paymentAttemptId, pendingOrder.paymentAttemptId)

  const byEmail = await request("/api/orders/admin/all?search=sadia%40example.com", {
    token: "admin-token",
  })
  assert.equal(byEmail.status, 200)
  assert.equal(byEmail.body.orders.length, 1)
  assert.equal(byEmail.body.orders[0].paymentAttemptId, adminOrder.paymentAttemptId)

  const byInvoice = await request("/api/orders/admin/all?search=FS-PENDING", {
    token: "admin-token",
  })
  assert.equal(byInvoice.status, 200)
  assert.equal(byInvoice.body.orders.length, 1)
  assert.equal(byInvoice.body.orders[0].invoiceNumber, "FS-PENDING-1")
})

test("admin order listing filters by payment and fulfillment status", async () => {
  const paid = await request("/api/orders/admin/all?status=paid", {
    token: "admin-token",
  })
  assert.equal(paid.status, 200)
  assert.equal(paid.body.orders.length, 1)
  assert.equal(paid.body.orders[0].status, "paid")

  const unfulfilled = await request(
    "/api/orders/admin/all?fulfillmentStatus=unfulfilled",
    { token: "admin-token" },
  )
  assert.equal(unfulfilled.status, 200)
  assert.equal(unfulfilled.body.orders.length, 2)

  const none = await request("/api/orders/admin/all?fulfillmentStatus=shipped", {
    token: "admin-token",
  })
  assert.equal(none.status, 200)
  assert.equal(none.body.orders.length, 0)
})

test("admin order listing paginates results", async () => {
  const result = await request("/api/orders/admin/all?page=2&limit=1", {
    token: "admin-token",
  })

  assert.equal(result.status, 200)
  assert.equal(result.body.orders.length, 1)
  assert.equal(result.body.orders[0].paymentAttemptId, pendingOrder.paymentAttemptId)
  assert.equal(result.body.page, 2)
  assert.equal(result.body.limit, 1)
  assert.equal(result.body.totalPages, 2)
})

test("PATCH updates fulfillment status and appends an admin history entry", async () => {
  const result = await request(
    `/api/orders/admin/${adminOrder.paymentAttemptId}`,
    {
      method: "PATCH",
      token: "admin-token",
      body: {
        fulfillmentStatus: "shipped",
        adminNote: "Handed to courier",
      },
    },
  )

  assert.equal(result.status, 200)
  assert.equal(result.body.order.fulfillmentStatus, "shipped")
  assert.equal(result.body.order.adminNote, "Handed to courier")

  const updated = state.orders.documents.find(
    (document) => document.paymentAttemptId === adminOrder.paymentAttemptId,
  )
  assert.equal(updated.fulfillmentStatus, "shipped")
  assert.equal(updated.adminNote, "Handed to courier")
  assert.deepEqual(updated.updatedAt, state.now)

  const entry = updated.history.at(-1)
  assert.equal(entry.status, "shipped")
  assert.equal(entry.source, "admin")
  assert.equal(entry.by, "admin-1")
  assert.equal(entry.note, "Handed to courier")
  assert.deepEqual(entry.at, state.now)
})

test("PATCH rejects an unknown fulfillment status", async () => {
  const result = await request(
    `/api/orders/admin/${adminOrder.paymentAttemptId}`,
    {
      method: "PATCH",
      token: "admin-token",
      body: { fulfillmentStatus: "teleported" },
    },
  )

  assert.equal(result.status, 400)
  assert.equal(result.body.code, "INVALID_FULFILLMENT_STATUS")
})

test("PATCH returns 403 for a non-admin user", async () => {
  const result = await request(
    `/api/orders/admin/${adminOrder.paymentAttemptId}`,
    {
      method: "PATCH",
      token: "user-token",
      body: { fulfillmentStatus: "shipped" },
    },
  )

  assert.equal(result.status, 403)
  assert.equal(result.body.error, "Admin access required")
})

test("PATCH returns 404 for an unknown order", async () => {
  const result = await request("/api/orders/admin/does-not-exist", {
    method: "PATCH",
    token: "admin-token",
    body: { fulfillmentStatus: "shipped" },
  })

  assert.equal(result.status, 404)
  assert.equal(result.body.code, "ORDER_NOT_FOUND")
})
