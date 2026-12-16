const ATTEMPT_PREFIX = "fasco.checkout.attempt."
const DELIVERY_PREFIX = "fasco.checkout.delivery."
const LAST_ORDER_PREFIX = "fasco.checkout.last-order."

const ATTEMPT_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/

function getStorage() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null
  } catch {
    return null
  }
}

function uidKey(prefix, uid) {
  return `${prefix}${uid || "guest"}`
}

function newAttemptId() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID()
    }
  } catch {
    // fall through to the timestamp-based id
  }

  return `att-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

// Stable fingerprint of what the shopper is paying for. The same fingerprint
// reuses one payment attempt across refreshes so PayStation is not asked to
// start a second payment for an identical cart.
export function cartSignature(items, giftWrap, discountCode) {
  const normalized = (Array.isArray(items) ? items : [])
    .map((item) => ({
      productId: Number(item?.productId),
      size: typeof item?.size === "string" ? item.size : "",
      color: typeof item?.color === "string" ? item.color : "",
      quantity: Number(item?.quantity) || 0,
    }))
    .sort(
      (a, b) =>
        a.productId - b.productId ||
        a.size.localeCompare(b.size) ||
        a.color.localeCompare(b.color),
    )

  return JSON.stringify({
    items: normalized,
    giftWrap: giftWrap === true,
    discountCode:
      typeof discountCode === "string" ? discountCode.trim().toUpperCase() : "",
  })
}

export function getOrCreatePaymentAttemptId(uid, signature) {
  const storage = getStorage()
  const key = uidKey(ATTEMPT_PREFIX, uid)

  if (storage) {
    try {
      const raw = storage.getItem(key)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (
          parsed?.signature === signature &&
          typeof parsed?.paymentAttemptId === "string" &&
          ATTEMPT_PATTERN.test(parsed.paymentAttemptId)
        ) {
          return parsed.paymentAttemptId
        }
      }
    } catch {
      // fall through and create a fresh attempt
    }
  }

  const paymentAttemptId = newAttemptId()

  if (storage) {
    try {
      storage.setItem(key, JSON.stringify({ signature, paymentAttemptId }))
    } catch {
      // ignore storage failures; the attempt still works for this page view
    }
  }

  return paymentAttemptId
}

export function rotatePaymentAttemptId(uid) {
  const storage = getStorage()
  if (!storage) return

  try {
    storage.removeItem(uidKey(ATTEMPT_PREFIX, uid))
  } catch {
    // ignore
  }
}

export function saveLastOrderAttempt(uid, paymentAttemptId) {
  const storage = getStorage()
  if (!storage) return

  try {
    storage.setItem(uidKey(LAST_ORDER_PREFIX, uid), paymentAttemptId)
  } catch {
    // ignore
  }
}

export function loadLastOrderAttempt(uid) {
  const storage = getStorage()
  if (!storage) return null

  try {
    return storage.getItem(uidKey(LAST_ORDER_PREFIX, uid)) || null
  } catch {
    return null
  }
}

export function loadDelivery(uid) {
  const storage = getStorage()
  if (!storage) return {}

  try {
    const raw = storage.getItem(uidKey(DELIVERY_PREFIX, uid))
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

export function saveDelivery(uid, delivery) {
  const storage = getStorage()
  if (!storage) return

  try {
    storage.setItem(uidKey(DELIVERY_PREFIX, uid), JSON.stringify(delivery))
  } catch {
    // ignore
  }
}
