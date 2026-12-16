import { useState, useEffect } from "react"
import { X, Search as SearchIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { useProducts } from "../../context/ProductsContext"
import { ErrorState, LoadingState } from "../common/AsyncState"
import TryOnLauncher from "../tryon/TryOnLauncher"

export default function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState("")
  const { products, status, error, retry } = useProducts()

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden"
    else document.body.style.overflow = ""
    return () => { document.body.style.overflow = "" }
  }, [open])

  if (!open) return null

  const results = query.trim().length > 1
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          p.brand.toLowerCase().includes(query.toLowerCase()),
      )
    : []

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[120px]">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white dark:bg-[#17171a] w-full max-w-[640px] mx-4 rounded-lg shadow-2xl overflow-hidden">
        <div className="flex items-center border-b border-hairline px-5">
          <SearchIcon size={20} className="text-mediumgray shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
            className="flex-1 px-4 py-4 font-jost text-[15px] focus:outline-none"
          />
          <button onClick={onClose} className="text-mediumgray hover:text-primary dark:text-white transition-colors p-2">
            <X size={20} />
          </button>
        </div>
        {query.trim().length > 1 && status === "loading" && (
          <LoadingState label="Searching products..." />
        )}
        {query.trim().length > 1 && status === "error" && (
          <ErrorState
            message={error || "Search is unavailable right now."}
            onRetry={retry}
          />
        )}
        {query.trim().length > 1 && status === "ready" && results.length > 0 && (
          <div className="max-h-[360px] overflow-y-auto">
            {results.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-lightgray"
              >
                <Link
                  to={`/product/${p.id}`}
                  onClick={onClose}
                  className="flex min-w-0 flex-1 items-center gap-4"
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-12 h-14 object-cover rounded"
                  />
                  <div>
                    <p className="font-jost text-[14px] font-medium text-primary dark:text-white">
                      {p.name}
                    </p>
                    <p className="font-jost text-[12px] text-mediumgray">
                      {p.brand}
                    </p>
                  </div>
                </Link>
                <TryOnLauncher
                  product={p}
                  returnTo={`/product/${p.id}`}
                  className="shrink-0 inline-flex items-center gap-1.5 font-poppins text-[11px] font-medium text-darkgray hover:text-primary dark:text-white/70 dark:hover:text-white"
                />
              </div>
            ))}
          </div>
        )}
        {query.trim().length > 1 && status === "ready" && results.length === 0 && (
          <p className="px-5 py-8 text-center font-jost text-mediumgray text-[14px]">
            No results found for "{query}"
          </p>
        )}
      </div>
    </div>
  )
}