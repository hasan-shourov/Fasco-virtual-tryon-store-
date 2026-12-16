import { X, Minus, Plus, Trash2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useCart } from "../../context/CartContext"
import { formatBDT } from "../../lib/price"

export default function MiniCart({ open, onClose }) {
  const navigate = useNavigate()
  const {
    items,
    removeItem,
    updateQuantity,
    subtotal,
    giftWrap,
    toggleGiftWrap,
  } = useCart()



  const shippingRemaining = Math.max(0, 150 - subtotal)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      {/* Drawer */}
      <div className="relative bg-white dark:bg-[#17171a] w-full max-w-[420px] h-full flex flex-col shadow-2xl animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-hairline">
          <h2 className="font-volkhov text-[20px] font-bold text-primary dark:text-white">
            Shopping Cart
          </h2>
          <button
            onClick={onClose}
            className="text-darkgray hover:text-primary dark:text-white transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        {/* Free shipping banner */}
        <div className="px-6 py-4 bg-softred dark:bg-[#2e2326] text-center">
          {shippingRemaining > 0 ? (
            <p className="font-jost text-[13px] text-darkgray">
              Buy{" "}
              <span className="font-semibold text-accent">
                {formatBDT(shippingRemaining)}
              </span>{" "}
              more and get free shipping
            </p>
          ) : (
            <p className="font-jost text-[13px] text-green-700 dark:text-green-400 font-semibold">
              You've unlocked free shipping!
            </p>
          )}
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full">
              <p className="font-jost text-mediumgray text-[15px] mb-4">
                Your cart is empty
              </p>
              <button
                onClick={() => { onClose(); navigate("/shop") }}
                className="btn-dark px-8 py-3 rounded-md text-[13px] font-poppins font-medium cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={`${item.id}-${item.size}-${item.color}`}
                  className="flex gap-4 py-3 border-b border-hairline last:border-0"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-24 object-cover rounded-sm shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-jost text-[14px] font-medium text-primary dark:text-white truncate">
                      {item.name}
                    </p>
                    <p className="font-jost text-[12px] text-mediumgray mt-0.5">
                      {item.brand}
                      {item.size && ` · ${item.size}`}
                      {item.color && (
                        <span
                          className="inline-block w-3 h-3 rounded-full ml-1 border align-middle"
                          style={{ backgroundColor: item.color }}
                        />
                      )}
                    </p>
                    <p className="font-volkhov text-[15px] font-bold text-primary dark:text-white mt-1.5">
                      {formatBDT((item.salePrice || item.price) * item.quantity)}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() =>
                          updateQuantity(item, Math.max(1, item.quantity - 1))
                        }
                        className="w-7 h-7 rounded border border-darkgray/20 flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="font-jost text-[13px] w-6 text-center font-medium">
                        {String(item.quantity).padStart(2, "0")}
                      </span>
                      <button
                        onClick={() => updateQuantity(item, item.quantity + 1)}
                        className="w-7 h-7 rounded border border-darkgray/20 flex items-center justify-center hover:border-primary transition-colors"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => removeItem(item)}
                    className="text-mediumgray hover:text-accent transition-colors self-start mt-1"
                    aria-label="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-hairline px-6 py-5 space-y-4">
            {/* Gift wrap */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={toggleGiftWrap}
                className="w-4 h-4 accent-primary"
              />
              <span className="font-jost text-[13px] text-darkgray">
                For ৳1,200 please wrap the product
              </span>
            </label>

            {/* Subtotal */}
            <div className="flex items-center justify-between">
              <span className="font-jost text-[14px] text-darkgray">
                Subtotal
              </span>
              <span className="font-volkhov text-[18px] font-bold text-primary dark:text-white">
                {formatBDT(subtotal)}
              </span>
            </div>

            {/* Buttons */}
            <button
              onClick={() => { onClose(); navigate("/cart") }}
              className="block w-full btn-dark py-3.5 rounded-md text-center font-poppins text-[14px] font-medium cursor-pointer"
            >
              View Cart
            </button>
          </div>
        )}
      </div>
      <style>{`
        @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .animate-slide-in { animation: slideIn 0.3s ease-out; }
      `}</style>
    </div>
  )
}