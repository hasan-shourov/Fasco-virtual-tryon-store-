import cors from "cors"
import express from "express"
import { isMongoConfigured } from "./db.js"
import { isFirebaseConfigured } from "./firebase.js"
import { isPayStationConfigured } from "./lib/paystation.js"
import apiRoutes from "./routes/api.js"

const app = express()

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(cors({ origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins }))
app.use(express.json({ limit: "1mb" }))

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    firebaseAdmin: isFirebaseConfigured() ? "configured" : "not-configured",
    mongodb: isMongoConfigured() ? "configured" : "not-configured",
    youcam: process.env.YOUCAM_API_KEY ? "configured" : "not-configured",
    paystation: isPayStationConfigured() ? "configured" : "not-configured",
  })
})

app.use("/api", apiRoutes)

app.use((req, res) => {
  res.status(404).json({ error: "Not found" })
})

app.use((error, req, res, next) => {
  if (error?.expose === true) {
    return res.status(error.status || 400).json({
      error: error.message,
      code: error.code,
    })
  }

  console.error(error)
  return res.status(500).json({ error: "Internal server error" })
})

export default app
