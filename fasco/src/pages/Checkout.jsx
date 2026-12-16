import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Lock } from "lucide-react"
import { useAuth } from "../context/AuthContext"
import { useCart } from "../context/CartContext"
import { formatBDT, toBDT, formatBDTAmount } from "../lib/price"
import { quoteCheckout, startCheckout } from "../lib/orderApi"
import {
  cartSignature,
  getOrCreatePaymentAttemptId,
  loadDelivery,
  rotatePaymentAttemptId,
  saveDelivery,
  saveLastOrderAttempt,
} from "../lib/checkoutStorage"

const DEFAULT_DELIVERY = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  postalCode: "",
  country: "Bangladesh",
}

export default function Checkout() {
  const navigate = useNavigate()
  const { user, loading: authLoading, isVerified } = useAuth()
  const { items, giftWrap } = useCart()

  const uid = user?.uid || null

  const [form, setForm] = useState(() => ({
    ...DEFAULT_DELIVERY,
    ...loadDelivery(uid),
  }))
  const [discountInput, setDiscountInput] = useState("")
  const [discountCode, setDiscountCode] = useState("")
  const [quote, setQuote] = useState(null)
  const [quoteStatus, setQuoteStatus] = useState("idle")
  const [quoteError, setQuoteError] = useState("")
  const [payError, setPayError] = useState("")
  const [processing, setProcessing] = useState(false)
  const hydratedUid = useRef(null)

  const requestItems = useMemo(
    () =>
      items.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        size: item.size || "",
        color: item.color || "",
        expectedUnitPriceUsd:
          item.salePrice != null ? item.salePrice : item.price,
        clientName: item.name,
      })),
    [items],
  )

  const signature = useMemo(
    () => cartSignature(requestItems, giftWrap, discountCode),
    [requestItems, giftWrap, discountCode],
  )

  useEffect(() => {
    if (!uid) return

    const saved = loadDelivery(uid)
    setForm((previous) => ({
      ...DEFAULT_DELIVERY,
      ...saved,
      email: saved.email || previous.email || user?.email || "",
    }))
    hydratedUid.current = uid
  }, [uid, user?.email])

  useEffect(() => {
    if (uid && hydratedUid.current === uid) saveDelivery(uid, form)
  }, [uid, form])

  useEffect(() => {
    if (!user || !isVerified || requestItems.length === 0) {
      setQuote(null)
      setQuoteStatus("idle")
      return
    }

    let cancelled = false
    setQuoteStatus("loading")
    setQuoteError("")

    const timer = setTimeout(() => {
      quoteCheckout({
        items: requestItems,
        discountCode: discountCode || undefined,
        giftWrap,
      })
        .then((data) => {
          if (cancelled) return
          setQuote(data)
          setQuoteStatus("ready")
        })
        .catch((error) => {
          if (cancelled) return
          setQuote(null)
          setQuoteStatus("error")
          setQuoteError(error.message || "Could not price your cart.")
        })
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [requestItems, giftWrap, discountCode, user, isVerified])

  const update = (key) => (event) =>
    setForm((previous) => ({ ...previous, [key]: event.target.value }))

  const applyDiscount = () => {
    setDiscountCode(discountInput.trim().toUpperCase())
  }

  const handlePay = async (event) => {
    event.preventDefault()
    if (!quote || !user || processing || !quote.items?.length) return

    setProcessing(true)
    setPayError("")

    const attemptId = getOrCreatePaymentAttemptId(uid, signature)

    try {
      const data = await startCheckout({
        paymentAttemptId: attemptId,
        items: requestItems,
        discountCode: discountCode || undefined,
        giftWrap,
        delivery: form,
        expectedTotalBDT: quote.pricing.grandTotalBDT,
        acknowledgeChanges: quote.hasChanges === true,
      })

      if (data.status === "paid" || data.alreadyPaid) {
        saveLastOrderAttempt(uid, attemptId)
        navigate(`/thank-you?attempt=${encodeURIComponent(attemptId)}`)
        return
      }

      if (data.paymentUrl) {
        saveLastOrderAttempt(uid, attemptId)
        window.location.assign(data.paymentUrl)
        return
      }

      setPayError(
        data.message || "The payment could not be started. Please try again.",
      )
    } catch (error) {
      const payload = error.data

      if (
        error.code === "TOTAL_CHANGED" ||
        error.code === "CART_CHANGED" ||
        error.code === "CART_UNAVAILABLE"
      ) {
        setQuote({
          items: payload?.items || [],
          pricing: payload?.pricing || quote.pricing,
          issues: payload?.issues || [],
          hasChanges: true,
        })
        setQuoteStatus("ready")
        setPayError("")
        return
      }

      if (
        error.code === "ATTEMPT_USED" ||
        error.code === "ATTEMPT_CONFLICT" ||
        error.code === "PAYMENT_INIT_FAILED"
      ) {
        rotatePaymentAttemptId(uid)
      }

      setPayError(error.message || "The payment could not be started.")
    } finally {
      setProcessing(false)
    }
  }

  const summaryItems = quote?.items?.length
    ? quote.items
    : items.map((item) => {
        const unitBDT = toBDT(
          item.salePrice != null ? item.salePrice : item.price,
        )
        return {
          productId: item.id,
          name: item.name,
          image: item.image,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          unitPriceBDT: unitBDT,
          lineTotalBDT: unitBDT * item.quantity,
        }
      })

  const pricing = quote?.pricing
  const ready = quoteStatus === "ready" && pricing
  const needsConfirmation = quote?.hasChanges === true
  const canPay = Boolean(ready && quote?.items?.length > 0)

  if (authLoading) {
    return (
      <Gate>
        <p className="font-jost text-[15px] text-mediumgray">
          Loading checkout…
        </p>
      </Gate>
    )
  }

  if (!user) {
    return (
      <Gate>
        <h1 className="font-volkhov text-[26px] font-bold text-primary dark:text-white mb-3">
          Sign in to check out
        </h1>
        <p className="font-jost text-[14px] text-darkgray mb-6">
          An account keeps your cart, delivery details, and order history secure.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/signin"
            state={{ from: "/checkout" }}
            className="btn-dark px-8 py-3 rounded-md text-[14px] font-poppins font-medium"
          >
            Sign in
          </Link>
          <Link
            to="/signup"
            state={{ from: "/checkout" }}
            className="border border-darkgray/30 px-8 py-3 rounded-md text-[14px] font-poppins font-medium text-primary dark:text-white"
          >
            Create account
          </Link>
        </div>
      </Gate>
    )
  }

  if (!isVerified) {
    return (
      <Gate>
        <h1 className="font-volkhov text-[26px] font-bold text-primary dark:text-white mb-3">
          Verify your email to check out
        </h1>
        <p className="font-jost text-[14px] text-darkgray mb-6">
          We need a verified email before sending you to the payment gateway.
        </p>
        <Link
          to="/verify-email"
          state={{ from: "/checkout" }}
          className="btn-dark px-8 py-3 rounded-md text-[14px] font-poppins font-medium"
        >
          Verify email
        </Link>
      </Gate>
    )
  }

  if (items.length === 0) {
    return (
      <Gate>
        <h1 className="font-volkhov text-[26px] font-bold text-primary dark:text-white mb-3">
          Your cart is empty
        </h1>
        <p className="font-jost text-[14px] text-darkgray mb-6">
          Add something you love before checking out.
        </p>
        <Link
          to="/shop"
          className="btn-dark px-8 py-3 rounded-md text-[14px] font-poppins font-medium"
        >
          Continue shopping
        </Link>
      </Gate>
    )
  }

  return (
    <div className="py-10 lg:py-14">
      <div className="container-x max-w-[1400px]">
        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-[13px] font-poppins font-semibold">
            1
          </div>
          <h1 className="font-volkhov text-[22px] lg:text-[26px] font-bold text-primary dark:text-white">
            Secure Checkout
          </h1>
        </div>

        <div className="grid lg:grid-cols-[1fr_420px] gap-10 lg:gap-14 items-start">
          {/* Left: Forms */}
          <form onSubmit={handlePay} className="space-y-8">
            {/* Contact */}
            <section>
              <h2 className="font-volkhov text-[18px] font-bold text-primary dark:text-white mb-4">
                Contact
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block font-jost text-[13px] text-darkgray mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={update("email")}
                    placeholder="you@example.com"
                    required
                    className="w-full border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
                <div>
                  <label className="block font-jost text-[13px] text-darkgray mb-1.5">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={update("phone")}
                    placeholder="01XXXXXXXXX"
                    required
                    className="w-full border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              </div>
            </section>

            {/* Delivery */}
            <section>
              <h2 className="font-volkhov text-[18px] font-bold text-primary dark:text-white mb-4">
                Delivery
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block font-jost text-[13px] text-darkgray mb-1.5">
                    Country/Region
                  </label>
                  <select
                    value={form.country}
                    onChange={update("country")}
                    className="w-full border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary bg-white dark:bg-[#17171a]"
                  >
                    <option>Bangladesh</option>
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>Canada</option>
                    <option>Australia</option>
                    <option>Germany</option>
                    <option>France</option>
                  </select>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={form.firstName}
                    onChange={update("firstName")}
                    placeholder="First Name"
                    required
                    className="border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary"
                  />
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={update("lastName")}
                    placeholder="Last Name"
                    required
                    className="border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary"
                  />
                </div>
                <input
                  type="text"
                  value={form.address}
                  onChange={update("address")}
                  placeholder="Address"
                  required
                  className="w-full border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary"
                />
                <div className="grid sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={form.city}
                    onChange={update("city")}
                    placeholder="City"
                    required
                    className="border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary"
                  />
                  <input
                    type="text"
                    value={form.postalCode}
                    onChange={update("postalCode")}
                    placeholder="Postal Code"
                    required
                    className="border border-darkgray/25 rounded-md px-4 py-3 font-jost text-[14px] focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </section>

            {/* Payment */}
            <section>
              <h2 className="font-volkhov text-[18px] font-bold text-primary dark:text-white mb-4">
                Payment
              </h2>
              <div className="border border-hairline rounded-md p-5 bg-lightgray/50">
                <div className="flex items-center gap-2 mb-3">
                  <Lock size={16} className="text-primary dark:text-white" />
                  <span className="font-poppins text-[13px] font-medium text-primary dark:text-white">
                    Secure hosted checkout via PayStation
                  </span>
                </div>
                <p className="font-jost text-[13px] text-darkgray leading-relaxed">
                  You will be redirected to PayStation to pay with bKash (MFS)
                  or a card. FASCO never sees or stores your payment details.
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-4">
                  <span className="bg-white rounded px-2.5 py-1 font-poppins text-[12px] font-semibold text-[#E2136E]">
                    bKash
                  </span>
                  <span className="bg-white rounded px-2.5 py-1 font-poppins text-[12px] font-bold italic text-[#1A1F71]">
                    VISA
                  </span>
                  <span className="bg-white rounded px-2.5 py-1 font-poppins text-[12px] font-semibold text-[#EB001B]">
                    Mastercard
                  </span>
                </div>
              </div>
            </section>

            {quoteError && (
              <p className="font-jost text-[13px] text-red-600 dark:text-red-400">
                {quoteError}
              </p>
            )}

            {payError && (
              <p className="font-jost text-[13px] text-red-600 dark:text-red-400">
                {payError}
              </p>
            )}

            {/* Pay Now */}
            <button
              type="submit"
              disabled={processing || !canPay}
              className="w-full btn-dark py-4 rounded-md text-[15px] font-poppins font-medium flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Lock size={16} />
              {processing
                ? "Starting secure payment…"
                : !ready
                  ? "Calculating total…"
                  : !canPay
                    ? "Review your cart"
                    : needsConfirmation
                      ? `Confirm & Pay ${formatBDTAmount(pricing.grandTotalBDT)}`
                      : `Pay ${formatBDTAmount(pricing.grandTotalBDT)}`}
            </button>

            <p className="text-center font-jost text-[12px] text-mediumgray">
              Copyright © 2022 FASCO. All Rights Reserved.
            </p>
          </form>

          {/* Right: Order Summary */}
          <aside className="bg-lightgray rounded-md p-6 lg:p-8">
            <h2 className="font-volkhov text-[18px] font-bold text-primary dark:text-white mb-6">
              Order Summary
            </h2>

            <div className="space-y-4 pb-5 mb-5 border-b border-darkgray/10">
              {summaryItems.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex gap-4"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-20 object-cover rounded-sm shrink-0"
                    />
                  ) : null}
                  <div className="flex-1">
                    <p className="font-jost text-[14px] font-medium text-primary dark:text-white leading-snug">
                      {item.name}
                    </p>
                    <p className="font-jost text-[12px] text-mediumgray mt-1">
                      {[item.size, item.color].filter(Boolean).join(" · ") ||
                        "Default"}
                      {" · "}Qty: {item.quantity}
                    </p>
                    <p className="font-volkhov text-[14px] font-bold text-primary dark:text-white mt-1">
                      {formatBDTAmount(item.lineTotalBDT)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Discount code */}
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={discountInput}
                onChange={(event) => setDiscountInput(event.target.value)}
                placeholder="Discount code"
                className="flex-1 border border-darkgray/25 bg-white dark:bg-[#17171a] rounded-md px-4 py-2.5 font-jost text-[13px] focus:outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={applyDiscount}
                className="btn-dark px-5 rounded-md text-[13px] font-poppins font-medium"
              >
                Apply
              </button>
            </div>

            {pricing?.discountApplied && (
              <p className="font-jost text-[12px] text-green-700 dark:text-green-400 mb-4">
                {pricing.discountCode} applied — you save{" "}
                {formatBDTAmount(pricing.discountBDT)}.
              </p>
            )}
            {pricing?.discountRequestedCode && !pricing.discountValid && (
              <p className="font-jost text-[12px] text-red-600 dark:text-red-400 mb-4">
                That discount code isn’t valid.
              </p>
            )}

            {quote?.issues?.length > 0 && (
              <div className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3">
                <ul className="list-disc pl-4 space-y-1">
                  {quote.issues.map((issue, index) => (
                    <li
                      key={`${issue.code}-${index}`}
                      className="font-jost text-[12px] text-amber-800"
                    >
                      {issue.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="font-jost text-[14px] text-darkgray">
                  Subtotal
                </span>
                <span className="font-jost text-[14px] font-medium text-primary dark:text-white">
                  {ready ? formatBDTAmount(pricing.subtotalBDT) : formatBDT(items.reduce((sum, item) => sum + (item.salePrice || item.price) * item.quantity, 0))}
                </span>
              </div>
              {pricing?.giftWrapBDT > 0 && (
                <div className="flex justify-between">
                  <span className="font-jost text-[14px] text-darkgray">
                    Gift Wrap
                  </span>
                  <span className="font-jost text-[14px] font-medium text-primary dark:text-white">
                    {formatBDTAmount(pricing.giftWrapBDT)}
                  </span>
                </div>
              )}
              {pricing?.discountBDT > 0 && (
                <div className="flex justify-between">
                  <span className="font-jost text-[14px] text-darkgray">
                    Discount
                  </span>
                  <span className="font-jost text-[14px] font-medium text-green-600 dark:text-green-400">
                    -{formatBDTAmount(pricing.discountBDT)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="font-jost text-[14px] text-darkgray">
                  Shipping
                </span>
                <span className="font-jost text-[14px] font-medium text-primary dark:text-white">
                  {ready
                    ? pricing.freeShipping
                      ? "Free"
                      : formatBDTAmount(pricing.shippingBDT)
                    : "—"}
                </span>
              </div>
              <div className="flex justify-between border-t border-darkgray/15 pt-3 mt-3">
                <span className="font-volkhov text-[16px] font-bold text-primary dark:text-white">
                  Total
                </span>
                <span className="font-volkhov text-[20px] font-bold text-accent">
                  {ready ? formatBDTAmount(pricing.grandTotalBDT) : "—"}
                </span>
              </div>
              {!ready && quoteStatus === "loading" && (
                <p className="font-jost text-[12px] text-mediumgray text-right">
                  Calculating authoritative total…
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

function Gate({ children }) {
  return (
    <div className="py-20">
      <div className="container-x max-w-[560px]">
        <div className="bg-lightgray rounded-md p-8 lg:p-10 text-center">
          {children}
        </div>
      </div>
    </div>
  )
}
