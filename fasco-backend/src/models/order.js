import { randomBytes } from "node:crypto"

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "paid",
  "failed",
  "cancelled",
  "refunded",
]

export const FULFILLMENT_STATUSES = [
  "unfulfilled",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]

export const PAYMENT_ATTEMPT_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/

export function isValidPaymentAttemptId(value) {
  return (
    typeof value === "string" &&
    PAYMENT_ATTEMPT_PATTERN.test(value.trim())
  )
}

export function generateInvoiceNumber(now = new Date()) {
  const stamp = now.getTime().toString()
  const random = randomBytes(4).toString("hex")
  return `FS${stamp}${random}`.slice(0, 40)
}

export function normalizeTrxStatus(value) {
  const status = String(value || "")
    .trim()
    .toLowerCase()

  if (
    status === "success" ||
    status === "successful" ||
    status === "paid" ||
    status === "completed"
  ) {
    return "paid"
  }

  if (
    status === "processing" ||
    status === "pending" ||
    status === "initiated"
  ) {
    return "processing"
  }

  if (
    status === "failed" ||
    status === "fail" ||
    status === "failure" ||
    status === "declined" ||
    status === "error"
  ) {
    return "failed"
  }

  if (status === "refund" || status === "refunded") {
    return "refunded"
  }

  if (status === "cancel" || status === "canceled" || status === "cancelled") {
    return "cancelled"
  }

  return "unknown"
}

const DELIVERY_FIELDS = [
  ["firstName", 80],
  ["lastName", 80],
  ["email", 160],
  ["phone", 40],
  ["address", 240],
  ["city", 120],
  ["postalCode", 40],
  ["country", 80],
]

export function validateDeliveryInput(input) {
  const source = input && typeof input === "object" ? input : {}
  const values = {}
  const errors = {}

  for (const [key, max] of DELIVERY_FIELDS) {
    const raw = typeof source[key] === "string" ? source[key].trim() : ""

    if (!raw) {
      errors[key] = "This field is required."
      continue
    }

    if (raw.length > max) {
      errors[key] = `Must be ${max} characters or fewer.`
      continue
    }

    values[key] = raw
  }

  if (values.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email)) {
    errors.email = "Enter a valid email address."
  }

  return { values, errors }
}

export function deliveryName(delivery) {
  return `${delivery?.firstName || ""} ${delivery?.lastName || ""}`.trim()
}

export function buildOrderDocument({
  paymentAttemptId,
  invoiceNumber,
  ownerUid,
  ownerEmail,
  quote,
  delivery,
  giftWrap,
  now,
}) {
  const createdAt = now instanceof Date ? now : new Date()

  return {
    paymentAttemptId,
    invoiceNumber,
    ownerUid,
    ownerEmail: ownerEmail || delivery.email,
    currency: "BDT",
    items: quote.items,
    pricing: quote.pricing,
    grandTotalBDT: quote.pricing.grandTotalBDT,
    giftWrap: Boolean(giftWrap),
    discountCode: quote.pricing.discountCode,
    delivery,
    status: "pending",
    fulfillmentStatus: "unfulfilled",
    gatewayStatus: "initiated",
    gatewayTrxId: null,
    gatewayError: null,
    paymentMethod: null,
    paymentUrl: null,
    paidAt: null,
    lastCheckedAt: null,
    adminNote: null,
    createdAt,
    updatedAt: createdAt,
    history: [
      {
        status: "pending",
        source: "checkout",
        at: createdAt,
      },
    ],
  }
}

export function toPublicOrder(document) {
  if (!document) return null

  return {
    paymentAttemptId: document.paymentAttemptId,
    invoiceNumber: document.invoiceNumber,
    status: document.status,
    currency: document.currency || "BDT",
    items: document.items || [],
    pricing: document.pricing || null,
    grandTotalBDT: document.grandTotalBDT,
    giftWrap: document.giftWrap === true,
    discountCode: document.discountCode || null,
    delivery: document.delivery || null,
    gatewayStatus: document.gatewayStatus || null,
    gatewayTrxId: document.gatewayTrxId || null,
    paymentMethod: document.paymentMethod || null,
    paidAt: document.paidAt || null,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

export function toAdminOrder(document) {
  if (!document) return null

  return {
    paymentAttemptId: document.paymentAttemptId,
    invoiceNumber: document.invoiceNumber,
    ownerUid: document.ownerUid || null,
    ownerEmail: document.ownerEmail || null,
    status: document.status,
    fulfillmentStatus: document.fulfillmentStatus || "unfulfilled",
    currency: document.currency || "BDT",
    items: document.items || [],
    pricing: document.pricing || null,
    grandTotalBDT: document.grandTotalBDT,
    giftWrap: document.giftWrap === true,
    discountCode: document.discountCode || null,
    delivery: document.delivery || null,
    gatewayStatus: document.gatewayStatus || null,
    gatewayTrxId: document.gatewayTrxId || null,
    paymentMethod: document.paymentMethod || null,
    paidAt: document.paidAt || null,
    history: document.history || [],
    adminNote: document.adminNote || null,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

export async function ensureOrderIndexes(collection) {
  await collection.createIndex({ paymentAttemptId: 1 }, { unique: true })
  await collection.createIndex({ invoiceNumber: 1 }, { unique: true })
  await collection.createIndex({ ownerUid: 1, createdAt: -1 })
  await collection.createIndex({ status: 1 })
  await collection.createIndex({ fulfillmentStatus: 1 })
  await collection.createIndex({ createdAt: -1 })
}
