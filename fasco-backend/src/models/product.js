export const PRODUCT_CATEGORIES = ["men", "women", "wacc", "macc", "deals"]

export const PRODUCT_COLLECTIONS = [
  "best_sellers",
  "new_arrivals",
  "accessories",
  "discount_deals",
]

export const COLLECTION_LABELS = {
  best_sellers: "Best sellers",
  new_arrivals: "New arrivals",
  accessories: "Accessories",
  discount_deals: "Discount Deals",
}

export const GARMENT_CATEGORIES = [
  "upper_body",
  "lower_body",
  "full_body",
  "shoes",
  "auto",
  "outer",
]

const EDITABLE_FIELDS = [
  "brand",
  "name",
  "price",
  "salePrice",
  "originalPrice",
  "image",
  "gallery",
  "category",
  "rating",
  "reviews",
  "soldOut",
  "almostSoldOut",
  "badge",
  "collection",
  "tag",
  "sizes",
  "colors",
  "viewers",
  "stock",
  "stockTotal",
  "description",
  "details",
  "tryOnImage",
  "tryOnColorImages",
  "garmentCategory",
  "tryOnAvailable",
]

const hasOwn = (value, key) =>
  Object.prototype.hasOwnProperty.call(value, key)

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

function toText(value) {
  if (value == null) return null
  if (typeof value === "string") return value.trim()
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value)
  }
  return undefined
}

function toList(value) {
  if (value == null) return []
  const source = Array.isArray(value) ? value : String(value).split(",")
  const seen = new Set()
  const list = []

  for (const item of source) {
    const text = String(item ?? "").trim()
    if (!text || seen.has(text)) continue
    seen.add(text)
    list.push(text)
  }

  return list
}

