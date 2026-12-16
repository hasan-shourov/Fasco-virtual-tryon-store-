import { useCallback, useEffect, useState } from "react"
import { useParams, Link } from "react-router-dom"
import {
  Heart,
  Inbox,
  HelpCircle,
  Share2,
  Minus,
  Plus,
  Truck,
  ShieldCheck,
} from "lucide-react"
import Breadcrumbs from "../components/layout/Breadcrumbs"
import PageHeader from "../components/layout/PageHeader"
import { CountdownTimer } from "../components/home/DealOfTheMonth"
import ProductCard from "../components/product/ProductCard"
import { ErrorState, EmptyState, LoadingState } from "../components/common/AsyncState"
import { useCart } from "../context/CartContext"
import { useWishlist } from "../context/WishlistContext"
import { useProducts } from "../context/ProductsContext"
import { fetchProduct } from "../lib/productApi"
import { formatBDT } from "../lib/price"
import PaymentBadges from "../components/common/PaymentBadges"
import TryOnLauncher from "../components/tryon/TryOnLauncher"

const DEAL_END = "2026-12-31T23:59:59"

function StarRating({ rating, size = 16 }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill={i < Math.round(rating) ? "#DA3F3F" : "#E0E0E0"}
          stroke="none"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  )
}

function QuantitySelector({ value, onChange }) {
  return (
    <div className="flex items-center border border-darkgray/30 rounded">
      <button
        onClick={() => onChange(Math.max(1, value - 1))}
        className="w-11 h-11 flex items-center justify-center text-darkgray hover:text-primary dark:text-white transition-colors"
      >
        <Minus size={16} />
      </button>
      <span className="w-10 text-center font-jost text-[16px] font-medium">
        {String(value).padStart(2, "0")}
      </span>
      <button
        onClick={() => onChange(value + 1)}
        className="w-11 h-11 flex items-center justify-center text-darkgray hover:text-primary dark:text-white transition-colors"
      >
        <Plus size={16} />
      </button>
    </div>
  )
}

function LiveViewers({ count }) {
  return (
    <div className="flex items-center gap-2">
      <span className="relative flex w-2.5 h-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
      </span>
      <p className="font-jost text-[13px] text-darkgray">
        <span className="font-semibold text-primary dark:text-white">{count}</span> people are
        viewing this right now
      </p>
    </div>
  )
}

