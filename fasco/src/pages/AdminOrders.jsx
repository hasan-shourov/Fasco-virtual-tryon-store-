import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ShoppingBag,
  X,
} from "lucide-react"
import PageHeader from "../components/layout/PageHeader"
import Breadcrumbs from "../components/layout/Breadcrumbs"
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncState"
import OrderAnalytics from "../components/admin/OrderAnalytics"
import { fetchAdminOrders, updateAdminOrder } from "../lib/orderApi"
import { formatBDTAmount } from "../lib/price"

const PAYMENT_STATUS_OPTIONS = [
  "pending",
  "processing",
  "paid",
  "failed",
  "cancelled",
  "refunded",
]

const FULFILLMENT_STATUS_OPTIONS = [
  "unfulfilled",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]

const inputClass =
  "w-full border border-darkgray/25 rounded-md px-3 py-2.5 font-jost text-[13px] bg-white dark:bg-[#17171a] focus:outline-none focus:border-primary transition-colors"

const PAYMENT_BADGES = {
  paid: "bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300",
  cancelled: "bg-darkgray/10 text-darkgray dark:text-white/70",
  refunded:
    "bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300",
}

const FULFILLMENT_BADGES = {
  unfulfilled:
    "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300",
  shipped:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300",
  delivered:
    "bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300",
  cancelled: "bg-darkgray/10 text-darkgray dark:text-white/70",
}

function StatusBadge({ status, kind = "payment" }) {
  const palette = kind === "fulfillment" ? FULFILLMENT_BADGES : PAYMENT_BADGES

  return (
    <span
      className={`inline-flex capitalize font-poppins text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded ${
        palette[status] || "bg-darkgray/10 text-darkgray dark:text-white/70"
      }`}
    >
      {status || "unknown"}
    </span>
  )
}

function formatDate(value) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

function customerName(order) {
  const name = `${order.delivery?.firstName || ""} ${order.delivery?.lastName || ""}`.trim()
  return name || "—"
}

function itemCount(order) {
  return (order.items || []).reduce(
    (total, item) => total + (Number(item.quantity) || 1),
    0,
  )
}

function SummaryCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="border border-hairline rounded-md p-4 bg-white dark:bg-[#17171a]">
      <div className="flex items-center gap-2 text-mediumgray">
        <Icon size={16} />
        <span className="font-poppins text-[11px] font-medium uppercase tracking-wider">
          {label}
        </span>
      </div>
      <p className="font-volkhov text-[24px] font-bold text-primary dark:text-white mt-2">
        {value}
      </p>
      {hint && (
        <p className="font-jost text-[11px] text-mediumgray mt-1">{hint}</p>
      )}
    </div>
  )
}

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="font-jost text-[12px] text-mediumgray">{label}</span>
      <span className="font-jost text-[12px] text-primary dark:text-white text-right break-words">
        {value || "—"}
      </span>
    </div>
  )
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [listStatus, setListStatus] = useState("idle")
  const [listError, setListError] = useState("")

  const [summary, setSummary] = useState({
    totalOrders: 0,
    paidOrders: 0,
    totalPaidRevenueBDT: 0,
    statusBreakdown: {},
    fulfillmentBreakdown: {},
  })
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [fulfillmentFilter, setFulfillmentFilter] = useState("")

  const [selected, setSelected] = useState(null)
  const [detailStatus, setDetailStatus] = useState("unfulfilled")
  const [detailNote, setDetailNote] = useState("")
  const [saving, setSaving] = useState(false)
  const [detailError, setDetailError] = useState("")
  const [notice, setNotice] = useState("")

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchInput])

  const loadAdminOrders = useCallback(async () => {
    setListStatus("loading")
    setListError("")

    try {
      const data = await fetchAdminOrders({
        page,
        limit: 10,
        search,
        status: statusFilter,
        fulfillmentStatus: fulfillmentFilter,
      })

      setOrders(Array.isArray(data.orders) ? data.orders : [])
      setSummary({
        totalOrders: data.summary?.totalOrders || 0,
        paidOrders: data.summary?.paidOrders || 0,
        totalPaidRevenueBDT: data.summary?.totalPaidRevenueBDT || 0,
        statusBreakdown: data.summary?.statusBreakdown || {},
        fulfillmentBreakdown: data.summary?.fulfillmentBreakdown || {},
      })
      setTotal(data.total || 0)
      setTotalPages(data.totalPages || 1)
      setListStatus("ready")
    } catch (error) {
      setListError(
        error?.status === 403
          ? "You do not have admin access to view orders."
          : error?.status === 401
            ? "Could not verify your session. Please refresh and try again."
            : error?.message || "Could not load orders.",
      )
      setListStatus("error")
    }
  }, [page, search, statusFilter, fulfillmentFilter])

  useEffect(() => {
    loadAdminOrders()
  }, [loadAdminOrders])

  function handleStatusFilter(value) {
    setStatusFilter(value)
    setPage(1)
  }

  function handleFulfillmentFilter(value) {
    setFulfillmentFilter(value)
    setPage(1)
  }

  function openDetail(order) {
    setSelected(order)
    setDetailStatus(order.fulfillmentStatus || "unfulfilled")
    setDetailNote(order.adminNote || "")
    setDetailError("")
  }

  function closeDetail() {
    if (saving) return
    setSelected(null)
    setDetailError("")
  }

  async function handleUpdateFulfillment() {
    if (!selected) return

    setSaving(true)
    setDetailError("")

    try {
      const data = await updateAdminOrder(selected.paymentAttemptId, {
        fulfillmentStatus: detailStatus,
        adminNote: detailNote,
      })
      const updated = data.order

      setSelected(updated)
      setDetailStatus(updated.fulfillmentStatus)
      setDetailNote(updated.adminNote || "")
      setOrders((previous) =>
        previous.map((order) =>
          order.paymentAttemptId === updated.paymentAttemptId
            ? updated
            : order,
        ),
      )
      setNotice(
        `Order ${updated.invoiceNumber} marked as ${updated.fulfillmentStatus}.`,
      )
      await loadAdminOrders()
    } catch (error) {
      setDetailError(error?.message || "Could not update the order.")
    } finally {
      setSaving(false)
    }
  }

  const header = (
    <PageHeader
      title="Admin · Orders"
      breadcrumbs={
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Admin" },
            { label: "Orders" },
          ]}
        />
      }
    />
  )

  const pricing = selected?.pricing || {}
  const delivery = selected?.delivery || {}

  return (
    <div>
      {header}
      <div className="py-10 lg:py-12">
        <div className="container-x">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-volkhov text-[22px] font-bold text-primary dark:text-white">
                Order management
              </h2>
              <p className="font-jost text-[13px] text-mediumgray mt-1">
                {total} order{total === 1 ? "" : "s"} · page {page} of{" "}
                {totalPages}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/admin/products"
                className="btn-outline inline-flex items-center gap-2 px-5 py-2.5 rounded text-[12px] font-poppins font-medium"
              >
                Manage products
              </Link>
              <button
                type="button"
                onClick={loadAdminOrders}
                className="btn-dark inline-flex items-center gap-2 px-5 py-2.5 rounded text-[12px] font-poppins font-medium"
              >
                <RefreshCw size={14} />
                Refresh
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

          <div className="grid sm:grid-cols-3 gap-4 mb-6">
            <SummaryCard
              icon={ShoppingBag}
              label="Total Orders"
              value={summary.totalOrders.toLocaleString("en-US")}
            />
            <SummaryCard
              icon={CheckCircle2}
              label="Paid Orders"
              value={summary.paidOrders.toLocaleString("en-US")}
            />
            <SummaryCard
              icon={Banknote}
              label="Revenue"
              value={formatBDTAmount(summary.totalPaidRevenueBDT)}
              hint="Total paid revenue in BDT"
            />
          </div>

          <OrderAnalytics
            statusBreakdown={summary.statusBreakdown}
            fulfillmentBreakdown={summary.fulfillmentBreakdown}
          />

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <div className="relative lg:col-span-2">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-mediumgray"
              />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search invoice, name, or email"
                className={`${inputClass} pl-9`}
                aria-label="Search orders"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(event) => handleStatusFilter(event.target.value)}
              className={inputClass}
              aria-label="Filter by payment status"
            >
              <option value="">All payment statuses</option>
              {PAYMENT_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <select
              value={fulfillmentFilter}
              onChange={(event) => handleFulfillmentFilter(event.target.value)}
              className={inputClass}
              aria-label="Filter by fulfillment status"
            >
              <option value="">All fulfillment statuses</option>
              {FULFILLMENT_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {listStatus === "loading" && orders.length === 0 ? (
            <LoadingState label="Loading orders..." />
          ) : listStatus === "error" ? (
            <ErrorState message={listError} onRetry={loadAdminOrders} />
          ) : orders.length === 0 ? (
            <EmptyState
              title="No orders found"
              description="Orders will appear here once customers complete payment."
            />
          ) : (
            <div className="border border-hairline rounded-md overflow-hidden bg-white dark:bg-[#17171a]">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left">
                  <thead className="bg-lightgray dark:bg-[#1f1f23]">
                    <tr className="font-poppins text-[10px] uppercase tracking-wider text-mediumgray">
                      <th className="px-4 py-3 font-semibold">Invoice</th>
                      <th className="px-4 py-3 font-semibold">Customer</th>
                      <th className="px-4 py-3 font-semibold">Items</th>
                      <th className="px-4 py-3 font-semibold">Total</th>
                      <th className="px-4 py-3 font-semibold">Payment</th>
                      <th className="px-4 py-3 font-semibold">Fulfillment</th>
                      <th className="px-4 py-3 font-semibold">Created</th>
                      <th className="px-4 py-3 font-semibold text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr
                        key={order.paymentAttemptId}
                        className="border-t border-hairline"
                      >
                        <td className="px-4 py-3">
                          <span className="font-poppins text-[12px] font-medium text-primary dark:text-white">
                            {order.invoiceNumber}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-jost text-[13px] text-primary dark:text-white">
                            {customerName(order)}
                          </p>
                          <p className="font-jost text-[11px] text-mediumgray">
                            {order.ownerEmail || delivery.email || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-jost text-[13px] text-darkgray">
                          {itemCount(order)}
                        </td>
                        <td className="px-4 py-3 font-jost text-[13px] text-primary dark:text-white">
                          {formatBDTAmount(order.grandTotalBDT)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge
                            status={order.fulfillmentStatus}
                            kind="fulfillment"
                          />
                        </td>
                        <td className="px-4 py-3 font-jost text-[11px] text-mediumgray whitespace-nowrap">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openDetail(order)}
                            className="inline-flex items-center gap-1.5 border border-darkgray/25 rounded px-3 py-2 font-poppins text-[11px] font-medium text-darkgray hover:border-primary hover:text-primary dark:text-white"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-4 mt-5">
              <p className="font-jost text-[12px] text-mediumgray">
                Showing page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1 || listStatus === "loading"}
                  className="btn-outline inline-flex items-center gap-1.5 px-4 py-2 rounded text-[12px] font-poppins font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPage((value) => Math.min(totalPages, value + 1))
                  }
                  disabled={page >= totalPages || listStatus === "loading"}
                  className="btn-outline inline-flex items-center gap-1.5 px-4 py-2 rounded text-[12px] font-poppins font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="fixed inset-0 bg-black/50" onClick={closeDetail} />
          <div className="relative w-full max-w-4xl my-6 bg-white dark:bg-[#17171a] rounded-lg shadow-2xl">
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-hairline">
              <div>
                <p className="font-poppins text-[10px] uppercase tracking-[0.18em] text-mediumgray">
                  Order details
                </p>
                <h2 className="font-volkhov text-[20px] font-bold text-primary dark:text-white">
                  {selected.invoiceNumber}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <StatusBadge status={selected.status} />
                  <StatusBadge
                    status={selected.fulfillmentStatus}
                    kind="fulfillment"
                  />
                  <span className="font-jost text-[11px] text-mediumgray">
                    Placed {formatDate(selected.createdAt)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                className="text-darkgray hover:text-primary dark:text-white"
                aria-label="Close order details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="px-6 py-5 space-y-7 max-h-[calc(92vh-140px)] overflow-y-auto">
              {detailError && (
                <div
                  className="border border-accent/40 bg-softred dark:bg-[#3a2428] text-accent rounded-md px-4 py-3 font-jost text-[13px]"
                  role="alert"
                >
                  {detailError}
                </div>
              )}

              <div className="grid lg:grid-cols-2 gap-6">
                <section>
                  <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-2">
                    Customer & delivery
                  </h3>
                  <div className="border border-hairline rounded-md p-4">
                    <p className="font-jost text-[13px] text-primary dark:text-white">
                      {customerName(selected)}
                    </p>
                    <p className="font-jost text-[12px] text-mediumgray">
                      {delivery.email || selected.ownerEmail || "—"}
                    </p>
                    <p className="font-jost text-[12px] text-darkgray mt-3">
                      {delivery.phone || "—"}
                    </p>
                    <p className="font-jost text-[12px] text-darkgray mt-1">
                      {[delivery.address, delivery.city, delivery.postalCode, delivery.country]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </p>
                  </div>
                </section>

                <section>
                  <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-2">
                    Gateway & payment
                  </h3>
                  <div className="border border-hairline rounded-md p-4">
                    <DetailRow label="Transaction ID" value={selected.gatewayTrxId} />
                    <DetailRow label="Gateway status" value={selected.gatewayStatus} />
                    <DetailRow label="Payment method" value={selected.paymentMethod} />
                    <DetailRow label="Paid at" value={formatDate(selected.paidAt)} />
                    <DetailRow label="Owner UID" value={selected.ownerUid} />
                    <DetailRow
                      label="Gift wrap"
                      value={selected.giftWrap ? "Yes" : "No"}
                    />
                    <DetailRow
                      label="Discount code"
                      value={selected.discountCode}
                    />
                  </div>
                </section>
              </div>

              <section>
                <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-2">
                  Items
                </h3>
                <div className="space-y-2">
                  {(selected.items || []).map((item, index) => (
                    <div
                      key={`${item.productId}-${index}`}
                      className="flex items-center gap-3 border border-hairline rounded-md p-3"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-14 h-14 rounded-sm object-cover bg-lightgray"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-sm bg-lightgray" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-jost text-[13px] font-medium text-primary dark:text-white truncate">
                          {item.name}
                        </p>
                        <p className="font-jost text-[11px] text-mediumgray">
                          {[item.size, item.color, `Qty ${item.quantity}`]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <span className="font-jost text-[13px] text-primary dark:text-white">
                        {formatBDTAmount(item.lineTotalBDT)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-2">
                  Pricing
                </h3>
                <div className="border border-hairline rounded-md p-4">
                  <DetailRow
                    label="Subtotal"
                    value={formatBDTAmount(pricing.subtotalBDT)}
                  />
                  <DetailRow
                    label="Discount"
                    value={
                      pricing.discountBDT
                        ? `- ${formatBDTAmount(pricing.discountBDT)}`
                        : formatBDTAmount(0)
                    }
                  />
                  <DetailRow
                    label="Shipping"
                    value={formatBDTAmount(pricing.shippingBDT)}
                  />
                  <DetailRow
                    label="Gift wrap"
                    value={formatBDTAmount(pricing.giftWrapBDT)}
                  />
                  <div className="border-t border-hairline mt-2 pt-2 flex items-center justify-between">
                    <span className="font-poppins text-[12px] font-semibold text-primary dark:text-white">
                      Grand total
                    </span>
                    <span className="font-poppins text-[14px] font-semibold text-primary dark:text-white">
                      {formatBDTAmount(
                        pricing.grandTotalBDT ?? selected.grandTotalBDT,
                      )}
                    </span>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-2">
                  Manage fulfillment
                </h3>
                <div className="border border-hairline rounded-md p-4 space-y-3">
                  <label className="block">
                    <span className="block font-jost text-[12px] text-darkgray mb-1.5 dark:text-white/80">
                      Fulfillment status
                    </span>
                    <select
                      value={detailStatus}
                      onChange={(event) => setDetailStatus(event.target.value)}
                      className={inputClass}
                    >
                      {FULFILLMENT_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="block font-jost text-[12px] text-darkgray mb-1.5 dark:text-white/80">
                      Admin note
                    </span>
                    <textarea
                      rows={3}
                      value={detailNote}
                      onChange={(event) => setDetailNote(event.target.value)}
                      placeholder="Internal note for this update"
                      className={inputClass}
                    />
                  </label>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleUpdateFulfillment}
                      disabled={saving}
                      className="btn-dark px-6 py-2.5 rounded text-[12px] font-poppins font-medium disabled:opacity-60"
                    >
                      {saving ? "Updating..." : "Update fulfillment"}
                    </button>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="font-volkhov text-[16px] font-bold text-primary dark:text-white mb-2">
                  History
                </h3>
                <ol className="border-l border-hairline ml-2 pl-4 space-y-3">
                  {(selected.history || []).map((entry, index) => (
                    <li key={index} className="relative">
                      <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary dark:bg-white" />
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={entry.status} />
                        <span className="font-jost text-[11px] text-mediumgray">
                          {entry.source || "system"} · {formatDate(entry.at)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="font-jost text-[12px] text-darkgray mt-1">
                          {entry.note}
                        </p>
                      )}
                      {entry.by && (
                        <p className="font-jost text-[11px] text-mediumgray mt-0.5">
                          by {entry.by}
                        </p>
                      )}
                    </li>
                  ))}
                  {(!selected.history || selected.history.length === 0) && (
                    <li className="font-jost text-[12px] text-mediumgray">
                      No history yet.
                    </li>
                  )}
                </ol>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
