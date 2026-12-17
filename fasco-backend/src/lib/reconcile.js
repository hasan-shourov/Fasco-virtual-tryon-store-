import { normalizeTrxStatus } from "../models/order.js"

// Applies a gateway-validated status to an order. All paid transitions are
// guarded so a duplicate, delayed or out-of-order notification can never
// double-credit or downgrade a paid order.

function unwrap(result) {
  if (result == null) return null
  if (result.value !== undefined) return result.value
  return result
}

async function patchOrder(collection, filter, update) {
  if (typeof collection.findOneAndUpdate === "function") {
    const result = await collection.findOneAndUpdate(filter, update, {
      returnDocument: "after",
    })
    return unwrap(result)
  }

  await collection.updateOne(filter, update)
  return collection.findOne({ paymentAttemptId: filter.paymentAttemptId })
}

export async function markOrderPaid({
  orders,
  order,
  now,
  source,
  trxId,
  paymentMethod,
}) {
  const at = now()
  const filter = {
    paymentAttemptId: order.paymentAttemptId,
    status: { $ne: "paid" },
  }

  const updated = await patchOrder(orders, filter, {
    $set: {
      status: "paid",
      gatewayStatus: "success",
      gatewayTrxId: trxId || order.gatewayTrxId || null,
      paymentMethod: paymentMethod || order.paymentMethod || null,
      paidAt: at,
      lastCheckedAt: at,
      updatedAt: at,
    },
    $push: {
      history: {
        status: "paid",
        source: source || "validation",
        at,
        trxId: trxId || null,
      },
    },
  })

  if (updated) return updated

  // Already paid (or the conditional write missed): return the current order.
  return orders.findOne({ paymentAttemptId: order.paymentAttemptId })
}

export async function setOrderStatus({
  orders,
  order,
  now,
  status,
  gatewayStatus,
  source,
  note,
}) {
  if (order.status === "paid" && status !== "refunded") {
    return order
  }

  const at = now()
  const filter = { paymentAttemptId: order.paymentAttemptId }

  if (status === "refunded") {
    filter.status = { $in: ["paid", "pending", "processing"] }
  } else {
    filter.status = { $in: ["pending", "processing"] }
  }

  const updated = await patchOrder(orders, filter, {
    $set: {
      status,
      gatewayStatus: gatewayStatus || status,
      lastCheckedAt: at,
      updatedAt: at,
    },
    $push: {
      history: {
        status,
        source: source || "validation",
        at,
        note: note || null,
      },
    },
  })

  if (updated) return updated
  return orders.findOne({ paymentAttemptId: order.paymentAttemptId })
}

function amountMatches(order, data) {
  const amount = Number(data?.payment_amount ?? data?.trx_amount)
  return Number.isFinite(amount) && amount === Number(order.grandTotalBDT)
}

function currencyMatches(order, data) {
  if (!data?.currency) return true
  return String(data.currency).toUpperCase() === String(order.currency || "BDT")
}

// Calls the PayStation Transaction Status API and reconciles the saved attempt.
// The browser redirect body is never trusted: only this server-side result can
// move an order to paid.
export async function reconcileOrder({
  orders,
  order,
  paystation,
  now,
  expectedTrxId,
  source,
}) {
  let response

  try {
    response = await paystation.getTransactionStatus(order.invoiceNumber)
  } catch (error) {
    return { order, outcome: "unavailable", error }
  }

  if (String(response?.status_code) !== "200" || !response?.data) {
    return { order, outcome: "not_found", data: response }
  }

  const data = response.data
  const status = normalizeTrxStatus(data.trx_status)
  const trxId = data.trx_id ? String(data.trx_id) : null

  if (status === "paid") {
    if (!amountMatches(order, data)) {
      return { order, outcome: "amount_mismatch", data }
    }

    if (
      expectedTrxId &&
      trxId &&
      String(expectedTrxId) !== String(trxId)
    ) {
      return { order, outcome: "trx_mismatch", data }
    }

    if (!currencyMatches(order, data)) {
      return { order, outcome: "currency_mismatch", data }
    }

    const updated = await markOrderPaid({
      orders,
      order,
      now,
      source,
      trxId,
      paymentMethod: data.payment_method || null,
    })

    return { order: updated, outcome: "paid", data }
  }

  if (status === "processing") {
    return { order, outcome: "processing", data }
  }

  if (status === "failed") {
    const updated = await setOrderStatus({
      orders,
      order,
      now,
      status: "failed",
      gatewayStatus: "failed",
      source,
    })
    return { order: updated, outcome: "failed", data }
  }

  if (status === "refunded") {
    const updated = await setOrderStatus({
      orders,
      order,
      now,
      status: "refunded",
      gatewayStatus: "refund",
      source,
    })
    return { order: updated, outcome: "refunded", data }
  }

  if (status === "cancelled") {
    const updated = await setOrderStatus({
      orders,
      order,
      now,
      status: "cancelled",
      gatewayStatus: "cancelled",
      source,
    })
    return { order: updated, outcome: "cancelled", data }
  }

  return { order, outcome: "unknown", data }
}
