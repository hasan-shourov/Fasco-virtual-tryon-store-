import { Router } from "express"
import { getOrdersCollection, getProductsCollection } from "../db.js"
import {
  buildCheckoutQuote,
  MAX_CART_LINES,
} from "../lib/pricing.js"
import {
  createPayStationClient,
  PayStationError,
} from "../lib/paystation.js"
import { reconcileOrder, setOrderStatus } from "../lib/reconcile.js"
import {
  buildOrderDocument,
  deliveryName,
  ensureOrderIndexes,
  generateInvoiceNumber,
  isValidPaymentAttemptId,
  normalizeTrxStatus,
  toPublicOrder,
  validateDeliveryInput,
} from "../models/order.js"

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

function normalizeItems(value) {
  if (!Array.isArray(value)) return null
  if (value.length < 1 || value.length > MAX_CART_LINES) return null
  return value
}

function trimBase(url) {
  return String(url || "").replace(/\/+$/, "")
}

function resolveClientReturnUrl() {
  if (process.env.CLIENT_RETURN_URL) {
    return process.env.CLIENT_RETURN_URL
  }

  const origin = trimBase(
    (process.env.CLIENT_ORIGIN || "http://localhost:5173")
      .split(",")[0]
      .trim(),
  )

  return `${origin}/thank-you`
}

