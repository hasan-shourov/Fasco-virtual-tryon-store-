import { useEffect, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { CheckCircle2, Clock, Loader2, MessageCircle, Star, XCircle } from "lucide-react"
import {
  FacebookIcon,
  TwitterIcon,
  InstagramIcon,
} from "../components/common/BrandIcons"
import { useAuth } from "../context/AuthContext"
import { useCart } from "../context/CartContext"
import { fetchOrder } from "../lib/orderApi"
import { formatBDTAmount } from "../lib/price"
import { loadLastOrderAttempt, saveLastOrderAttempt } from "../lib/checkoutStorage"

const TERMINAL = ["paid", "failed", "cancelled", "refunded"]

const COPY = {
  paid: {
    title: "Thank You",
    message: "Your order has been placed successfully!",
    detail:
      "Thank you for choosing our premium designs. We hope you enjoy your new fashion pieces.",
  },
  processing: {
    title: "Confirming Payment",
    message: "We are confirming your payment with PayStation.",
    detail:
      "This usually takes a few seconds. Keep this page open — it updates automatically.",
  },
  pending: {
    title: "Confirming Payment",
    message: "We are confirming your payment with PayStation.",
    detail:
      "This usually takes a few seconds. Keep this page open — it updates automatically.",
  },
  failed: {
    title: "Payment Failed",
    message: "Your payment could not be completed.",
    detail: "No charge was completed. You can try again with another method.",
  },
  cancelled: {
    title: "Payment Cancelled",
    message: "This payment was cancelled.",
    detail: "Your cart is still saved so you can try again whenever you are ready.",
  },
  refunded: {
    title: "Payment Refunded",
    message: "This payment has been refunded.",
    detail: "Refunds can take a few business days to appear on your statement.",
  },
}

function paymentLabel(value) {
  if (!value) return "—"
  const normalized = String(value).toLowerCase()
  if (normalized.includes("bkash")) return "bKash"
  if (normalized.includes("card") || normalized.includes("visa")) return "Card"
  if (normalized.includes("master")) return "Card"
  return value
}

function formatDate(value) {
  if (!value) return "—"
  try {
    return new Date(value).toLocaleString()
  } catch {
    return "—"
  }
}

export default function ThankYou() {
  const [searchParams] = useSearchParams()
  const { user, loading: authLoading } = useAuth()
  const { removePurchasedItems } = useCart()

  const uid = user?.uid || null
  const queryAttempt = searchParams.get("attempt") || ""
  const attemptId = queryAttempt || (uid ? loadLastOrderAttempt(uid) : null)

  const [order, setOrder] = useState(null)
  const [status, setStatus] = useState("loading")
  const [error, setError] = useState("")
  const [refreshKey, setRefreshKey] = useState(0)
  const clearedRef = useRef(null)

  useEffect(() => {
    if (authLoading) return

    if (!user) {
      setStatus("idle")
      return
    }

    if (!attemptId) {
      setStatus("missing")
      return
    }

    let cancelled = false
    let intervalId = null

    const load = async () => {
      try {
        const data = await fetchOrder(attemptId)
        if (cancelled) return
        setOrder(data.order)
        setStatus("ready")
        setError("")

        if (data.order && TERMINAL.includes(data.order.status) && intervalId) {
          clearInterval(intervalId)
          intervalId = null
        }
      } catch (loadError) {
        if (cancelled) return
        setError(loadError.message || "Could not load your order.")
        setStatus((previous) => (previous === "ready" ? previous : "error"))
      }
    }

    setStatus("loading")
    load()
    intervalId = setInterval(load, 4000)

    return () => {
      cancelled = true
      if (intervalId) clearInterval(intervalId)
    }
  }, [user, authLoading, attemptId, refreshKey])

  useEffect(() => {
    if (order?.status !== "paid") return
    if (clearedRef.current === order.paymentAttemptId) return

    clearedRef.current = order.paymentAttemptId
    removePurchasedItems(order.items || [])
    if (uid) saveLastOrderAttempt(uid, order.paymentAttemptId)
  }, [order, removePurchasedItems, uid])

  if (authLoading) {
    return (
      <Shell>
        <Loader2 size={28} className="animate-spin text-primary dark:text-white" />
        <p className="font-jost text-[15px] text-mediumgray mt-4">
          Loading your order…
        </p>
      </Shell>
    )
  }

  if (!user) {
    return (
      <Shell>
        <h1 className="font-volkhov text-[30px] font-bold text-primary dark:text-white mb-3">
          Sign in to view your order
        </h1>
        <p className="font-jost text-[14px] text-darkgray mb-6">
          Order status is only visible to the account that placed it.
        </p>
        <Link
          to="/signin"
          state={{ from: "/thank-you" }}
          className="btn-dark px-8 py-3 rounded-md text-[14px] font-poppins font-medium"
        >
          Sign in
        </Link>
      </Shell>
    )
  }

  if (status === "missing") {
    return (
      <Shell>
        <h1 className="font-volkhov text-[30px] font-bold text-primary dark:text-white mb-3">
          No order to show
        </h1>
        <p className="font-jost text-[14px] text-darkgray mb-6">
          We could not find a recent checkout in this browser for your account.
        </p>
        <Link
          to="/shop"
          className="btn-dark px-8 py-3 rounded-md text-[14px] font-poppins font-medium"
        >
          Continue shopping
        </Link>
      </Shell>
    )
  }

  if (status === "error") {
    return (
      <Shell>
        <XCircle size={30} className="text-red-500" />
        <h1 className="font-volkhov text-[28px] font-bold text-primary dark:text-white mt-4 mb-3">
          Could not load your order
        </h1>
        <p className="font-jost text-[14px] text-darkgray mb-6">{error}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            className="btn-dark px-8 py-3 rounded-md text-[14px] font-poppins font-medium"
          >
            Try again
          </button>
          <Link
            to="/shop"
            className="border border-darkgray/30 px-8 py-3 rounded-md text-[14px] font-poppins font-medium text-primary dark:text-white"
          >
            Continue shopping
          </Link>
        </div>
      </Shell>
    )
  }

  if (status === "loading" || !order) {
    return (
      <Shell>
        <Loader2 size={28} className="animate-spin text-primary dark:text-white" />
        <p className="font-jost text-[15px] text-mediumgray mt-4">
          Loading your order…
        </p>
      </Shell>
    )
  }

  const copy = COPY[order.status] || COPY.pending
  const isPaid = order.status === "paid"
  const isPending = order.status === "pending" || order.status === "processing"

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-16 overflow-hidden bg-white dark:bg-[#0d0d0f] text-center">
      {isPaid && <Confetti />}

      <div className="relative z-10 max-w-[600px] w-full">
        <div className="flex items-center justify-center gap-1 mb-8">
          {isPaid ? (
            Array.from({ length: 3 }).map((_, index) => (
              <Star
                key={index}
                size={24}
                className={index === 1 ? "text-accent" : "text-primary dark:text-white"}
                fill="currentColor"
                stroke="none"
              />
            ))
          ) : isPending ? (
            <Clock size={28} className="text-accent" />
          ) : order.status === "failed" || order.status === "cancelled" ? (
            <XCircle size={30} className="text-red-500" />
          ) : (
            <CheckCircle2 size={30} className="text-green-600" />
          )}
        </div>

        <h1 className="font-volkhov text-[44px] lg:text-[64px] font-bold text-primary dark:text-white mb-4">
          {copy.title}
        </h1>

        <p className="font-jost text-[16px] lg:text-[17px] text-darkgray leading-relaxed mb-2">
          {copy.message}
        </p>
        <p className="font-jost text-[14px] text-mediumgray mb-8">{copy.detail}</p>

        {isPending && (
          <p className="font-jost text-[13px] text-mediumgray mb-6 flex items-center justify-center gap-2">
            <Loader2 size={14} className="animate-spin" />
            Refreshing status automatically…
          </p>
        )}

        {order.status !== "paid" && (
          <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
            {order.status === "failed" || order.status === "cancelled" ? (
              <Link
                to="/checkout"
                className="btn-dark px-8 py-3 rounded-md text-[14px] font-poppins font-medium"
              >
                Try payment again
              </Link>
            ) : null}
            <Link
              to="/shop"
              className="border border-darkgray/30 px-8 py-3 rounded-md text-[14px] font-poppins font-medium text-primary dark:text-white"
            >
              Continue shopping
            </Link>
          </div>
        )}

        <OrderCard order={order} />

        {isPaid && (
          <>
            <p className="font-jost text-[15px] font-medium text-primary dark:text-white mt-10 mb-1">
              Get'em From Our Community
            </p>
            <p className="font-jost text-[14px] text-mediumgray mb-8">
              Don't forget to share your reviews in the comment section
            </p>

            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button className="flex items-center gap-2 border border-darkgray/25 rounded-full px-6 py-2.5 text-[13px] font-poppins font-medium text-darkgray hover:bg-primary hover:text-white hover:border-primary transition-colors">
                <FacebookIcon size={16} />
                Share
              </button>
              <button className="flex items-center gap-2 border border-darkgray/25 rounded-full px-6 py-2.5 text-[13px] font-poppins font-medium text-darkgray hover:bg-primary hover:text-white hover:border-primary transition-colors">
                <TwitterIcon size={16} />
                Tweet
              </button>
              <button className="flex items-center gap-2 border border-darkgray/25 rounded-full px-6 py-2.5 text-[13px] font-poppins font-medium text-darkgray hover:bg-primary hover:text-white hover:border-primary transition-colors">
                <InstagramIcon size={16} />
                Post
              </button>
              <button className="flex items-center gap-2 border border-darkgray/25 rounded-full px-6 py-2.5 text-[13px] font-poppins font-medium text-darkgray hover:bg-primary hover:text-white hover:border-primary transition-colors">
                <MessageCircle size={16} />
                Review
              </button>
            </div>

            <div className="mt-10">
              <Link
                to="/shop"
                className="btn-dark inline-flex px-10 py-3.5 rounded-md text-[14px] font-poppins font-medium"
              >
                Continue Shopping
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function OrderCard({ order }) {
  return (
    <div className="bg-lightgray dark:bg-[#17171a] rounded-md p-6 lg:p-7 text-left">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="font-volkhov text-[18px] font-bold text-primary dark:text-white">
          Order details
        </h2>
        <span className="font-jost text-[12px] uppercase tracking-wide text-mediumgray">
          {order.status}
        </span>
      </div>

      <dl className="space-y-2 mb-5">
        <Row label="Invoice" value={order.invoiceNumber} />
        <Row label="Amount" value={formatBDTAmount(order.grandTotalBDT)} />
        <Row label="Payment method" value={paymentLabel(order.paymentMethod)} />
        {order.gatewayTrxId && (
          <Row label="Transaction ID" value={order.gatewayTrxId} />
        )}
        <Row
          label={order.paidAt ? "Paid" : "Created"}
          value={formatDate(order.paidAt || order.createdAt)}
        />
      </dl>

      <div className="border-t border-darkgray/15 pt-4 space-y-3">
        {(order.items || []).map((item, index) => (
          <div
            key={`${item.productId}-${item.size}-${item.color}-${index}`}
            className="flex items-start justify-between gap-4"
          >
            <div>
              <p className="font-jost text-[14px] font-medium text-primary dark:text-white">
                {item.name}
              </p>
              <p className="font-jost text-[12px] text-mediumgray">
                {[item.size, item.color].filter(Boolean).join(" · ")}
                {item.size || item.color ? " · " : ""}Qty: {item.quantity}
              </p>
            </div>
            <span className="font-jost text-[13px] font-medium text-primary dark:text-white whitespace-nowrap">
              {formatBDTAmount(item.lineTotalBDT)}
            </span>
          </div>
        ))}
      </div>

      {order.pricing && (
        <div className="border-t border-darkgray/15 mt-4 pt-4 space-y-2">
          {order.pricing.giftWrapBDT > 0 && (
            <Row
              label="Gift wrap"
              value={formatBDTAmount(order.pricing.giftWrapBDT)}
            />
          )}
          {order.pricing.discountBDT > 0 && (
            <Row
              label="Discount"
              value={`-${formatBDTAmount(order.pricing.discountBDT)}`}
            />
          )}
          <Row
            label="Shipping"
            value={
              order.pricing.freeShipping
                ? "Free"
                : formatBDTAmount(order.pricing.shippingBDT)
            }
          />
          <Row
            label="Total"
            value={formatBDTAmount(order.pricing.grandTotalBDT)}
            strong
          />
        </div>
      )}
    </div>
  )
}

function Row({ label, value, strong = false }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="font-jost text-[13px] text-mediumgray">{label}</dt>
      <dd
        className={
          strong
            ? "font-volkhov text-[16px] font-bold text-accent"
            : "font-jost text-[13px] font-medium text-primary dark:text-white text-right break-all"
        }
      >
        {value}
      </dd>
    </div>
  )
}

function Shell({ children }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-20 text-center bg-white dark:bg-[#0d0d0f]">
      <div className="max-w-[560px]">{children}</div>
    </div>
  )
}

function Confetti() {
  return (
    <div className="absolute inset-0 pointer-events-none opacity-30">
      {Array.from({ length: 24 }).map((_, index) => {
        const size = 6 + (index % 5) * 4
        const left = (index * 41) % 100
        const top = (index * 37) % 100
        const rotate = index * 45
        const colors = ["#DA3F3F", "#000000", "#FFD1DC", "#8DB4D2", "#8A8A8A"]
        return (
          <span
            key={index}
            className="absolute block"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              width: size,
              height: size,
              background: colors[index % colors.length],
              transform: `rotate(${rotate}deg)`,
              borderRadius: index % 3 === 0 ? "50%" : "2px",
            }}
          />
        )
      })}
    </div>
  )
}
