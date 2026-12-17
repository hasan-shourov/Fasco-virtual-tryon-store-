import { TryOnError } from "./tryOnErrors.js"

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const JPEG_START = Buffer.from([0xff, 0xd8])
const MIN_SIDE = 384
const MIN_LONG_SIDE = 512
const MAX_SIDE = 4096

function readPngSize(buffer) {
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return null
  }

  if (buffer.toString("ascii", 12, 16) !== "IHDR") {
    return null
  }

  return {
    mime: "image/png",
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  }
}

function isStartOfFrame(marker) {
  return (
    (marker >= 0xc0 && marker <= 0xc3) ||
    (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) ||
    (marker >= 0xcd && marker <= 0xcf)
  )
}

function readJpegSize(buffer) {
  if (buffer.length < 4 || !buffer.subarray(0, 2).equals(JPEG_START)) {
    return null
  }

  let offset = 2

  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1
      continue
    }

    while (offset < buffer.length && buffer[offset] === 0xff) {
      offset += 1
    }

    const marker = buffer[offset]
    offset += 1

    if (marker === undefined) return null
    if (marker === 0xd9 || marker === 0xda) return null
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue

    if (offset + 2 > buffer.length) return null

    const length = buffer.readUInt16BE(offset)
    if (length < 2) return null

    if (isStartOfFrame(marker)) {
      if (offset + 7 > buffer.length) return null

      return {
        mime: "image/jpeg",
        height: buffer.readUInt16BE(offset + 3),
        width: buffer.readUInt16BE(offset + 5),
      }
    }

    offset += length
  }

  return null
}

export function detectImage(buffer) {
  return readPngSize(buffer) || readJpegSize(buffer)
}

export function validateShopperPhoto(buffer, { maxBytes = 10 * 1024 * 1024 } = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new TryOnError("Choose a JPG or PNG photo to try on the item.", {
      code: "INVALID_PHOTO",
    })
  }

  if (buffer.length > maxBytes) {
    throw new TryOnError("The photo must be smaller than 10 MB.", {
      code: "PHOTO_TOO_LARGE",
    })
  }

  const image = detectImage(buffer)

  if (!image) {
    throw new TryOnError("The photo must be a valid JPG or PNG image.", {
      code: "INVALID_PHOTO_TYPE",
    })
  }

  const longestSide = Math.max(image.width, image.height)
  const shortestSide = Math.min(image.width, image.height)

  if (longestSide > MAX_SIDE) {
    throw new TryOnError("The photo's longest side must be 4096 px or less.", {
      code: "PHOTO_TOO_LARGE",
    })
  }

  if (shortestSide < MIN_SIDE || longestSide < MIN_LONG_SIDE) {
    throw new TryOnError("Use a photo at least 512 x 384 px.", {
      code: "PHOTO_TOO_SMALL",
    })
  }

  return image
}
