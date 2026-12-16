import { useCallback, useState } from "react"
import { Sparkles } from "lucide-react"
import TryOnModal from "./TryOnModal"
import { defaultTryOnColor } from "../../lib/tryOn"

export default function TryOnLauncher({
  product,
  selectedColor,
  returnTo,
  className = "",
}) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  function launch(event) {
    event.preventDefault()
    event.stopPropagation()
    setOpen(true)
  }

  return (
    <>
      <button
        type="button"
        onClick={launch}
        className={className}
        aria-label={`Try on ${product.name}`}
      >
        <Sparkles size={13} />
        Try On
      </button>

      {open && (
        <TryOnModal
          open={open}
          onClose={close}
          product={product}
          initialColor={selectedColor || defaultTryOnColor(product)}
          returnTo={returnTo || `/product/${product.id}`}
        />
      )}
    </>
  )
}
