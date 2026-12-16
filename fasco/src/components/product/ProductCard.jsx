import { Link } from "react-router-dom"
import { Heart } from "lucide-react"
import { useWishlist } from "../../context/WishlistContext"
import { useCart } from "../../context/CartContext"
import { formatBDT } from "../../lib/price"
import TryOnLauncher from "../tryon/TryOnLauncher"

export default function ProductCard({ product }) {
  const { toggle, has } = useWishlist()
  const { addItem } = useCart()
  const discount = product.salePrice
    ? Math.round((1 - product.salePrice / product.price) * 100)
    : 0

  const addToCart = (e) => {
    e.preventDefault()
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      salePrice: product.salePrice,
      image: product.image,
      size: product.sizes?.[1] || product.sizes?.[0] || "",
      color: product.colors?.[0] || "",
      brand: product.brand,
    })
  }

  return (
    <article className="group flex flex-col">
      {/* Image */}
      <Link
        to={`/product/${product.id}`}
        className="relative block aspect-[3/4] overflow-hidden bg-hairline"
      >
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover grayscale group-hover:grayscale-[0.3] group-hover:scale-[1.04] transition-all duration-700 ease-out"
          loading="lazy"
        />

        {/* Hover gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {product.almostSoldOut && !product.soldOut && (
            <span className="bg-accent text-white font-poppins text-[10px] font-medium px-2.5 py-1 tracking-wider">
              Almost Sold Out
            </span>
          )}
          {product.soldOut && (
            <span className="bg-darkgray text-white font-poppins text-[10px] font-medium px-2.5 py-1 tracking-wider">
              Sold Out
            </span>
          )}
          {discount > 0 && (
            <span className="bg-accent text-white font-poppins text-[10px] font-medium px-2.5 py-1 tracking-wider">
              -{discount}%
            </span>
          )}
          {product.badge && (
            <span className="bg-primary text-white font-poppins text-[10px] font-medium px-2.5 py-1 tracking-wider">
              {product.badge}
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          onClick={(e) => {
            e.preventDefault()
            toggle(product.id)
          }}
          className={`absolute top-3 right-3 w-9 h-9 flex items-center justify-center transition-all duration-300 border ${
            has(product.id)
              ? "bg-accent text-white border-accent"
              : "bg-white/90 text-primary border-white hover:bg-primary hover:text-white hover:border-primary"
          }`}
          aria-label="Toggle wishlist"
        >
          <Heart size={15} fill={has(product.id) ? "currentColor" : "none"} />
        </button>

        {/* Hover actions */}
        <div className="absolute bottom-3 left-3 right-3 flex items-stretch gap-2 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <button
            onClick={addToCart}
            disabled={product.soldOut}
            className="flex-1 bg-primary text-white font-poppins text-[11px] font-medium py-2.5 tracking-wider hover:bg-white hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {product.soldOut ? "Sold Out" : "Add to Cart"}
          </button>
        </div>
      </Link>

      {/* Info */}
      <div className="pt-4 pb-1">
        <p className="font-jost text-[10px] text-mediumgray uppercase tracking-[0.18em] mb-1">
          {product.brand}
        </p>
        <h3 className="font-jost text-[15px] font-medium text-primary dark:text-white leading-snug mb-2">
          <Link to={`/product/${product.id}`} className="hover:opacity-70 transition-opacity">
            {product.name}
          </Link>
        </h3>
        <div className="flex items-center gap-2.5 min-h-[22px]">
          {product.salePrice ? (
            <>
              <span className="font-volkhov text-[15px] font-bold text-primary dark:text-white">
                {formatBDT(product.salePrice)}
              </span>
              <span className="font-volkhov text-[13px] text-mediumgray line-through">
                {formatBDT(product.price)}
              </span>
            </>
          ) : (
            <span className="font-volkhov text-[15px] font-bold text-primary dark:text-white">
              {formatBDT(product.price)}
            </span>
          )}
        </div>
        <TryOnLauncher
          product={product}
          returnTo={`/product/${product.id}`}
          className="mt-2 inline-flex items-center gap-1.5 font-poppins text-[11px] font-medium text-darkgray transition-colors hover:text-primary dark:text-white/70 dark:hover:text-white"
        />
        {product.reviews && (
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <svg
                  key={i}
                  width="9"
                  height="9"
                  viewBox="0 0 24 24"
                  fill={i < Math.round(product.rating) ? "#DA3F3F" : "#D8D8D8"}
                  stroke="none"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              ))}
            </span>
            <span className="font-jost text-[11px] text-mediumgray">
              ({product.reviews})
            </span>
          </div>
        )}
      </div>
    </article>
  )
}