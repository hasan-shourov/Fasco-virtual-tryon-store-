import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  AlertTriangle,
  Image as ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react"
import PageHeader from "../components/layout/PageHeader"
import Breadcrumbs from "../components/layout/Breadcrumbs"
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncState"
import { useProducts } from "../context/ProductsContext"
import {
  createProduct,
  deleteProduct,
  fetchAdminProducts,
  updateProduct,
} from "../lib/productApi"
import { formatBDT } from "../lib/price"
import { categories } from "../data/products"

const COLLECTION_OPTIONS = [
  { value: "best_sellers", label: "Best sellers" },
  { value: "new_arrivals", label: "New arrivals" },
  { value: "accessories", label: "Accessories" },
  { value: "discount_deals", label: "Discount Deals" },
]

const inputClass =
  "w-full border border-darkgray/25 rounded-md px-3 py-2.5 font-jost text-[13px] bg-white dark:bg-[#17171a] focus:outline-none focus:border-primary transition-colors"

const emptyForm = {
  brand: "",
  name: "",
  price: "",
  salePrice: "",
  originalPrice: "",
  image: "",
  gallery: "",
  category: "women",
  collection: "new_arrivals",
  tag: "",
  rating: "",
  reviews: "",
  badge: "",
  sizes: "",
  colors: "",
  description: "",
  details: "",
  soldOut: false,
  almostSoldOut: false,
  viewers: "",
  stock: "",
  stockTotal: "",
}

