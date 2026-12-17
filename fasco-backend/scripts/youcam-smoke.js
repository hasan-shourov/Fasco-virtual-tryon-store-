import "dotenv/config"
import { validateShopperPhoto } from "../src/lib/image.js"
import { createYouCamClient } from "../src/lib/youcam.js"
import { providerErrorMessage } from "../src/models/tryOn.js"

const SOURCE_URL =
  "https://plugins-media.makeupar.com/strapi/assets/clothes_03_cccd5d4803.jpeg"
const REFERENCE_URL =
  "https://plugins-media.makeupar.com/strapi/assets/clothes_reference_full_body_01_5a000d999f.png"
const POLL_INTERVAL_MS = 10000
const MAX_POLLS = 36

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function download(url) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Could not download test image (${response.status}).`)
  }

  const buffer = Buffer.from(await response.arrayBuffer())
  const contentType = response.headers.get("content-type") || "image/jpeg"

  return { buffer, contentType: contentType.split(";")[0] }
}

async function main() {
  const apiKey = process.env.YOUCAM_API_KEY

  if (!apiKey) {
    throw new Error("YOUCAM_API_KEY is not configured in fasco-backend/.env")
  }

  const client = createYouCamClient({ apiKey })
  const source = await download(SOURCE_URL)
  const image = validateShopperPhoto(source.buffer)

  console.log(
    `Uploading ${image.width}x${image.height} ${image.mime} test photo...`,
  )

  const file = await client.createFile({
    buffer: source.buffer,
    contentType: image.mime,
    fileName: "fasco-youcam-test.jpg",
  })

  await client.uploadFile({
    upload: file.upload,
    buffer: source.buffer,
    contentType: image.mime,
  })

  console.log("Creating one real YouCam full-body try-on task...")

  const taskId = await client.createTask({
    srcFileId: file.fileId,
    refFileUrl: REFERENCE_URL,
    garmentCategory: "full_body",
  })

  console.log(`Task created: ${taskId}`)

  for (let attempt = 1; attempt <= MAX_POLLS; attempt += 1) {
    const task = await client.getTask(taskId)

    console.log(`Poll ${attempt}: ${task.status}`)

    if (task.status === "success" && task.resultUrl) {
      console.log("Result URL received. Open it to verify the preview:")
      console.log(task.resultUrl)
      return
    }

    if (task.status === "error") {
      throw new Error(
        providerErrorMessage(task.errorCode, task.errorMessage),
      )
    }

    await wait(POLL_INTERVAL_MS)
  }

  throw new Error("YouCam did not finish within the 6-minute test window.")
}

main().catch((error) => {
  console.error(`Real YouCam test failed: ${error.message}`)
  process.exitCode = 1
})
