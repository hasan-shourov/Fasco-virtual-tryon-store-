// Authoritative checkout pricing.
//
// Products are stored in MongoDB in USD. The storefront display helper in
// fasco/src/lib/price.js converts USD -> BDT by multiplying by 120 and rounding
// to the nearest taka. That same conversion is reproduced here so the amount
// the shopper sees is exactly the amount sent to PayStation.
//
// Existing storefront rules that are preserved:
//   - FASCO10 gives 10% off the subtotal only.
//   - Gift wrap is $10 (৳1,200).
//   - Shipping is $40 (৳4,800) and is free once the subtotal reaches $150.
//
// The free-shipping boundary is intentionally >= (৳18,000) to match MiniCart's
// "Buy ৳X more" progress bar. The old Checkout page used a strict `> 150`,
// which charged shipping at exactly $150 while MiniCart advertised it free.

export const USD_TO_BDT = 120

export const GIFT_WRAP_USD = 10
export const SHIPPING_USD = 40
export const FREE_SHIPPING_THRESHOLD_USD = 150

export const GIFT_WRAP_BDT = toBDT(GIFT_WRAP_USD)
export const SHIPPING_BDT = toBDT(SHIPPING_USD)
export const FREE_SHIPPING_THRESHOLD_BDT = toBDT(FREE_SHIPPING_THRESHOLD_USD)

export const DISCOUNT_CODES = {
  FASCO10: 0.1,
}

export const MAX_LINE_QUANTITY = 99
export const MAX_CART_LINES = 50

export function toBDT(usd) {
  return Math.round(Number(usd) * USD_TO_BDT)
}

export function effectivePriceUsd(product) {
  if (!product) return 0
  const value = product.salePrice != null ? product.salePrice : product.price
  const price = Number(value)
  return Number.isFinite(price) && price > 0 ? price : 0
}

export function resolveDiscount(code) {
  const requested = typeof code === "string" ? code.trim() : ""
  const normalized = requested.toUpperCase()
  const rate = DISCOUNT_CODES[normalized]

  return {
    requestedCode: requested || null,
    code: rate ? normalized : null,
    rate: rate || 0,
    applied: Boolean(rate),
    valid: requested ? Boolean(rate) : true,
  }
}

function normalizeColor(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : ""
}

function normalizeSize(value) {
  return typeof value === "string" ? value.trim() : ""
}

function variantIssue(product, requested) {
  const sizes = Array.isArray(product.sizes) ? product.sizes : []
  const colors = Array.isArray(product.colors) ? product.colors : []
  const size = normalizeSize(requested.size)
  const color = normalizeColor(requested.color)

  if (size && sizes.length > 0) {
    const match = sizes.find((entry) => normalizeSize(entry) === size)
    if (!match) {
      return `Size ${size} is no longer available for ${product.name}.`
    }
  }

  if (color && colors.length > 0) {
    const match = colors.find((entry) => normalizeColor(entry) === color)
    if (!match) {
      return `That colour is no longer available for ${product.name}.`
    }
  }

  return null
}

function chooseVariant(product, requested) {
  const sizes = Array.isArray(product.sizes) ? product.sizes : []
  const colors = Array.isArray(product.colors) ? product.colors : []
  const size = normalizeSize(requested.size) || sizes[0] || ""
  const requestedColor = normalizeColor(requested.color)
  const color =
    (requestedColor &&
      colors.find((entry) => normalizeColor(entry) === requestedColor)) ||
    requested.color ||
    colors[0] ||
    ""

  return { size, color }
}

export function computePricing({ lines, discountCode, giftWrap }) {
  const subtotalBDT = lines.reduce((sum, line) => sum + line.lineTotalBDT, 0)
  const discount = resolveDiscount(discountCode)
  const discountBDT = discount.applied
    ? Math.round(subtotalBDT * discount.rate)
    : 0
  const giftWrapBDT = giftWrap ? GIFT_WRAP_BDT : 0
  const freeShipping = subtotalBDT >= FREE_SHIPPING_THRESHOLD_BDT
  const shippingBDT = freeShipping ? 0 : SHIPPING_BDT
  const grandTotalBDT = subtotalBDT - discountBDT + giftWrapBDT + shippingBDT

  return {
    currency: "BDT",
    subtotalBDT,
    discountBDT,
    discountApplied: discount.applied,
    discountCode: discount.code,
    discountRequestedCode: discount.requestedCode,
    discountRate: discount.rate,
    discountValid: discount.valid,
    giftWrapBDT,
    giftWrap,
    shippingBDT,
    freeShipping,
    freeShippingThresholdBDT: FREE_SHIPPING_THRESHOLD_BDT,
    amountToFreeShippingBDT: Math.max(
      0,
      FREE_SHIPPING_THRESHOLD_BDT - subtotalBDT,
    ),
    grandTotalBDT,
  }
}

