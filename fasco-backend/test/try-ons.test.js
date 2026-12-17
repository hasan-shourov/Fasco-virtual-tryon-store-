import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { after, before, beforeEach, test } from "node:test"
import express from "express"
import { YouCamError } from "../src/lib/youcam.js"
import createTryOnRouter from "../src/routes/tryOns.js"

let server
let baseUrl
let state

function matches(document, filter = {}) {
  return Object.entries(filter).every(([key, value]) => {
    if (value && typeof value === "object" && !(value instanceof Date)) {
      if ("$ne" in value) return document[key] !== value.$ne
      if ("$gte" in value) return new Date(document[key]) >= new Date(value.$gte)
      if ("$type" in value) return typeof document[key] === value.$type
    }

    return document[key] === value
  })
}

function createFakeCollection(initial = []) {
  const documents = initial.map((document) => ({ ...document }))

  return {
    documents,
    async createIndex() {},
    async findOne(filter) {
      return documents.find((document) => matches(document, filter)) || null
    },
    async insertOne(document) {
      if (documents.some((entry) => entry.id === document.id)) {
        const error = new Error("duplicate id")
        error.code = 11000
        throw error
      }

      if (
        document.requestId &&
        documents.some(
          (entry) =>
            entry.ownerUid === document.ownerUid &&
            entry.requestId === document.requestId,
        )
      ) {
        const error = new Error("duplicate request")
        error.code = 11000
        throw error
      }

      documents.push({ ...document })
      return { insertedId: document.id }
    },
    async updateOne(filter, update) {
      const document = documents.find((entry) => matches(entry, filter))

      if (!document) return { matchedCount: 0 }

      Object.assign(document, update.$set || {})
      return { matchedCount: 1 }
    },
    async countDocuments(filter) {
      return documents.filter((document) => matches(document, filter)).length
    },
  }
}

function pngHeader(width = 800, height = 1000) {
  const buffer = Buffer.alloc(24)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer, 0)
  buffer.writeUInt32BE(13, 8)
  buffer.write("IHDR", 12, 4, "ascii")
  buffer.writeUInt32BE(width, 16)
  buffer.writeUInt32BE(height, 20)
  return buffer
}

function createProvider(overrides = {}) {
  const calls = {
    createFile: 0,
    uploadFile: 0,
    createTask: 0,
    getTask: 0,
    refFileUrl: null,
  }

  return {
    calls,
    async createFile() {
      calls.createFile += 1
      return {
        fileId: "src-file-id",
        upload: {
          url: "https://upload.example.com/photo",
          method: "PUT",
          headers: {},
        },
      }
    },
    async uploadFile() {
      calls.uploadFile += 1
    },
    async createTask({ refFileUrl }) {
      calls.createTask += 1
      calls.refFileUrl = refFileUrl
      return "task-1"
    },
    async getTask() {
      calls.getTask += 1
      return { status: "running", resultUrl: null }
    },
    ...overrides,
  }
}

function product(overrides = {}) {
  return {
    id: 1,
    name: "Test Jacket",
    image: "https://example.com/product.jpg",
    colors: ["#000000", "#ffffff"],
    tryOnAvailable: true,
    tryOnImage: "https://example.com/default-garment.png",
    tryOnColorImages: [
      {
        color: "#000000",
        image: "https://example.com/black-garment.png",
      },
      {
        color: "#ffffff",
        image: "https://example.com/white-garment.png",
      },
    ],
    garmentCategory: "upper_body",
    isArchived: false,
    ...overrides,
  }
}

function requireVerified(req, res, next) {
  const header = req.get("authorization") || ""
  const token = /^Bearer\s+(.+)$/i.exec(header)?.[1]

  if (!token) {
    return res.status(401).json({ error: "Authentication required" })
  }

  req.user = { uid: token, emailVerified: true }
  return next()
}

