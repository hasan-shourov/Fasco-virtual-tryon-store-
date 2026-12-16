import { auth } from "./firebase"

const apiUrl = () => import.meta.env.VITE_API_URL || "http://localhost:3001"

export class ApiError extends Error {
  constructor(message, { status, fields, code, data } = {}) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.fields = fields
    this.code = code
    this.data = data
  }
}

export async function apiFetch(path, options = {}) {
  const token = auth.currentUser ? await auth.currentUser.getIdToken() : null
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData

  const response = await fetch(`${apiUrl()}${path}`, {
    ...options,
    headers: {
      ...(options.body && !isFormData
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed with status ${response.status}`, {
      status: response.status,
      fields: data?.fields,
      code: data?.code,
      data,
    })
  }

  return data
}
