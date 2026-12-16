const COLOR_NAMES = {
  "#000000": "Black",
  "#ffffff": "White",
  "#8a8a8a": "Gray",
  "#da3f3f": "Red",
  "#8db4d2": "Blue",
  "#ffd1dc": "Pink",
  "#484848": "Dark Gray",
  "#f1f1f1": "Off-white",
  "#d2b48c": "Tan",
}

export function colorLabel(color) {
  if (!color) return "Default"
  return COLOR_NAMES[color.toLowerCase()] || color
}

export function normalizeColor(color) {
  return typeof color === "string" ? color.trim().toLowerCase() : ""
}

export function colorReferences(product) {
  return Array.isArray(product?.tryOnColorImages)
    ? product.tryOnColorImages.filter(
        (entry) =>
          /^#[0-9a-fA-F]{6}$/.test(entry?.color || "") &&
          /^https:\/\//i.test(entry?.image || ""),
      )
    : []
}

export function tryOnColorOptions(product) {
  if (!product) return []

  const colors = Array.isArray(product.colors)
    ? product.colors.filter((color) => /^#[0-9a-fA-F]{6}$/.test(color))
    : []
  const references = colorReferences(product)

  if (colors.length === 0) {
    return [{ color: "", name: "Default", exact: false, available: true }]
  }

  return colors.map((color) => ({
    color,
    name: colorLabel(color),
    exact: references.some(
      (entry) => normalizeColor(entry.color) === normalizeColor(color),
    ),
    available: true,
  }))
}

export function defaultTryOnColor(product) {
  const options = tryOnColorOptions(product)
  const exact = options.find((option) => option.exact)
  return (exact || options[0])?.color || ""
}

export function resolveTryOnPreview(product, color) {
  if (!product) {
    return {
      available: false,
      message: "This item does not have a usable image for try-on.",
    }
  }

  const exact = color
    ? colorReferences(product).find(
        (entry) => normalizeColor(entry.color) === normalizeColor(color),
      )
    : null
  const image = exact?.image || product.tryOnImage || product.image

  if (!image) {
    return {
      available: false,
      message: "This item does not have a usable image for try-on.",
    }
  }

  return { available: true, image, exact: Boolean(exact), notice: null }
}

export function isTerminalTryOnStatus(status) {
  return status === "success" || status === "error"
}
