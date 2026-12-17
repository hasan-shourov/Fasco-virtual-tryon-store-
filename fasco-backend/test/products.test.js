import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildSeedDocument,
  validateProductInput,
} from "../src/models/product.js"

const validProduct = {
  brand: "Fasco",
  name: "Test Jacket",
  price: 80,
  salePrice: null,
  originalPrice: null,
  image: "https://example.com/jacket.jpg",
  gallery: ["https://example.com/jacket-2.jpg"],
  category: "women",
  rating: 4.5,
  reviews: "12",
  soldOut: false,
  almostSoldOut: false,
  badge: null,
  collection: "new_arrivals",
  tag: "Jacket",
  sizes: ["S", "M"],
  colors: ["#000000"],
  viewers: null,
  stock: null,
  stockTotal: null,
  description: "A test jacket.",
  details: "",
  tryOnImage: null,
  garmentCategory: null,
  tryOnAvailable: false,
}

test("valid product input passes validation", () => {
  const { values, errors } = validateProductInput(validProduct)

  assert.deepEqual(errors, {})
  assert.equal(values.name, "Test Jacket")
  assert.equal(values.price, 80)
  assert.deepEqual(values.sizes, ["S", "M"])
  assert.equal(values.tryOnAvailable, false)
})

test("normal product can be saved without a try-on image", () => {
  const { errors } = validateProductInput({ ...validProduct, tryOnImage: "" })
  assert.deepEqual(errors, {})
})

test("required fields are reported individually", () => {
  const { errors } = validateProductInput({
    brand: "Fasco",
    category: "women",
    collection: "new_arrivals",
  })

  for (const field of ["name", "price", "image", "tag"]) {
    assert.ok(errors[field], `expected an error for ${field}`)
  }
})

test("image URLs must use HTTPS", () => {
  const { errors } = validateProductInput({
    ...validProduct,
    image: "http://example.com/jacket.jpg",
  })

  assert.match(errors.image, /HTTPS/)
})

test("try-on image URLs must use HTTPS when supplied", () => {
  const { errors } = validateProductInput({
    ...validProduct,
    tryOnImage: "ftp://example.com/garment.png",
  })

  assert.match(errors.tryOnImage, /HTTPS/)
})

test("sale price must be lower than the regular price", () => {
  const { errors } = validateProductInput({
    ...validProduct,
    salePrice: 80,
  })

  assert.match(errors.salePrice, /lower/)
})

test("colors must be hex values", () => {
  const { errors } = validateProductInput({
    ...validProduct,
    colors: ["black"],
  })

  assert.match(errors.colors, /hex/)
})

test("color try-on references require hex colors and HTTPS images", () => {
  const valid = validateProductInput({
    ...validProduct,
    tryOnColorImages: [
      { color: "#000000", image: "https://example.com/black.png" },
    ],
  })
  assert.deepEqual(valid.errors, {})
  assert.deepEqual(valid.values.tryOnColorImages, [
    { color: "#000000", image: "https://example.com/black.png" },
  ])

  const invalidColor = validateProductInput({
    ...validProduct,
    tryOnColorImages: [
      { color: "black", image: "https://example.com/black.png" },
    ],
  })
  assert.match(invalidColor.errors.tryOnColorImages, /hex/)

  const invalidImage = validateProductInput({
    ...validProduct,
    tryOnColorImages: [
      { color: "#000000", image: "http://example.com/black.png" },
    ],
  })
  assert.match(invalidImage.errors.tryOnColorImages, /HTTPS/)
})

test("duplicate color try-on references are rejected", () => {
  const { errors } = validateProductInput({
    ...validProduct,
    tryOnColorImages: [
      { color: "#000000", image: "https://example.com/black-1.png" },
      { color: "#000000", image: "https://example.com/black-2.png" },
    ],
  })

  assert.match(errors.tryOnColorImages, /Duplicate/)
})

test("partial updates only validate supplied fields", () => {
  const { values, errors } = validateProductInput(
    { name: "Updated name" },
    { partial: true },
  )

  assert.deepEqual(errors, {})
  assert.deepEqual(values, { name: "Updated name" })
})

test("seed documents preserve numeric public IDs and defaults", () => {
  const document = buildSeedDocument({ ...validProduct, id: 17 })

  assert.equal(document.id, 17)
  assert.equal(document.isArchived, false)
  assert.equal(document.source, "seed")
  assert.equal(document.tryOnImage, null)
  assert.equal(document.tryOnAvailable, false)
})
