import "dotenv/config"
import { getAuth } from "../src/firebase.js"

const uid = process.argv[2]

if (!uid) {
  console.error("Usage: npm run set-admin -- <firebase-uid>")
  process.exit(1)
}

try {
  const auth = getAuth()
  const user = await auth.getUser(uid)
  await auth.setCustomUserClaims(uid, {
    ...(user.customClaims || {}),
    admin: true,
  })

  console.log(`Admin claim granted to ${uid}.`)
  console.log("The user must refresh their ID token or sign out and back in before the claim reaches the server.")
} catch (error) {
  console.error(`Failed to grant admin claim: ${error.message}`)
  process.exit(1)
}
