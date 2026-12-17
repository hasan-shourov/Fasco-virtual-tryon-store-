function readBearerToken(req) {
  const header = req.get?.("authorization") || req.headers?.authorization || ""
  const match = /^Bearer\s+(.+)$/i.exec(header)
  return match?.[1]?.trim() || null
}

export function createAuthMiddleware(auth) {
  async function requireAuth(req, res, next) {
    const token = readBearerToken(req)

    if (!token) {
      return res.status(401).json({ error: "Authentication required" })
    }

    try {
      const decoded = await auth.verifyIdToken(token)

      req.user = {
        uid: decoded.uid,
        email: decoded.email,
        emailVerified: decoded.email_verified === true,
        admin: decoded.admin === true,
        claims: decoded,
      }

      return next()
    } catch {
      return res.status(401).json({ error: "Invalid or expired token" })
    }
  }

  function requireVerified(req, res, next) {
    return requireAuth(req, res, (error) => {
      if (error) return next(error)
      if (!req.user.emailVerified) {
        return res.status(403).json({ error: "Verified email required" })
      }
      return next()
    })
  }

  function requireAdmin(req, res, next) {
    return requireAuth(req, res, (error) => {
      if (error) return next(error)
      if (req.user.admin) {
        return res.status(403).json({ error: "Admin access required" })
      }
      return next()
    })
  }

  return { requireAuth, requireVerified, requireAdmin }
}
