import { Link } from "react-router-dom"
import { useState } from "react"
import { categories } from "../../data/products"
import { useProducts } from "../../context/ProductsContext"
import { ErrorState, EmptyState, LoadingState } from "../common/AsyncState"
import ProductCard from "../product/ProductCard"

export default function NewArrivals() {
  const [activeTab, setActiveTab] = useState("women")
  const { products, status, error, retry } = useProducts()

  const filtered = activeTab === "deals"
    ? products.filter((p) => p.collection === "discount_deals")
    : activeTab === "macc"
      ? products.filter((p) => p.category === "macc" || p.category === "wacc")
      : products.filter((p) => p.category === activeTab || p.category === "wacc")

  const displayProducts = (() => {
    if (filtered.length === 0) return products.slice(0, 6)
    if (filtered.length >= 6) return filtered.slice(0, 6)
    const seen = new Set(filtered.map((p) => p.id))
    const padding = products.filter((p) => !seen.has(p.id))
    return [...filtered, ...padding].slice(0, 6)
  })()

  return (
    <section className="py-12 lg:py-20 bg-white dark:bg-[#17171a]">
      <div className="container-x">
        <div className="text-center mb-8 lg:mb-12">
          <h2 className="font-volkhov text-[28px] lg:text-[36px] font-bold text-primary dark:text-white mb-3">
            New Arrivals
          </h2>
          <p className="font-jost text-darkgray text-[14px] lg:text-[15px] max-w-lg mx-auto">
            Explore our latest collection of premium fashion items handpicked for the modern lifestyle.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-center gap-2 lg:gap-4 mb-8 lg:mb-12 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={`font-jost text-[13px] lg:text-[14px] px-5 py-2 rounded-full border transition-colors ${
                activeTab === cat.id
                  ? "bg-primary text-white border-primary"
                  : "border-darkgray/30 text-darkgray hover:border-primary hover:text-primary dark:text-white"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Grid */}
        {status === "loading" ? (
          <LoadingState />
        ) : status === "error" ? (
          <ErrorState
            message={error || "We could not load new arrivals."}
            onRetry={retry}
          />
        ) : products.length === 0 ? (
          <EmptyState
            title="No arrivals yet"
            description="New pieces will appear here as soon as they are published."
          />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 lg:gap-x-8 lg:gap-y-12">
            {displayProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* View More */}
        <div className="text-center mt-10 lg:mt-14">
          <Link
            to="/shop"
            className="btn-outline inline-flex items-center justify-center px-10 py-3.5 rounded-md text-[14px] font-poppins font-medium"
          >
            View More
          </Link>
        </div>
      </div>
    </section>
  )
}
