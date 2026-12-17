import assert from "node:assert/strict"
import { test } from "node:test"
import { createAuthMiddleware } from "../src/middleware/auth.js"

function makeResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
  }
}

function makeRequest(token) {
  return token ? { headers: { authorization: `Bearer ${token}` } } : { headers: {} }
}

function makeNext() {
  const state = { called: false, error: undefined }
  return {
    state,
    next(error) {
      state.called = true
      state.error = error
    },
  }
}

const verifiedClaims = {
  uid: "user-verified",
  email: "verified@example.com",
  email_verified: true,
  admin: false,
}

test("requireAuth returns 401 when the token is missing", async () => {
  const { requireAuth } = createAuthMiddleware({ verifyIdToken: async () => verifiedClaims })
  const req = makeRequest(null)
  const res = makeResponse()
  const { next, state } = makeNext()

  await requireAuth(req, res, next)

  assert.equal(res.statusCode, 401)
  assert.equal(state.called, false)
})

test("requireAuth returns 401 when the token is invalid", async () => {
  const { requireAuth } = createAuthMiddleware({
    verifyIdToken: async () => {
      throw new Error("invalid token")
    },
  })
  const req = makeRequest("bad-token")
  const res = makeResponse()
  const { next, state } = makeNext()

  await requireAuth(req, res, next)

  assert.equal(res.statusCode, 401)
  assert.equal(state.called, false)
})

test("requireAuth attaches decoded Firebase claims", async () => {
  const { requireAuth } = createAuthMiddleware({ verifyIdToken: async () => verifiedClaims })
  const req = makeRequest("good-token")
  const res = makeResponse()
  const { next, state } = makeNext()

  await requireAuth(req, res, next)

  assert.equal(res.statusCode, 200)
  assert.equal(state.called, true)
  assert.equal(req.user.uid, "user-verified")
  assert.equal(req.user.emailVerified, true)
  assert.equal(req.user.admin, false)
})

test("requireVerified returns 403 for an unverified user", async () => {
  const { requireVerified } = createAuthMiddleware({
    verifyIdToken: async () => ({
      ...verifiedClaims,
      email_verified: false,
    }),
  })
  const req = makeRequest("good-token")
  const res = makeResponse()
  const { next, state } = makeNext()

  await requireVerified(req, res, next)

  assert.equal(res.statusCode, 403)
  assert.equal(state.called, false)
})

test("requireVerified allows a verified user", async () => {
  const { requireVerified } = createAuthMiddleware({ verifyIdToken: async () => verifiedClaims })
  const req = makeRequest("good-token")
  const res = makeResponse()
  const { next, state } = makeNext()

  await requireVerified(req, res, next)

  assert.equal(res.statusCode, 200)
  assert.equal(state.called, true)
})