function splitList(value) {
  return [
    ...new Set(
      String(value || "")
        .split(/[,\n]/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ]
}

function toForm(product) {
  return {
    brand: product.brand || "",
    name: product.name || "",
    price: product.price ?? "",
    salePrice: product.salePrice ?? "",
    originalPrice: product.originalPrice ?? "",
    image: product.image || "",
    gallery: (product.gallery || []).join("\n"),
    category: product.category || "women",
    collection: product.collection || "new_arrivals",
    tag: product.tag || "",
    rating: product.rating ?? "",
    reviews: product.reviews || "",
    badge: product.badge || "",
    sizes: (product.sizes || []).join(", "),
    colors: (product.colors || []).join(", "),
    description: product.description || "",
    details: product.details || "",
    soldOut: product.soldOut === true,
    almostSoldOut: product.almostSoldOut === true,
    viewers: product.viewers ?? "",
    stock: product.stock ?? "",
    stockTotal: product.stockTotal ?? "",
  }
}

function optionalNumber(value) {
  return value === "" || value == null ? null : Number(value)
}

function buildPayload(form) {
  return {
    brand: form.brand.trim(),
    name: form.name.trim(),
    price: optionalNumber(form.price),
    salePrice: optionalNumber(form.salePrice),
    originalPrice: optionalNumber(form.originalPrice),
    image: form.image.trim(),
    gallery: splitList(form.gallery.replace(/\n/g, ",")),
    category: form.category,
    collection: form.collection,
    tag: form.tag.trim(),
    rating: form.rating === "" ? 0 : Number(form.rating),
    reviews: form.reviews.trim(),
    badge: form.badge.trim() || null,
    sizes: splitList(form.sizes),
    colors: splitList(form.colors),
    description: form.description.trim(),
    details: form.details.trim(),
    soldOut: form.soldOut,
    almostSoldOut: form.almostSoldOut,
    viewers: optionalNumber(form.viewers),
    stock: optionalNumber(form.stock),
    stockTotal: optionalNumber(form.stockTotal),
  }
}

function imageUrl(value) {
  return /^https:\/\//i.test(value || "") ? value : ""
}

function ImagePreview({ url, alt }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [url])

  if (!imageUrl(url)) {
    return (
      <div className="flex h-40 flex-col items-center justify-center rounded-md border border-dashed border-darkgray/25 bg-lightgray text-center">
        <ImageIcon size={22} className="text-mediumgray" />
        <p className="font-jost text-[12px] text-mediumgray mt-2 px-4">
          Paste an HTTPS image URL to preview it here.
        </p>
      </div>
    )
  }

  if (failed) {
    return (
      <div className="flex h-40 flex-col items-center justify-center rounded-md border border-dashed border-accent/40 bg-softred text-center">
        <AlertTriangle size={20} className="text-accent" />
        <p className="font-jost text-[12px] text-accent mt-2 px-4">
          Image could not be loaded from that URL.
        </p>
      </div>
    )
  }

  return (
    <img
      src={url}
      alt={alt}
      className="h-40 w-full rounded-md object-cover bg-lightgray"
      onError={() => setFailed(true)}
    />
  )
}

function Field({ label, error, hint, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="block font-jost text-[12px] text-darkgray mb-1.5">
        {label}
      </span>
      {children}
      {hint && !error && (
        <span className="block font-jost text-[11px] text-mediumgray mt-1">
          {hint}
        </span>
      )}
      {error && (
        <span className="block font-jost text-[11px] text-accent mt-1">
          {error}
        </span>
      )}
    </label>
  )
}

export default function AdminProducts() {
  const { refresh: refreshStorefront } = useProducts()

  const [products, setProducts] = useState([])
  const [listStatus, setListStatus] = useState("idle")
  const [listError, setListError] = useState("")

  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState("")
  const [notice, setNotice] = useState("")

  const loadAdminProducts = useCallback(async () => {
    setListStatus("loading")
    setListError("")

    try {
      const data = await fetchAdminProducts()
      setProducts(Array.isArray(data.products) ? data.products : [])
      setListStatus("ready")
    } catch (error) {
      setListError(
        error?.status === 401
          ? "Could not verify your session. Please refresh and try again."
          : error?.message || "Could not load products.",
      )
      setListStatus("error")
    }
  }, [])

  useEffect(() => {
    loadAdminProducts()
  }, [loadAdminProducts])

  const activeProducts = useMemo(
    () => products.filter((product) => !product.isArchived),
    [products],
  )
  const archivedProducts = useMemo(
    () => products.filter((product) => product.isArchived),
    [products],
  )

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setFieldErrors({})
    setFormError("")
    setFormOpen(true)
  }

  function openEdit(product) {
    setEditingId(product.id)
    setForm(toForm(product))
    setFieldErrors({})
    setFormError("")
    setFormOpen(true)
  }

  function closeForm() {
    if (saving) return
    setFormOpen(false)
    setFieldErrors({})
    setFormError("")
  }

  function updateField(name, value) {
    setForm((previous) => ({ ...previous, [name]: value }))
    setFieldErrors((previous) => {
      if (!previous[name]) return previous
      const next = { ...previous }
      delete next[name]
      return next
    })
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaving(true)
    setFieldErrors({})
    setFormError("")

    try {
      const payload = buildPayload(form)

      if (editingId != null) {
        await updateProduct(editingId, payload)
        setNotice(`Product #${editingId} updated.`)
      } else {
        const data = await createProduct(payload)
        setNotice(`Product #${data.product?.id} created.`)
      }

      setFormOpen(false)
      await loadAdminProducts()
      await refreshStorefront()
    } catch (error) {
      setFieldErrors(error?.fields || {})
      setFormError(error?.message || "Could not save the product.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return

    setDeleting(true)
    setDeleteError("")

    try {
      await deleteProduct(deleteTarget.id)
      setNotice(`Product #${deleteTarget.id} archived and removed from the storefront.`)
      setDeleteTarget(null)
      await loadAdminProducts()
      await refreshStorefront()
    } catch (error) {
      setDeleteError(error?.message || "Could not delete the product.")
    } finally {
      setDeleting(false)
    }
  }

  const header = (
    <PageHeader
      title="Admin · Products"
      breadcrumbs={
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Admin" },
            { label: "Products" },
          ]}
        />
      }
    />
  )

  return (
    <div>
      {header}
      <div className="py-10 lg:py-12">
        <div className="container-x">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-volkhov text-[22px] font-bold text-primary dark:text-white">
                Product catalog
              </h2>
              <p className="font-jost text-[13px] text-mediumgray mt-1">
                {activeProducts.length} active · {archivedProducts.length} archived
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/admin/orders"
                className="btn-outline inline-flex items-center gap-2 px-5 py-2.5 rounded text-[12px] font-poppins font-medium"
              >
                Manage orders
              </Link>
              <button
                type="button"
                onClick={loadAdminProducts}
                className="btn-outline inline-flex items-center gap-2 px-5 py-2.5 rounded text-[12px] font-poppins font-medium"
              >
                <RefreshCw size={14} />
                Refresh
              </button>
              <button
                type="button"
                onClick={openCreate}
                className="btn-dark inline-flex items-center gap-2 px-5 py-2.5 rounded text-[12px] font-poppins font-medium"
              >
                <Plus size={15} />
                Add product
              </button>
            </div>
          </div>

          {notice && (
            <div className="flex items-start justify-between gap-4 border border-green-600/30 bg-green-50 dark:bg-green-950/30 text-green-800 dark:text-green-300 rounded-md px-4 py-3 mb-5">
              <p className="font-jost text-[13px]">{notice}</p>
              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss notice"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {listStatus === "loading" ? (
            <LoadingState label="Loading products..." />
          ) : listStatus === "error" ? (
            <ErrorState message={listError} onRetry={loadAdminProducts} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No products yet"
              description="Seed the catalog or add the first product."
              action={
                <button
                  type="button"
                  onClick={openCreate}
                  className="btn-dark inline-flex mt-6 px-8 py-3 rounded-md text-[13px] font-poppins font-medium"
                >
                  Add product
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-4 border border-hairline rounded-md p-4 bg-white dark:bg-[#17171a]"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full sm:w-20 h-40 sm:h-24 object-cover rounded-sm bg-lightgray"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-jost text-[10px] text-mediumgray uppercase tracking-[0.18em]">
                      {product.brand} · ID #{product.id}
                    </p>
                    <h3 className="font-volkhov text-[17px] font-bold text-primary dark:text-white truncate">
                      {product.name}
                    </h3>
                    <p className="font-jost text-[12px] text-darkgray mt-1">
                      {product.category} · {product.collection} · {product.tag}
                    </p>
                    <p className="font-jost text-[13px] text-primary dark:text-white mt-1">
                      {formatBDT(product.salePrice ?? product.price)}
                      {product.salePrice != null && (
                        <span className="text-mediumgray line-through ml-2 text-[12px]">
                          {formatBDT(product.price)}
                        </span>
                      )}
                    </p>

                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {product.isArchived && (
                      <span className="font-poppins text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-darkgray text-white">
                        Archived
                      </span>
                    )}
                    {product.soldOut && (
                      <span className="font-poppins text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-accent text-white">
                        Sold out
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(product)}
                      disabled={product.isArchived}
                      className="inline-flex items-center gap-1.5 border border-darkgray/25 rounded px-3 py-2 font-poppins text-[11px] font-medium text-darkgray hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Pencil size={13} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError("")
                        setDeleteTarget(product)
                      }}
                      disabled={product.isArchived}
                      className="inline-flex items-center gap-1.5 border border-accent/30 rounded px-3 py-2 font-poppins text-[11px] font-medium text-accent hover:bg-accent hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 sm:p-6 overflow-y-auto">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={closeForm}
          />
          <div className="relative w-full max-w-5xl my-6 bg-white dark:bg-[#17171a] rounded-lg shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-hairline">
              <div>
                <h2 className="font-volkhov text-[20px] font-bold text-primary dark:text-white">
                  {editingId != null ? `Edit product #${editingId}` : "Add product"}
                </h2>
                <p className="font-jost text-[12px] text-mediumgray mt-0.5">
                  Prices are stored in USD and displayed in BDT using the existing storefront conversion.
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="text-darkgray hover:text-primary dark:text-white"
                aria-label="Close product form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="px-6 py-5 space-y-7 max-h-[calc(92vh-140px)] overflow-y-auto">
                {formError && (
                  <div
                    className="border border-accent/40 bg-softred dark:bg-[#3a2428] text-accent rounded-md px-4 py-3 font-jost text-[13px]"
                    role="alert"
                  >
                    {formError}
                  </div>
                )}

                <section>
                  <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-3">
                    Basics
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Field label="Brand" error={fieldErrors.brand}>
                      <input
                        value={form.brand}
                        onChange={(e) => updateField("brand", e.target.value)}
                        className={`${inputClass} ${fieldErrors.brand ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Name" error={fieldErrors.name} className="lg:col-span-2">
                      <input
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        className={`${inputClass} ${fieldErrors.name ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Category" error={fieldErrors.category}>
                      <select
                        value={form.category}
                        onChange={(e) => updateField("category", e.target.value)}
                        className={`${inputClass} ${fieldErrors.category ? "border-accent" : ""}`}
                      >
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Collection" error={fieldErrors.collection}>
                      <select
                        value={form.collection}
                        onChange={(e) => updateField("collection", e.target.value)}
                        className={`${inputClass} ${fieldErrors.collection ? "border-accent" : ""}`}
                      >
                        {COLLECTION_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Tag" error={fieldErrors.tag}>
                      <input
                        value={form.tag}
                        onChange={(e) => updateField("tag", e.target.value)}
                        className={`${inputClass} ${fieldErrors.tag ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Badge" error={fieldErrors.badge} hint="Optional, such as Sale or New.">
                      <input
                        value={form.badge}
                        onChange={(e) => updateField("badge", e.target.value)}
                        className={`${inputClass} ${fieldErrors.badge ? "border-accent" : ""}`}
                      />
                    </Field>
                  </div>
                </section>

                <section>
                  <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-3">
                    Price & inventory
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Field
                      label="Price (USD)"
                      error={fieldErrors.price}
                      hint={form.price !== "" ? formatBDT(Number(form.price) || 0) : ""}
                    >
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.price}
                        onChange={(e) => updateField("price", e.target.value)}
                        className={`${inputClass} ${fieldErrors.price ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Sale price (USD)" error={fieldErrors.salePrice}>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.salePrice}
                        onChange={(e) => updateField("salePrice", e.target.value)}
                        className={`${inputClass} ${fieldErrors.salePrice ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Original price (USD)" error={fieldErrors.originalPrice}>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.originalPrice}
                        onChange={(e) => updateField("originalPrice", e.target.value)}
                        className={`${inputClass} ${fieldErrors.originalPrice ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Rating (0-5)" error={fieldErrors.rating}>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        value={form.rating}
                        onChange={(e) => updateField("rating", e.target.value)}
                        className={`${inputClass} ${fieldErrors.rating ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Reviews label" error={fieldErrors.reviews} hint="Display text such as 4.1k.">
                      <input
                        value={form.reviews}
                        onChange={(e) => updateField("reviews", e.target.value)}
                        className={`${inputClass} ${fieldErrors.reviews ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Stock" error={fieldErrors.stock}>
                      <input
                        type="number"
                        min="0"
                        value={form.stock}
                        onChange={(e) => updateField("stock", e.target.value)}
                        className={`${inputClass} ${fieldErrors.stock ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Stock total" error={fieldErrors.stockTotal}>
                      <input
                        type="number"
                        min="0"
                        value={form.stockTotal}
                        onChange={(e) => updateField("stockTotal", e.target.value)}
                        className={`${inputClass} ${fieldErrors.stockTotal ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Live viewers" error={fieldErrors.viewers}>
                      <input
                        type="number"
                        min="0"
                        value={form.viewers}
                        onChange={(e) => updateField("viewers", e.target.value)}
                        className={`${inputClass} ${fieldErrors.viewers ? "border-accent" : ""}`}
                      />
                    </Field>
                  </div>
                  <div className="flex flex-wrap gap-6 mt-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.soldOut}
                        onChange={(e) => updateField("soldOut", e.target.checked)}
                        className="w-4 h-4 accent-primary"
                      />
                      <span className="font-jost text-[13px] text-darkgray">Sold out</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.almostSoldOut}
                        onChange={(e) => updateField("almostSoldOut", e.target.checked)}
                        className="w-4 h-4 accent-primary"
                      />
                      <span className="font-jost text-[13px] text-darkgray">Almost sold out</span>
                    </label>
                  </div>
                </section>

                <section>
                  <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-3">
                    Images
                  </h3>
                  <div className="space-y-3">
                    <Field label="Storefront image URL" error={fieldErrors.image}>
                      <input
                        value={form.image}
                        onChange={(e) => updateField("image", e.target.value)}
                        placeholder="https://..."
                        className={`${inputClass} ${fieldErrors.image ? "border-accent" : ""}`}
                      />
                    </Field>
                    <ImagePreview url={form.image} alt={form.name || "Storefront preview"} />
                    <Field
                      label="Gallery image URLs"
                      error={fieldErrors.gallery}
                      hint="One HTTPS URL per line."
                    >
                      <textarea
                        rows={3}
                        value={form.gallery}
                        onChange={(e) => updateField("gallery", e.target.value)}
                        placeholder="https://..."
                        className={`${inputClass} ${fieldErrors.gallery ? "border-accent" : ""}`}
                      />
                    </Field>
                  </div>
                </section>

                <section>
                  <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-3">
                    Content & variants
                  </h3>
                  <div className="grid lg:grid-cols-2 gap-4">
                    <Field label="Sizes" error={fieldErrors.sizes} hint="Comma separated, such as S, M, L.">
                      <input
                        value={form.sizes}
                        onChange={(e) => updateField("sizes", e.target.value)}
                        className={`${inputClass} ${fieldErrors.sizes ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Colors" error={fieldErrors.colors} hint="Comma separated hex values, such as #000000, #ffffff.">
                      <input
                        value={form.colors}
                        onChange={(e) => updateField("colors", e.target.value)}
                        className={`${inputClass} ${fieldErrors.colors ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Description" error={fieldErrors.description} className="lg:col-span-2">
                      <textarea
                        rows={3}
                        value={form.description}
                        onChange={(e) => updateField("description", e.target.value)}
                        className={`${inputClass} ${fieldErrors.description ? "border-accent" : ""}`}
                      />
                    </Field>
                    <Field label="Details" error={fieldErrors.details} className="lg:col-span-2">
                      <textarea
                        rows={2}
                        value={form.details}
                        onChange={(e) => updateField("details", e.target.value)}
                        className={`${inputClass} ${fieldErrors.details ? "border-accent" : ""}`}
                      />
                    </Field>
                  </div>
                </section>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-hairline">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="btn-outline px-6 py-2.5 rounded text-[13px] font-poppins font-medium disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-dark px-8 py-2.5 rounded text-[13px] font-poppins font-medium disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId != null ? "Save changes" : "Create product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => {
              if (!deleting) setDeleteTarget(null)
            }}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-[#17171a] rounded-lg shadow-2xl p-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-softred dark:bg-[#3a2428] flex items-center justify-center shrink-0">
                <ShieldAlert size={20} className="text-accent" />
              </div>
              <div>
                <h2 className="font-volkhov text-[19px] font-bold text-primary dark:text-white">
                  Delete product #{deleteTarget.id}?
                </h2>
                <p className="font-jost text-[13px] text-darkgray mt-2">
                  "{deleteTarget.name}" will be archived. It disappears from the storefront immediately, but its ID and record are kept for historical orders.
                </p>
              </div>
            </div>

            {deleteError && (
              <p className="font-jost text-[12px] text-accent mt-4" role="alert">
                {deleteError}
              </p>
            )}

            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn-outline px-6 py-2.5 rounded text-[13px] font-poppins font-medium disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="bg-accent text-white px-6 py-2.5 rounded text-[13px] font-poppins font-medium hover:opacity-85 transition-opacity disabled:opacity-60"
              >
                {deleting ? "Archiving..." : "Delete product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
