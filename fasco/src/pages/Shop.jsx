import { useMemo, useState, useEffect } from "react"
import { useSearchParams, Link } from "react-router-dom"
import PageHeader from "../components/layout/PageHeader"
import Breadcrumbs from "../components/layout/Breadcrumbs"
import ShopSidebar from "../components/shop/ShopSidebar"
import Pagination from "../components/shop/Pagination"
import ProductCard from "../components/product/ProductCard"
import TryOnLauncher from "../components/tryon/TryOnLauncher"
import { ErrorState, EmptyState, LoadingState } from "../components/common/AsyncState"
import { filters as baseFilters, priceOptions } from "../data/products"
import { useProducts } from "../context/ProductsContext"
import { formatBDT } from "../lib/price"
import { ChevronDown, List, LayoutGrid, Filter, X } from "lucide-react"

const PAGE_SIZE = 9

const collectionMap = {
  "best_sellers": "Best sellers",
  "new_arrivals": "New arrivals",
  "accessories": "Accessories",
  "discount_deals": "Discount Deals",
}

function unique(values) {
  return [...new Set(values.filter(Boolean))]
}

export default function Shop() {
  const { products, status, error, retry } = useProducts()
  const [searchParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState("Best selling")
  const [view, setView] = useState(3)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  useEffect(() => {
    document.body.style.overflow = mobileFilterOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [mobileFilterOpen])

  const initialCollection = searchParams.get("collection")
  const [filters, setFilters] = useState(
    initialCollection ? { collections: [collectionMap[initialCollection]].filter(Boolean) } : {},
  )

  useEffect(() => {
    const col = searchParams.get("collection")
    const mapped = col ? collectionMap[col] : null
    setFilters(mapped ? { collections: [mapped] } : {})
    setPage(1)
  }, [searchParams])

  const onFilterChange = (category, value) => {
    if (category === "*") {
      setFilters({})
      return
    }
    setFilters((prev) => ({ ...prev, [category]: value }))
    setPage(1)
  }

  const filterOptions = useMemo(() => {
    const colors = [...baseFilters.colors]
    const knownColors = new Set(colors.map((color) => color.hex.toLowerCase()))

    for (const product of products) {
      for (const hex of product.colors || []) {
        if (knownColors.has(hex.toLowerCase())) continue
        knownColors.add(hex.toLowerCase())
        colors.push({ name: hex, hex })
      }
    }

    return {
      ...baseFilters,
      brands: unique([...baseFilters.brands, ...products.map((p) => p.brand)]),
      tags: unique([...baseFilters.tags, ...products.map((p) => p.tag)]),
      sizes: unique([
        ...baseFilters.sizes,
        ...products.flatMap((p) => p.sizes || []),
      ]),
      colors,
    }
  }, [products])

  const filteredProducts = useMemo(() => {
    let list = [...products]

    if (filters.collections && filters.collections.length) {
      const active = filters.collections[0]
      const map = {
        "All products": () => list,
        "Best sellers": () => list.filter((p) => p.collection === "best_sellers"),
        "New arrivals": () => list.filter((p) => p.collection === "new_arrivals"),
        "Accessories": () => list.filter((p) => p.collection === "accessories"),
        "Discount Deals": () => list.filter((p) => p.collection === "discount_deals"),
      }
      if (map[active]) list = map[active]()
    }

    if (filters.sizes && filters.sizes.length) {
      list = list.filter(
        (p) => p.sizes && p.sizes.some((s) => filters.sizes.includes(s)),
      )
    }

    if (filters.colors && filters.colors.length) {
      list = list.filter(
        (p) =>
          p.colors && p.colors.some((c) => filters.colors.includes(c)),
      )
    }

    if (filters.brands && filters.brands.length) {
      list = list.filter((p) => filters.brands.includes(p.brand))
    }

    if (filters.price && filters.price.length) {
      const ranges = filters.price
        .map((label) => priceOptions.find((opt) => opt.label === label))
        .filter(Boolean)
      list = list.filter((p) =>
        ranges.some(
          (r) =>
            (p.salePrice || p.price) >= r.min &&
            (p.salePrice || p.price) <= r.max,
        ),
      )
    }

    if (filters.tags && filters.tags.length) {
      list = list.filter(
        (p) => p.tag && filters.tags.includes(p.tag),
      )
    }

    switch (sort) {
      case "Price: Low to High":
        list.sort((a, b) => (a.salePrice || a.price) - (b.salePrice || b.price))
        break
      case "Price: High to Low":
        list.sort((a, b) => (b.salePrice || b.price) - (a.salePrice || a.price))
        break
      case "Newest":
        list.sort((a, b) => b.id - a.id)
        break
      default:
        break
    }

    return list
  }, [products, filters, sort])

const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visible = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  const activeFilterCount = Object.values(filters).reduce(
    (count, arr) => count + (Array.isArray(arr) ? arr.length : 0),
    0,
  )

  const gridClass =
    view === "2"
      ? "grid-cols-2"
      : view === "4"
        ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
        : "grid-cols-2 md:grid-cols-3"

  return (
    <div>
      <PageHeader
        title="Fashion"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Fashion" },
            ]}
          />
        }
      />

<div className="py-10 lg:py-14">
        <div className="container-x">
          <div className="grid lg:grid-cols-[280px_1fr] gap-8 lg:gap-12">
            {/* Sidebar — desktop only */}
            <div className="hidden lg:block">
              <ShopSidebar
                activeFilters={filters}
                onFilterChange={onFilterChange}
                filters={filterOptions}
              />
            </div>

            {/* Main content */}
            <div>
              {/* Top controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-3">
                  {/* Mobile filter toggle */}
                  <button
                    onClick={() => setMobileFilterOpen(true)}
                    className="lg:hidden inline-flex items-center gap-2 border border-primary text-primary dark:text-white font-poppins text-[12px] font-medium px-4 py-2 rounded"
                  >
                    <Filter size={14} />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="bg-primary text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                  <p className="hidden lg:block font-jost text-[13px] text-darkgray">
                    Showing{" "}
                    <span className="font-semibold text-primary dark:text-white">
                      {filteredProducts.length}
                    </span>{" "}
                    products
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  {/* Sort */}
                  <div className="relative">
                    <select
                      value={sort}
                      onChange={(e) => {
                        setSort(e.target.value)
                        setPage(1)
                      }}
                      className="appearance-none bg-white dark:bg-[#17171a] border border-darkgray/20 rounded px-4 py-2 pr-9 font-jost text-[13px] text-darkgray focus:outline-none focus:border-primary cursor-pointer"
                    >
                      <option>Best selling</option>
                      <option>Price: Low to High</option>
                      <option>Price: High to Low</option>
                      <option>Newest</option>
                    </select>
                    <ChevronDown
                      size={15}
                      className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-darkgray"
                    />
                  </div>
                  {/* View toggle */}
                  <div className="flex items-center border border-darkgray/20 rounded overflow-hidden">
                    {[2, 3, 4].map((cols) => (
                      <button
                        key={cols}
                        onClick={() => setView(cols)}
                        className={`p-2 ${String(view) === String(cols)
                            ? "bg-primary text-white"
                            : "text-darkgray hover:bg-lightgray"
                          }`}
                        aria-label={`${cols} column view`}
                      >
                        <LayoutGrid size={16} />
                      </button>
                    ))}
                  </div>
                  <button
                    className={`p-2 border border-darkgray/20 rounded transition-colors ${
                      view === "list"
                        ? "bg-primary text-white"
                        : "text-darkgray hover:bg-lightgray"
                    }`}
                    onClick={() => setView("list")}
                    aria-label="List view"
                  >
                    <List size={16} />
                  </button>
                </div>
              </div>

              {/* Grid */}
              {status === "loading" ? (
                <LoadingState />
              ) : status === "error" ? (
                <ErrorState
                  message={error || "We could not load the product catalog."}
                  onRetry={retry}
                />
              ) : products.length === 0 ? (
                <EmptyState
                  title="No products available"
                  description="The storefront catalog is empty right now. Check back soon."
                />
              ) : visible.length === 0 ? (
                <div className="text-center py-20">
                  <p className="font-jost text-mediumgray text-[15px]">
                    No products match your filters.
                  </p>
                  <button
                    onClick={() => onFilterChange("*", [])}
                    className="btn-outline mt-4 px-8 py-2.5 rounded text-[13px] font-poppins font-medium"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : view === "list" ? (
                <div className="space-y-5">
                  {visible.map((p) => (
                    <div key={p.id} className="flex gap-5 bg-white dark:bg-[#17171a] border border-hairline rounded-sm p-4">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-28 h-36 object-cover rounded-sm shrink-0"
                      />
                      <div className="flex flex-col justify-center">
                        <p className="font-jost text-[11px] text-mediumgray uppercase tracking-wide mb-1">
                          {p.brand}
                        </p>
                        <Link to={`/product/${p.id}`} className="font-jost text-[16px] font-medium text-primary dark:text-white mb-1">
                          {p.name}
                        </Link>
                        <span className="font-volkhov text-[18px] font-bold text-primary dark:text-white mb-2">
                          {formatBDT(p.salePrice || p.price)}
                        </span>
                        <div className="flex flex-wrap items-center gap-3">
                          <Link
                            to={`/product/${p.id}`}
                            className="btn-outline w-fit px-6 py-2 rounded text-[12px] font-poppins font-medium"
                          >
                            View Product
                          </Link>
                          <TryOnLauncher
                            product={p}
                            returnTo={`/product/${p.id}`}
                            className="inline-flex items-center gap-1.5 font-poppins text-[12px] font-medium text-darkgray hover:text-primary dark:text-white/70 dark:hover:text-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`grid ${gridClass} gap-4 lg:gap-6`}>
                  {visible.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}

              {/* Pagination */}
              {status === "ready" && totalPages > 1 && (
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              )}
            </div>
          </div>
        </div>

        {/* Mobile filter drawer */}
        <div className={`lg:hidden ${mobileFilterOpen ? "" : "pointer-events-none"}`}>
          <div
            className={`fixed inset-0 z-50 bg-black/40 transition-opacity duration-300 ${
              mobileFilterOpen ? "opacity-100" : "opacity-0"
            }`}
            onClick={() => setMobileFilterOpen(false)}
          />
          <aside
            className={`fixed top-0 right-0 z-50 h-full w-[85%] max-w-[340px] bg-white dark:bg-[#17171a] shadow-2xl transition-transform duration-300 ${
              mobileFilterOpen ? "translate-x-0" : "translate-x-full"
            }`}
            aria-label="Filters"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-hairline">
              <h3 className="font-volkhov text-[18px] font-bold text-primary dark:text-white">
                Filters
              </h3>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="text-darkgray hover:text-primary dark:text-white transition-colors"
                aria-label="Close filters"
              >
                <X size={22} />
              </button>
            </div>
            <div className="h-[calc(100%-61px)] overflow-y-auto px-5 pb-8">
              <ShopSidebar
                activeFilters={filters}
                onFilterChange={onFilterChange}
                filters={filterOptions}
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
