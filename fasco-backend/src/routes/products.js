import { Router } from "express"
import { getProductsCollection } from "../db.js"
import {
  COLLECTION_LABELS,
  PRODUCT_COLLECTIONS,
  ensureProductIndexes,
  getMaxProductId,
  pickEditableFields,
  toAdminProduct,
  toPublicProduct,
  validateProductInput,
} from "../models/product.js"

const MAX_LIMIT = 1000

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

function parseList(value) {
  if (value == null) return []

  const source = Array.isArray(value) ? value : [value]
  const items = []

  for (const entry of source) {
    if (entry == null) continue
    for (const part of String(entry).split(",")) {
      const trimmed = part.trim()
      if (trimmed) items.push(trimmed)
    }
  }

  return [...new Set(items)]
}

function parseNumber(value) {
  if (value == null || value === "") return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function parseProductId(value) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function collectionKeys(values) {
  const reverseLabels = Object.fromEntries(
    Object.entries(COLLECTION_LABELS).map(([key, label]) => [
      label.toLowerCase(),
      key,
    ]),
  )

  return values
    .map((value) => {
      const normalized = value.toLowerCase()
      if (PRODUCT_COLLECTIONS.includes(value)) return value
      if (PRODUCT_COLLECTIONS.includes(normalized)) return normalized
      return reverseLabels[normalized]
    })
    .filter(Boolean)
}

function sortStage(sort) {
  switch (sort) {
    case "price_asc":
    case "Price: Low to High":
      return { effectivePrice: 1, id: 1 }
    case "price_desc":
    case "Price: High to Low":
      return { effectivePrice: -1, id: 1 }
    case "newest":
    case "Newest":
      return { id: -1 }
    case "best_selling":
    case "Best selling":
    default:
      return { id: 1 }
  }
}

export default function createProductRouter({
  getCollection = getProductsCollection,
} = {}) {
  const router = Router()
  let indexesPromise

  async function getReadyCollection() {
    const collection = await getCollection()

    if (!indexesPromise) {
      indexesPromise = ensureProductIndexes(collection).catch((error) => {
        indexesPromise = undefined
        throw error
      })
    }

    await indexesPromise
    return collection
  }

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const query = req.query || {}
      const collection = await getReadyCollection()

      const filter = { isArchived: { $ne: true } }
      const search = typeof query.search === "string" ? query.search.trim() : ""

      if (search) {
        const pattern = new RegExp(escapeRegex(search), "i")
        filter.$or = [{ name: pattern }, { brand: pattern }, { tag: pattern }]
      }

      const categories = parseList(query.category)
      if (categories.length) filter.category = { $in: categories }

      const collections = collectionKeys(parseList(query.collection))
      if (collections.length) filter.collection = { $in: collections }

      const brands = parseList(query.brand)
      if (brands.length) filter.brand = { $in: brands }

      const tags = parseList(query.tag)
      if (tags.length) filter.tag = { $in: tags }

      const sizes = parseList(query.size)
      if (sizes.length) filter.sizes = { $in: sizes }

      const colors = parseList(query.color)
      if (colors.length) filter.colors = { $in: colors }

      const ids = parseList(query.ids)
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value))
      if (ids.length) filter.id = { $in: ids }

      const requestedPage = Math.max(1, parseNumber(query.page) || 1)
      const requestedLimit = parseNumber(query.limit)
      const limit =
        query.all === "true"
          ? MAX_LIMIT
          : Math.min(MAX_LIMIT, Math.max(1, requestedLimit || 12))

      const minPrice = parseNumber(query.minPrice)
      const maxPrice = parseNumber(query.maxPrice)

      const pipeline = [
        { $match: filter },
        { $addFields: { effectivePrice: { $ifNull: ["$salePrice", "$price"] } } },
      ]

      if (minPrice != null || maxPrice != null) {
        const priceMatch = {}
        if (minPrice != null) priceMatch.$gte = minPrice
        if (maxPrice != null) priceMatch.$lte = maxPrice
        pipeline.push({ $match: { effectivePrice: priceMatch } })
      }

      pipeline.push({ $sort: sortStage(query.sort) })
      pipeline.push({
        $facet: {
          data: [
            { $skip: (requestedPage - 1) * limit },
            { $limit: limit },
          ],
          meta: [{ $count: "total" }],
        },
      })

      const [result] = await collection.aggregate(pipeline).toArray()
      const total = result?.meta?.[0]?.total || 0
      const products = (result?.data || []).map(toPublicProduct)

      res.json({
        products,
        page: requestedPage,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      })
    }),
  )

  router.get(
    "/admin/all",
    asyncHandler(async (req, res) => {
      const collection = await getReadyCollection()

      const products = await collection
        .find({})
        .sort({ isArchived: 1, id: 1 })
        .toArray()

      res.json({ products: products.map(toAdminProduct) })
    }),
  )

  router.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const id = parseProductId(req.params.id)

      if (id == null) {
        return res.status(404).json({ error: "Product not found" })
      }

      const collection = await getCollection()
      const product = await collection.findOne({
        id,
        isArchived: { $ne: true },
      })

      if (!product) {
        return res.status(404).json({ error: "Product not found" })
      }

      return res.json({ product: toPublicProduct(product) })
    }),
  )

  router.post(
    "/",
    asyncHandler(async (req, res) => {
      const { values, errors } = validateProductInput(req.body)

      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ error: "Validation failed", fields: errors })
      }

      const collection = await getReadyCollection()

      const now = new Date()
      let nextId = (await getMaxProductId(collection)) + 1
      let inserted

      for (let attempt = 0; attempt < 5 && !inserted; attempt += 1) {
        const document = {
          ...values,
          id: nextId,
          isArchived: false,
          archivedAt: null,
          source: "admin",
          createdAt: now,
          updatedAt: now,
        }

        try {
          await collection.insertOne(document)
          inserted = document
        } catch (error) {
          if (error?.code === 11000 && attempt < 4) {
            nextId += 1
            continue
          }
          throw error
        }
      }

      if (!inserted) {
        return res.status(409).json({
          error: "Could not allocate a unique product ID. Please retry.",
        })
      }

      return res.status(201).json({ product: toAdminProduct(inserted) })
    }),
  )

  router.put(
    "/:id",
    asyncHandler(async (req, res) => {
      const id = parseProductId(req.params.id)

      if (id == null) {
        return res.status(404).json({ error: "Product not found" })
      }

      const collection = await getCollection()
      const existing = await collection.findOne({ id })

      if (!existing) {
        return res.status(404).json({ error: "Product not found" })
      }

      const merged = {
        ...pickEditableFields(existing),
        ...(req.body && typeof req.body === "object" ? req.body : {}),
      }
      const { values, errors } = validateProductInput(merged)

      if (Object.keys(errors).length > 0) {
        return res.status(400).json({ error: "Validation failed", fields: errors })
      }

      await collection.updateOne(
        { id },
        { $set: { ...values, updatedAt: new Date() } },
      )

      const product = await collection.findOne({ id })
      return res.json({ product: toAdminProduct(product) })
    }),
  )

  router.delete(
    "/:id",
    asyncHandler(async (req, res) => {
      const id = parseProductId(req.params.id)

      if (id == null) {
        return res.status(404).json({ error: "Product not found" })
      }

      const collection = await getCollection()
      const result = await collection.findOneAndUpdate(
        { id },
        {
          $set: {
            isArchived: true,
            archivedAt: new Date(),
            updatedAt: new Date(),
          },
        },
        { returnDocument: "after" },
      )
      const product = result?.value === undefined ? result : result.value

      if (!product) {
        return res.status(404).json({ error: "Product not found" })
      }

      return res.json({
        product: toAdminProduct(product),
        archived: true,
      })
    }),
  )

  return router
}




