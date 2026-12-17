import assert from "node:assert/strict"
import { after, before, beforeEach, test } from "node:test"
import { randomUUID } from "node:crypto"
import express from "express"
import createCheckoutRouter from "../src/routes/checkout.js"
import createOrdersRouter from "../src/routes/orders.js"

let server
let baseUrl
let state

function matches(document, filter = {}) {
  return Object.entries(filter).every(([key, value]) => {
    if (value && typeof value === "object" && !(value instanceof Date)) {
      if ("$ne" in value) return document[key] !== value.$ne
      if ("$in" in value) return value.$in.includes(document[key])
      if ("$gte" in value) return new Date(document[key]) >= new Date(value.$gte)
    }

    return document[key] === value
  })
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
    async findOne(filter) {
      return documents.find((document) => matches(document, filter)) || null
    },
    find(filter) {
      const found = documents.filter((document) => matches(document, filter))
      return { async toArray() { return found } }
    },
    async insertOne(document) {
      if (
        documents.some(
          (entry) => entry.paymentAttemptId === document.paymentAttemptId,
        )
      ) {
        const error = new Error("duplicate attempt")
        error.code = 11000
        throw error
      }
      if (
        documents.some((entry) => entry.invoiceNumber === document.invoiceNumber)
      ) {
        const error = new Error("duplicate invoice")
        error.code = 11000
        throw error
      }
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

function product(overrides = {}) {
  return {
    id: 1,
    name: "Test Jacket",
    brand: "Fasco",
    image: "https://example.com/jacket.jpg",
    price: 95.5,
    salePrice: null,
    sizes: ["S", "M"],
    colors: ["#000000", "#ffffff"],
    soldOut: false,
    stock: null,
    isArchived: false,
    ...overrides,
  }
}

function makePayStation(overrides = {}) {
  const calls = { initiate: [], status: [] }

  return {
    calls,
    async initiatePayment(input) {
      calls.initiate.push(input)
      return {
        paymentUrl: `https://sandbox.paystation.com.bd/checkout/${input.invoiceNumber}`,
        invoiceNumber: input.invoiceNumber,
      }
    },
    async getTransactionStatus(invoiceNumber) {
      calls.status.push(invoiceNumber)
      return state.statusResponse
    },
    ...overrides,
  }
}

function requireVerified(req, res, next) {
  const header = req.get("authorization") || ""
  const token = /^Bearer\s+(.+)$/i.exec(header)?.[1]

  if (!token) {
    return res.status(401).json({ error: "Authentication required" })
  }

  req.user = { uid: token, email: `${token}@example.com`, emailVerified: true }
  return next()
}

const paystationProxy = {
  initiatePayment: (...args) => state.paystation.initiatePayment(...args),
  getTransactionStatus: (...args) =>
    state.paystation.getTransactionStatus(...args),
}

function delivery(overrides = {}) {
  return {
    firstName: "Ayesha",
    lastName: "Rahman",
    email: "ayesha@example.com",
    phone: "01700000000",
    address: "12 Gulshan Road",
    city: "Dhaka",
    postalCode: "1212",
    country: "Bangladesh",
    ...overrides,
  }
}

function cartItem(overrides = {}) {
  return {
    productId: 1,
    quantity: 1,
    size: "S",
    color: "#000000",
    expectedUnitPriceUsd: 95.5,
    clientName: "Test Jacket",
    ...overrides,
  }
}

before(async () => {
  const app = express()
  app.use(express.json())
  app.use(
    "/api/checkout",
    createCheckoutRouter({
      requireVerified,
      getProducts: async () => state.products,
      getOrders: async () => state.orders,
      paystation: paystationProxy,
      now: () => state.now,
      orderStartGraceMs: 0,
    }),
  )
  app.use(
    "/api/orders",
    createOrdersRouter({
      requireVerified,
      getOrders: async () => state.orders,
      paystation: paystationProxy,
      now: () => state.now,
      reconcileIntervalMs: 0,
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
    products: createFakeCollection([
      product(),
      product({ id: 2, name: "Sold Out Coat", soldOut: true }),
      product({ id: 3, name: "Low Stock Hat", stock: 1 }),
    ]),
    orders: createFakeCollection(),
    paystation: makePayStation(),
    statusResponse: {
      status_code: "200",
      status: "success",
      data: { trx_status: "processing" },
    },
    now: new Date("2026-01-01T00:00:00.000Z"),
  }
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
})

async function request(path, { method = "GET", token = "user-a", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  })

  const text = await response.text()
  let parsed = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    parsed = text
  }

  return { status: response.status, body: parsed, headers: response.headers }
}

async function quote(body) {
  return request("/api/checkout/quote", { method: "POST", body })
}

async function pay(body) {
  return request("/api/checkout/pay", { method: "POST", body })
}

test("quote returns authoritative BDT totals for a valid cart", async () => {
  const result = await quote({
    items: [cartItem({ quantity: 2 })],
    discountCode: "FASCO10",
    giftWrap: true,
  })

  assert.equal(result.status, 200)
  assert.equal(result.body.pricing.currency, "BDT")
  assert.equal(result.body.items[0].unitPriceBDT, 11460)
  assert.equal(result.body.pricing.subtotalBDT, 22920)
  assert.equal(result.body.pricing.discountBDT, 2292)
  assert.equal(result.body.pricing.giftWrapBDT, 1200)
  assert.equal(result.body.pricing.shippingBDT, 0)
  assert.equal(result.body.pricing.grandTotalBDT, 22920 - 2292 + 1200)
})

test("quote flags changed items and requires acknowledgement on pay", async () => {
  const quoteResult = await quote({
    items: [
      cartItem(),
      cartItem({ productId: 2, clientName: "Sold Out Coat", expectedUnitPriceUsd: 50 }),
    ],
  })

  assert.equal(quoteResult.status, 200)
  assert.equal(quoteResult.body.items.length, 1)
  assert.equal(quoteResult.body.hasChanges, true)

  const attemptId = randomUUID()
  const blocked = await pay({
    paymentAttemptId: attemptId,
    items: [
      cartItem(),
      cartItem({ productId: 2, clientName: "Sold Out Coat", expectedUnitPriceUsd: 50 }),
    ],
    delivery: delivery(),
    expectedTotalBDT: quoteResult.body.pricing.grandTotalBDT,
    acknowledgeChanges: false,
  })

  assert.equal(blocked.status, 409)
  assert.equal(blocked.body.code, "CART_CHANGED")
  assert.equal(state.orders.documents.length, 0)
})

test("pay creates one pending order and sends the displayed amount", async () => {
  const attemptId = randomUUID()
  const items = [cartItem()]
  const first = await pay({
    paymentAttemptId: attemptId,
    items,
    delivery: delivery(),
    expectedTotalBDT: 16260,
  })

  assert.equal(first.status, 200)
  assert.match(first.body.paymentUrl, /^https:\/\/sandbox\.paystation\.com\.bd/)
  assert.equal(state.orders.documents.length, 1)

  const order = state.orders.documents[0]
  assert.equal(order.status, "pending")
  assert.equal(order.ownerUid, "user-a")
  assert.equal(order.grandTotalBDT, 16260)
  assert.equal(order.currency, "BDT")
  assert.equal(order.items[0].name, "Test Jacket")
  assert.equal(state.paystation.calls.initiate[0].amountBDT, 16260)

  // A double-click reuses the same order instead of creating another one.
  const second = await pay({
    paymentAttemptId: attemptId,
    items,
    delivery: delivery(),
    expectedTotalBDT: 16260,
  })

  assert.equal(second.status, 200)
  assert.equal(second.body.reused, true)
  assert.equal(state.orders.documents.length, 1)
})

test("pay rejects a total that no longer matches the quote", async () => {
  const result = await pay({
    paymentAttemptId: randomUUID(),
    items: [cartItem()],
    delivery: delivery(),
    expectedTotalBDT: 1,
  })

  assert.equal(result.status, 409)
  assert.equal(result.body.code, "TOTAL_CHANGED")
  assert.equal(result.body.pricing.grandTotalBDT, 16260)
  assert.equal(state.orders.documents.length, 0)
})

async function createPendingOrder() {
  const attemptId = randomUUID()
  const result = await pay({
    paymentAttemptId: attemptId,
    items: [cartItem()],
    delivery: delivery(),
    expectedTotalBDT: 16260,
  })
  assert.equal(result.status, 200)
  return attemptId
}

test("IPN marks an order paid only after server-side validation and is idempotent", async () => {
  const attemptId = await createPendingOrder()
  const order = state.orders.documents[0]

  state.statusResponse = {
    status_code: "200",
    status: "success",
    data: {
      invoice_number: order.invoiceNumber,
      trx_status: "success",
      trx_id: "TX-123",
      payment_amount: 16260,
      payment_method: "bkash",
      currency: "BDT",
    },
  }

  const ipnBody = {
    invoice_number: order.invoiceNumber,
    trx_status: "Success",
    trx_id: "TX-123",
    trx_amount: 16260,
    payment_method: "bkash",
  }

  const first = await request("/api/checkout/paystation/ipn", {
    method: "POST",
    token: null,
    body: ipnBody,
  })
  assert.equal(first.status, 200)
  assert.equal(state.orders.documents[0].status, "paid")
  assert.equal(state.orders.documents[0].gatewayTrxId, "TX-123")

  const second = await request("/api/checkout/paystation/ipn", {
    method: "POST",
    token: null,
    body: ipnBody,
  })
  assert.equal(second.status, 200)
  assert.equal(state.orders.documents[0].status, "paid")

  const paidHistory = state.orders.documents[0].history.filter(
    (entry) => entry.status === "paid",
  )
  assert.equal(paidHistory.length, 1)

  const read = await request(`/api/orders/${attemptId}`)
  assert.equal(read.status, 200)
  assert.equal(read.body.order.status, "paid")
})

test("IPN amount mismatch never marks the order paid", async () => {
  await createPendingOrder()
  const order = state.orders.documents[0]

  const result = await request("/api/checkout/paystation/ipn", {
    method: "POST",
    token: null,
    body: {
      invoice_number: order.invoiceNumber,
      trx_status: "Success",
      trx_id: "TX-999",
      trx_amount: 1,
    },
  })

  assert.equal(result.status, 422)
  assert.notEqual(state.orders.documents[0].status, "paid")
})

test("the browser return callback cannot mark an order paid on its own", async () => {
  const attemptId = await createPendingOrder()
  const order = state.orders.documents[0]

  state.statusResponse = {
    status_code: "200",
    status: "success",
    data: { trx_status: "processing" },
  }

  const result = await request(
    `/api/checkout/paystation/return?attempt=${attemptId}&invoice_number=${order.invoiceNumber}&status=success&trx_id=TX-1`,
    { token: null },
  )

  assert.equal(result.status, 302)
  assert.equal(state.orders.documents[0].status, "pending")
  assert.match(result.headers.get("location"), /attempt=/)
})

test("a cancelled return marks a still-pending order cancelled", async () => {
  const attemptId = await createPendingOrder()

  const result = await request(
    `/api/checkout/paystation/return?attempt=${attemptId}&status=canceled`,
    { token: null },
  )

  assert.equal(result.status, 302)
  assert.equal(state.orders.documents[0].status, "cancelled")
})

test("a failed gateway status is reflected on refresh", async () => {
  const attemptId = await createPendingOrder()

  state.statusResponse = {
    status_code: "200",
    status: "success",
    data: { trx_status: "failed" },
  }

  const read = await request(`/api/orders/${attemptId}`)
  assert.equal(read.status, 200)
  assert.equal(read.body.order.status, "failed")

  const again = await request(`/api/orders/${attemptId}`)
  assert.equal(again.body.order.status, "failed")
})

test("another user cannot read someone else's order", async () => {
  const attemptId = await createPendingOrder()

  const forbidden = await request(`/api/orders/${attemptId}`, {
    token: "user-b",
  })
  assert.equal(forbidden.status, 404)

  const owner = await request(`/api/orders/${attemptId}`, { token: "user-a" })
  assert.equal(owner.status, 200)
})
