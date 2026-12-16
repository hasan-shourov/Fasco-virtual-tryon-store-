import { BarChart3 } from "lucide-react"

const PAYMENT_META = [
  { key: "paid", label: "Paid", color: "#16a34a" },
  { key: "pending", label: "Pending", color: "#f59e0b" },
  { key: "processing", label: "Processing", color: "#2563eb" },
  { key: "failed", label: "Failed", color: "#dc2626" },
  { key: "cancelled", label: "Cancelled", color: "#6b7280" },
  { key: "refunded", label: "Refunded", color: "#9333ea" },
]

const FULFILLMENT_META = [
  { key: "unfulfilled", label: "Unfulfilled", color: "#f59e0b" },
  { key: "processing", label: "Processing", color: "#2563eb" },
  { key: "shipped", label: "Shipped", color: "#4f46e5" },
  { key: "delivered", label: "Delivered", color: "#16a34a" },
  { key: "cancelled", label: "Cancelled", color: "#6b7280" },
]

const DONUT_RADIUS = 58
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS

function toCount(value) {
  const count = Number(value)
  return Number.isFinite(count) && count > 0 ? count : 0
}

function DonutChart({ slices, total }) {
  let cursor = 0

  return (
    <div className="relative w-[180px] h-[180px] shrink-0">
      <svg
        viewBox="0 0 180 180"
        className="w-full h-full -rotate-90"
        role="img"
        aria-label={`Payment status distribution across ${total} orders`}
      >
        <circle
          cx="90"
          cy="90"
          r={DONUT_RADIUS}
          fill="none"
          strokeWidth="18"
          className="stroke-lightgray dark:stroke-[#26262b]"
        />
        {total > 0 &&
          slices.map((slice) => {
            const dash = (slice.count / total) * DONUT_CIRCUMFERENCE
            const offset = cursor
            cursor += dash

            return (
              <circle
                key={slice.key}
                cx="90"
                cy="90"
                r={DONUT_RADIUS}
                fill="none"
                stroke={slice.color}
                strokeWidth="18"
                strokeDasharray={`${dash} ${DONUT_CIRCUMFERENCE - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              >
                <title>
                  {slice.label}: {slice.count}
                </title>
              </circle>
            )
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-volkhov text-[28px] font-bold leading-none text-primary dark:text-white">
          {total}
        </span>
        <span className="font-jost text-[11px] text-mediumgray mt-1">
          orders
        </span>
      </div>
    </div>
  )
}

export default function OrderAnalytics({
  statusBreakdown = {},
  fulfillmentBreakdown = {},
}) {
  const paymentSlices = PAYMENT_META.map((meta) => ({
    ...meta,
    count: toCount(statusBreakdown[meta.key]),
  })).filter((slice) => slice.count > 0)

  const fulfillmentRows = FULFILLMENT_META.map((meta) => ({
    ...meta,
    count: toCount(fulfillmentBreakdown[meta.key]),
  }))

  const totalOrders = paymentSlices.reduce(
    (sum, slice) => sum + slice.count,
    0,
  )
  const paidCount =
    paymentSlices.find((slice) => slice.key === "paid")?.count || 0
  const paidRate = totalOrders
    ? Math.round((paidCount / totalOrders) * 100)
    : 0
  const maxFulfillment = Math.max(
    1,
    ...fulfillmentRows.map((row) => row.count),
  )

  return (
    <section className="border border-hairline rounded-md bg-white dark:bg-[#17171a] p-5 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-primary/10 dark:bg-white/10 flex items-center justify-center text-primary dark:text-white shrink-0">
            <BarChart3 size={19} />
          </span>
          <div>
            <h3 className="font-volkhov text-[18px] font-bold text-primary dark:text-white">
              Order analytics
            </h3>
            <p className="font-jost text-[12px] text-mediumgray">
              Live payment and fulfillment breakdown
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-green-600/30 bg-green-50 dark:bg-green-950/30 px-3 py-1.5">
          <span className="w-2 h-2 rounded-full bg-green-600" />
          <span className="font-poppins text-[11px] font-semibold text-green-800 dark:text-green-300">
            Paid rate {paidRate}%
          </span>
        </span>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <DonutChart slices={paymentSlices} total={totalOrders} />
          <div className="flex-1 w-full">
            <h4 className="font-poppins text-[11px] font-semibold uppercase tracking-wider text-mediumgray mb-3">
              Payment status
            </h4>
            <ul className="space-y-2">
              {PAYMENT_META.map((meta) => {
                const count = toCount(statusBreakdown[meta.key])
                const percent = totalOrders
                  ? Math.round((count / totalOrders) * 100)
                  : 0

                return (
                  <li key={meta.key} className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="font-jost text-[12px] capitalize text-darkgray dark:text-white/80 flex-1">
                      {meta.label}
                    </span>
                    <span className="font-poppins text-[12px] font-medium text-primary dark:text-white">
                      {count}
                    </span>
                    <span className="font-jost text-[11px] text-mediumgray w-9 text-right">
                      {percent}%
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        <div>
          <h4 className="font-poppins text-[11px] font-semibold uppercase tracking-wider text-mediumgray mb-3">
            Fulfillment pipeline
          </h4>
          <div className="space-y-3.5">
            {fulfillmentRows.map((row) => {
              const percent = (row.count / maxFulfillment) * 100

              return (
                <div key={row.key}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-jost text-[12px] capitalize text-darkgray dark:text-white/80">
                      {row.label}
                    </span>
                    <span className="font-poppins text-[12px] font-medium text-primary dark:text-white">
                      {row.count}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-lightgray dark:bg-[#26262b] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
