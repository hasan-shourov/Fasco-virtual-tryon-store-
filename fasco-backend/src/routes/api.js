import { Router } from "express"
import { getAuth } from "../firebase.js"
import { createAuthMiddleware } from "../middleware/auth.js"
import createCheckoutRouter from "./checkout.js"
import createOrdersRouter from "./orders.js"
import createProductRouter from "./products.js"
import createTryOnRouter from "./tryOns.js"

const router = Router()

const { requireAuth, requireVerified, requireAdmin } = createAuthMiddleware({
  verifyIdToken: (token) => getAuth().verifyIdToken(token),
})

router.use("/products", createProductRouter())
router.use("/try-ons", createTryOnRouter({ requireVerified }))
router.use("/checkout", createCheckoutRouter({ requireVerified }))
router.use("/orders", createOrdersRouter({ requireVerified, requireAdmin }))

router.get("/me", requireAuth, (req, res) => {
  res.json({
    uid: req.user.uid,
    email: req.user.email,
    emailVerified: req.user.emailVerified,
    admin: req.user.admin,
  })
})

router.get("/verified", requireVerified, (req, res) => {
  res.json({
    ok: true,
    message: "Verified user access granted",
    uid: req.user.uid,
    email: req.user.email,
  })
})

export default router
