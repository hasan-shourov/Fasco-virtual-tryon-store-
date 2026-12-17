import { Router } from "express"
import multer from "multer"
import { getProductsCollection, getTryOnsCollection } from "../db.js"
import { validateShopperPhoto } from "../lib/image.js"
import { TryOnError } from "../lib/tryOnErrors.js"
import { YouCamError, createYouCamClient } from "../lib/youcam.js"
import {
  createTryOnJobDocument,
  ensureTryOnIndexes,
  providerErrorMessage,
  resolveTryOnReference,
  toPublicTryOnJob,
  toYouCamCategory,
} from "../models/tryOn.js"

const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const MAX_REQUEST_ID_LENGTH = 128
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}

function parseProductId(value) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function requestIdFrom(req) {
  const header = req.get?.("idempotency-key")
  const body = req.body?.requestId
  const value = typeof header === "string" ? header : body

  if (typeof value !== "string") return null

  const trimmed = value.trim()
  if (
    trimmed.length < 8 ||
    trimmed.length > MAX_REQUEST_ID_LENGTH ||
    !REQUEST_ID_PATTERN.test(trimmed)
  ) {
    return null
  }

  return trimmed
}

function normalizeColor(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : ""
}

export default function createTryOnRouter({
  requireVerified,
  getProducts = getProductsCollection,
  getTryOns = getTryOnsCollection,
  youcam,
  now = () => new Date(),
  rateLimitWindowMs =
    Number(process.env.TRY_ON_RATE_WINDOW_MS) || 10 * 60 * 1000,
  rateLimitMax = Number(process.env.TRY_ON_RATE_LIMIT) || 5,
  providerPollIntervalMs =
    Number(process.env.YOUCAM_POLL_INTERVAL_MS) || 10 * 1000,
} = {}) {
  const router = Router()
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_PHOTO_BYTES,
      files: 1,
      fields: 10,
    },
  })

  let indexesPromise
  let youcamClient
  let injectedYouCam = youcam

  function getYouCam() {
    if (injectedYouCam) {
      return typeof injectedYouCam === "function"
        ? injectedYouCam()
        : injectedYouCam
    }

    if (!youcamClient) {
      youcamClient = createYouCamClient()
    }

    return youcamClient
  }

  async function getReadyTryOns() {
    const collection = await getTryOns()

    if (!indexesPromise) {
      indexesPromise = ensureTryOnIndexes(collection).catch((error) => {
        indexesPromise = undefined
        throw error
      })
    }

    await indexesPromise
    return collection
  }

  function readPhoto(req, res) {
    return new Promise((resolve, reject) => {
      upload.single("photo")(req, res, (error) => {
        if (!error) {
          resolve()
          return
        }

        if (error.code === "LIMIT_FILE_SIZE") {
          reject(
            new TryOnError("The photo must be smaller than 10 MB.", {
              code: "PHOTO_TOO_LARGE",
            }),
          )
          return
        }

        reject(
          new TryOnError("Upload a single JPG or PNG photo.", {
            code: "INVALID_PHOTO_UPLOAD",
          }),
        )
      })
    })
  }

  async function markJobError(collection, job, { code, message }) {
    const updatedAt = now()

    await collection
      .updateOne(
        { id: job.id, ownerUid: job.ownerUid },
        {
          $set: {
            status: "error",
            errorCode: code || "TRY_ON_PROVIDER_ERROR",
            errorMessage: message,
            updatedAt,
          },
        },
      )
      .catch(() => {})

    job.status = "error"
    job.errorCode = code || "TRY_ON_PROVIDER_ERROR"
    job.errorMessage = message
    job.updatedAt = updatedAt
  }

  router.post(
    "/",
    requireVerified,
    asyncHandler(async (req, res) => {
      await readPhoto(req, res)

      const requestId = requestIdFrom(req)

      if (!requestId) {
        return res.status(400).json({
          error: "A valid request ID is required.",
          code: "REQUEST_ID_REQUIRED",
        })
      }

      const productId = parseProductId(req.body?.productId)

      if (productId == null) {
        return res.status(400).json({
          error: "Choose a valid product.",
          code: "INVALID_PRODUCT",
        })
      }

      const requestedColor = normalizeColor(req.body?.color)

      if (requestedColor && !/^#[0-9a-f]{6}$/.test(requestedColor)) {
        return res.status(400).json({
          error: "Choose a valid product color.",
          code: "INVALID_COLOR",
        })
      }

      const collection = await getReadyTryOns()
      const existing = await collection.findOne({
        ownerUid: req.user.uid,
        requestId,
      })

      if (existing) {
        if (
          Number(existing.productId) !== productId ||
          (requestedColor &&
            normalizeColor(existing.color) !== requestedColor)
        ) {
          return res.status(409).json({
            error: "This request ID was already used for another try-on.",
            code: "REQUEST_ID_CONFLICT",
          })
        }

        return res.status(200).json({ job: toPublicTryOnJob(existing) })
      }

      const products = await getProducts()
      const product = await products.findOne({
        id: productId,
        isArchived: { $ne: true },
      })

      if (!product) {
        return res.status(404).json({
          error: "Product not found.",
          code: "PRODUCT_NOT_FOUND",
        })
      }

      const reference = resolveTryOnReference(product, requestedColor)

      if (!reference.available) {
        return res.status(422).json({
          error: reference.message,
          code: "TRY_ON_UNAVAILABLE",
        })
      }

      const image = validateShopperPhoto(req.file?.buffer)

      const windowStart = new Date(now().getTime() - rateLimitWindowMs)
      const recentCount = await collection.countDocuments({
        ownerUid: req.user.uid,
        createdAt: { $gte: windowStart },
      })

      if (recentCount >= rateLimitMax) {
        return res.status(429).json({
          error:
            "You have reached the try-on limit for now. Please try again later.",
          code: "TRY_ON_RATE_LIMITED",
        })
      }

      let provider

      try {
        provider = getYouCam()
      } catch {
        return res.status(503).json({
          error: "Virtual try-on is not configured yet.",
          code: "TRY_ON_NOT_CONFIGURED",
        })
      }

      const job = createTryOnJobDocument({
        ownerUid: req.user.uid,
        product,
        reference,
        requestId,
        now: now(),
      })

      try {
        await collection.insertOne(job)
      } catch (error) {
        if (error?.code === 11000) {
          const duplicate = await collection.findOne({
            ownerUid: req.user.uid,
            requestId,
          })

          if (duplicate) {
            return res.status(200).json({ job: toPublicTryOnJob(duplicate) })
          }
        }

        throw error
      }

      try {
        const file = await provider.createFile({
          buffer: req.file.buffer,
          contentType: image.mime,
          fileName: `shopper-${job.id}.${image.mime === "image/png" ? "png" : "jpg"}`,
        })

        await provider.uploadFile({
          upload: file.upload,
          buffer: req.file.buffer,
          contentType: image.mime,
        })

        const providerTaskId = await provider.createTask({
          srcFileId: file.fileId,
          refFileUrl: reference.image,
          garmentCategory: toYouCamCategory(product.garmentCategory),
        })
        const updatedAt = now()

        await collection.updateOne(
          { id: job.id, ownerUid: job.ownerUid },
          {
            $set: {
              status: "running",
              providerTaskId,
              updatedAt,
            },
          },
        )

        job.status = "running"
        job.providerTaskId = providerTaskId
        job.updatedAt = updatedAt

        return res.status(202).json({ job: toPublicTryOnJob(job) })
      } catch (error) {
        const message =
          error instanceof YouCamError
            ? providerErrorMessage(
                error.code,
                "The try-on service could not start this request.",
              )
            : "The try-on service could not start this request."

        await markJobError(collection, job, {
          code: error?.code,
          message,
        })

        const status = error?.code === "CreditInsufficiency" ? 503 : 502

        return res.status(status).json({
          error: message,
          code: "TRY_ON_PROVIDER_ERROR",
        })
      }
    }),
  )

  router.get(
    "/:id",
    requireVerified,
    asyncHandler(async (req, res) => {
      const collection = await getReadyTryOns()
      let job = await collection.findOne({
        id: req.params.id,
        ownerUid: req.user.uid,
      })

      if (!job) {
        return res.status(404).json({
          error: "Try-on not found.",
          code: "TRY_ON_NOT_FOUND",
        })
      }

      if (job.status === "running" && job.providerTaskId) {
        const nowDate = now()
        const lastPolledAt =
          job.lastPolledAt instanceof Date
            ? job.lastPolledAt.getTime()
            : new Date(job.lastPolledAt || 0).getTime()

        if (nowDate.getTime() - lastPolledAt >= providerPollIntervalMs) {
          await collection.updateOne(
            { id: job.id, ownerUid: job.ownerUid },
            { $set: { lastPolledAt: nowDate } },
          )
          job.lastPolledAt = nowDate

          try {
            const task = await getYouCam().getTask(job.providerTaskId)

            if (task.status === "success" && task.resultUrl) {
              const updatedAt = now()
              await collection.updateOne(
                { id: job.id, ownerUid: job.ownerUid },
                {
                  $set: {
                    status: "success",
                    resultUrl: task.resultUrl,
                    errorCode: null,
                    errorMessage: null,
                    updatedAt,
                  },
                },
              )

              job.status = "success"
              job.resultUrl = task.resultUrl
              job.errorCode = null
              job.errorMessage = null
              job.updatedAt = updatedAt
            } else if (task.status === "error") {
              await markJobError(collection, job, {
                code: task.errorCode,
                message: providerErrorMessage(
                  task.errorCode,
                  task.errorMessage,
                ),
              })
            }
          } catch (error) {
            if (
              error instanceof YouCamError &&
              (error.status === 400 || error.status === 401)
            ) {
              await markJobError(collection, job, {
                code: error.code,
                message:
                  "Virtual try-on is temporarily unavailable. Please try again later.",
              })
            }
          }
        }
      }

      return res.json({ job: toPublicTryOnJob(job) })
    }),
  )

  return router
}
