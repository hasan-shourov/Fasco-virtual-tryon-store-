import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { fetchProducts } from "../lib/productApi"

const ProductsContext = createContext(null)

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState("loading")
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setStatus("loading")
    setError(null)

    try {
      const data = await fetchProducts({ all: true })
      setProducts(Array.isArray(data.products) ? data.products : [])
      setStatus("ready")
    } catch (loadError) {
      setProducts([])
      setError(loadError?.message || "Could not load products.")
      setStatus("error")
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const value = useMemo(
    () => ({
      products,
      status,
      error,
      refresh: load,
      retry: load,
    }),
    [products, status, error, load],
  )

  return (
    <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
  )
}

export function useProducts() {
  const context = useContext(ProductsContext)
  if (!context) {
    throw new Error("useProducts must be used within ProductsProvider")
  }
  return context
}