function buildCallbackUrl(req, paymentAttemptId) {
  const explicit = process.env.PAYSTATION_CALLBACK_URL

  if (explicit) {
    try {
      const url = new URL(explicit)
      url.searchParams.set("attempt", paymentAttemptId)
      return url.toString()
    } catch {
      const separator = explicit.includes("?") ? "&" : "?"
      return `${explicit}${separator}attempt=${encodeURIComponent(paymentAttemptId)}`
    }
  }

  const base = trimBase(
    process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get("host")}`,
  )

  return `${base}/api/checkout/paystation/return?attempt=${encodeURIComponent(paymentAttemptId)}`
}

function redirectToClient(res, paymentAttemptId, result) {
  const base = resolveClientReturnUrl()
  const separator = base.includes("?") ? "&" : "?"
  const query = new URLSearchParams({
    attempt: paymentAttemptId || "",
    result: result || "pending",
  })
  return res.redirect(302, `${base}${separator}${query.toString()}`)
}

async function loadProducts(products, ids) {
  if (!ids.length) return {}

  const documents = await products
    .find({ id: { $in: ids }, isArchived: { $ne: true } })
    .toArray()

  const map = {}
  for (const document of documents) {
    map[Number(document.id)] = document
  }
  return map
}

function requestedIds(items) {
  const ids = new Set()
  for (const item of items) {
    const id = Number(item?.productId)
    if (Number.isInteger(id) && id > 0) ids.add(id)
  }
  return [...ids]
}

function cartSignature(items) {
  return items
    .map((item) => ({
      productId: Number(item?.productId),
      size: typeof item?.size === "string" ? item.size : "",
      color: typeof item?.color === "string" ? item.color : "",
      quantity: Number(item?.quantity),
    }))
    .sort((a, b) => a.productId - b.productId)
}

export default function createCheckoutRouter({
  requireVerified,
  getProducts = getProductsCollection,
  getOrders = getOrdersCollection,
  paystation,
  now = () => new Date(),
  orderStartGraceMs = 30 * 1000,
} = {}) {
  const router = Router()
  let paystationClient = paystation
  let indexesPromise

  function getPayStation() {
    if (!paystationClient) {
      paystationClient = createPayStationClient()
    }
    return paystationClient
  }

  async function getReadyOrders() {
    const collection = await getOrders()
    if (!indexesPromise) {
      indexesPromise = ensureOrderIndexes(collection).catch((error) => {
        indexesPromise = undefined
        throw error
      })
    }
    await indexesPromise
    return collection
  }

  async function quoteFor(items, discountCode, giftWrap) {
    const products = await getProducts()
    const productsById = await loadProducts(products, requestedIds(items))
    return buildCheckoutQuote({
      requestedItems: items,
      productsById,
      discountCode,
      giftWrap,
    })
  }

  router.post(
    "/quote",
    requireVerified,
    asyncHandler(async (req, res) => {
      const items = normalizeItems(req.body?.items)

      if (!items) {
        return res.status(400).json({
          error: "Add between 1 and 50 items before checking out.",
          code: "INVALID_CART",
        })
      }

      const result = await quoteFor(
        items,
        req.body?.discountCode,
        req.body?.giftWrap === true,
      )

      return res.json({
        items: result.items,
        pricing: result.pricing,
        issues: result.issues,
        hasChanges: result.hasChanges,
      })
    }),
  )

  router.post(
    "/pay",
    requireVerified,
    asyncHandler(async (req, res) => {
      const paymentAttemptId = req.body?.paymentAttemptId

      if (!isValidPaymentAttemptId(paymentAttemptId)) {
        return res.status(400).json({
          error: "A valid payment attempt ID is required.",
          code: "INVALID_PAYMENT_ATTEMPT",
        })
      }

      const items = normalizeItems(req.body?.items)

      if (!items) {
        return res.status(400).json({
          error: "Add between 1 and 50 items before checking out.",
          code: "INVALID_CART",
        })
      }

      const delivery = validateDeliveryInput(req.body?.delivery)

      if (Object.keys(delivery.errors).length > 0) {
        return res.status(400).json({
          error: "Complete the required delivery details.",
          code: "INVALID_DELIVERY",
          fields: delivery.errors,
        })
      }

      const giftWrap = req.body?.giftWrap === true
      const discountCode = req.body?.discountCode
      const result = await quoteFor(items, discountCode, giftWrap)

      if (result.items.length === 0) {
        return res.status(409).json({
          error: "None of the items in your cart are available right now.",
          code: "CART_UNAVAILABLE",
          items: result.items,
          pricing: result.pricing,
          issues: result.issues,
          hasChanges: true,
        })
      }

      const expectedTotalBDT = Number(req.body?.expectedTotalBDT)

      if (!Number.isFinite(expectedTotalBDT)) {
        return res.status(400).json({
          error: "The displayed cart total is required.",
          code: "EXPECTED_TOTAL_REQUIRED",
        })
      }

      if (expectedTotalBDT !== result.pricing.grandTotalBDT) {
        return res.status(409).json({
          error:
            "Your cart total changed because prices or availability changed. Review the updated total and confirm.",
          code: "TOTAL_CHANGED",
          items: result.items,
          pricing: result.pricing,
          issues: result.issues,
          hasChanges: true,
        })
      }

      if (result.hasChanges && req.body?.acknowledgeChanges !== true) {
        return res.status(409).json({
          error:
            "Some cart items changed. Review the updated cart and confirm before paying.",
          code: "CART_CHANGED",
          items: result.items,
          pricing: result.pricing,
          issues: result.issues,
          hasChanges: true,
        })
      }

      const orders = await getReadyOrders()
      const existing = await orders.findOne({ paymentAttemptId })

      if (existing) {
        if (existing.ownerUid !== req.user.uid) {
          return res.status(409).json({
            error: "This payment attempt belongs to another account.",
            code: "ATTEMPT_CONFLICT",
          })
        }

        if (existing.status === "paid") {
          return res.json({
            paymentAttemptId,
            status: "paid",
            alreadyPaid: true,
            order: toPublicOrder(existing),
          })
        }

        if (existing.paymentUrl && existing.status === "pending") {
          return res.json({
            paymentAttemptId,
            paymentUrl: existing.paymentUrl,
            reused: true,
            order: toPublicOrder(existing),
          })
        }

        const ageMs = now().getTime() - new Date(existing.createdAt).getTime()

        if (
          existing.status === "pending" &&
          !existing.paymentUrl &&
          ageMs < orderStartGraceMs
        ) {
          return res.status(202).json({
            paymentAttemptId,
            code: "PAYMENT_STARTING",
            message:
              "Your payment is starting. Please wait a moment, then try again if nothing happens.",
          })
        }

        return res.status(409).json({
          error:
            "This checkout attempt already exists. Start a new checkout attempt.",
          code: "ATTEMPT_USED",
        })
      }

      const createdAt = now()
      const document = buildOrderDocument({
        paymentAttemptId,
        invoiceNumber: generateInvoiceNumber(createdAt),
        ownerUid: req.user.uid,
        ownerEmail: req.user.email,
        quote: result,
        delivery: delivery.values,
        giftWrap,
        now: createdAt,
      })

      try {
        await orders.insertOne(document)
      } catch (error) {
        if (error?.code !== 11000) throw error

        const duplicate = await orders.findOne({ paymentAttemptId })
        if (duplicate) {
          if (duplicate.ownerUid !== req.user.uid) {
            return res.status(409).json({
              error: "This payment attempt belongs to another account.",
              code: "ATTEMPT_CONFLICT",
            })
          }
          return res.status(202).json({
            paymentAttemptId,
            code: "PAYMENT_STARTING",
            message:
              "Your payment is starting. Please wait a moment, then try again if nothing happens.",
          })
        }

        return res.status(409).json({
          error: "Could not start this payment. Please try again.",
          code: "ATTEMPT_CONFLICT",
        })
      }

      const callbackUrl = buildCallbackUrl(req, paymentAttemptId)

      try {
        const gateway = getPayStation()
        const session = await gateway.initiatePayment({
          invoiceNumber: document.invoiceNumber,
          amountBDT: document.grandTotalBDT,
          currency: document.currency,
          reference: paymentAttemptId,
          customer: {
            name: deliveryName(delivery.values),
            phone: delivery.values.phone,
            email: delivery.values.email,
            address: [
              delivery.values.address,
              delivery.values.city,
              delivery.values.postalCode,
              delivery.values.country,
            ]
              .filter(Boolean)
              .join(", "),
          },
          callbackUrl,
          checkoutItems: cartSignature(items),
        })

        const updatedAt = now()
        await orders.updateOne(
          { paymentAttemptId, ownerUid: req.user.uid },
          {
            $set: {
              paymentUrl: session.paymentUrl,
              gatewayStatus: "initiated",
              updatedAt,
            },
          },
        )

        return res.json({
          paymentAttemptId,
          paymentUrl: session.paymentUrl,
          order: toPublicOrder({
            ...document,
            paymentUrl: session.paymentUrl,
            updatedAt,
          }),
        })
      } catch (error) {
        const updatedAt = now()
        const message =
          error instanceof PayStationError
            ? error.message
            : "The payment gateway is unavailable right now."

        await orders
          .updateOne(
            { paymentAttemptId, ownerUid: req.user.uid },
            {
              $set: {
                status: "failed",
                gatewayStatus: "failed",
                gatewayError: message,
                updatedAt,
              },
              $push: {
                history: {
                  status: "failed",
                  source: "gateway",
                  at: updatedAt,
                  note: message,
                },
              },
            },
          )
          .catch(() => {})

        return res.status(502).json({
          error: message,
          code: "PAYMENT_INIT_FAILED",
          paymentAttemptId,
        })
      }
    }),
  )

  // Browser redirect target. This endpoint never marks an order paid from the
  // query string; it only reconciles via the server-side Transaction Status API.
  router.get(
    "/paystation/return",
    asyncHandler(async (req, res) => {
      const attemptQuery =
        typeof req.query.attempt === "string" ? req.query.attempt : ""
      const invoiceQuery =
        typeof req.query.invoice_number === "string"
          ? req.query.invoice_number
          : ""
      const trxQuery =
        typeof req.query.trx_id === "string" ? req.query.trx_id : ""
      const redirectStatus =
        typeof req.query.status === "string" ? req.query.status : ""

      const orders = await getReadyOrders()
      let order = null

      if (attemptQuery) {
        order = await orders.findOne({ paymentAttemptId: attemptQuery })
      }

      if (!order && invoiceQuery) {
        order = await orders.findOne({ invoiceNumber: invoiceQuery })
      }

      if (!order) {
        return redirectToClient(res, attemptQuery, "unknown")
      }

      let reconciled = { order, outcome: "unknown" }

      try {
        reconciled = await reconcileOrder({
          orders,
          order,
          paystation: getPayStation(),
          now,
          expectedTrxId: trxQuery || null,
          source: "return",
        })
      } catch {
        reconciled = { order, outcome: "unavailable" }
      }

      order = reconciled.order

      // A redirect may report a cancellation/failure, but it can never report
      // success. Only the validated outcome above can produce `paid`.
      if (order.status !== "paid") {
        const reported = normalizeTrxStatus(redirectStatus)

        if (reported === "cancelled") {
          order = await setOrderStatus({
            orders,
            order,
            now,
            status: "cancelled",
            gatewayStatus: "cancelled",
            source: "return",
            note: "Shopper returned from a cancelled payment.",
          })
        } else if (reported === "failed") {
          order = await setOrderStatus({
            orders,
            order,
            now,
            status: "failed",
            gatewayStatus: "failed",
            source: "return",
            note: "Shopper returned from a failed payment.",
          })
        }
      }

      return redirectToClient(
        res,
        order.paymentAttemptId,
        order.status,
      )
    }),
  )

  // Server-to-server IPN. Safe to call more than once: duplicate or delayed
  // notifications cannot double-credit or downgrade a paid order.
  router.post(
    "/paystation/ipn",
    asyncHandler(async (req, res) => {
      const body = req.body && typeof req.body === "object" ? req.body : {}
      const invoiceNumber = body.invoice_number

      if (!invoiceNumber) {
        return res
          .status(400)
          .json({ status: "error", error: "invoice_number is required." })
      }

      const orders = await getReadyOrders()
      const order = await orders.findOne({
        invoiceNumber: String(invoiceNumber),
      })

      if (!order) {
        return res
          .status(404)
          .json({ status: "error", error: "Unknown invoice." })
      }

      const reported = normalizeTrxStatus(body.trx_status)

      if (reported !== "paid") {
        return res
          .status(422)
          .json({ status: "error", error: "Unexpected IPN status." })
      }

      const amount = Number(body.trx_amount)

      if (!Number.isFinite(amount) || amount !== Number(order.grandTotalBDT)) {
        await setOrderStatus({
          orders,
          order,
          now,
          status: "failed",
          gatewayStatus: "failed",
          source: "ipn",
          note: `IPN amount mismatch: received ${body.trx_amount}, expected ${order.grandTotalBDT}.`,
        }).catch(() => {})

        return res
          .status(422)
          .json({ status: "error", error: "Amount mismatch." })
      }

      if (order.status === "paid") {
        return res.json({ status: "success" })
      }

      const result = await reconcileOrder({
        orders,
        order,
        paystation: getPayStation(),
        now,
        expectedTrxId: body.trx_id ? String(body.trx_id) : null,
        source: "ipn",
      })

      if (result.outcome === "paid") {
        return res.json({ status: "success" })
      }

      if (result.outcome === "processing" || result.outcome === "unavailable") {
        return res
          .status(503)
          .json({ status: "pending", error: "Payment not confirmed yet." })
      }

      if (
        result.outcome === "amount_mismatch" ||
        result.outcome === "trx_mismatch" ||
        result.outcome === "currency_mismatch"
      ) {
        return res
          .status(422)
          .json({ status: "error", error: result.outcome })
      }

      return res
        .status(409)
        .json({ status: "error", error: result.outcome })
    }),
  )

  return router
}
