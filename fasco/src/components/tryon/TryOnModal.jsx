import { useEffect, useId, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Download,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { createTryOn, fetchTryOn } from "../../lib/tryOnApi"
import {
  colorLabel,
  defaultTryOnColor,
  isTerminalTryOnStatus,
  normalizeColor,
  resolveTryOnPreview,
  tryOnColorOptions,
} from "../../lib/tryOn"

const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png"])

function newRequestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `tryon-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function initialColorFor(product, requested) {
  const options = tryOnColorOptions(product)
  const requestedColor = normalizeColor(requested)

  if (requestedColor) {
    const match = options.find(
      (option) =>
        normalizeColor(option.color) === requestedColor && option.available,
    )
    if (match) return match.color
  }

  return defaultTryOnColor(product)
}

export default function TryOnModal({
  open,
  onClose,
  product,
  initialColor,
  returnTo,
}) {
  const titleId = useId()
  const navigate = useNavigate()
  const { user } = useAuth()
  const inputRef = useRef(null)
  const previewUrlRef = useRef("")

  const [color, setColor] = useState(() =>
    initialColorFor(product, initialColor),
  )
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState("")
  const [photoError, setPhotoError] = useState("")
  const [job, setJob] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const options = tryOnColorOptions(product)
  const preview = resolveTryOnPreview(product, color)
  const returnPath = returnTo || `/product/${product.id}`

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    function handleKey(event) {
      if (event.key === "Escape") onClose()
    }

    window.addEventListener("keydown", handleKey)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open || !job?.id || isTerminalTryOnStatus(job.status)) {
      return undefined
    }

    let cancelled = false
    let timeoutId

    async function poll() {
      try {
        const data = await fetchTryOn(job.id)
        if (cancelled) return
        if (String(data.job?.productId) !== String(product.id)) return

        setJob(data.job)

        if (data.job.status === "error") {
          setError(data.job.error || "The try-on could not be completed.")
          return
        }

        if (!isTerminalTryOnStatus(data.job.status)) {
          timeoutId = setTimeout(poll, 4000)
        }
      } catch (pollError) {
        if (cancelled) return

        if (pollError?.status === 401 || pollError?.status === 403) {
          setError(pollError.message || "Sign in again to check this try-on.")
          return
        }

        timeoutId = setTimeout(poll, 5000)
      }
    }

    timeoutId = setTimeout(poll, 1500)

    return () => {
      cancelled = true
      clearTimeout(timeoutId)
    }
  }, [open, job?.id, job?.status, product.id])

  if (!open) return null

  function selectPhotoFile(file) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
    }

    const url = file ? URL.createObjectURL(file) : ""
    previewUrlRef.current = url
    setPhotoFile(file)
    setPhotoPreview(url)
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = ""

    if (!file) return

    if (!ACCEPTED_TYPES.has(file.type)) {
      selectPhotoFile(null)
      setPhotoError("Choose a JPG or PNG photo.")
      return
    }

    if (file.size > MAX_PHOTO_BYTES) {
      selectPhotoFile(null)
      setPhotoError("The photo must be smaller than 10 MB.")
      return
    }

    setPhotoError("")
    setError("")
    setJob(null)
    selectPhotoFile(file)
  }

  function selectColor(nextColor) {
    if (!options.some((entry) => entry.color === nextColor)) return

    setColor(nextColor)
    setJob(null)
    setError("")
  }

  async function generate() {
    setError("")

    if (!preview.available) {
      setError(preview.message)
      return
    }

    if (!user) {
      onClose()
      navigate("/signin", { state: { from: returnPath } })
      return
    }

    if (!user.emailVerified) {
      setError("Verify your email before generating a try-on.")
      return
    }

    if (!photoFile) {
      setPhotoError("Choose a photo to try on this item.")
      inputRef.current?.focus()
      return
    }

    setSubmitting(true)

    try {
      const data = await createTryOn({
        productId: product.id,
        color: color || undefined,
        photo: photoFile,
        requestId: newRequestId(),
      })

      setJob(data.job)

      if (data.job?.status === "error") {
        setError(data.job.error || "The try-on could not be completed.")
      }
    } catch (requestError) {
      if (requestError?.status === 401) {
        onClose()
        navigate("/signin", { state: { from: returnPath } })
        return
      }

      if (requestError?.status === 403) {
        setError(
          "Your email is not verified yet. Verify it, then return here to try on this item.",
        )
        return
      }

      setError(
        requestError?.message ||
          "We could not start the try-on. Please try again.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  function resetPhoto() {
    selectPhotoFile(null)
    setPhotoError("")
    setJob(null)
    setError("")
    inputRef.current?.focus()
  }

  const busy =
    submitting || job?.status === "queued" || job?.status === "running"
  const showResult = job?.status === "success" && job.resultUrl
  const activeOption = options.find((option) => option.color === color)

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto p-4 sm:p-6">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative my-4 w-full max-w-4xl overflow-hidden rounded-lg bg-white shadow-2xl dark:bg-[#17171a]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4 sm:px-6">
          <div>
            <p className="font-jost text-[10px] uppercase tracking-[0.2em] text-mediumgray">
              AI Virtual Try-On
            </p>
            <h2
              id={titleId}
              className="font-volkhov text-[21px] font-bold text-primary dark:text-white"
            >
              {product.name}
            </h2>
            <p className="font-jost text-[12px] text-mediumgray mt-1">
              See this piece on your own photo. Generated by Perfect Corp.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 p-2 text-darkgray transition-colors hover:text-primary dark:text-white"
            aria-label="Close try-on"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid gap-6 px-5 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            <div className="relative aspect-[3/4] overflow-hidden rounded-md border border-hairline bg-lightgray">
              {showResult ? (
                <img
                  src={job.resultUrl}
                  alt={`${product.name} virtual try-on preview`}
                  className="h-full w-full object-cover"
                />
              ) : photoPreview ? (
                <>
                  <img
                    src={photoPreview}
                    alt="Your try-on photo preview"
                    className="h-full w-full object-cover"
                  />
                  {busy && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 px-6 text-center text-white">
                      <Loader2 size={30} className="animate-spin" />
                      <p className="mt-3 font-poppins text-[13px] font-medium">
                        {submitting
                          ? "Starting your try-on..."
                          : job?.status === "queued"
                            ? "Preparing your try-on..."
                            : "Perfect Corp is generating your preview..."}
                      </p>
                      <p className="mt-1 font-jost text-[11px] text-white/75">
                        This can take up to a minute.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <label className="flex h-full cursor-pointer flex-col items-center justify-center px-8 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-primary shadow-sm dark:bg-[#242429] dark:text-white">
                    <ImagePlus size={24} />
                  </span>
                  <span className="mt-4 font-poppins text-[14px] font-medium text-primary dark:text-white">
                    Choose a full-body photo
                  </span>
                  <span className="mt-2 font-jost text-[12px] text-darkgray">
                    Front-facing, one person, face visible. JPG or PNG, under 10
                    MB.
                  </span>
                  <span className="mt-4 inline-flex items-center gap-2 border border-darkgray/25 px-5 py-2 font-poppins text-[12px] font-medium text-darkgray transition-colors hover:border-primary hover:text-primary">
                    <ImagePlus size={14} />
                    Select photo
                  </span>
                  <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={handlePhoto}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {photoPreview && !busy && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="font-poppins text-[12px] font-medium text-darkgray underline underline-offset-4 hover:text-primary dark:text-white"
                >
                  Change photo
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handlePhoto}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={resetPhoto}
                  className="font-poppins text-[12px] font-medium text-mediumgray hover:text-primary dark:hover:text-white"
                >
                  Remove photo
                </button>
              </div>
            )}

            {photoError && (
              <p className="mt-3 font-jost text-[12px] text-accent" role="alert">
                {photoError}
              </p>
            )}
          </div>

          <div className="flex flex-col">
            <div className="rounded-md border border-hairline bg-lightgray/60 p-4 dark:bg-[#1d1d21]">
              <p className="font-jost text-[12px] text-mediumgray">
                Selected item
              </p>
              <div className="mt-3 flex items-center gap-3">
                <img
                  src={preview.image}
                  alt={product.name}
                  className="h-20 w-16 rounded object-cover"
                />
                <div>
                  <p className="font-jost text-[13px] font-medium text-primary dark:text-white">
                    {product.name}
                  </p>
                  <p className="font-jost text-[11px] text-mediumgray mt-1">
                    {activeOption ? colorLabel(activeOption.color) : "Default"}
                  </p>
                </div>
              </div>
            </div>

            {options.length > 1 && (
              <div className="mt-5">
                <p className="font-jost text-[12px] text-darkgray">Color</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {options.map((option) => (
                    <button
                      key={option.color}
                      type="button"
                      onClick={() => selectColor(option.color)}
                      title={option.name}
                      className={`h-8 w-8 rounded-full border-2 transition-all ${
                        color === option.color
                          ? "border-primary ring-2 ring-primary/20"
                          : "border-hairline hover:border-darkgray/50"
                      }`}
                      style={{ backgroundColor: option.color }}
                      aria-label={option.name}
                    />
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="mt-5 rounded-md border border-accent/30 bg-softred px-3 py-3 dark:bg-[#3a2428]">
                <p className="font-jost text-[13px] text-accent" role="alert">
                  {error}
                </p>
                {user && !user.emailVerified && (
                  <Link
                    to="/verify-email"
                    state={{ from: returnPath }}
                    onClick={onClose}
                    className="mt-2 inline-block font-poppins text-[12px] font-medium text-accent underline underline-offset-4"
                  >
                    Verify your email
                  </Link>
                )}
              </div>
            )}

            {showResult ? (
              <div className="mt-5 space-y-3">
                <a
                  href={job.resultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-dark flex w-full items-center justify-center gap-2 py-3 font-poppins text-[13px] font-medium"
                >
                  <Download size={15} />
                  Open full-size preview
                </a>
                <button
                  type="button"
                  onClick={resetPhoto}
                  className="btn-outline flex w-full items-center justify-center gap-2 py-3 font-poppins text-[13px] font-medium"
                >
                  <RotateCcw size={15} />
                  Try another photo
                </button>
                <p className="font-jost text-[11px] text-mediumgray">
                  Preview links are temporary and are not saved by FASCO.
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={generate}
                disabled={busy || !preview.available}
                className="btn-dark mt-5 flex w-full items-center justify-center gap-2 py-3.5 font-poppins text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Sparkles size={16} />
                )}
                {busy
                  ? "Generating..."
                  : user
                    ? user.emailVerified
                      ? "Generate try-on"
                      : "Verify email to try on"
                    : "Sign in to try on"}
              </button>
            )}

            <p className="mt-3 font-jost text-[11px] leading-relaxed text-mediumgray">
              By generating a preview, you agree to send this photo to Perfect
              Corp for AI processing. FASCO does not keep the uploaded photo.
              Use only your own photo.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
