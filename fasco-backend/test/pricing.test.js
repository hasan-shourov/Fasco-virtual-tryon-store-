import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildCheckoutQuote,
  computePricing,
  FREE_SHIPPING_THRESHOLD_BDT,
  toBDT,
} from "../src/lib/pricing.js"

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

function line(unitPriceUsd, quantity = 1) {
  const unitPriceBDT = toBDT(unitPriceUsd)
  return { unitPriceUsd, unitPriceBDT, lineTotalBDT: unitPriceBDT * quantity }
}

test("USD is converted to BDT exactly once and rounded to the taka", () => {
  assert.equal(toBDT(95.5), 11460)
  assert.equal(toBDT(149.99), 17999)
  assert.equal(FREE_SHIPPING_THRESHOLD_BDT, 18000)
})

test("free shipping starts exactly at the ৳18,000 boundary", () => {
  const atBoundary = computePricing({
    lines: [line(150)],
    discountCode: "",
    giftWrap: false,
  })
  assert.equal(atBoundary.subtotalBDT, 18000)
  assert.equal(atBoundary.freeShipping, true)
  assert.equal(atBoundary.shippingBDT, 0)

  const justBelow = computePricing({
    lines: [line(149.99)],
    discountCode: "",
    giftWrap: false,
  })
  assert.equal(justBelow.freeShipping, false)
  assert.equal(justBelow.shippingBDT, 4800)
  assert.equal(justBelow.grandTotalBDT, 17999 + 4800)
})

test("FASCO10 takes 10% off the subtotal only", () => {
  const pricing = computePricing({
    lines: [line(150)],
    discountCode: "fasco10",
    giftWrap: false,
  })

  assert.equal(pricing.discountApplied, true)
  assert.equal(pricing.discountCode, "FASCO10")
  assert.equal(pricing.discountBDT, 1800)
  assert.equal(pricing.shippingBDT, 0)
  assert.equal(pricing.grandTotalBDT, 16200)
})

test("gift wrap adds ৳1,200 and invalid codes do not discount", () => {
  const pricing = computePricing({
    lines: [line(150)],
    discountCode: "NOTREAL",
    giftWrap: true,
  })

  assert.equal(pricing.discountApplied, false)
  assert.equal(pricing.discountValid, false)
  assert.equal(pricing.giftWrapBDT, 1200)
  assert.equal(pricing.grandTotalBDT, 18000 + 1200)
})

test("unavailable and price-changed items are reported as issues", () => {
  const result = buildCheckoutQuote({
    productsById: {
      1: product({ id: 1, price: 100 }),
      2: product({ id: 2, soldOut: true }),
      3: product({ id: 3, stock: 1 }),
    },
    requestedItems: [
      {
        productId: 1,
        quantity: 1,
        size: "S",
        color: "#000000",
        expectedUnitPriceUsd: 95.5,
        clientName: "Test Jacket",
      },
      { productId: 2, quantity: 1, size: "S", color: "#000000" },
      { productId: 3, quantity: 2, size: "S", color: "#000000" },
      { productId: 4, quantity: 1, size: "S", color: "#000000" },
    ],
    discountCode: "",
    giftWrap: false,
  })

  assert.equal(result.items.length, 1)
  assert.equal(result.items[0].unitPriceBDT, 12000)
  const codes = result.issues.map((issue) => issue.code).sort()
  assert.deepEqual(codes, [
    "INSUFFICIENT_STOCK",
    "PRICE_CHANGED",
    "PRODUCT_UNAVAILABLE",
    "SOLD_OUT",
  ])
  assert.equal(result.hasChanges, true)
})

test("invalid variants are removed from the payable quote", () => {
  const result = buildCheckoutQuote({
    productsById: { 1: product({ id: 1 }) },
    requestedItems: [
      { productId: 1, quantity: 1, size: "XXL", color: "#000000" },
    ],
    discountCode: "",
    giftWrap: false,
  })

  assert.equal(result.items.length, 0)
  assert.equal(result.issues[0].code, "VARIANT_UNAVAILABLE")
})
