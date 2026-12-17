import { Router } from "express"
import { getOrdersCollection } from "../db.js"
import { createPayStationClient } from "../lib/paystation.js"
import { reconcileOrder } from "../lib/reconcile.js"
import {
  FULFILLMENT_STATUSES,
  ORDER_STATUSES,
  ensureOrderIndexes,
  toAdminOrder,
  toPublicOrder,
} from "../models/order.js"

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function parsePositiveInt(value) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function buildAdminFilter(query) {
  const filter = {}

  const status = typeof query.status === "string" ? query.status.trim() : ""
  if (status && ORDER_STATUSES.includes(status)) {
    filter.status = status
  }

  const fulfillmentStatus =
    typeof query.fulfillmentStatus === "string"
      ? query.fulfillmentStatus.trim()
      : ""
  if (fulfillmentStatus && FULFILLMENT_STATUSES.includes(fulfillmentStatus)) {
    filter.fulfillmentStatus = fulfillmentStatus
  }

  const search = typeof query.search === "string" ? query.search.trim() : ""
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i")
    filter.$or = [
      { invoiceNumber: pattern },
      { ownerEmail: pattern },
      { "delivery.email": pattern },
      { "delivery.firstName": pattern },
      { "delivery.lastName": pattern },
    ]
  }

  return filter
}

async function countOrders(orders, filter) {
  if (typeof orders.countDocuments === "function") {
    return orders.countDocuments(filter)
  }

  const documents = await orders.find(filter).toArray()
  return documents.length
}

function emptyBreakdown(keys) {
  const counts = {}
  for (const key of keys) counts[key] = 0
  return counts
}

async function buildSummary(orders) {
  if (typeof orders.aggregate === "function") {
    const [result] = await orders
      .aggregate([
        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: null,
                  totalOrders: { $sum: 1 },
                  paidOrders: {
                    $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] },
                  },
                  totalPaidRevenueBDT: {
                    $sum: {
                      $cond: [
                        { $eq: ["$status", "paid"] },
                        { $ifNull: ["$grandTotalBDT", 0] },
                        0,
                      ],
                    },
                  },
                },
              },
            ],
            statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
            fulfillments: [
              { $group: { _id: "$fulfillmentStatus", count: { $sum: 1 } } },
            ],
          },
        },
      ])
      .toArray()

    const totals = result?.totals?.[0] || {}
    const statusBreakdown = emptyBreakdown(ORDER_STATUSES)
    const fulfillmentBreakdown = emptyBreakdown(FULFILLMENT_STATUSES)

    for (const row of result?.statuses || []) {
      if (row?._id && statusBreakdown[row._id] !== undefined) {
        statusBreakdown[row._id] = row.count
      }
    }

    for (const row of result?.fulfillments || []) {
      const key = row?._id || "unfulfilled"
      if (fulfillmentBreakdown[key] !== undefined) {
        fulfillmentBreakdown[key] = row.count
      }
    }

    return {
      totalOrders: totals.totalOrders || 0,
      paidOrders: totals.paidOrders || 0,
      totalPaidRevenueBDT: totals.totalPaidRevenueBDT || 0,
      statusBreakdown,
      fulfillmentBreakdown,
    }
  }

  const documents = await orders.find({}).toArray()
  const statusBreakdown = emptyBreakdown(ORDER_STATUSES)
  const fulfillmentBreakdown = emptyBreakdown(FULFILLMENT_STATUSES)

  let paidOrders = 0
  let totalPaidRevenueBDT = 0

  for (const document of documents) {
    if (document.status && statusBreakdown[document.status] !== undefined) {
      statusBreakdown[document.status] += 1
    }

    const fulfillment = document.fulfillmentStatus || "unfulfilled"
    if (fulfillmentBreakdown[fulfillment] !== undefined) {
      fulfillmentBreakdown[fulfillment] += 1
    }

    if (document.status === "paid") {
      paidOrders += 1
      totalPaidRevenueBDT += Number(document.grandTotalBDT) || 0
    }
  }

  return {
    totalOrders: documents.length,
    paidOrders,
    totalPaidRevenueBDT,
    statusBreakdown,
    fulfillmentBreakdown,
  }
}

function unwrapUpdateResult(result) {
  if (result == null) return null
  if (result.value !== undefined) return result.value
  return result
}

