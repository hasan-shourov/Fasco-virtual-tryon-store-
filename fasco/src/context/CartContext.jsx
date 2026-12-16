import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
} from "react"
import { useAuth } from "./AuthContext"

const CartContext = createContext()

const STORAGE_PREFIX = "fasco.cart."
const GUEST_UID = "guest"

function getStorage() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null
  } catch {
    return null
  }
}

function storageKey(uid) {
  return `${STORAGE_PREFIX}${uid || GUEST_UID}`
}

function normalizeColor(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : ""
}

function sanitizeItems(value) {
  if (!Array.isArray(value)) return []

  return value
    .filter((item) => item && item.id != null)
    .map((item) => ({
      ...item,
      quantity: Math.max(1, Number(item.quantity) || 1),
    }))
}

function loadCart(uid) {
  const storage = getStorage()
  if (!storage) return { items: [], giftWrap: false }

  try {
    const raw = storage.getItem(storageKey(uid))
    if (!raw) return { items: [], giftWrap: false }

    const parsed = JSON.parse(raw)
    return {
      items: sanitizeItems(parsed.items),
      giftWrap: parsed.giftWrap === true,
    }
  } catch {
    return { items: [], giftWrap: false }
  }
}

function saveCart(uid, state) {
  const storage = getStorage()
  if (!storage) return

  try {
    storage.setItem(
      storageKey(uid),
      JSON.stringify({ items: state.items, giftWrap: state.giftWrap }),
    )
  } catch {
    // Ignore quota/private-mode failures; the in-memory cart still works.
  }
}

function clearStoredCart(uid) {
  const storage = getStorage()
  if (!storage) return

  try {
    storage.removeItem(storageKey(uid))
  } catch {
    // ignore
  }
}

function sameLine(item, target) {
  return (
    String(item.id) === String(target.id) &&
    (item.size || "") === (target.size || "") &&
    normalizeColor(item.color) === normalizeColor(target.color)
  )
}

function cartReducer(state, action) {
  switch (action.type) {
    case "HYDRATE":
      return {
        uid: action.uid,
        items: sanitizeItems(action.payload.items),
        giftWrap: action.payload.giftWrap === true,
      }
    case "ADD_ITEM": {
      const existing = state.items.find((i) => sameLine(i, action.payload))

      if (existing) {
        return {
          ...state,
          items: state.items.map((i) =>
            sameLine(i, action.payload)
              ? { ...i, quantity: i.quantity + (action.payload.quantity || 1) }
              : i,
          ),
        }
      }

      return {
        ...state,
        items: [
          ...state.items,
          { ...action.payload, quantity: action.payload.quantity || 1 },
        ],
      }
    }
    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter((i) => !sameLine(i, action.payload)),
      }
    case "UPDATE_QUANTITY":
      return {
        ...state,
        items: state.items.map((i) =>
          sameLine(i, action.payload)
            ? { ...i, quantity: Math.max(1, action.payload.quantity) }
            : i,
        ),
      }
    case "TOGGLE_GIFT_WRAP":
      return { ...state, giftWrap: !state.giftWrap }
    case "CLEAR_CART":
      return { ...state, items: [], giftWrap: false }
    case "REMOVE_PURCHASED": {
      const purchased = Array.isArray(action.payload) ? action.payload : []
      const items = state.items.filter(
        (item) => !purchased.some((target) => sameLine(item, target)),
      )

      return {
        ...state,
        items,
        giftWrap: items.length === 0 ? false : state.giftWrap,
      }
    }
    default:
      return state
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth()
  const uid = user?.uid || GUEST_UID
  const loadedUid = useRef(uid)

  const [state, dispatch] = useReducer(cartReducer, undefined, () => ({
    uid,
    ...loadCart(uid),
  }))

  useEffect(() => {
    if (loadedUid.current === uid) return

    const previousUid = loadedUid.current
    const next = loadCart(uid)

    // Move an anonymous cart into the account that just signed in, but never
    // move one signed-in account's cart into another account.
    if (uid !== GUEST_UID && previousUid === GUEST_UID && next.items.length === 0) {
      const guestCart = loadCart(GUEST_UID)

      if (guestCart.items.length > 0) {
        next.items = guestCart.items
        next.giftWrap = guestCart.giftWrap
        clearStoredCart(GUEST_UID)
      }
    }

    loadedUid.current = uid
    dispatch({ type: "HYDRATE", uid, payload: next })
  }, [uid])

  useEffect(() => {
    saveCart(state.uid, state)
  }, [state])

  const addItem = useCallback((item) => {
    dispatch({ type: "ADD_ITEM", payload: item })
  }, [])

  const removeItem = useCallback((item) => {
    dispatch({ type: "REMOVE_ITEM", payload: item })
  }, [])

  const updateQuantity = useCallback((item, quantity) => {
    dispatch({ type: "UPDATE_QUANTITY", payload: { ...item, quantity } })
  }, [])

  const toggleGiftWrap = useCallback(() => {
    dispatch({ type: "TOGGLE_GIFT_WRAP" })
  }, [])

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" })
  }, [])

  const removePurchasedItems = useCallback((purchasedItems) => {
    const targets = (Array.isArray(purchasedItems) ? purchasedItems : [])
      .map((item) => ({
        id: item?.productId ?? item?.id,
        size: item?.size ?? "",
        color: item?.color ?? "",
      }))
      .filter((item) => item.id != null)

    dispatch({ type: "REMOVE_PURCHASED", payload: targets })
  }, [])

  const itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0)
  const subtotal = state.items.reduce(
    (sum, i) => sum + (i.salePrice || i.price) * i.quantity,
    0,
  )
  const giftCost = state.giftWrap ? 10 : 0
  const total = subtotal + giftCost

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        giftWrap: state.giftWrap,
        addItem,
        removeItem,
        updateQuantity,
        toggleGiftWrap,
        clearCart,
        removePurchasedItems,
        itemCount,
        subtotal,
        giftCost,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart must be used within CartProvider")
  return ctx
}
