import { apiFetch } from "./api"

function toQuery(params = {}) {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value == null || value === "") continue
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item != null && item !== "") search.append(key, item)
      }
      continue
    }
    search.set(key, String(value))
  }

  const query = search.toString()
  return query ? `?${query}` : ""
}

export function fetchProducts(params = {}) {
  return apiFetch(`/api/products${toQuery(params)}`)
}

export function fetchProduct(id) {
  return apiFetch(`/api/products/${encodeURIComponent(id)}`)
}

export function fetchAdminProducts() {
  return apiFetch("/api/products/admin/all")
}

export function createProduct(payload) {
  return apiFetch("/api/products", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function updateProduct(id, payload) {
  return apiFetch(`/api/products/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export function deleteProduct(id) {
  return apiFetch(`/api/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  })
}