// Builds a quote from raw request items and a product lookup supplied by the
// caller (Atlas). Only available products become payable lines; everything else
// is reported in `issues` so the shopper can confirm the adjusted cart.
export function buildCheckoutQuote({
  requestedItems,
  productsById,
  discountCode,
  giftWrap,
}) {
  const issues = []
  const lines = []
  const seen = new Set()

  for (const raw of requestedItems) {
    const productId = Number(raw?.productId)
    const quantity = Number(raw?.quantity)
    const label =
      typeof raw?.clientName === "string" && raw.clientName.trim()
        ? raw.clientName.trim()
        : `Product ${Number.isFinite(productId) ? productId : ""}`.trim()

    if (!Number.isInteger(productId) || productId <= 0) {
      issues.push({
        code: "INVALID_ITEM",
        message: `${label} has an invalid product reference and was removed.`,
      })
      continue
    }

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_LINE_QUANTITY
    ) {
      issues.push({
        code: "INVALID_QUANTITY",
        productId,
        name: label,
        message: `${label} has an invalid quantity and was removed.`,
      })
      continue
    }

    const key = `${productId}:${normalizeSize(raw?.size)}:${normalizeColor(raw?.color)}`
    if (seen.has(key)) {
      issues.push({
        code: "DUPLICATE_ITEM",
        productId,
        name: label,
        message: `${label} appeared more than once in the cart.`,
      })
      continue
    }
    seen.add(key)

    const product = productsById?.[productId] || null

    if (!product || product.isArchived === true) {
      issues.push({
        code: "PRODUCT_UNAVAILABLE",
        productId,
        name: label,
        message: `${label} is no longer available and was removed.`,
      })
      continue
    }

    if (product.soldOut === true) {
      issues.push({
        code: "SOLD_OUT",
        productId,
        name: product.name || label,
        message: `${product.name || label} is sold out and was removed.`,
      })
      continue
    }

    if (
      product.stock != null &&
      Number.isFinite(Number(product.stock)) &&
      Number(product.stock) < quantity
    ) {
      issues.push({
        code: "INSUFFICIENT_STOCK",
        productId,
        name: product.name || label,
        message: `Only ${Number(product.stock)} of ${product.name || label} remain, so it was removed.`,
      })
      continue
    }

    const variantMessage = variantIssue(product, raw || {})
    if (variantMessage) {
      issues.push({
        code: "VARIANT_UNAVAILABLE",
        productId,
        name: product.name || label,
        message: variantMessage,
      })
      continue
    }

    const unitPriceUsd = effectivePriceUsd(product)
    if (unitPriceUsd <= 0) {
      issues.push({
        code: "INVALID_PRICE",
        productId,
        name: product.name || label,
        message: `${product.name || label} does not have a valid price and was removed.`,
      })
      continue
    }

    const expectedUnitPriceUsd = Number(raw?.expectedUnitPriceUsd)
    if (
      Number.isFinite(expectedUnitPriceUsd) &&
      Math.abs(expectedUnitPriceUsd - unitPriceUsd) > 0.001
    ) {
      issues.push({
        code: "PRICE_CHANGED",
        productId,
        name: product.name || label,
        previousUnitPriceUsd: expectedUnitPriceUsd,
        newUnitPriceUsd: unitPriceUsd,
        message: `The price of ${product.name || label} changed from ${formatUsd(expectedUnitPriceUsd)} to ${formatUsd(unitPriceUsd)}.`,
      })
    }

    const variant = chooseVariant(product, raw || {})
    const unitPriceBDT = toBDT(unitPriceUsd)

    lines.push({
      productId,
      name: product.name || label,
      image: product.image || "",
      brand: product.brand || "",
      size: variant.size,
      color: variant.color,
      quantity,
      unitPriceUsd,
      unitPriceBDT,
      lineTotalBDT: unitPriceBDT * quantity,
    })
  }

  const pricing = computePricing({ lines, discountCode, giftWrap })

  return {
    items: lines,
    pricing,
    issues,
    hasChanges: issues.length > 0,
  }
}

function formatUsd(value) {
  return `$${Number(value).toFixed(2)}`
}