before(async () => {
  const app = express()
  app.use(
    "/api/try-ons",
    createTryOnRouter({
      requireVerified,
      getProducts: async () => state.products,
      getTryOns: async () => state.tryOns,
      youcam: () => state.provider,
      rateLimitMax: 20,
      providerPollIntervalMs: 0,
    }),
  )
  app.use((error, req, res, next) => {
    res.status(error.status || 500).json({
      error: error.expose ? error.message : "Internal server error",
      code: error.expose ? error.code : undefined,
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
      product({
        id: 2,
        tryOnAvailable: false,
        tryOnImage: null,
        tryOnColorImages: [],
        image: "https://example.com/product-2.jpg",
      }),
    ]),
    tryOns: createFakeCollection(),
    provider: createProvider(),
  }
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
})

async function postTryOn({
  token = "user-a",
  productId = 1,
  color = "#000000",
  requestId = randomUUID(),
  photo = pngHeader(),
} = {}) {
  const form = new FormData()
  form.append("productId", String(productId))
  form.append("color", color)
  form.append("requestId", requestId)

  if (photo) {
    form.append("photo", new Blob([photo], { type: "image/png" }), "photo.png")
  }

  const response = await fetch(`${baseUrl}/api/try-ons`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })

  return {
    status: response.status,
    body: await response.json().catch(() => null),
  }
}

async function getTryOn(id, token = "user-a") {
  const response = await fetch(`${baseUrl}/api/try-ons/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  return {
    status: response.status,
    body: await response.json().catch(() => null),
  }
}

test("rejects a file that is not really a JPG or PNG", async () => {
  const result = await postTryOn({
    photo: Buffer.from("not really an image"),
  })

  assert.equal(result.status, 400)
  assert.equal(result.body.code, "INVALID_PHOTO_TYPE")
  assert.equal(state.provider.calls.createFile, 0)
})

test("rejects a photo below the minimum dimensions", async () => {
  const result = await postTryOn({ photo: pngHeader(100, 120) })

  assert.equal(result.status, 400)
  assert.equal(result.body.code, "PHOTO_TOO_SMALL")
  assert.equal(state.provider.calls.createFile, 0)
})

test("uses the storefront image when no try-on reference is configured", async () => {
  const result = await postTryOn({ productId: 2, color: "" })

  assert.equal(result.status, 202)
  assert.equal(state.provider.calls.createTask, 1)
  assert.equal(
    state.provider.calls.refFileUrl,
    "https://example.com/product-2.jpg",
  )
})

test("uses the selected color's exact reference", async () => {
  const result = await postTryOn({ color: "#ffffff" })

  assert.equal(result.status, 202)
  assert.equal(state.provider.calls.createTask, 1)
  assert.equal(
    state.provider.calls.refFileUrl,
    "https://example.com/white-garment.png",
  )
})

test("duplicate submissions reuse the same paid job", async () => {
  const requestId = randomUUID()

  const first = await postTryOn({ requestId })
  const second = await postTryOn({ requestId })

  assert.equal(first.status, 202)
  assert.equal(second.status, 200)
  assert.equal(second.body.job.id, first.body.job.id)
  assert.equal(state.provider.calls.createTask, 1)
  assert.equal(state.tryOns.documents.length, 1)
})

test("marks the job as failed when the provider rejects the task", async () => {
  state.provider = createProvider({
    async createTask() {
      state.provider.calls.createTask += 1
      throw new YouCamError("Invalid reference", {
        status: 400,
        code: "invalid_parameter",
      })
    },
  })

  const result = await postTryOn()

  assert.equal(result.status, 502)
  assert.equal(result.body.code, "TRY_ON_PROVIDER_ERROR")
  assert.equal(state.tryOns.documents[0].status, "error")
  assert.match(state.tryOns.documents[0].errorMessage, /not valid/i)
})

test("another user cannot read someone else's try-on", async () => {
  const created = await postTryOn({ token: "user-a" })
  const forbidden = await getTryOn(created.body.job.id, "user-b")
  const owner = await getTryOn(created.body.job.id, "user-a")

  assert.equal(forbidden.status, 404)
  assert.equal(owner.status, 200)
  assert.equal(owner.body.job.id, created.body.job.id)
})
