const USD_TO_BDT = 120

export const toBDT = (usd) => Math.round(usd * USD_TO_BDT)

export const formatBDT = (usd) => `৳${toBDT(usd).toLocaleString("en-US")}`

// Formats an amount that is already in BDT (backend quotes and saved orders).
export const formatBDTAmount = (bdt) =>
  `৳${Math.round(Number(bdt) || 0).toLocaleString("en-US")}`

// Authoritative checkout constants (mirrors fasco-backend/src/lib/pricing.js).
export const GIFT_WRAP_BDT = toBDT(10)
export const SHIPPING_BDT = toBDT(40)
export const FREE_SHIPPING_THRESHOLD_BDT = toBDT(150)
