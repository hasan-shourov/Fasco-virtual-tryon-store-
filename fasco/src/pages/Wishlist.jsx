import { Link } from "react-router-dom"
import { useWishlist } from "../context/WishlistContext"
import { useProducts } from "../context/ProductsContext"
import PageHeader from "../components/layout/PageHeader"
import Breadcrumbs from "../components/layout/Breadcrumbs"
import ProductCard from "../components/product/ProductCard"
import { ErrorState, EmptyState, LoadingState } from "../components/common/AsyncState"

export default function Wishlist() {
  const { ids } = useWishlist()
  const { products, status, error, retry } = useProducts()
  const items = products.filter((p) => ids.includes(p.id))

  return (
    <div>
      <PageHeader
        title="Your Wishlist"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Wishlist" },
            ]}
          />
        }
      />
      <div className="py-10 lg:py-14">
        <div className="container-x">
          {status === "loading" ? (
            <LoadingState />
          ) : status === "error" ? (
            <ErrorState
              message={error || "We could not load your wishlist."}
              onRetry={retry}
            />
          ) : items.length === 0 ? (
            <EmptyState
              title="Your wishlist is empty"
              description="You haven't added any products to your wishlist yet, or the saved items are no longer available."
              action={
                <Link
                  to="/shop"
                  className="btn-dark inline-flex mt-6 px-10 py-3.5 rounded-md text-[14px] font-poppins font-medium"
                >
                  Explore Collection
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-6">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
