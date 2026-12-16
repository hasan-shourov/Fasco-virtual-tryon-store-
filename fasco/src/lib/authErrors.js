const messages = {
  "auth/email-already-in-use": "This email is already registered. Try signing in instead.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/user-not-found": "No account was found for this email.",
  "auth/wrong-password": "The email or password is incorrect.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
  "auth/popup-closed-by-user": "The Google sign-in window was closed.",
  "auth/popup-blocked": "Your browser blocked the Google sign-in window. Allow popups and try again.",
  "auth/account-exists-with-different-credential": "An account already exists with this email using another sign-in method.",
  "auth/requires-recent-login": "Please sign in again before completing this action.",
}

export function authErrorMessage(error) {
  return messages[error?.code] || error?.message || "Something went wrong. Please try again."
}