export default function createOrdersRouter({
  requireVerified,
  requireAdmin,
  getOrders = getOrdersCollection,
  paystation,
  now = () => new Date(),
  reconcileIntervalMs =
    Number(process.env.ORDER_RECONCILE_INTERVAL_MS) || 8000,
} = {}) {
  const router = Router()
  let paystationClient = paystation
  let indexesPromise

  // The admin guard is supplied by api.js. Routers created in isolation (for
  // example other test suites) still get a safe guard that never exposes data.
  const adminGuard =
    typeof requireAdmin === "function"
      ? requireAdmin
      : (req, res, next) => {
          if (req.user?.admin === true) return next()
          return res.status(403).json({ error: "Admin access required" })
        }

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

  router.get(
    "/admin/all",
    adminGuard,
    asyncHandler(async (req, res) => {
      const query = req.query || {}
      const orders = await getReadyOrders()

      const filter = buildAdminFilter(query)
      const requestedPage = Math.max(1, parsePositiveInt(query.page) || 1)
      const limit = Math.min(
        MAX_PAGE_SIZE,
        Math.max(1, parsePositiveInt(query.limit) || DEFAULT_PAGE_SIZE),
      )

      const [documents, total, summary] = await Promise.all([
        orders
          .find(filter)
          .sort({ createdAt: -1 })
          .skip((requestedPage - 1) * limit)
          .limit(limit)
          .toArray(),
        countOrders(orders, filter),
        buildSummary(orders),
      ])

      return res.json({
        orders: documents.map(toAdminOrder),
        page: requestedPage,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        summary,
      })
    }),
  )

  router.patch(
    "/admin/:paymentAttemptId",
    adminGuard,
    asyncHandler(async (req, res) => {
      const body = req.body && typeof req.body === "object" ? req.body : {}
      const fulfillmentStatus =
        typeof body.fulfillmentStatus === "string"
          ? body.fulfillmentStatus.trim()
          : ""

      if (!FULFILLMENT_STATUSES.includes(fulfillmentStatus)) {
        return res.status(400).json({
          error: "Invalid fulfillment status.",
          code: "INVALID_FULFILLMENT_STATUS",
        })
      }

      let note = null
      const set = { fulfillmentStatus, updatedAt: now() }

      if (Object.prototype.hasOwnProperty.call(body, "adminNote")) {
        if (body.adminNote != null && typeof body.adminNote !== "string") {
          return res.status(400).json({
            error: "Admin note must be text.",
            code: "INVALID_ADMIN_NOTE",
          })
        }
        note = typeof body.adminNote === "string" ? body.adminNote.trim() : ""
        set.adminNote = note || null
      }

      const orders = await getReadyOrders()
      const order = await orders.findOne({
        paymentAttemptId: req.params.paymentAttemptId,
      })

      if (!order) {
        return res.status(404).json({
          error: "Order not found.",
          code: "ORDER_NOT_FOUND",
        })
      }

      const update = {
        $set: set,
        $push: {
          history: {
            status: fulfillmentStatus,
            source: "admin",
            by: req.user.uid,
            note: note || null,
            at: set.updatedAt,
          },
        },
      }

      let updated
      if (typeof orders.findOneAndUpdate === "function") {
        const result = await orders.findOneAndUpdate(
          { paymentAttemptId: order.paymentAttemptId },
          update,
          { returnDocument: "after" },
        )
        updated = unwrapUpdateResult(result)
      } else {
        await orders.updateOne(
          { paymentAttemptId: order.paymentAttemptId },
          update,
        )
        updated = await orders.findOne({
          paymentAttemptId: order.paymentAttemptId,
        })
      }

      if (!updated) {
        return res.status(404).json({
          error: "Order not found.",
          code: "ORDER_NOT_FOUND",
        })
      }

      return res.json({ order: toAdminOrder(updated) })
    }),
  )

  router.get(
    "/:paymentAttemptId",
    requireVerified,
    asyncHandler(async (req, res) => {
      const orders = await getReadyOrders()
      let order = await orders.findOne({
        paymentAttemptId: req.params.paymentAttemptId,
        ownerUid: req.user.uid,
      })

      if (!order) {
        return res.status(404).json({
          error: "Order not found.",
          code: "ORDER_NOT_FOUND",
        })
      }

      const active = order.status === "pending" || order.status === "processing"

      if (active) {
        const lastChecked = order.lastCheckedAt
          ? new Date(order.lastCheckedAt).getTime()
          : 0
        const due = now().getTime() - lastChecked >= reconcileIntervalMs

        if (due) {
          try {
            const result = await reconcileOrder({
              orders,
              order,
              paystation: getPayStation(),
              now,
              source: "order-read",
            })
            order = result.order
          } catch {
            // Keep the stored status if the gateway is unreachable.
          }
        }
      }

      return res.json({ order: toPublicOrder(order) })
    }),
  )

  return router
}
