import { apiFetch } from "./api"

export function quoteCheckout(payload) {
  return apiFetch("/api/checkout/quote", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function startCheckout(payload) {
  return apiFetch("/api/checkout/pay", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function fetchOrder(paymentAttemptId) {
  return apiFetch(`/api/orders/${encodeURIComponent(paymentAttemptId)}`)
}

function toQuery(params = {}) {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value == null || value === "") continue
    search.set(key, String(value))
  }

  const query = search.toString()
  return query ? `?${query}` : ""
}

export function fetchAdminOrders(params = {}) {
  return apiFetch(`/api/orders/admin/all${toQuery(params)}`)
}

export function updateAdminOrder(paymentAttemptId, payload) {
  return apiFetch(
    `/api/orders/admin/${encodeURIComponent(paymentAttemptId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  )
}
