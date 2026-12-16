import { apiFetch } from "./api"

export function createTryOn({ productId, color, photo, requestId }) {
  const form = new FormData()
  form.append("productId", String(productId))
  form.append("requestId", requestId)

  if (color) form.append("color", color)
  if (photo) form.append("photo", photo)

  return apiFetch("/api/try-ons", {
    method: "POST",
    body: form,
  })
}

export function fetchTryOn(id) {
  return apiFetch(`/api/try-ons/${encodeURIComponent(id)}`)
}
