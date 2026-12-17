import { randomUUID } from "node:crypto"

export const TRY_ON_STATUSES = ["queued", "running", "success", "error"]
export const TRY_ON_RETENTION_MS = 24 * 60 * 60 * 1000

const GARMENT_CATEGORY_MAP = {
  upper_body: "upper_body",
  lower_body: "lower_body",
  full_body: "full_body",
  shoes: "shoes",
  auto: "auto",
  outer: "outer",
  dresses: "full_body",
  outerwear: "outer",
  accessories: "auto",
}

const PROVIDER_ERROR_MESSAGES = {
  error_exceed_max_image_size:
    "The photo is too large. Use an image with sides under 4096 px.",
  exceed_max_filesize: "The photo must be smaller than 10 MB.",
  error_below_min_image_size: "Use a photo at least 512 x 384 px.",
  error_pose:
    "We could not detect a clear standing pose. Use a front-facing full-body photo.",
  error_no_face: "The face must be fully visible in the photo.",
  error_face_parsing: "We could not read the face in that photo. Try another one.",
  error_nsfw_content_detected:
    "That photo could not be used. Choose a different full-body photo.",
  error_multi_person: "Use a photo with only one person in it.",
  error_invalid_ref: "The garment reference image is not suitable for try-on.",
  error_invalid_src:
    "Use a full-body photo that includes your upper body and face.",
  error_apply_region_mismatch:
    "The item does not match the visible body area in that photo. Try another full-body photo.",
  error_download_image:
    "The photo could not be read by the try-on service. Try uploading it again.",
  error_decode_image:
    "The photo could not be read. Use a standard JPG or PNG image.",
  error_inference:
    "The try-on service could not generate a preview from that photo.",
  exceed_nsfw_retry_limits:
    "The try-on service could not produce a safe preview. Try a different photo.",
  invalid_parameter: "The try-on request was not valid. Please try again.",
  unknown_internal_error:
    "The try-on service could not process that photo. Try a different one.",
}

function normalizeColor(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : ""
}

function isHexColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(value)
}

export function toYouCamCategory(category) {
  return GARMENT_CATEGORY_MAP[category] || "auto"
}

export function providerErrorMessage(code, fallback) {
  if (code && PROVIDER_ERROR_MESSAGES[code]) {
    return PROVIDER_ERROR_MESSAGES[code]
  }

  if (code === "CreditInsufficiency") {
    return "Virtual try-on is temporarily unavailable. Please try again later."
  }

  return (
    fallback ||
    "The try-on service could not process that photo. Try a different one."
  )
}

export function resolveTryOnReference(product, requestedColor) {
  const colors = Array.isArray(product?.colors)
    ? product.colors.filter(isHexColor)
    : []

  if (requestedColor && !isHexColor(requestedColor)) {
    return {
      available: false,
      message: "Choose a valid product color before trying it on.",
    }
  }

  const references = Array.isArray(product?.tryOnColorImages)
    ? product.tryOnColorImages.filter(
        (entry) =>
          entry &&
          isHexColor(entry.color) &&
          typeof entry.image === "string" &&
          entry.image.startsWith("https://"),
      )
    : []

  const defaultColor = colors[0] || null
  const color = requestedColor || defaultColor || null
  const exact = color
    ? references.find(
        (entry) => normalizeColor(entry.color) === normalizeColor(color),
      )
    : null
  const image = exact?.image || product?.tryOnImage || product?.image

  if (!image) {
    return {
      available: false,
      message: "This item does not have a usable image for try-on.",
    }
  }

  return {
    available: true,
    image,
    color: exact?.color || color,
    exact: Boolean(exact),
    notice: null,
  }
}

export function createTryOnJobDocument({
  ownerUid,
  product,
  reference,
  requestId,
  now = new Date(),
}) {
  return {
    id: randomUUID(),
    ownerUid,
    productId: product.id,
    productName: product.name,
    color: reference.color || null,
    referenceImage: reference.image,
    referenceExact: reference.exact === true,
    referenceNote: reference.notice || null,
    requestId,
    status: "queued",
    providerTaskId: null,
    resultUrl: null,
    errorCode: null,
    errorMessage: null,
    lastPolledAt: null,
    createdAt: now,
    updatedAt: now,
    expiresAt: new Date(now.getTime() + TRY_ON_RETENTION_MS),
  }
}

export function toPublicTryOnJob(document) {
  if (!document) return null

  return {
    id: document.id,
    productId: document.productId,
    productName: document.productName,
    color: document.color || null,
    status: TRY_ON_STATUSES.includes(document.status)
      ? document.status
      : "error",
    resultUrl: document.status === "success" ? document.resultUrl || null : null,
    error:
      document.status === "error"
        ? document.errorMessage || "The try-on could not be completed."
        : null,
    notice: document.referenceNote || null,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  }
}

export async function ensureTryOnIndexes(collection) {
  await collection.createIndex({ id: 1 }, { unique: true })
  await collection.createIndex({ ownerUid: 1, createdAt: -1 })
  await collection.createIndex(
    { ownerUid: 1, requestId: 1 },
    {
      unique: true,
      partialFilterExpression: { requestId: { $type: "string" } },
    },
  )
  await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
}
