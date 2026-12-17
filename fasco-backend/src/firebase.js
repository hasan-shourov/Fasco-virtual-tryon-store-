import { cert, getApp, getApps, initializeApp } from "firebase-admin/app"
import { getAuth as getFirebaseAuth } from "firebase-admin/auth"

let firebaseApp

function getProjectId() {
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.GCLOUD_PROJECT ||
    process.env.GOOGLE_CLOUD_PROJECT
  )
}

function hasCredential() {
  return Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS,
  )
}

export function isFirebaseConfigured() {
  return Boolean(getProjectId() || hasCredential())
}

function resolveCredential() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))
  }

  const serviceAccountPath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS

  if (serviceAccountPath) {
    return cert(serviceAccountPath)
  }

  return undefined
}

export function getAuth() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      "Firebase Admin is not configured. Set FIREBASE_PROJECT_ID or a service account credential.",
    )
  }

  if (!firebaseApp) {
    const options = {}
    const projectId = getProjectId()
    const credential = resolveCredential()

    if (projectId) options.projectId = projectId
    if (credential) options.credential = credential

    firebaseApp = getApps().length ? getApp() : initializeApp(options)
  }

  return getFirebaseAuth(firebaseApp)
}
