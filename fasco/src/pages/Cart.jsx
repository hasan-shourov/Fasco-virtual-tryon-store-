import { Minus, Plus, Trash2, CreditCard } from "lucide-react"
import { Link } from "react-router-dom"
import PageHeader from "../components/layout/PageHeader"
import Breadcrumbs from "../components/layout/Breadcrumbs"
import { useCart } from "../context/CartContext"
import { formatBDT } from "../lib/price"

export default function Cart() {
  const {
    items,
    updateQuantity,
    removeItem,
    subtotal,
    giftWrap,
    toggleGiftWrap,
    giftCost,
    total,
  } = useCart()

  if (items.length === 0) {
    return (
      <div>
        <PageHeader
          title="Shopping Cart"
          breadcrumbs={
            <Breadcrumbs
              items={[
                { label: "Home", to: "/" },
                { label: "Your Shopping Cart" },
              ]}
            />
          }
        />
        <div className="py-20 text-center">
          <p className="font-jost text-mediumgray text-[16px] mb-6">
            Your cart is empty. Start adding some fashion!
          </p>
          <Link
            to="/shop"
            className="btn-dark inline-flex px-10 py-3.5 rounded-md text-[14px] font-poppins font-medium"
          >
            Shop Now
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Shopping Cart"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: "Home", to: "/" },
              { label: "Your Shopping Cart" },
            ]}
          />
        }
      />

      <div className="py-10 lg:py-14">
        <div className="container-x">
          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="border-b border-darkgray/20">
                  <th className="text-left font-poppins text-[12px] font-semibold text-darkgray uppercase tracking-wider pb-4 w-[50%]">
                    Product
                  </th>
                  <th className="text-center font-poppins text-[12px] font-semibold text-darkgray uppercase tracking-wider pb-4">
                    Price
                  </th>
                  <th className="text-center font-poppins text-[12px] font-semibold text-darkgray uppercase tracking-wider pb-4">
                    Quantity
                  </th>
                  <th className="text-center font-poppins text-[12px] font-semibold text-darkgray uppercase tracking-wider pb-4">
                    Total
                  </th>
                  <th className="text-right pb-4"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={`${item.id}-${item.size}-${item.color}`} className="border-b border-hairline">
                    <td className="py-5">
                      <div className="flex items-center gap-4">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-20 h-24 object-cover rounded-sm shrink-0"
                        />
                        <div>
                          <p className="font-jost text-[14px] lg:text-[15px] font-medium text-primary dark:text-white mb-1">
                            {item.name}
                          </p>
                          <p className="font-jost text-[12px] text-mediumgray">
                            {item.brand}
                            {item.size && ` · ${item.size}`}
                            {item.color && (
                              <span
                                className="inline-block w-3 h-3 rounded-full ml-1.5 border align-middle"
                                style={{ backgroundColor: item.color }}
                              />
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-center font-volkhov text-[15px] font-bold text-primary dark:text-white">
                      {formatBDT(item.salePrice || item.price)}
                    </td>
                    <td className="text-center">
                      <div className="inline-flex items-center border border-darkgray/30 rounded bg-white dark:bg-[#17171a]">
                        <button
                          onClick={() =>
                            updateQuantity(item, Math.max(1, item.quantity - 1))
                          }
                          className="w-9 h-9 flex items-center justify-center text-darkgray hover:text-primary dark:text-white transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center font-jost text-[14px] font-medium">
                          {String(item.quantity).padStart(2, "0")}
                        </span>
                        <button
                          onClick={() => updateQuantity(item, item.quantity + 1)}
                          className="w-9 h-9 flex items-center justify-center text-darkgray hover:text-primary dark:text-white transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </td>
                    <td className="text-center font-volkhov text-[15px] font-bold text-primary dark:text-white">
                      {formatBDT((item.salePrice || item.price) * item.quantity)}
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => removeItem(item)}
                        className="text-mediumgray hover:text-accent transition-colors"
                        aria-label="Remove item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Gift wrap */}
          <div className="mt-6">
            <label className="flex items-center gap-3 cursor-pointer w-fit">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={toggleGiftWrap}
                className="w-4 h-4 accent-primary"
              />
              <span className="font-jost text-[13px] lg:text-[14px] text-darkgray">
                For ৳1,200 please wrap the product
              </span>
            </label>
          </div>

          {/* Summary */}
          <div className="mt-8 flex flex-col items-start lg:items-end gap-6">
            <div className="w-full lg:w-[360px] bg-lightgray rounded-md p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-jost text-[14px] text-darkgray">Subtotal</span>
                <span className="font-volkhov text-[18px] font-bold text-primary dark:text-white">
                  {formatBDT(subtotal)}
                </span>
              </div>
              {giftWrap && (
                <div className="flex items-center justify-between">
                  <span className="font-jost text-[14px] text-darkgray">Gift Wrap</span>
                  <span className="font-volkhov text-[15px] text-primary dark:text-white">
                    {formatBDT(giftCost)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-darkgray/15 pt-3">
                <span className="font-jost text-[15px] font-semibold text-primary dark:text-white">Total</span>
                <span className="font-volkhov text-[20px] font-bold text-accent">
                  {formatBDT(total)}
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <Link
                to="/shop"
                className="btn-outline px-8 py-3 rounded-md text-[13px] font-poppins font-medium"
              >
                Continue Shopping
              </Link>
              <Link
                to="/checkout"
                className="btn-dark px-10 py-3 rounded-md text-[14px] font-poppins font-medium flex items-center gap-2"
              >
                <CreditCard size={16} />
                Checkout
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}