function StockIndicator({ stock, total }) {
  const pct = Math.max(8, Math.round((stock / total) * 100))
  return (
    <div>
      <p className="font-jost text-[13px] text-accent mb-1.5">
        Only {stock} item(s) left in stock!
      </p>
      <div className="h-1.5 bg-hairline rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export default function ProductDetail() {
  const { id } = useParams()
  const { addItem } = useCart()
  const [toast, setToast] = useState(false)
  const [state, setState] = useState({
    status: "loading",
    product: null,
    error: null,
  })

  const loadProduct = useCallback(async () => {
    setState({ status: "loading", product: null, error: null })

    try {
      const data = await fetchProduct(id)
      setState({ status: "ready", product: data.product, error: null })
    } catch (error) {
      if (error?.status === 404) {
        setState({ status: "unavailable", product: null, error: null })
        return
      }

      setState({
        status: "error",
        product: null,
        error: error?.message || "We could not load this product.",
      })
    }
  }, [id])

  useEffect(() => {
    loadProduct()
  }, [loadProduct])

  const product = state.product

  return (
    <div>
      <PageHeader
        title="Product Detail"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Shop", to: "/shop" },
              { label: product?.name || "Product" },
            ]}
          />
        }
      />

      {/* Toast */}
      {toast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[60] bg-primary text-white px-6 py-3 rounded-md shadow-lg flex items-center gap-3">
          <span className="font-jost text-[14px]">Added to cart!</span>
          <Link
            to="/cart"
            className="font-poppins text-[12px] underline underline-offset-2"
            onClick={() => setToast(false)}
          >
            View Cart
          </Link>
        </div>
      )}

      <div className="py-10 lg:py-14">
        <div className="container-x">
          {state.status === "loading" ? (
            <LoadingState label="Loading product..." />
          ) : state.status === "unavailable" ? (
            <EmptyState
              title="Product unavailable"
              description="This product is no longer available in the storefront. It may have been removed by the store team."
              action={
                <Link
                  to="/shop"
                  className="btn-dark inline-flex mt-6 px-10 py-3.5 rounded-md text-[14px] font-poppins font-medium"
                >
                  Back to shop
                </Link>
              }
            />
          ) : state.status === "error" ? (
            <ErrorState message={state.error} onRetry={loadProduct} />
          ) : (
            <ProductSection
              key={product.id}
              product={product}
              onAddToCart={(item) => {
                addItem(item)
                setToast(true)
                setTimeout(() => setToast(false), 2500)
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function ProductSection({ product, onAddToCart }) {
  const [activeImage, setActiveImage] = useState(0)
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || "")
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0] || "")
  const [quantity, setQuantity] = useState(1)
  const { toggle, has } = useWishlist()
  const {
    products,
    status: productsStatus,
    error: productsError,
    retry: retryProducts,
  } = useProducts()

  const gallery = product.gallery?.length
    ? product.gallery
    : [product.image, product.image, product.image, product.image]

  const related = products
    .filter((p) => p.id !== product.id)
    .slice(0, 4)

  const addToCart = () => {
    onAddToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      salePrice: product.salePrice || null,
      image: product.image,
      brand: product.brand,
      size: selectedSize,
      color: selectedColor,
      quantity,
    })
  }

  const saleLabel = product.originalPrice
    ? `Save ${Math.round((1 - product.price / product.originalPrice) * 100)}%`
    : ""

  return (
    <>
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">
            {/* Left: Gallery */}
            <div className="flex flex-col-reverse md:flex-row gap-4">
              {/* Thumbnails */}
              <div className="flex md:flex-col gap-3">
                {gallery.map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`w-20 h-24 rounded overflow-hidden shrink-0 border-2 transition-colors ${
                      activeImage === i ? "border-primary" : "border-transparent hover:border-darkgray/30"
                    }`}
                  >
                    <img
                      src={src}
                      alt={`Thumbnail ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
              {/* Main image */}
              <div className="flex-1 relative aspect-[3/4] bg-lightgray rounded overflow-hidden">
                <img
                  src={gallery[activeImage]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                {saleLabel && (
                  <span className="absolute top-4 left-4 bg-accent text-white font-poppins text-[11px] font-bold px-3 py-1.5 rounded-sm">
                    {saleLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Right: Info */}
            <div>
              {/* Brand */}
              <p className="font-jost text-[13px] text-mediumgray uppercase tracking-wide mb-1">
                Brand: <span className="font-medium text-primary dark:text-white">{product.brand}</span>
              </p>
              {/* Title */}
              <h1 className="font-volkhov text-[24px] lg:text-[28px] font-bold text-primary dark:text-white mb-3">
                {product.name}
              </h1>
              {/* Rating */}
              <div className="flex items-center gap-2 mb-4">
                <StarRating rating={product.rating} />
                <span className="font-jost text-[13px] text-mediumgray">
                  ({product.reviews}) reviews
                </span>
              </div>
              {/* Price */}
              <div className="flex items-center gap-3 mb-4">
                <span className="font-volkhov text-[30px] lg:text-[36px] font-bold text-accent">
                  {formatBDT(product.price)}
                </span>
                {product.originalPrice && (
                  <>
                    <span className="font-volkhov text-[22px] text-mediumgray line-through">
                      {formatBDT(product.originalPrice)}
                    </span>
                    <span className="bg-softred dark:bg-[#3a2428] text-accent font-poppins text-[11px] font-bold px-2.5 py-1 rounded">
                      {saleLabel}
                    </span>
                  </>
                )}
              </div>
              {/* Separation */}
              <p className="font-jost text-darkgray text-[14px] leading-relaxed mb-5">
                {product.description || "Premium quality fashion piece designed for the modern wardrobe."}
              </p>

              {/* Live viewers */}
              <LiveViewers count={product.viewers || 24} />

              {/* Countdown */}
              <div className="mt-4 bg-primary rounded p-4 flex items-center justify-between flex-wrap gap-3">
                <p className="font-jost text-[13px] font-medium text-white/80">
                  Hurry up! Sale ends in:
                </p>
                <div className="scale-75 origin-right">
                  <CountdownTimer endDate={DEAL_END} />
                </div>
              </div>

              {/* Stock */}
              <div className="mt-5">
                <StockIndicator
                  stock={product.stock || 9}
                  total={product.stockTotal || 20}
                />
              </div>

              {/* Size */}
              {product.sizes && product.sizes.length > 0 && (
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-jost text-[13px] text-darkgray">
                      Size: <span className="font-semibold text-primary dark:text-white">{selectedSize || "None"}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedSize(s)}
                        className={`w-12 h-12 rounded border text-[13px] font-poppins font-medium flex items-center justify-center transition-colors ${
                          selectedSize === s
                            ? "bg-primary text-white border-primary"
                            : "border-darkgray/30 text-darkgray hover:border-primary"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Color */}
              {product.colors && product.colors.length > 0 && (
                <div className="mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-jost text-[13px] text-darkgray">
                      Color: <span className="font-semibold text-primary dark:text-white">{selectedColorName(product.colors, selectedColor)}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {product.colors.map((c) => (
                      <button
                        key={c}
                        onClick={() => setSelectedColor(c)}
                        className={`w-9 h-9 rounded-full border-2 transition-all ${
                          selectedColor === c
                            ? "border-primary ring-2 ring-primary/20"
                            : "border-hairline hover:border-darkgray/50"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity + Add to cart */}
              <div className="flex flex-wrap items-center gap-4 mt-8">
                <QuantitySelector value={quantity} onChange={setQuantity} />
                <button
                  onClick={addToCart}
                  className="flex-1 min-w-[200px] btn-dark py-3.5 rounded-md text-[14px] font-poppins font-medium"
                >
                  Add to cart
                </button>
                <TryOnLauncher
                  product={product}
                  selectedColor={selectedColor}
                  returnTo={`/product/${product.id}`}
                  className="btn-outline flex items-center justify-center gap-2 px-6 py-3.5 rounded-md text-[13px] font-poppins font-medium"
                />
              </div>

              {/* Wishlist button */}
              <button
                onClick={() => toggle(product.id)}
                className={`mt-4 flex items-center gap-2 font-poppins text-[13px] font-medium transition-colors ${
                  has(product.id) ? "text-accent" : "text-darkgray hover:text-accent"
                }`}
              >
                <Heart size={16} fill={has(product.id) ? "currentColor" : "none"} />
                {has(product.id) ? "Added to Wishlist" : "Add to Wishlist"}
              </button>

              {/* Action links */}
              <div className="flex items-center gap-6 mt-6 border-t border-hairline pt-5">
                <button className="flex items-center gap-2 font-poppins text-[12px] text-darkgray hover:text-primary dark:text-white transition-colors">
                  <Inbox size={16} />
                  Compare
                </button>
                <button className="flex items-center gap-2 font-poppins text-[12px] text-darkgray hover:text-primary dark:text-white transition-colors">
                  <HelpCircle size={16} />
                  Ask a question
                </button>
                <button className="flex items-center gap-2 font-poppins text-[12px] text-darkgray hover:text-primary dark:text-white transition-colors">
                  <Share2 size={16} />
                  Share
                </button>
              </div>

              {/* Delivery info */}
              <div className="mt-6 space-y-3">
                <p className="font-jost text-[13px] text-darkgray">
                  Estimated Delivery: <span className="font-semibold text-primary dark:text-white">Jul 30 - Aug 03</span>
                </p>
                <p className="flex items-center gap-2 font-jost text-[13px] text-darkgray">
                  <Truck size={15} className="text-primary dark:text-white" />
                  Free Shipping & Returns: On all orders over ৳9,000
                </p>
              </div>

              {/* Payment icons */}
              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
                <PaymentBadges className="mr-2" />
                <span className="font-poppins text-[11px] text-mediumgray flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-green-600 dark:text-green-400" />
                  Guarantee safe & secure checkout
                </span>
              </div>
            </div>
          </div>

          {/* People Also Loved */}
          <section className="mt-16 lg:mt-24">
            <div className="text-center mb-8 lg:mb-12">
              <h2 className="font-volkhov text-[26px] lg:text-[32px] font-bold text-primary dark:text-white mb-3">
                People Also Loved
              </h2>
              <p className="font-jost text-darkgray text-[14px] lg:text-[15px] max-w-md mx-auto">
                These pieces are flying off the shelves. Grab yours before they're gone.
              </p>
            </div>
            {productsStatus === "loading" ? (
              <LoadingState label="Loading related products..." />
            ) : productsStatus === "error" ? (
              <ErrorState
                message={productsError || "We could not load related products."}
                onRetry={retryProducts}
              />
            ) : related.length === 0 ? (
              <EmptyState
                title="No related products"
                description="There are no other products available right now."
              />
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                {related.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </section>
    </>
  )
}

function selectedColorName(colors, selected) {
  const names = {
    "#000000": "Black",
    "#ffffff": "White",
    "#8A8A8A": "Gray",
    "#DA3F3F": "Red",
    "#8DB4D2": "Blue",
    "#FFD1DC": "Pink",
    "#484848": "Dark Gray",
  }
  return names[selected] || selected
}