export function validateProductInput(input, { partial = false } = {}) {
  const source = input && typeof input === "object" ? input : {}
  const values = {}
  const errors = {}

  const text = (key, { required = false, nullable = false, max = 500 } = {}) => {
    if (!hasOwn(source, key)) {
      if (partial) return
      if (required) {
        errors[key] = "This field is required."
        return
      }
      values[key] = nullable ? null : ""
      return
    }

    const parsed = toText(source[key])

    if (parsed === undefined) {
      errors[key] = "Must be text."
      return
    }

    if (parsed === "" || parsed === null) {
      if (required) {
        errors[key] = "This field is required."
        return
      }
      values[key] = nullable ? null : ""
      return
    }

    if (parsed.length > max) {
      errors[key] = `Must be ${max} characters or fewer.`
      return
    }

    values[key] = parsed
  }

  const number = (
    key,
    { required = false, nullable = false, min, max, integer = false } = {},
  ) => {
    if (!hasOwn(source, key)) {
      if (partial) return
      if (required) {
        errors[key] = "This field is required."
        return
      }
      values[key] = nullable ? null : 0
      return
    }

    const raw = source[key]

    if (raw === "" || raw === null || raw === undefined) {
      if (required) {
        errors[key] = "This field is required."
        return
      }
      values[key] = nullable ? null : 0
      return
    }

    const parsed = Number(raw)

    if (!Number.isFinite(parsed)) {
      errors[key] = "Must be a number."
      return
    }

    if (integer && !Number.isInteger(parsed)) {
      errors[key] = "Must be a whole number."
      return
    }

    if (min != null && parsed < min) {
      errors[key] = `Must be at least ${min}.`
      return
    }

    if (max != null && parsed > max) {
      errors[key] = `Must be at most ${max}.`
      return
    }

    values[key] = parsed
  }

  const boolean = (key, defaultValue = false) => {
    if (!hasOwn(source, key)) {
      if (!partial) values[key] = defaultValue
      return
    }

    const raw = source[key]

    if (typeof raw === "boolean") {
      values[key] = raw
      return
    }

    if (raw === "true" || raw === "false") {
      values[key] = raw === "true"
      return
    }

    errors[key] = "Must be true or false."
  }

  const url = (key, { required = false, nullable = true } = {}) => {
    if (!hasOwn(source, key)) {
      if (partial) return
      if (required) {
        errors[key] = "This field is required."
        return
      }
      values[key] = null
      return
    }

    const parsed = toText(source[key])

    if (parsed === undefined) {
      errors[key] = "Must be text."
      return
    }

    if (parsed === "" || parsed === null) {
      if (required) {
        errors[key] = "This field is required."
        return
      }
      values[key] = null
      return
    }

    if (!isHttpsUrl(parsed)) {
      errors[key] = "Enter a valid HTTPS image URL."
      return
    }

    values[key] = parsed
  }

  const urlList = (key) => {
    if (!hasOwn(source, key)) {
      if (!partial) values[key] = []
      return
    }

    const list = toList(source[key])
    const invalid = list.find((item) => !isHttpsUrl(item))

    if (invalid) {
      errors[key] = `Enter valid HTTPS image URLs. Invalid: ${invalid}`
      return
    }

    values[key] = list
  }

  text("brand", { required: true, max: 120 })
  text("name", { required: true, max: 180 })
  number("price", { required: true, min: 0 })
  number("salePrice", { nullable: true, min: 0 })
  number("originalPrice", { nullable: true, min: 0 })
  url("image", { required: true })
  urlList("gallery")

  text("category", { required: true, max: 40 })
  number("rating", { min: 0, max: 5 })
  text("reviews", { max: 40 })
  boolean("soldOut")
  boolean("almostSoldOut")
  text("badge", { nullable: true, max: 60 })
  text("collection", { required: true, max: 60 })
  text("tag", { required: true, max: 60 })

  if (!hasOwn(source, "sizes")) {
    if (!partial) values.sizes = []
  } else {
    values.sizes = toList(source.sizes)
  }

  if (!hasOwn(source, "colors")) {
    if (!partial) values.colors = []
  } else {
    values.colors = toList(source.colors)
    const invalid = values.colors.find((color) => !/^#[0-9a-fA-F]{6}$/.test(color))
    if (invalid) {
      errors.colors = `Colors must be hex values such as #000000. Invalid: ${invalid}`
    }
  }

  number("viewers", { nullable: true, min: 0, integer: true })
  number("stock", { nullable: true, min: 0, integer: true })
  number("stockTotal", { nullable: true, min: 0, integer: true })
  text("description", { max: 3000 })
  text("details", { max: 3000 })

  url("tryOnImage", { nullable: true })

  if (!hasOwn(source, "tryOnColorImages")) {
    if (!partial) values.tryOnColorImages = []
  } else if (source.tryOnColorImages == null) {
    values.tryOnColorImages = []
  } else if (!Array.isArray(source.tryOnColorImages)) {
    errors.tryOnColorImages =
      "Color try-on references must be a list of color and image pairs."
  } else if (source.tryOnColorImages.length > 20) {
    errors.tryOnColorImages = "Add at most 20 color try-on references."
  } else {
    const seenColors = new Set()
    const references = []

    for (const entry of source.tryOnColorImages) {
      const color =
        entry && typeof entry === "object" ? toText(entry.color) : undefined
      const image =
        entry && typeof entry === "object" ? toText(entry.image) : undefined

      if (!color || !/^#[0-9a-fA-F]{6}$/.test(color)) {
        errors.tryOnColorImages =
          "Each color reference needs a hex color such as #000000."
        break
      }

      if (seenColors.has(color.toLowerCase())) {
        errors.tryOnColorImages = `Duplicate try-on reference for ${color}.`
        break
      }

      if (!image || !isHttpsUrl(image)) {
        errors.tryOnColorImages =
          "Each color reference needs a valid HTTPS image URL."
        break
      }

      seenColors.add(color.toLowerCase())
      references.push({ color, image })
    }

    if (!errors.tryOnColorImages) {
      values.tryOnColorImages = references
    }
  }

  text("garmentCategory", { nullable: true, max: 40 })
  boolean("tryOnAvailable")

  if (values.category && !PRODUCT_CATEGORIES.includes(values.category)) {
    errors.category = `Choose one of: ${PRODUCT_CATEGORIES.join(", ")}.`
  }

  if (values.collection && !PRODUCT_COLLECTIONS.includes(values.collection)) {
    errors.collection = `Choose one of: ${PRODUCT_COLLECTIONS.join(", ")}.`
  }

  if (
    values.garmentCategory &&
    !GARMENT_CATEGORIES.includes(values.garmentCategory)
  ) {
    errors.garmentCategory = `Choose one of: ${GARMENT_CATEGORIES.join(", ")}.`
  }

  if (
    values.salePrice != null &&
    values.price != null &&
    values.salePrice >= values.price
  ) {
    errors.salePrice = "Sale price must be lower than the regular price."
  }

  if (
    values.originalPrice != null &&
    values.price != null &&
    values.originalPrice < values.price
  ) {
    errors.originalPrice = "Original price cannot be lower than the price."
  }

  return { values, errors }
}

export function pickEditableFields(product) {
  const picked = {}

  for (const key of EDITABLE_FIELDS) {
    if (hasOwn(product, key)) picked[key] = product[key]
  }

  return picked
}

export function buildSeedDocument(product, now = new Date()) {
  const { values, errors } = validateProductInput(product)

  if (Object.keys(errors).length > 0) {
    throw new Error(
      `Seed product "${product?.name || product?.id}" is invalid: ${JSON.stringify(errors)}`,
    )
  }

  return {
    ...values,
    id: product.id,
    isArchived: false,
    archivedAt: null,
    source: "seed",
    createdAt: now,
    updatedAt: now,
  }
}

export function toPublicProduct(document) {
  if (!document) return null

  const {
    _id,
    isArchived,
    archivedAt,
    createdAt,
    updatedAt,
    source,
    ...product
  } = document

  return product
}

export function toAdminProduct(document) {
  if (!document) return null

  const { _id, ...product } = document

  return {
    ...product,
    isArchived: product.isArchived === true,
  }
}

export async function ensureProductIndexes(collection) {
  await collection.createIndex({ id: 1 }, { unique: true })
  await collection.createIndex({ isArchived: 1, id: 1 })
  await collection.createIndex({ collection: 1, category: 1 })
}

export async function getMaxProductId(collection) {
  const highest = await collection
    .find({}, { projection: { id: 1 } })
    .sort({ id: -1 })
    .limit(1)
    .next()

  return Number.isFinite(highest?.id) ? highest.id : 0
}
