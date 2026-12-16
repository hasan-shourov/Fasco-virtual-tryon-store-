import { useState } from "react"
import { filters as defaultFilters } from "../../data/products"
import { ChevronDown, X } from "lucide-react"

export default function ShopSidebar({
  activeFilters,
  onFilterChange,
  filters = defaultFilters,
}) {
  const [openSections, setOpenSections] = useState({
    size: true,
    color: true,
    price: true,
    brand: true,
    collection: true,
    tag: true,
  })

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const toggleFilter = (category, value) => {
    const current = activeFilters[category] || []
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value]
    onFilterChange(category, next)
  }

const hasActiveFilters = Object.values(activeFilters || {}).some(
    (arr) => arr && arr.length > 0,
  )

  return (
    <aside className="w-full lg:w-[270px] shrink-0">
      {/* Mobile filter toggle (hidden on desktop, shown as part of grid) */}
      {hasActiveFilters && (
        <button
          onClick={() =>
            onFilterChange("*", [])
          }
          className="mb-4 flex items-center gap-2 text-[13px] font-poppins text-accent"
        >
          <X size={14} />
          Clear All Filters
        </button>
      )}

      {/* Size */}
      <FilterSection title="Size" open={openSections.size} toggle={() => toggleSection("size")}>
        <div className="flex flex-wrap gap-2">
          {filters.sizes.map((s) => (
            <button
              key={s}
              onClick={() => toggleFilter("sizes", s)}
              className={`w-10 h-10 rounded border text-[13px] font-poppins font-medium flex items-center justify-center transition-colors ${
                (activeFilters.sizes || []).includes(s)
                  ? "bg-primary text-white border-primary"
                  : "border-darkgray/30 text-darkgray hover:border-primary"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Colors */}
      <FilterSection title="Colors" open={openSections.color} toggle={() => toggleSection("color")}>
        <div className="flex flex-wrap gap-3">
          {filters.colors.map((c) => (
            <button
              key={c.hex}
              onClick={() => toggleFilter("colors", c.hex)}
              title={c.name}
              className={`w-8 h-8 rounded-full border-2 transition-all ${
                (activeFilters.colors || []).includes(c.hex)
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-hairline hover:border-darkgray/50"
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>
      </FilterSection>

      {/* Price */}
      <FilterSection title="Price" open={openSections.price} toggle={() => toggleSection("price")}>
        <div className="space-y-2">
          {filters.prices.map((p) => (
            <label
              key={p.label}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <input
                type="checkbox"
                checked={(activeFilters.price || []).includes(p.label)}
                onChange={() => toggleFilter("price", p.label)}
                className="w-4 h-4 accent-primary"
              />
              <span className="font-jost text-[13px] text-darkgray group-hover:text-primary dark:text-white transition-colors">
                {p.label}
              </span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Brand */}
      <FilterSection title="Brands" open={openSections.brand} toggle={() => toggleSection("brand")}>
        <div className="space-y-2">
          {filters.brands.map((b) => (
            <label
              key={b}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <input
                type="checkbox"
                checked={(activeFilters.brands || []).includes(b)}
                onChange={() => toggleFilter("brands", b)}
                className="w-4 h-4 accent-primary"
              />
              <span className="font-jost text-[13px] text-darkgray group-hover:text-primary dark:text-white transition-colors">
                {b}
              </span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Collections */}
      <FilterSection title="Collections" open={openSections.collection} toggle={() => toggleSection("collection")}>
        <div className="space-y-2">
          {filters.collections.map((c) => (
            <label
              key={c}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <input
                type="checkbox"
                checked={(activeFilters.collections || []).includes(c)}
                onChange={() => toggleFilter("collections", c)}
                className="w-4 h-4 accent-primary"
              />
              <span className="font-jost text-[13px] text-darkgray group-hover:text-primary dark:text-white transition-colors">
                {c}
              </span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Tags */}
      <FilterSection title="Tags" open={openSections.tag} toggle={() => toggleSection("tag")}>
        <div className="flex flex-wrap gap-2">
          {filters.tags.map((t) => (
            <button
              key={t}
              onClick={() => toggleFilter("tags", t)}
              className={`px-3 py-1.5 rounded-full border text-[12px] font-poppins font-medium transition-colors ${
                (activeFilters.tags || []).includes(t)
                  ? "bg-primary text-white border-primary"
                  : "border-darkgray/20 text-darkgray hover:border-primary hover:text-primary dark:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </FilterSection>
    </aside>
  )
}

function FilterSection({ title, open, toggle, children }) {
  return (
    <div className="border-b border-hairline py-4">
      <button
        onClick={toggle}
        className="w-full flex items-center justify-between mb-2"
      >
        <h4 className="font-jost text-[14px] font-semibold text-primary dark:text-white">
          {title}
        </h4>
        <ChevronDown
          size={16}
          className={`text-darkgray transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  )
}
